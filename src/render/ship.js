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

  // Sparkle trail — a points cloud behind the ship.
  const TRAIL_N = 60;
  const positions = new Float32Array(TRAIL_N * 3);
  const sizes = new Float32Array(TRAIL_N);
  for (let i = 0; i < TRAIL_N; i++) {
    positions[i * 3 + 0] = 0;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = 0;
    sizes[i] = 0;
  }
  const trailGeom = new THREE.BufferGeometry();
  trailGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const trail = new THREE.Points(
    trailGeom,
    new THREE.PointsMaterial({
      size: 0.55,
      color: 0xffd6e9,
      transparent: true,
      opacity: 0.45,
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

export function updateShipMesh(ship, state, dt) {
  const s = state.ship;
  ship.group.position.set(s.pos.x, s.pos.y, s.pos.z);
  _e.set(s.heading.pitch, -s.heading.yaw, 0);
  ship.group.quaternion.setFromEuler(_e);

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

  // Update sparkle trail — append a snapshot of current ship pos
  ship.trailHistory.push({ x: s.pos.x, y: s.pos.y, z: s.pos.z, age: 0 });
  for (const p of ship.trailHistory) p.age += dt;
  while (ship.trailHistory.length > 60) ship.trailHistory.shift();
  const arr = ship.trail.geometry.attributes.position.array;
  for (let i = 0; i < 60; i++) {
    const p = ship.trailHistory[i];
    if (p) {
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    } else {
      arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = 0;
    }
  }
  ship.trail.geometry.attributes.position.needsUpdate = true;
  ship.trail.material.opacity = 0.3;
  // Trail must be in the scene; add it once.
  if (!ship.trail.parent) {
    ship.group.parent && ship.group.parent.add(ship.trail);
  }
}
