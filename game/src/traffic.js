// traffic.js — the slow road cars the player dodges. They cruise the circuit
// in their own lanes at a steady pace, so the track always has something to
// overtake. Seeded, so a screenshot scene is the same every time it is taken.

import { poseAt } from './track.js';
import { drawRoadCarBody } from './car.js';

const TRAFFIC_COLORS = ['#f0f0f0', '#38b6ff', '#ff9f1c', '#ffe14d', '#7dff5e', '#ff5ed8'];
const TRAFFIC_SPEEDS = [95, 105, 88, 110, 98, 102];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeTraffic(track, seed) {
  const rnd = mulberry32(seed);
  const cars = [];
  // Spread around the loop, away from the start line, in alternating lanes.
  const spots = [70, 150, 215, 290, 360, 445, 510];
  for (let i = 0; i < 6; i++) {
    const sample = spots[i] + Math.floor(rnd() * 12);
    const lateral = (i % 2 === 0 ? -1 : 1) * (14 + rnd() * 10);
    const pose = poseAt(track, sample, lateral);
    cars.push({
      sample, speed: TRAFFIC_SPEEDS[i], lateral,
      color: TRAFFIC_COLORS[i], x: pose.x, y: pose.y, angle: pose.angle,
      radius: 15,
    });
  }
  return cars;
}

export function updateTraffic(cars, dt, track) {
  for (const c of cars) {
    c.sample = (c.sample + (c.speed * dt) / 2.35) % track.count;
    const pose = poseAt(track, c.sample, c.lateral);
    c.x = pose.x;
    c.y = pose.y;
    c.angle = pose.angle;
  }
}

export function drawTraffic(ctx, cars) {
  for (const c of cars) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    drawRoadCarBody(ctx, c.color);
    ctx.restore();
  }
}
