// Enemies, bullets, pickups, particles — all pooled for stable FPS.

import * as THREE from 'three';
import { makeRadialTexture } from './nebula.js';

const _e = new THREE.Euler(0, 0, 0, 'YXZ');

// ---------- Enemy meshes ----------

function makeMite() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1, 18, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffb4d8, roughness: 0.4, metalness: 0.0,
      emissive: 0xffb4d8, emissiveIntensity: 0.5,
    }),
  );
  g.add(body);
  // Two dot eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a0a20 });
  const eyeGeom = new THREE.SphereGeometry(0.13, 10, 8);
  for (const x of [-0.35, 0.35]) {
    const e = new THREE.Mesh(eyeGeom, eyeMat);
    e.position.set(x, 0.15, -0.84);
    g.add(e);
  }
  // Cheek blush
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff5fa8, transparent: true, opacity: 0.5 });
  for (const x of [-0.55, 0.55]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), cheekMat);
    c.position.set(x, -0.05, -0.76);
    g.add(c);
  }
  return { group: g, body };
}

function makeDrone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.4, 1.4, 1, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0xbfd4ff, roughness: 0.3, metalness: 0.4,
      emissive: 0x80a4ff, emissiveIntensity: 0.5,
    }),
  );
  body.scale.set(1, 0.7, 1);
  g.add(body);
  // Single firing eye
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xff6b9c }),
  );
  eye.position.set(0, 0, -0.8);
  g.add(eye);
  return { group: g, body, eye };
}

function makeHulk() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.2, 1),
    new THREE.MeshStandardMaterial({
      color: 0xc0a8ff, roughness: 0.3, metalness: 0.2,
      emissive: 0xb89bff, emissiveIntensity: 0.45,
      flatShading: true,
    }),
  );
  g.add(body);
  // Inner glowing core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff0fa, transparent: true, opacity: 0.6 }),
  );
  g.add(core);
  return { group: g, body, core };
}

function makeWisp() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xb89bff, roughness: 0.5,
      emissive: 0xb89bff, emissiveIntensity: 0.7,
      transparent: true, opacity: 0.85,
    }),
  );
  body.scale.set(0.7, 1.6, 0.7);
  g.add(body);
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff0fa }),
  );
  g.add(dot);
  return { group: g, body, dot };
}

function makeBoss() {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(6, 1),
    new THREE.MeshStandardMaterial({
      color: 0xfff0fa, roughness: 0.25, metalness: 0.5,
      emissive: 0xffb4d8, emissiveIntensity: 0.55,
      flatShading: true,
    }),
  );
  g.add(shell);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 22, 18),
    new THREE.MeshBasicMaterial({ color: 0xffe2f0 }),
  );
  g.add(core);
  // Some orbiting petals/plates
  const plates = [];
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.18, 8, 18),
      new THREE.MeshStandardMaterial({
        color: 0xffd6e9, emissive: 0xffd6e9, emissiveIntensity: 0.55,
        roughness: 0.4, transparent: true, opacity: 0.85,
      }),
    );
    const a = (i / 8) * Math.PI * 2;
    p.position.set(Math.cos(a) * 7, Math.sin(a * 1.3) * 2, Math.sin(a) * 7);
    g.add(p);
    plates.push(p);
  }
  return { group: g, shell, core, plates };
}

const ENEMY_FACTORIES = {
  mite: makeMite,
  drone: makeDrone,
  hulk: makeHulk,
  wisp: makeWisp,
  boss: makeBoss,
};

function makeEnemyPool(scene) {
  const pools = {};
  for (const k of Object.keys(ENEMY_FACTORIES)) pools[k] = [];

  function acquire(kind) {
    const free = pools[kind].find((m) => !m._active);
    if (free) { free._active = true; free.group.visible = true; return free; }
    const m = ENEMY_FACTORIES[kind]();
    m._kind = kind; m._active = true;
    scene.add(m.group);
    pools[kind].push(m);
    return m;
  }
  function releaseAll() {
    for (const k of Object.keys(pools)) {
      for (const m of pools[k]) { m._active = false; m.group.visible = false; }
    }
  }
  function activeOf(kind) { return pools[kind].filter((m) => m._active); }
  return { acquire, releaseAll, activeOf, pools };
}

