// render.js — draws one frame in order: the track and its dressing, then the
// fuel canisters, traffic, rivals and the player, then the interface on top.
// Nothing here owns game state; it only paints what main.js hands it.

import { drawTrack } from './track.js';
import { drawCar } from './car.js';
import { drawTraffic } from './traffic.js';
import { drawRivals } from './rivals.js';
import { drawFuel } from './fuel.js';
import { drawHUD, drawLights, drawBanner, drawTitle, drawResults } from './hud.js';

export function drawScene(ctx, world) {
  ctx.clearRect(0, 0, 1280, 720);
  drawTrack(ctx, world.track);
  drawFuel(ctx, world.fuelCans);
  drawTraffic(ctx, world.traffic);
  drawRivals(ctx, world.rivals);
  drawCar(ctx, world.player);

  if (world.phase === 'title') {
    drawTitle(ctx);
    return;
  }
  drawHUD(ctx, hudState(world));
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
    bestLapMs: world.bestLapMs,
    position: world.position,
    total: world.rivals.length + 1,
    fuel: world.fuel,
  };
}
