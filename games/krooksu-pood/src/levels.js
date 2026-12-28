// The levels. Each round is written out, so that every sum is meant; "a | b" are choices the random seed picks from.
// Which thing is sold and who buys it is always random. npm run check proves that every choice of every level works.
//
// kind     what the child does, and how a round is written (money = one digit per coin, 5 is a note):
//   pay    "4:22111"        price 4, this money in the purse
//   tight  "6:5222"         the same, but only one choice of money comes out right
//   share  "4:221111"       two customers want the same thing and the purse is not filled in between (it holds just twice the price)
//   exact  "5/3:22111"      pay 5 with exactly 3 pieces of money (as many places on the counter)
//   two    "2+3:22111"      two things at once
//   afford "221:4,7,8"      the purse holds 2+2+1; which of the things can be bought (only one can)
//   more / less "2,5"       which thing costs the most / the least
//   change "3:2111"         the customer pays 5 for a thing that costs 3; the till holds this money for the change
// A round may start with its own kind: "less 2,5".
// tip      what the grown-up sees when the level starts (src/i18n.js)

const LEVELS = [
  // only 1 € coins, then only 2 €, then both
  { kind: 'pay', rounds: ['1:111 | 1:1111', '2:1111 | 2:111', '3:1111 | 3:11111', '2:11111', '3:11111 | 4:11111'], tip: 'tip.first' },
  { kind: 'pay', rounds: ['3:11111 | 2:11111', '4:111111', '3:111111', '5:111111', '4:111111 | 5:1111111'] },
  { kind: 'pay', rounds: ['2:222', '4:2222 | 4:222', '2:2222 | 6:2222', '6:22222', '4:22222 | 8:22222'], tip: 'tip.twos' },
  { kind: 'pay', rounds: ['3:2111 | 3:2211', '2:2111', '4:22111', '5:22111 | 5:221111', '6:222111 | 5:22211'], tip: 'tip.both' },
  { kind: 'more', rounds: ['1,4 | 1,5', '2,5 | 3,6', '2,4 | 3,5', 'less 1,4 | less 2,5', 'less 3,5 | less 4,6'], tip: 'tip.compare' },
  // many ways to pay
  { kind: 'share', rounds: ['3:21111', '4:221111 | 4:2222', '5:2221111'], tip: 'tip.share' },
  // the 5 € note
  { kind: 'pay', rounds: ['5:5111 | 5:52111', '6:5111 | 6:52111', '7:5211', '5:522111', '8:52111 | 8:5221'], tip: 'tip.five' },
  { kind: 'pay', rounds: ['6:52211', '7:52211', '8:522111', '7:522111', '9:52211 | 9:522111'] },
  { kind: 'exact', rounds: ['2/2:2111', '3/2:2111', '4/2:22111', '4/3:22111', '5/3:22111 | 5/4:221111'], tip: 'tip.exact' },
  { kind: 'pay', rounds: ['7:52211 | 6:5221', '8:52221', '9:522211', '10:52221 | 10:522211', '10:552211'] },
  { kind: 'afford', rounds: ['21:3,6,8 | 111:3,5,7', '22:4,6,7 | 211:4,7,9', '221:5,7,8 | 5:5,7,9', '51:6,8,9 | 222:6,7,9', '2211:5,8,9 | 52:5,8,10'], tip: 'tip.afford' },
  { kind: 'two', rounds: ['1+1:11111 | 1+2:21111', '2+2:22111 | 1+3:22111', '2+1:2211', '3+2:22111 | 4+1:221111', '3+3:222111 | 2+4:222111'], tip: 'tip.two' },
  { kind: 'less', rounds: ['2,5,8 | 3,5,7', '4,6,9 | 3,6,8', 'more 3,5,8 | more 2,6,7', 'more 5,7,8 | more 4,6,7', '7,8,9 | 5,6,7'], tip: 'tip.compare' },
  // the purse is small: which money comes out right?
  { kind: 'tight', rounds: ['4:5221', '5:2221 | 7:5522', '6:5222', '9:5522 | 8:5221', '8:52222'], tip: 'tip.tight' },
  { kind: 'two', rounds: ['2+4:52211', '4+3:52211 | 5+2:52211', '3+5:522111', '6+3:522111 | 4+5:522111', '5+5:55221 | 4+6:552211'], tip: 'tip.two' },
  { kind: 'exact', rounds: ['6/2:522211', '6/3:522211', '7/3:522111 | 8/3:522211', '9/3:522211 | 10/2:552211', '10/4:552211'], tip: 'tip.exact2' },
  { kind: 'share', rounds: ['5:5221', '6:52221', '7:522221 | 8:552211'], tip: 'tip.share' },
  // the other way round: giving change
  { kind: 'change', rounds: ['4:111', '3:1111', '4:1111', '2:11111', '3:111 | 1:11111'], tip: 'tip.change' },
  { kind: 'pay', rounds: ['10:55221', '11:55211 | 11:552211', '12:552211', '11:5522111', '13:5522111 | 13:552211'], tip: 'tip.ten' },
  { kind: 'afford', rounds: ['522:7,10,12 | 521:8,10,12', '2221:5,8,9 | 521:7,9,10', '55:10,12,13 | 5211:9,11,13', '5221:8,11,12', '5211:9,10,11 | 552:12,13,15'], tip: 'tip.afford' },
  { kind: 'tight', rounds: ['9:55222', '6:55222', '12:55222', '8:552222 | 11:55222', '13:552222'], tip: 'tip.tight' },
  { kind: 'change', rounds: ['3:2111', '2:2211 | 2:22111', '1:2211 | 1:22111', '4:2211', '2:2111 | 1:2211'], tip: 'tip.change' },
  { kind: 'two', rounds: ['6+5:55211', '7+5:552211', '5+8:552211', '8+6:5522111', '9+6:5522111 | 7+8:5522111 | 10+5:555221'], tip: 'tip.two' },
  { kind: 'exact', rounds: ['11/3:552211', '12/3:5522211 | 12/4:5522211', '13/4:5522211', '11/4:5522211 | 14/4:5522211', '15/3:555221 | 15/5:555221'], tip: 'tip.exact2' },
  { kind: 'pay', rounds: ['two 6+7:552211', 'more 9,11,12 | less 9,10,12', 'change 2:2211 | change 1:2211', 'exact 12/4:5522211 | exact 11/4:5522211', 'afford 5221:9,11,12 | afford 552:10,13,14', 'tight 13:552222 | tight 11:55222'], tip: 'tip.final' },
];