// ---------- Bullets ----------

function makeBulletPool(scene, color, size, count) {
  const geom = new THREE.SphereGeometry(size, 10, 8);
  const mat = new THREE.MeshBasicMaterial({ color });
  const pool = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geom, mat);
    m.visible = false;
    scene.add(m);
    pool.push(m);
  }
  return {
    pool,
    acquire(i) {
      let m = pool[i];
      if (!m) {
        m = new THREE.Mesh(geom, mat);
        scene.add(m);
        pool.push(m);
      }
      m.visible = true;
      return m;
    },
    hideFrom(i) {
      for (let j = i; j < pool.length; j++) pool[j].visible = false;
    },
  };
}

// ---------- Pickups ----------

function makePickupPool(scene) {
  const pool = [];
  function make(kind) {
    const g = new THREE.Group();
    let color = 0xffd6e9;
    if (kind === 'heart') color = 0xff7eb8;
    else if (kind === 'triple') color = 0xb89bff;
    else if (kind === 'shield') color = 0x80e8ff;
    else if (kind === 'slow') color = 0x9fffd0;
    const body = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: 0.9,
        roughness: 0.3, metalness: 0.2, flatShading: true,
      }),
    );
    g.add(body);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 14, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 }),
    );
    g.add(halo);
    return { group: g, body, halo, kind, active: true };
  }
  function acquire(kind) {
    const free = pool.find((p) => !p.active && p.kind === kind);
    if (free) { free.active = true; free.group.visible = true; return free; }
    const m = make(kind);
    scene.add(m.group);
    pool.push(m);
    return m;
  }
  function releaseAll() {
    for (const p of pool) { p.active = false; p.group.visible = false; }
  }
  return { acquire, releaseAll, pool };
}

// ---------- Particles ----------

function makeParticleSystem(scene, capacity = 500) {
  const positions = new Float32Array(capacity * 3);
  const colors = new Float32Array(capacity * 3);
  for (let i = 0; i < capacity * 3; i++) positions[i] = 1e6; // off-screen
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const m = new THREE.PointsMaterial({
    size: 1.2, vertexColors: true, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    map: makeRadialTexture(), alphaTest: 0.02,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  scene.add(points);
  // Each particle: pos, vel, life, age, color
  const data = [];
  for (let i = 0; i < capacity; i++) {
    data.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, age: 0, r: 1, gC: 1, b: 1 });
  }
  return { points, data, capacity };
}

function emitParticle(sys, p) {
  const d = sys.data;
  for (let i = 0; i < d.length; i++) {
    if (!d[i].active) {
      Object.assign(d[i], p, { active: true, age: 0 });
      return;
    }
  }
}

export function updateParticles(world, dt) {
  const sys = world.particles;
  const arr = sys.points.geometry.attributes.position.array;
  const col = sys.points.geometry.attributes.color.array;
  let anyChange = false;
  for (let i = 0; i < sys.data.length; i++) {
    const d = sys.data[i];
    if (!d.active) {
      arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = 1e6;
      continue;
    }
    d.age += dt;
    if (d.age >= d.life) {
      d.active = false;
      arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = 1e6;
      anyChange = true;
      continue;
    }
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    // Light gravity / damping toward velocity zero
    d.vx *= 0.96; d.vy *= 0.96; d.vz *= 0.96;
    arr[i * 3] = d.x; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = d.z;
    col[i * 3] = d.r; col[i * 3 + 1] = d.gC; col[i * 3 + 2] = d.b;
    anyChange = true;
  }
  if (anyChange) {
    sys.points.geometry.attributes.position.needsUpdate = true;
    sys.points.geometry.attributes.color.needsUpdate = true;
  }
}

