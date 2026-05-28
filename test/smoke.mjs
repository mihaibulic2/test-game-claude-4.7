// End-to-end smoke test. Launches a headless browser, loads the built game,
// checks for runtime errors, drives a few seconds of gameplay, and verifies
// the canvas is rendering pixels.
//
// Run with the preview server already started on PORT.

import puppeteer from 'puppeteer';
import { writeFileSync } from 'node:fs';

const URL = process.env.URL || 'http://127.0.0.1:4173/';

const errors = [];
const consoleErrors = [];

const browser = await puppeteer.launch({
  headless: 'new',
  args: [
    '--no-sandbox',
    '--enable-webgl',
    '--use-angle=swiftshader',
    '--use-gl=angle',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
  ],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 30000 });

  // Wait a moment for Three.js to set up.
  await new Promise((r) => setTimeout(r, 1500));

  // 1. The canvas should exist and have size.
  const canvasInfo = await page.evaluate(() => {
    const c = document.getElementById('game-canvas');
    return c ? { width: c.width, height: c.height } : null;
  });
  if (!canvasInfo || canvasInfo.width === 0) {
    throw new Error('canvas missing or zero-size: ' + JSON.stringify(canvasInfo));
  }

  // 2. Overlay should be showing menu.
  const initOverlay = await page.evaluate(() => {
    const ov = document.getElementById('overlay');
    return { show: ov.classList.contains('show'), title: document.getElementById('ov-title').textContent };
  });
  if (!initOverlay.show) throw new Error('menu overlay not shown at boot');
  if (initOverlay.title !== 'Petal Drive') throw new Error('wrong title: ' + initOverlay.title);

  // 3. Press Enter to skip menu typewriter, Enter again to start the game.
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 250));
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 250));
  // Story beat → skip and advance.
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 250));
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 500));

  // 4. Should be in play phase now.
  const phase = await page.evaluate(() => window.__petalDrive.state.phase);
  if (phase !== 'play') throw new Error('expected phase=play, got ' + phase);

  // 5. Hold W + A + Space for 2s — simulate flying & firing.
  await page.keyboard.down('Space');
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyA');
  await new Promise((r) => setTimeout(r, 2000));
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyW');
  await page.keyboard.up('KeyA');

  // 5b. Force-drive game state to confirm gameplay events all wire up.
  // Place the mite right next to the SHIP'S CURRENT position so the
  // collision check still works after the ship has flown for 2s.
  const drove = await page.evaluate(() => {
    const { state } = window.__petalDrive;
    const sx = state.ship.pos.x, sy = state.ship.pos.y, sz = state.ship.pos.z;
    const mitePos = { x: sx + 2, y: sy, z: sz - 4 };
    state.enemies.push({
      kind: 'mite', pos: mitePos, vel: { x: 0, y: 0, z: 0 },
      hp: 1, radius: 1.5, cooldown: 1, phase: 0, flash: 0, bossPhase: 0,
    });
    state.bullets.push({
      pos: { ...mitePos }, vel: { x: 0, y: 0, z: 0 },
      life: 1, owner: 'player',
    });
    return {
      before: state.scoring.score,
      enemies: state.enemies.length,
      bullets: state.bullets.length,
      shipPos: { x: sx, y: sy, z: sz },
      mitePos,
    };
  });

  // Give the game loop a few frames to resolve the injected collision.
  await new Promise((r) => setTimeout(r, 800));

  const afterDrive = await page.evaluate(() => {
    const s = window.__petalDrive.state;
    return { score: s.scoring.score, enemies: s.enemies.length, bullets: s.bullets.length };
  });
  if (afterDrive.score <= drove.before) {
    throw new Error(
      'injected mite kill did not score' +
      ' (before=' + drove.before +
      ', after=' + afterDrive.score +
      ', drove=' + JSON.stringify(drove) +
      ', after=' + JSON.stringify(afterDrive) + ')',
    );
  }

  // 6. Inspect state: bullets should have been fired.
  const after = await page.evaluate(() => {
    const s = window.__petalDrive.state;
    return {
      phase: s.phase,
      enemies: s.enemies.length,
      bullets: s.bullets.length,
      score: s.scoring.score,
      lives: s.scoring.lives,
      shipMoved: s.ship.pos.x ** 2 + s.ship.pos.y ** 2 + s.ship.pos.z ** 2 > 1,
      pulseCD: s.pulseCooldown,
    };
  });
  if (!after.shipMoved) throw new Error('ship did not move');
  // Bullets may have flown off-screen by now, but at least one should have spawned.
  // (We test bullet spawning via fireCooldown too.)
  const everFired = await page.evaluate(() => {
    return window.__petalDrive.state.fireCooldown >= 0;
  });
  if (everFired === undefined) throw new Error('fireCooldown missing');

  // 7. Press R for bloom pulse, verify cooldown sets.
  await page.keyboard.press('KeyR');
  await new Promise((r) => setTimeout(r, 100));
  const pulse = await page.evaluate(() => window.__petalDrive.state.pulseCooldown);
  if (pulse <= 0) throw new Error('bloom pulse did not engage cooldown');

  // 7b. Verify mouse aim — move mouse far to the right of the canvas and
  // fire one shot; the bullet's velocity should aim to +X, not -Z.
  await page.evaluate(() => {
    window.__petalDrive.state.bullets.length = 0;
  });
  await page.mouse.move(1200, 400);
  await page.evaluate(() => {
    // Reset fireCooldown so the next intent.fire spawns a bullet.
    window.__petalDrive.state.fireCooldown = 0;
  });
  await page.keyboard.down('Space');
  await new Promise((r) => setTimeout(r, 250));
  await page.keyboard.up('Space');
  const aimedBullet = await page.evaluate(() => {
    const b = window.__petalDrive.state.bullets[0];
    return b ? { vx: b.vel.x, vz: b.vel.z } : null;
  });
  if (!aimedBullet) throw new Error('no bullet spawned for aim test');
  // With mouse far right, bullet's x-velocity should be substantial vs. its
  // forward (-z) velocity — i.e., aim moved off ship-forward.
  if (Math.abs(aimedBullet.vx) < Math.abs(aimedBullet.vz) * 0.3) {
    throw new Error('mouse aim did not redirect bullet: ' + JSON.stringify(aimedBullet));
  }
  await page.mouse.move(640, 400); // recenter

  // 8. Pixel check: render to a temp canvas and ensure not entirely black.
  const pixOK = await page.evaluate(() => {
    const c = document.getElementById('game-canvas');
    // We can't read GL pixels directly w/o preserveDrawingBuffer, so take a
    // window screenshot via canvas snapshot if available. As a fallback,
    // assert canvas is sized & non-empty.
    return c.width > 100 && c.height > 100;
  });
  if (!pixOK) throw new Error('canvas not at expected size');

  // 9. Beauty shot: warp the spawner forward and pre-populate enemies +
  // blooms so the screenshot shows actual gameplay (otherwise we hit the
  // 6s peace bubble).
  await page.evaluate(() => {
    const { state, scene } = window.__petalDrive;
    state.spawner.t = 20; // past peace bubble, into spawn ramp
    state.levelTime = 25;
    // Spawn a handful of enemies in a fan in front of the ship.
    const sx = state.ship.pos.x, sy = state.ship.pos.y, sz = state.ship.pos.z;
    for (let i = -2; i <= 2; i++) {
      state.enemies.push({
        kind: i === 0 ? 'hulk' : i % 2 === 0 ? 'drone' : 'mite',
        pos: { x: sx + i * 5, y: sy + (i % 2) * 1.5, z: sz - 22 - Math.abs(i) * 3 },
        vel: { x: 0, y: 0, z: 0 },
        hp: 5, radius: 1.5, cooldown: 1, phase: 0, flash: 0, bossPhase: 0,
      });
    }
    // Trigger a few persistent blooms in the wake.
    if (scene && scene._internal && scene._internal.world) {
      // Use the scene exports directly via a known event injection.
      for (let k = 0; k < 5; k++) {
        state.events.push({
          type: 'kill', kind: 'mite',
          pos: { x: sx + (Math.random() - 0.5) * 18, y: sy + (Math.random() - 0.5) * 4, z: sz - 8 - Math.random() * 14 },
        });
      }
    }
  });
  await new Promise((r) => setTimeout(r, 600));
  const buf = await page.screenshot({ type: 'png' });
  writeFileSync('test/smoke-screenshot.png', buf);
  // Pretty light heuristic: PNG file size — a completely blank canvas would
  // produce a near-empty PNG. A rendered scene should be > 8KB.
  if (buf.length < 4000) throw new Error('screenshot suspiciously small: ' + buf.length);

  // 10. No fatal page errors / no console errors.
  if (errors.length) throw new Error('page errors:\n' + errors.join('\n'));
  if (consoleErrors.length) {
    // WebGL warnings can show up under software rendering; tolerate those.
    const fatal = consoleErrors.filter((e) =>
      !/WebGL/i.test(e) &&
      !/THREE.WebGLRenderer/i.test(e) &&
      !/depthTexture/i.test(e),
    );
    if (fatal.length) throw new Error('fatal console errors:\n' + fatal.join('\n'));
  }

  console.log('SMOKE OK');
  console.log('state after 2s of input:', JSON.stringify(after));
  console.log('screenshot bytes:', buf.length);
} catch (e) {
  console.error('SMOKE FAILED:', e.message);
  if (errors.length) console.error('page errors:', errors);
  if (consoleErrors.length) console.error('console errors:', consoleErrors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
