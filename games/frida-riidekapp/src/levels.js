// The 24 levels and how a level becomes rounds. No drawing here: tools/check-levels.mjs tests all of it.
import { ITEMS, COLOURS, PATTERNS, slotOf, fits, own, put, same, clears } from './wear.js';

// Places: `good` is what one wears there (one thing per slot), `bad` is what is clearly wrong there and why:
// hot = too warm, cold = too cold, wet = gets wet, silly = just funny. What is in neither list is never offered there.
export const PLACES = {
  rain: {
    good: ['raincoat', 'rainboots', 'rainhat', 'umbrella'],
    bad: { sandals: 'wet', slippers: 'wet', sunglasses: 'silly', swimsuit: 'cold', sunhat: 'wet', crown: 'wet', partyshoes: 'wet', teddy: 'wet', nightcap: 'wet', ring: 'silly', bucket: 'silly' },
  },
  snow: {
    good: ['wintercoat', 'winterhat', 'scarf', 'mittens', 'winterboots', 'snowpants'],
    bad: { swimsuit: 'cold', sandals: 'cold', sunhat: 'cold', shorts: 'cold', slippers: 'cold', sundress: 'cold', crown: 'cold', ring: 'silly', wings: 'silly', conehat: 'cold' },
  },
  beach: {
    good: ['swimsuit', 'sunhat', 'sunglasses', 'sandals', 'bucket', 'ring'],
    bad: { wintercoat: 'hot', winterhat: 'hot', mittens: 'hot', winterboots: 'hot', scarf: 'hot', snowpants: 'hot', sweater: 'hot', nightcap: 'silly', whisk: 'silly', rainboots: 'hot' },
  },
  bed: {
    good: ['pyjamas', 'slippers', 'nightcap', 'teddy'],
    bad: { rainboots: 'silly', helmet: 'silly', umbrella: 'silly', wintercoat: 'hot', winterboots: 'hot', backpack: 'silly', sunglasses: 'silly', mittens: 'hot', raincoat: 'silly', ring: 'silly', bucket: 'silly' },
  },
  ball: {
    good: ['ballgown', 'crown', 'partyshoes', 'necklace', 'wand'],
    bad: { rainboots: 'silly', helmet: 'silly', mittens: 'hot', snowpants: 'hot', raincoat: 'silly', rainhat: 'silly', winterboots: 'hot', pyjamas: 'silly', bucket: 'silly', ring: 'silly', nightcap: 'silly' },
  },
  kitchen: {
    good: ['apron', 'chefhat', 'whisk'],
    bad: { mittens: 'hot', wintercoat: 'hot', umbrella: 'silly', winterboots: 'hot', ring: 'silly', rainhat: 'silly', swimsuit: 'silly', wings: 'silly', scarf: 'hot', helmet: 'silly', bucket: 'silly' },
  },
  bike: {
    good: ['helmet', 'sneakers', 'backpack'],
    bad: { crown: 'silly', slippers: 'silly', ballgown: 'silly', nightcap: 'silly', ring: 'silly', pyjamas: 'silly', partyshoes: 'silly', chefhat: 'silly', teddy: 'silly', wings: 'silly', umbrella: 'silly' },
  },
  doctor: {
    good: ['doctorcoat', 'stethoscope', 'glasses'],
    bad: { winterboots: 'hot', swimsuit: 'silly', rainhat: 'silly', umbrella: 'silly', bucket: 'silly', wings: 'silly', helmet: 'silly', ring: 'silly', mittens: 'hot', nightcap: 'silly' },
  },
  hero: {
    good: ['cape', 'mask', 'rainboots'],
    bad: { slippers: 'silly', nightcap: 'silly', whisk: 'silly', umbrella: 'silly', chefhat: 'silly', ring: 'silly', teddy: 'silly', pyjamas: 'silly', apron: 'silly' },
  },
  room: { good: [], bad: {} },
};

