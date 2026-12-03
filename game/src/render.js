// render.js — draws one frame: the world (track, stadium, rivals, player) is
// painted onto a 320x180 offscreen canvas and then scaled up 4x with
// smoothing off, so every line and car reads as true retro pixels; the
// dashboard and the overlays are drawn at full resolution in the pixel font.
// Nothing here owns game state; it only paints what main.js hands it.

import { drawTrack, SCOREBOARD, GRANDSTAND_LABEL } from './track.js';
import { drawCar } from './car.js';
import { drawRivals } from './rivals.js';
import { drawPixelText } from './pixel.js';
import { drawDashboard, drawLights, drawBanner, drawTitle, drawResults } from './hud.js';

const LOW_W = 320;
const LOW_H = 180;
const low = document.createElement('canvas');
low.width = LOW_W;
low.height = LOW_H;
const lowCtx = low.getContext('2d');

export function drawScene(ctx, world) {
  ctx.clearRect(0, 0, 1280, 720);
  // The world, at quarter resolution.
  lowCtx.clearRect(0, 0, LOW_W, LOW_H);
  lowCtx.save();
  lowCtx.scale(LOW_W / 1280, LOW_H / 720);
  drawTrack(lowCtx, world.track);
  drawRivals(lowCtx, world.rivals);
  drawCar(lowCtx, world.player);
  lowCtx.restore();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(low, 0, 0, 1280, 720);

  // World labels in pixel type (smooth canvas text would turn to mush).
  drawPixelText(ctx, 'MONZA GP', SCOREBOARD.x + SCOREBOARD.w / 2, SCOREBOARD.y + 6, 2, '#ffd23e', 'center');
  drawPixelText(ctx, 'GRANDSTAND', GRANDSTAND_LABEL.x, GRANDSTAND_LABEL.y, 2, '#fff', 'center');

  if (world.phase === 'title') {
    drawTitle(ctx);
    return;
  }
  drawDashboard(ctx, hudState(world));
  if (world.phase === 'countdown') {
    drawLights(ctx, world.lightPhase, world.lightT);
  } else if (world.banner) {
    drawBanner(ctx, world.banner.text, world.banner.sub);
  } else if (world.phase === 'finished') {
    drawResults(ctx, world.results);
  }
}

function hudState(world) {
  return {
    player: world.player,
    lap: world.lap,
    lapCount: world.lapCount,
    raceMs: world.raceMs,
    position: world.position,
    total: world.rivals.length + 1,
    score: world.score,
  };
}
