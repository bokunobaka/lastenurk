// Tiny WebAudio synth: sound effects, dino calls + a soft background loop for each place.
// No audio files needed.

let ctx = null;
let master = null;
let muted = false;
let volume = 1;
let musicTimer = null;
let beat = 0;
let noteIdx = 4;

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const BASS = [130.81, 174.61, 196.0, 220.0];

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7 * volume;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function getVolume() {
  return volume;
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master && !muted) master.gain.setTargetAtTime(0.7 * volume, ctx.currentTime, 0.05);
}

export function isMuted() {
  return muted;
}

const muteListeners = [];
export function onMuteChange(fn) {
  muteListeners.push(fn);
}

export function setMuted(m) {
  muted = m;
  muteListeners.forEach((fn) => fn(m));
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.7 * volume, ctx.currentTime, 0.05);
  if (m && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

function tone(freq, delay, dur, { type = 'sine', vol = 0.2, glideTo = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, vol, freq, delay = 0, type = 'lowpass') {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(ctx.currentTime + delay);
}

// a little roar: a voice that swells, wobbles and falls, through a soft filter. size 1 = a small child, 2 = a big one
function roar(size = 1, delay = 0, vol = 0.2) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const dur = 0.55 + size * 0.2;
  const f = 330 / size;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(vol, t + 0.09);
  out.gain.setValueAtTime(vol, t + dur * 0.45);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 3;
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.linearRampToValueAtTime(1500, t + dur * 0.35); // the mouth opens...
  filter.frequency.linearRampToValueAtTime(420, t + dur); // ...and closes
  const wobble = ctx.createOscillator();
  const depth = ctx.createGain();
  wobble.frequency.value = 24;
  depth.gain.value = f * 0.09;
  wobble.connect(depth);
  for (const [k, type, v] of [[1, 'sawtooth', 0.6], [1.5, 'triangle', 0.5], [0.5, 'sine', 0.5]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f * k * 0.8, t);
    osc.frequency.linearRampToValueAtTime(f * k * 1.35, t + dur * 0.3);
    osc.frequency.exponentialRampToValueAtTime(f * k * 0.6, t + dur);
    depth.connect(osc.frequency);
    g.gain.value = v;
    osc.connect(g);
    g.connect(filter);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  wobble.start(t);
  wobble.stop(t + dur + 0.05);
  filter.connect(out);
  out.connect(master);
  noise(dur * 0.7, vol * 0.25, 1100, delay + 0.05);
}

// a friendly five-note scale over two octaves: any order sounds nice
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export const sfx = {
  // ---- just for fun (play.js)
  roar,
  scale(i, vol = 0.16) {
    const f = PENTA[Math.min(i, PENTA.length - 1)];
    tone(f, 0, 0.8, { type: 'triangle', vol });
    tone(f * 2, 0, 0.45, { vol: vol * 0.3 });
  },
  jump(k = 0) {
    tone(250 * 1.12 ** k, 0, 0.2, { type: 'triangle', vol: 0.15, glideTo: 560 * 1.12 ** k });
  },
  land(k = 0.5) {
    tone(130, 0, 0.13, { vol: 0.1 + 0.16 * k, glideTo: 55 });
    noise(0.12, 0.05 + 0.08 * k, 600);
  },
  spring(k = 0) {
    const f = 210 * 1.19 ** k;
    tone(f, 0, 0.32, { type: 'triangle', vol: 0.22, glideTo: f * 2.6 });
    tone(f * 1.5, 0.05, 0.3, { vol: 0.08, glideTo: f * 3.4 });
  },
  step() {
    noise(0.05, 0.035, 420);
  },
  rustle(vol = 0.12) {
    for (let i = 0; i < 4; i++) noise(0.09, vol * (0.6 + Math.random() * 0.4), 2600 + Math.random() * 1600, i * 0.07, 'bandpass');
  },
  squeak() {
    tone(1500, 0, 0.09, { vol: 0.08, glideTo: 2300 });
    tone(1700, 0.12, 0.08, { vol: 0.07, glideTo: 2500 });
  },
  bubble(k = 0) {
    tone(620 * 1.1 ** k, 0, 0.07, { vol: 0.14, glideTo: 1500 * 1.1 ** k });
  },
  munch() {
    for (const at of [0, 0.13, 0.26]) noise(0.07, 0.16, 2200, at, 'bandpass');
  },
  puddle(k = 0.5) {
    noise(0.28, 0.1 + 0.16 * k, 800);
    tone(420, 0, 0.12, { vol: 0.08, glideTo: 900 });
    tone(520, 0.08, 0.1, { vol: 0.05, glideTo: 1100 });
  },
  flutter() {
    for (let i = 0; i < 6; i++) noise(0.05, 0.07, 1500, i * 0.07, 'bandpass');
    for (let i = 0; i < 3; i++) tone(2300 + i * 260, 0.05 + i * 0.11, 0.08, { vol: 0.03, glideTo: 3000 });
  },
  slide(dur = 1.8) {
    tone(1250, 0, dur, { vol: 0.07, glideTo: 260 });
    noise(dur, 0.09, 1500, 0, 'bandpass');
  },
  snore() {
    tone(95, 0, 0.9, { type: 'triangle', vol: 0.07, glideTo: 120 });
    noise(0.8, 0.03, 420);
  },
  pop() {
    tone(520, 0, 0.12, { type: 'triangle', vol: 0.25, glideTo: 900 });
  },
  chime() {
    [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.09, 0.55, { vol: 0.15 }));
  },
  sparkle() {
    tone(1568, 0, 0.25, { vol: 0.08 });
    tone(2093, 0.07, 0.3, { vol: 0.06 });
  },
  boing() {
    tone(260, 0, 0.25, { type: 'triangle', vol: 0.25, glideTo: 620 });
  },
  nope() {
    tone(330, 0, 0.18, { type: 'triangle', vol: 0.15, glideTo: 262 });
  },
  tap() {
    tone(700, 0, 0.07, { type: 'sine', vol: 0.08, glideTo: 500 });
  },
  note(i) {
    const f = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5][i % 6];
    tone(f, 0, 0.7, { type: 'triangle', vol: 0.22 });
    tone(f * 2, 0, 0.5, { vol: 0.06 });
  },
  applause() {
    for (let i = 0; i < 14; i++) setTimeout(() => noise(0.12, 0.12 + Math.random() * 0.1, 2500 + Math.random() * 1500), i * 110 + Math.random() * 60);
  },
  shutter() {
    noise(0.08, 0.3, 4000);
    tone(1800, 0.05, 0.06, { type: 'square', vol: 0.06 });
    tone(1200, 0.11, 0.08, { type: 'square', vol: 0.05 });
  },
  // every species has its own (friendly!) call
  animal(kind) {
    const A = {
      rex: () => { tone(260, 0, 0.35, { type: 'sawtooth', vol: 0.13, glideTo: 120 }); tone(130, 0.05, 0.45, { type: 'square', vol: 0.05, glideTo: 70 }); noise(0.25, 0.05, 700); },
      tri: () => { tone(330, 0, 0.18, { type: 'sawtooth', vol: 0.1, glideTo: 440 }); tone(440, 0.2, 0.3, { type: 'sawtooth', vol: 0.1, glideTo: 250 }); },
      steg: () => { tone(150, 0, 0.18, { type: 'square', vol: 0.1, glideTo: 110 }); tone(150, 0.24, 0.22, { type: 'square', vol: 0.1, glideTo: 100 }); },
      bronto: () => { tone(110, 0, 0.9, { type: 'sawtooth', vol: 0.12, glideTo: 170 }); tone(220, 0.1, 0.7, { type: 'triangle', vol: 0.06, glideTo: 300 }); },
      raptor: () => { tone(900, 0, 0.09, { type: 'triangle', vol: 0.14, glideTo: 1500 }); tone(1500, 0.11, 0.08, { type: 'triangle', vol: 0.14, glideTo: 1000 }); tone(1100, 0.24, 0.12, { type: 'triangle', vol: 0.12, glideTo: 1700 }); },
      anky: () => { tone(200, 0, 0.3, { type: 'triangle', vol: 0.16, glideTo: 160 }); tone(240, 0.28, 0.2, { type: 'triangle', vol: 0.14, glideTo: 180 }); },
      para: () => { tone(300, 0, 0.5, { type: 'sawtooth', vol: 0.1, glideTo: 420 }); tone(420, 0.45, 0.4, { type: 'sawtooth', vol: 0.1, glideTo: 330 }); tone(600, 0.1, 0.5, { type: 'sine', vol: 0.05 }); },
      spino: () => { tone(200, 0, 0.5, { type: 'sawtooth', vol: 0.12, glideTo: 140 }); noise(0.3, 0.06, 900); },
      pachy: () => { tone(420, 0, 0.1, { type: 'square', vol: 0.09, glideTo: 520 }); tone(520, 0.14, 0.1, { type: 'square', vol: 0.09, glideTo: 640 }); tone(300, 0.3, 0.2, { type: 'triangle', vol: 0.12, glideTo: 220 }); },
      ptero: () => { tone(1500, 0, 0.35, { type: 'sawtooth', vol: 0.07, glideTo: 2400 }); tone(2400, 0.3, 0.25, { type: 'triangle', vol: 0.08, glideTo: 1300 }); },
      plesio: () => { tone(500, 0, 0.3, { vol: 0.14, glideTo: 800 }); tone(800, 0.3, 0.4, { vol: 0.12, glideTo: 450 }); },
      ichthyo: () => { for (let i = 0; i < 3; i++) tone(1400 + i * 300, i * 0.08, 0.06, { vol: 0.1, glideTo: 2200 }); },
      turtle: () => { tone(160, 0, 0.3, { type: 'triangle', vol: 0.14, glideTo: 220 }); tone(220, 0.3, 0.3, { type: 'triangle', vol: 0.12, glideTo: 150 }); },
      horse: () => { tone(500, 0, 0.18, { type: 'sawtooth', vol: 0.1, glideTo: 950 }); tone(900, 0.18, 0.3, { type: 'sawtooth', vol: 0.1, glideTo: 380 }); },
    };
    (A[kind] || A.rex)();
  },
  stomp() {
    tone(95, 0, 0.22, { type: 'sine', vol: 0.4, glideTo: 45 });
    noise(0.1, 0.12, 500);
  },
  drum(i = 0) {
    tone([110, 150, 200, 260][i % 4], 0, 0.28, { type: 'sine', vol: 0.4, glideTo: [60, 80, 110, 140][i % 4] });
    noise(0.05, 0.1, 1800);
  },
  crack() {
    noise(0.12, 0.3, 3500);
    tone(1500, 0, 0.05, { type: 'square', vol: 0.06, glideTo: 700 });
    tone(900, 0.07, 0.06, { type: 'square', vol: 0.05, glideTo: 500 });
  },
  whoosh() {
    noise(0.5, 0.18, 1400);
  },
  fire() {
    noise(0.6, 0.12, 1100);
    tone(200, 0, 0.5, { type: 'sawtooth', vol: 0.04, glideTo: 380 });
  },
  splash() {
    noise(0.5, 0.25, 900);
    tone(300, 0, 0.3, { type: 'sine', vol: 0.12, glideTo: 120 });
  },
  creak() {
    tone(140, 0, 0.7, { type: 'sawtooth', vol: 0.08, glideTo: 220 });
    tone(110, 0.1, 0.6, { type: 'square', vol: 0.04, glideTo: 180 });
  },
  boo() {
    tone(220, 0, 0.5, { type: 'triangle', vol: 0.12, glideTo: 110 });
  },
  key() {
    [1319, 1760, 2093].forEach((f, i) => tone(f, i * 0.07, 0.35, { vol: 0.12 }));
  },
  // traditional "Happy Birthday" tune (public domain), C major
  birthday() {
    const N = { G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784 };
    const tune = [
      ['G4', 0.3], ['G4', 0.15], ['A4', 0.45], ['G4', 0.45], ['C5', 0.45], ['B4', 0.9],
      ['G4', 0.3], ['G4', 0.15], ['A4', 0.45], ['G4', 0.45], ['D5', 0.45], ['C5', 0.9],
      ['G4', 0.3], ['G4', 0.15], ['G5', 0.45], ['E5', 0.45], ['C5', 0.45], ['B4', 0.45], ['A4', 0.6],
      ['F5', 0.3], ['F5', 0.15], ['E5', 0.45], ['C5', 0.45], ['D5', 0.45], ['C5', 0.9],
    ];
    let at = 0;
    for (const [n, d] of tune) {
      tone(N[n], at, d + 0.2, { type: 'triangle', vol: 0.2 });
      at += d;
    }
    return at;
  },
  fanfare() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
      tone(f, i * 0.12, 0.45, { type: 'triangle', vol: 0.18 })
    );
  },
};

