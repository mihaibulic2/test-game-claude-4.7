// Player ship mesh — the Petal Drive. Pearl body, four pastel petals, two
// emissive heart thrusters, a little sparkle trail.

import * as THREE from 'three';
import { makeRadialTexture } from './nebula.js';

const PETAL_DIRS = [
  [1, 0],   // right
  [-1, 0],  // left
  [0, 1],   // up
  [0, -1],  // down
];

export function makeShipMesh() {
  const group = new THREE.Group();

  // Body — soft pearl teardrop
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 28, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfff5fb,
      roughness: 0.35,
      metalness: 0.05,
      emissive: 0xffe2f0,
      emissiveIntensity: 0.18,
    }),
  );
  body.scale.set(1.1, 0.78, 1.4);
  group.add(body);

  // Nose — a small rounded cone
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 1.0, 18),
    new THREE.MeshStandardMaterial({
      color: 0xfff8fc,
      roughness: 0.25,
      emissive: 0xffd6e9,
      emissiveIntensity: 0.4,
    }),
  );
  nose.rotation.x = -Math.PI / 2; // point along -Z
  nose.position.z = -1.4;
  group.add(nose);

  // Headlight — soft warm point light at the nose
  const headlight = new THREE.PointLight(0xffe2f0, 0.7, 10, 2);
  headlight.position.set(0, 0.05, -1.6);
  group.add(headlight);

  // Face — two big glowing eyes that gently track the aim point. Each eye
  // is a glowing white sclera + a soft dark pupil that drifts toward the
  // aim direction in the ship's local frame.
  const eyes = [];
  for (const sx of [-0.32, 0.32]) {
    const eyeWrap = new THREE.Group();
    eyeWrap.position.set(sx, 0.18, -0.55);
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      new THREE.MeshBasicMaterial({
        color: 0xfff0fa, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    eyeWrap.add(sclera);
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x1a0a20 }),
    );
    pupil.position.set(0, 0, -0.11);
    eyeWrap.add(pupil);
    // Eyelid — sits just above the eye, scales vertically to blink.
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfff5fb }),
    );
    lid.rotation.x = Math.PI;
    lid.scale.y = 0.001; // closed
    eyeWrap.add(lid);
    group.add(eyeWrap);
    eyes.push({ wrap: eyeWrap, sclera, pupil, lid });
  }

  // Four petals around the body
  const petalGeom = new THREE.SphereGeometry(0.55, 22, 18);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xffb4d8,
    roughness: 0.4,
    metalness: 0.05,
    emissive: 0xffb4d8,
    emissiveIntensity: 0.35,
  });
  const petals = [];
  for (const [dx, dy] of PETAL_DIRS) {
    const p = new THREE.Mesh(petalGeom, petalMat.clone());
    p.scale.set(0.5, 0.55, 0.9);
    p.position.set(dx * 1.0, dy * 0.55, -0.1);
    group.add(p);
    petals.push(p);
  }

  // Two thruster blobs (back, glowing pink)
  const thrusterMat = new THREE.MeshBasicMaterial({ color: 0xff9bd1 });
  const thrusters = [];
  for (const sx of [-0.45, 0.45]) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), thrusterMat);
    t.position.set(sx, -0.05, 1.1);
    group.add(t);
    thrusters.push(t);
  }

  // Sparkle trail — kept short so it never crosses behind the camera.
  // The first N points (closest to ship) are masked out so the trail starts
  // a few units back and won't bloom-flare in the camera's near plane.
  const TRAIL_N = 22;
  const positions = new Float32Array(TRAIL_N * 3);
  for (let i = 0; i < TRAIL_N; i++) {
    positions[i * 3 + 0] = 1e6;
    positions[i * 3 + 1] = 1e6;
    positions[i * 3 + 2] = 1e6;
  }
  const trailGeom = new THREE.BufferGeometry();
  trailGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const trail = new THREE.Points(
    trailGeom,
    new THREE.PointsMaterial({
      size: 0.38,
      color: 0xffd6e9,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      map: makeRadialTexture(),
      alphaTest: 0.02,
    }),
  );
  trail.frustumCulled = false;
  // Trail lives in world space, not as a ship child.
  const trailHistory = []; // {x,y,z,age}

  const obj = {
    group,
    body,
    nose,
    petals,
    thrusters,
    trail,
    trailHistory,
    eyes,
    blinkPhase: Math.random() * 6, // randomized so eyes don't blink in sync
    setPetalColor(hex) {
      for (const p of petals) {
        p.material.color.set(hex);
        p.material.emissive.set(hex);
      }
    },
  };
  return obj;
}

