import { describe, it, expect } from 'vitest';
import {
  V, add, sub, scale, len, dist, normalize, forward, spheresHit, clamp, lerp,
} from '../src/core/physics.js';

describe('physics', () => {
  it('vec basics', () => {
    expect(add(V(1, 2, 3), V(4, 5, 6))).toEqual({ x: 5, y: 7, z: 9 });
    expect(sub(V(1, 2, 3), V(4, 5, 6))).toEqual({ x: -3, y: -3, z: -3 });
    expect(scale(V(1, 2, 3), 2)).toEqual({ x: 2, y: 4, z: 6 });
  });

  it('len/dist', () => {
    expect(len(V(3, 4, 0))).toBeCloseTo(5);
    expect(dist(V(0, 0, 0), V(0, 3, 4))).toBeCloseTo(5);
  });

  it('normalize zero is zero', () => {
    expect(normalize(V(0, 0, 0))).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('forward yaw=0 pitch=0 points -Z', () => {
    const f = forward(0, 0);
    expect(f.x).toBeCloseTo(0);
    expect(f.y).toBeCloseTo(0);
    expect(f.z).toBeCloseTo(-1);
  });

  it('forward yaw=PI/2 points +X (right)', () => {
    const f = forward(Math.PI / 2, 0);
    expect(f.x).toBeCloseTo(1);
    expect(f.z).toBeCloseTo(0);
  });

  it('forward pitch=PI/2 points +Y (up)', () => {
    const f = forward(0, Math.PI / 2);
    expect(f.y).toBeCloseTo(1);
  });

  it('spheresHit', () => {
    expect(spheresHit(V(0, 0, 0), 1, V(1.5, 0, 0), 1)).toBe(true);
    expect(spheresHit(V(0, 0, 0), 1, V(2.5, 0, 0), 1)).toBe(false);
  });

  it('clamp / lerp', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(lerp(0, 10, 0.5)).toBe(5);
  });
});
