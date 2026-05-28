// Top-level game state machine. Pure.
//
// phases:
//   'menu'      — title screen, press Enter to start
//   'story'     — typewriter story beat, press T or Enter to advance
//   'play'      — normal gameplay
//   'gameover'  — out of lives
//   'victory'   — finished level 5

import { makeShip, updateShip } from './ship.js';
import { makeScoring, tickCombo } from './scoring.js';
import { makePowerups, tickPowerups, timeScale } from './powerups.js';
import { makePrng } from './prng.js';
import { makeSpawner, tickSpawner, resetSpawner } from './spawner.js';
import { getLevel, LEVEL_COUNT } from './level.js';
import {
  spawnEnemy, spawnBoss, updateBullets, updateEnemies, updatePickups,
  updatePlayerFire, resolveCollisions, tryBloomPulse,
} from './combat.js';
import { V, normalize, sub, scale, add, len } from './physics.js';

export const STORY_COUNT = 6; // opening + 4 mid + victory

export function makeGame(seed = 1337) {
  return {
    phase: 'menu',
    level: 0,
    storyBeat: 0,
    ship: makeShip(),
    bullets: [],
    enemies: [],
    pickups: [],
    powerups: makePowerups(),
    scoring: makeScoring(),
    spawner: makeSpawner(),
    prng: makePrng(seed),
    events: [],
    fireCooldown: 0,
    pulseCooldown: 0,
    levelTime: 0,
    shake: 0,
    slowMo: 0,
    seed,
  };
}

// Spawn enemy at a random position around the player (out of arena clamp).
function spawnEnemyAroundShip(state, kind) {
  const ship = state.ship;
  const a = state.prng.range(0, Math.PI * 2);
  const b = state.prng.range(-0.4, 0.4);
  const dist = 80 + state.prng.range(0, 30);
  const dir = { x: Math.cos(a) * Math.cos(b), y: Math.sin(b), z: Math.sin(a) * Math.cos(b) };
  const pos = add(ship.pos, scale(dir, dist));
  spawnEnemy(state, kind, pos);
}

// Begin the run from menu → opening story.
export function startRun(state) {
  state.phase = 'story';
  state.storyBeat = 0;
  state.level = 0;
}

// Advance from a story beat. Returns the next phase.
export function advanceStory(state) {
  if (state.phase !== 'story') return state.phase;
  if (state.storyBeat === 0) {
    // opening → start level 0
    enterLevel(state, 0);
  } else if (state.storyBeat <= 4) {
    // mid beats → start the next level (1..4)
    enterLevel(state, state.storyBeat);
  } else {
    // victory beat → back to menu
    state.phase = 'menu';
    state.storyBeat = 0;
  }
  return state.phase;
}

function enterLevel(state, idx) {
  state.level = idx;
  state.phase = 'play';
  state.bullets.length = 0;
  state.enemies.length = 0;
  state.pickups.length = 0;
  state.fireCooldown = 0;
  state.pulseCooldown = 0;
  state.levelTime = 0;
  resetSpawner(state.spawner);
  state.ship = makeShip();
}

// One global tick. dt in seconds.
export function tick(state, intents, dt) {
  // Always drain shake/slow.
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2);
  if (state.slowMo > 0) state.slowMo = Math.max(0, state.slowMo - dt);

  // Menu / story phases are input-driven only — drained externally via
  // startRun() / advanceStory() / handleMenuInput().
  if (state.phase !== 'play') return;

  const level = getLevel(state.level);

  // ship and player power-ups tick in real time
  updateShip(state.ship, intents, dt);
  tickPowerups(state.powerups, dt);
  tickCombo(state.scoring, dt);

  // Player firing in real time
  updatePlayerFire(state, intents, dt);

  // Bloom pulse on rising edge
  if (intents.pulse && state.pulseCooldown <= 0) {
    if (tryBloomPulse(state)) {
      state.shake = Math.max(state.shake, 0.7);
      state.slowMo = Math.max(state.slowMo, 0.4);
    }
  }
  if (state.pulseCooldown > 0) state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);

  // World ticks under (optional) slow-mo time scale.
  const ts = timeScale(state.powerups) * (state.slowMo > 0 ? 0.45 : 1);
  const wdt = dt * ts;

  // Spawner
  const sp = tickSpawner(state.spawner, level, dt, state.prng);
  if (sp.spawnEnemy) spawnEnemyAroundShip(state, sp.spawnEnemy);
  if (sp.spawnBoss) spawnBoss(state, level);

  // World
  updateEnemies(state, wdt, state.prng);
  updateBullets(state, wdt);
  updatePickups(state, dt);

  // Resolve collisions and pull events
  resolveCollisions(state);

  // Reactions to events
  consumeGameplayEvents(state);

  state.levelTime += dt;
}

// Apply game-state effects from the events list. Render layer also reads
// events for VFX/SFX, then clears them at the end of its frame.
function consumeGameplayEvents(state) {
  for (const ev of state.events) {
    if (ev.type === 'gameover') {
      state.phase = 'gameover';
    } else if (ev.type === 'levelclear') {
      if (state.level >= LEVEL_COUNT - 1) {
        state.events.push({ type: 'victory' });
        state.phase = 'story';
        state.storyBeat = 5;
      } else {
        state.phase = 'story';
        state.storyBeat = state.level + 1;
      }
    } else if (ev.type === 'hit') {
      state.shake = Math.max(state.shake, 0.6);
    } else if (ev.type === 'kill') {
      state.shake = Math.max(state.shake, 0.2);
    }
  }
}

// Called when the user confirms on a menu/gameover screen (Enter).
export function handleMenuInput(state) {
  if (state.phase === 'menu') startRun(state);
  else if (state.phase === 'gameover' || state.phase === 'victory') {
    // soft reset: keep seed, return to menu
    const seed = state.seed;
    Object.assign(state, makeGame(seed));
  }
}
