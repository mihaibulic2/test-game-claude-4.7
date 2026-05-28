import { describe, it, expect } from 'vitest';
import { makeGame, startRun, advanceStory, tick, handleMenuInput, STORY_COUNT } from '../src/core/game.js';
import { LEVELS } from '../src/core/level.js';

const NEUTRAL = { yaw: 0, pitch: 0, fire: false, boost: false, pulse: false };

describe('game state machine', () => {
  it('starts in menu', () => {
    const g = makeGame(1);
    expect(g.phase).toBe('menu');
    expect(g.level).toBe(0);
  });

  it('startRun → story (opening beat)', () => {
    const g = makeGame(1);
    startRun(g);
    expect(g.phase).toBe('story');
    expect(g.storyBeat).toBe(0);
  });

  it('advanceStory(opening) → play level 0', () => {
    const g = makeGame(1);
    startRun(g);
    advanceStory(g);
    expect(g.phase).toBe('play');
    expect(g.level).toBe(0);
  });

  it('tick does nothing while in menu/story', () => {
    const g = makeGame(1);
    tick(g, NEUTRAL, 1);
    expect(g.ship.pos).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('ship moves once in play phase', () => {
    const g = makeGame(1);
    startRun(g); advanceStory(g);
    tick(g, NEUTRAL, 0.5);
    expect(g.ship.pos.z).toBeLessThan(0);
  });

  it('enters next story beat on level clear, then advances to next level', () => {
    const g = makeGame(1);
    startRun(g); advanceStory(g);
    // Force level clear by injecting the event.
    g.events.push({ type: 'levelclear' });
    tick(g, NEUTRAL, 0.016);
    expect(g.phase).toBe('story');
    expect(g.storyBeat).toBe(1);
    advanceStory(g);
    expect(g.phase).toBe('play');
    expect(g.level).toBe(1);
  });

  it('game over from event', () => {
    const g = makeGame(1);
    startRun(g); advanceStory(g);
    g.events.push({ type: 'gameover' });
    tick(g, NEUTRAL, 0.016);
    expect(g.phase).toBe('gameover');
  });

  it('victory after last level', () => {
    const g = makeGame(1);
    startRun(g); advanceStory(g);
    g.level = LEVELS.length - 1;
    g.events.push({ type: 'levelclear' });
    tick(g, NEUTRAL, 0.016);
    expect(g.phase).toBe('story');
    expect(g.storyBeat).toBe(5);
  });

  it('handleMenuInput from menu starts run', () => {
    const g = makeGame(1);
    handleMenuInput(g);
    expect(g.phase).toBe('story');
  });

  it('handleMenuInput from gameover resets to menu', () => {
    const g = makeGame(1);
    g.phase = 'gameover';
    handleMenuInput(g);
    expect(g.phase).toBe('menu');
  });

  it('fire intent spawns bullets in play', () => {
    const g = makeGame(1);
    startRun(g); advanceStory(g);
    tick(g, { ...NEUTRAL, fire: true }, 0.05);
    expect(g.bullets.length).toBeGreaterThan(0);
  });

  it('pulse intent triggers bloom pulse on first frame only', () => {
    const g = makeGame(1);
    startRun(g); advanceStory(g);
    tick(g, { ...NEUTRAL, pulse: true }, 0.016);
    expect(g.pulseCooldown).toBeGreaterThan(0);
    const cd = g.pulseCooldown;
    tick(g, { ...NEUTRAL, pulse: true }, 0.016);
    expect(g.pulseCooldown).toBeLessThan(cd);
  });

  it('STORY_COUNT is 6', () => {
    expect(STORY_COUNT).toBe(6);
  });
});