// What has to be on before something else: [thing, before, …]
export const FIRST = {
  winterboots: ['tights', 'socks', 'snowpants', 'trousers'], rainboots: ['tights', 'socks', 'trousers'], sneakers: ['tights', 'socks', 'trousers'],
  trousers: ['tights'], snowpants: ['tights'], skirt: ['tights'], partyshoes: ['tights', 'socks'],
  wintercoat: ['sweater', 'tshirt'], raincoat: ['sweater', 'tshirt'], doctorcoat: ['sweater', 'tshirt'], apron: ['sweater', 'tshirt'],
  backpack: ['wintercoat', 'raincoat', 'sweater', 'tshirt'], mittens: ['wintercoat', 'winterboots', 'snowpants', 'winterhat', 'raincoat', 'rainboots'],
};
// the thing of the list that has to go on before `id`, if any is still missing
export const missingFirst = (id, waiting) => (FIRST[id] || []).find((x) => waiting.includes(x));

// kinds of rounds, as words: who kind …
//   "f place rain raincoat,rainboots +2"   what to wear there; +2 wrong things on the rack
//   "f order room socks,trousers,sneakers"  everything goes on, the right way round
//   "f copy tshirt,skirt +2 colour"         the same as on the photo; the others differ in colour | pattern | thing | mix
//   "f memory …"                            the photo turns away after a while (it can be looked at again)
//   "f pair socks 4 pattern"                one is on: find the other among 4
//   "f rule dots 3 +3"                      everything with dots (or of a colour): 3 right ones, 3 others
const RAW = [
  { tip: 'tip.first', rounds: ['f place rain raincoat,rainboots +1', 'f place beach swimsuit,sunhat +1', 'f place snow wintercoat,winterhat +1'] },
  { tip: 'tip.copy', rounds: ['f copy tshirt,skirt +1 colour', 'f copy sundress,bow +2 colour', 'f copy sweater,trousers,cap +2 colour'] },
  { tip: 'tip.rex', rounds: ['r place rain rainboots,umbrella +2', 'r place bed pyjamas,teddy +2', 'r place beach sunhat,ring +2'] },
  { tip: 'tip.pair', rounds: ['f pair socks 3 colour', 'f pair rainboots 3 colour', 'f pair mittens 4 colour'] },
  { tip: 'tip.order', rounds: ['f order room socks,sneakers', 'f order rain sweater,raincoat', 'f order room socks,trousers,sneakers'] },
  { rounds: ['f place ball ballgown,crown,partyshoes +2', 'r place kitchen apron,chefhat,whisk +2', 'f place bed pyjamas,slippers,teddy +3'] },
  { tip: 'tip.rule', rounds: ['f rule red 2 +2', 'r rule blue 2 +3', 'f rule yellow 3 +3'] },
  { tip: 'tip.pattern', rounds: ['f copy tshirt,shorts +2 pattern', 'f copy sweater,skirt,winterhat +3 pattern', 'r copy sweater,scarf +3 pattern'] },
  { rounds: ['f place snow wintercoat,scarf,mittens,winterboots +2', 'r place bike helmet,sneakers,backpack +3', 'f place rain raincoat,rainhat,rainboots,umbrella +2'] },
  { tip: 'tip.pair2', rounds: ['f pair socks 4 pattern', 'f pair mittens 4 pattern', 'f pair rainboots 5 mix'] },
  { tip: 'tip.rule2', rounds: ['f rule dots 3 +3', 'r rule stripes 2 +3', 'f rule hearts 3 +3'] },
  { rounds: ['f order snow tights,snowpants,winterboots', 'f order snow sweater,wintercoat,mittens', 'f order rain tights,skirt,sweater,rainboots'] },
  { tip: 'tip.memory', rounds: ['f memory tshirt,skirt +1 colour', 'r memory cap,scarf +1 colour', 'f memory sundress,bow +2 colour'] },
  { rounds: ['r place doctor doctorcoat,stethoscope,glasses +3', 'f place beach swimsuit,sunhat,sunglasses,bucket +3', 'r place hero cape,mask,rainboots +3'] },
  { tip: 'tip.mix', rounds: ['f copy sweater,shorts,sneakers +3 thing', 'r copy tshirt,sunhat,sunglasses +3 mix', 'f copy ballgown,crown,necklace +3 mix'] },
  { rounds: ['f pair sneakers 5 pattern', 'f pair socks 6 mix', 'f pair winterboots 6 mix'] },
  { rounds: ['f place kitchen apron,chefhat,whisk +4', 'r place snow wintercoat,winterhat,scarf,winterboots +4', 'f place bike helmet,sneakers,backpack +4'] },
  { rounds: ['f rule stars 4 +4', 'r rule purple 3 +4', 'f rule stripes 4 +4'] },
  { rounds: ['f order snow tights,sweater,snowpants,wintercoat,winterboots', 'r order snow sweater,wintercoat,winterboots,mittens', 'f order bike socks,trousers,tshirt,sneakers,backpack'] },
  { rounds: ['f memory sweater,trousers +2 colour', 'r memory tshirt,cap,scarf +2 mix', 'f memory tshirt,skirt,sneakers +2 mix'] },
  { rounds: ['f copy sweater,skirt,winterhat,scarf +4 pattern', 'r copy raincoat,rainhat,rainboots,umbrella +4 colour', 'f copy tshirt,shorts,cap,sneakers +4 mix'] },
  { tip: 'tip.four', rounds: ['f place snow wintercoat,winterhat,scarf,mittens,winterboots +3', 'f place beach swimsuit,sunhat,sunglasses,sandals,bucket +3', 'f place ball ballgown,crown,partyshoes,necklace,wand +3'] },
  { rounds: ['f memory sundress,sunhat,sandals +2 mix', 'r memory sweater,winterhat,scarf +3 pattern', 'f memory ballgown,crown,wand +3 mix'] },
  { tip: 'tip.final', rounds: ['f order snow tights,sweater,snowpants,winterhat,wintercoat,winterboots,mittens', 'f rule hearts 4 +4', 'r place hero cape,mask,rainboots +5', 'f copy ballgown,crown,necklace,wings,wand +4 mix'] },
];
export const levels = RAW.map((l, index) => ({ ...l, index }));

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ASK = Object.keys(COLOURS).filter((c) => c !== 'white'); // the colours that get asked about
const PATS = PATTERNS.slice(1);
// patterns are too small to tell on these, and some must keep their look
export const NO_PATTERN = ['crown', 'necklace', 'wand', 'glasses', 'sunglasses', 'mask', 'sandals', 'wreath', 'stethoscope', 'teddy', 'whisk', 'chefhat', 'doctorcoat', 'helmet', 'partyshoes', 'wings', 'cape'];
export const patterned = (id) => !NO_PATTERN.includes(id);
const key = (v) => `${v.id}/${v.c}/${v.p}`;

