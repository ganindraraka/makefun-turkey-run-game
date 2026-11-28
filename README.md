# makefun-turkey-run-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ganindraraka/makefun-turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ganindraraka/makefun-turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run: Escape the Farm** — a side-scrolling escape game in the browser. You are a turkey
running for its life from a pitchfork-wielding farmer, dodging fences, hay bales and ovens, jumping
the low carving knives and sliding under the high ones, and eating corn for points as you flee from
the farmyard through the barn and into the kitchen. Reach the kitchen door to escape.

Plain HTML5 canvas and ES modules, no library and no network: `game/index.html` and its modules run
as they are in a desktop browser. The world, the renderer and the ten scenes are hand-written; a
fixed `?seed=N` makes any run — and any screenshot — reproducible.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Play: **Space** or **↑** jump · **↓** slide · **← →** (or **A D**) weave · **P** pause.
Land on a corn cob to score, catch a bucket of water to soak the farmer and slow his chase, and
keep three lives as he closes the gap.

## Screenshots

`node shots.mjs` renders the four shipped frames (`shots.json`) from the game's own staged scenes:
the title, a run mid-chase with the live HUD, the caught screen and the escaped screen.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
