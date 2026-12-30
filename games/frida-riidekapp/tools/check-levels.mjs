// Checks every level over many seeds: every wanted thing is on the rack exactly once and can be worn together with the others,
// the wrong things are really wrong and can be told apart, and dressing in order never gets stuck.   node tools/check-levels.mjs
import { levels, makeRounds, PLACES, FIRST, missingFirst, NEAR, patterned } from '../src/levels.js';
import { ITEMS, COLOURS, PATTERNS, SLOTS, SHELVES, slotOf, fits, put, same, own } from '../src/wear.js';
import { DRAW, draw } from '../src/clothes.js';
import { doll } from '../src/dolls.js';
import { scene, PLACE_IDS } from '../src/places.js';

const errors = new Set();
const bad = (m) => errors.add(m);
const SEEDS = 400;

// the things: a drawing for each, on a shelf, a colour that exists; every look can be drawn
for (const [id, it] of Object.entries(ITEMS)) {
  if (!DRAW[id]) bad(`${id}: no drawing`);
  if (!COLOURS[it.c]) bad(`${id}: colour ${it.c}`);
  if (!SLOTS.includes(it.slot)) bad(`${id}: slot ${it.slot}`);
  if (SHELVES.filter(([, l]) => l.includes(id)).length !== 1) bad(`${id}: must be on one shelf`);
  if (!it.name[0] || !it.name[1]) bad(`${id}: name`);
  if (it.who.includes('r')) {
    const p = draw(own(id));
    if (!['rBody', 'rCoat', 'rFoot', 'rFace', 'rBack', 'hat', 'neck', 'held', 'waist', 'hand'].some((k) => p[k])) bad(`${id}: nothing to see on Rex`);
  }
  for (const who of ['frida', 'rex']) for (const c of Object.keys(COLOURS)) for (const p of PATTERNS) if (/undefined|NaN/.test(doll(who, { [it.slot]: { id, c, p } }))) bad(`${id}: broken drawing on ${who}`);
}
for (const id of Object.keys(DRAW)) if (!ITEMS[id]) bad(`${id}: drawn but not listed`);
for (const [id, p] of Object.entries(PLACES)) {
  if (!PLACE_IDS.includes(id)) bad(`place ${id}: no picture`);
  for (const x of [...p.good, ...Object.keys(p.bad)]) if (!ITEMS[x]) bad(`place ${id}: unknown ${x}`);
  for (const x of p.good) if (p.bad[x]) bad(`place ${id}: ${x} is both good and bad`);
  if (/undefined|NaN/.test(Object.values(scene(id, 700, 440, 60)).join(''))) bad(`place ${id}: broken picture`);
}
for (const [id, l] of Object.entries(FIRST)) for (const x of [id, ...l]) if (!ITEMS[x]) bad(`FIRST: unknown ${x}`);

if (levels.length !== 24) bad(`${levels.length} levels`);
let rounds = 0;
for (const lv of levels)
  for (let seed = 0; seed < SEEDS; seed++)
    makeRounds(lv, seed).forEach((r, k) => {
      rounds++;
      const say = (m) => bad(`level ${lv.index + 1}.${k + 1} (${r.text}): ${m}`);
      const { who, kind, want, rack, look, result } = r;
      for (const v of [...want, ...rack]) {
        if (!fits(who, v.id)) say(`${v.id} does not fit ${who}`);
        if (!COLOURS[v.c] || !PATTERNS.includes(v.p)) say(`strange look ${JSON.stringify(v)}`);
        if (who === 'rex' && v.c === 'green') say(`${v.id} green on green Rex`);
        if (v.p !== 'plain' && (ITEMS[v.id].fixed || !patterned(v.id))) say(`${v.id} cannot have a pattern`);
      }
      if (rack.length > 9) say(`${rack.length} things on the rack`);
      rack.forEach((a, i) => rack.forEach((b, j) => j > i && same(a, b) && say(`${a.id} twice`)));
      for (const v of want) if (!rack.some((x) => same(x, v))) say(`${v.id} is not on the rack`);
      // worn together, in any order
      for (const v of want) if (!same(result[slotOf(v)], v)) say(`${v.id} falls off again`);
      let back = look;
      for (const v of [...want].reverse()) back = put(back, v);
      for (const v of want) if (!same(back[slotOf(v)], v)) say(`${v.id} falls off the other way round`);
      const wrong = rack.filter((x) => !want.some((v) => same(v, x)));
      const expected = kind === 'order' ? 0 : kind === 'pair' ? r.count - 1 : r.extra;
      if (wrong.length !== expected) say(`${wrong.length} wrong things instead of ${expected}`);
      if (kind === 'place') {
        for (const v of want) if (!PLACES[r.place].good.includes(v.id)) say(`${v.id} is not for ${r.place}`);
        for (const v of wrong) if (!PLACES[r.place].bad[v.id]) say(`${v.id} is not clearly wrong`);
      }
      if (kind === 'rule') {
        const has = (v) => (PATTERNS.includes(r.rule) ? v.p === r.rule : v.c === r.rule);
        if (want.length !== r.count) say(`${want.length} right things instead of ${r.count}`);
        for (const v of want) if (!has(v)) say(`${v.id} does not follow the rule`);
        for (const v of wrong) if (has(v)) say(`${v.id} follows the rule too`);
      }
      if (['copy', 'memory', 'pair'].includes(kind))
        for (const a of wrong)
          for (const b of want)
            if (a.id === b.id && a.p === b.p && NEAR.some((n) => n.includes(a.c) && n.includes(b.c))) say(`${a.id}: ${a.c} and ${b.c} are too alike`);
      if (kind === 'order') {
        // always something that can go on now
        let waiting = want.map((v) => v.id);
        while (waiting.length) {
          const next = waiting.find((id) => !missingFirst(id, waiting));
          if (!next) return say(`stuck with ${waiting}`);
          waiting = waiting.filter((x) => x !== next);
        }
        if (!want.some((v) => missingFirst(v.id, want.map((x) => x.id)))) say('any order is right');
      }
    });
if (errors.size) {
  console.log([...errors].slice(0, 40).join('\n'));
  console.log(`${errors.size} problems`);
  process.exit(1);
}
console.log(`ok: ${levels.length} levels, ${Object.keys(ITEMS).length} things to wear, ${rounds} rounds over ${SEEDS} seeds`);
