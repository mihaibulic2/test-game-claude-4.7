# Architecture

## Layers

```
┌──────────────────────────────────────────────────────────────────────┐
│  src/main.js  — boots renderer, audio, input, game; rAF loop         │
├──────────────────────────────────────────────────────────────────────┤
│  src/render/        (Three.js only here)                              │
│   • scene.js        scene, camera, lights, postprocessing             │
│   • ship.js         player ship mesh, thruster trail                  │
│   • enemies.js      enemy meshes + pooling                            │
│   • bullets.js      bullet meshes + pooling                           │
│   • nebula.js       starfield + nebula clouds                         │
│   • particles.js    explosion / sparkle / pickup particles            │
│   • hud.js          DOM HUD: hearts, score, combo, fuel               │
│   • story.js        DOM typewriter overlay                            │
│   • audio.js        WebAudio procedural SFX + ambient pad             │
│   • input.js        WASD/Space/Shift/R/Esc/T handlers                 │
├──────────────────────────────────────────────────────────────────────┤
│  src/core/          (pure JS — NO DOM/Three imports — unit-tested)    │
│   • game.js         top-level state machine (Menu/Play/Story/...)     │
│   • physics.js      vec3 math helpers, AABB+sphere collisions         │
│   • ship.js         player physics (pos/vel/heading, damping)         │
│   • spawner.js      level/wave script, deterministic from seed        │
│   • combat.js       bullet/enemy update + collision results           │
│   • powerups.js     timed power-up state                              │
│   • scoring.js      score + combo + lives + level transitions         │
│   • level.js        level definitions (palette, waves, boss)          │
│   • prng.js         seeded RNG (mulberry32)                           │
└──────────────────────────────────────────────────────────────────────┘
```

The render layer reads from core state each frame and updates meshes. It
never mutates core state — input flows in, state evolves, render syncs out.

## Tick Order

```
input.read()                → intents { thrust, turn, fire, pulse, boost, pause }
game.tick(intents, dt)      → pure: state' = f(state, intents, dt)
render.sync(state)          → meshes follow state
postprocessing.render()
```

`dt` is clamped to `[0, 1/30]` so a long stall (alt-tab) doesn't teleport
everything through walls.

## State Shape (core/game.js)

```js
{
  phase: 'menu' | 'story' | 'play' | 'gameover' | 'victory',
  level: 0..4,
  storyBeat: 0..5,         // which story screen we're on
  ship: { pos, vel, heading[yaw,pitch], hp, fuel },
  bullets: [{ pos, vel, life, owner }],
  enemies: [{ kind, pos, vel, hp, ai, cooldown }],
  pickups: [{ kind, pos, life }],
  powerups: { triple: t, shield: bool, slow: t },
  score: 0, combo: 1, comboTimer: 0, lives: 3,
  bossPhase: 0, bossHP: 0,
  events: [],              // transient: 'kill', 'hit', 'pickup', 'levelclear'
  prng,
}
```

`events` is consumed by the render layer each tick (for screen-shake, SFX,
particles) and then cleared.

## Build & Distribution

- Dev: `npm run dev` → Vite serves `/` with HMR.
- Test: `npm test` → Vitest runs all `test/*.spec.js` (Node, jsdom).
- Ship: `npm run build` → Vite emits `dist/index.html` + bundled JS, **fully
  self-contained**, opens from `file://`.

`vite.config.js` sets `base: './'` and inlines small assets so the bundle is
truly portable.

## Coding Rules

- Core never imports DOM, Three, or browser globals.
- Core functions are pure where possible. Where mutation is cheaper, the
  function takes the state object and returns nothing — but the boundary is
  clear.
- Render layer is allowed to use `THREE.*`, `document.*`, `window.*`.
- No `Math.random()` in core — only the seeded PRNG. Tests stay deterministic.
