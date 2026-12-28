// Rex's day and the levels. Times are on the 24-hour clock ("19:00" = seven in the evening), so the game knows
// whether it is morning or night; the child always sees the ordinary face and the numbers 1–12.
//
// mode  set    turn the hands to the time on the card (rounds: "what Rex does" + time, going on through the day)
//       later  the clock shows a time; turn it on by so many hours (rounds: what, time now, +hours)
//       find   a time in numbers; tap the clock that shows it (two wrong clocks are made from the seed)
//       pick   the clock and the sky show a time; tap the picture that belongs to it (the first one is right)
//       order  put three pictures in the order of the day
// cue   what the card shows: clock (a small clock to copy) | kell ("kell 7") | digital ("7:30") | later ("+1")
// step  minutes the hands go by: 60 (only the hour hand turns), 30 or 15
// tip   what the grown-up sees when the level starts (src/i18n.js)
import { parse, mod } from './time.js';

// The day in its natural order: every picture in src/scenes.js. `order`: may be used in "put in order" (the others could
// be at several times of the day: Rex brushes his teeth twice, plays ball whenever he can, and dinner looks like lunch).
export const ACTS = {
  wake: { et: 'Rex ärkab üles!', en: 'Rex wakes up!', order: 1 },
  teeth: { et: 'Rex peseb hambaid!', en: 'Rex brushes his teeth!' },
  breakfast: { et: 'Rex sööb hommikust!', en: 'Rex eats breakfast!', order: 1, meal: 1 },
  kinder: { et: 'Rex läheb lasteaeda!', en: 'Rex goes to kindergarten!', order: 1 },
  ball: { et: 'Rex ja Tipi mängivad palli!', en: 'Rex and Tipi play ball!' },
  lunch: { et: 'Rex sööb lõunat!', en: 'Rex eats lunch!', order: 1, meal: 1 },
  nap: { et: 'Rex magab lõunaund!', en: 'Rex takes a nap!', order: 1 },
  puddles: { et: 'Rex hüppab lompi!', en: 'Rex jumps in a puddle!', order: 1 },
  dinner: { et: 'Rex sööb õhtust!', en: 'Rex eats dinner!', meal: 1 },
  bath: { et: 'Rex käib vannis!', en: 'Rex has a bath!', order: 1 },
  story: { et: 'Rex loeb unejuttu!', en: 'Rex reads a bedtime story!', order: 1 },
  bed: { et: 'Rex magab. Head ööd!', en: 'Rex is asleep. Good night!', order: 1 },
};

