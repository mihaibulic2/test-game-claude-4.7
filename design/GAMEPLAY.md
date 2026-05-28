# Gameplay

## Controls

| Key | Action |
|-----|--------|
| `W` / `S` | Pitch down / up |
| `A` / `D` | Yaw left / right |
| `Shift` | Boost (consumes fuel) |
| `Space` or `Mouse1` | Fire light-pollen |
| `R` | Bloom Pulse (radial AoE, 6s CD) |
| `Esc` | Pause / Resume |
| `T` | Skip story / Continue |
| `Enter` | Start game / Restart on game-over |

The ship always thrusts gently forward at base speed. `Shift` boosts. There
is no reverse — you turn around. This keeps the control surface tiny and
predictable.

## Numbers (initial; tuned by playtest)

| Param | Value |
|---|---|
| Ship base speed | 26 u/s |
| Boost speed | 52 u/s |
| Fuel max / regen | 100 / 18 per sec |
| Boost cost | 35 per sec |
| Turn rate | 1.9 rad/s yaw, 1.5 rad/s pitch |
| Bullet speed | 95 u/s |
| Bullet life | 1.4 s |
| Fire rate | 7 / s (single), 7 / s × 3 streams when Triple Bloom |
| Bloom Pulse radius | 18 u |
| Bloom Pulse cooldown | 6 s |
| Combo window | 3.0 s |
| Lives | 3 |
| Power-up duration | 12 s |
| Heart drop chance | 8% on Hulk kill, 2% on others |
| Sparkle Shield drop | 5% on any kill |
| Triple Bloom drop | 6% on any kill |
| Time Petal drop | 4% on any kill |
| Boss HP per level | 80, 120, 160, 220, 320 |

## Scoring

```
Dust Mite    50    Thorn Drone  120   Bramble Hulk  300
Hollow Wisp 180   Boss tick     40    Seed Star      75
Combo: score *= 1 + 0.1 * (combo - 1) (capped at +200%)
```

Combo increments on any kill or pickup, decays after 3 s without a hit.

## Level Pacing

Each level is a continuous wave script (a sequence of `{at: tSec, spawn: kind}`).
At the end of the script, the **Sector Heart** spawns. Defeating it triggers a
story beat and advances `level`.

| Lv | Theme | Length | Wave Composition | Boss HP |
|----|-------|--------|------------------|---------|
| 1 | Petal Drift (pink) | 75 s | Mites only, gentle | 80 |
| 2 | Velvet Nebula (cyan) | 90 s | Mites + Drones | 120 |
| 3 | Lavender Vault (purple) | 100 s | Drones + Hulks | 160 |
| 4 | Mint Hollow (mint) | 110 s | Wisps + Drones + Hulks | 220 |
| 5 | Gold Cathedral (sunset) | 130 s | All kinds, dense | 320 |

## Failure & Recovery

- Lose all 3 lives → **Game Over** screen with score; press `Enter` to restart.
- No save state. A run is a run.
- On a hit, you flash invulnerable for 1.4 s and screen-shake.
- On level clear, story beat appears with a continue prompt.

## Juice Checklist

- Camera shake on hit, kill, bloom pulse, boss tick
- Particle burst on every enemy death (color matches enemy)
- Sparkle trail behind the ship at all times
- Stretchy ship squash on boost
- Slow-mo (~0.4s, 0.4 timescale) when bloom pulse fires
- Hit flash: enemies flash white for 60ms
- Pickup ding: rising chime, slight time-stretch on combo > 5
