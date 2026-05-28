// Bullets, enemies, collisions. Pure.
//
// Events emitted into state.events (consumed by render layer for VFX/SFX):
//   { type: 'kill', kind, pos }
//   { type: 'hit', pos }        — player took a hit (or shield absorbed)
//   { type: 'shield' }
//   { type: 'pickup', kind, pos }
//   { type: 'shoot', owner, pos }
//   { type: 'pulse', pos }
//   { type: 'levelclear' }
//   { type: 'gameover' }
//   { type: 'victory' }

import {
  V, add, sub, scale, normalize, len, lenSq, distSq, forward, spheresHit,
} from './physics.js';
import { makePrng } from './prng.js';
import { addPoints, pointsFor, loseLife, gainLife, breakCombo } from './scoring.js';
import { applyPickup, consumeShield, isActive, timeScale } from './powerups.js';
import { SHIP_RADIUS, SHIP_INVULN_TIME } from './ship.js';

// --- enemy stats ---
export const ENEMY = {
  // Mites are slower so they read as harmless drifters, not chasers.
  // Hitboxes are slightly generous (radius vs render scale) so aim is fair.
  mite:  { hp: 1, radius: 1.3, speed: 4.5, contact: 1 },
  drone: { hp: 2, radius: 1.4, speed: 9,   contact: 1 },
  hulk:  { hp: 5, radius: 2.6, speed: 4.5, contact: 1 },
  wisp:  { hp: 1, radius: 1.2, speed: 13,  contact: 1 },
  boss:  { hp: 80, radius: 6.2, speed: 4,  contact: 1 },
};

// --- bullets ---
export const BULLET_SPEED = 95;
export const BULLET_LIFE = 1.4;
export const BULLET_RADIUS = 0.5;
export const ENEMY_BULLET_SPEED = 38;
export const ENEMY_BULLET_LIFE = 3.0;

// --- player firing ---
export const FIRE_INTERVAL = 1 / 7;
export const TRIPLE_SPREAD_DEG = 12;

// --- bloom pulse ---
export const PULSE_RADIUS = 18;
export const PULSE_COOLDOWN = 6;

export function spawnEnemy(state, kind, pos) {
  const stats = ENEMY[kind];
  if (!stats) return;
  state.enemies.push({
    kind,
    pos: { ...pos },
    vel: V(0, 0, 0),
    hp: stats.hp,
    radius: stats.radius,
    cooldown: 1.0 + state.prng.next() * 1.5,
    phase: state.prng.next() * Math.PI * 2,
    flash: 0,
    bossPhase: 0,
  });
}

export function spawnBoss(state, level) {
  const stats = ENEMY.boss;
  state.enemies.push({
    kind: 'boss',
    pos: V(0, 0, -60),
    vel: V(0, 0, 0),
    hp: level.bossHp,
    maxHp: level.bossHp,
    radius: stats.radius,
    cooldown: 2,
    phase: 0,
    flash: 0,
    bossPhase: 0,
  });
}

export function spawnBullet(state, pos, dir, owner = 'player', speed = BULLET_SPEED, life = BULLET_LIFE) {
  state.bullets.push({
    pos: { ...pos },
    vel: scale(normalize(dir), speed),
    life,
    owner,
  });
  state.events.push({ type: 'shoot', owner, pos: { ...pos } });
}

export function spawnPickup(state, kind, pos) {
  state.pickups.push({ kind, pos: { ...pos }, life: 12 });
}

// Pick which enemies have a chance to drop pickups. Returns kind | null.
function rollPickup(kind, prng) {
  if (kind === 'hulk' && prng.chance(0.08)) return 'heart';
  if (prng.chance(0.06)) return 'triple';
  if (prng.chance(0.05)) return 'shield';
  if (prng.chance(0.04)) return 'slow';
  if (kind !== 'hulk' && prng.chance(0.02)) return 'heart';
  return null;
}

// --- update functions ---

export function updateBullets(state, dt) {
  const out = [];
  for (const b of state.bullets) {
    b.pos = add(b.pos, scale(b.vel, dt));
    b.life -= dt;
    if (b.life > 0 && lenSq(b.pos) < 400 * 400) out.push(b);
  }
  state.bullets = out;
}

export function updatePickups(state, dt) {
  const out = [];
  for (const p of state.pickups) {
    p.life -= dt;
    if (p.life > 0) out.push(p);
  }
  state.pickups = out;
}