const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _aimLocal = new THREE.Vector3();
const _aimWorld = new THREE.Vector3();

export function updateShipMesh(ship, state, aimWorld, dt) {
  const s = state.ship;
  ship.group.position.set(s.pos.x, s.pos.y, s.pos.z);
  _e.set(s.heading.pitch, -s.heading.yaw, 0);
  ship.group.quaternion.setFromEuler(_e);

  // Eye tracking: convert the aim world point to the ship's local space, then
  // drift each pupil a tiny distance in that direction. Eyes always look
  // forward in repose; the aim just offsets the pupil position a touch.
  if (aimWorld && ship.eyes) {
    _aimWorld.set(aimWorld.x, aimWorld.y, aimWorld.z);
    ship.group.worldToLocal(_aimLocal.copy(_aimWorld));
    // Normalize the horizontal/vertical offset and apply a small max travel.
    const maxOffset = 0.07;
    const ax = Math.max(-1, Math.min(1, _aimLocal.x * 0.02));
    const ay = Math.max(-1, Math.min(1, _aimLocal.y * 0.02));
    for (const e of ship.eyes) {
      e.pupil.position.x = ax * maxOffset;
      e.pupil.position.y = ay * maxOffset;
    }
  }

  // Blink every few seconds — eyelid slides closed then open quickly.
  ship.blinkPhase += dt;
  // Cycle of ~4s. Blink occupies last 0.18s of the cycle.
  const cycle = 4.0;
  const phase = ship.blinkPhase % cycle;
  let lidY = 0.001;
  if (phase > cycle - 0.18) {
    const u = (phase - (cycle - 0.18)) / 0.18; // 0..1
    // Triangle wave: 0 → 1 → 0
    const k = u < 0.5 ? u * 2 : (1 - u) * 2;
    lidY = 0.001 + k * 1.4;
  }
  for (const e of ship.eyes) e.lid.scale.y = lidY;

  // Petal wobble (subtle sine breathing)
  const t = (state.levelTime || 0);
  for (let i = 0; i < ship.petals.length; i++) {
    const p = ship.petals[i];
    const w = Math.sin(t * 3 + i * 1.6) * 0.06;
    p.position.z = -0.1 + w;
    const k = 1 + Math.sin(t * 4 + i * 0.7) * 0.05;
    p.scale.set(0.5 * k, 0.55 * k, 0.9);
  }

  // Thruster pulse — bigger when boosting
  const tk = (s.boosting ? 1.4 : 1) + Math.sin(t * 18) * 0.12;
  for (const th of ship.thrusters) {
    th.scale.setScalar(tk);
    th.material.color.setHex(s.boosting ? 0xff7eb8 : 0xff9bd1);
  }

  // Squash when boosting
  const sq = s.boosting ? 1.15 : 1.0;
  ship.body.scale.z = 1.4 * sq;

  // Damage flash via opacity blink
  const inv = s.invuln;
  const blink = inv > 0 && Math.floor(t * 24) % 2 === 0;
  ship.body.material.opacity = blink ? 0.4 : 1.0;
  ship.body.material.transparent = blink;

  // Update sparkle trail — append a snapshot of current ship pos. Trail is
  // capped to 22 points so it spans only ~0.36s of flight and never
  // intersects the camera near-plane.
  const TRAIL_N = 22;
  // Mask off the first 4 points so the trail visibly starts a few units
  // behind the ship rather than right on top of it.
  const MASK = 4;
  ship.trailHistory.push({ x: s.pos.x, y: s.pos.y, z: s.pos.z });
  while (ship.trailHistory.length > TRAIL_N) ship.trailHistory.shift();
  const arr = ship.trail.geometry.attributes.position.array;
  const histLen = ship.trailHistory.length;
  for (let i = 0; i < TRAIL_N; i++) {
    // History is oldest→newest. We render the OLDEST points as the visible
    // tail. Hide the MASK newest ones (closest to ship).
    if (i < histLen - MASK) {
      const p = ship.trailHistory[i];
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    } else {
      arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = 1e6;
    }
  }
  ship.trail.geometry.attributes.position.needsUpdate = true;
  // Add the trail to the scene once.
  if (!ship.trail.parent) {
    ship.group.parent && ship.group.parent.add(ship.trail);
  }
}
