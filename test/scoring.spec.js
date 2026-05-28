import { describe, it, expect } from 'vitest';
import {
  makeScoring, addPoints, breakCombo, tickCombo,
  loseLife, gainLife, pointsFor, POINTS, COMBO_WINDOW,
} from '../src/core/scoring.js';

describe('scoring', () => {
  it('starts at 0/1/3', () => {
    const s = makeScoring();
    expect(s).toEqual({ score: 0, combo: 1, comboTimer: 0, lives: 3 });
  });

  it('first hit awards base points and sets combo to 2', () => {
    const s = makeScoring();
    addPoints(s, 100);
    expect(s.score).toBe(100);
    expect(s.combo).toBe(2);
    expect(s.comboTimer).toBe(COMBO_WINDOW);
  });

  it('combo multiplier grows up to cap', () => {
    const s = makeScoring();
    // Drive combo high.
    for (let i = 0; i < 30; i++) addPoints(s, 100);
    // Multiplier capped at +200% i.e. 3x base on any single award.
    const before = s.score;
    addPoints(s, 100);
    expect(s.score - before).toBeLessThanOrEqual(300);
    expect(s.score - before).toBeGreaterThan(290);
  });

  it('combo decays after window', () => {
    const s = makeScoring();
    addPoints(s, 100);
    tickCombo(s, COMBO_WINDOW + 0.01);
    expect(s.combo).toBe(1);
    expect(s.comboTimer).toBe(0);
  });

  it('break combo', () => {
    const s = makeScoring();
    addPoints(s, 100);
    breakCombo(s);
    expect(s.combo).toBe(1);
    expect(s.comboTimer).toBe(0);
  });

  it('loseLife / gainLife', () => {
    const s = makeScoring();
    expect(loseLife(s)).toBe(true);
    expect(s.lives).toBe(2);
    gainLife(s);
    expect(s.lives).toBe(3);
    s.lives = 0;
    expect(loseLife(s)).toBe(false);
  });

  it('pointsFor known + unknown', () => {
    expect(pointsFor('mite')).toBe(POINTS.mite);
    expect(pointsFor('???')).toBe(0);
  });
});
