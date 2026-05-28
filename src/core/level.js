// Sector definitions. Pure data + a small helper.

export const LEVELS = [
  {
    name: 'Petal Drift',
    palette: { primary: 0xffb4d8, accent: 0xfff0fa, fog: 0x3a1a2e },
    duration: 75,
    enemyMix: { mite: 1 },
    spawnRate: { start: 0.35, end: 0.95 },
    peaceTime: 6.0,
    bossHp: 70,
    landmark: 'cherryTree',
  },
  {
    name: 'Velvet Nebula',
    palette: { primary: 0x80e8ff, accent: 0xc4f4ff, fog: 0x0e2a3a },
    duration: 90,
    enemyMix: { mite: 0.7, drone: 0.3 },
    spawnRate: { start: 0.7, end: 1.6 },
    peaceTime: 3.0,
    bossHp: 110,
    landmark: 'whaleSilhouette',
  },
  {
    name: 'Lavender Vault',
    palette: { primary: 0xb89bff, accent: 0xf0e6ff, fog: 0x1c1238 },
    duration: 100,
    enemyMix: { drone: 0.7, hulk: 0.3 },
    spawnRate: { start: 0.9, end: 1.9 },
    peaceTime: 2.5,
    bossHp: 150,
    landmark: 'witheredTree',
  },
  {
    name: 'Mint Hollow',
    palette: { primary: 0x9fffd0, accent: 0xe8fff0, fog: 0x0d2a22 },
    duration: 110,
    enemyMix: { wisp: 0.45, drone: 0.35, hulk: 0.2 },
    spawnRate: { start: 1.0, end: 2.1 },
    peaceTime: 2.0,
    bossHp: 210,
    landmark: 'wreckedFleet',
  },
  {
    name: 'Gold Cathedral',
    palette: { primary: 0xffd07a, accent: 0xfff0c8, fog: 0x2b1a0a },
    duration: 130,
    enemyMix: { mite: 0.2, drone: 0.3, hulk: 0.2, wisp: 0.3 },
    spawnRate: { start: 1.2, end: 2.4 },
    peaceTime: 1.5,
    bossHp: 300,
    landmark: 'cathedralArch',
  },
];

export const LEVEL_COUNT = LEVELS.length;
export const getLevel = (i) => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))];

export function pickWeighted(mix, prng) {
  const keys = Object.keys(mix);
  let total = 0;
  for (const k of keys) total += mix[k];
  let r = prng.next() * total;
  for (const k of keys) {
    r -= mix[k];
    if (r <= 0) return k;
  }
  return keys[keys.length - 1];
}
