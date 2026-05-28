import { describe, it, expect } from 'vitest';
import {
  ENEMY, BULLET_RADIUS, spawnEnemy, spawnBoss, spawnBullet, spawnPickup,
  updateBullets, updateEnemies, updatePlayerFire, updatePickups,
  resolveCollisions, tryBloomPulse, PULSE_RADIUS,
} from '../src/core/combat.js';
import { V } from '../src/core/physics.js';
import { makeShip } from '../src/core/ship.js';
import { makeScoring } from '../src/core/scoring.js';
import { makePowerups, applyPickup } from '../src/core/powerups.js';
import { makePrng } from '../src/core/prng.js';
import { LEVELS } from '../src/core/level.js';

function freshState() {
  return {
    ship: makeShip(),
    bullets: [],
    enemies: [],
    pickups: [],
    scoring: makeScoring(),
    powerups: makePowerups(),
    prng: makePrng(1),
    events: [],
    fireCooldown: 0,
    pulseCooldown: 0,
  };
}

describe('combat — bullets', () => {
  it('bullets move along their velocity and expire', () => {
    const st = freshState();
    spawnBullet(st, V(0, 0, 0), V(0, 0, -1), 'player');
    const b = st.bullets[0];
    const z0 = b.pos.z;
    updateBullets(st, 0.5);
    expect(st.bullets[0].pos.z).toBeLessThan(z0);
    // Burn down life.
    for (let i = 0; i < 10; i++) updateBullets(st, 0.5);
    expect(st.bullets.length).toBe(0);
  });

  it('bullets far away are culled', () => {
    const st = freshState();
    spawnBullet(st, V(500, 0, 0), V(1, 0, 0), 'player');
    updateBullets(st, 0.01);
    expect(st.bullets.length).toBe(0);
  });
});

describe('combat — player fire', () => {
  it('fires when intents.fire and cooldown elapsed', () => {
    const st = freshState();
    updatePlayerFire(st, { fire: true }, 0.01);
    expect(st.bullets.length).toBe(1);
    expect(st.bullets[0].owner).toBe('player');
  });

  it('respects fire cooldown', () => {
    const st = freshState();
    updatePlayerFire(st, { fire: true }, 0.01);
    updatePlayerFire(st, { fire: true }, 0.01);
    expect(st.bullets.length).toBe(1);
  });

  it('triple bloom fires 3 bullets at once', () => {
    const st = freshState();
    applyPickup(st.powerups, 'triple');
    updatePlayerFire(st, { fire: true }, 0.01);
    expect(st.bullets.length).toBe(3);
  });

  it('intents.aim re-aims bullets toward a world point', () => {
    const st = freshState();
    // Ship at origin, aim at +X (to the right of straight ahead).
    updatePlayerFire(st, { fire: true, aim: V(50, 0, 0) }, 0.01);
    expect(st.bullets.length).toBe(1);
    const v = st.bullets[0].vel;
    // Velocity should be mostly +X, not -Z.
    expect(v.x).toBeGreaterThan(Math.abs(v.z));
  });

  it('no aim provided → bullets go along ship forward (-Z by default)', () => {
    const st = freshState();
    updatePlayerFire(st, { fire: true }, 0.01);
    expect(st.bullets[0].vel.z).toBeLessThan(0);
    expect(Math.abs(st.bullets[0].vel.x)).toBeLessThan(0.01);
  });
});

describe('combat — enemy spawning & AI', () => {
  it('mite chases the ship', () => {
    const st = freshState();
    spawnEnemy(st, 'mite', V(0, 0, -30));
    const before = st.enemies[0].pos.z;
    updateEnemies(st, 0.5, st.prng);
    // Ship at origin, mite at -Z → mite should move toward 0 (z increases).
    expect(st.enemies[0].pos.z).toBeGreaterThan(before);
  });

  it('drone fires bullets when in range', () => {
    const st = freshState();
    spawnEnemy(st, 'drone', V(0, 0, -50));
    st.enemies[0].cooldown = 0; // force fire
    updateEnemies(st, 0.05, st.prng);
    const enemyBullets = st.bullets.filter((b) => b.owner === 'enemy');
    expect(enemyBullets.length).toBeGreaterThanOrEqual(1);
  });

  it('boss spawns with correct HP', () => {
    const st = freshState();
    spawnBoss(st, LEVELS[0]);
    expect(st.enemies.length).toBe(1);
    expect(st.enemies[0].kind).toBe('boss');
    expect(st.enemies[0].hp).toBe(LEVELS[0].bossHp);
  });
});

