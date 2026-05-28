// Per-sector background landmark. One big silhouette in the distance that
// makes each level feel like a place, not an arena.

import * as THREE from 'three';

function makeCherryTree() {
  // A floating tree-like silhouette built from a cluster of blossom puffs
  // around a slender trunk. Stylized — not photo-real.
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x8a4a5a, roughness: 0.85,
    emissive: 0x402030, emissiveIntensity: 0.3,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 22, 10), trunkMat);
  trunk.position.y = -2;
  g.add(trunk);
  // Branches as a few thin cylinders fanning out.
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, 8, 8), trunkMat);
    const a = (i / 6) * Math.PI * 2;
    b.position.set(Math.cos(a) * 3, 6, Math.sin(a) * 3);
    b.rotation.z = Math.cos(a) * 0.5;
    b.rotation.x = Math.sin(a) * 0.5;
    g.add(b);
  }
  // Blossom puffs as glowing pink spheres.
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xffb4d8, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (let i = 0; i < 28; i++) {
    const r = 4 + Math.random() * 5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.6 - 0.1;
    const s = 2 + Math.random() * 3.5;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), puffMat.clone());
    puff.material.color.set(i % 3 === 0 ? 0xfff0fa : 0xffb4d8);
    puff.position.set(
      Math.cos(theta) * r * Math.cos(phi),
      10 + Math.sin(phi) * r,
      Math.sin(theta) * r * Math.cos(phi),
    );
    g.add(puff);
  }
  return g;
}

function makeWhale() {
  // A long translucent capsule with a tail fin — a ghost whale.
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x80e8ff, transparent: true, opacity: 0.42,
    emissive: 0x60c8ff, emissiveIntensity: 0.55,
    roughness: 0.55, depthWrite: false,
  });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(4, 22, 12, 24), mat);
  body.rotation.z = Math.PI / 2;
  g.add(body);
  // Tail: a flat fin (two tilted boxes).
  const finMat = mat.clone();
  finMat.opacity = 0.55;
  const finL = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 4), finMat);
  finL.position.set(-13, 0, -2.5);
  finL.rotation.y = Math.PI / 6;
  g.add(finL);
  const finR = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 4), finMat);
  finR.position.set(-13, 0, 2.5);
  finR.rotation.y = -Math.PI / 6;
  g.add(finR);
  // A subtle dorsal glow
  const dorsal = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), new THREE.MeshBasicMaterial({
    color: 0xc4f4ff, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  dorsal.position.set(4, 4, 0);
  g.add(dorsal);
  return g;
}

function makeWitheredTree() {
  // A skeletal vertical tree silhouette with sparse branches.
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x4a3a6a, roughness: 0.9,
    emissive: 0xb89bff, emissiveIntensity: 0.18,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.6, 36, 8), mat);
  g.add(trunk);
  // Branches — random angles
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.5, 6 + Math.random() * 6, 6),
      mat,
    );
    const a = Math.random() * Math.PI * 2;
    const h = -10 + Math.random() * 24;
    b.position.set(Math.cos(a) * 1.5, h, Math.sin(a) * 1.5);
    b.rotation.z = Math.cos(a) * (0.4 + Math.random() * 0.5);
    b.rotation.x = Math.sin(a) * (0.4 + Math.random() * 0.5);
    g.add(b);
  }
  // A few hanging lavender lights ("memory waystones")
  const lampMat = new THREE.MeshBasicMaterial({
    color: 0xe8d8ff, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (let i = 0; i < 9; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.7 + Math.random() * 0.6, 10, 8), lampMat);
    const a = Math.random() * Math.PI * 2;
    l.position.set(Math.cos(a) * (4 + Math.random() * 6), -4 + Math.random() * 14, Math.sin(a) * (4 + Math.random() * 6));
    g.add(l);
  }
  return g;
}

function makeWreckedFleet() {
  // Several drifting hull shards.
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9fffd0, roughness: 0.5, metalness: 0.3,
    emissive: 0x6ad0a0, emissiveIntensity: 0.3,
  });
  for (let i = 0; i < 7; i++) {
    const w = 4 + Math.random() * 6;
    const h = 2 + Math.random() * 3;
    const d = 8 + Math.random() * 12;
    const piece = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    piece.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 30);
    piece.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    g.add(piece);
  }
  // A few glowing window-lights
  const windowMat = new THREE.MeshBasicMaterial({ color: 0xe8fff0, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 14; i++) {
    const wm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), windowMat);
    wm.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 30);
    g.add(wm);
  }
  return g;
}

function makeCathedralArch() {
  // Two tall warm-gold arches.
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd07a, metalness: 0.4, roughness: 0.35,
    emissive: 0xffb84a, emissiveIntensity: 0.45,
  });
  for (const sx of [-8, 8]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(12, 1.2, 12, 28, Math.PI), mat);
    arch.position.set(sx, 0, 0);
    arch.rotation.z = Math.PI; // rotate so the opening faces up
    g.add(arch);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 24, 14), mat);
    pillar.position.set(sx - 12, -10, 0);
    g.add(pillar);
    const pillar2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 24, 14), mat);
    pillar2.position.set(sx + 12, -10, 0);
    g.add(pillar2);
  }
  // Central seed-star glow
  const star = new THREE.Mesh(
    new THREE.SphereGeometry(3, 22, 18),
    new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  star.position.set(0, 0, 0);
  g.add(star);
  return g;
}

const FACTORIES = {
  cherryTree: makeCherryTree,
  whaleSilhouette: makeWhale,
  witheredTree: makeWitheredTree,
  wreckedFleet: makeWreckedFleet,
  cathedralArch: makeCathedralArch,
};

export function makeLandmarks(scene) {
  // Lazy-built per kind. We hide all and show the active one when the level
  // changes.
  const built = {};
  const root = new THREE.Group();
  // Place the root far in front of where the player tends to fly.
  root.position.set(0, 4, -180);
  scene.add(root);
  let activeKind = null;

  function set(kind) {
    if (activeKind === kind) return;
    if (activeKind && built[activeKind]) built[activeKind].visible = false;
    activeKind = kind;
    if (!kind) return;
    if (!built[kind]) {
      const m = FACTORIES[kind] && FACTORIES[kind]();
      if (!m) return;
      built[kind] = m;
      root.add(m);
    }
    built[kind].visible = true;
  }

  function update(dt) {
    // Gentle constant rotation gives every landmark a life of its own.
    if (activeKind && built[activeKind]) {
      built[activeKind].rotation.y += dt * 0.08;
    }
    // Slight bobbing.
    root.position.y = 4 + Math.sin(performance.now() * 0.0004) * 1.2;
  }

  return { set, update, root };
}