// Per-kind enemy AI. May push enemy bullets into state.
export function updateEnemies(state, dt, prng) {
  const ship = state.ship;
  for (const e of state.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.kind === 'boss') {
      updateBoss(state, e, dt, prng);
      continue;
    }
    const toShip = sub(ship.pos, e.pos);
    const d = len(toShip);
    const dir = d > 1e-4 ? scale(toShip, 1 / d) : V(0, 0, -1);

    if (e.kind === 'mite') {
      e.vel = scale(dir, ENEMY.mite.speed);
    } else if (e.kind === 'drone') {
      const desired = 40;
      const s = d > desired ? ENEMY.drone.speed : -ENEMY.drone.speed * 0.6;
      e.vel = scale(dir, s);
      e.cooldown -= dt;
      if (e.cooldown <= 0 && d < 90) {
        e.cooldown = 1.8;
        spawnBullet(state, e.pos, dir, 'enemy', ENEMY_BULLET_SPEED, ENEMY_BULLET_LIFE);
      }
    } else if (e.kind === 'hulk') {
      e.vel = scale(dir, ENEMY.hulk.speed);
    } else if (e.kind === 'wisp') {
      e.phase += dt * 3;
      // perpendicular wobble in XY
      const wob = { x: Math.sin(e.phase) * 6, y: Math.cos(e.phase) * 6, z: 0 };
      e.vel = add(scale(dir, ENEMY.wisp.speed), wob);
    }
    e.pos = add(e.pos, scale(e.vel, dt));
  }
}

function updateBoss(state, b, dt, prng) {
  // Slow orbit + face the player.
  b.phase += dt * 0.6;
  const r = 55;
  const target = { x: Math.cos(b.phase) * r, y: Math.sin(b.phase * 0.5) * 12, z: -Math.sin(b.phase) * r - 30 };
  const towards = sub(target, b.pos);
  b.vel = scale(towards, 0.6);
  b.pos = add(b.pos, scale(b.vel, dt));

  const frac = b.hp / b.maxHp;
  b.bossPhase = frac > 0.66 ? 0 : frac > 0.33 ? 1 : 2;

  b.cooldown -= dt;
  if (b.cooldown <= 0) {
    if (b.bossPhase === 0) {
      // petal burst: 5-shot spread aimed at player
      const dir = normalize(sub(state.ship.pos, b.pos));
      for (let i = -2; i <= 2; i++) {
        const yaw = i * 0.12;
        const cs = Math.cos(yaw), sn = Math.sin(yaw);
        const d = { x: dir.x * cs - dir.z * sn, y: dir.y, z: dir.x * sn + dir.z * cs };
        spawnBullet(state, b.pos, d, 'enemy', ENEMY_BULLET_SPEED * 1.1, ENEMY_BULLET_LIFE);
      }
      b.cooldown = 2.2;
    } else if (b.bossPhase === 1) {
      // ring: 12 bullets in a circle in XZ plane
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        spawnBullet(state, b.pos, { x: Math.cos(a), y: 0, z: Math.sin(a) }, 'enemy', ENEMY_BULLET_SPEED, ENEMY_BULLET_LIFE);
      }
      b.cooldown = 2.6;
    } else {
      // phase 3: ring + occasional wisp summon
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + b.phase * 0.5;
        spawnBullet(state, b.pos, { x: Math.cos(a), y: Math.sin(a) * 0.4, z: Math.sin(a) }, 'enemy', ENEMY_BULLET_SPEED, ENEMY_BULLET_LIFE);
      }
      if (prng.chance(0.4)) {
        const ang = prng.range(0, Math.PI * 2);
        spawnEnemy(state, 'wisp', { x: b.pos.x + Math.cos(ang) * 8, y: b.pos.y, z: b.pos.z + Math.sin(ang) * 8 });
      }
      b.cooldown = 1.8;
    }
  }
}

// --- player firing ---
// intents.aim (optional) is a world-space point to fire toward. If present,
// bullets are aimed at that point — independent of ship heading. Falls back
// to the ship's forward direction when no aim is supplied (keyboard-only
// scenarios, unit tests).
export function updatePlayerFire(state, intents, dt) {
  state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  if (!intents.fire || state.fireCooldown > 0) return;
  state.fireCooldown = FIRE_INTERVAL;
  const fwd = forward(state.ship.heading.yaw, state.ship.heading.pitch);
  const muzzle = add(state.ship.pos, scale(fwd, 2));
  // Aim direction: toward intents.aim if given, else ship-forward.
  let dir = fwd;
  if (intents.aim) {
    const to = { x: intents.aim.x - muzzle.x, y: intents.aim.y - muzzle.y, z: intents.aim.z - muzzle.z };
    const len2 = to.x * to.x + to.y * to.y + to.z * to.z;
    if (len2 > 1e-6) {
      const l = Math.sqrt(len2);
      dir = { x: to.x / l, y: to.y / l, z: to.z / l };
    }
  }
  if (isActive(state.powerups, 'triple')) {
    // Spread around the world-up axis (good enough for our gameplay — players
    // don't notice the difference vs. a true camera-up spread).
    const cs = Math.cos((TRIPLE_SPREAD_DEG * Math.PI) / 180);
    const sn = Math.sin((TRIPLE_SPREAD_DEG * Math.PI) / 180);
    const right = { x: dir.x * cs - dir.z * sn, y: dir.y, z: dir.x * sn + dir.z * cs };
    const left = { x: dir.x * cs + dir.z * sn, y: dir.y, z: -dir.x * sn + dir.z * cs };
    spawnBullet(state, muzzle, dir, 'player');
    spawnBullet(state, muzzle, right, 'player');
    spawnBullet(state, muzzle, left, 'player');
  } else {
    spawnBullet(state, muzzle, dir, 'player');
  }
}

