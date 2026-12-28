// Every sound of the band, made with Web Audio. No page needed: tools/check-sound.mjs plays the same code through
// an OfflineAudioContext and measures pitch, loudness, clipping and clicks.
//   const out = makeOut(ctx)            the shared end of the chain: a little room, a limiter, the master volume
//   play(ctx, out.input, 'tuba', { midi, at, vol })
// Rules: every envelope starts and ends at exactly 0 (no clicks); overtones fall off softly (nothing harsh); the low
// notes carry their pitch in overtones 2-5, because a tablet's small speaker hardly plays anything under 200 Hz.

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const memo = new WeakMap(); // per context: ready-made waves and noise
const store = (ctx) => memo.get(ctx) || (memo.set(ctx, {}), memo.get(ctx));

function wave(ctx, name, partials) {
  const s = store(ctx);
  if (!s[name]) {
    const sum = partials.reduce((a, b) => a + b, 0);
    s[name] = ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials.map((p) => p / sum)]), { disableNormalization: true });
  }
  return s[name];
}
// the same "random" noise every time, so the check measures what the child hears
function noise(ctx) {
  const s = store(ctx);
  if (!s.noise) {
    s.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = s.noise.getChannelData(0);
    let x = 12345;
    for (let i = 0; i < d.length; i++) d[i] = ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  }
  return s.noise;
}

// ---------- the end of the chain ----------
export function makeOut(ctx) {
  const input = ctx.createGain();
  // a small warm room
  const room = ctx.createConvolver(), wet = ctx.createGain();
  const n = Math.floor(ctx.sampleRate * 0.7), ir = ctx.createBuffer(1, n, ctx.sampleRate), d = ir.getChannelData(0);
  let x = 777, low = 0;
  for (let i = 0; i < n; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    low += 0.25 * (x / 0x3fffffff - 1 - low);
    d[i] = low * (1 - i / n) ** 3 * Math.min(1, i / 300);
  }
  room.buffer = ir;
  wet.gain.value = 0.16;
  // the limiter: leaves one or two notes alone, holds back a whole hand
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -12;
  lim.knee.value = 10;
  lim.ratio.value = 12;
  lim.attack.value = 0.004;
  lim.release.value = 0.18;
  const trim = ctx.createGain();
  trim.gain.value = 0.62;
  // and whatever still gets through is rounded off, never cut
  const soft = ctx.createWaveShaper(), curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const v = (i / 1024 - 1), a = Math.abs(v);
    curve[i] = a < 0.7 ? v : Math.sign(v) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
  }
  soft.curve = curve;
  const master = ctx.createGain();
  input.connect(lim);
  input.connect(room).connect(wet).connect(lim);
  lim.connect(trim).connect(soft).connect(master).connect(ctx.destination);
  return { input, master };
}

