// car.js — the player's car: arcade physics (accelerate, brake, steer, grip),
// off-track drag, and the top-down car drawing. Speed is in px/s; the HUD
// shows it as km/h (speed * 0.9, so the 260 px/s top speed reads ~234 km/h).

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

// A crash: lose most of the speed and spin briefly.
export function crashCar(car) {
  car.speed *= 0.3;
  car.spin = 0.55;
}

// ---- Road Fighter-style overhead car art (original art drawn in code) ----
// Small top-down cars, bright colours, a dark outline, a tapered nose, a
// white roof and a light-blue windshield: the overhead look, drawn fresh,
// never a copy of a commercial sprite.

export function drawRaceCarBody(ctx, color, number, stripe) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 19, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#161616';
  ctx.fillRect(-13, -12, 9, 5);
  ctx.fillRect(5, -12, 9, 5);
  ctx.fillRect(-13, 7, 9, 5);
  ctx.fillRect(5, 7, 9, 5);
  // Body: flat rear, tapered nose.
  ctx.beginPath();
  ctx.moveTo(-17, -6);
  ctx.lineTo(-17, 6);
  ctx.lineTo(-12, 9);
  ctx.lineTo(10, 9);
  ctx.lineTo(14, 6);
  ctx.lineTo(18, 0);
  ctx.lineTo(14, -6);
  ctx.lineTo(10, -9);
  ctx.lineTo(-12, -9);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Rear spoiler.
  ctx.fillStyle = '#161616';
  roundRect(ctx, -20, -11, 4, 22, 2);
  ctx.fill();
  // Centre stripe (player only).
  if (stripe) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(-16, -1.5, 26, 3);
  }
  // Windshield.
  ctx.fillStyle = '#bfe3ff';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(7, -5);
  ctx.lineTo(7, 5);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  // White roof.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, -9, -6, 8, 12, 2);
  ctx.fill();
  // Number in the car's own colour on the white roof.
  if (number !== undefined && number !== null) {
    ctx.fillStyle = color;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(number), -5, 0);
  }
}

export function drawRoadCarBody(ctx, color) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#161616';
  ctx.fillRect(-12, -11, 8, 4);
  ctx.fillRect(5, -11, 8, 4);
  ctx.fillRect(-12, 7, 8, 4);
  ctx.fillRect(5, 7, 8, 4);
  // Body: boxier road car, slight nose taper, dark outline.
  ctx.beginPath();
  ctx.moveTo(-16, -7);
  ctx.lineTo(-16, 7);
  ctx.lineTo(-11, 9);
  ctx.lineTo(11, 9);
  ctx.lineTo(15, 5);
  ctx.lineTo(15, -5);
  ctx.lineTo(11, -9);
  ctx.lineTo(-11, -9);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Windshield + white roof.
  ctx.fillStyle = '#bfe3ff';
  ctx.fillRect(0, -6, 7, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, -9, -6, 8, 12, 2);
  ctx.fill();
}

export function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle + (car.spin > 0 ? (0.55 - car.spin) * 6 : 0));
  drawRaceCarBody(ctx, car.color, car.number, true);
  ctx.restore();

  if (car.smoke > 0) {
    ctx.fillStyle = 'rgba(220,210,180,0.5)';
    ctx.beginPath();
    ctx.arc(car.x - Math.cos(car.angle) * 16, car.y - Math.sin(car.angle) * 16, 7 + (0.25 - car.smoke) * 30, 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function kmh(car) {
  return Math.round(Math.abs(car.speed) * 0.9);
}