export function spawnExplosion(world, pos, color, scale = 1) {
  const c = new THREE.Color(color);
  const n = Math.min(40, Math.floor(16 * scale));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const b = Math.random() * Math.PI - Math.PI / 2;
    const sp = (8 + Math.random() * 14) * scale;
    emitParticle(world.particles, {
      x: pos.x, y: pos.y, z: pos.z,
      vx: Math.cos(a) * Math.cos(b) * sp,
      vy: Math.sin(b) * sp,
      vz: Math.sin(a) * Math.cos(b) * sp,
      life: 0.5 + Math.random() * 0.4,
      r: c.r, gC: c.g, b: c.b,
    });
  }
}

export function spawnShieldBurst(world, pos) {
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    emitParticle(world.particles, {
      x: pos.x, y: pos.y, z: pos.z,
      vx: Math.cos(a) * 14, vy: 0, vz: Math.sin(a) * 14,
      life: 0.6,
      r: 0.5, gC: 0.91, b: 1.0,
    });
  }
}

export function spawnSparkle(world, pos) {
  for (let i = 0; i < 14; i++) {
    emitParticle(world.particles, {
      x: pos.x, y: pos.y, z: pos.z,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10,
      vz: (Math.random() - 0.5) * 10,
      life: 0.7,
      r: 1, gC: 0.84, b: 0.92,
    });
  }
}

export function spawnPulseRing(world, pos) {
  const ringGeom = new THREE.TorusGeometry(1, 0.2, 10, 36);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd6e9, transparent: true, opacity: 0.8 });
  const ring = new THREE.Mesh(ringGeom, ringMat);
  ring.position.set(pos.x, pos.y, pos.z);
  ring.rotation.x = Math.PI / 2;
  world.scene.add(ring);
  world.rings.push({ mesh: ring, age: 0, life: 0.7 });
}

// ---------- Persistent kill-blooms ----------
// Tiny flowers left behind where enemies died. They drift gently up, twirl,
// and fade. Pooled — never allocate per-kill.

function makeBloomMesh(color) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfff0c8, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  g.add(core);
  const petalMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 1,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const petals = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), petalMat.clone());
    const a = (i / 6) * Math.PI * 2;
    p.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0);
    p.scale.set(0.7, 0.45, 0.4);
    p.rotation.z = a;
    g.add(p);
    petals.push(p);
  }
  return { group: g, core, petals };
}

function makeBloomPool(scene, color, count = 60) {
  const pool = [];
  for (let i = 0; i < count; i++) {
    const m = makeBloomMesh(color);
    m.group.visible = false;
    m.active = false;
    scene.add(m.group);
    pool.push(m);
  }
  function tintAll(newColor) {
    for (const m of pool) {
      for (const p of m.petals) p.material.color.set(newColor);
    }
  }
  function acquire() {
    const free = pool.find((m) => !m.active);
    if (free) return free;
    const m = makeBloomMesh(color);
    scene.add(m.group);
    pool.push(m);
    return m;
  }
  return { pool, tintAll, acquire };
}

export function spawnBloom(world, pos, color = null) {
  const m = world.blooms.acquire();
  m.active = true;
  m.group.visible = true;
  m.group.position.set(pos.x + (Math.random() - 0.5) * 0.6, pos.y + (Math.random() - 0.5) * 0.6, pos.z + (Math.random() - 0.5) * 0.6);
  m.group.scale.setScalar(0.01);
  m.group.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  m.life = 7.0;
  m.age = 0;
  m.driftY = 1.2 + Math.random() * 0.6;
  m.spin = (Math.random() - 0.5) * 1.2;
  const c = color != null ? color : world.palette.primary;
  for (const p of m.petals) p.material.color.set(c);
}

