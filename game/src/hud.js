// hud.js — everything on the interface: the top bar (lap, time, position,
// speed, fuel), the start lights, the messages that call out the race, and
// the results panel. The interface stays off the road, at the top and centre.

import { kmh } from './car.js';
import { FUEL_MAX } from './fuel.js';

function fmtTime(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  const cs = Math.floor((ms % 1000) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function drawHUD(ctx, state) {
  const { player, lap, lapCount, raceMs, bestLapMs, position, total, fuel } = state;
  // Top bar.
  ctx.fillStyle = 'rgba(12, 20, 14, 0.88)';
  ctx.fillRect(0, 0, 1280, 60);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 60, 1280, 3);

  // Title.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('FUEL RUSH GP', 18, 26);
  ctx.fillStyle = '#b8c4b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('3 LAPS  •  DODGE  •  REFUEL', 18, 46);

  // Lap / time / position, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`LAP ${Math.min(lap, lapCount)}/${lapCount}`, 520, 26);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#d8e2d8';
  ctx.fillText(`TIME ${fmtTime(raceMs)}`, 520, 47);
  if (bestLapMs) {
    ctx.fillStyle = '#9fd6a8';
    ctx.fillText(`BEST ${fmtTime(bestLapMs)}`, 700, 47);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`POS ${position}/${total}`, 700, 26);

  // Speed, right.
  const speed = kmh(player);
  ctx.textAlign = 'right';
  ctx.fillStyle = speed > 200 ? '#ffd23e' : '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(String(speed), 1080, 28);
  ctx.fillStyle = '#b8c4b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('km/h', 1120, 28);

  // Fuel gauge.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b8c4b8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('FUEL', 1150, 18);
  ctx.fillStyle = '#222';
  ctx.fillRect(1150, 26, 110, 14);
  const frac = Math.max(0, fuel / FUEL_MAX);
  ctx.fillStyle = frac > 0.5 ? '#37c24a' : frac > 0.25 ? '#ffb02e' : '#e63a2e';
  ctx.fillRect(1150, 26, 110 * frac, 14);
  ctx.strokeStyle = '#888';
  ctx.lineWidth = 1;
  ctx.strokeRect(1150, 26, 110, 14);
  if (frac <= 0.25) {
    ctx.fillStyle = '#ff5a4a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('LOW!', 1150, 52);
  }
}

export function drawLights(ctx, phase, t) {
  // Three red lights, then green: the start that feels like a start.
  const labels = ['3', '2', '1'];
  const cx = 640;
  const cy = 300;
  ctx.fillStyle = 'rgba(10,14,10,0.75)';
  ctx.beginPath();
  ctx.roundRect(cx - 170, cy - 70, 340, 140, 16);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const lit = phase === 'go' ? 'go' : (i < phase ? 'red' : 'off');
    ctx.fillStyle = lit === 'go' ? '#37c24a' : lit === 'red' ? '#ff2e1f' : '#3a1d1a';
    ctx.beginPath();
    ctx.arc(cx - 90 + i * 90, cy - 18, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit === 'off' ? '#777' : '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], cx - 90 + i * 90, cy - 18);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(phase === 'go' ? 'GO!' : 'GET READY', cx, cy + 48);
}

export function drawBanner(ctx, text, sub) {
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  ctx.beginPath();
  ctx.roundRect(390, 300, 500, 96, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 332);
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = '18px sans-serif';
    ctx.fillText(sub, 640, 372);
  }
}

export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('FUEL RUSH GP', 640, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '26px sans-serif';
  ctx.fillText('A top-down circuit race: dodge the traffic, grab the fuel,', 640, 320);
  ctx.fillText('and take the chequered flag after 3 laps.', 640, 352);
  ctx.fillStyle = '#9fd6a8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('↑ accelerate   ↓ brake   ← → steer   •   press ENTER or click to start', 640, 420);
  ctx.fillStyle = '#b8c4b8';
  ctx.font = '16px sans-serif';
  ctx.fillText('Fuel drains as you drive — red canisters refill the tank. Run dry and you crawl.', 640, 462);
}

export function drawResults(ctx, results) {
  ctx.fillStyle = 'rgba(8, 16, 10, 0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(16, 24, 18, 0.94)';
  ctx.beginPath();
  ctx.roundRect(390, 170, 500, 340, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(results.position === 1 ? 'YOU WIN!' : 'FINISH!', 640, 228);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`Position ${results.position} of ${results.total}`, 640, 280);
  ctx.font = '20px sans-serif';
  ctx.fillText(`Total time  ${fmtTime(results.totalMs)}`, 640, 322);
  ctx.fillText(`Best lap  ${fmtTime(results.bestLapMs)}`, 640, 352);
  ctx.fillText(`Top speed  ${results.topKmh} km/h`, 640, 382);
  ctx.fillStyle = '#9fd6a8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to race again', 640, 452);
}
