# Harbor Ledger — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/alovin/makefun-harbor-diff/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/alovin/makefun-harbor-diff/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Built for the [make.fun bounty](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400): Make the best spot the difference game.

Two copies of the harbor hang side by side. Someone has re-entered the
right-hand copy in the ledger with a few details quietly changed — a buoy
repainted, a cat gone missing, a clock telling the wrong time. Find every
altered entry before the tide clock runs out.

Every scene is drawn entirely with canvas vector shapes in code: lighthouse,
crane, sailboat, fishing boat, market stalls, bunting, gulls and one
suspicious quay cat. No images, no libraries, no network requests — the game
plays fully offline.

## How to play

Open `game/index.html` in a desktop browser. That is all: plain static
files, no build step, no server needed.

- **Click either picture** where the two copies disagree. A correct find is
  ringed and numbered in **both** panels.
- A wrong guess shows a red ✗, costs **5 seconds** and **50 points**, and
  breaks your streak.
- Correct finds score 150 points, plus 25 per streak step. Finishing a
  scene banks a time bonus of 2 points per second left.
- The **Hint** button pulses a golden ring around one unfound difference
  (3 per scene, −100 points each).
- Finish with few mistakes to earn three stars.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Guess on either panel |
| Arrow keys / `WASD` | Move the crosshair on the right panel |
| `Enter` / `Space` | Guess at the crosshair (or confirm on menus) |
| `H` | Hint |
| `N` | Next scene (on the complete screen) |
| `R` | Restart the scene |
| `P` / `Esc` | Pause |
| `M` | Sound on/off |

## Scenes

1. **Dawn Harbor** — first light over the moorings. 8 differences, 3:30.
2. **Market Quay** — stalls open, gulls arguing. 8 differences, 3:30.
3. **Night Anchorage** — lamps lit, tide coming in. 8 differences, 4:00.

## Project layout

- `game/index.html` — page, HUD and styling.
- `game/src/levels.js` — the three scenes and their difference definitions.
- `game/src/scene.js` — the harbor painter (all vector shapes).
- `game/src/main.js` — game logic, input, overlays, screenshot states.
- `game/src/audio.js` — WebAudio bleeps, synthesized on the spot.
- `main.ts` — Node 22 entry point: copies `game/` and `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — vendored make.fun dossier library.
- `screenshots/` — real renders of the game (see `?shot=play`,
  `?shot=level2`, `?shot=night`, `?shot=win` for the frozen states).

Local check:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