function updateBlooms(world, dt) {
  for (const m of world.blooms.pool) {
    if (!m.active) continue;
    m.age += dt;
    const u = m.age / m.life;
    if (u >= 1) {
      m.active = false;
      m.group.visible = false;
      continue;
    }
    // Pop-in (first 0.25s), gentle drift up, fade out toward end.
    const popIn = Math.min(1, m.age / 0.25);
    const ease = 1 - Math.pow(1 - popIn, 3); // ease-out cubic
    m.group.scale.setScalar(ease * (1 - u * 0.4));
    m.group.position.y += m.driftY * dt * (1 - u * 0.5);
    m.group.rotation.z += m.spin * dt;
    const fade = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
    m.core.material.opacity = fade;
    for (const p of m.petals) p.material.opacity = fade * 0.9;
  }
}

// ---------- Hollow void ----------
// A big dark sphere in the distance that visibly recedes as the player
// makes progress through a sector.

function makeHollowMesh(scene) {
  // A large semi-transparent dark sphere with a torn-ring around it.
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x070210,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  group.add(core);
  // A purple/black halo
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 28, 20),
    new THREE.MeshBasicMaterial({
      color: 0x2a103a,
      transparent: true,
      opacity: 0.35,
      blending: THREE.NormalBlending,
      depthWrite: false,
    }),
  );
  group.add(halo);
  // Cracks / outer ring (torus with random rotation)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.04, 6, 64),
    new THREE.MeshBasicMaterial({
      color: 0xb04a8a,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(ring);
  // Second ring at a tilt
  const ring2 = ring.clone();
  ring2.rotation.x = Math.PI / 2;
  ring2.material = ring.material.clone();
  ring2.material.opacity = 0.22;
  group.add(ring2);

  scene.add(group);
  group.visible = false;
  return { group, core, halo, ring, ring2, baseScale: 26 };
}

function updateHollow(world, state, dt) {
  const h = world.hollow;
  if (!h) return;
  // Show during play; hide otherwise.
  const show = state.phase === 'play';
  h.group.visible = show;
  if (!show) return;

  // Place the Hollow far in front of the ship's general direction. We anchor
  // it relative to world origin so it doesn't feel like it follows the
  // player — but we rotate it slowly for life.
  const t = performance.now() * 0.0006;
  h.group.position.set(Math.cos(t) * 60, 12 + Math.sin(t * 0.7) * 4, -260 + Math.sin(t) * 30);
  h.group.rotation.y += dt * 0.12;
  h.ring.rotation.z += dt * 0.18;
  h.ring2.rotation.y += dt * 0.22;

  // Progress 0..1 across the level — Hollow shrinks from 1.0 to 0.18.
  const lvDur = (world._level && world._level.duration) || 75;
  const prog = Math.max(0, Math.min(1, (state.levelTime || 0) / lvDur));
  const s = (1 - prog * 0.82) * h.baseScale;
  h.group.scale.setScalar(s);
  // Opacity fades as it shrinks.
  h.core.material.opacity = 0.85 * (1 - prog * 0.5);
  h.halo.material.opacity = 0.35 * (1 - prog * 0.7);
}

// ---------- World aggregate ----------

export function makeWorld(scene) {
  const enemies = makeEnemyPool(scene);
  const playerBullets = makeBulletPool(scene, 0xffd6e9, 0.35, 80);
  const enemyBullets = makeBulletPool(scene, 0xffb6a8, 0.45, 200);
  const pickups = makePickupPool(scene);
  const particles = makeParticleSystem(scene, 600);
  const rings = [];
  const blooms = makeBloomPool(scene, 0xffb4d8, 60);
  const hollow = makeHollowMesh(scene);
  const palette = { primary: 0xffb4d8, accent: 0xfff0fa };
  return {
    scene, enemies, playerBullets, enemyBullets, pickups, particles, rings,
    blooms, hollow, palette, _level: null,
    setPalette(p) {
      this.palette = p;
      for (const k of ['mite']) {
        for (const m of enemies.pools[k]) {
          m.body.material.color.set(p.primary);
          m.body.material.emissive.set(p.primary);
        }
      }
      blooms.tintAll(p.primary);
    },
    setLevel(level) { this._level = level; },
  };
}

export { updateBlooms, updateHollow };

// Per-frame: rebuild visible enemies/bullets/pickups from state.
export function syncWorld(world, state, dt) {
  // Release & rebuild enemies (simple but bounded by pool size).
  world.enemies.releaseAll();
  for (const e of state.enemies) {
    const m = world.enemies.acquire(e.kind);
    m.group.position.set(e.pos.x, e.pos.y, e.pos.z);
    // Face direction of velocity (so wisps look like they slither, etc.)
    const v = e.vel;
    if (v.x * v.x + v.y * v.y + v.z * v.z > 0.01) {
      const yaw = Math.atan2(v.x, -v.z);
      const pitch = Math.atan2(v.y, Math.sqrt(v.x * v.x + v.z * v.z));
      _e.set(pitch, -yaw, 0);
      m.group.quaternion.setFromEuler(_e);
    }
    // Hit flash → boost emissive briefly
    const flash = e.flash || 0;
    if (m.body && m.body.material && m.body.material.emissiveIntensity !== undefined) {
      m.body.material.emissiveIntensity = (e.kind === 'boss' ? 0.55 : 0.5) + flash * 3;
    }
    // Boss spinning plates / phase pulsing
    if (e.kind === 'boss' && m.plates) {
      const t = performance.now() * 0.001;
      const expand = 1 + (e.bossPhase || 0) * 0.25;
      for (let i = 0; i < m.plates.length; i++) {
        const a = (i / m.plates.length) * Math.PI * 2 + t * 0.7;
        m.plates[i].position.set(Math.cos(a) * 7 * expand, Math.sin(a * 1.3 + t) * 2, Math.sin(a) * 7 * expand);
        m.plates[i].rotation.y = a;
      }
      const k = 1 + Math.sin(t * 4) * 0.04;
      m.core.scale.setScalar(k);
    }
  }

  // Bullets — split by owner.
  let pIdx = 0, eIdx = 0;
  for (const b of state.bullets) {
    if (b.owner === 'player') {
      const m = world.playerBullets.acquire(pIdx++);
      m.position.set(b.pos.x, b.pos.y, b.pos.z);
    } else {
      const m = world.enemyBullets.acquire(eIdx++);
      m.position.set(b.pos.x, b.pos.y, b.pos.z);
    }
  }
  world.playerBullets.hideFrom(pIdx);
  world.enemyBullets.hideFrom(eIdx);

  // Pickups
  world.pickups.releaseAll();
  const t = performance.now() * 0.001;
  for (const p of state.pickups) {
    const m = world.pickups.acquire(p.kind);
    m.group.position.set(p.pos.x, p.pos.y + Math.sin(t * 2 + p.pos.x) * 0.4, p.pos.z);
    m.body.rotation.y = t * 1.5;
    m.body.rotation.x = t * 1.1;
    // Fade as life ticks down
    const fade = Math.min(1, p.life / 3);
    m.body.material.opacity = fade;
    m.body.material.transparent = fade < 1;
    m.halo.material.opacity = 0.18 * fade;
  }

  // Update active rings (bloom pulse)
  for (let i = world.rings.length - 1; i >= 0; i--) {
    const r = world.rings[i];
    r.age += dt;
    const u = r.age / r.life;
    if (u >= 1) {
      world.scene.remove(r.mesh);
      r.mesh.geometry.dispose();
      r.mesh.material.dispose();
      world.rings.splice(i, 1);
    } else {
      const s = 1 + u * 22;
      r.mesh.scale.set(s, s, s);
      r.mesh.material.opacity = 0.8 * (1 - u);
    }
  }
}
