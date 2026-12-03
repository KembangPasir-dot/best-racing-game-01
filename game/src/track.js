// track.js — the circuit: a closed Catmull-Rom spline through control points,
// sampled into a centerline with tangents and normals, plus everything that
// turns the samples into a readable road (edges, dashes, curbs, start line,
// infield dressing). The shape is the game's identity: a long bottom straight,
// a tight left hairpin, and an S-curve across the top.

export const ROAD_HALF = 46;
export const SAMPLES = 600;
export const LAP_COUNT = 3;

// Control points, clockwise, in the 1280x720 frame (HUD bar occupies y 0..60).
const CONTROL = [
  [620, 615], [880, 630], [1080, 590], [1150, 440], [1100, 300],
  [960, 185], [800, 235], [640, 150], [450, 165], [280, 210],
  [170, 330], [190, 470], [330, 570], [470, 625],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t
    + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
    + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t
    + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
    + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

// Sample the closed spline into SAMPLES evenly spaced points with angle and normal.
export function buildTrack() {
  const n = CONTROL.length;
  const raw = [];
  const per = SAMPLES / n;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) raw.push(catmullRom(p0, p1, p2, p3, j / per));
  }
  const points = raw.map((p, i) => {
    const a = raw[(i - 1 + raw.length) % raw.length];
    const b = raw[(i + 1) % raw.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx);
    return { x: p[0], y: p[1], angle, nx: -dy / len, ny: dx / len };
  });
  return { points, count: points.length };
}

// Pose on the centerline: sample index + lateral offset (positive = left of travel).
export function poseAt(track, index, lateral) {
  const i = ((Math.round(index) % track.count) + track.count) % track.count;
  const p = track.points[i];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, angle: p.angle };
}

// Nearest centerline sample to (x, y), searching a window around a hint index
// so the lookup never snaps across the track. Returns { index, dist }.
export function nearestSample(track, x, y, hint) {
  const W = 48;
  let best = hint;
  let bestD = Infinity;
  for (let k = -W; k <= W; k++) {
    const i = ((hint + k) % track.count + track.count) % track.count;
    const p = track.points[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

function drawGrass(ctx) {
  ctx.fillStyle = '#2f7d3a';
  ctx.fillRect(0, 0, 1280, 720);
  // Mowing stripes.
  ctx.fillStyle = '#2b7236';
  for (let i = 0; i < 9; i += 2) ctx.fillRect(0, i * 80, 1280, 80);
  // Soft vignette so the road reads against the grass.
  const g = ctx.createRadialGradient(640, 360, 240, 640, 360, 820);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
}

function drawInfield(ctx, track) {
  // Infield lawn, trees, a grandstand on the bottom straight and tyre stacks
  // at the hairpin — the landmarks that make this circuit recognisable.
  ctx.fillStyle = '#2a6e34';
  ctx.beginPath();
  ctx.moveTo(track.points[0].x, track.points[0].y);
  for (const p of track.points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fill();

  // Trees (deterministic positions).
  const trees = [
    [640, 300], [700, 330], [760, 290], [560, 350], [880, 420], [950, 480],
    [420, 320], [330, 380], [1020, 330], [760, 470], [520, 450], [850, 540],
  ];
  for (const [x, y] of trees) {
    ctx.fillStyle = '#1d5c26';
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3aa34d';
    ctx.beginPath(); ctx.arc(x - 3, y - 3, 9, 0, Math.PI * 2); ctx.fill();
  }

  // Grandstand along the bottom straight.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(700, 668, 220, 26);
  ctx.fillStyle = '#7a5c40';
  ctx.fillRect(700, 668, 220, 8);
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 10; i++) ctx.fillRect(708 + i * 21, 676, 8, 10);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('GRANDSTAND', 706, 690);

  // Tyre stacks guarding the hairpin.
  const tyres = [[150, 400], [150, 430], [150, 460], [215, 505], [240, 520]];
  for (const [x, y] of tyres) {
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRoad(ctx, track) {
  const pts = track.points;
  // Asphalt ribbon.
  ctx.beginPath();
  ctx.moveTo(pts[0].x + pts[0].nx * ROAD_HALF, pts[0].y + pts[0].ny * ROAD_HALF);
  for (const p of pts) ctx.lineTo(p.x + p.nx * ROAD_HALF, p.y + p.ny * ROAD_HALF);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x - pts[i].nx * ROAD_HALF, pts[i].y - pts[i].ny * ROAD_HALF);
  ctx.closePath();
  ctx.fillStyle = '#3c3f46';
  ctx.fill();
  // Inner asphalt shading.
  ctx.beginPath();
  ctx.moveTo(pts[0].x + pts[0].nx * (ROAD_HALF - 10), pts[0].y + pts[0].ny * (ROAD_HALF - 10));
  for (const p of pts) ctx.lineTo(p.x + p.nx * (ROAD_HALF - 10), p.y + p.ny * (ROAD_HALF - 10));
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i].x - pts[i].nx * (ROAD_HALF - 10), pts[i].y - pts[i].ny * (ROAD_HALF - 10));
  ctx.closePath();
  ctx.fillStyle = '#43464e';
  ctx.fill();

  // Edge lines.
  for (const side of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x + pts[0].nx * ROAD_HALF * side, pts[0].y + pts[0].ny * ROAD_HALF * side);
    for (const p of pts) ctx.lineTo(p.x + p.nx * ROAD_HALF * side, p.y + p.ny * ROAD_HALF * side);
    ctx.closePath();
    ctx.strokeStyle = '#f2f2f2';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Centre dashes.
  ctx.strokeStyle = '#e8c832';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // Red/white curbs on the two tight corners (hairpin left, S-curve top-right).
  drawCurb(ctx, track, 330, 380);
  drawCurb(ctx, track, 470, 520);
}

function drawCurb(ctx, track, from, to) {
  for (let i = from; i <= to; i += 4) {
    const p = track.points[i % track.count];
    const red = Math.floor(i / 4) % 2 === 0;
    ctx.fillStyle = red ? '#d33a2c' : '#f5f5f5';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillRect(-7, -ROAD_HALF - 6, 14, 6);
    ctx.fillRect(-7, ROAD_HALF, 14, 6);
    ctx.restore();
  }
}

function drawStartLine(ctx, track) {
  const p = track.points[0];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Checkered band across the road.
  const rows = 2;
  const cols = 8;
  const w = (ROAD_HALF * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f5f5' : '#141414';
      ctx.fillRect(-6 + r * 6, -ROAD_HALF + c * w, 6, w);
    }
  }
  ctx.restore();
}

export function drawTrack(ctx, track) {
  drawGrass(ctx);
  drawInfield(ctx, track);
  drawRoad(ctx, track);
  drawStartLine(ctx, track);
}
