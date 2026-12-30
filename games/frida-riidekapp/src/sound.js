// Little synth beeps (Web Audio), so the game needs no sound files.
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('frida-riidekapp.muted') === '1';
} catch {}

// browsers only allow sound after the first tap
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem('frida-riidekapp.muted', muted ? '1' : '0');
  } catch {}
  return muted;
}

function tone(freq, dur, { type = 'sine', vol = 0.14, at = 0, to = null } = {}) {
  if (muted || !ctx) return;
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

// a filtered puff of noise: cloth, splashing, the camera
function noise(dur, { vol = 0.1, at = 0, freq = 1200, to = freq, q = 1 } = {}) {
  if (muted || !ctx) return;
  const t0 = ctx.currentTime + at, len = Math.ceil(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf;
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(t0);
}
const each = (list, f) => list.forEach((at, i) => f(at, i));

export const sfx = {
  tap: () => tone(660, 0.07, { type: 'triangle', vol: 0.1, to: 880 }),
  pick: () => tone(520, 0.06, { type: 'triangle', vol: 0.09, to: 640 }),
  // cloth being pulled on, then a little "there!"
  wear: (i = 0) => {
    noise(0.16, { vol: 0.12, freq: 1500, to: 3600, q: 0.8 });
    tone(523 * 2 ** ([0, 2, 4, 7, 9, 12, 14][i % 7] / 12), 0.2, { type: 'triangle', vol: 0.13, at: 0.1 });
  },
  off: () => {
    noise(0.14, { vol: 0.1, freq: 3000, to: 1300, q: 0.8 });
    tone(520, 0.1, { type: 'triangle', vol: 0.08, at: 0.06, to: 390 });
  },
  no: () => {
    tone(330, 0.14, { type: 'triangle', vol: 0.09, to: 260 });
    tone(262, 0.2, { type: 'triangle', vol: 0.09, at: 0.17, to: 200 });
  },
  // tried on and wrong: teeth chatter, phew, tee-hee
  cold: () => each([0, 1, 2, 3, 4, 5, 6, 7], (_, i) => tone(i % 2 ? 1500 : 1250, 0.035, { type: 'triangle', vol: 0.09, at: i * 0.075 })),
  hot: () => {
    noise(0.5, { vol: 0.13, freq: 1100, to: 420, q: 0.8 });
    tone(420, 0.45, { vol: 0.06, to: 210 });
  },
  giggle: () => each([0, 0.12, 0.24, 0.38], (at, i) => tone([700, 780, 700, 860][i], 0.09, { type: 'triangle', vol: 0.11, at, to: [860, 940, 820, 1040][i] })),
  wet: () => {
    noise(0.35, { vol: 0.2, freq: 900, to: 2800, q: 0.7 });
    each([0.15, 0.26], (at, i) => tone(520 + i * 160, 0.08, { vol: 0.07, at, to: 1000 + i * 200 }));
  },
  whoosh: () => tone(300, 0.25, { vol: 0.05, to: 900 }),
  boing: () => tone(300, 0.28, { vol: 0.12, to: 720 }),
  roar: () => {
    tone(170, 0.5, { type: 'sawtooth', vol: 0.05, to: 95 });
    noise(0.5, { vol: 0.16, freq: 380, to: 210, q: 1.5 });
  },
  yay: () => each([659, 784, 1047, 1319], (f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.11, at: i * 0.08 })),
  flip: () => noise(0.18, { vol: 0.12, freq: 2200, to: 5200, q: 0.8 }),
  camera: () => {
    noise(0.05, { vol: 0.3, freq: 3800, q: 1 });
    noise(0.07, { vol: 0.25, at: 0.11, freq: 2400, q: 1 });
    tone(1568, 0.3, { vol: 0.06, at: 0.24 });
  },
  dice: () => each([0, 0.08, 0.15, 0.24], (at, i) => tone(300 + i * 60, 0.05, { type: 'triangle', vol: 0.13, at, to: 220 })),
  // a dance of our own, 16 beats of 0.3 s with a soft bass
  dance: () => {
    [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 0].forEach((s, i) => tone(523 * 2 ** (s / 12), 0.26, { type: 'triangle', vol: 0.12, at: i * 0.3 }));
    [0, 0, 5, 5, 0, 0, 7, 0].forEach((s, i) => tone(196 * 2 ** (s / 12), 0.4, { type: 'triangle', vol: 0.12, at: i * 0.6 }));
    for (let i = 0; i < 16; i++) noise(0.05, { vol: i % 2 ? 0.09 : 0.03, at: i * 0.3, freq: 6000, q: 0.8 });
  },
  win: () => each([523, 659, 784, 1047, 1319, 1568], (f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.1 + i * 0.09 })),
};
