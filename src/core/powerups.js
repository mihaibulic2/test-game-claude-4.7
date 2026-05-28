// Timed power-up state.

export const POWERUP_DURATION = 12; // seconds
export const POWERUPS = ['triple', 'shield', 'slow'];

export function makePowerups() {
  return { triple: 0, shield: 0, slow: 0 };
}

export function tickPowerups(p, dt) {
  for (const k of POWERUPS) {
    if (p[k] > 0) {
      p[k] = Math.max(0, p[k] - dt);
    }
  }
}

export function applyPickup(p, kind) {
  if (!POWERUPS.includes(kind)) return false;
  p[kind] = POWERUP_DURATION;
  return true;
}

export const isActive = (p, kind) => (p[kind] || 0) > 0;

// Consume one charge of the shield. Returns true if it absorbed a hit.
export function consumeShield(p) {
  if (p.shield > 0) {
    p.shield = 0;
    return true;
  }
  return false;
}

export const timeScale = (p) => (p.slow > 0 ? 0.5 : 1);
