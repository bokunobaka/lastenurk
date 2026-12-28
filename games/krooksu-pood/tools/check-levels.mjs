// Checks every round of every level, each "a | b" choice (they are all written out in src/levels.js, so nothing is left to chance):
// the money can come out right, in the way the level is about, and where one answer is expected there is only one.
import fs from 'node:fs';
import { levels, makeRounds, nextStep, ways, sum, NOTE } from '../src/levels.js';
import { PICS, THINGS, CUSTOMERS } from '../src/goods.js';

const seen = new Set();
const fail = (m) => !seen.has(m) && (seen.add(m), console.log(`  ✗ ${m}`));
const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const i18n = text('../src/i18n.js'), main = text('../src/main.js');
const KINDS = ['pay', 'tight', 'share', 'exact', 'two', 'afford', 'more', 'less', 'change'];

for (const [id, gag] of Object.entries(THINGS)) {
  if (!PICS[id]) fail(`no picture for "${id}"`);
  if (!main.includes(`async ${gag}() {`)) fail(`"${id}": no funny end "${gag}" in main.js`);
}
for (const id of Object.keys(CUSTOMERS)) if (!PICS[id]) fail(`no picture for customer "${id}"`);

// different ways as money, not as pieces: 2+2+1 is one way, whichever of the 2 € coins it is
const sorts = (c, list) => new Set(list.map((w) => w.map((j) => c[j]).sort().join('+')));
// always taking the biggest piece that still fits: does it get there?
const greedy = (c, need) => [...c].sort((a, b) => b - a).reduce((left, v) => (v <= left ? left - v : left), need) === 0;

let count = 0, traps = {};
for (const lv of levels) {
  if (lv.tip && !i18n.includes(`'${lv.tip}'`)) fail(`level ${lv.index + 1}: no text ${lv.tip}`);
  for (const [i, list] of lv.choices.entries()) {
    let trap = 0;
    for (const [n, r] of list.entries()) {
      const at = `level ${lv.index + 1}, "${lv.rounds[i].split('|')[n].trim()}"`, { kind, prices, coins, need, count: N } = r;
      count++;
      if (!KINDS.includes(kind)) fail(`${at}: no such kind`);
      if (prices.some((p) => !(p >= 1 && p <= 15)) || coins.some((v) => ![1, 2, 5].includes(v))) fail(`${at}: prices 1-15, money 1, 2, 5`);
      if (kind === 'more' || kind === 'less') {
        if (new Set(prices).size !== prices.length || prices.length < 2) fail(`${at}: the prices must differ`);
        continue;
      }
      if (coins.length > 10) fail(`${at}: ${coins.length} pieces of money are too many`);
      if (kind === 'afford') {
        const can = prices.filter((p) => p <= sum(coins));
        if (can.length !== 1) fail(`${at}: ${can.length} things can be bought`);
        else if (!ways(coins, can[0]).length) fail(`${at}: ${can[0]} cannot be paid exactly`);
        if (prices.length !== 3) fail(`${at}: not three things`);
        continue;
      }
      const all = ways(coins, need), ok = ways(coins, need, N), kinds = sorts(coins, ok);
      if (need < 1 || !ok.length) { fail(`${at}: cannot be paid`); continue; }
      // money left over, or it would be enough to pour out the purse
      if (sum(coins) <= need) fail(`${at}: nothing is left in the purse`);
      if (kind === 'two' ? prices.length !== 2 : prices.length !== 1) fail(`${at}: number of things`);
      if (kind === 'two' && need > 15) fail(`${at}: more than 15 together`);
      if (kind === 'tight' && kinds.size !== 1) fail(`${at}: ${kinds.size} ways to pay, not one`);
      if (kind === 'exact') {
        if (N < 2) fail(`${at}: fewer than two places`);
        if (sorts(coins, all).size === kinds.size) fail(`${at}: the number of pieces makes no difference`);
      }
      if (kind === 'change' && prices[0] >= NOTE) fail(`${at}: no change from ${NOTE}`);
      if (kind === 'share') {
        if (sum(coins) !== 2 * need) fail(`${at}: the purse must hold twice the price`);
        // whatever the first customer pays with, the second can pay with the rest
        for (const w of ok) if (!ways(coins.filter((_, j) => !w.includes(j)), need).length) fail(`${at}: after ${w.map((j) => coins[j])} the second cannot pay`);
      }
      if (!greedy(coins, need)) trap++;
      // the hint (and the auto-play) gets there from any money lying on the counter
      for (let m = 0; m < 1 << coins.length; m++) {
        let mat = coins.map((_, j) => j).filter((j) => (m >> j) & 1);
        for (let k = 0; k < 30; k++) {
          const s = nextStep(r, mat);
          if (!s) break;
          mat = s.back !== undefined ? mat.filter((j) => j !== s.back) : [...mat, s.add];
        }
        if (sum(mat.map((j) => coins[j])) !== need || (N && mat.length !== N)) fail(`${at}: the hint leads nowhere from ${m}`);
      }
    }
    if (trap) traps[lv.index + 1] = (traps[lv.index + 1] || 0) + trap;
  }
  if (lv.kind === 'tight' && !(traps[lv.index + 1] >= 2)) fail(`level ${lv.index + 1}: the biggest money first always works, so there is nothing to choose`);
  // the dealing: always enough different things and customers, the answer follows the shuffled prices
  for (let s = 1; s <= 200; s++) {
    const rs = makeRounds(lv, s * 577, Object.keys(THINGS), Object.keys(CUSTOMERS));
    if (rs.length < 5 || rs.length > 6) fail(`level ${lv.index + 1}: ${rs.length} rounds`);
    const things = rs.filter((r) => !r.half).flatMap((r) => r.things);
    if (new Set(things).size !== things.length || things.includes(undefined)) fail(`level ${lv.index + 1}: a thing twice or none left`);
    if (new Set(rs.map((r) => r.customer)).size !== rs.length || rs.some((r) => !r.customer)) fail(`level ${lv.index + 1}: a customer twice`);
    for (const r of rs) {
      const p = r.prices[r.answer];
      if (r.kind === 'more' && p !== Math.max(...r.prices)) fail(`level ${lv.index + 1}: wrong answer`);
      if (r.kind === 'less' && p !== Math.min(...r.prices)) fail(`level ${lv.index + 1}: wrong answer`);
      if (r.kind === 'afford' && !(p <= sum(r.coins))) fail(`level ${lv.index + 1}: wrong answer`);
    }
  }
}
console.log(seen.size ? `${seen.size} problem(s)` : `ok: ${levels.length} levels, ${count} different rounds, ${Object.keys(THINGS).length} things, ${Object.keys(CUSTOMERS).length} customers`);
process.exit(seen.size ? 1 : 0);
