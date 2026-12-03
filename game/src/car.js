// car.js — the player's car: arcade physics (accelerate, brake, steer, grip),
// off-track drag, and the top-down car drawing. Speed is in px/s; the
// dashboard shows it as MPH (speed * 0.9, so the 260 px/s top speed reads ~234).

import { ROAD_HALF, nearestSample } from './track.js';

export const CAR_RADIUS = 16;
export const TOP_SPEED = 260;
const ACCEL = 170;
const BRAKE = 320;
const REVERSE_TOP = 70;
const STEER_RATE = 2.6;
const GRIP = 3.2;

export function makeCar(x, y, angle, color, number) {
  return {
    x, y, angle, speed: 0, color, number,
    offTrack: false, spin: 0, smoke: 0, distance: 0,
  };
}

// Steer and accelerate the car for one step. Returns whether it is off the road.
export function updatePlayer(car, input, dt, track, hint) {
  if (car.spin > 0) {
    car.spin -= dt;
    car.speed *= Math.pow(0.25, dt);
  } else {
    const steering = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    const speedFactor = Math.min(1, Math.abs(car.speed) / 90);
    car.angle += steering * STEER_RATE * speedFactor * dt * (car.speed < 0 ? -1 : 1);
    if (input.up) car.speed += ACCEL * dt;
    else if (input.down) car.speed -= (car.speed > 5 ? BRAKE : 90) * dt;
    else car.speed -= Math.sign(car.speed) * 40 * dt; // coasting drag
    if (car.speed > TOP_SPEED) car.speed = TOP_SPEED;
    if (car.speed < -REVERSE_TOP) car.speed = -REVERSE_TOP;
    if (Math.abs(car.speed) < 4 && !input.up && !input.down) car.speed = 0;
  }

  const near = nearestSample(track, car.x, car.y, hint);
  const offTrack = near.dist > ROAD_HALF - 4;
  car.offTrack = offTrack;
  if (offTrack) {
    // Grass: heavy drag and a dust puff so the scrape reads without sound.
    car.speed *= Math.pow(0.12, dt);
    car.smoke = 0.25;
  }
  if (car.smoke > 0) car.smoke -= dt;

  // Grip: the car mostly follows its nose, with a little slide in corners.
  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  car.x += vx * dt;
  car.y += vy * dt;
  car.distance += Math.abs(car.speed) * dt;
  return near.index;
}

// ---- Road Fighter-style overhead car art, drawn as chunky pixel blocks ----
// Small top-down cars, bright colours, a dark outline, a stepped nose, a
// white roof and a light-blue windshield: the overhead look, drawn fresh
// as rectangles only, never a copy of a commercial sprite. The world is
// rendered through a low-res buffer, so these blocks read as true pixels.

export function drawRaceCarBody(ctx, color, number, stripe) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-14, 4, 36, 12);
  // Wheels.
  ctx.fillStyle = '#161616';
  ctx.fillRect(-13, -12, 9, 5);
  ctx.fillRect(5, -12, 9, 5);
  ctx.fillRect(-13, 7, 9, 5);
  ctx.fillRect(5, 7, 9, 5);
  // Body: dark outline, then colour in stepped blocks for a tapered nose.
  ctx.fillStyle = '#161616';
  ctx.fillRect(-18, -10, 38, 20);
  ctx.fillStyle = color;
  ctx.fillRect(-17, -8, 22, 16);
  ctx.fillRect(3, -9, 10, 18);
  ctx.fillRect(11, -6, 7, 12);
  // Rear spoiler.
  ctx.fillStyle = '#161616';
  ctx.fillRect(-20, -11, 4, 22);
  // Centre stripe (player only).
  if (stripe) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(-16, -2, 26, 4);
  }
  // Windshield.
  ctx.fillStyle = '#bfe3ff';
  ctx.fillRect(1, -6, 6, 12);
  // White roof.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(-9, -6, 8, 12);
}

export function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle + (car.spin > 0 ? (0.55 - car.spin) * 6 : 0));
  drawRaceCarBody(ctx, car.color, car.number, true);
  ctx.restore();

  if (car.smoke > 0) {
    // Dust puffs as chunky pixel squares.
    const s = 7 + (0.25 - car.smoke) * 30;
    ctx.fillStyle = 'rgba(220,210,180,0.5)';
    ctx.fillRect(car.x - Math.cos(car.angle) * 16 - s / 2, car.y - Math.sin(car.angle) * 16 - s / 2, s, s);
  }
}

export function kmh(car) {
  return Math.round(Math.abs(car.speed) * 0.9);
}