// ---------- building blocks ----------
// a gain that rises to `peak` in `a` seconds, sinks towards `sus` * peak with time constant `d`, and is back at 0 at `len`
function env(ctx, t, { peak = 1, a = 0.01, d = 0.2, sus = 0, len = 0.6, r = 0.08 }) {
  const g = ctx.createGain(), p = g.gain;
  const at = (s) => (s < a ? (peak * s) / a : peak * (sus + (1 - sus) * Math.exp(-(s - a) / d)));
  p.setValueAtTime(0, t);
  // drawn as a curve: Safari and Chrome then agree on every point of it
  const N = 64, rise = Math.min(a, len - r), body = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const s = rise + ((len - rise) * i) / (N - 1);
    body[i] = at(s) * (s > len - r ? 0.5 + 0.5 * Math.cos((Math.PI * (s - (len - r))) / r) : 1);
  }
  body[N - 1] = 0;
  p.linearRampToValueAtTime(body[0], t + rise);
  p.setValueCurveAtTime(body, t + rise + 0.0005, len - rise);
  return g;
}
function osc(ctx, t, len, f, to, { type = 'sine', w, glide, detune = 0, vib = 0 } = {}) {
  const o = ctx.createOscillator();
  if (w) o.setPeriodicWave(w);
  else o.type = type;
  if (glide) {
    o.frequency.setValueAtTime(glide[0] * f, t);
    o.frequency.exponentialRampToValueAtTime(f, t + glide[1]);
  } else o.frequency.setValueAtTime(f, t);
  o.detune.value = detune;
  if (vib) {
    // the wobble of a singer comes in only after a moment
    const v = ctx.createOscillator(), depth = ctx.createGain();
    v.frequency.value = 5.2;
    depth.gain.setValueAtTime(0, t);
    depth.gain.setValueAtTime(0, t + 0.16);
    depth.gain.linearRampToValueAtTime(vib, t + 0.36);
    v.connect(depth).connect(o.detune);
    v.start(t);
    v.stop(t + len + 0.02);
  }
  o.connect(to);
  o.start(t);
  o.stop(t + len + 0.02);
  return o;
}
function hiss(ctx, t, len, to, type, f, q = 1) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter();
  s.buffer = noise(ctx);
  s.loop = true;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q;
  s.connect(fl).connect(to);
  s.start(t);
  s.stop(t + len + 0.02);
}
function lowpass(ctx, to, from, t, f1, sec, q = 0.5) {
  const fl = ctx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.Q.value = q;
  fl.frequency.setValueAtTime(from, t);
  fl.frequency.linearRampToValueAtTime(f1, t + sec);
  fl.connect(to);
  return fl;
}
// overtones of a singing voice: louder near the vowel's formants
function vowel(f, formants) {
  const out = [];
  for (let k = 1; k * f < 4200 && k <= 24; k++) {
    let a = k === 1 ? 0.35 : 0.02;
    for (const [c, w, g] of formants) a += g / (1 + ((k * f - c) / w) ** 2);
    out.push(a / k ** 0.35);
  }
  return out;
}
const AA = [[760, 130, 1], [1180, 150, 0.5], [2700, 260, 0.1]];
const OO = [[380, 110, 1], [800, 130, 0.35], [2400, 260, 0.03]];

function sing(ctx, to, t, f, name, formants, vol, len = 0.62) {
  const w = wave(ctx, `${name}${Math.round(f)}`, vowel(f, formants));
  const e = env(ctx, t, { peak: vol, a: 0.04, d: 0.3, sus: 0.7, len, r: 0.16 });
  e.connect(to);
  osc(ctx, t, len, f, e, { w, vib: 16, detune: -4, glide: [0.97, 0.06] });
  osc(ctx, t, len, f, e, { w, vib: 13, detune: 5, glide: [0.97, 0.06] });
}
function blow(ctx, to, t, f, name, partials, vol, { a, bright, len }) {
  const e = env(ctx, t, { peak: vol, a, d: 0.22, sus: 0.72, len, r: 0.14 });
  e.connect(to);
  // brass opens up as the breath comes
  const fl = lowpass(ctx, e, bright * 0.35, t, bright, a * 2.2);
  const w = wave(ctx, name, partials);
  osc(ctx, t, len, f, fl, { w, detune: -3, vib: 7 });
  osc(ctx, t, len, f, fl, { w, detune: 3 });
}
function bar(ctx, to, t, f, vol, parts) {
  // a struck bar: a few pure tones, the higher the shorter
  for (const [ratio, g, d, len] of parts) {
    const e = env(ctx, t, { peak: vol * g, a: 0.003, d, len, r: Math.min(0.12, len * 0.4) });
    e.connect(to);
    osc(ctx, t, len, f * ratio, e);
  }
}
function skin(ctx, to, t, f, vol, { from = 1.8, d = 0.13, len = 0.45, over = 0.5, slap = 0.3, slapHz = 900 } = {}) {
  // a drum skin: the pitch falls at once, a soft thud of noise on top
  const e = env(ctx, t, { peak: vol, a: 0.004, d, len, r: 0.12 });
  e.connect(to);
  osc(ctx, t, len, f, e, { glide: [from, 0.07] });
  const e2 = env(ctx, t, { peak: vol * over, a: 0.004, d: d * 0.6, len: len * 0.7, r: 0.1 });
  e2.connect(to);
  osc(ctx, t, len * 0.7, f * 2.3, e2, { type: 'triangle', glide: [from * 0.8, 0.05] });
  const e3 = env(ctx, t, { peak: vol * slap, a: 0.002, d: 0.02, len: 0.09, r: 0.04 });
  e3.connect(to);
  hiss(ctx, t, 0.09, e3, 'lowpass', slapHz);
}

