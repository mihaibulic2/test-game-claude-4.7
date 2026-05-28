// Rate-based enemy spawner. Pure (returns intents; render layer creates meshes).

import { lerp } from './physics.js';
import { pickWeighted } from './level.js';

export function makeSpawner() {
  return { t: 0, accum: 0, bossSpawned: false };
}

export function resetSpawner(s) {
  s.t = 0;
  s.accum = 0;
  s.bossSpawned = false;
}

// Returns: { spawnBoss: bool, spawnEnemy: string|null }
export function tickSpawner(spawner, level, dt, prng) {
  spawner.t += dt;
  // Peace bubble at the start of the level — no enemies for a few seconds
  // so the player can take in the world and read the tutorial cards.
  const peace = level.peaceTime || 0;
  if (spawner.t < peace) {
    return { spawnBoss: false, spawnEnemy: null };
  }
  if (spawner.t >= level.duration) {
    if (!spawner.bossSpawned) {
      spawner.bossSpawned = true;
      return { spawnBoss: true, spawnEnemy: null };
    }
    return { spawnBoss: false, spawnEnemy: null };
  }
  // Ramp the spawn rate after the peace window, not from t=0.
  const u = Math.max(0, Math.min(1, (spawner.t - peace) / Math.max(0.001, level.duration - peace)));
  const rate = lerp(level.spawnRate.start, level.spawnRate.end, u);
  spawner.accum += rate * dt;
  if (spawner.accum >= 1) {
    spawner.accum -= 1;
    const kind = pickWeighted(level.enemyMix, prng);
    return { spawnBoss: false, spawnEnemy: kind };
  }
  return { spawnBoss: false, spawnEnemy: null };
}
