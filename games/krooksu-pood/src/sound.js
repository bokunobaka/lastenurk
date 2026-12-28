// Little synth beeps (Web Audio), so the game needs no sound files.
let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('krooksu-pood.muted') === '1';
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
    localStorage.setItem('krooksu-pood.muted', muted ? '1' : '0');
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

// a pentatonic scale: counting coins climbs it
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];
const each = (times, f) => times.forEach((at, i) => f(at, i));

export const sfx = {
  tap: () => tone(660, 0.07, { type: 'triangle', vol: 0.1, to: 880 }),
  // money on the counter: a coin rings, higher for 2 than for 1; the note rustles
  coin: (v) => {
    if (v === 5) return each([0, 0.05, 0.1], (at) => tone(240 + at * 900, 0.05, { type: 'sawtooth', vol: 0.035, at }));
    tone(v === 2 ? 1760 : 1480, 0.09, { type: 'square', vol: 0.035 });
    tone(v === 2 ? 2637 : 2217, 0.3, { type: 'sine', vol: 0.09, at: 0.04 });
  },
  back: () => tone(900, 0.14, { type: 'sine', vol: 0.09, to: 450 }),
  count: (i) => tone(SCALE[Math.min(i, SCALE.length - 1)], 0.14, { type: 'sine', vol: 0.1 }),
  // the till: ka-ching
  till: () => {
    tone(200, 0.06, { type: 'square', vol: 0.05 });
    tone(2093, 0.4, { type: 'triangle', vol: 0.09, at: 0.08 });
    tone(2637, 0.5, { type: 'triangle', vol: 0.09, at: 0.16 });
  },
  // a kind "mm-mm"
  no: () => {
    tone(330, 0.16, { type: 'triangle', vol: 0.12, to: 290 });
    tone(262, 0.22, { type: 'triangle', vol: 0.12, at: 0.2, to: 230 });
  },
  croak: () => {
    tone(160, 0.12, { type: 'sawtooth', vol: 0.07, to: 230 });
    tone(150, 0.18, { type: 'sawtooth', vol: 0.07, at: 0.15, to: 260 });
  },
  pop: () => tone(700, 0.12, { type: 'sine', vol: 0.12, to: 1400 }),
  boing: () => tone(300, 0.28, { type: 'sine', vol: 0.13, to: 720 }),
  whoosh: () => tone(300, 0.25, { type: 'sine', vol: 0.05, to: 900 }),
  bell: () => {
    tone(1568, 0.35, { type: 'sine', vol: 0.07 });
    tone(1245, 0.45, { type: 'sine', vol: 0.07, at: 0.16 });
  },
  // the funny ends
  munch: () => {
    tone(180, 0.08, { type: 'square', vol: 0.06, to: 110 });
    tone(240, 0.06, { type: 'triangle', vol: 0.1, at: 0.09, to: 150 });
  },
  burp: () => tone(140, 0.35, { type: 'sawtooth', vol: 0.08, to: 85 }),
  float: () => tone(300, 1.1, { type: 'sine', vol: 0.09, to: 1200 }),
  fall: () => tone(1200, 0.7, { type: 'sine', vol: 0.09, to: 260 }),
  splash: () => each([0, 0.06, 0.12, 0.2, 0.3], (at, i) => tone(900 - i * 120, 0.1, { type: 'sine', vol: 0.1, at, to: 300 })),
  honk: () => each([0, 0.2], (at) => tone(392, 0.14, { type: 'square', vol: 0.05, at })),
  motor: () => tone(90, 1.1, { type: 'sawtooth', vol: 0.045, to: 200 }),
  jet: () => tone(200, 1.4, { type: 'sawtooth', vol: 0.03, to: 900 }),
  beat: (i) => {
    tone(i % 2 ? 220 : 150, 0.1, { type: 'triangle', vol: 0.22, to: 90 });
    tone(SCALE[(i * 2) % 8], 0.12, { type: 'triangle', vol: 0.08 });
  },
  sniff: () => tone(500, 0.5, { type: 'triangle', vol: 0.05, to: 1100 }),
  sneeze: () => {
    tone(900, 0.1, { type: 'sawtooth', vol: 0.09, to: 300 });
    tone(300, 0.25, { type: 'square', vol: 0.05, at: 0.08, to: 120 });
  },
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.1 + i * 0.09 })),
};
