// Little sounds, only ever after a tap. Web Audio, no files.
let ac;
const ctx = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; } catch { return null; } };

function tone({ f = 440, to = f, d = 0.18, v = 0.16, type = "sine", at = 0 }) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + d + 0.02);
}
function noise({ d = 0.2, v = 0.15, f = 1200, q = 0.7, type = "bandpass", at = 0 }) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + at, n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = v;
  s.connect(fl).connect(g).connect(a.destination); s.start(t);
}
export const sound = {
  hop: () => tone({ f: 260, to: 620, d: 0.22, v: 0.12, type: "triangle" }),
  pop: () => { noise({ d: 0.09, v: 0.4, f: 1800 }); tone({ f: 500, to: 90, d: 0.1, v: 0.2 }); },
  puff: () => noise({ d: 0.45, v: 0.22, f: 900, q: 0.4 }),
  drum: () => { tone({ f: 150, to: 55, d: 0.28, v: 0.45 }); noise({ d: 0.06, v: 0.12, f: 700 }); },
  step: () => tone({ f: 120, to: 60, d: 0.16, v: 0.3 }),
  chime: () => [784, 988, 1175, 1568].forEach((f, i) => tone({ f, d: 0.4, v: 0.08, at: i * 0.07 })),
  whizz: () => { tone({ f: 400, to: 1500, d: 0.35, v: 0.05 }); noise({ d: 0.35, v: 0.2, f: 1500, at: 0.34 }); },
  tick: () => { tone({ f: 900, to: 700, d: 0.06, v: 0.14, type: "triangle" }); tone({ f: 760, to: 600, d: 0.06, v: 0.12, type: "triangle", at: 0.09 }); },
  squeak: () => { tone({ f: 1500, to: 2300, d: 0.09, v: 0.07 }); tone({ f: 1700, to: 2500, d: 0.08, v: 0.06, at: 0.12 }); },
  sneeze: () => { tone({ f: 300, to: 520, d: 0.3, v: 0.08, type: "triangle" }); noise({ d: 0.35, v: 0.35, f: 1500, q: 0.5, at: 0.32 }); },
  munch: () => [0, 0.14].forEach((at) => noise({ d: 0.08, v: 0.25, f: 2400, at })),
  giggle: (v = 1) => [0, 0.1, 0.2, 0.31].forEach((at, i) => tone({ f: (720 + 90 * (i % 2)) * v, to: (980 - 60 * i) * v, d: 0.09, v: 0.07, type: "triangle", at })),
  magic: () => [880, 1108, 1318, 1760, 2217].forEach((f, i) => tone({ f, to: f * 1.02, d: 0.5, v: 0.05, at: i * 0.06 })),
  ribbit: () => { tone({ f: 190, to: 260, d: 0.12, v: 0.22, type: "sawtooth" }); tone({ f: 230, to: 150, d: 0.16, v: 0.2, type: "sawtooth", at: 0.14 }); },
  bump: () => tone({ f: 210, to: 120, d: 0.14, v: 0.22, type: "triangle" }),
  quack: () => { tone({ f: 520, to: 380, d: 0.12, v: 0.09, type: "sawtooth" }); tone({ f: 500, to: 340, d: 0.14, v: 0.08, type: "sawtooth", at: 0.16 }); },
  whee: () => { tone({ f: 500, to: 1100, d: 0.25, v: 0.07 }); tone({ f: 1100, to: 300, d: 0.6, v: 0.07, at: 0.25 }); },
  purr: () => [0, 0.09, 0.18, 0.27, 0.36, 0.45].forEach((at) => tone({ f: 95, to: 70, d: 0.08, v: 0.25, type: "triangle", at })),
  crunch: () => [0, 0.16].forEach((at) => noise({ d: 0.12, v: 0.22, f: 3200, q: 0.5, at })),
  splat: () => { noise({ d: 0.22, v: 0.4, f: 1400, q: 0.4 }); tone({ f: 180, to: 70, d: 0.12, v: 0.18 }); },
  knock: () => [0, 0.24].forEach((at) => { tone({ f: 190, to: 95, d: 0.1, v: 0.5, at }); noise({ d: 0.05, v: 0.2, f: 900, at }); }),
  bells: () => [0, 0.13, 0.26, 0.39, 0.52].forEach((at) => { tone({ f: 2350, to: 2300, d: 0.16, v: 0.05, at }); tone({ f: 3150, to: 3100, d: 0.12, v: 0.035, at }); }),
  hoho: () => [0, 0.26, 0.52].forEach((at) => tone({ f: 175, to: 120, d: 0.2, v: 0.3, type: "triangle", at })),
  toot: () => [0, 0.3].forEach((at) => { tone({ f: 660, d: 0.2, v: 0.08, type: "square", at }); tone({ f: 830, d: 0.2, v: 0.06, type: "square", at }); }),
  splash: () => { noise({ d: 0.35, v: 0.3, f: 1100, q: 0.4 }); noise({ d: 0.25, v: 0.16, f: 2600, q: 0.5, at: 0.08 }); tone({ f: 420, to: 900, d: 0.12, v: 0.05, at: 0.05 }); },
  gull: () => [0, 0.3].forEach((at) => { tone({ f: 900, to: 1250, d: 0.09, v: 0.06, type: "sawtooth", at }); tone({ f: 1250, to: 760, d: 0.17, v: 0.06, type: "sawtooth", at: at + 0.08 }); }),
  roar: (at = 0) => { tone({ f: 150, to: 82, d: 1.0, v: 0.2, type: "sawtooth", at }); tone({ f: 97, to: 58, d: 1.05, v: 0.22, type: "sawtooth", at }); noise({ d: 1.0, v: 0.3, f: 420, q: 0.6, type: "lowpass", at }); },
  roarSmall: (at = 0) => { tone({ f: 470, to: 330, d: 0.5, v: 0.07, type: "sawtooth", at }); tone({ f: 700, to: 500, d: 0.45, v: 0.05, type: "triangle", at }); },
  clink: () => { tone({ f: 2100, to: 2000, d: 0.25, v: 0.07 }); tone({ f: 2900, d: 0.18, v: 0.04, at: 0.01 }); },
  meow: () => { tone({ f: 620, to: 980, d: 0.16, v: 0.08, type: "triangle" }); tone({ f: 980, to: 520, d: 0.34, v: 0.09, type: "triangle", at: 0.13 }); },
  slurp: () => { tone({ f: 260, to: 1050, d: 0.5, v: 0.07, type: "triangle" }); noise({ d: 0.5, v: 0.12, f: 2300, q: 2 }); },
  thump: () => { noise({ d: 0.16, v: 0.35, f: 520, q: 0.5 }); tone({ f: 140, to: 70, d: 0.12, v: 0.16 }); },
  rumble: () => [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48].forEach((at) => { tone({ f: 105, to: 80, d: 0.07, v: 0.2, type: "triangle", at }); noise({ d: 0.05, v: 0.1, f: 420, at }); }),
};
