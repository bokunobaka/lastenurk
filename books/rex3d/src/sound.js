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
/** one long breath of air, up or down; the next one (or hush) ends it */
let wind = null;
function breath(d, f0, f1, v) {
  const a = ctx(); if (!a) return;
  hush();
  const t = a.currentTime, n = a.sampleRate, buf = a.createBuffer(1, n, n), ch = buf.getChannelData(0), s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
  s.buffer = buf; s.loop = true; fl.type = "bandpass"; fl.Q.value = 0.8;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.linearRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.5, d * 0.3)); g.gain.linearRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(g).connect(a.destination); s.start(t); s.stop(t + d + 0.05);
  wind = { s, g };
}
function hush() { if (!wind || !ac) return; const { s, g } = wind, t = ac.currentTime; wind = null; try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.06); s.stop(t + 0.3); } catch { /* it is over already */ } }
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
  roar: (big = 1) => { tone({ f: 190, to: 95, d: 0.5 * big, v: 0.2, type: "sawtooth" }); noise({ d: 0.5 * big, v: 0.3 * big, f: 420, q: 0.8 }); },
  note: (i = 0) => { const f = [523, 587, 659, 784, 880][((i % 5) + 5) % 5]; tone({ f, d: 0.45, v: 0.14, type: "triangle" }); tone({ f: f * 2, d: 0.3, v: 0.04 }); },
  sniff: () => [0, 0.3].forEach((at) => { noise({ d: 0.16, v: 0.16, f: 2600, q: 1.4, at }); tone({ f: 620, to: 480, d: 0.16, v: 0.05, at: at + 0.1 }); }),
  clack: () => { tone({ f: 640, to: 420, d: 0.07, v: 0.2, type: "triangle" }); noise({ d: 0.04, v: 0.2, f: 2200 }); },
  crash: () => { noise({ d: 0.12, v: 0.4, f: 900 }); [0.05, 0.16, 0.24, 0.36, 0.5, 0.62].forEach((at, i) => { tone({ f: 620 - i * 60, to: 320, d: 0.07, v: 0.18, type: "triangle", at }); noise({ d: 0.05, v: 0.2, f: 1900 - i * 150, at }); }); },
  yawn: () => { tone({ f: 210, to: 330, d: 0.55, v: 0.1, type: "triangle" }); tone({ f: 330, to: 120, d: 1.1, v: 0.12, type: "triangle", at: 0.5 }); noise({ d: 1.3, v: 0.1, f: 700, q: 0.5, at: 0.3 }); },
  giggle: () => [880, 1100, 990, 1240].forEach((f, i) => tone({ f, to: f * 1.12, d: 0.09, v: 0.045, at: i * 0.1 })),
  cricket: () => [0, 0.09, 0.18, 0.5, 0.59, 0.68].forEach((at) => tone({ f: 3100, to: 3300, d: 0.06, v: 0.035, at })),
  breeze: () => { noise({ d: 1.1, v: 0.16, f: 520, q: 0.5 }); noise({ d: 1.2, v: 0.12, f: 900, q: 0.5, at: 0.6 }); },
  lull: (i = 0) => { const f = [523, 494, 440, 392, 330][((i % 5) + 5) % 5]; tone({ f, d: 0.9, v: 0.09 }); tone({ f: f / 2, d: 1.1, v: 0.05 }); },
  breatheIn: (d = 3) => breath(d, 420, 1300, 0.13), breatheOut: (d = 4.5) => breath(d, 1000, 300, 0.2), hush,
  bubble: () => [0, 0.13, 0.24].forEach((at, i) => tone({ f: 130 + i * 55, to: 300 + i * 90, d: 0.1, v: 0.2, at })),
  grumble: () => { tone({ f: 105, to: 72, d: 0.4, v: 0.16, type: "sawtooth" }); noise({ d: 0.4, v: 0.16, f: 260, q: 1.2 }); },
  hiss: () => { noise({ d: 1.3, v: 0.3, f: 4200, q: 0.5 }); noise({ d: 0.8, v: 0.16, f: 2400, q: 0.6, at: 0.15 }); },
  munch: () => [0, 0.14].forEach((at) => noise({ d: 0.08, v: 0.25, f: 2400, at })),
};
