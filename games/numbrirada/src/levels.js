// The levels. Numbers are the same in both languages, so a level is one list for both.
//
// items   numbers to trace, one after another: '123' (one digit each) or ['0', '10', '17']
//         (a number of two digits is traced digit by digit). What comes after a number:
//           count: true  the number's things appear and the child taps each one to count it (1–9)
//           0            an empty plate: nothing
//           10–20        ten-frames: one full ten and the rest
//           otherwise    that many things on Krooks's card
// seq     missing numbers instead: '3 _ 5 6' shows the row on the card and traces the missing one
// dots    dot-to-dot pictures (ids in src/dots.js): join 1 → 2 → … → back to 1
// guide   false = no dotted road: only the start dot (a dot-to-dot then shows the dots and their numbers)
// rocket  a countdown: the rocket on the card takes off at 0
// tip     what the grown-up sees when the level starts (src/i18n.js)
import { THINGS } from './art.js';
import { DOTS, strokesOfDots } from './dots.js';

const LEVELS = [
  { items: '123', count: true, tip: 'tip.first' },
  { items: '45', count: true, tip: 'tip.count' },
  { items: '67', count: true },
  { items: '89', count: true },
  { items: ['0', '10'], tip: 'tip.zero' },
  { dots: ['maja'], tip: 'tip.dots' },
  { items: '352', count: true, tip: 'tip.mix' },
  { dots: ['kroon'] },
  { items: '796', count: true },
  { seq: ['1 2 _ 4', '3 _ 5 6', '6 7 8 _'], tip: 'tip.missing' },
  { dots: ['paat'] },
  { dots: ['täht'] },
  { items: ['11', '12', '13'], tip: 'tip.teens' },
  { items: ['14', '15', '16'] },
  { dots: ['kala'], guide: false, tip: 'tip.nodots' },
  { items: ['17', '18', '19', '20'], tip: 'tip.twenty' },
  { seq: ['5 4 _ 2', '9 _ 7 6', '_ 2 3 4'], tip: 'tip.back' },
  { dots: ['rakett'], guide: false },
  { items: '258', guide: false, tip: 'tip.free' },
  { dots: ['kass', 'süda'], guide: false },
  { seq: ['10 11 _ 13', '15 _ 17', '18 19 _'], tip: 'tip.missing2' },
  { dots: ['dino'], guide: false, tip: 'tip.big' },
  { dots: ['stella'], guide: false, tip: 'tip.twentyDots' },
  { items: '543210', rocket: true, tip: 'tip.rocket' },
];

export const levels = LEVELS.map((def, index) => ({ guide: true, ...def, index }));
export const tipOf = (lv) => lv.tip || null;

export function rng(seed) {
  let s = (Math.abs(Math.floor(seed)) % 233280) || 1;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

// a missing-number row: { row: ['3', null, '5'], answer: '4' }
export function parseSeq(s) {
  const row = s.split(' ').map((v) => (v === '_' ? null : v));
  const k = row.indexOf(null);
  const nums = row.map(Number);
  // the step is the same all along the row: +1 or −1
  const a = row.findIndex((v, i) => v !== null && row[i + 1] != null && i + 1 !== k);
  const step = a >= 0 ? nums[a + 1] - nums[a] : 1;
  const answer = k > 0 ? nums[k - 1] + step : nums[1] - step;
  return { row, answer: String(answer), step };
}

// what a level traces: [{ kind, text, letters, after, ... }]
//   kind     'num' (digits) or 'dots' (a dot-to-dot picture: strokes, id)
//   letters  the digits traced one by one ('dots': one '•')
//   after    what comes after it: 'count' | 'zero' | 'ten' | 'pics' | 'seq' | 'rocket' | 'dots'
//   thing    the picture that is counted (an id in PICS)
export function makeItems(lv, lang, seed = 1) {
  const R = rng(seed);
  const pool = [...THINGS];
  const thing = () => pool.splice(Math.floor(R() * pool.length), 1)[0] || 'täht';
  if (lv.dots) return lv.dots.map((id) => ({ kind: 'dots', id, text: DOTS[id].word[lang === 'en' ? 1 : 0], letters: ['•'], strokes: strokesOfDots(id), after: 'dots' }));
  if (lv.seq)
    return lv.seq.map((s) => {
      const { row, answer } = parseSeq(s);
      return { kind: 'num', text: answer, letters: [...answer], row, after: 'seq' };
    });
  const list = Array.isArray(lv.items) ? lv.items : [...lv.items];
  return list.map((text) => {
    const n = Number(text);
    const after = lv.rocket ? 'rocket' : n === 0 ? 'zero' : n >= 10 ? 'ten' : lv.count ? 'count' : 'pics';
    return { kind: 'num', text, letters: [...text], n, after, thing: n >= 1 && n <= 10 ? thing() : null };
  });
}
