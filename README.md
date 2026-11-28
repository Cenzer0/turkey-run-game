# turkey-run-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Cenzer0/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Cenzer0/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run** — a turkey escape game: you are the Thanksgiving turkey, and the farmer is coming for you. Sprint across the farm, jump the fences, hay bales and the hot oven, slide under the swinging carving knife, grab corn and golden feathers, and reach 1000 m before the farmer grabs you — or the oven gets you first. The sky slides from morning to sunset to night as you run, and the farmer closes in on every stumble.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network requests, plain static files under `game/`. Node 22 or later.

## How to play

| Key | Action |
| --- | --- |
| Space / ↑ / W (or click) | Jump — and start / restart the game |
| ↓ / S | Slide under the carving knife |
| P / Esc | Pause |
| M | Mute the music and sounds |

- **Fences, hay bales, ovens**: jump them. The oven is wide — jump early.
- **Carving knife**: it swings from a rope at head height. Don't jump into it — slide under.
- **Corn** +50, **golden feather** +200. Clearing an obstacle +5, every metre +1.
- **3 lives.** Every hit costs a life and lets the farmer close in — watch the FARMER bar. At 100 threat, or 0 lives, you're caught.
- **Reach 1000 m** to escape (+500) and save Thanksgiving dinner.

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own code in a desktop browser (title, mid-run, oven jump, caught), staged deterministically with `?shot=title|play|oven|end&seed=7` — see `shots.json`.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/main.js` — boot and the fixed-step loop
- `game/src/world.js` — rules, physics, spawning, collisions
- `game/src/render.js` — everything drawn: farm, turkey, farmer, HUD, screens
- `game/src/input.js` — keyboard and pointer
- `game/src/audio.js` — synthesised sounds and music (WebAudio, no files)
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/config.js`, `game/src/random.js` — tuning and seeded randomness
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=7gqwf76w&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
