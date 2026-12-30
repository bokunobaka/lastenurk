// All sounds are made with Web Audio: the brushes on the paper, the magic, and a little music for every way of living.
import { BEAT } from './life.js';
let ctx = null, out = null, hiss = null;
let muted = false;
try {
  muted = localStorage.getItem('volupliiats.muted') === '1';
} catch {}

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {});
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem('volupliiats.muted', muted ? '1' : '0');
  } catch {}
  if (muted) rubStop(), (music.at = 0);
  return muted;
}
// nothing to hear and nothing to compute while the page is hidden
export function rest(on) {
  if (on) rubStop();
  if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {});
}

function tone(freq, dur, { type = 'sine', vol = 0.12, at = 0, to = null, when = null } = {}) {
  if (muted || !ctx) return;
  const t0 = (when ?? ctx.currentTime) + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
function noise(dur, { vol = 0.1, at = 0, freq = 1200, to = freq, q = 1, when = null } = {}) {
  if (muted || !ctx) return;
  const t0 = (when ?? ctx.currentTime) + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = hiss;
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t0, Math.random() * 0.4);
  s.stop(t0 + dur + 0.02);
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const note = (k, base = 523) => base * 2 ** (PENTA[((k % 10) + 10) % 10] / 12);

// ---------- the brush on the paper: one soft rustle that follows the speed of the hand ----------
let rub = null, lastBit = 0;
const RUB = { marker: [1900, 0.7, 0.05], crayon: [900, 0.6, 0.12], rainbow: [2600, 0.8, 0.025], glitter: [5200, 1.2, 0.03], fur: [700, 0.5, 0.09], feet: [500, 1, 0.01], eraser: [420, 0.8, 0.14] };
export function rubbing(brush, speed, k = 0) {
  if (muted || !ctx) return;
  const [freq, q, vol] = RUB[brush] || RUB.marker, t = ctx.currentTime;
  if (!rub) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss;
    s.loop = true;
    f.type = 'bandpass';
    g.gain.value = 0;
    s.connect(f).connect(g).connect(out);
    s.start();
    rub = { s, f, g };
  }
  const v = Math.min(1, speed / 2.2);
  rub.f.Q.value = q;
  rub.f.frequency.setTargetAtTime(freq * (0.75 + v * 0.6), t, 0.04);
  rub.g.gain.cancelScheduledValues(t);
  rub.g.gain.setTargetAtTime(vol * v, t, 0.03);
  rub.g.gain.setTargetAtTime(0, t + 0.09, 0.05); // the hand rests: quiet
  if (t - lastBit < 0.11) return;
  if (brush === 'rainbow') (lastBit = t), tone(note(Math.floor(k * 10)), 0.28, { type: 'triangle', vol: 0.05 });
  if (brush === 'glitter') (lastBit = t), tone(1800 + Math.random() * 2600, 0.22, { vol: 0.022 });
}
export function rubStop() {
  if (!rub) return;
  const { s, g } = rub;
  rub = null;
  try {
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    s.stop(ctx.currentTime + 0.12);
  } catch {}
}

// ---------- music of the living picture: planned a little ahead, on the same beat the dancers use ----------
const music = { mode: '', step: 0, at: 0 };
const TUNES = {
  dance: { step: BEAT / 2, len: 32, play: (i, w) => {
    const mel = [0, -1, 4, 5, 4, -1, 2, -1, 3, -1, 5, 6, 5, -1, 3, -1, 4, -1, 6, 7, 6, 5, 4, -1, 2, 3, 4, 2, 0, -1, -1, -1][i];
    if (mel >= 0) tone(note(mel), 0.24, { type: 'triangle', vol: 0.075, when: w });
    if (i % 4 === 0) tone([131, 131, 175, 196, 131, 175, 196, 131][i / 4], 0.3, { type: 'triangle', vol: 0.12, when: w });
    noise(0.05, { vol: i % 4 === 2 ? 0.07 : 0.022, freq: i % 4 === 2 ? 2600 : 7000, q: 0.8, when: w });
  } },
  swim: { step: 0.62, len: 16, play: (i, w) => {
    if (i % 2 === 0) tone(note([0, 4, 2, 5, 3, 6, 4, 1][i / 2], 262), 1.3, { vol: 0.05, when: w });
    if (i % 5 === 3) tone(420 + (i % 3) * 120, 0.12, { vol: 0.035, to: 1100, when: w });
  } },
  fly: { step: 0.5, len: 16, play: (i, w) => {
    const m = [2, -1, 4, -1, 7, -1, 5, -1, 4, -1, 5, -1, 8, -1, 7, -1][i];
    if (m >= 0) tone(note(m, 392), 0.7, { vol: 0.04, when: w });
  } },
  hop: { step: 0.36, len: 16, play: (i, w) => {
    const m = [0, 2, -1, 3, -1, 2, -1, -1, 1, 3, -1, 4, -1, 2, -1, -1][i];
    if (m >= 0) tone(note(m, 392), 0.13, { type: 'triangle', vol: 0.035, when: w });
  } },
  roll: { step: 0.3, len: 16, play: (i, w) => {
    const m = [0, 1, 2, 3, 4, 3, 2, 1, 1, 2, 3, 4, 5, 4, 3, 2][i];
    if (i % 2 === 0) tone(note(m, 330), 0.15, { type: 'triangle', vol: 0.032, when: w });
  } },
  sleep: { step: 0.75, len: 16, play: (i, w) => {
    const m = [4, -1, 2, -1, 3, -1, 1, -1, 2, -1, 0, -1, 1, -1, 0, -1][i];
    if (m >= 0) tone(note(m, 330), 1.2, { vol: 0.045, when: w });
  } },
};
// called every frame while the picture lives; gives the beat of the dance (so that feet and music stay together), or null without sound
export function musicBeat(mode) {
  if (!ctx || ctx.state !== 'running') return null;
  const now = ctx.currentTime, tune = TUNES[mode];
  if (music.mode !== mode) Object.assign(music, { mode, step: 0, at: 0, zero: now + 0.12 });
  if (!tune) return null;
  if (!muted) {
    if (!music.at || music.at < now - 0.2) (music.step = Math.ceil((now + 0.05 - music.zero) / tune.step)), (music.at = music.zero + music.step * tune.step);
    while (music.at < now + 0.18) {
      tune.play(((music.step % tune.len) + tune.len) % tune.len, music.at);
      music.step++;
      music.at += tune.step;
    }
  }
  return (now - music.zero) / BEAT;
}
export const musicStop = () => (music.mode = '');

