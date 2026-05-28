# Petal Drive — Project Guide

A cute 3D space game in Three.js. Pilot the Petal Drive, replant the stars.

## Quick map

- `BRAINSTORM.md` — product vision, priorities, scope.
- `design/ARCHITECTURE.md` — layering: pure `core/`, Three-touching `render/`.
- `design/GAMEPLAY.md` — controls, numbers, level pacing, scoring.
- `design/STORY.md` — full story script (5 sectors + endings).
- `design/ART.md` — palette, ship, enemies, VFX, HUD, postprocessing.

## Commands

```
npm install      # once
npm test         # run unit tests (Vitest)
npm run dev      # local dev server with HMR
npm run build    # produce dist/index.html  (self-contained, opens from file://)
```

## Run the game (no install needed)

`dist/index.html` is committed. Open it in any modern browser:

```
open dist/index.html
```

## Code rules

1. `src/core/**` is pure JS — **no DOM, no Three.js, no browser globals**, no
   `Math.random()`. Everything deterministic and unit-testable in Node.
2. `src/render/**` is the only place that may touch Three.js, `document`,
   `window`, audio, or input listeners.
3. Render reads core state; render never mutates it.
4. New game-logic feature ⇒ new test. TDD is the norm here.

## Tick contract

`game.tick(state, intents, dt)` advances state by `dt` seconds based on
`intents` from input. `dt` is clamped to ≤ 1/30 to survive alt-tab pauses.

## Layout

```
src/
  core/      pure logic, unit tested
  render/    Three.js scene + UI
  main.js    boot + rAF loop
test/        Vitest specs mirroring src/core layout
dist/        built artifact (committed, opens from file://)
```
