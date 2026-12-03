# FUEL RUSH GP

[![competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/KembangPasir-dot/best-racing-game-01/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/KembangPasir-dot/best-racing-game-01/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down 2D circuit racer for the make.fun **Make the best racing game** bounty. Three laps around a memorable circuit — a long bottom straight, a tight left hairpin, an S-curve across the top — dodging slow traffic, collecting fuel canisters, and racing three AI rivals to the chequered flag.

## How it plays

- **Arrow keys / WASD** — up accelerates, down brakes, left/right steer. **Enter** or click starts, **R** restarts after a finish, **M** mutes.
- **3 laps.** Lap counter, race time, best lap and position are on the top bar; the speedometer reads in km/h.
- **Fuel drains as you drive.** Red canisters around the track refill a third of the tank. Run dry and the car crawls until you reach the next one.
- **Traffic** cruises the circuit in its own lanes — hitting a car spins you and costs time. **Rivals** (NOVA, JINX, ORCA) each run their own pace, so the field stays close.
- **Start lights** (3-2-1-GO), cornering that rewards braking early, and a results panel with total time, best lap and top speed.

## Layout

- `game/index.html` — the page; `game/src/` is the game, one file per job:
  - `track.js` — the circuit (Catmull-Rom spline, road, curbs, start line, infield)
  - `car.js` — the player's car physics and drawing
  - `traffic.js` — the slow road cars to dodge
  - `rivals.js` — the three AI rivals and their racing lines
  - `fuel.js` — fuel canisters and the fuel drain
  - `hud.js` — lap, speed, fuel, start lights, results
  - `audio.js` — WebAudio engine hum, beeps and crash (generated in code)
  - `input.js` — keyboard and mouse
  - `render.js` — one frame, in draw order
  - `main.js` — the race: states, laps, collisions, timing, screenshots
- `main.ts` — hands the game in (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`).
- `screenshots/` — four real renders of the game's own code.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080 (development only)
```

Or open `game/index.html` from any static server. No network requests, no build step, no external assets — all art and sound are drawn and generated in code.
