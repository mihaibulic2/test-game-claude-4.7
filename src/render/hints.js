// Tutorial / contextual hint cards. Pure render layer — reads game state
// (level, levelTime) and shows the right card at the right time.
//
// Each entry: { t, dur, html } — show the html block from `t` seconds into
// the level for `dur` seconds, then fade out. Hints are per-level; if a
// level has none, the card stays hidden.

const HINTS = {
  0: [
    { t: 0.4, dur: 3.8, html: 'Welcome to <span class="pink">Petal Drift</span>' },
    { t: 4.5, dur: 4.0, html: 'Move the <span class="pink">mouse</span> to aim &nbsp;·&nbsp; <span class="kbd">WASD</span> to fly' },
    { t: 8.8, dur: 4.0, html: '<span class="kbd">Left-Click</span> or <span class="kbd">Space</span> &nbsp;to scatter pollen' },
    { t: 13.0, dur: 4.0, html: '<span class="kbd">R</span> or <span class="kbd">Right-Click</span> &nbsp;·&nbsp; <span class="pink">Bloom Pulse</span> clears nearby threats' },
    { t: 17.5, dur: 3.5, html: 'Hold <span class="kbd">Shift</span> to boost' },
  ],
  // Subsequent levels: a tiny reminder when each new enemy class first appears.
  1: [
    { t: 1.0, dur: 3.0, html: 'New friends in this sector — keep <span class="pink">moving</span>' },
  ],
  2: [
    { t: 1.0, dur: 3.0, html: 'Bramble Hulks are slow but tough — <span class="pink">stay clear</span>' },
  ],
  3: [
    { t: 1.0, dur: 3.0, html: 'Wisps weave — <span class="pink">lead your shots</span>' },
  ],
};

export function makeHints() {
  const el = document.getElementById('hint-card');
  let lastLevel = -1;
  let lastShownIdx = -1;
  let lastVisible = false;

  function reset() {
    el.classList.remove('show');
    el.innerHTML = '';
    lastShownIdx = -1;
    lastVisible = false;
  }

  function update(state) {
    if (state.phase !== 'play') {
      if (lastVisible) { el.classList.remove('show'); lastVisible = false; }
      return;
    }
    if (state.level !== lastLevel) {
      lastLevel = state.level;
      lastShownIdx = -1;
    }
    const list = HINTS[state.level] || [];
    const t = state.levelTime || 0;

    // Find the active hint, if any.
    let activeIdx = -1;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (t >= h.t && t < h.t + h.dur) { activeIdx = i; break; }
    }

    if (activeIdx !== lastShownIdx) {
      lastShownIdx = activeIdx;
      if (activeIdx >= 0) {
        el.innerHTML = list[activeIdx].html;
        el.classList.add('show');
        lastVisible = true;
      } else {
        el.classList.remove('show');
        lastVisible = false;
      }
    }
  }

  return { update, reset };
}
