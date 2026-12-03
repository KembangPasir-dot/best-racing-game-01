// main.js — the race itself: the state machine (title, countdown, race,
// finished), the loop, lap counting, collisions, fuel, positions and timing,
// plus the deterministic ?shot= scenes the screenshots are taken from.

import { buildTrack, poseAt, nearestSample, ROAD_HALF, LAP_COUNT } from './track.js';
import { makeCar, updatePlayer, crashCar, kmh, TOP_SPEED, CAR_RADIUS } from './car.js';
import { makeTraffic, updateTraffic } from './traffic.js';
import { makeRivals, updateRivals, rivalProgress } from './rivals.js';
import { makeFuel, drainFuel, updateFuel, FUEL_PICKUP } from './fuel.js';
import { makeInput } from './input.js';
import { drawScene } from './render.js';
import { initAudio, setEngine, beep, pickup, crash, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot') || '';
const autodrive = params.get('autodrive') === '1';

const track = buildTrack();
const input = makeInput(canvas);

const world = {
  track,
  phase: 'title',
  player: null,
  rivals: [],
  traffic: [],
  fuelCans: [],
  fuel: 100,
  lap: 1,
  lapCount: LAP_COUNT,
  raceMs: 0,
  lapStartMs: 0,
  bestLapMs: 0,
  position: 4,
  banner: null,
  bannerT: 0,
  lightPhase: 0,
  lightT: 0,
  results: null,
  topKmh: 0,
  hint: 0,
  prevHint: 0,
  passedHalf: false,
  crashCooldown: 0,
  fuelWarned: false,
  audioStarted: false,
  shotFreeze: false,
};

window.__fuelRush = { phase: 'title', lap: 1, speedKmh: 0, fuel: 100, position: 4, errors: [] };
window.addEventListener('error', (e) => {
  window.__fuelRush.errors.push(String(e.message || e.error));
  document.title = 'ERROR: ' + (e.message || 'game error');
});

// Grid: the player starts at the back, the three rivals ahead of it.
function resetRace() {
  const grid = poseAt(track, -40, -18);
  world.player = makeCar(grid.x, grid.y, grid.angle, '#e63946', 1);
  world.rivals = makeRivals(track);
  const slots = [-22, -12, -2];
  world.rivals.forEach((r, i) => {
    const p = poseAt(track, slots[i], r.lateral);
    r.sample = slots[i];
    r.lap = 0;
    r.x = p.x; r.y = p.y; r.angle = p.angle;
  });
  world.traffic = makeTraffic(track, seed);
  world.fuelCans = makeFuel(track);
  world.fuel = 100;
  world.lap = 1;
  world.raceMs = 0;
  world.lapStartMs = 0;
  world.bestLapMs = 0;
  world.position = 4;
  world.banner = null;
  world.bannerT = 0;
  world.lightPhase = 0;
  world.lightT = 0;
  world.results = null;
  world.topKmh = 0;
  world.hint = track.count - 40;
  world.prevHint = world.hint;
  world.passedHalf = false;
  world.crashCooldown = 0;
  world.fuelWarned = false;
}

function startCountdown() {
  resetRace();
  world.phase = 'countdown';
  world.lightPhase = 0;
  world.lightT = 0;
  beep(false);
}

function lapTime() {
  const ms = world.raceMs - world.lapStartMs;
  if (!world.bestLapMs || ms < world.bestLapMs) world.bestLapMs = ms;
}

function finishRace() {
  world.phase = 'finished';
  world.results = {
    position: world.position,
    total: world.rivals.length + 1,
    totalMs: world.raceMs,
    bestLapMs: world.bestLapMs || world.raceMs,
    topKmh: world.topKmh,
  };
  setEngine(0, false);
}

function playerProgress() {
  return (world.lap - 1) * track.count + world.hint;
}

function updatePosition() {
  const mine = playerProgress();
  let pos = 1;
  for (const r of world.rivals) if (rivalProgress(r, track) > mine) pos++;
  world.position = pos;
}

function update(dt) {
  if (input.consume('mutePressed')) toggleMute();
  if (!world.audioStarted && input.anyKey) { initAudio(); world.audioStarted = true; }

  if (world.phase === 'title') {
    if (input.consume('startPressed')) startCountdown();
    return;
  }
  if (world.phase === 'finished') {
    if (input.consume('restartPressed')) { resetRace(); world.phase = 'title'; }
    return;
  }
  if (world.phase === 'countdown') {
    if (world.shotFreeze) return; // screenshot scene: hold the lights as set
    world.lightT += dt;
    const step = Math.floor(world.lightT / 0.7);
    if (step !== world.lightPhase && step < 3) { world.lightPhase = step; beep(false); }
    if (world.lightT >= 2.1) {
      world.phase = 'race';
      world.lightPhase = 'go';
      world.raceMs = 0;
      world.lapStartMs = 0;
      beep(true);
    }
    return;
  }

  // --- race ---
  world.raceMs += dt * 1000;
  const drive = autodrive ? autoInput() : input;
  const speedNorm = Math.abs(world.player.speed) / TOP_SPEED;

  // Fuel: driving burns it; a canister refills a third of the tank.
  world.fuel = drainFuel(world.fuel, speedNorm, dt);
  updateFuel(world.fuelCans, dt, world.player, () => {
    world.fuel = Math.min(100, world.fuel + FUEL_PICKUP);
    pickup();
  });
  if (world.fuel <= 0) {
    if (world.player.speed > 30) world.player.speed = 30;
    if (!world.fuelWarned) { world.banner = { text: 'OUT OF FUEL', sub: 'Crawl to a red canister' }; world.bannerT = 2.5; world.fuelWarned = true; }
  } else if (world.fuel > 5) world.fuelWarned = false;

  // Player physics + lap tracking.
  world.prevHint = world.hint;
  world.hint = updatePlayer(world.player, drive, dt, track, world.hint);
  // Halfway counts only when crossed driving forward from the first half:
  // the grid sits just behind the line (hint ~560), so a bare "hint > half"
  // would credit the opening crossing as a whole lap.
  if (world.prevHint < track.count / 2 && world.hint >= track.count / 2) world.passedHalf = true;
  if (world.prevHint > track.count * 0.85 && world.hint < track.count * 0.15 && world.passedHalf) {
    lapTime();
    world.passedHalf = false;
    world.lapStartMs = world.raceMs;
    world.lap++;
    if (world.lap > LAP_COUNT) { finishRace(); return; }
    if (world.lap === LAP_COUNT) { world.banner = { text: 'FINAL LAP', sub: '' }; world.bannerT = 2; }
  }
  world.topKmh = Math.max(world.topKmh, kmh(world.player));

  // Traffic + rivals.
  updateTraffic(world.traffic, dt, track);
  updateRivals(world.rivals, dt, track, true);

  // Collisions: traffic spins the player, rivals just cost speed.
  if (world.crashCooldown > 0) world.crashCooldown -= dt;
  for (const t of world.traffic) {
    const dx = t.x - world.player.x;
    const dy = t.y - world.player.y;
    if (dx * dx + dy * dy < (CAR_RADIUS + t.radius) * (CAR_RADIUS + t.radius)) {
      if (world.crashCooldown <= 0) {
        crashCar(world.player);
        crash();
        world.crashCooldown = 0.9;
        world.banner = { text: 'CRASH!', sub: '' };
        world.bannerT = 0.7;
      }
      // Push the player out of the traffic car so they do not stick.
      const d = Math.hypot(dx, dy) || 1;
      world.player.x -= (dx / d) * 4;
      world.player.y -= (dy / d) * 4;
    }
  }
  for (const r of world.rivals) {
    const dx = r.x - world.player.x;
    const dy = r.y - world.player.y;
    if (dx * dx + dy * dy < (CAR_RADIUS + r.radius) * (CAR_RADIUS + r.radius)) {
      world.player.speed *= 0.92;
    }
  }

  if (world.bannerT > 0) {
    world.bannerT -= dt;
    if (world.bannerT <= 0) world.banner = null;
  }
  updatePosition();
  setEngine(speedNorm, true);
  syncDebug();
}

function syncDebug() {
  const d = window.__fuelRush;
  d.phase = world.phase;
  d.lap = world.lap;
  d.speedKmh = kmh(world.player);
  d.fuel = Math.round(world.fuel);
  d.position = world.position;
  document.title = `FUEL RUSH GP lap=${world.lap} pos=${world.position}/4 fuel=${Math.round(world.fuel)} speed=${kmh(world.player)} phase=${world.phase}`;
}

// Attract mode: steer toward the racing line and brake for sharp bends, so
// the game can demo itself (and so a headless run can prove a full race).
function autoInput() {
  const p = world.player;
  const target = poseAt(track, world.hint + 45, 0);
  const desired = Math.atan2(target.y - p.y, target.x - p.x);
  let diff = desired - p.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const ahead = track.points[((world.hint + 14) % track.count + track.count) % track.count];
  const here = track.points[world.hint];
  const bend = Math.abs(((ahead.angle - here.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  return {
    up: !(bend > 0.22 && Math.abs(p.speed) > 150),
    down: bend > 0.22 && Math.abs(p.speed) > 150,
    left: diff < -0.06,
    right: diff > 0.06,
  };
}

// Deterministic scenes for the screenshots (?shot=start|play|final|end).
function setupShot() {
  if (!shot) return;
  resetRace();
  if (shot === 'start') {
    world.phase = 'countdown';
    world.lightPhase = 2;
    world.lightT = 1.5;
    world.shotFreeze = true;
  } else if (shot === 'play') {
    world.phase = 'race';
    world.lap = 2;
    world.raceMs = 52000;
    world.lapStartMs = 28000;
    world.bestLapMs = 24800;
    world.fuel = 55;
    const p = poseAt(track, 200, -14);
    world.player.x = p.x; world.player.y = p.y; world.player.angle = p.angle;
    world.player.speed = 200;
    world.hint = 200; world.prevHint = 200;
    world.rivals[0].sample = 232; world.rivals[0].lap = 1;
    world.rivals[1].sample = 186; world.rivals[1].lap = 1;
    world.rivals[2].sample = 150; world.rivals[2].lap = 1;
    for (const r of world.rivals) {
      const rp = poseAt(track, r.sample, r.lateral);
      r.x = rp.x; r.y = rp.y; r.angle = rp.angle;
    }
    updatePosition();
  } else if (shot === 'final') {
    world.phase = 'race';
    world.lap = 3;
    world.raceMs = 128000;
    world.lapStartMs = 104000;
    world.bestLapMs = 23600;
    world.fuel = 38;
    const p = poseAt(track, 545, 10);
    world.player.x = p.x; world.player.y = p.y; world.player.angle = p.angle;
    world.player.speed = 215;
    world.hint = 545; world.prevHint = 545;
    world.banner = { text: 'FINAL LAP', sub: '' };
    world.bannerT = 999;
    world.rivals[0].sample = 560; world.rivals[0].lap = 2;
    world.rivals[1].sample = 520; world.rivals[1].lap = 2;
    world.rivals[2].sample = 470; world.rivals[2].lap = 2;
    for (const r of world.rivals) {
      const rp = poseAt(track, r.sample, r.lateral);
      r.x = rp.x; r.y = rp.y; r.angle = rp.angle;
    }
    updatePosition();
  } else if (shot === 'end') {
    world.phase = 'finished';
    world.lap = 3;
    world.raceMs = 148300;
    world.bestLapMs = 47200;
    world.position = 1;
    world.fuel = 22;
    world.results = { position: 1, total: 4, totalMs: 148300, bestLapMs: 47200, topKmh: 231 };
  }
  syncDebug();
}

resetRace();
setupShot();
if (autodrive && !shot) startCountdown(); // attract mode drives itself

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
