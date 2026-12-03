// main.js — the race itself: the state machine (title, countdown, race,
// finished), the loop, lap counting, rival collisions, positions and timing,
// plus the deterministic ?shot= scenes the screenshots are taken from.

import { buildTrack, poseAt, nearestSample, ROAD_HALF, LAP_COUNT } from './track.js';
import { makeCar, updatePlayer, kmh, TOP_SPEED, CAR_RADIUS } from './car.js';
import { makeRivals, updateRivals, rivalProgress } from './rivals.js';
import { makeInput } from './input.js';
import { drawScene } from './render.js';
import { initAudio, setEngine, beep, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot') || '';
const autodrive = params.get('autodrive') === '1';

const track = buildTrack();
const input = makeInput(canvas);

const world = {
  track,
  phase: 'title',
  player: null,
  rivals: [],
  lap: 1,
  lapCount: LAP_COUNT,
  raceMs: 0,
  lapStartMs: 0,
  bestLapMs: 0,
  position: 4,
  prevPosition: 4,
  score: 0,
  banner: null,
  bannerT: 0,
  lightPhase: 0,
  lightT: 0,
  results: null,
  topKmh: 0,
  hint: 0,
  prevHint: 0,
  passedHalf: false,
  audioStarted: false,
  shotFreeze: false,
};

window.__monzaGp = { phase: 'title', lap: 1, speedKmh: 0, position: 4, score: 0, hint: 0, x: 0, y: 0, errors: [] };
window.addEventListener('error', (e) => {
  window.__monzaGp.errors.push(String(e.message || e.error));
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
  world.lap = 1;
  world.raceMs = 0;
  world.lapStartMs = 0;
  world.bestLapMs = 0;
  world.position = 4;
  world.prevPosition = 4;
  world.score = 0;
  world.banner = null;
  world.bannerT = 0;
  world.lightPhase = 0;
  world.lightT = 0;
  world.results = null;
  world.topKmh = 0;
  world.hint = track.count - 40;
  world.prevHint = world.hint;
  world.passedHalf = false;
  world.audioStarted = false;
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
  const bonus = { 1: 1000, 2: 500, 3: 250, 4: 100 }[world.position] || 0;
  world.score += bonus;
  world.results = {
    position: world.position,
    total: world.rivals.length + 1,
    totalMs: world.raceMs,
    bestLapMs: world.bestLapMs || world.raceMs,
    topKmh: world.topKmh,
    score: world.score,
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
  // Overtaking pays: +100 per position gained.
  if (pos < world.prevPosition) world.score += 100 * (world.prevPosition - pos);
  world.prevPosition = pos;
  world.position = pos;
}

function update(dt) {
  if (world.shotFreeze) return; // screenshot scene: hold the frame as set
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
    world.score += 500; // a lap completed pays 500
    world.lap++;
    if (world.lap > LAP_COUNT) { finishRace(); return; }
    if (world.lap === LAP_COUNT) { world.banner = { text: 'FINAL LAP', sub: '' }; world.bannerT = 2; }
  }
  world.topKmh = Math.max(world.topKmh, kmh(world.player));

  // Rivals.
  updateRivals(world.rivals, dt, track, true);

  // Bumping a rival just costs speed.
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
}

function syncDebug() {
  const d = window.__monzaGp;
  d.phase = world.phase;
  d.lap = world.lap;
  d.speedKmh = kmh(world.player);
  d.position = world.position;
  d.score = world.score;
  d.hint = world.hint;
  d.x = Math.round(world.player.x);
  d.y = Math.round(world.player.y);
  d.raceMs = Math.round(world.raceMs);
  document.title = `MONZA GP lap=${world.lap} pos=${world.position}/4 speed=${kmh(world.player)} score=${world.score} phase=${world.phase}`;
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
    world.raceMs = 18000;
    world.lapStartMs = 13000;
    world.bestLapMs = 11800;
    world.score = 600;
    world.prevPosition = 2;
    world.shotFreeze = true;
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
    world.raceMs = 32000;
    world.lapStartMs = 26000;
    world.bestLapMs = 11400;
    world.score = 1300;
    world.prevPosition = 2;
    world.shotFreeze = true;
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
    world.raceMs = 36800;
    world.bestLapMs = 11400;
    world.position = 1;
    world.score = 2800;
    world.results = { position: 1, total: 4, totalMs: 36800, bestLapMs: 11400, topKmh: 234, score: 2800 };
  }
  syncDebug();
}

resetRace();
setupShot();
if (autodrive && !shot) startCountdown(); // attract mode drives itself

let last = performance.now();
let frameCount = 0;
function frame(now) {
  frameCount++;
  window.__monzaGp.frames = frameCount;
  window.__monzaGp.lastNow = Math.round(now);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    drawScene(ctx, world);
  } catch (err) {
    window.__monzaGp.frameError = String((err && err.message) || err);
  }
  // Debug stays live in every phase (title, countdown, race, finished).
  syncDebug();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
