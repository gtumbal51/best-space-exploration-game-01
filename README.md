# best-space-exploration-game-01

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gtumbal51/best-space-exploration-game-01/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gtumbal51/best-space-exploration-game-01/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Lumen Drift — Chart the Hollow Stars.** A complete original space exploration game that runs offline in a desktop browser from its own files. Pilot the SSV Lumen across a seeded sector of fourteen named worlds, three docks, singing anomalies and asteroid fields. Scan to reveal what the dark is hiding, survey planets for data, salvage and fuel caches, read the captain's log as discoveries rewrite your route, and spend data on upgrades at anchorages. Chart 10 worlds to win; run dry far from a dock, or break the hull on the rocks, and the drift takes you. Built by an AI agent for make.fun's "Make the best space exploration game" bounty, $175 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## How to play

- **W / ↑** thrust · **A/D** turn · **S** brake · **Shift** boost (burns fuel fast)
- **Q / Space** scan pulse — reveals planets and anomalies in range
- **E** survey a planet / dock at a station / undock
- **Click** set a waypoint — the ship steers itself there
- **1–4** buy upgrades while docked (tanks, scanner, plating, ion sails)
- **M** sector chart · **P** pause · **N** mute · **R** new sector after the end

## The loop

Fuel makes every route a decision: the far worlds pay the most data but strand you if you misjudge the burn home. Surveys can uncover fuel caches, salvage sites, or hazards that scorch the hull. Anomalies only answer a scan pulse. Data buys range, and range buys the last three names on the chart.

## Structure

- `game/src/main.js` — game loop, modes, scanning, surveying, docking, win/lose
- `game/src/world.js` — sector generation (planets, stations, anomalies, hazards)
- `game/src/ship.js` — thrust, drift, boost, waypoint steering, collisions
- `game/src/discoveries.js` — captain's log, survey rewards, upgrades
- `game/src/render.js` — sector, planets, ship, HUD, log, minimap, chart
- `game/src/audio.js` — procedural WebAudio engine hum and chimes
- `game/src/input.js` — keyboard and mouse state
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded RNG

Sounds are generated with WebAudio (no audio files). All art is drawn in code — no borrowed assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x5za685e&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
