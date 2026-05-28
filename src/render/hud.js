// DOM HUD updates each frame.

import { SHIP_FUEL_MAX } from '../core/ship.js';
import { PULSE_COOLDOWN } from '../core/combat.js';
import { getLevel } from '../core/level.js';

const POWERUP_LABELS = {
  triple: 'Triple',
  shield: 'Shield',
  slow: 'Time Petal',
};

export function makeHud() {
  const hud = document.getElementById('hud');
  const livesEl = document.getElementById('hud-lives');
  const scoreEl = document.getElementById('hud-score');
  const comboEl = document.getElementById('hud-combo');
  const boostFill = document.getElementById('boost-fill');
  const pulseArc = document.getElementById('pulse-arc');
  const sectorWrap = document.getElementById('hud-sector');
  const sectorName = document.getElementById('sector-name');
  const sectorSub = document.getElementById('sector-sub');
  const pupWrap = document.getElementById('hud-powerups');
  const crosshair = document.getElementById('crosshair');

  // Cache last-rendered values so we don't thrash the DOM.
  const last = { lives: -1, score: -1, combo: -1, fuel: -1, pulse: -1, level: -1, pups: '' };
  let sectorShowUntil = 0;

  function show(visible) {
    hud.classList.toggle('hidden', !visible);
    crosshair.style.opacity = visible ? '0.6' : '0';
  }

  const HEART_SVG =
    '<svg viewBox="0 0 24 24" class="heart" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><radialGradient id="hg" cx="0.4" cy="0.35" r="0.65">' +
    '<stop offset="0%" stop-color="#fff0f7"/>' +
    '<stop offset="55%" stop-color="#ffb4d8"/>' +
    '<stop offset="100%" stop-color="#c45c8b"/>' +
    '</radialGradient></defs>' +
    '<path d="M12 21 C 2 14 2 6 7 4 C 9.5 3.5 11.5 4.5 12 7 C 12.5 4.5 14.5 3.5 17 4 C 22 6 22 14 12 21 Z" fill="url(#hg)"/>' +
    '</svg>';

  function renderLives(n) {
    livesEl.innerHTML = '';
    const max = Math.max(3, n);
    for (let i = 0; i < max; i++) {
      const wrap = document.createElement('div');
      wrap.innerHTML = HEART_SVG;
      const svg = wrap.firstChild;
      if (i >= n) svg.classList.add('empty');
      livesEl.appendChild(svg);
    }
  }

  function update(state) {
    const lives = state.scoring.lives;
    const score = state.scoring.score;
    const combo = state.scoring.combo;
    const fuel = state.ship.fuel;
    const pulse = state.pulseCooldown;

    if (lives !== last.lives) { renderLives(lives); last.lives = lives; }
    if (score !== last.score) { scoreEl.textContent = score.toLocaleString(); last.score = score; }
    if (combo !== last.combo) {
      comboEl.innerHTML = 'combo <span class="x">×' + combo + '</span>';
      last.combo = combo;
    }
    if (Math.abs(fuel - last.fuel) > 0.5) {
      boostFill.style.width = `${Math.max(0, fuel / SHIP_FUEL_MAX) * 100}%`;
      last.fuel = fuel;
    }
    if (Math.abs(pulse - last.pulse) > 0.05) {
      // Circle circumference = 2πr = 2π*18 ≈ 113.097
      const C = 113.097;
      const ready = pulse <= 0;
      const u = ready ? 0 : pulse / PULSE_COOLDOWN; // remaining cooldown 0..1
      pulseArc.setAttribute('stroke-dashoffset', String(C * u));
      pulseArc.setAttribute('stroke', ready ? '#ffd6e9' : 'rgba(255,214,233,0.4)');
      last.pulse = pulse;
    }

    if (state.level !== last.level && state.phase === 'play') {
      const lv = getLevel(state.level);
      sectorName.textContent = lv.name;
      sectorSub.textContent = `Sector ${state.level + 1} / 5`;
      sectorWrap.classList.add('show');
      sectorShowUntil = performance.now() + 3500;
      last.level = state.level;
    }
    if (performance.now() > sectorShowUntil) sectorWrap.classList.remove('show');

    // Power-up chips
    const chips = [];
    for (const k of ['triple', 'shield', 'slow']) {
      const t = state.powerups[k];
      if (t > 0) chips.push(`${POWERUP_LABELS[k]}<span class="t">${t.toFixed(1)}s</span>`);
    }
    const sig = chips.join('|');
    if (sig !== last.pups) {
      pupWrap.innerHTML = chips.map((c) => `<div class="pup-chip">${c}</div>`).join('');
      last.pups = sig;
    }
  }

  function resetCache() {
    last.lives = -1; last.score = -1; last.combo = -1;
    last.fuel = -1; last.pulse = -1; last.level = -1; last.pups = '';
  }

  return { show, update, resetCache };
}
