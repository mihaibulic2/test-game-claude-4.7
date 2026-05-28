// Keyboard + mouse input → intents object. Render-layer only.
//
// Mouse position is tracked in normalized device coordinates (-1..1, with
// +y up). The render layer projects it to a 3D world point each frame to
// build intents.aim (the decoupled reticle target). Bullets fire from the
// muzzle toward that point, so flying direction and aim are independent.

export function makeInput() {
  const down = new Set();
  const rising = new Set();
  let firstInputAt = 0;

  // Mouse state: normalized device coords. Starts at center so before the
  // player moves the mouse, the reticle sits straight ahead.
  const mouse = { ndcX: 0, ndcY: 0, leftDown: false, rightDown: false };

  function onKeyDown(e) {
    if (e.repeat) return;
    if (firstInputAt === 0) firstInputAt = performance.now();
    down.add(e.code);
    rising.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }
  function onKeyUp(e) { down.delete(e.code); }
  function onBlur() { down.clear(); mouse.leftDown = false; mouse.rightDown = false; }

  function onMouseMove(e) {
    if (firstInputAt === 0) firstInputAt = performance.now();
    const w = window.innerWidth, h = window.innerHeight;
    mouse.ndcX = (e.clientX / w) * 2 - 1;
    mouse.ndcY = -((e.clientY / h) * 2 - 1);
  }
  function onMouseDown(e) {
    if (firstInputAt === 0) firstInputAt = performance.now();
    if (e.button === 0) mouse.leftDown = true;
    if (e.button === 2) mouse.rightDown = true;
  }
  function onMouseUp(e) {
    if (e.button === 0) mouse.leftDown = false;
    if (e.button === 2) mouse.rightDown = false;
  }
  function onContextMenu(e) { e.preventDefault(); }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('contextmenu', onContextMenu);

  return {
    intents() {
      let pitch = 0;
      if (down.has('KeyW')) pitch += 1;
      if (down.has('KeyS')) pitch -= 1;
      let yaw = 0;
      if (down.has('KeyD')) yaw += 1;
      if (down.has('KeyA')) yaw -= 1;
      // Fire on Space OR left mouse. Pulse on R OR right mouse (rising).
      const fire = down.has('Space') || mouse.leftDown;
      const boost = down.has('ShiftLeft') || down.has('ShiftRight');
      const pulse = rising.has('KeyR') || rising.has('Mouse2');
      return { yaw, pitch, fire, boost, pulse };
    },
    mouseNDC() { return { x: mouse.ndcX, y: mouse.ndcY }; },
    risingKey(code) { return rising.has(code); },
    clearRising() { rising.clear(); },
    hasAnyInput() { return firstInputAt !== 0; },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