export const NOTE = 5; // what the customer pays with in a change round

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
export const sum = (a) => a.reduce((x, y) => x + y, 0);
const digits = (s) => [...s].map(Number);

// "exact 5/3:22111" -> { kind, prices, coins, need, count, answer }
//   prices  of the things on the counter;  coins  the money to use
//   need    how much must lie on the counter in the end;  count  with how many pieces (exact), else 0
//   answer  index in prices of the thing to pick (afford, more, less), else -1
export function parse(text, dflt) {
  const m = text.trim().match(/^(?:([a-z]+) )?(.+)$/);
  const kind = m[1] || dflt, [a, b = ''] = m[2].split(':');
  const r = { kind, prices: [], coins: [], need: 0, count: 0, answer: -1 };
  if (kind === 'afford') {
    r.coins = digits(a);
    r.prices = b.split(',').map(Number);
    r.answer = r.prices.findIndex((p) => p <= sum(r.coins));
  } else if (kind === 'more' || kind === 'less') {
    r.prices = a.split(',').map(Number);
    r.answer = r.prices.indexOf(Math[kind === 'more' ? 'max' : 'min'](...r.prices));
  } else {
    r.prices = a.split('/')[0].split('+').map(Number);
    r.coins = digits(b);
    r.count = kind === 'exact' ? Number(a.split('/')[1]) : 0;
    r.need = kind === 'change' ? NOTE - r.prices[0] : sum(r.prices);
  }
  return r;
}

export const levels = LEVELS.map((def, index) => ({
  ...def,
  index,
  choices: def.rounds.map((s) => s.split('|').map((c) => parse(c, def.kind))),
}));

// every way to pick money that comes to `need` (with `count` pieces, if that is set): lists of indexes into coins
export function ways(coins, need, count = 0) {
  const out = [];
  (function go(i, left, got) {
    if (!left) return void ((!count || got.length === count) && out.push(got));
    for (let k = i; k < coins.length; k++) if (coins[k] <= left) go(k + 1, left - coins[k], [...got, k]);
  })(0, need, []);
  return out;
}

// what to do next: { add: coin index } or { back: coin index }, towards the solution nearest to what lies on the counter
export function nextStep(round, mat, gone = []) {
  const ok = ways(round.coins, round.need, round.count).filter((w) => !w.some((j) => gone.includes(j)));
  if (!ok.length) return null;
  const common = (w) => w.filter((j) => mat.includes(j)).length;
  const w = ok.reduce((a, b) => (common(b) > common(a) || (common(b) === common(a) && b.length < a.length) ? b : a));
  const wrong = [...mat].reverse().find((j) => !w.includes(j));
  if (wrong !== undefined) return { back: wrong };
  const add = w.find((j) => !mat.includes(j));
  return add === undefined ? null : { add };
}

// the rounds of a level: what parse() gives plus things (one per price), customer, and in a share level `half` 0 or 1
export function makeRounds(lv, seed, THINGS, CUSTOMERS) {
  const R = rng(seed);
  const things = shuffle([...THINGS], R), customers = shuffle([...CUSTOMERS], R);
  const out = [];
  for (const list of lv.choices) {
    const c = list[Math.floor(R() * list.length)];
    const order = shuffle(c.prices.map((_, i) => i), R);
    const r = {
      ...c,
      prices: order.map((i) => c.prices[i]),
      answer: c.answer < 0 ? -1 : order.indexOf(c.answer),
      coins: [...c.coins].sort((x, y) => y - x),
      things: c.prices.map(() => things.pop()),
      customer: customers.pop(),
    };
    if (r.kind === 'share') out.push({ ...r, half: 0 }, { ...r, half: 1, customer: customers.pop() });
    else out.push(r);
  }
  return out;
}
