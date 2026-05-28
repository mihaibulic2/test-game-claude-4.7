// Procedural WebAudio SFX + ambient pad. Initialized only after user input.

let ctx = null;
let master = null;
let ambientOn = false;

export function ensureAudio() {
  if (ctx) return ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch (e) {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, attack = 0.005, release = 0.08) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + dur);
  g.gain.value = 0;
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur + release);
  o.connect(g).connect(master);
  o.start();
  o.stop(ctx.currentTime + dur + release + 0.02);
}

function noiseBuffer(dur) {
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  return buf;
}

function noise(dur, freq = 800, vol = 0.18) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(bp).connect(g).connect(master);
  src.start();
  src.stop(ctx.currentTime + dur + 0.02);
}

export const sfx = {
  shoot() { if (!ctx) return; tone(880, 0.06, 'triangle', 0.06, -500); },
  hit() { if (!ctx) return; noise(0.18, 380, 0.18); tone(180, 0.18, 'square', 0.1, -100); },
  explode() { if (!ctx) return; noise(0.45, 320, 0.22); tone(120, 0.4, 'sawtooth', 0.08, -80); },
  pickup() {
    if (!ctx) return;
    tone(720, 0.07, 'sine', 0.12, 200);
    setTimeout(() => tone(1080, 0.10, 'sine', 0.12, 250), 60);
  },
  shield() { if (!ctx) return; tone(540, 0.25, 'sine', 0.12, 400); },
  pulse() {
    if (!ctx) return;
    tone(220, 0.4, 'sine', 0.16, 600);
    noise(0.35, 1200, 0.12);
  },
  bossHit() { if (!ctx) return; tone(140, 0.18, 'square', 0.1, -40); },
  levelClear() {
    if (!ctx) return;
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.12), i * 110));
  },
  gameOver() {
    if (!ctx) return;
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.12), i * 220));
  },
  victory() {
    if (!ctx) return;
    [523, 659, 784, 880, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.16), i * 180));
  },
};

export function startAmbient() {
  if (!ctx || ambientOn) return;
  ambientOn = true;
  // Two slowly detuned sine pads.
  const make = (freq, detune) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 4);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(g.gain);
    o.connect(g).connect(master);
    o.start(); lfo.start();
  };
  make(110, 0);
  make(165, 8);
  make(220, -6);
}