let quiet = 0;
const seldom = (ms) => {
  const t = performance.now();
  if (t < quiet) return false;
  quiet = t + ms;
  return true;
};
export const sfx = {
  tap: () => tone(660, 0.07, { type: 'triangle', vol: 0.09, to: 880 }),
  colour: (i) => tone(note(i, 440), 0.12, { type: 'triangle', vol: 0.09 }),
  tool: () => {
    noise(0.05, { vol: 0.12, freq: 2400 });
    tone(520, 0.08, { type: 'triangle', vol: 0.08, to: 700 });
  },
  dot: () => tone(740, 0.06, { type: 'triangle', vol: 0.05, to: 560 }),
  foot: (side) => tone(side > 0 ? 180 : 150, 0.1, { type: 'triangle', vol: 0.17, to: 90 }),
  fill: () => {
    noise(0.4, { vol: 0.14, freq: 500, to: 1900, q: 1.4 });
    [0, 0.08, 0.17, 0.25].forEach((at, i) => tone(280 + i * 90, 0.12, { vol: 0.09, at, to: 560 + i * 130 }));
  },
  stamp: () => {
    tone(170, 0.12, { type: 'triangle', vol: 0.22, to: 90 });
    tone(760, 0.12, { type: 'triangle', vol: 0.08, at: 0.05, to: 1100 });
  },
  undo: () => tone(700, 0.12, { type: 'triangle', vol: 0.08, to: 420 }),
  redo: () => tone(420, 0.12, { type: 'triangle', vol: 0.08, to: 700 }),
  no: () => tone(300, 0.12, { type: 'triangle', vol: 0.06, to: 250 }),
  page: () => noise(0.25, { vol: 0.13, freq: 1800, to: 4600, q: 0.7 }),
  magic: () => {
    for (let i = 0; i < 14; i++) tone(note(i % 10, i > 9 ? 1046 : 523), 0.5, { vol: 0.055, at: i * 0.055 });
    noise(1.1, { vol: 0.05, freq: 3000, to: 9000, q: 1.4 });
  },
  pop: (i = 0) => tone(420 + (i % 6) * 60, 0.1, { vol: 0.12, to: 900 + (i % 6) * 80 }),
  back: () => [6, 4, 2, 0].forEach((k, i) => tone(note(k), 0.18, { type: 'triangle', vol: 0.06, at: i * 0.06 })),
  // big creatures sound low, small ones high
  jump: (big) => seldom(90) && tone(300 / big, 0.2, { vol: 0.055, to: 620 / big }),
  land: (big) => seldom(70) && tone(170 / big, 0.1, { type: 'triangle', vol: 0.08, to: 80 }),
  bump: (big) => seldom(90) && tone(240 / big, 0.14, { type: 'triangle', vol: 0.09, to: 120 }),
  giggle: (big) => [0, 0.09, 0.18, 0.29].forEach((at, i) => tone([700, 800, 720, 900][i] / big, 0.08, { type: 'triangle', vol: 0.1, at, to: [880, 960, 860, 1150][i] / big })),
  spin: (big) => tone(380 / big, 0.6, { vol: 0.09, to: 1300 / big }),
  puff: (big) => {
    tone(220 / big, 0.4, { type: 'triangle', vol: 0.11, to: 500 / big });
    tone(900 / big, 0.3, { vol: 0.07, at: 0.45, to: 260 / big });
  },
  whee: (big) => tone(500 / big, 0.45, { vol: 0.1, to: 1250 / big }),
  splash: () => noise(0.3, { vol: 0.12, freq: 900, to: 2600, q: 0.7 }),
  tear: () => {
    noise(0.5, { vol: 0.2, freq: 1400, to: 3800, q: 0.6 });
  },
};
