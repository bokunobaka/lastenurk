// Checks every level over 400 seeds: each note belongs to somebody on the stage and can be heard well, the made-up tunes are
// fair, the levels get harder step by step, the bars of the songs add up, and the loose rhythm test really is loose enough
// for a 5-year-old (and still knows long from short).
import { TOKENS, FREE_TOKENS, PENTATONIC, PLATES, SETS, instOf } from '../src/band.js';
import { INSTRUMENTS, LEVEL } from '../src/synth.js';
import { levels, targets, makeRounds, beatsOf, inGroove, rng, bassLine, starsFor } from '../src/levels.js';
import { has } from '../src/i18n.js';

let bad = 0;
const fail = (m) => (bad++, console.log(`  ✗ ${m}`));
const SEEDS = 400;
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const show = (ph) => ph.map((n) => n.tok + ({ 0.5: '.', 1.5: '~', 2: '-', 3: '*', 4: '=' }[n.len] || '')).join(' ');

// the band
for (const [tok, v] of Object.entries(TOKENS)) if (v.midi && (v.midi < 45 || v.midi > 84)) fail(`${tok}: outside A2 … C6`);
for (const tok of FREE_TOKENS) {
  const m = TOKENS[tok]?.midi;
  if (!TOKENS[tok]) fail(`free play: no ${tok}`);
  if (m && !PENTATONIC.includes(m % 12)) fail(`free play: ${tok} is ${NOTE[m % 12]}, not in the scale`);
  for (const s of Object.keys(SETS)) if (!INSTRUMENTS[instOf(tok, s)]) fail(`free play ${s}: no instrument for ${tok}`);
}
for (const k of Object.keys(INSTRUMENTS)) if (!LEVEL[k]) fail(`no volume for ${k}`);

const load = {}; // hardest round of a level: notes to remember × how many to choose from
levels.forEach((lv, i) => {
  const L = `level ${i + 1}`, on = targets(lv);
  if (on.length < 1 || on.length > 7) fail(`${L}: ${on.length} things to tap`);
  if (on.some((t) => PLATES[t]) && on.length < 3) fail(`${L}: too few plates`);
  if (lv.tip && !has(lv.tip)) fail(`${L}: no text ${lv.tip}`);
  if (lv.song && !has(`song.${lv.song}`)) fail(`${L}: no name for ${lv.song}`);
  let most = 0;
  const seen = new Set();
  for (let seed = 0; seed < (lv.phrases ? 1 : SEEDS); seed++) {
    const rounds = makeRounds(lv, seed);
    const used = new Set();
    seen.add(rounds.map(show).join('|'));
    if (rounds.length < 3 || rounds.length > 5) fail(`${L}: ${rounds.length} rounds`);
    let before = 0;
    rounds.forEach((ph, k) => {
      const toks = ph.map((n) => n.tok);
      for (const t of toks) {
        if (!TOKENS[t]) fail(`${L}: no such note ${t}`);
        if (!on.includes(t)) fail(`${L}: ${t} is not on the stage`);
        used.add(t);
      }
      if (ph.length < 2 || ph.length > (lv.guide ? 8 : 6)) fail(`${L} round ${k + 1}: ${ph.length} notes`);
      const quick = Math.min(...ph.slice(0, -1).map((n) => n.len)) * lv.beat;
      if (quick < 250) fail(`${L} round ${k + 1}: notes only ${quick} ms apart`);
      if (lv.kind === 'tune' && beatsOf(ph) % 2 && !lv.band) fail(`${L} round ${k + 1}: ${beatsOf(ph)} beats`);
      if (lv.kind === 'echo') {
        if (new Set(toks).size < 2) fail(`${L} seed ${seed}: only one dinosaur sings`);
        if (toks.some((t, j) => j > 1 && t === toks[j - 1] && t === toks[j - 2])) fail(`${L} seed ${seed}: three times the same`);
      }
      // within a level it never gets shorter
      if (lv.kind !== 'tune' && ph.length < before) fail(`${L} seed ${seed}: round ${k + 1} is shorter than the one before`);
      before = ph.length;
      most = Math.max(most, ph.length * (1 + Math.log2(Math.max(1, on.length))));
      // the loose rhythm: a child's playing at half to nearly double speed, each tap up to 50 ms early or late, passes …
      const rnd = rng(seed * 31 + k);
      const gaps = ph.slice(1).map((n, j) => n.at - ph[j].at);
      if (lv.kind === 'rhythm' && gaps.length > 1 && new Set(gaps).size > 1) {
        const beat = lv.beat / 1000;
        for (const speed of [0.7, 1, 1.4, 1.8]) {
          const taps = ph.map((n) => n.at * beat * speed + (rnd() - 0.5) * 0.1);
          if (!inGroove(ph, taps, beat)) fail(`${L} "${show(ph)}": good playing at speed ${speed} does not count as in rhythm`);
        }
        // … and even hammering, or long and short the wrong way round, does not
        if (inGroove(ph, ph.map((_, j) => j * 0.4), beat)) fail(`${L} "${show(ph)}": even hammering counts as in rhythm`);
        const max = Math.max(...gaps), min = Math.min(...gaps);
        let t = 0;
        const wrong = [0, ...gaps.map((g) => (t += (g === max ? min : max) * beat))];
        if (inGroove(ph, wrong, beat)) fail(`${L} "${show(ph)}": long and short swapped counts as in rhythm`);
      }
    });
    if (lv.kind === 'echo' && !lv.grow) for (const t of on) if (!used.has(t)) fail(`${L} seed ${seed}: ${t} never sings`);
  }
  if (lv.kind === 'echo' && seen.size < (i ? 4 : 2)) fail(`${L}: always nearly the same (${seen.size})`);
  // harder than the level of the same kind before, or at least not easier by more than a step
  const key = lv.band ? 'band' : lv.kind;
  const need = lv.kind === 'tune' ? on.length : most;
  if (load[key] && need < load[key] * 0.8) fail(`${L}: easier (${need.toFixed(1)}) than before (${load[key].toFixed(1)})`);
  load[key] = Math.max(load[key] || 0, need);
  const r = makeRounds(lv, 1);
  const chords = lv.kind === 'tune' ? '   bass ' + bassLine(r, (t) => TOKENS[t].midi).bass.map((b) => NOTE[b.midi % 12]).join(' ') : '';
  console.log(`  ${String(i + 1).padStart(2)} ${lv.kind.padEnd(6)} [${on.join('')}] ${need.toFixed(1).padStart(5)}  ${r.map(show).join(' | ')}${chords}`);
});
// a mistake now and then still gives three stars, and nobody goes home with none
if (starsFor(2) !== 3 || starsFor(1000) !== 1) fail('stars');
console.log(bad ? `\n${bad} problem(s)` : `\nAll ${levels.length} levels are fine.`);
process.exit(bad ? 1 : 0);
