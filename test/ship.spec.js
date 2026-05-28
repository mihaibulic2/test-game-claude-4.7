import { describe, it, expect } from 'vitest';
import {
  makeShip, updateShip,
  SHIP_BASE_SPEED, SHIP_BOOST_SPEED, SHIP_FUEL_MAX,
  SHIP_PITCH_LIMIT, ARENA_RADIUS,
} from '../src/core/ship.js';
import { len } from '../src/core/physics.js';

const NEUTRAL = { yaw: 0, pitch: 0, boost: false };

describe('ship', () => {
  it('starts at origin, full fuel', () => {
    const s = makeShip();
    expect(s.pos).toEqual({ x: 0, y: 0, z: 0 });
    expect(s.fuel).toBe(SHIP_FUEL_MAX);
    expect(s.invuln).toBe(0);
  });

  it('flies forward (-Z) at base speed when not boosting', () => {
    const s = makeShip();
    updateShip(s, NEUTRAL, 1);
    expect(s.pos.z).toBeCloseTo(-SHIP_BASE_SPEED, 4);
    expect(s.pos.x).toBeCloseTo(0, 4);
  });

  it('boost increases speed and drains fuel', () => {
    const s = makeShip();
    updateShip(s, { ...NEUTRAL, boost: true }, 1);
    expect(s.pos.z).toBeCloseTo(-SHIP_BOOST_SPEED, 4);
    expect(s.fuel).toBeLessThan(SHIP_FUEL_MAX);
  });

  it('fuel regenerates when not boosting', () => {
    const s = makeShip();
    s.fuel = 50;
    updateShip(s, NEUTRAL, 1);
    expect(s.fuel).toBeGreaterThan(50);
    expect(s.fuel).toBeLessThanOrEqual(SHIP_FUEL_MAX);
  });

  it('cannot boost on empty fuel', () => {
    const s = makeShip();
    s.fuel = 0;
    updateShip(s, { ...NEUTRAL, boost: true }, 1);
    expect(s.pos.z).toBeCloseTo(-SHIP_BASE_SPEED, 4);
  });

  it('yaw turns the ship', () => {
    const s = makeShip();
    updateShip(s, { ...NEUTRAL, yaw: 1 }, 1);
    expect(s.heading.yaw).toBeGreaterThan(0);
  });

  it('pitch is clamped to limit', () => {
    const s = makeShip();
    for (let i = 0; i < 100; i++) updateShip(s, { ...NEUTRAL, pitch: 1 }, 0.1);
    expect(s.heading.pitch).toBeLessThanOrEqual(SHIP_PITCH_LIMIT + 1e-6);
  });

  it('cannot leave arena radius', () => {
    const s = makeShip();
    for (let i = 0; i < 200; i++) updateShip(s, NEUTRAL, 0.5);
    expect(len(s.pos)).toBeLessThanOrEqual(ARENA_RADIUS + 1e-3);
  });

  it('invuln countdown ticks down', () => {
    const s = makeShip();
    s.invuln = 1;
    updateShip(s, NEUTRAL, 0.5);
    expect(s.invuln).toBeCloseTo(0.5);
    updateShip(s, NEUTRAL, 0.6);
    expect(s.invuln).toBe(0);
  });
});
