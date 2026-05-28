# Art Direction

> "Studio Ghibli does a bullet hell in a perfume cloud."

## Palette (per sector)

| Sector | Primary | Accent | Fog | Mood |
|---|---|---|---|---|
| 1 Petal Drift | `#ffb4d8` pink | `#fff0fa` cream | `#3a1a2e` | curious, hopeful |
| 2 Velvet Nebula | `#80e8ff` cyan | `#c4f4ff` mint-white | `#0e2a3a` | spacious, dreamy |
| 3 Lavender Vault | `#b89bff` lavender | `#f0e6ff` pearl | `#1c1238` | sacred, hushed |
| 4 Mint Hollow | `#9fffd0` mint | `#e8fff0` pale-mint | `#0d2a22` | uneasy, lush |
| 5 Gold Cathedral | `#ffd07a` gold | `#fff0c8` champagne | `#2b1a0a` | triumphant, warm |

All colors land in the "soft-neon pastel" zone: bright, but never saturated past
~70%. Bloom does the rest.

## Ship — the Petal Drive

- Silhouette: a four-petaled flower fused to a teardrop hull.
- Body: pearl-white, soft-shaded with rim-light.
- Four petals: cycle through sector accent color, slow-wave wobble.
- Thrusters: two pink hearts at the back, pulsing.
- Headlight: a single warm cream point-light forward.
- Trail: faint sparkle ribbon + scattered petals.

Mesh = small set of round primitives (sphere body + scaled spheres for petals
+ small cone for nose). Rounded everywhere; no sharp angles.

## Enemies

- **Dust Mite** — tiny round blob, sector primary color, two black dot eyes.
  Wobbles. Pops into confetti.
- **Thorn Drone** — small cube w/ chamfered edges, faint glow grid, single
  red dot for the firing eye.
- **Bramble Hulk** — chunky icosahedron with little spikes, slow rotation,
  pulses gently.
- **Hollow Wisp** — translucent tube/strip, looks like a ribbon of dark cloth
  with a single white dot inside. Trails purple.
- **Sector Heart (boss)** — a large icosahedron made of plates that float
  apart with a glowing core. Rotates. In phase 3, sheds plates.

## VFX

- **Nebula** — large back-facing additive sprites + a scattered particle
  cloud. Slowly drifts.
- **Starfield** — points geometry, 3000+ stars, twinkle via shader-free
  per-frame size jitter on a subset.
- **Bullet pollen** — small round mesh with additive emissive, slight trail
  via stretched billboard.
- **Bloom Pulse** — expanding ring (torus that scales + fades).
- **Explosion** — 12-20 small particles + 1 flat ring + emissive flash.
- **Pickup** — sparkle burst, color matches kind.

## Post-processing

- **UnrealBloom** (threshold 0.6, strength 1.2, radius 0.5).
- **Vignette** via fragment in a final pass or a CSS gradient overlay.
- Tonemap: ACES filmic if available, else linear.

## HUD

- Top-left: 3 pink heart icons (CSS, no images).
- Top-center: sector name in soft pearl text, slow fade in/out at level start.
- Top-right: SCORE + COMBO ×n.
- Bottom-left: BOOST fuel bar (pink → fades when empty).
- Bottom-right: BLOOM PULSE cooldown ring.
- Center: subtle radial vignette + crosshair (a tiny petal mark).

Font: `Inter`, system fallback. No "space pixel" fonts — that's retro.

## Animations

- Ship petals: sine wobble 0.7Hz.
- Boss plates: drift outward on hit, reseat on cooldown.
- Camera: gentle constant drift (very low amplitude noise) for "alive" feel.
- All easing: cubic in-out unless impact (then ease-out + screen shake).
