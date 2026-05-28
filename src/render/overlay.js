// Story / menu / game-over / victory overlay with typewriter text.

import { STORY_BEATS, GAMEOVER_LINES } from '../core/story.js';

const TYPE_SPEED = 24; // chars/sec

export function makeOverlay() {
  const root = document.getElementById('overlay');
  const titleEl = document.getElementById('ov-title');
  const bodyEl = document.getElementById('ov-body');
  const ctaEl = document.getElementById('ov-cta');
  const extraEl = document.getElementById('ov-extra');
  const hintEl = document.getElementById('ov-hint');

  let typing = null; // { text, idx, charsPerSec }
  let onContinue = null;

  function show(visible) { root.classList.toggle('show', visible); }
  function setContinueHandler(fn) { onContinue = fn; }

  function startTyping(text) {
    typing = { text, idx: 0 };
    bodyEl.textContent = '';
  }

  function fullText() {
    if (typing) { bodyEl.textContent = typing.text; typing = null; }
  }

  function typing_done() { return typing == null; }

  function tick(dt) {
    if (!typing) return;
    typing.idx = Math.min(typing.text.length, typing.idx + dt * TYPE_SPEED);
    bodyEl.textContent = typing.text.slice(0, Math.floor(typing.idx));
    if (typing.idx >= typing.text.length) typing = null;
  }

  function renderMenu() {
    titleEl.textContent = 'Petal Drive';
    bodyEl.textContent = '';
    startTyping(
      'You are Mochi, last apprentice of the Sky Gardeners.\n\n' +
      'Five sectors of the galaxy have wilted under the Hollow. With the\n' +
      'Petal Drive — your grandmother\'s flower-shaped starship — you must\n' +
      'replant the stars before the night swallows the rest.\n\n' +
      'It\'s okay to be a little scared.',
    );
    ctaEl.innerHTML = '<span class="key">Enter</span> begin';
    extraEl.innerHTML = `
      <div class="controls-grid">
        <div><span class="k">Mouse</span> Aim</div>
        <div><span class="k">W S</span> Pitch up / down</div>
        <div><span class="k">A D</span> Yaw left / right</div>
        <div><span class="k">Shift</span> Boost</div>
        <div><span class="k">Click / Space</span> Scatter pollen</div>
        <div><span class="k">RClick / R</span> Bloom Pulse</div>
        <div><span class="k">Esc</span> Pause</div>
      </div>
    `;
    hintEl.textContent = 'be brave, little gardener';
    show(true);
  }

  function renderStory(beatIdx, score = 0) {
    const beat = STORY_BEATS[beatIdx];
    if (!beat) return;
    titleEl.textContent = beat.title;
    const txt = beat.lines.join('\n');
    startTyping(txt);
    ctaEl.innerHTML = '<span class="key">Enter</span> ' + beat.cta.replace('Press Enter or T to ', '').replace('Press Enter to ', '');
    if (beatIdx === STORY_BEATS.length - 1) {
      extraEl.innerHTML = `<div class="score-out">Final score <b>${score.toLocaleString()}</b></div>`;
    } else {
      extraEl.innerHTML = '';
    }
    hintEl.textContent = beatIdx === 0 ? 'good luck' : '';
    show(true);
  }

  function renderGameOver(score) {
    titleEl.textContent = 'The Garden Will Wait';
    startTyping(GAMEOVER_LINES.join('\n'));
    ctaEl.innerHTML = '<span class="key">Enter</span> try again';
    extraEl.innerHTML = `<div class="score-out">You scored <b>${score.toLocaleString()}</b></div>`;
    hintEl.textContent = '';
    show(true);
  }

  function renderPause() {
    titleEl.textContent = 'Paused';
    bodyEl.textContent = '';
    typing = null;
    ctaEl.innerHTML = '<span class="key">Esc</span> resume';
    extraEl.innerHTML = '';
    hintEl.textContent = '';
    show(true);
  }

  function hide() { show(false); typing = null; }

  return {
    tick, hide, renderMenu, renderStory, renderGameOver, renderPause,
    fullText, typing_done, setContinueHandler,
  };
}