// ---------------------------------------------------------------- music + ambience per place
const MUSIC = {
  day: { scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99], tempo: 480, type: 'sine', vol: 0.05, bass: [130.81, 174.61, 196.0, 220.0] },
  party: { scale: [329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0], tempo: 330, type: 'triangle', vol: 0.05, bass: [130.81, 196.0, 174.61, 196.0] },
  spooky: { scale: [220.0, 246.94, 261.63, 329.63, 349.23, 415.3, 440.0, 523.25], tempo: 640, type: 'sine', vol: 0.045, bass: [110.0, 98.0, 110.0, 87.31] },
  sea: { scale: [261.63, 293.66, 329.63, 370.0, 392.0, 440.0, 493.88, 523.25], tempo: 700, type: 'sine', vol: 0.05, bass: [130.81, 146.83, 164.81, 146.83] },
  winter: { scale: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5], tempo: 560, type: 'triangle', vol: 0.04, bass: [130.81, 196.0, 174.61, 196.0] },
  jungle: { scale: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25], tempo: 420, type: 'triangle', vol: 0.05, bass: [98.0, 98.0, 130.81, 110.0] },
  volcano: { scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25], tempo: 360, type: 'triangle', vol: 0.055, bass: [73.42, 73.42, 98.0, 87.31] },
  camp: { scale: [196.0, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0], tempo: 760, type: 'sine', vol: 0.05, bass: [98.0, 130.81, 110.0, 98.0] },
};
let style = MUSIC.day;
let ambient = 'none';
let ambientTimer = null;

