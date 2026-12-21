// Checks every level of Leia paar:
// - every card's face exists: pictures in src/art.js, colours, dots 1…9, letters in pairs (big + small)
// - no pair twice in a level's set, and no two pairs that look alike (the same face on two pairs)
// - the set has at least n pairs; every deal has 2n cards, each pair exactly twice, all faces in it different
//   except the two halves of a same-picture pair
// - the cards fit: on a small phone held upright and a tablet held sideways, no card is smaller than MIN px
// - the star limits are sane: 3 stars needs at least n turns, a child with a perfect memory gets 3 stars
//   in almost every game, one who remembers about a third of what they saw still gets 2 stars most of the time
import { levels, deal, limits, starsFor, rng } from '../src/levels.js';
import { place } from '../src/grid.js';
import { PICS, COLOURS, MAX_DOTS } from '../src/art.js';

let bad = 0;
const fail = (msg) => {
  bad++;
  console.log(`  ✗ ${msg}`);
};
const KINDS = ['same', 'shadow', 'baby', 'colour', 'food', 'dots', 'letters'];
const key = (f) => JSON.stringify(f);

function checkFace(f, where) {
  if (f.pic !== undefined) {
    if (!PICS[f.pic]) fail(`${where}: no picture "${f.pic}"`);
  } else if (f.colour !== undefined) {
    if (!COLOURS[f.colour]) fail(`${where}: no colour "${f.colour}"`);
  } else if (f.dots !== undefined || f.num !== undefined) {
    const n = f.dots ?? f.num;
    if (!(Number.isInteger(n) && n >= 1 && n <= MAX_DOTS)) fail(`${where}: ${n} dots`);
  } else if (f.text !== undefined) {
    if (typeof f.text !== 'string' || !f.text.length) fail(`${where}: no letter`);
  } else fail(`${where}: a card that shows nothing ${key(f)}`);
}

// a player who remembers each card they see with probability mem; returns the turns it took
function play(cards, mem, rnd) {
  const open = new Set(), known = new Map();
  let turns = 0;
  const closed = () => cards.map((_, i) => i).filter((i) => !open.has(i));
  const see = (i) => rnd() < mem && known.set(i, cards[i].pair);
  while (open.size < cards.length) {
    turns++;
    if (turns > 500) return Infinity;
    const km = [...known.entries()].filter(([i]) => !open.has(i));
    let a = -1, b = -1;
    for (const [i, v] of km) for (const [j, w] of km) if (a < 0 && i < j && v === w) [a, b] = [i, j];
    if (a < 0) {
      const unk = closed().filter((i) => !known.has(i));
      a = unk[Math.floor(rnd() * unk.length)];
      see(a);
      const m = km.find(([j, v]) => v === cards[a].pair && j !== a);
      if (m) b = m[0];
      else {
        const u2 = closed().filter((i) => i !== a && !known.has(i));
        const from = u2.length ? u2 : closed().filter((i) => i !== a);
        b = from[Math.floor(rnd() * from.length)];
      }
      see(b);
    }
    if (cards[a].pair === cards[b].pair) open.add(a).add(b);
  }
  return turns;
}

// screens: the board left for the cards after the header (54 px + gaps and padding ≈ 82 px)
const SCREENS = [
  ['small phone, upright', 360, 640],
  ['phone, upright', 390, 844],
  ['tablet, sideways', 1024, 768],
  ['tablet, upright', 768, 1024],
  ['phone, sideways', 844, 390],
];
const MIN = { 'phone, sideways': 52 }; // a phone held sideways is not how it is meant to be played
const MIN_DEFAULT = 74;
const GAMES = 600;