// ---------- the instruments: (ctx, to, start, frequency, volume); the numbers in LEVEL make them equally loud ----------
export const INSTRUMENTS = {
  tuba: (c, o, t, f, v) => blow(c, o, t, f, 'tuba', [0.55, 1, 0.85, 0.6, 0.4, 0.22, 0.12, 0.06], v, { a: 0.03, bright: 1500, len: 0.72 }),
  horn: (c, o, t, f, v) => blow(c, o, t, f, 'horn', [0.9, 1, 0.7, 0.42, 0.28, 0.14, 0.08, 0.04], v, { a: 0.026, bright: 2300, len: 0.62 }),
  voice: (c, o, t, f, v) => sing(c, o, t, f, 'aa', AA, v),
  aah: (c, o, t, f, v) => sing(c, o, t, f, 'ah', [[f, 60, 1], [f * 2, 60, 0.28], [f * 3, 60, 0.08]], v),
  hum: (c, o, t, f, v) => sing(c, o, t, f, 'oo', OO, v, 0.7),
  marimba: (c, o, t, f, v) => bar(c, o, t, f, v, [[1, 1, 0.24, 0.9], [4, 0.22, 0.06, 0.3], [10, 0.05, 0.018, 0.09]]),
  bell: (c, o, t, f, v) => {
    // the lower the bell, the more of it is in its overtones
    const w = Math.max(0, Math.min(1, (420 - f) / 280));
    bar(c, o, t, f, v, [[1, 1 - 0.55 * w, 0.42, 1.3], [2, 0.12 + 0.6 * w, 0.36, 1.1], [3, 0.16, 0.14, 0.5], [4, 0.02 + 0.62 * w, 0.18, 0.6], [6, 0.05 + 0.08 * w, 0.05, 0.25]]);
  },
  flute: (c, o, t, f, v) => {
    const len = 0.6, e = env(c, t, { peak: v, a: 0.035, d: 0.25, sus: 0.78, len, r: 0.15 });
    e.connect(o);
    osc(c, t, len, f, e, { w: wave(c, 'flute', [1, 0.2, 0.07, 0.02]), vib: 14, glide: [0.985, 0.05] });
    const b = env(c, t, { peak: v * 0.1, a: 0.02, d: 0.06, sus: 0.3, len: 0.5, r: 0.15 });
    b.connect(o);
    hiss(c, t, 0.5, b, 'bandpass', f * 2, 1.2);
  },
  bubble: (c, o, t, f, v) => {
    const len = 0.5, e = env(c, t, { peak: v, a: 0.012, d: 0.16, len, r: 0.12 });
    e.connect(o);
    osc(c, t, len, f, e, { w: wave(c, f < 300 ? 'bubbleLow' : 'bubble', f < 300 ? [0.4, 1, 0.85, 0.48, 0.18] : [1, 0.12, 0.03]), glide: [0.6, 0.07] });
  },
  boom: (c, o, t, f, v) => skin(c, o, t, 112, v, { over: 1, slap: 0.7, slapHz: 1500 }),
  softboom: (c, o, t, f, v) => skin(c, o, t, 125, v, { over: 1, slap: 0.25, slapHz: 900, d: 0.16 }),
  dum: (c, o, t, f, v) => {
    const e = env(c, t, { peak: v, a: 0.006, d: 0.1, len: 0.38, r: 0.12 });
    e.connect(o);
    osc(c, t, 0.38, 131, e, { w: wave(c, 'dum', vowel(131, OO)), glide: [1.5, 0.06] });
  },
  bongo: (c, o, t, f, v) => skin(c, o, t, 270, v, { from: 1.35, d: 0.075, len: 0.28, over: 0.25, slap: 0.35, slapHz: 2200 }),
  shaker: (c, o, t, f, v) => {
    for (const [at, g] of [[0, 0.45], [0.055, 1]]) {
      const e = env(c, t + at, { peak: v * g, a: 0.012, d: 0.032, len: 0.13, r: 0.05 });
      e.connect(o);
      hiss(c, t + at, 0.13, e, 'bandpass', 5200, 0.9);
    }
  },
  clap: (c, o, t, f, v) => {
    for (const [at, g] of [[0, 0.6], [0.014, 0.7], [0.03, 1]]) {
      const e = env(c, t + at, { peak: v * g, a: 0.002, d: at > 0.02 ? 0.05 : 0.008, len: at > 0.02 ? 0.2 : 0.03, r: 0.02 });
      e.connect(o);
      hiss(c, t + at, 0.2, e, 'bandpass', 1500, 1.1);
    }
  },
  woodblock: (c, o, t, f, v) => bar(c, o, t, 820, v, [[1, 1, 0.045, 0.2], [1.52, 0.4, 0.025, 0.12]]),
  ting: (c, o, t, f, v) => bar(c, o, t, 2093, v, [[1, 1, 0.3, 1], [2.76, 0.3, 0.15, 0.5]]),
  bloop1: (c, o, t, f, v) => bloop(c, o, t, 220, v),
  bloop2: (c, o, t, f, v) => bloop(c, o, t, 392, v),
  bloop3: (c, o, t, f, v) => bloop(c, o, t, 880, v),
  // the backing beat's quiet bass
  bass: (c, o, t, f, v) => {
    const e = env(c, t, { peak: v, a: 0.012, d: 0.18, len: 0.5, r: 0.14 });
    e.connect(o);
    osc(c, t, 0.5, f, e, { w: wave(c, 'bass', [0.8, 1, 0.45, 0.2, 0.06]) });
  },
};
function bloop(c, o, t, f, v) {
  const e = env(c, t, { peak: v, a: 0.01, d: 0.07, len: 0.26, r: 0.1 });
  e.connect(o);
  osc(c, t, 0.26, f * 2, e, { glide: [0.5, 0.13], w: wave(c, 'bloop', [1, 0.25, 0.05]) });
}

