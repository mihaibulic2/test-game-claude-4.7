// Player ship physics. Pure.

import { V, add, scale, forward, clamp, len, normalize, lenSq } from './physics.js';

export const SHIP_BASE_SPEED = 26;
export const SHIP_BOOST_SPEED = 52;
export const SHIP_TURN_YAW = 1.9;
export const SHIP_TURN_PITCH = 1.5;
export const SHIP_PITCH_LIMIT = (75 * Math.PI) / 180;
export const SHIP_FUEL_MAX = 100;
export const SHIP_FUEL_REGEN = 18;
export const SHIP_BOOST_COST = 35;
export const ARENA_RADIUS = 240;
export const SHIP_RADIUS = 1.2;
export const SHIP_INVULN_TIME = 1.4;

export function makeShip(pos = V(0, 0, 0)) {
  return {
    pos: { ...pos },
    vel: V(0, 0, 0),
    heading: { yaw: 0, pitch: 0 },
    fuel: SHIP_FUEL_MAX,
    invuln: 0, // seconds remaining of damage immunity
    boosting: false,
  };
}

export function updateShip(ship, intents, dt) {
  ship.heading.yaw += (intents.yaw || 0) * SHIP_TURN_YAW * dt;
  ship.heading.pitch = clamp(
    ship.heading.pitch + (intents.pitch || 0) * SHIP_TURN_PITCH * dt,
    -SHIP_PITCH_LIMIT,
    SHIP_PITCH_LIMIT,
  );

  const wantBoost = !!intents.boost && ship.fuel > 0;
  ship.boosting = wantBoost;
  const speed = wantBoost ? SHIP_BOOST_SPEED : SHIP_BASE_SPEED;

  const f = forward(ship.heading.yaw, ship.heading.pitch);
  ship.vel = scale(f, speed);
  ship.pos = add(ship.pos, scale(ship.vel, dt));

  // soft arena clamp: if outside, project back to boundary
  if (lenSq(ship.pos) > ARENA_RADIUS * ARENA_RADIUS) {
    ship.pos = scale(normalize(ship.pos), ARENA_RADIUS);
  }

  if (wantBoost) {
    ship.fuel = Math.max(0, ship.fuel - SHIP_BOOST_COST * dt);
  } else {
    ship.fuel = Math.min(SHIP_FUEL_MAX, ship.fuel + SHIP_FUEL_REGEN * dt);
  }

  if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);
}
