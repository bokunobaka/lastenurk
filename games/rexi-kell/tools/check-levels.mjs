// Checks the time words, the hands and every level over many random seeds: all 12 hours in steps of 15 minutes in both
// languages against tables written out by hand; the angles of the hands; turning the hands to any time; every level's times
// possible with its step, one right answer, the order tasks in the one order of the day.
import * as T from '../src/time.js';
import { ACTS, levels, makeRounds } from '../src/levels.js';
import { SCENES } from '../src/scenes.js';
import fs from 'node:fs';

const SEEDS = 400;
const seen = new Set();
const fail = (m) => !seen.has(m) && (seen.add(m), console.log(`  ✗ ${m}`));
const same = (what, got, want) => got !== want && fail(`${what}: "${got}", should be "${want}"`);
const i18n = fs.readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');

// ---------- the words ----------
const ET = `kell kaksteist|veerand üks|pool üks|kolmveerand üks
kell üks|veerand kaks|pool kaks|kolmveerand kaks
kell kaks|veerand kolm|pool kolm|kolmveerand kolm
kell kolm|veerand neli|pool neli|kolmveerand neli
kell neli|veerand viis|pool viis|kolmveerand viis
kell viis|veerand kuus|pool kuus|kolmveerand kuus
kell kuus|veerand seitse|pool seitse|kolmveerand seitse
kell seitse|veerand kaheksa|pool kaheksa|kolmveerand kaheksa
kell kaheksa|veerand üheksa|pool üheksa|kolmveerand üheksa
kell üheksa|veerand kümme|pool kümme|kolmveerand kümme
kell kümme|veerand üksteist|pool üksteist|kolmveerand üksteist
kell üksteist|veerand kaksteist|pool kaksteist|kolmveerand kaksteist`;
const EN = `twelve o’clock|quarter past twelve|half past twelve|quarter to one
one o’clock|quarter past one|half past one|quarter to two
two o’clock|quarter past two|half past two|quarter to three
three o’clock|quarter past three|half past three|quarter to four
four o’clock|quarter past four|half past four|quarter to five
five o’clock|quarter past five|half past five|quarter to six
six o’clock|quarter past six|half past six|quarter to seven
seven o’clock|quarter past seven|half past seven|quarter to eight
eight o’clock|quarter past eight|half past eight|quarter to nine
nine o’clock|quarter past nine|half past nine|quarter to ten
ten o’clock|quarter past ten|half past ten|quarter to eleven
eleven o’clock|quarter past eleven|half past eleven|quarter to twelve`;
for (const [lang, table] of [['et', ET], ['en', EN]])
  table.split('\n').forEach((row, h) =>
    row.split('|').forEach((want, q) => {
      for (const half of [0, 720]) same(`${lang} ${h}:${q * 15}`, T.timeWords(half + h * 60 + q * 15, lang), want);
    })
  );
same('et sentence', T.itIs(450, 'et'), 'Kell on pool kaheksa');
same('et sentence', T.itIs(1140, 'et'), 'Kell on seitse');
same('en sentence', T.itIs(450, 'en'), 'It is half past seven');
for (const [at, d] of [[0, '12:00'], [30, '12:30'], [435, '7:15'], [720, '12:00'], [780, '1:00'], [1425, '11:45']]) same(`digital ${at}`, T.digital(at), d);

// ---------- the hands ----------
for (const [s, h, m] of [['12:00', 0, 0], ['3:00', 90, 0], ['6:00', 180, 0], ['7:30', 225, 180], ['19:30', 225, 180], ['12:30', 15, 180], ['9:15', 277.5, 90], ['23:45', 352.5, 270], ['0:15', 7.5, 90]]) {
  same(`${s} hour hand`, T.hourAngle(T.parse(s)), h);
  same(`${s} minute hand`, T.minuteAngle(T.parse(s)), m);
}
for (let at = 0; at < 1440; at++) {
  // twelve turns of the minute hand while the hour hand makes one
  if (Math.abs(T.mod(T.hourAngle(at) * 12, 360) - T.minuteAngle(at)) > 1e-9) fail(`${T.digital(at)}: the hands do not agree`);
}
// from any time to any other by nextMove (hints and auto-play use it), in at most two turns that keep to the step
for (const step of [60, 30, 15])
  for (let a = 0; a < 720; a += step)
    for (let b = 0; b < 720; b += step) {
      let at = a, n = 0;
      for (let mv; (mv = T.nextMove(at, b)); n++) {
        if (n > 2) break;
        if (step === 60 && mv.hand === 'minute') fail('a full-hour level needs the minute hand');
        at = mv.hand === 'hour' ? T.snapHour(at + mv.by, T.mod(at, 60)) : T.snap(at + mv.by, step);
      }
      if (n > 2 || !T.sameFace(at, b)) fail(`cannot turn ${T.digital(a)} to ${T.digital(b)} (step ${step})`);
    }

