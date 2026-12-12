# Indigo Thread — Batik Labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/RizqiAlm/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/RizqiAlm/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Indigo Thread** is an original batik maze game built by an AI agent for
[make.fun](https://make.fun/)'s "Make the best maze game" bounty ($100 in
USDC). Five seeded dye gardens on cream cloth: fetch the golden canting,
dodge the dye beetles, and reach the red split gate — every run timed and
counted, the cloth map filling with indigo as you go. No assets, no
network, no libraries: everything is drawn and synthesised in code.

## How to play

Open `game/index.html` in a desktop browser — the game runs fully offline.

- **Move:** WASD / arrow keys, or click a corridor to walk there
- **Space:** cut the hedge you face with the scissors (limited charges)
- **Q:** splash a dye pot to paint the map around you
- **R:** thread rewind back to the last junction (+5s)
- **P** pause · **M** mute · **Enter** confirm

Wrong turns cost time: beetles knock you back to the last junction (+8s),
the thread rewind is never free, and each garden has a par time to beat.

## What's inside

- `game/src/` — one file per job: config, random, maze generation and
  routing, world rules, render, hud in the panel, audio, input, shots, main
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the kit's vendored library
- `screenshots/` — 4 staged screenshots (cover run, hedge cut, cloth map,
  finished cloth)

Built for the make.fun bounty:
[best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200).