// --- bloom pulse ---
export function tryBloomPulse(state) {
  if (state.pulseCooldown > 0) return false;
  state.pulseCooldown = PULSE_COOLDOWN;
  state.events.push({ type: 'pulse', pos: { ...state.ship.pos } });
  // Destroy nearby enemy bullets.
  state.bullets = state.bullets.filter(
    (b) => b.owner === 'player' || distSq(b.pos, state.ship.pos) > PULSE_RADIUS * PULSE_RADIUS,
  );
  // Damage nearby enemies (3 damage each).
  for (const e of state.enemies) {
    if (distSq(e.pos, state.ship.pos) <= PULSE_RADIUS * PULSE_RADIUS) {
      e.hp -= 3;
      e.flash = 0.06;
    }
  }
  return true;
}

// --- collisions + resolution ---
export function resolveCollisions(state) {
  // 1) player bullets vs enemies
  const bullets = state.bullets;
  const keepBullets = new Array(bullets.length).fill(true);
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    if (b.owner !== 'player') continue;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (spheresHit(b.pos, BULLET_RADIUS, e.pos, e.radius)) {
        e.hp -= 1;
        e.flash = 0.06;
        keepBullets[i] = false;
        if (e.kind === 'boss') {
          addPoints(state.scoring, pointsFor('bossTick'));
        }
        break;
      }
    }
  }
  state.bullets = bullets.filter((_, i) => keepBullets[i]);

  // 2) reap dead enemies + drops + scoring
  const aliveEnemies = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) {
      state.events.push({ type: 'kill', kind: e.kind, pos: { ...e.pos } });
      if (e.kind === 'boss') {
        // Level cleared.
        state.events.push({ type: 'levelclear' });
      } else {
        addPoints(state.scoring, pointsFor(e.kind));
        const drop = rollPickup(e.kind, state.prng);
        if (drop) spawnPickup(state, drop, e.pos);
      }
    } else {
      aliveEnemies.push(e);
    }
  }
  state.enemies = aliveEnemies;

  // 3) ship vs enemy bullets
  if (state.ship.invuln <= 0) {
    const remaining = [];
    let hit = false;
    for (const b of state.bullets) {
      if (b.owner === 'enemy' && spheresHit(b.pos, BULLET_RADIUS, state.ship.pos, SHIP_RADIUS)) {
        hit = true;
        // drop the bullet, keep looking
      } else {
        remaining.push(b);
      }
    }
    state.bullets = remaining;
    if (hit) applyHit(state);
  }

  // 4) ship vs enemies (contact damage)
  if (state.ship.invuln <= 0) {
    for (const e of state.enemies) {
      if (spheresHit(e.pos, e.radius, state.ship.pos, SHIP_RADIUS)) {
        applyHit(state);
        // bounce enemy away a little to avoid immediate re-hit after invuln
        const push = normalize(sub(e.pos, state.ship.pos));
        e.pos = add(e.pos, scale(push, 4));
        break;
      }
    }
  }

  // 5) ship vs pickups
  const remPick = [];
  for (const p of state.pickups) {
    if (spheresHit(p.pos, 1.4, state.ship.pos, SHIP_RADIUS + 1.5)) {
      handlePickup(state, p.kind, p.pos);
    } else {
      remPick.push(p);
    }
  }
  state.pickups = remPick;
}

function applyHit(state) {
  if (consumeShield(state.powerups)) {
    state.events.push({ type: 'shield' });
    state.ship.invuln = 0.7;
    return;
  }
  state.events.push({ type: 'hit', pos: { ...state.ship.pos } });
  state.ship.invuln = SHIP_INVULN_TIME;
  breakCombo(state.scoring);
  loseLife(state.scoring);
  if (state.scoring.lives <= 0) {
    state.events.push({ type: 'gameover' });
  }
}

function handlePickup(state, kind, pos) {
  state.events.push({ type: 'pickup', kind, pos: { ...pos } });
  if (kind === 'heart') {
    gainLife(state.scoring);
  } else if (kind === 'triple' || kind === 'shield' || kind === 'slow') {
    applyPickup(state.powerups, kind);
  }
  addPoints(state.scoring, 25); // a tiny score for picking anything up
}

export const _internal = { rollPickup, applyHit, handlePickup };
