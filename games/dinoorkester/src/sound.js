// The live side of the sound: one AudioContext, mute, notes with exact timing, the backing beat.
// The instruments themselves are in synth.js.
import { TOKENS, instOf } from './band.js';
import { makeOut, play } from './synth.js';

let ctx = null, out = null, muted = false;
try {
  muted = localStorage.getItem('dinoorkester.muted') === '1';
} catch {}

// Browsers only allow sound after a tap. iPadOS counts the finger going UP (not down) as the tap, and puts the context to
// sleep ("suspended", or its own "interrupted") after a phone call or a locked screen: so main.js calls this on every touch,
// down and up, not just the first.
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    out = makeOut(ctx);
    out.master.gain.value = muted ? 0 : 1;
  }
  if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
}
export const sleep = () => ctx?.state === 'running' && ctx.suspend().catch(() => {});
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem('dinoorkester.muted', muted ? '1' : '0');
  } catch {}
  if (ctx) out.master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.015);
  return muted;
}

// ---------- notes ----------
// Each voice has its own little gain, so that it can be let go early: the same dinosaur starting again
// (a trumpet has one player), or more than 18 voices (a whole class of fingers).
const live = [];
function letGo(v, at) {
  v.g.gain.cancelScheduledValues(at);
  v.g.gain.setValueAtTime(1, at);
  v.g.gain.linearRampToValueAtTime(0, at + 0.045);
  live.splice(live.indexOf(v), 1);
}
const RINGS = ['marimba', 'bell', 'ting'];
function sound(inst, { midi, vol = 1, delay = 0, key = inst, to = out?.input }) {
  if (!ctx) return;
  const now = ctx.currentTime, at = now + Math.max(0, delay);
  for (const v of live.filter((v) => v.end < now)) live.splice(live.indexOf(v), 1);
  if (delay < 0.02 && !RINGS.includes(inst)) for (const v of live.filter((v) => v.key === key && v.at <= at)) letGo(v, now);
  while (live.length > 18) letGo(live[0], now);
  const g = ctx.createGain();
  g.connect(to);
  play(ctx, g, inst, { midi, at, vol });
  live.push({ g, key, at, end: at + 1.4 });
}
export const note = (tok, o = {}) => sound(instOf(tok, o.set), { ...o, midi: TOKENS[tok].midi, key: `${TOKENS[tok].who}${TOKENS[tok].plate ? tok : ''}` });

// ---------- a tune: [{ at (seconds), tok | inst + midi, set, vol }] in order ----------
// The page's clock leads and the sound is scheduled a quarter of a second ahead: so the notes are exactly in time, and the
// tune also goes on (lights and all) when there is no sound. onEvent(e) comes when a note starts. stop() ends it at once.
export function playTune(events, onEvent, { speed = 1, lead = 0.12, length = 0 } = {}) {
  const t0 = performance.now() + lead * 1000;
  let i = 0, j = 0, timer = 0, bus = null, finish;
  if (ctx) {
    bus = ctx.createGain();
    bus.connect(out.input);
  }
  const last = Math.max(length, events.length ? events.at(-1).at : 0);
  const done = new Promise((r) => (finish = r));
  const tick = () => {
    const now = (performance.now() - t0) / 1000;
    for (; i < events.length && events[i].at / speed < now + 0.25; i++) {
      const e = events[i], delay = e.at / speed - now;
      if (!bus || ctx.state !== 'running' || delay < -0.1) continue;
      if (e.tok) note(e.tok, { set: e.set, vol: e.vol, delay, to: bus });
      else if (e.inst) sound(e.inst, { midi: e.midi, vol: e.vol, delay, to: bus });
    }
    for (; j < events.length && events[j].at / speed <= now + 0.008; j++) onEvent?.(events[j]);
    if (now >= last / speed && j >= events.length) end(true);
  };
  const end = (whole) => {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
    if (bus) {
      const b = bus, t = ctx.currentTime;
      if (!whole) {
        b.gain.setValueAtTime(1, t);
        b.gain.linearRampToValueAtTime(0, t + 0.06);
      }
      setTimeout(() => b.disconnect(), 2500);
    }
    finish(whole);
  };
  timer = setInterval(tick, 12);
  return { done, stop: () => end(false) };
}

// ---------- the backing beat ----------
// 16 steps of half a beat, over a bass that walks C C A G: all from the same scale as the band
const BEATS = {
  slow: { beat: 640, drum: 'x.......x.......', small: '....x.......x...', shake: '..o...o...o...oo', bass: [48, 48, 45, 55] },
  fast: { beat: 440, drum: 'x...x...x...x.x.', small: '..x...x...x...x.', shake: 'oOoOoOoOoOoOoOoO', bass: [48, 48, 45, 55] },
};
export const BEAT_KINDS = Object.keys(BEATS);
export const beatMs = (kind) => BEATS[kind].beat;
let beatTimer = 0, beatBus = null;
export function stopBeat() {
  clearInterval(beatTimer);
  beatTimer = 0;
  if (beatBus) {
    const b = beatBus;
    b.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    setTimeout(() => b.disconnect(), 1500);
    beatBus = null;
  }
}
// t0: when its first step was, on the page's clock (a recording starts it again in the middle)
export function startBeat(kind, t0 = performance.now() + 60) {
  stopBeat();
  const b = BEATS[kind], step = b.beat / 2;
  let i = Math.max(0, Math.ceil((performance.now() - t0) / step));
  if (ctx) {
    beatBus = ctx.createGain();
    beatBus.connect(out.input);
  }
  const bus = beatBus;
  const tick = () => {
    const now = performance.now();
    for (; t0 + i * step < now + 250; i++) {
      const delay = (t0 + i * step - now) / 1000, s = i % 16, bar = Math.floor(i / 8) % 4;
      if (!bus || ctx.state !== 'running' || delay < -0.05) continue;
      const p = (inst, vol, midi) => sound(inst, { midi, vol, delay: Math.max(0.001, delay), to: bus, key: 'beat' + inst });
      if (b.drum[s] === 'x') p('boom', 0.42);
      if (b.small[s] === 'x') p('bongo', 0.32);
      if (b.shake[s] !== '.') p('shaker', b.shake[s] === 'o' ? 0.2 : 0.32);
      if (i % 4 === 0) p('bass', 0.9, b.bass[bar] + (i % 8 === 4 ? (b.bass[bar] === 55 ? -5 : 7) : 0));
    }
  };
  tick();
  beatTimer = setInterval(tick, 60);
  return t0;
}

// ---------- small sounds of the game, in the same key and with the same soft instruments ----------
export const sfx = {
  tap: () => sound('woodblock', { vol: 0.4, key: 'ui' }),
  hmm: () => {
    sound('hum', { midi: 55, vol: 0.5, key: 'hmm1' });
    sound('hum', { midi: 52, vol: 0.5, key: 'hmm2', delay: 0.26 });
  },
  yes: () => [79, 84].forEach((m, i) => sound('bell', { midi: m, vol: 0.4, delay: 0.02 + i * 0.09, key: `yes${i}` })),
  groove: () => [76, 79, 81, 84].forEach((m, i) => sound('bell', { midi: m, vol: 0.4, delay: 0.02 + i * 0.07, key: `yes${i}` })),
  win: () => [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => sound('bell', { midi: m, vol: 0.55, delay: 0.05 + i * 0.09, key: `win${i}` })),
};
export const debug = () => ({ state: ctx?.state, voices: live.length, latency: ctx?.baseLatency });
