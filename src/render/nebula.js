// Background — twinkling starfield + drifting nebula billboards.

import * as THREE from 'three';

function makeStarfield(count = 2500, radius = 380) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    // Uniform on sphere
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const r = radius * (0.65 + Math.random() * 0.35);
    const s = Math.sqrt(1 - u * u);
    tmp.set(s * Math.cos(t), u, s * Math.sin(t)).multiplyScalar(r);
    pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z;
    const c = Math.random();
    if (c < 0.6) { col[i * 3] = 1; col[i * 3 + 1] = 0.92; col[i * 3 + 2] = 0.98; }
    else if (c < 0.85) { col[i * 3] = 0.75; col[i * 3 + 1] = 0.9; col[i * 3 + 2] = 1.0; }
    else { col[i * 3] = 1.0; col[i * 3 + 1] = 0.83; col[i * 3 + 2] = 0.95; }
    sz[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  return new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 2.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: makeRadialTexture(),
      alphaTest: 0.02,
    }),
  );
}

// Soft nebula puffs — large semi-transparent sprites that drift.
function makeNebulaPuffs(palette) {
  const group = new THREE.Group();
  const tex = makeRadialTexture();
  const puffs = [];
  for (let i = 0; i < 22; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: i % 2 === 0 ? palette.primary : palette.accent,
      transparent: true,
      opacity: 0.07 + Math.random() * 0.09,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    const r = 120 + Math.random() * 180;
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    sp.position.set(s * Math.cos(t) * r, u * r * 0.4, s * Math.sin(t) * r);
    const sc = 60 + Math.random() * 110;
    sp.scale.set(sc, sc, 1);
    group.add(sp);
    puffs.push({ sp, drift: new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.4) });
  }
  return { group, puffs };
}

export function makeRadialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeNebula() {
  const group = new THREE.Group();
  const stars = makeStarfield();
  group.add(stars);
  const palette = { primary: 0xffb4d8, accent: 0xfff0fa };
  const puffs = makeNebulaPuffs(palette);
  group.add(puffs.group);
  return { group, stars, puffs };
}

export function setNebulaPalette(neb, palette) {
  for (let i = 0; i < neb.puffs.puffs.length; i++) {
    const p = neb.puffs.puffs[i];
    p.sp.material.color.set(i % 2 === 0 ? palette.primary : palette.accent);
  }
}

export function updateNebula(neb, dt) {
  // Slow rotate the puff group
  neb.puffs.group.rotation.y += dt * 0.005;
  // Drift puffs
  for (const p of neb.puffs.puffs) {
    p.sp.position.addScaledVector(p.drift, dt);
  }
  // Twinkle: jitter point size by reassigning material size slightly
  const mat = neb.stars.material;
  mat.size = 1.0 + Math.sin(performance.now() * 0.0015) * 0.25;
}
