// Entry point. Boots renderer + audio + input, drives the rAF loop, and
// glues the pure core state machine to the DOM/Three.js render layer.

import { makeGame, tick as tickGame, advanceStory, handleMenuInput, startRun } from './core/game.js';
import { makeScene } from './render/scene.js';
import { makeInput } from './render/input.js';
import { makeHud } from './render/hud.js';
import { makeOverlay } from './render/overlay.js';
import { makeHints } from './render/hints.js';
import { ensureAudio, startAmbient } from './render/audio.js';

const canvas = document.getElementById('game-canvas');
const state = makeGame(0xC0FFEE);
const input = makeInput();
const hud = makeHud();
const overlay = makeOverlay();
const hints = makeHints();

// Render scene is wrapped in try/catch so a WebGL failure still shows the
// menu and a friendly error instead of a blank page.
let scene = null;
let renderError = null;
try {
  scene = makeScene(canvas);
} catch (err) {
  renderError = err;
  console.error('[Petal Drive] failed to initialize WebGL:', err);
  const titleEl = document.getElementById('ov-title');
  const bodyEl = document.getElementById('ov-body');
  const ctaEl = document.getElementById('ov-cta');
  titleEl.textContent = 'WebGL Unavailable';
  bodyEl.textContent =
    'Your browser could not start WebGL, so the Petal Drive cannot fly today.\n\n' +
    'Try a different browser (Chrome, Edge, Safari, Firefox) with hardware\n' +
    'acceleration enabled.';
  ctaEl.innerHTML = '';
  document.getElementById('overlay').classList.add('show');
}

let paused = false;
let lastFinalScore = 0;
let lastPhase = '';

function syncOverlay() {
  // Toggle the `playing` class on <body> — used to hide the system cursor.
  const isPlay = !paused && state.phase === 'play';
  document.body.classList.toggle('playing', isPlay);

  if (paused) { overlay.renderPause(); hud.show(false); return; }
  if (state.phase === 'menu') { overlay.renderMenu(); hud.show(false); }
  else if (state.phase === 'story') { overlay.renderStory(state.storyBeat, state.scoring.score); hud.show(false); }
  else if (state.phase === 'play') { overlay.hide(); hud.show(true); }
  else if (state.phase === 'gameover') {
    lastFinalScore = state.scoring.score;
    overlay.renderGameOver(lastFinalScore);
    hud.show(false);
  } else if (state.phase === 'victory') {
    overlay.renderStory(5, state.scoring.score);
    hud.show(false);
  }
}

// Initial state: menu. (Skip if render failed — error overlay is already up.)
if (!renderError) syncOverlay();

// Story / menu input handling — Enter & T advance.
function handleConfirmKey() {
  // First user-interaction unlocks audio + ambient pad.
  ensureAudio();
  startAmbient();

  if (paused) { paused = false; syncOverlay(); return; }

  if (state.phase === 'menu') {
    handleMenuInput(state);
  } else if (state.phase === 'story') {
    // First press completes the typewriter; second press advances.
    if (!overlay.typing_done()) { overlay.fullText(); return; }
    advanceStory(state);
  } else if (state.phase === 'gameover' || state.phase === 'victory') {
    handleMenuInput(state);
  }
  syncOverlay();
}

// rAF loop.
let lastT = performance.now();
function frame() {
  const now = performance.now();
  let dt = (now - lastT) / 1000;
  lastT = now;
  // Clamp dt — long alt-tab pauses or first frame must not blow up physics.
  dt = Math.max(0, Math.min(dt, 1 / 30));

  // Drain input rising edges that overlay/menu need first.
  if (input.risingKey('Enter') || input.risingKey('KeyT')) handleConfirmKey();
  if (input.risingKey('Escape')) {
    if (state.phase === 'play') paused = !paused;
    else if (paused) paused = false;
    syncOverlay();
  }

  // Read intents BEFORE clearing rising — intents.pulse depends on KeyR rising.
  const rawIntents = input.intents();
  // Decoupled-reticle aim: project the mouse position into 3D and pass it as
  // intents.aim. Bullets fire toward that point instead of the ship's
  // forward direction.
  const ndc = input.mouseNDC();
  let aim = null;
  if (scene && scene.computeAim) aim = scene.computeAim(ndc.x, ndc.y);
  const intents = aim ? { ...rawIntents, aim } : rawIntents;
  if (state.phase === 'play' && !paused) {
    tickGame(state, intents, dt);
  }
  input.clearRising();

  // Render always (so menus get nebula drift / ship preview / etc.)
  if (scene) scene.tick(state, dt);
  if (state.phase === 'play' && !paused) {
    hud.update(state);
    hints.update(state);
  } else {
    hints.update(state); // also handles fade-out
  }
  overlay.tick(dt);

  // Phase transitions handled here so we don't dupe sync in tick.
  if (state.phase !== lastPhase) {
    lastPhase = state.phase;
    hud.resetCache();
    syncOverlay();
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose for debugging during dev.
if (typeof window !== 'undefined') {
  window.__petalDrive = { state, scene, hud, overlay, input };
}
