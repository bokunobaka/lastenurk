// Little synth beeps (Web Audio), so the game needs no sound files.
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('numbrirada.muted') === '1';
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
    localStorage.setItem('numbrirada.muted', muted ? '1' : '0');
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
  // Krooks croaks: krooks-krooks
  croak: () => {
    tone(180, 0.16, { type: 'square', vol: 0.05, to: 120 });
    tone(200, 0.2, { type: 'square', vol: 0.05, at: 0.22, to: 130 });
  },
  pop: () => {
    tone(900, 0.08, { type: 'sine', vol: 0.12, to: 1500 });
    tone(1800, 0.06, { type: 'triangle', vol: 0.05, at: 0.05 });
  },
  // the pen is taken hold of; a soft blip that climbs as the ink grows (k = 0 … 1 along the stroke)
  grab: () => tone(620, 0.08, { type: 'sine', vol: 0.1, to: 820 }),
  ink: (k) => tone(392 * 2 ** (k * 1.5), 0.06, { type: 'sine', vol: 0.045 }),
  stroke: () => {
    tone(880, 0.1, { type: 'triangle', vol: 0.12 });
    tone(1319, 0.16, { type: 'triangle', vol: 0.11, at: 0.08 });
  },
  // the finger went far off: a gentle little drop, not a "wrong" sound
  lost: () => tone(520, 0.14, { type: 'sine', vol: 0.06, to: 390 }),
  star: () => tone(1319, 0.18, { type: 'triangle', vol: 0.1, to: 1760 }),
  whoosh: () => tone(300, 0.25, { type: 'sine', vol: 0.05, to: 900 }),
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.1 + i * 0.09 })),
};
