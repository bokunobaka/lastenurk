// Little synth beeps (Web Audio), so the game needs no sound files.
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('kobras-klots.muted') === '1';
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
    localStorage.setItem('kobras-klots.muted', muted ? '1' : '0');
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

// a pentatonic scale: the letters of a word climb it as they appear
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];

export const sfx = {
  tap: () => tone(660, 0.07, { type: 'triangle', vol: 0.1, to: 880 }),
  yes: () => {
    tone(784, 0.12, { type: 'triangle', vol: 0.13 });
    tone(1175, 0.2, { type: 'triangle', vol: 0.13, at: 0.1 });
  },
  spell: (i) => tone(SCALE[Math.min(i, SCALE.length - 1)], 0.14, { type: 'sine', vol: 0.1 }),
  no: () => {
    tone(300, 0.16, { type: 'sawtooth', vol: 0.05, to: 200 });
    tone(250, 0.18, { type: 'triangle', vol: 0.08, at: 0.18, to: 180 });
  },
  pop: () => tone(700, 0.12, { type: 'sine', vol: 0.12, to: 1400 }),
  boing: () => tone(300, 0.28, { type: 'sine', vol: 0.13, to: 720 }),
  // a wooden block clicks into its place, higher along the word
  knock: (i) => {
    tone(SCALE[Math.min(i, SCALE.length - 1)] / 2, 0.07, { type: 'triangle', vol: 0.2 });
    tone(170, 0.06, { type: 'square', vol: 0.05 });
  },
  // a log lands on the house
  wood: () => {
    tone(190, 0.12, { type: 'triangle', vol: 0.24, to: 120 });
    tone(330, 0.07, { type: 'square', vol: 0.05 });
  },
  // what the picture sounds like when it comes alive (one per move in main.js)
  drive: () => {
    tone(392, 0.14, { type: 'square', vol: 0.05 });
    tone(392, 0.22, { type: 'square', vol: 0.05, at: 0.2 });
    tone(90, 0.7, { type: 'sawtooth', vol: 0.04, at: 0.45, to: 190 });
  },
  hop: () => [0, 0.5, 1].forEach((at) => tone(330, 0.24, { type: 'sine', vol: 0.12, at, to: 700 })),
  fly: () => {
    tone(400, 0.7, { type: 'sine', vol: 0.09, to: 1500 });
    tone(1500, 0.7, { type: 'sine', vol: 0.09, at: 0.75, to: 500 });
  },
  swim: () => [0, 0.22, 0.4, 0.75, 0.95].forEach((at, i) => tone(420 + i * 90, 0.12, { type: 'sine', vol: 0.11, at, to: 900 + i * 60 })),
  spin: () => tone(500, 1.1, { type: 'triangle', vol: 0.08, to: 1500 }),
  shake: () => [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((at, i) => tone(i % 2 ? 1568 : 1319, 0.14, { type: 'triangle', vol: 0.08, at })),
  grow: () => [0, 0.12, 0.24, 0.36].forEach((at, i) => tone([523, 659, 784, 1047][i], 0.3, { type: 'sine', vol: 0.09, at })),
  nod: () => [0, 0.4].forEach((at) => {
    tone(440, 0.16, { type: 'triangle', vol: 0.1, at, to: 560 });
    tone(560, 0.16, { type: 'triangle', vol: 0.1, at: at + 0.17, to: 440 });
  }),
  roll: () => [0, 0.16, 0.32, 0.48, 0.64, 0.8].forEach((at, i) => tone(220 + (i % 3) * 50, 0.1, { type: 'triangle', vol: 0.13, at })),
  star: () => tone(1319, 0.18, { type: 'triangle', vol: 0.1, to: 1760 }),
  whoosh: () => tone(300, 0.25, { type: 'sine', vol: 0.05, to: 900 }),
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.1 + i * 0.09 })),
};
