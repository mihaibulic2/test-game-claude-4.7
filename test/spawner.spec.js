import { describe, it, expect } from 'vitest';
import { makeSpawner, tickSpawner, resetSpawner } from '../src/core/spawner.js';
import { LEVELS, pickWeighted } from '../src/core/level.js';
import { makePrng } from '../src/core/prng.js';

describe('spawner', () => {
  it('spawns nothing on tiny dt before threshold', () => {
    const s = makeSpawner();
    const prng = makePrng(1);
    const r = tickSpawner(s, LEVELS[0], 0.01, prng);
    expect(r.spawnEnemy).toBe(null);
    expect(r.spawnBoss).toBe(false);
  });

  it('emits enemies over time at level 1 rate (gentle ramp post-peace)', () => {
    const s = makeSpawner();
    const prng = makePrng(1);
    let n = 0;
    for (let i = 0; i < 7500; i++) {
      const r = tickSpawner(s, LEVELS[0], 0.01, prng);
      if (r.spawnEnemy) n++;
      if (r.spawnBoss) break;
    }
    // L1 rate 0.35→0.95 over ~69s ≈ ~45 enemies. Wide window for slack.
    expect(n).toBeGreaterThan(20);
    expect(n).toBeLessThan(120);
  });

  it('respects peaceTime — no enemies spawn in the peace bubble', () => {
    const s = makeSpawner();
    const prng = makePrng(1);
    let n = 0;
    // Simulate just the first 5 seconds of level 1 (peaceTime = 6).
    for (let i = 0; i < 500; i++) {
      const r = tickSpawner(s, LEVELS[0], 0.01, prng);
      if (r.spawnEnemy) n++;
    }
    expect(n).toBe(0);
  });

  it('boss spawns exactly once at end of level', () => {
    const s = makeSpawner();
    const prng = makePrng(1);
    let bossCount = 0;
    for (let i = 0; i < 20000; i++) {
      const r = tickSpawner(s, LEVELS[0], 0.01, prng);
      if (r.spawnBoss) bossCount++;
    }
    expect(bossCount).toBe(1);
  });

  it('reset clears state', () => {
    const s = makeSpawner();
    s.t = 50; s.accum = 0.7; s.bossSpawned = true;
    resetSpawner(s);
    expect(s).toEqual({ t: 0, accum: 0, bossSpawned: false });
  });

  it('pickWeighted is deterministic given seed', () => {
    const mix = { a: 1, b: 1, c: 1 };
    const a = makePrng(42), b = makePrng(42);
    expect(pickWeighted(mix, a)).toBe(pickWeighted(mix, b));
  });

  it('pickWeighted respects weights (rough)', () => {
    const mix = { a: 0.01, b: 9.99 };
    const prng = makePrng(7);
    const counts = { a: 0, b: 0 };
    for (let i = 0; i < 1000; i++) counts[pickWeighted(mix, prng)]++;
    expect(counts.b).toBeGreaterThan(900);
  });
});
