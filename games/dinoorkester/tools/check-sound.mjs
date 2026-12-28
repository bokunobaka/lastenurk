// Listens to the band without ears: every instrument is played through an OfflineAudioContext in headless Chromium
// (the Playwright in ../../books), with the same code and the same limiter as in the game, and measured:
//   pitch         within 20 cents of the note it should be
//   loudness      A-weighted and behind a tablet's small speaker (nothing much under 200 Hz): all within 2.5 dB of the same (drums 3 dB under)
//   clipping      one note, and ten fingers at once, stay under full scale
//   clicks        starts and ends at silence, no jump between two samples that the sound itself does not have
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { FREE_TOKENS, SETS, TOKENS, instOf } from '../src/band.js';
import { PITCHED } from '../src/synth.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, '../../../books/package.json'))('playwright');
const RATE = 48000;

// every sound the game can make: the levels' tokens and the free play ones in every set, and the bass
const jobs = new Map();
const add = (inst, midi, why) => {
  const m = PITCHED.includes(inst) ? midi : 60;
  jobs.set(`${inst}:${m}`, { inst, midi: m, why });
};
for (const tok of Object.keys(TOKENS)) add(instOf(tok), TOKENS[tok].midi, tok);
for (const set of Object.keys(SETS)) for (const tok of FREE_TOKENS) add(instOf(tok, set), TOKENS[tok].midi, `${set} ${tok}`);
for (const m of [45, 48, 53, 55]) add('bass', m, 'beat');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://dino.test/**', (r) => {
  const f = new URL(r.request().url()).pathname;
  if (f === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
  return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(here, '../src', f)) });
});
await page.goto('http://dino.test/');
const render = async (notes, sec, dry = false) =>
  Float32Array.from(
    await page.evaluate(
      async ([notes, sec, RATE, dry]) => {
        const { play, makeOut } = await import('/synth.js');
        const ctx = new OfflineAudioContext(1, sec * RATE, RATE);
        const to = dry ? ctx.destination : makeOut(ctx).input;
        for (const n of notes) play(ctx, to, n.inst, { midi: n.midi, at: n.at ?? 0.05, vol: n.vol ?? 1 });
        return Array.from((await ctx.startRendering()).getChannelData(0));
      },
      [notes, sec, RATE, dry]
    )
  );

// ---------- measuring ----------
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let len = 2; len <= n; len <<= 1)
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const a = (-2 * Math.PI * k) / len, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + len / 2;
        const x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
        re[q] = re[p] - x;
        im[q] = im[p] - y;
        re[p] += x;
        im[p] += y;
      }
}
const aWeight = (f) => {
  const g = f * f;
  return (1.2589 * 12194 ** 2 * g * g) / ((g + 20.6 ** 2) * Math.sqrt((g + 107.7 ** 2) * (g + 737.9 ** 2)) * (g + 12194 ** 2));
};
const speaker = (f) => 1 / Math.sqrt(1 + (220 / Math.max(1, f)) ** 6); // a tablet's speaker: steep below ~220 Hz
// the loudest 1/6 second as heard, in dB
function loudness(x) {
  const N = 8192;
  let best = 0;
  for (let at = 0; at + N <= x.length; at += N / 4) {
    const re = Float64Array.from(x.subarray(at, at + N)), im = new Float64Array(N);
    fft(re, im);
    let sum = 0;
    for (let k = 1; k < N / 2; k++) {
      const f = (k * RATE) / N;
      sum += (re[k] ** 2 + im[k] ** 2) * (aWeight(f) * speaker(f)) ** 2;
    }
    best = Math.max(best, (2 * sum) / N / N);
  }
  return 10 * Math.log10(best);
}
// pitch by autocorrelation (YIN), from the steady part of the note
function pitch(x, about) {
  const from = Math.floor(0.2 * RATE), W = 4096, max = Math.ceil(RATE / about * 1.6), min = Math.floor(RATE / about / 1.6);
  const d = new Float64Array(max + 2);
  for (let lag = 1; lag <= max + 1; lag++) for (let i = 0; i < W; i++) d[lag] += (x[from + i] - x[from + i + lag]) ** 2;
  let lo = min;
  for (let l = min; l <= max; l++) if (d[l] < d[lo]) lo = l;
  const [a, b, c] = [d[lo - 1], d[lo], d[lo + 1]];
  return RATE / (lo + (a - c) / (2 * (a - 2 * b + c)));
}
const peak = (x, a = 0, b = x.length) => {
  let p = 0;
  for (let i = a; i < b; i++) p = Math.max(p, Math.abs(x[i]));
  return p;
};
const jump = (x, a, b) => {
  let p = 0;
  for (let i = Math.max(1, a); i < b; i++) p = Math.max(p, Math.abs(x[i] - x[i - 1]));
  return p;
};

