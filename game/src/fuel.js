// fuel.js — the fuel canisters on the track and the fuel gauge's drain.
// Driving burns fuel faster the harder you push; a canister refills a third
// of the tank. Run dry and the car crawls until you reach the next one —
// the Road Fighter pressure, on a circuit with laps.

import { poseAt } from './track.js';

export const FUEL_MAX = 100;
export const FUEL_PICKUP = 34;
const DRAIN_BASE = 1.1;      // % per second, idling
const DRAIN_SPEED = 2.2;     // extra % per second at top speed
const RESPAWN_S = 9;

export function makeFuel(track) {
  // Six canisters spread around the loop, alternating sides of the road.
  const spots = [55, 140, 225, 310, 400, 490];
  return spots.map((sample, i) => {
    const lateral = (i % 2 === 0 ? -1 : 1) * 24;
    const pose = poseAt(track, sample, lateral);
    return { sample, x: pose.x, y: pose.y, taken: false, timer: 0, bob: i * 0.9 };
  });
}

export function drainFuel(fuel, speedNorm, dt) {
  return Math.max(0, fuel - (DRAIN_BASE + DRAIN_SPEED * speedNorm) * dt);
}

// Pick up any canister the player touches; respawn the taken ones.
export function updateFuel(cans, dt, player, onPickup) {
  for (const c of cans) {
    c.bob += dt * 3;
    if (c.taken) {
      c.timer -= dt;
      if (c.timer <= 0) c.taken = false;
      continue;
    }
    const dx = c.x - player.x;
    const dy = c.y - player.y;
    if (dx * dx + dy * dy < 32 * 32) {
      c.taken = true;
      c.timer = RESPAWN_S;
      onPickup();
    }
  }
}

export function drawFuel(ctx, cans) {
  for (const c of cans) {
    if (c.taken) continue;
    const bob = Math.sin(c.bob) * 2;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    // Glow ring so the canister reads from across the track.
    ctx.fillStyle = 'rgba(255,210,62,0.25)';
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d33a2c';
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(6, -10); ctx.lineTo(10, -4); ctx.lineTo(10, 10);
    ctx.lineTo(-10, 10); ctx.lineTo(-10, -4); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('F', 0, 1);
    ctx.restore();
  }
}
