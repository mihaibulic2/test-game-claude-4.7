// Tiny vec3 + collision helpers. {x,y,z} plain objects; no deps.

export const V = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const clone = (v) => ({ x: v.x, y: v.y, z: v.z });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const scale = (v, s) => ({ x: v.x * s, y: v.y * s, z: v.z * s });
export const lenSq = (v) => v.x * v.x + v.y * v.y + v.z * v.z;
export const len = (v) => Math.sqrt(lenSq(v));
export const dist = (a, b) => len(sub(a, b));
export const distSq = (a, b) => lenSq(sub(a, b));

export function normalize(v) {
  const l = len(v);
  if (l < 1e-9) return V(0, 0, 0);
  return scale(v, 1 / l);
}

// Forward direction from yaw/pitch (radians).
// yaw rotates around Y, pitch tilts up/down.
export function forward(yaw, pitch) {
  const cp = Math.cos(pitch);
  return {
    x: Math.sin(yaw) * cp,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cp, // -Z is forward in Three.js convention
  };
}

export function spheresHit(aPos, aR, bPos, bR) {
  const r = aR + bR;
  return distSq(aPos, bPos) <= r * r;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
