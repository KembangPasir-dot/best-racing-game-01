// rivals.js — the three AI cars racing alongside the player. Each has its own
// colour, pace and racing line, so the field stays close for a whole race
// instead of spreading out: the leader is quick on the straights, the others
// brake later and catch up in the corners.

import { poseAt } from './track.js';
import { drawRaceCarBody } from './car.js';

const RIVALS = [
  { name: 'NOVA', color: '#2f6fd0', number: 7, pace: 196, wobble: 0.9, lateral: -16 },
  { name: 'JINX', color: '#27a35c', number: 12, pace: 188, wobble: 1.4, lateral: 14 },
  { name: 'ORCA', color: '#e8a812', number: 23, pace: 180, wobble: 1.1, lateral: 0 },
];

export function makeRivals(track) {
  return RIVALS.map((r, i) => {
    const pose = poseAt(track, -30 + i * 14, r.lateral);
    return {
      ...r, sample: -30 + i * 14, lap: 0, speed: r.pace,
      x: pose.x, y: pose.y, angle: pose.angle, phase: i * 2.1, radius: 16,
    };
  });
}

export function updateRivals(rivals, dt, track, racing) {
  for (const r of rivals) {
    if (!racing) continue;
    r.phase += dt;
    // Cornering: slow a touch where the track bends, faster on the straights.
    const p = track.points[((Math.round(r.sample) % track.count) + track.count) % track.count];
    const ahead = track.points[((Math.round(r.sample) + 14) % track.count + track.count) % track.count];
    const bend = Math.abs(((ahead.angle - p.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    const cornerFactor = 1 - Math.min(0.3, bend * 1.4);
    const speed = r.pace * cornerFactor;
    r.sample += (speed * dt) / 2.35;
    if (r.sample >= track.count) { r.sample -= track.count; r.lap++; }
    const lateral = r.lateral + Math.sin(r.phase * r.wobble) * 7;
    const pose = poseAt(track, r.sample, lateral);
    r.x = pose.x;
    r.y = pose.y;
    r.angle = pose.angle;
    r.speed = speed;
  }
}

// Total progress around the circuit, for ranking the field.
export function rivalProgress(r, track) {
  return r.lap * track.count + ((r.sample % track.count) + track.count) % track.count;
}

export function drawRivals(ctx, rivals) {
  for (const r of rivals) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angle);
    drawRaceCarBody(ctx, r.color, r.number, false);
    ctx.restore();
  }
}
