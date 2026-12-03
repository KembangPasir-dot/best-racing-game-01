# MONZA GP

[![competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/KembangPasir-dot/best-racing-game-01/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/KembangPasir-dot/best-racing-game-01/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down 2D circuit racer for the make.fun **Make the best racing game** bounty, in chunky 8-bit pixel style. Three laps around the Autodromo Nazionale di Monza, seen from above — a long main straight, Curva Grande, the Roggia chicane, the two Lesmos, Ascari, and the sweeping Parabolica back onto the straight — racing three AI rivals to the chequered flag. A spectator stadium fills the infield. The world renders at low resolution and scales up with smoothing off, so every car, curb and grandstand reads as true pixels, and a big pixel dashboard along the bottom shows TIME, MPH, SCORE, LAP and POS.

## How it plays

- **Arrow keys / WASD** — up accelerates, down brakes, left/right steer. **Enter** or click starts, **R** restarts after a finish, **M** mutes.
- **3 laps.** Lap counter, race time, position and score are on the big pixel dashboard at the bottom; the speedometer reads in MPH.
- **Pure race.** No fuel, no traffic — just you and three rivals (NOVA, JINX, ORCA), each running their own pace, so the field stays close. Bumping a rival costs speed.
- **Score.** +100 per overtake, +500 per lap completed, and a finish bonus (1st +1000, 2nd +500, 3rd +250, 4th +100).
- **Start lights** (3-2-1-GO), cornering that rewards braking early, and a results panel with total time, best lap and top speed.

## Layout

- `game/index.html` — the page; `game/src/` is the game, one file per job:
  - `track.js` — the Monza circuit (Catmull-Rom spline, road, curbs, start line, stadium, infield)
  - `car.js` — the player's car physics and chunky pixel car drawing
  - `rivals.js` — the three AI rivals and their racing lines
  - `pixel.js` — a 5x7 bitmap font and pixel panels, drawn fresh in code
  - `hud.js` — the pixel dashboard, start lights, results
  - `audio.js` — WebAudio engine hum and beeps (generated in code)
  - `input.js` — keyboard and mouse
  - `render.js` — low-res world buffer scaled up 4x, dashboard, one frame in draw order
  - `main.js` — the race: states, laps, score, collisions, timing, screenshots
- `main.ts` — hands the game in (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`).
- `screenshots/` — four real renders of the game's own code.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080 (development only)
```

Or open `game/index.html` from any static server. No network requests, no build step, no external assets — all art and sound are drawn and generated in code.