console.log('level  pairs  kind      cards   3★ ≤ / 2★ ≤   perfect 3★   forgetful ≥2★   smallest card');
for (const lv of levels) {
  const name = `level ${lv.index + 1}`;
  if (!KINDS.includes(lv.kind)) fail(`${name}: kind "${lv.kind}"`);
  if (!lv.name?.[0] || !lv.name?.[1]) fail(`${name}: needs a name in both languages`);
  if (!(Number.isInteger(lv.n) && lv.n >= 2 && lv.n <= 10)) fail(`${name}: ${lv.n} pairs`);
  if (lv.pairs.length < lv.n) fail(`${name}: only ${lv.pairs.length} pairs in the set, needs ${lv.n}`);
  checkFace(typeof lv.icon === 'string' ? { pic: lv.icon } : lv.icon, `${name} icon`);
  // the set
  const pairKeys = new Set(), faceOwner = new Map();
  lv.pairs.forEach((p, k) => {
    const where = `${name} pair ${k + 1}`;
    if (p.length !== 2) return fail(`${where}: ${p.length} cards`);
    p.forEach((f) => checkFace(f, where));
    const pk = key(p);
    if (pairKeys.has(pk)) fail(`${where}: twice in the set`);
    pairKeys.add(pk);
    for (const f of new Set(p.map(key))) {
      if (faceOwner.has(f)) fail(`${where}: ${f} is also on pair ${faceOwner.get(f) + 1}`);
      faceOwner.set(f, k);
    }
    const [a, b] = p;
    if (lv.kind === 'same' && key(a) !== key(b)) fail(`${where}: not the same picture`);
    if (lv.kind !== 'same' && key(a) === key(b)) fail(`${where}: the same card twice on a "${lv.kind}" level`);
    if (lv.kind === 'shadow' && !(a.pic === b.pic && !a.shadow && b.shadow)) fail(`${where}: not a picture and its shadow`);
    if (lv.kind === 'baby' && !(a.pic === b.pic && a.big && b.small)) fail(`${where}: not big and small`);
    if (lv.kind === 'colour' && !(a.colour && b.pic)) fail(`${where}: not a colour and a thing`);
    if (lv.kind === 'food' && !(a.pic && b.pic && a.pic !== b.pic)) fail(`${where}: not an animal and its food`);
    if (lv.kind === 'dots' && !(a.dots && a.dots === b.num)) fail(`${where}: dots and numeral differ`);
    if (lv.kind === 'letters' && !(a.text && b.text && a.text !== b.text && a.text.toLowerCase() === b.text.toLowerCase()))
      fail(`${where}: not a big and a small letter`);
  });
  // ...and also no picture shown on two different pairs (a shadow of one and a picture of another, say)
  if (lv.kind !== 'same') {
    const pics = new Map();
    lv.pairs.forEach((p, k) => new Set(p.map((f) => f.pic).filter(Boolean)).forEach((id) => {
      if (pics.has(id)) fail(`${name}: "${id}" on pair ${pics.get(id) + 1} and ${k + 1}`);
      pics.set(id, k);
    }));
  }
  // deals
  for (let s = 1; s <= 200; s++) {
    const cards = deal(lv, s * 7919);
    if (cards.length !== 2 * lv.n) fail(`${name} seed ${s}: ${cards.length} cards`);
    const per = new Map();
    for (const c of cards) per.set(c.pair, (per.get(c.pair) || 0) + 1);
    if (per.size !== lv.n || [...per.values()].some((v) => v !== 2)) fail(`${name} seed ${s}: pairs not dealt twice each`);
    for (const c of cards) {
      const partner = cards.find((d) => d.pair === c.pair && d !== c);
      if (key(c.face) !== key(lv.pairs[c.set][c.half]) || key(partner.face) !== key(lv.pairs[c.set][1 - c.half])) fail(`${name} seed ${s}: a card's partner is wrong`);
    }
  }
  // stars
  const L = limits(lv);
  if (!(L.three >= lv.n && L.two > L.three)) fail(`${name}: star limits ${L.three} / ${L.two}`);
  if (starsFor(lv, lv.n) !== 3 || starsFor(lv, 999) !== 1) fail(`${name}: starsFor is off`);
  const rnd = rng(lv.index + 1);
  let perfect3 = 0, forgetful2 = 0;
  for (let g = 0; g < GAMES; g++) {
    const cards = deal(lv, g + 1);
    if (play(cards, 1, rnd) <= L.three) perfect3++;
    if (play(cards, 0.3, rnd) <= L.two) forgetful2++;
  }
  const p3 = perfect3 / GAMES, f2 = forgetful2 / GAMES;
  if (p3 < 0.95) fail(`${name}: a perfect memory gets 3 stars only ${(p3 * 100).toFixed(0)}% of the time`);
  if (f2 < 0.7) fail(`${name}: a forgetful child gets 2 stars only ${(f2 * 100).toFixed(0)}% of the time`);
  // layout
  let smallest = Infinity, where = '';
  for (const [sname, W, H] of SCREENS) {
    const P = place(2 * lv.n, W - 20, H - 82);
    const min = MIN[sname] ?? MIN_DEFAULT;
    if (P.size < min) fail(`${name}: cards only ${Math.round(P.size)} px on a ${sname} (${P.cols}×${P.rows})`);
    if (P.cols * P.rows < 2 * lv.n) fail(`${name}: the grid ${P.cols}×${P.rows} has no room for ${2 * lv.n} cards`);
    if (!MIN[sname] && P.size < smallest) [smallest, where] = [P.size, `${sname} ${P.cols}×${P.rows}`];
  }
  console.log(
    `  ${String(lv.index + 1).padStart(2)}    ${String(lv.n).padStart(2)}    ${lv.kind.padEnd(8)}  ${String(2 * lv.n).padStart(3)}     ${String(L.three).padStart(3)} / ${String(L.two).padEnd(3)}      ${(p3 * 100).toFixed(0).padStart(3)}%          ${(f2 * 100).toFixed(0).padStart(3)}%       ${Math.round(smallest)} px (${where})`
  );
}
console.log(bad ? `\n${bad} problem(s)` : `\nAll ${levels.length} levels are fine.`);
process.exit(bad ? 1 : 0);
