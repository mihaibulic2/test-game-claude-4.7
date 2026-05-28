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
  if (spawner.t >= level.duration) {
    if (!spawner.bossSpawned) {
      spawner.bossSpawned = true;
      return { spawnBoss: true, spawnEnemy: null };
    }
    return { spawnBoss: false, spawnEnemy: null };
  }
  const u = Math.max(0, Math.min(1, spawner.t / level.duration));
  const rate = lerp(level.spawnRate.start, level.spawnRate.end, u);
  spawner.accum += rate * dt;
  if (spawner.accum >= 1) {
    spawner.accum -= 1;
    const kind = pickWeighted(level.enemyMix, prng);
    return { spawnBoss: false, spawnEnemy: kind };
  }
  return { spawnBoss: false, spawnEnemy: null };
}