const LEVELS = [
  // full hours: only the hour hand turns
  { mode: 'set', cue: 'clock', rounds: ['wake 7:00', 'breakfast 8:00', 'kinder 9:00', 'ball 10:00'], tip: 'tip.first' },
  { mode: 'set', cue: 'clock', rounds: ['lunch 12:00', 'nap 13:00', 'puddles 15:00', 'ball 17:00'] },
  { mode: 'set', cue: 'clock', rounds: ['dinner 18:00', 'bath 19:00', 'story 20:00', 'bed 21:00'] },
  { mode: 'pick', rounds: ['wake 7:00 bath 19:00 lunch 12:00', 'story 20:00 breakfast 8:00 nap 13:00', 'kinder 9:00 bed 21:00 puddles 15:00', 'bed 21:00 kinder 9:00 lunch 12:00'], tip: 'tip.pick' },
  { mode: 'set', cue: 'kell', rounds: ['wake 7:00', 'teeth 8:00', 'kinder 9:00', 'lunch 12:00'], tip: 'tip.kell' },
  { mode: 'order', rounds: ['wake 7:00 lunch 12:00 bed 21:00', 'breakfast 8:00 puddles 15:00 story 20:00', 'kinder 9:00 nap 13:00 bath 19:00'], tip: 'tip.order' },
  { mode: 'set', cue: 'kell', rounds: ['nap 13:00', 'puddles 16:00', 'dinner 18:00', 'story 20:00', 'bed 22:00'] },
  { mode: 'find', cue: 'kell', rounds: ['kinder 9:00', 'lunch 12:00', 'puddles 15:00', 'bath 19:00'], tip: 'tip.find' },
  { mode: 'set', cue: 'digital', rounds: ['wake 6:00', 'breakfast 8:00', 'ball 11:00', 'nap 14:00', 'ball 17:00'], tip: 'tip.digital' },
  { mode: 'later', cue: 'later', rounds: ['breakfast 7:00 +1', 'kinder 8:00 +1', 'nap 12:00 +1', 'story 19:00 +1'], tip: 'tip.later' },
  { mode: 'pick', rounds: ['bath 19:00 wake 7:00 dinner 18:00', 'breakfast 8:00 story 20:00 kinder 9:00', 'bed 22:00 ball 10:00 lunch 12:00', 'lunch 12:00 bed 0:00 nap 13:00', 'bed 1:00 nap 13:00 breakfast 8:00'] },
  { mode: 'later', cue: 'later', rounds: ['ball 9:00 +2', 'lunch 11:00 +1', 'puddles 13:00 +2', 'dinner 15:00 +3', 'bed 19:00 +2'], tip: 'tip.later2' },
  { mode: 'order', rounds: ['wake 7:00 breakfast 8:00 kinder 9:00', 'lunch 12:00 nap 13:00 puddles 15:00', 'bath 19:00 story 20:00 bed 21:00'], tip: 'tip.order2' },
  { mode: 'set', cue: 'digital', rounds: ['wake 7:00', 'kinder 9:00', 'lunch 12:00', 'puddles 16:00', 'bath 19:00', 'bed 21:00'], tip: 'tip.day' },
  // half hours: the minute hand turns too and carries the hour hand along
  { mode: 'set', cue: 'clock', step: 30, rounds: ['wake 6:30', 'teeth 7:00', 'breakfast 7:30', 'kinder 8:30'], tip: 'tip.half' },
  { mode: 'set', cue: 'clock', step: 30, rounds: ['lunch 12:30', 'nap 13:30', 'puddles 15:30', 'ball 16:30', 'dinner 18:00'], tip: 'tip.half2' },
  { mode: 'find', cue: 'digital', step: 30, rounds: ['breakfast 7:30', 'ball 10:30', 'lunch 12:00', 'puddles 16:30', 'story 20:30'], tip: 'tip.half3' },
  { mode: 'set', cue: 'digital', step: 30, rounds: ['wake 7:30', 'breakfast 8:00', 'kinder 9:30', 'lunch 12:30', 'nap 13:30'] },
  { mode: 'pick', step: 30, rounds: ['story 19:30 breakfast 7:30 bath 19:00', 'breakfast 7:30 story 19:30 wake 7:00', 'bed 21:30 kinder 9:30 dinner 18:30', 'nap 13:30 bed 1:30 puddles 15:30'] },
  { mode: 'later', cue: 'later', step: 30, rounds: ['breakfast 6:30 +1', 'kinder 7:30 +1', 'nap 12:30 +1', 'dinner 16:30 +2', 'bed 20:30 +1'], tip: 'tip.later3' },
  { mode: 'set', cue: 'digital', step: 30, rounds: ['dinner 18:30', 'bath 19:00', 'teeth 19:30', 'story 20:30', 'bed 21:30'] },
  // quarters
  { mode: 'set', cue: 'clock', step: 15, rounds: ['wake 7:15', 'teeth 7:30', 'breakfast 8:15', 'kinder 9:15'], tip: 'tip.quarter' },
  { mode: 'set', cue: 'clock', step: 15, rounds: ['lunch 11:45', 'nap 12:45', 'puddles 15:00', 'dinner 17:45'], tip: 'tip.quarter3' },
  { mode: 'find', cue: 'digital', step: 15, rounds: ['teeth 7:15', 'kinder 8:45', 'lunch 12:15', 'bath 18:45', 'bed 21:15'] },
  { mode: 'set', cue: 'digital', step: 15, rounds: ['wake 7:00', 'breakfast 7:30', 'kinder 8:45', 'lunch 12:15', 'puddles 16:00', 'bath 19:30', 'bed 20:45'], tip: 'tip.final' },
];

export const levels = LEVELS.map((def, index) => ({ step: 60, cue: 'clock', ...def, index }));

export function rng(seed) {
  let s = Math.abs(Math.floor(seed)) % 233280 || 1;
  const next = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 3; i++) next();
  return next;
}
function shuffle(a, R) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// "wake 7:00 lunch 12:00" -> [{ act, at }, …]
function pairs(s) {
  const w = s.split(' '), out = [];
  for (let i = 0; i < w.length; i += 2) out.push({ act: w[i], at: parse(w[i + 1]) });
  return out;
}

// the wrong clocks beside the right one: with full hours others not far away, else the same hour with other minutes and the
// hours next to it; never two alike
function wrongClocks(at, step, R) {
  const near = step === 60 ? [60, -60, 120, -120, 180, -180] : step === 30 ? [30, -30, 60, -60] : [15, -15, 30, 60, -60];
  return shuffle(near, R).slice(0, 2).map((d) => mod(at + d, 1440));
}

// the rounds of a level. Every round has `act`, `at` (the right time) and `start` (what the clock shows at first); also
//   later: from, plus    find: clocks [times], answer    pick: cards [{ act, at }], answer    order: cards (shuffled), slots (in order)
export function makeRounds(lv, seed) {
  const R = rng(seed);
  let before = null;
  return lv.rounds.map((s) => {
    if (lv.mode === 'later') {
      const [act, now, plus] = s.split(' ');
      const from = parse(now), hours = Number(plus);
      return { act, from, plus: hours, start: from, at: from + hours * 60 };
    }
    const list = pairs(s), { act, at } = list[0];
    if (lv.mode === 'set') {
      // the hands stay where the round before left them; the first time they are one to three hours behind
      const start = before ?? mod(at - 60 * (1 + Math.floor(R() * 3)), 1440);
      before = at;
      return { act, at, start };
    }
    if (lv.mode === 'find') {
      const clocks = shuffle([at, ...wrongClocks(at, lv.step, R)], R);
      return { act, at, start: at, clocks, answer: clocks.indexOf(at) };
    }
    if (lv.mode === 'pick') {
      const cards = shuffle([...list], R);
      return { act, at, start: at, cards, answer: cards.indexOf(list[0]) };
    }
    let cards = [...list];
    while (cards.every((c, i) => c === list[i])) cards = shuffle([...list], R);
    return { act, at, start: at, cards, slots: list };
  });
}
