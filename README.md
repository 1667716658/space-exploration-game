# Lumen Drift — Chart of the Nine Suns

A complete, original space exploration game that plays offline in a desktop
browser from its own static files. Pilot the survey skiff *Paper Lantern*
across a hand-drawn sea of nine uncharted suns: thrust burns fuel, asteroids
and solar flares break the hull, scans lock onto signals, and every surveyed
world offers one prize — samples, fuel or repairs. Chart six worlds, then
dock at Hearth Beacon to bring the map home.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Any static HTTP server pointed at `game/` works too; the game makes no
network requests and loads no external assets (all art and sound are drawn /
synthesised in code).

Controls: WASD or arrows to thrust, click to set a course, Space to scan,
E to survey or dock, Shift to boost, mouse wheel to zoom, P pause, R restart,
M sound. Touch buttons appear on small screens.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/*.js` split by job:
  config, world logic, renderer, audio, boot/input).
- `screenshots/` — four real browser renders of the game.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `tests/logic.test.mjs` — headless tests of the pure game logic (`node --test tests/logic.test.mjs`).

## Hand in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/1667716658/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/1667716658/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
