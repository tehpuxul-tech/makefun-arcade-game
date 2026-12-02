# makefun-arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/tehpuxul-tech/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/tehpuxul-tech/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

## Ojek Kilat — arcade game

A fast arcade dodger set on a Jakarta street. You ride an ojek (motorbike
taxi) down three lanes of traffic: dodge sedans, angkot minibuses, buses,
trucks and potholes, grab rupiah coins, and chain near-misses into combos.
One rule learned in ten seconds, a hundred rounds to master: every wave
is faster and busier than the last.

- **Score at the top**, lives (helmets) in the top-right corner, wave
  number top-left, and a game-over screen with the final score.
- **Risk pays:** a near miss is worth +15 × combo, a boost doubles the
  score but the road scrolls 1.5× faster.
- **Pickups:** coins (+10), stars (+50 and a 3-second shield), nasi
  bungkus (+1 life, or +100 when already full).
- **Controls:** ← → / A D to change lane, ↑ ↓ / W S to nudge up and down,
  Space to boost, P to pause, M to mute. Mouse: click left/right to steer,
  bottom-right button to boost.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/ in desktop Chrome and play. The game is
plain static files under `game/` — no build step, no network.

## Files

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`.
- `game/` — the playable game: `index.html` plus `src/` (config, random,
  world, input, render, audio, shots, main). Vanilla JS + canvas, no
  dependencies.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `screenshots/` — 4 real renders of the game's own code (title, wave 2,
  wave 4, game over).

---

<sub>Entered on [make.fun](https://make.fun/?ref=3zpa4ve3&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
