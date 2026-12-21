// Little synth beeps (Web Audio), so the game needs no sound files.
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('leia-paar.muted') === '1';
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
    localStorage.setItem('leia-paar.muted', muted ? '1' : '0');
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

// each pair found climbs a pentatonic scale, so the level sounds like a little tune
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];

export const sfx = {
  // a card turning over: a soft click and a little rise
  flip: () => {
    tone(420, 0.06, { type: 'triangle', vol: 0.08, to: 640 });
    tone(900, 0.03, { type: 'sine', vol: 0.03, at: 0.03 });
  },
  match: (k = 0) => {
    const f = SCALE[k % SCALE.length];
    tone(f, 0.16, { type: 'triangle', vol: 0.13 });
    tone(f * 1.5, 0.28, { type: 'triangle', vol: 0.11, at: 0.11 });
    tone(f * 2, 0.32, { type: 'sine', vol: 0.05, at: 0.2 });
  },
  // not a pair: two gentle low notes, nothing harsh
  miss: () => {
    tone(392, 0.14, { type: 'sine', vol: 0.07 });
    tone(330, 0.2, { type: 'sine', vol: 0.07, at: 0.15 });
  },
  close: () => tone(520, 0.05, { type: 'triangle', vol: 0.04, to: 380 }),
  peek: () => tone(300, 0.3, { type: 'sine', vol: 0.06, to: 900 }),
  boing: () => tone(500, 0.18, { type: 'sine', vol: 0.08, to: 900 }),
  star: () => tone(1319, 0.18, { type: 'triangle', vol: 0.1, to: 1760 }),
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.1 + i * 0.09 })),
};
