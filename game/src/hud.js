// hud.js — the interface, all in the pixel font: the big dashboard along the
// bottom (TIME, MPH, SCORE, LAP, POS), the pixel start lights, the messages
// that call out the race, and the results panel. Nothing here is smooth
// canvas text — every letter is plotted as filled rectangles.

import { kmh } from './car.js';
import { drawPixelText, drawPixelPanel, pixelTextWidth } from './pixel.js';

export const DASHBOARD_Y = 588;

function fmtTime(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  const cs = Math.floor((ms % 1000) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function drawBox(ctx, x, y, w, h, label, labelColor, value, valueColor, scale, border) {
  drawPixelPanel(ctx, x, y, w, h, '#1c1c28', border || '#3d3d55', 3);
  drawPixelText(ctx, label, x + 12, y + 10, 2, labelColor);
  const vw = pixelTextWidth(value, scale);
  drawPixelText(ctx, value, x + (w - vw) / 2, y + h - 14 - 7 * scale, scale, valueColor);
}

export function drawDashboard(ctx, state) {
  const { player, lap, lapCount, raceMs, position, total, score } = state;
  // Dashboard slab.
  ctx.fillStyle = '#101018';
  ctx.fillRect(0, DASHBOARD_Y, 1280, 720 - DASHBOARD_Y);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, DASHBOARD_Y, 1280, 4);

  const speed = kmh(player);
  const boxes = [
    { label: 'TIME', color: '#9fd6a8', value: fmtTime(raceMs), vcolor: '#fff', scale: 4 },
    { label: 'MPH', color: '#ffd23e', value: String(speed), vcolor: speed > 200 ? '#ffd23e' : '#fff', scale: 7 },
    { label: 'SCORE', color: '#ff9f1c', value: String(score), vcolor: '#ffd23e', scale: 5 },
    { label: 'LAP', color: '#fff', value: `${Math.min(lap, lapCount)}/${lapCount}`, vcolor: '#fff', scale: 7, border: '#ffd23e' },
    { label: 'POS', color: '#7db8ff', value: `${position}/${total}`, vcolor: '#fff', scale: 7 },
  ];
  const w = 240, gap = 12, y = DASHBOARD_Y + 12, h = 108;
  boxes.forEach((b, i) => {
    drawBox(ctx, 16 + i * (w + gap), y, w, h, b.label, b.color, b.value, b.vcolor, b.scale, b.border);
  });
}

export function drawLights(ctx, phase, t) {
  // Three chunky pixel lights, then a big pixel digit: the start that feels
  // like a start.
  const labels = ['3', '2', '1'];
  drawPixelPanel(ctx, 470, 190, 340, 230, 'rgba(10,14,10,0.85)', '#ffd23e', 4);
  for (let i = 0; i < 3; i++) {
    const lit = phase === 'go' ? 'go' : (i < phase ? 'red' : 'off');
    ctx.fillStyle = lit === 'go' ? '#37c24a' : lit === 'red' ? '#ff2e1f' : '#3a1d1a';
    ctx.fillRect(554 + i * 64, 214, 44, 44);
  }
  if (phase === 'go') {
    drawPixelText(ctx, 'GO!', 640, 290, 9, '#37c24a', 'center');
  } else {
    drawPixelText(ctx, labels[Math.min(phase, 2)], 640, 290, 9, '#ff2e1f', 'center');
    drawPixelText(ctx, 'GET READY', 640, 372, 3, '#fff', 'center');
  }
}

export function drawBanner(ctx, text, sub) {
  drawPixelPanel(ctx, 390, 290, 500, 96, 'rgba(10,14,10,0.85)', '#ffd23e', 4);
  drawPixelText(ctx, text, 640, 314, 6, '#ffd23e', 'center');
  if (sub) drawPixelText(ctx, sub, 640, 362, 3, '#fff', 'center');
}

export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPixelText(ctx, 'MONZA GP', 640, 150, 12, '#ffd23e', 'center');
  drawPixelText(ctx, 'A TOP-DOWN CIRCUIT RACE AT MONZA', 640, 290, 3, '#fff', 'center');
  drawPixelText(ctx, 'FLAT OUT DOWN THE MAIN STRAIGHT,', 640, 322, 3, '#fff', 'center');
  drawPixelText(ctx, 'THROUGH THE CHICANES AND ROUND THE', 640, 354, 3, '#fff', 'center');
  drawPixelText(ctx, 'PARABOLICA TO THE FLAG AFTER 3 LAPS.', 640, 386, 3, '#fff', 'center');
  drawPixelText(ctx, 'UP ACCELERATE - DOWN BRAKE - LEFT RIGHT STEER', 640, 452, 3, '#9fd6a8', 'center');
  drawPixelText(ctx, 'PRESS ENTER OR CLICK TO START', 640, 486, 3, '#9fd6a8', 'center');
}

export function drawResults(ctx, results) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPixelPanel(ctx, 390, 140, 500, 400, 'rgba(16, 24, 18, 0.96)', '#ffd23e', 4);
  drawPixelText(ctx, results.position === 1 ? 'YOU WIN!' : 'FINISH!', 640, 168, 6, '#ffd23e', 'center');
  drawPixelText(ctx, `POSITION ${results.position} OF ${results.total}`, 640, 246, 3, '#fff', 'center');
  drawPixelText(ctx, `TOTAL TIME ${fmtTime(results.totalMs)}`, 640, 288, 3, '#fff', 'center');
  drawPixelText(ctx, `BEST LAP ${fmtTime(results.bestLapMs)}`, 640, 322, 3, '#fff', 'center');
  drawPixelText(ctx, `TOP SPEED ${results.topKmh} MPH`, 640, 356, 3, '#fff', 'center');
  drawPixelText(ctx, `SCORE ${results.score}`, 640, 390, 3, '#ffd23e', 'center');
  drawPixelText(ctx, 'PRESS R TO RACE AGAIN', 640, 470, 3, '#9fd6a8', 'center');
}
