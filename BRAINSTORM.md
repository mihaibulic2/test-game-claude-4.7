# BRAINSTORM — Petal Drive

> A cute-but-cinematic 3D space game. Pilot a flower-shaped starship through a
> dying galaxy and replant the stars. Built with Three.js, runs from a single
> local `index.html`.

---

## North-Star Pitch

You are **Mochi**, the last apprentice of the Sky Gardeners — a celestial order
that tended the stars before the **Hollow** came and started unraveling them.
Armed with the **Petal Drive**, a flower-shaped starship that fires light-pollen
beams, you fly into wilted sectors of space, defeat Hollow Shards, and replant
**Seed Stars** to bring the galaxy back to bloom.

It should feel like _Studio Ghibli + No Man's Sky + a bullet-hell arcade game_,
but never retro: soft pastel neon, bloom, depth-of-field, particle dust.

## Priorities (set by user)

1. **It must work.** First-run reliability beats everything.
2. **Fun.** Tight, responsive controls. Snappy feedback. Quick failure recovery.
3. **A/V impressive.** Bloom, particles, screen-shake, juicy SFX. Pastel neon.
4. **Cute.** Round shapes, sparkles, soft colors, friendly story tone.

## Core Loop

`Fly → Shoot → Collect Seed Stars → Survive waves → Defeat sector heart → Story beat → Next sector`

A run takes ~15-20 minutes if you don't die. Levels are short (≈90-120s each)
so failure is cheap and the game feels like a session, not a marathon.

## Player Verbs

- **Fly** (WASD + mouse look on yaw/pitch via Q/E for roll-free control)
- **Boost** (Shift) — quick burst, limited fuel that regenerates
- **Shoot** (Space or Left Click) — auto-fire forward light-pollen
- **Bloom Pulse** (R) — radial AoE that clears nearby bullets/enemies, on cooldown
- **Pause / Story** (Escape / T)

We deliberately do _not_ include strafe in/out — keeps the control surface small
and reliable to test.

## Progression

- **5 sectors** (a.k.a. levels). Each is a themed arena with:
  - A palette (pink → cyan → lavender → mint → gold-sunset)
  - A wave script (kind & count of enemies, spacing)
  - A **Sector Heart** mini-boss at the end (level 5's heart is the true final boss)
- **Lives:** 3 hearts. Pickup `Petal Heart` on rare drops to restore one.
- **Score:** every kill, pickup, and survival second adds points.
  - Combo multiplier increases as long as you keep hitting things within 3s.
- **Power-ups (timed, 12s):**
  - **Triple Bloom** — fires 3 streams
  - **Sparkle Shield** — absorbs one hit
  - **Time Petal** — slows enemies & bullets to 50%

## Enemies

- **Dust Mites** — slow, weak, swarm in arcs. Pop satisfyingly into pink confetti.
- **Thorn Drones** — fire single aimed bullets. Mid threat.
- **Bramble Hulks** — large, beefy, fire bullet rings on death.
- **Hollow Wisps** — fast & weaving, chase the player.
- **Sector Heart** (boss) — large rotating crystalline orb with phases:
  1. Petal-burst attack
  2. Ringed bullets
  3. Summons Wisps

## Story Beats (one per sector)

Delivered as 2-3 lines of typewritten text between levels. See `design/STORY.md`
for the full script. The tone is gentle, hopeful, a little melancholy.

## Tech Decisions (why these)

- **Three.js** via CDN import map → no install needed by the user.
- **Vite + Vitest** at dev time for ES modules + unit tests. We ship a
  pre-built `dist/index.html` so the user just opens a file.
- **Pure-logic core** (no DOM/Three imports) in `src/core/` so it is fully
  unit-testable in Node.
- **WebAudio API** for procedural SFX — zero asset files.
- **No external textures.** All visuals are procedural geometry + materials so
  the build is one HTML + one JS file, no asset loading races.

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Postprocessing breaks on some GPUs | Detect WebGL2; fall back to plain renderer if `EffectComposer` fails |
| Audio blocked by browser autoplay policy | Initialize WebAudio only after first user input |
| `file://` blocks ES modules | Ship a Vite-bundled single `dist/index.html` with inlined assets |
| Frame drops on weak machines | Cap particle counts, use shared geometries/materials, frustum-cull bullets |
| Input feels floaty | Velocity-based with damping; cap top speed; aim assist on shots |

## Out of Scope (on purpose)

- Multiplayer
- Save files (one session, one run — restart from level 1 on death-out)
- Mobile / touch controls
- High-res asset pipeline
