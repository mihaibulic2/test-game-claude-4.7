// Ambient cherry-blossom petals — constantly drifting through the camera's
// view volume. Each petal floats with a sway pattern and wraps when it
// drifts too far from the player.
//
// Implemented as a Points cloud with a petal-shaped sprite texture so the
// renderer can push many of them with one draw call.

import * as THREE from 'three';

function makePetalTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  // Soft petal: rounded teardrop with a pink-to-pearl gradient.
  const g = ctx.createRadialGradient(64, 56, 4, 64, 64, 56);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,214,233,0.9)');
  g.addColorStop(0.8, 'rgba(255,180,216,0.45)');
  g.addColorStop(1, 'rgba(255,180,216,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  // Two arcs forming a heart-petal.
  ctx.moveTo(64, 110);
  ctx.bezierCurveTo(0, 80, 16, 8, 64, 48);
  ctx.bezierCurveTo(112, 8, 128, 80, 64, 110);
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const COUNT = 140;
const VOLUME = 90; // half-extent of the drift cube around the camera

export function makePetals() {
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  // Random in a cube around origin (will be reanchored to camera each frame).
  for (let i = 0; i < COUNT; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 2 * VOLUME;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 2 * VOLUME;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2 * VOLUME;
    // Subtle tint variation around pink.
    const c = 0.85 + Math.random() * 0.15;
    colors[i * 3] = 1.0 * c;
    colors[i * 3 + 1] = 0.74 * c;
    colors[i * 3 + 2] = 0.87 * c;
  }
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 1.4,
    map: makePetalTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    alphaTest: 0.02,
  });
  const points = new THREE.Points(geom, mat);
  points.frustumCulled = false;
  // Per-petal animation state stored alongside the buffer.
  const data = [];
  for (let i = 0; i < COUNT; i++) {
    data.push({
      vx: (Math.random() - 0.5) * 0.6,
      vy: -0.4 - Math.random() * 0.6,
      vz: (Math.random() - 0.5) * 0.6,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.6 + Math.random() * 1.2,
      swayAmp: 0.6 + Math.random() * 1.0,
    });
  }
  return { points, data, mat };
}

export function updatePetals(petals, camera, dt) {
  const arr = petals.points.geometry.attributes.position.array;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  for (let i = 0; i < COUNT; i++) {
    const d = petals.data[i];
    let x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2];
    d.swayPhase += d.swaySpeed * dt;
    x += (d.vx + Math.sin(d.swayPhase) * d.swayAmp) * dt;
    y += d.vy * dt;
    z += (d.vz + Math.cos(d.swayPhase * 0.8) * d.swayAmp) * dt;

    // Wrap around the camera so petals always surround it.
    if (x - cx > VOLUME) x -= VOLUME * 2;
    if (x - cx < -VOLUME) x += VOLUME * 2;
    if (y - cy > VOLUME) y -= VOLUME * 2;
    if (y - cy < -VOLUME) y += VOLUME * 2;
    if (z - cz > VOLUME) z -= VOLUME * 2;
    if (z - cz < -VOLUME) z += VOLUME * 2;

    arr[i * 3] = x;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = z;
  }
  petals.points.geometry.attributes.position.needsUpdate = true;
}

export function setPetalsColor(petals, hex) {
  const c = new THREE.Color(hex);
  const colors = petals.points.geometry.attributes.color.array;
  for (let i = 0; i < COUNT; i++) {
    const v = 0.85 + (i % 7) * 0.02;
    colors[i * 3] = c.r * v;
    colors[i * 3 + 1] = c.g * v;
    colors[i * 3 + 2] = c.b * v;
  }
  petals.points.geometry.attributes.color.needsUpdate = true;
}
