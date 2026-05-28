// 3D reticle — floats at the player's aim point, always faces the camera.
// Cute petal-cross shape with a pulsing core; turns warm pink when an enemy
// sits behind it.

import * as THREE from 'three';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();

export function makeReticle() {
  const group = new THREE.Group();

  // Outer ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.08, 12, 36),
    new THREE.MeshBasicMaterial({
      color: 0xffd6e9,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
  group.add(ring);

  // Four tiny petal dots at 90° intervals
  const petalGeom = new THREE.SphereGeometry(0.18, 10, 8);
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xfff0fa,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const petals = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const p = new THREE.Mesh(petalGeom, petalMat);
    p.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0);
    group.add(p);
    petals.push(p);
  }

  // Center dot
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffe2f0,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
  group.add(core);

  // Render on top so the reticle is always visible.
  group.renderOrder = 999;
  group.visible = false; // hidden until play

  return { group, ring, petals, core };
}

export function updateReticle(reticle, aimPos, camera, state, dt) {
  // Only show during play. The HTML crosshair handles non-play phases.
  const shouldShow = state.phase === 'play';
  reticle.group.visible = shouldShow;
  if (!shouldShow) return;

  reticle.group.position.set(aimPos.x, aimPos.y, aimPos.z);

  // Face the camera (billboard).
  _v.copy(camera.position);
  reticle.group.lookAt(_v);

  // Scale slightly with distance so the reticle reads the same on screen.
  const dist = reticle.group.position.distanceTo(camera.position);
  const s = Math.max(0.6, Math.min(1.4, dist / 60));
  reticle.group.scale.setScalar(s);

  // Soft pulse on the core + ring.
  const t = performance.now() * 0.001;
  const k = 0.85 + Math.sin(t * 4.2) * 0.15;
  reticle.core.scale.setScalar(k);
  reticle.ring.material.opacity = 0.7 + Math.sin(t * 3.1) * 0.2;
}