function stopAmbient() {
  clearTimeout(ambientTimer);
  ambientTimer = null;
}

function ambientTick() {
  if (!ctx || muted || document.hidden) return schedule();
  const r = Math.random;
  switch (ambient) {
    case 'birds': {
      const f = 2200 + r() * 1500;
      tone(f, 0, 0.09, { vol: 0.025, glideTo: f * 1.3 });
      tone(f * 1.1, 0.12, 0.09, { vol: 0.025, glideTo: f * 1.4 });
      if (r() < 0.5) tone(f * 0.9, 0.26, 0.08, { vol: 0.02, glideTo: f * 1.2 });
      break;
    }
    case 'crickets':
      for (let i = 0; i < 3; i++) tone(4200 + r() * 200, i * 0.07, 0.04, { vol: 0.012 });
      break;
    case 'wind':
      noise(2.4, 0.035, 280 + r() * 200);
      break;
    case 'bubbles': {
      const f = 500 + r() * 900;
      tone(f, 0, 0.11, { vol: 0.03, glideTo: f * 1.5 });
      break;
    }
    case 'pool':
      noise(1.4, 0.03, 900);
      if (r() < 0.4) tone(2800 + r() * 800, 0.1, 0.09, { vol: 0.02, glideTo: 3800 });
      break;
    default:
  }
  schedule();
}

function schedule() {
  const gap = { birds: 1800 + Math.random() * 3200, crickets: 380, wind: 2600, bubbles: 500 + Math.random() * 1200, pool: 1300 }[ambient] || 3000;
  ambientTimer = setTimeout(ambientTick, gap);
}

// each place has its own tune and background sounds; called whenever an area is loaded
export function setScene({ music = 'day', ambience = 'none' } = {}) {
  style = MUSIC[music] || MUSIC.day;
  ambient = ambience;
  stopAmbient();
  if (ctx) schedule();
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
    startMusic();
  }
}

export function startMusic() {
  if (!ctx) return;
  if (!ambientTimer && ambient !== 'none') schedule();
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || document.hidden) return;
    beat++;
    if (Math.random() < 0.75) {
      const steps = [-2, -1, -1, 1, 1, 2];
      noteIdx += steps[(Math.random() * steps.length) | 0];
      noteIdx = Math.max(0, Math.min(style.scale.length - 1, noteIdx));
      tone(style.scale[noteIdx], 0, 1.6, { type: style.type, vol: style.vol });
    }
    if (beat % 8 === 0) tone(style.bass[(beat / 8) % 4], 0, 3, { type: 'triangle', vol: 0.06 });
  }, style.tempo);
}
