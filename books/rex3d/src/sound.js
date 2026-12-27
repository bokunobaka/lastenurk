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
  splash: () => { noise({ d: 0.3, v: 0.4, f: 700, q: 0.5 }); tone({ f: 260, to: 90, d: 0.16, v: 0.18 }); },
  snore: () => { noise({ d: 0.75, v: 0.4, f: 170, q: 2.2, type: "lowpass" }); tone({ f: 70, to: 95, d: 0.7, v: 0.16, type: "sawtooth" }); noise({ d: 0.6, v: 0.09, f: 2600, q: 0.6, at: 0.95 }); },
  peep: () => { tone({ f: 1100, to: 1900, d: 0.12, v: 0.1 }); tone({ f: 1500, to: 1000, d: 0.14, v: 0.08, at: 0.13 }); },
  toot: () => [0, 0.42].forEach((at) => { tone({ f: 175, to: 196, d: 0.38, v: 0.16, type: "triangle", at }); tone({ f: 262, to: 294, d: 0.38, v: 0.07, at }); }),
  crack: () => { noise({ d: 0.05, v: 0.45, f: 3200, q: 1.2 }); noise({ d: 0.07, v: 0.3, f: 2100, q: 1, at: 0.08 }); },
  munch: () => [0, 0.14].forEach((at) => noise({ d: 0.08, v: 0.25, f: 2400, at })),
};