// ---------- the levels ----------
const DAY = Object.keys(ACTS);
for (const id of DAY) if (!SCENES[id]) fail(`no picture for "${id}"`);
// a natural hour for every picture (from, to): breakfast is never in the evening
const WHEN = {
  wake: [360, 480], teeth: [420, 1260], breakfast: [420, 510], kinder: [480, 600], ball: [540, 1080], lunch: [690, 780], nap: [750, 870],
  puddles: [840, 1050], dinner: [1050, 1140], bath: [1110, 1200], story: [1140, 1260], bed: [1230, 1560],
};
let rounds = 0;
for (const lv of levels) {
  const at = `level ${lv.index + 1}`;
  if (lv.tip && !i18n.includes(`'${lv.tip}'`)) fail(`${at}: no text ${lv.tip}`);
  if (![60, 30, 15].includes(lv.step)) fail(`${at}: step ${lv.step}`);
  if (!i18n.includes(`'do.${lv.mode}'`)) fail(`${at}: mode ${lv.mode}`);
  rounds += lv.rounds.length;
  if (seen.size) continue;
  const firstRight = new Set();
  for (let s = 1; s <= SEEDS; s++) {
    const rs = makeRounds(lv, s * 577);
    rs.forEach((r, i) => {
      const w = `${at} round ${i + 1}`;
      const ok = (act, t, what) => {
        if (!ACTS[act]) return fail(`${w}: no "${act}"`);
        if (!Number.isInteger(t) || T.mod(t, lv.step)) fail(`${w}: ${what} ${T.digital(t)} is not possible in steps of ${lv.step}`);
        const [a, b] = WHEN[act];
        if (!(t >= a && t <= b) && !(t + 1440 >= a && t + 1440 <= b)) fail(`${w}: ${act} at ${t / 60} h`);
      };
      ok(r.act, r.at, 'time');
      if (T.mod(r.start, lv.step)) fail(`${w}: starts at ${T.digital(r.start)}`);
      if (i && (lv.mode === 'set' || lv.mode === 'later') && r.at <= rs[i - 1].at) fail(`${w}: the day goes backwards`);
      if (lv.mode === 'set' && T.sameFace(r.start, r.at)) fail(`${w}: already right`);
      if (lv.mode === 'later') {
        if (!(r.plus >= 1 && r.plus <= 3) || r.at - r.from !== r.plus * 60) fail(`${w}: +${r.plus}`);
        if (T.mod(r.start + r.plus * 60, 720) !== T.face(r.at)) fail(`${w}: wrong answer`);
      }
      if (lv.mode === 'find') {
        if (r.clocks.length !== 3 || new Set(r.clocks.map(T.face)).size !== 3) fail(`${w}: two clocks alike`);
        if (r.clocks.filter((c) => T.sameFace(c, r.at)).length !== 1 || r.clocks[r.answer] !== r.at) fail(`${w}: not one right clock`);
        for (const c of r.clocks) if (T.mod(c, lv.step)) fail(`${w}: a clock shows ${T.digital(c)}`);
        firstRight.add(r.answer);
      }
      if (lv.mode === 'pick') {
        // a card has the hour on it and is a day or a night picture: exactly one fits both the clock and the sky
        const fits = r.cards.filter((c) => T.sameFace(c.at, r.at) && T.isDay(c.at) === T.isDay(r.at));
        if (r.cards.length !== 3 || fits.length !== 1 || fits[0] !== r.cards[r.answer]) fail(`${w}: ${fits.length} pictures fit`);
        if (new Set(r.cards.map((c) => c.act)).size !== 3) fail(`${w}: the same picture twice`);
        // the twin: the same hands, but by day instead of by night
        if (!r.cards.some((c) => c !== fits[0] && T.sameFace(c.at, r.at))) fail(`${w}: no picture with the same hands`);
        r.cards.forEach((c) => ok(c.act, c.at, 'card'));
        firstRight.add(r.answer);
      }
      if (lv.mode === 'order') {
        if (r.slots.length !== 3 || r.cards.length !== 3 || !r.slots.every((c) => r.cards.includes(c))) fail(`${w}: cards`);
        if (r.cards.every((c, k) => c === r.slots[k])) fail(`${w}: already in order`);
        if (r.slots.filter((c) => ACTS[c.act]?.meal).length > 1) fail(`${w}: two meals look too much alike to put in order`);
        r.slots.forEach((c, k) => {
          ok(c.act, c.at, 'card');
          if (!ACTS[c.act]?.order) fail(`${w}: "${c.act}" can be at any time of the day`);
          if (k && (c.at - r.slots[k - 1].at < 60 || DAY.indexOf(c.act) <= DAY.indexOf(r.slots[k - 1].act))) fail(`${w}: not in the order of the day`);
        });
      }
    });
  }
  if ((lv.mode === 'find' || lv.mode === 'pick') && firstRight.size !== 3) fail(`${at}: the right answer is never in some place`);
}
console.log(seen.size ? `${seen.size} problem(s)` : `ok: ${levels.length} levels, ${rounds} rounds, 96 times in words`);
process.exit(seen.size ? 1 : 0);