// [volume at middle C, dB per semitone]: the ear hears high notes louder. Printed by `npm run check:sound -- --gains`
export const LEVEL = {
  marimba: [0.293, -0.25],
  tuba: [0.183, -0.42],
  horn: [0.233, -0.32],
  voice: [0.265, -0.56],
  flute: [0.207, -0.14],
  boom: [0.688, 0.00],
  bongo: [0.401, 0.00],
  shaker: [0.481, 0.00],
  bell: [0.305, -0.36],
  softboom: [0.492, 0.00],
  woodblock: [0.239, 0.00],
  ting: [0.122, 0.00],
  hum: [0.265, -0.26],
  aah: [0.150, -0.20],
  dum: [0.695, 0.00],
  clap: [0.764, 0.00],
  bubble: [0.535, -0.40],
  bloop1: [0.549, 0.00],
  bloop2: [0.306, 0.00],
  bloop3: [0.208, 0.00],
  bass: [0.165, -0.68],
};
export const PITCHED = ['tuba', 'horn', 'voice', 'aah', 'hum', 'marimba', 'bell', 'flute', 'bubble', 'bass'];
export function play(ctx, to, inst, { midi = 60, at = ctx.currentTime, vol = 1 } = {}) {
  INSTRUMENTS[inst](ctx, to, at, hz(midi), LEVEL[inst][0] * 10 ** ((LEVEL[inst][1] * (midi - 60)) / 20) * vol);
}
