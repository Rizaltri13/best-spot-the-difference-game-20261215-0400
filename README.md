# Dua Pasar Senja — Cari Bedanya

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Rizaltri13/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Rizaltri13/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original Indonesian spot-the-difference game built for the [make.fun best-spot-the-difference-game-20261215-0400 bounty](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400): two near-identical pictures stand side by side — a dusk market, a dawn harbour, a festival night in the village — and somewhere between them a handful of details quietly changed. A lantern turned teal. A cat vanished from the crates. The lighthouse went dark. Find every difference before the clock runs out.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

- **Click either picture** on a difference — a ring marks it on both, the counter drops, points climb (finds in quick succession build a combo)
- **Wrong click** — −30 points and −5 seconds, with a red cross where you guessed
- **H / PETUNJUK** — a hint ring pulses around one hidden difference (3 per scene, −40 points)
- **Arrows/WASD + Enter** — move the crosshair across both pictures and mark with the keyboard
- **R** restart scene · **P** pause · **M** mute

Three scenes raise the stakes: Pasar Senja hides 5 differences, Pelabuhan Fajar 7, Kampung Malam Festival 9 — smaller, subtler, and planted by design (vanishing objects, colour swaps, count changes, flipped patterns, one extra boat on the horizon). Each scene is timed, scored with a time bonus, and rated 1–3 stars; finish all three for a final rank from Pejalan Senja to Mata Elang Pasar.

## How it is built

Plain Canvas 2D + WebAudio, no libraries, no assets, no build step, no network. Every scene is drawn procedurally from shapes — market stalls with striped awnings, lantern strings, sailboats, a lighthouse, festival bunting — and every sound is synthesized (finds climb a pentatonic ladder with your combo). The source is split one job per file under `game/src/`: `config.js` (stage, panels, scoring), `random.js` (seeded scatter), `scenes.js` (the three scenes and their planted differences), `art.js` (the procedural painters, one branch per trick), `logic.js` (the pure hunt rules: hit-testing, penalties, hints, stars), `input.js` (mouse + keyboard crosshair), `render.js` (HUD, markers, screens), `audio.js` (synthesized sound), `shots.js` (staged screenshot states) and `main.js` (boot and loop), plus `main.ts`, `serve.ts`, `shots.json`, `vendor/makefun-game.ts` (kit copy unchanged), `LICENSE`, `.makefun/owner.json`. Rule tests live in `tests/logic.test.mjs` (`node tests/logic.test.mjs`).

Hand the entry in with `MAKEFUN_OUTPUT_DIR=out node main.ts`; it copies `game/` and `screenshots/` to the output and writes `dossier.json` via the vendored make.fun library.
