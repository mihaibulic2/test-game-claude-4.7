// Three.js scene: ship, world, post-processing, camera. Pure render — reads
// the core game state and writes to meshes; never mutates state.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { getLevel } from '../core/level.js';
import { forward as coreForward } from '../core/physics.js';
import { makeShipMesh, updateShipMesh } from './ship.js';
import { makeWorld, syncWorld, spawnExplosion, spawnShieldBurst, spawnPulseRing, spawnSparkle, updateParticles } from './world.js';
import { makeNebula, updateNebula, setNebulaPalette } from './nebula.js';
import { sfx } from './audio.js';

export function makeScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06010f);
  scene.fog = new THREE.FogExp2(0x14081e, 0.006);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 5, 14);

  // Lights — soft hemisphere + a warm key from the front.
  const hemi = new THREE.HemisphereLight(0xffd1ec, 0x1a0a20, 0.7);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0fa, 0.55);
  key.position.set(8, 12, 6);
  scene.add(key);
  const fill = new THREE.PointLight(0xb89bff, 0.7, 80, 2);
  fill.position.set(-10, 4, -10);
  scene.add(fill);

  // Ship
  const ship = makeShipMesh();
  scene.add(ship.group);

  // Nebula background
  const nebula = makeNebula();
  scene.add(nebula.group);

  // World (enemies, bullets, pickups, particles)
  const world = makeWorld(scene);

  // Post-processing
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.55, // strength
    0.55, // radius
    0.82, // threshold — only the brightest hot spots bloom
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Persistent camera lerp state for smoothness
  const camTargetPos = new THREE.Vector3();
  const camTargetLook = new THREE.Vector3();
  const camCurrentLook = new THREE.Vector3();
  let cameraInitialized = false;

  function followCamera(state, dt) {
    const s = state.ship;
    const yaw = s.heading.yaw, pitch = s.heading.pitch;
    // Direction the ship faces.
    const f = coreForward(yaw, pitch);
    // Camera placed behind & above the ship.
    const behindDist = s.boosting ? 11.5 : 9.5;
    const upDist = 3.0;
    camTargetPos.set(
      s.pos.x - f.x * behindDist,
      s.pos.y - f.y * behindDist + upDist,
      s.pos.z - f.z * behindDist,
    );
    camTargetLook.set(
      s.pos.x + f.x * 14,
      s.pos.y + f.y * 14,
      s.pos.z + f.z * 14,
    );

    if (!cameraInitialized) {
      camera.position.copy(camTargetPos);
      camCurrentLook.copy(camTargetLook);
      cameraInitialized = true;
    } else {
      const k = Math.min(1, dt * 6.5);
      camera.position.lerp(camTargetPos, k);
      camCurrentLook.lerp(camTargetLook, k);
    }

    // Screen shake
    if (state.shake > 0) {
      const a = state.shake * 0.55;
      camera.position.x += (Math.random() - 0.5) * a;
      camera.position.y += (Math.random() - 0.5) * a;
      camera.position.z += (Math.random() - 0.5) * a;
    }
    camera.lookAt(camCurrentLook);
  }

  function applySector(state) {
    const level = getLevel(state.level);
    const fog = new THREE.Color(level.palette.fog);
    scene.fog.color.copy(fog);
    scene.background.copy(fog).multiplyScalar(0.35);
    fill.color.set(level.palette.primary);
    setNebulaPalette(nebula, level.palette);
    world.setPalette(level.palette);
    ship.setPetalColor(level.palette.primary);
  }
  let lastLevel = -1;

  function handleEvents(state) {
    for (const ev of state.events) {
      if (ev.type === 'shoot') {
        if (ev.owner === 'player') sfx.shoot();
      } else if (ev.type === 'kill') {
        if (ev.kind === 'boss') {
          sfx.victory();
          spawnExplosion(world, ev.pos, 0xfff0c8, 2.6);
        } else {
          sfx.explode();
          spawnExplosion(world, ev.pos, world.palette.primary, 1);
        }
      } else if (ev.type === 'hit') {
        sfx.hit();
      } else if (ev.type === 'shield') {
        sfx.shield();
        spawnShieldBurst(world, state.ship.pos);
      } else if (ev.type === 'pickup') {
        sfx.pickup();
        spawnSparkle(world, ev.pos);
      } else if (ev.type === 'pulse') {
        sfx.pulse();
        spawnPulseRing(world, ev.pos);
      } else if (ev.type === 'levelclear') {
        sfx.levelClear();
      } else if (ev.type === 'gameover') {
        sfx.gameOver();
      } else if (ev.type === 'victory') {
        sfx.victory();
      }
    }
    // events consumed by render — clear them
    state.events.length = 0;
  }

  function tick(state, dt) {
    if (state.level !== lastLevel) {
      lastLevel = state.level;
      applySector(state);
    }
    handleEvents(state);

    // Sync visuals to state.
    updateShipMesh(ship, state, dt);
    syncWorld(world, state, dt);
    updateNebula(nebula, dt);
    updateParticles(world, dt);

    followCamera(state, dt);
    composer.render();
  }

  return {
    tick,
    resize,
    dispose: () => {
      renderer.dispose();
      window.removeEventListener('resize', resize);
    },
    _internal: { scene, camera, renderer, ship, world, nebula },
  };
}
