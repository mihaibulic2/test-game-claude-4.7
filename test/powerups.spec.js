import { describe, it, expect } from 'vitest';
import {
  makePowerups, applyPickup, tickPowerups,
  isActive, consumeShield, timeScale, POWERUP_DURATION,
} from '../src/core/powerups.js';

describe('powerups', () => {
  it('starts inactive', () => {
    const p = makePowerups();
    expect(isActive(p, 'triple')).toBe(false);
    expect(isActive(p, 'shield')).toBe(false);
    expect(isActive(p, 'slow')).toBe(false);
    expect(timeScale(p)).toBe(1);
  });

  it('applyPickup sets duration', () => {
    const p = makePowerups();
    expect(applyPickup(p, 'triple')).toBe(true);
    expect(p.triple).toBe(POWERUP_DURATION);
  });

  it('rejects unknown pickup', () => {
    const p = makePowerups();
    expect(applyPickup(p, 'rocket')).toBe(false);
  });

  it('tick reduces timers and clamps at zero', () => {
    const p = makePowerups();
    applyPickup(p, 'triple');
    tickPowerups(p, POWERUP_DURATION + 1);
    expect(p.triple).toBe(0);
    expect(isActive(p, 'triple')).toBe(false);
  });

  it('shield is consumed once', () => {
    const p = makePowerups();
    applyPickup(p, 'shield');
    expect(consumeShield(p)).toBe(true);
    expect(consumeShield(p)).toBe(false);
  });

  it('slow halves time scale', () => {
    const p = makePowerups();
    applyPickup(p, 'slow');
    expect(timeScale(p)).toBe(0.5);
    tickPowerups(p, POWERUP_DURATION + 1);
    expect(timeScale(p)).toBe(1);
  });
});
