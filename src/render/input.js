// Keyboard input → intents object. Render-layer only.

export function makeInput() {
  const down = new Set();
  const rising = new Set();
  let firstInputAt = 0;

  function onKeyDown(e) {
    if (e.repeat) return;
    if (firstInputAt === 0) firstInputAt = performance.now();
    down.add(e.code);
    rising.add(e.code);
    // Prevent space/arrows from scrolling.
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }
  function onKeyUp(e) { down.delete(e.code); }
  function onBlur() { down.clear(); }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    intents() {
      // Pitch: W=up, S=down. In our forward(yaw,pitch) convention, +pitch = look up.
      let pitch = 0;
      if (down.has('KeyW')) pitch += 1;
      if (down.has('KeyS')) pitch -= 1;
      let yaw = 0;
      if (down.has('KeyD')) yaw += 1;
      if (down.has('KeyA')) yaw -= 1;
      const fire = down.has('Space');
      const boost = down.has('ShiftLeft') || down.has('ShiftRight');
      const pulse = rising.has('KeyR');
      return { yaw, pitch, fire, boost, pulse };
    },
    risingKey(code) { return rising.has(code); },
    clearRising() { rising.clear(); },
    hasAnyInput() { return firstInputAt !== 0; },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