export function parse(s) {
  const w = s.split(' '), r = { who: w[0] === 'f' ? 'frida' : 'rex', kind: w[1] };
  if (r.kind === 'place' || r.kind === 'order') Object.assign(r, { place: w[2], ids: w[3].split(','), extra: Number(w[4] || 0) });
  else if (r.kind === 'pair') Object.assign(r, { place: 'room', ids: [w[2]], count: Number(w[3]), by: w[4] });
  else if (r.kind === 'rule') Object.assign(r, { place: 'room', rule: w[2], count: Number(w[3]), extra: Number(w[4]) });
  else Object.assign(r, { place: 'room', ids: w[2].split(','), extra: Number(w[3]), by: w[4] });
  return r;
}

// want: the things that must go on; rack: everything offered; look: what is on already; result: how it looks when done
export function makeRounds(lv, seed) {
  const rand = rng(seed * 31 + lv.index * 977 + 7);
  let COLS = ASK;
  const any = (l) => l[Math.floor(rand() * l.length)];
  const mixed = (l) => {
    const a = [...l];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // the same thing, looking different
  const change = (v, by) => {
    const how = by === 'mix' ? any(['colour', 'pattern', 'thing']) : by;
    if (how === 'thing') {
      const others = Object.keys(ITEMS).filter((id) => id !== v.id && ITEMS[id].slot === ITEMS[v.id].slot && !ITEMS[id].fixed && !TWINS.some((t) => t.includes(id) && t.includes(v.id)));
      if (others.length) return { id: any(others), c: v.c, p: 'plain' };
    }
    if (how === 'pattern' && patterned(v.id)) return { ...v, p: any((v.p === 'plain' ? PATS : PATTERNS).filter((p) => p !== v.p)) };
    return { ...v, c: any(COLS.filter((c) => c !== v.c && !NEAR.some((n) => n.includes(c) && n.includes(v.c)))) };
  };
  return lv.rounds.map((text) => {
    const r = parse(text), { who, kind } = r;
    COLS = who === 'rex' ? ASK.filter((c) => c !== 'green') : ASK; // green cannot be seen on Rex
    let look = {}, want, rack;
    const basic = who === 'frida' ? { top: { id: 'tshirt', c: any(['green', 'yellow', 'pink']), p: 'plain' }, bottom: { id: 'trousers', c: any(['blue', 'purple']), p: 'plain' }, legs: own('socks') } : {};
    if (kind === 'place') {
      want = r.ids.map(own);
      look = basic;
      rack = [...want, ...mixed(Object.keys(PLACES[r.place].bad).filter((id) => fits(who, id))).slice(0, r.extra).map(own)];
    } else if (kind === 'order') {
      want = r.ids.map(own);
      rack = [...want];
      look = { ...basic };
      for (const v of want) delete look[slotOf(v)];
    } else if (kind === 'pair') {
      const v = { id: r.ids[0], c: any(COLS), p: r.by === 'colour' ? 'plain' : any(PATS) };
      want = [v];
      look = basic;
      delete look[slotOf(v)];
      if (slotOf(v) === 'legs') look.bottom = { id: 'shorts', c: look.bottom.c, p: 'plain' };
      rack = [v];
      for (let tries = 0; rack.length < r.count && tries < 400; tries++) {
        const o = change(v, r.by === 'mix' ? any(['colour', 'pattern']) : r.by);
        if (!rack.some((x) => same(x, o))) rack.push(o);
      }
    } else if (kind === 'rule') {
      const pat = PATTERNS.includes(r.rule);
      const pool = mixed(Object.keys(ITEMS).filter((id) => fits(who, id) && !ITEMS[id].fixed && (pat ? patterned(id) : true) && !['wreath', 'necklace', 'glasses', 'umbrella', 'ring', 'ballgown'].includes(id)));
      want = [];
      let l = {};
      const left = [];
      for (const id of pool) {
        const s = ITEMS[id].slot;
        const clash = want.some((v) => slotOf(v) === s || clears(s, id).includes(slotOf(v)) || clears(slotOf(v), v.id).includes(s));
        if (want.length < r.count && !clash) want.push(pat ? { id, c: any(COLS), p: r.rule } : { id, c: r.rule, p: 'plain' });
        else left.push(id);
      }
      for (const v of want) l = put(l, v);
      const others = left.slice(0, r.extra).map((id) =>
        pat ? { id, c: any(COLS), p: any(PATTERNS.filter((p) => p !== r.rule)) } : { id, c: any(COLS.filter((c) => c !== r.rule && !NEAR.some((n) => n.includes(c) && n.includes(r.rule)))), p: 'plain' }
      );
      rack = [...want, ...others];
      look = {};
    } else {
      // copy, memory: no two things of the outfit in the same colour, so that every one can be told by it
      const cols = mixed(COLS);
      want = r.ids.map((id, i) => ({ id, c: cols[i], p: patterned(id) && (r.by === 'pattern' || (r.by === 'mix' && rand() < 0.5)) ? any(PATS) : 'plain' }));
      rack = [...want];
      const order = mixed(want);
      for (let i = 0, tries = 0; rack.length < want.length + r.extra && tries < 400; i++, tries++) {
        const o = change(order[i % order.length], r.by);
        if (fits(who, o.id) && !rack.some((x) => key(x) === key(o))) rack.push(o);
      }
      look = {};
    }
    let result = look;
    for (const v of want) result = put(result, v);
    return { ...r, text, want, rack: mixed(rack), look, result };
  });
}
// colours and things too alike to be told apart on a small picture
export const NEAR = [['red', 'pink'], ['red', 'orange'], ['orange', 'yellow'], ['blue', 'purple']];
export const TWINS = [['rainboots', 'winterboots'], ['trousers', 'snowpants'], ['tshirt', 'sweater'], ['raincoat', 'wintercoat'], ['glasses', 'sunglasses'], ['socks', 'tights'], ['ballgown', 'sundress'], ['partyshoes', 'slippers']];

export const starsFor = (slips) => (slips <= 2 ? 3 : slips <= 6 ? 2 : 1);