describe('combat — collisions', () => {
  it('player bullet kills a mite, drops scoring, emits kill event', () => {
    const st = freshState();
    spawnEnemy(st, 'mite', V(0, 0, -3));
    spawnBullet(st, V(0, 0, -3), V(0, 0, 0), 'player');
    resolveCollisions(st);
    expect(st.enemies.length).toBe(0);
    expect(st.bullets.length).toBe(0);
    expect(st.scoring.score).toBeGreaterThan(0);
    expect(st.events.some((e) => e.type === 'kill')).toBe(true);
  });

  it('boss takes hits without instant death', () => {
    const st = freshState();
    spawnBoss(st, LEVELS[0]);
    const start = st.enemies[0].hp;
    spawnBullet(st, st.enemies[0].pos, V(0, 0, 0), 'player');
    resolveCollisions(st);
    expect(st.enemies[0].hp).toBe(start - 1);
  });

  it('enemy bullet hits ship → life lost, invuln set', () => {
    const st = freshState();
    spawnBullet(st, V(0, 0, 0), V(0, 0, 0), 'enemy');
    resolveCollisions(st);
    expect(st.scoring.lives).toBe(2);
    expect(st.ship.invuln).toBeGreaterThan(0);
  });

  it('shield powerup absorbs one hit and is consumed', () => {
    const st = freshState();
    applyPickup(st.powerups, 'shield');
    spawnBullet(st, V(0, 0, 0), V(0, 0, 0), 'enemy');
    resolveCollisions(st);
    expect(st.scoring.lives).toBe(3);
    expect(st.powerups.shield).toBe(0);
  });

  it('contact damage on touching an enemy', () => {
    const st = freshState();
    spawnEnemy(st, 'mite', V(0, 0, 0));
    resolveCollisions(st);
    expect(st.scoring.lives).toBe(2);
  });

  it('game over event when out of lives', () => {
    const st = freshState();
    st.scoring.lives = 1;
    spawnBullet(st, V(0, 0, 0), V(0, 0, 0), 'enemy');
    resolveCollisions(st);
    expect(st.scoring.lives).toBe(0);
    expect(st.events.some((e) => e.type === 'gameover')).toBe(true);
  });

  it('pickup grants powerup and is consumed', () => {
    const st = freshState();
    spawnPickup(st, 'triple', V(0, 0, 0));
    resolveCollisions(st);
    expect(st.powerups.triple).toBeGreaterThan(0);
    expect(st.pickups.length).toBe(0);
  });

  it('heart pickup restores a life', () => {
    const st = freshState();
    st.scoring.lives = 1;
    spawnPickup(st, 'heart', V(0, 0, 0));
    resolveCollisions(st);
    expect(st.scoring.lives).toBe(2);
  });

  it('level clear event when boss dies', () => {
    const st = freshState();
    spawnBoss(st, LEVELS[0]);
    st.enemies[0].hp = 1;
    spawnBullet(st, st.enemies[0].pos, V(0, 0, 0), 'player');
    resolveCollisions(st);
    expect(st.events.some((e) => e.type === 'levelclear')).toBe(true);
  });

  it('invuln prevents repeated damage', () => {
    const st = freshState();
    st.ship.invuln = 1;
    spawnBullet(st, V(0, 0, 0), V(0, 0, 0), 'enemy');
    resolveCollisions(st);
    expect(st.scoring.lives).toBe(3);
  });
});

describe('combat — bloom pulse', () => {
  it('destroys nearby enemy bullets but spares player bullets', () => {
    const st = freshState();
    spawnBullet(st, V(0, 0, 0), V(0, 0, -1), 'enemy');
    spawnBullet(st, V(0, 0, 0), V(0, 0, -1), 'player');
    expect(tryBloomPulse(st)).toBe(true);
    expect(st.bullets.length).toBe(1);
    expect(st.bullets[0].owner).toBe('player');
  });

  it('damages nearby enemies', () => {
    const st = freshState();
    spawnEnemy(st, 'hulk', V(0, 0, -5));
    const hp0 = st.enemies[0].hp;
    tryBloomPulse(st);
    expect(st.enemies[0].hp).toBeLessThan(hp0);
  });

  it('does not damage far enemies', () => {
    const st = freshState();
    spawnEnemy(st, 'hulk', V(0, 0, -PULSE_RADIUS - 5));
    const hp0 = st.enemies[0].hp;
    tryBloomPulse(st);
    expect(st.enemies[0].hp).toBe(hp0);
  });

  it('respects cooldown', () => {
    const st = freshState();
    expect(tryBloomPulse(st)).toBe(true);
    expect(tryBloomPulse(st)).toBe(false);
  });
});
