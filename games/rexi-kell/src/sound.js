// Little synth beeps (Web Audio), so the game needs no sound files.
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('rexi-kell.muted') === '1';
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
    localStorage.setItem('rexi-kell.muted', muted ? '1' : '0');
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

// a filtered puff of noise: brushing, splashing, snoring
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
  // the hands: a soft tick on the way, a deeper tock at every hour, a click when a hand settles
  tick: () => tone(2100, 0.025, { type: 'triangle', vol: 0.045, to: 1500 }),
  tock: () => tone(880, 0.05, { type: 'triangle', vol: 0.12, to: 520 }),
  settle: () => tone(420, 0.07, { type: 'triangle', vol: 0.14, to: 300 }),
  // the clock calls: a bell for every hour, a small one for halves and quarters, and Pteri the cuckoo
  bell: (at = 0, small = false) => {
    const f = small ? 988 : 659;
    tone(f, small ? 0.7 : 0.95, { vol: 0.12, at });
    tone(f * 2.4, 0.45, { vol: 0.045, at });
    tone(f * 4.1, 0.2, { vol: 0.02, at });
  },
  cuckoo: () => {
    tone(784, 0.2, { vol: 0.12 });
    tone(622, 0.32, { vol: 0.12, at: 0.26 });
  },
  no: () => {
    tone(330, 0.14, { type: 'triangle', vol: 0.09, to: 260 });
    tone(262, 0.2, { type: 'triangle', vol: 0.09, at: 0.17, to: 200 });
  },
  knock: () => {
    tone(300, 0.07, { type: 'triangle', vol: 0.18 });
    tone(170, 0.06, { type: 'square', vol: 0.04 });
  },
  whoosh: () => tone(300, 0.25, { type: 'sine', vol: 0.05, to: 900 }),
  boing: () => tone(300, 0.28, { type: 'sine', vol: 0.12, to: 720 }),
  // what Rex does (named in scenes.js)
  yawn: () => {
    tone(240, 0.45, { type: 'triangle', vol: 0.1, to: 420 });
    tone(420, 0.6, { type: 'triangle', vol: 0.1, at: 0.43, to: 170 });
  },
  munch: () => each([0, 0.15, 0.3], (at) => noise(0.09, { vol: 0.28, at, freq: 1700, to: 800, q: 1.5 })),
  brush: () => each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], (_, i) => noise(0.16, { vol: 0.09, at: i * 0.21, freq: i % 2 ? 3200 : 4400, q: 2 })),
  shine: () => each([0, 0.09, 0.18], (at, i) => tone([1319, 1568, 2093][i], 0.25, { type: 'sine', vol: 0.07, at })),
  steps: () => each([0, 1, 2, 3, 4, 5, 6, 7], (_, i) => tone(i % 2 ? 210 : 180, 0.07, { type: 'triangle', vol: 0.15, at: i * 0.29, to: 120 })),
  bump: () => tone(240, 0.16, { type: 'sine', vol: 0.2, to: 110 }),
  splash: () => {
    noise(0.5, { vol: 0.28, freq: 900, to: 3000, q: 0.7 });
    each([0.18, 0.28, 0.4], (at, i) => tone(500 + i * 170, 0.09, { vol: 0.07, at, to: 1000 + i * 200 }));
  },
  bubbles: () => each([0, 0.16, 0.28, 0.47, 0.6], (at, i) => tone(420 + i * 90, 0.1, { vol: 0.08, at, to: 900 + i * 60 })),
  page: () => noise(0.3, { vol: 0.12, freq: 2200, to: 5200, q: 0.8 }),
  snore: () => {
    noise(0.55, { vol: 0.13, freq: 170, to: 330, q: 3 });
    tone(620, 0.5, { vol: 0.035, at: 0.62, to: 380 });
  },
  win: () => each([523, 659, 784, 1047, 1319, 1568], (f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.1 + i * 0.09 })),
};
