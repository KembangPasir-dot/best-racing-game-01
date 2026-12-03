// track.js — the circuit: a closed Catmull-Rom spline through control points,
// sampled into a centerline with tangents and normals, plus everything that
// turns the samples into a readable road (edges, dashes, curbs, start line,
// infield dressing). The shape is the game's identity: Autodromo Nazionale
// di Monza from above — a long main straight, Curva Grande, the Roggia
// chicane, the two Lesmos, Ascari, and the sweeping Parabolica back onto
// the straight. A spectator stadium fills the infield.
//
// Layout: the world is the top 588 rows of the 1280x720 frame; the bottom
// 132 rows are the pixel dashboard (drawn by hud.js). All Y coordinates here
// are the Monza layout fitted into that space: y' = (y - 423) * 0.85 + 294.

export const ROAD_HALF = 46;
export const SAMPLES = 600;
export const LAP_COUNT = 3;

// Control points, clockwise, in the 1280x720 frame (HUD bar occupies y 0..60).
// Monza, from above: the main straight along the bottom, Curva Grande at its
// right end, the Roggia chicane up the right side, the two Lesmos across the
// top, the Ascari chicane, and the long Parabolica sweeping back to the
// straight. Sample 0 is the start/finish line on the main straight.
const CONTROL = [
  [620, 461], [880, 470], [1050, 453], [1130, 376], [1130, 291],
  [1080, 232], [1130, 181], [1090, 121], [990, 83], [870, 70],
  [720, 62], [580, 58], [520, 83], [460, 53], [400, 87],
  [330, 155], [280, 257], [300, 359], [400, 436], [500, 457],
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
  // Infield lawn, the spectator stadium, trees, a grandstand on the main
  // straight and tyre stacks guarding the Parabolica — the landmarks that
  // make this circuit recognisable as Monza.
  ctx.fillStyle = '#2a6e34';
  ctx.beginPath();
  ctx.moveTo(track.points[0].x, track.points[0].y);
  for (const p of track.points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fill();

  drawStadium(ctx);

  // Trees (deterministic positions, clear of the road and the stadium).
  const trees = [
    [410, 189], [430, 300], [440, 380], [950, 189], [980, 291],
    [1010, 377], [600, 139], [800, 130], [520, 393], [850, 393],
    [960, 172], [380, 257], [940, 359],
  ];
  for (const [x, y] of trees) {
    ctx.fillStyle = '#1d5c26';
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3aa34d';
    ctx.beginPath(); ctx.arc(x - 3, y - 3, 9, 0, Math.PI * 2); ctx.fill();
  }

  // Grandstand along the main straight (label drawn in pixel type by render.js).
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(700, 520, 220, 26);
  ctx.fillStyle = '#7a5c40';
  ctx.fillRect(700, 520, 220, 8);
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 10; i++) ctx.fillRect(708 + i * 21, 527, 8, 10);

  // Tyre stacks guarding the outside of the Parabolica.
  const tyres = [[215, 291], [212, 325], [220, 359], [245, 393]];
  for (const [x, y] of tyres) {
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

// A spectator stadium in the middle of the infield: a concrete bowl with
// rows of colourful seats all around a green pitch, and a scoreboard on its
// north side. Decoration only — it never touches the road or the cars.
function drawStadium(ctx) {
  const x = 480, y = 172, w = 420, h = 170, r = 34;
  // Outer concrete wall.
  ctx.fillStyle = '#878d96';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  // Seating ring: rows of little coloured seats around the pitch.
  const seats = ['#e63946', '#2f6fd0', '#ffd23e', '#27a35c', '#ff9f1c', '#f5f5f5'];
  const px = 520, py = 206, pw = 340, ph = 102;
  for (let sy = y + 14; sy < y + h - 12; sy += 11) {
    for (let sx = x + 14; sx < x + w - 12; sx += 11) {
      // Skip the pitch in the middle.
      if (sx > px - 6 && sx < px + pw + 6 && sy > py - 6 && sy < py + ph + 6) continue;
      // Skip the rounded corners outside the bowl.
      const cx = Math.max(x + r, Math.min(sx, x + w - r));
      const cy = Math.max(y + r, Math.min(sy, y + h - r));
      const dx = sx - cx, dy = sy - cy;
      if (dx * dx + dy * dy > r * r) continue;
      ctx.fillStyle = seats[(Math.round(sx / 11) + Math.round(sy / 11)) % seats.length];
      ctx.fillRect(sx, sy, 7, 7);
    }
  }
  // The pitch: green, with a halfway line, centre circle and goal boxes.
  ctx.fillStyle = '#43a047';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + pw / 2, py + 6);
  ctx.lineTo(px + pw / 2, py + ph - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(px + 8, py + 24, 26, 54);
  ctx.strokeRect(px + pw - 34, py + 24, 26, 54);
  // Scoreboard on the north side (text drawn in pixel type by render.js).
  ctx.fillStyle = '#141414';
  ctx.beginPath();
  ctx.roundRect(640, 142, 100, 26, 6);
  ctx.fill();
}

// Screen positions of the two world labels, drawn in pixel type by render.js
// after the world is upscaled (smooth canvas text would turn to mush).
export const SCOREBOARD = { x: 640, y: 142, w: 100, h: 26 };
export const GRANDSTAND_LABEL = { x: 810, y: 530 };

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

  // Red/white curbs on the corners that need them: Roggia, Lesmo, Ascari, Parabolica.
  drawCurb(ctx, track, 150, 210);
  drawCurb(ctx, track, 250, 295);
  drawCurb(ctx, track, 345, 405);
  drawCurb(ctx, track, 475, 535);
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