let bad = 0;
const fail = (m) => (bad++, console.log(`  ✗ ${m}`));
const loud = {};
// a drum is over in a moment: it may measure a little quieter than a note that lasts
const DRUMS = ['boom', 'softboom', 'dum', 'bongo', 'shaker', 'clap', 'woodblock', 'bloop1', 'bloop2', 'bloop3'];
for (const j of jobs.values()) {
  const wet = await render([j], 2), dry = await render([j], 2, true);
  const name = `${j.inst} ${PITCHED.includes(j.inst) ? j.midi : ''}`.trim();
  const p = peak(wet), l = loudness(wet);
  (loud[j.inst] ||= []).push(l);
  let cents = null;
  if (PITCHED.includes(j.inst)) {
    const want = 440 * 2 ** ((j.midi - 69) / 12);
    cents = 1200 * Math.log2(pitch(dry, want) / want);
    if (Math.abs(cents) > 20) fail(`${name}: ${cents.toFixed(0)} cents off`);
  }
  // where the note itself starts and stops (dry, without the room)
  const on = Math.floor(0.05 * RATE);
  let end = dry.length - 1;
  while (end > 0 && dry[end] === 0) end--;
  const body = jump(dry, on + 480, end - 2400), top = peak(dry);
  if (peak(dry, 0, on) > 0) fail(`${name}: sound before the note`);
  if (peak(dry, on, on + 3) > top * 0.05) fail(`${name}: starts with a click`);
  if (peak(dry, end - 48, end + 1) > top * 0.005) fail(`${name}: ends with a click (${(peak(dry, end - 48, end + 1) / top).toFixed(4)})`);
  if (jump(dry, end - 2400, end + 2) > Math.max(body, top * 0.02)) fail(`${name}: a jump near its end`);
  if (peak(wet, wet.length - 480) > 0.002) fail(`${name}: still sounding after 2 s`);
  if (p > 0.8) fail(`${name}: peak ${p.toFixed(2)}`);
  if (p < 0.05) fail(`${name}: too quiet, peak ${p.toFixed(3)}`);
  // time until it is half as loud as it gets: the ear must not wait
  let half = on;
  while (Math.abs(dry[half]) < top * 0.5) half++;
  if ((half - on) / RATE > 0.07) fail(`${name}: slow start, ${(((half - on) / RATE) * 1000).toFixed(0)} ms`);
  console.log(`  ${name.padEnd(13)} ${l.toFixed(1).padStart(6)} dB   peak ${p.toFixed(2)}   ${cents === null ? '' : `${cents.toFixed(1).padStart(5)} cents`}   half loud after ${(((half - on) / RATE) * 1000).toFixed(0)} ms`);
}

// evenly loud?
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const means = Object.fromEntries(Object.entries(loud).map(([k, v]) => [k, mean(v)]));
const target = mean(Object.entries(means).filter(([k]) => k !== 'bass' && !DRUMS.includes(k)).map(([, v]) => v));
console.log(`\nmean ${target.toFixed(1)} dB`);
for (const [k, v] of Object.entries(loud)) for (const l of v) {
  const off = l - target - (DRUMS.includes(k) ? -3 : 0);
  if (k !== 'bass' && Math.abs(off) > 2.5) fail(`${k}: ${off.toFixed(1)} dB from where it should be`);
}
if (process.argv.includes('--gains')) {
  // a straight line through each instrument's notes, turned round: paste into LEVEL in src/synth.js
  const { LEVEL } = await import('../src/synth.js');
  const goal = Number(process.env.TARGET || -23);
  for (const [k, v] of Object.entries(loud)) {
    const ms = [...jobs.values()].filter((j) => j.inst === k).map((j) => j.midi), mm = mean(ms), vm = mean(v);
    const sxx = ms.reduce((a, m) => a + (m - mm) ** 2, 0), slope = sxx > 5 ? ms.reduce((a, m, i) => a + (m - mm) * (v[i] - vm), 0) / sxx : 0;
    const s = LEVEL[k][1] - slope, at60 = 20 * Math.log10(LEVEL[k][0]) + LEVEL[k][1] * (mm - 60) + (goal - (DRUMS.includes(k) ? 3 : k === 'bass' ? 7 : 0)) - vm - s * (mm - 60);
    console.log(`  ${k}: [${(10 ** (at60 / 20)).toFixed(3)}, ${s.toFixed(2)}],`);
  }
}

// ten fingers at once, over and over, in every set
for (const set of Object.keys(SETS)) {
  const notes = [];
  for (let k = 0; k < 6; k++) FREE_TOKENS.slice(0, 21).forEach((tok, i) => i % 2 === k % 2 && notes.push({ inst: instOf(tok, set), midi: TOKENS[tok].midi, at: 0.05 + k * 0.25 }));
  const x = await render(notes, 3);
  const p = peak(x);
  console.log(`  ten fingers, ${set}: peak ${p.toFixed(2)}`);
  if (p > 0.96) fail(`${set}: ten fingers clip`);
}
await browser.close();
console.log(bad ? `\n${bad} problem(s)` : `\nAll ${jobs.size} sounds are fine.`);
process.exit(bad ? 1 : 0);
