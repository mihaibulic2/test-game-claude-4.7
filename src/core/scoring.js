// Score, combo, and lives.

export const COMBO_WINDOW = 3.0;
export const COMBO_MAX_BONUS = 2.0; // +200%

export const POINTS = {
  mite: 50,
  drone: 120,
  hulk: 300,
  wisp: 180,
  bossTick: 40,
  seedStar: 75,
};

export function makeScoring() {
  return { score: 0, combo: 1, comboTimer: 0, lives: 3 };
}

export function tickCombo(s, dt) {
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) {
      s.comboTimer = 0;
      s.combo = 1;
    }
  }
}

// Adds points with the current combo multiplier and bumps combo.
export function addPoints(s, base) {
  const mult = 1 + 0.1 * (s.combo - 1);
  const capped = Math.min(mult, 1 + COMBO_MAX_BONUS);
  const gained = Math.round(base * capped);
  s.score += gained;
  s.combo += 1;
  s.comboTimer = COMBO_WINDOW;
  return gained;
}

export function breakCombo(s) {
  s.combo = 1;
  s.comboTimer = 0;
}

// Returns true if the ship had a heart left; mutates lives.
export function loseLife(s) {
  if (s.lives <= 0) return false;
  s.lives -= 1;
  return true;
}

export function gainLife(s, max = 5) {
  s.lives = Math.min(max, s.lives + 1);
}

export function pointsFor(kind) {
  return POINTS[kind] ?? 0;
}
