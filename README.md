[![Make the best survival game](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/quintana111/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/quintana111/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberwild — Survive the Hollow Night

A complete 2D survival game that runs in a desktop browser from static files,
no network request. You are a wanderer on a small island. Gather wood and
stone by day, pick berries, build a campfire before dark — and when the wolves
come out at night, the firelight is the only safe place.

## How to play

- **WASD / arrows** — move
- **Click / Space** — swing the axe: chop trees, mine rocks, pick berries, fight wolves
- **1** — build a campfire (6 wood + 4 stone)
- **2** — raise a spike wall (5 wood)
- **E** — eat a berry (+18 hunger) or meat (+30 hunger)
- **P** — pause · **R** — restart after game over

## The loop

- **Day:** gather. Trees give wood, rocks give stone, bushes give berries.
- **Dusk:** build. A campfire's light keeps wolves at bay; spike walls block them.
- **Night:** survive. Wolves stalk out of the dark and hunt you — stay near the
  fire, or fight them off with the axe (a slain wolf drops meat).
- **Hunger** drains all day; eat or starve. **Health** regenerates only while
  you are well fed and unhurt. Each survived dawn is worth 100 points.

## Structure

- `game/index.html` — the page, one canvas
- `game/src/config.js` — every tunable number in one place
- `game/src/random.js` — seeded RNG, so staged scenes are deterministic
- `game/src/world.js` — generation, rules and the step function
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — everything drawn, HUD included
- `game/src/shots.js` — the four staged screenshot scenes (real simulated play)
- `game/src/audio.js` — a tiny WebAudio synth, no audio files
- `game/src/main.js` — boot: live play, or one staged frame for `?shot=`
- `main.ts` — the hand-in: copies `game/` and `screenshots/`, writes `dossier.json`

## Screenshots

Four real renders of the game's own code, staged by simulating play forward
from a fresh world with a fixed seed (`shots.json` lists the queries):

1. `1-day.jpg` — mid-morning gathering
2. `2-dusk.jpg` — the campfire lit as light fades
3. `3-night.jpg` — wolves circling the fire
4. `4-dawn.jpg` — day two, walls up, sun rising

## Run it

Serve the repo statically and open `game/index.html` (for example
`python3 -m http.server` from the repo root, then
`http://localhost:8000/game/index.html`). To hand it in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
