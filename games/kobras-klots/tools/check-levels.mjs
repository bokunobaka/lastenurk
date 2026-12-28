// Checks the words and every level, in Estonian and English, over many random seeds:
// every word has a picture; every level has enough words; the missing letters are the ones the level is about; the blocks hold
// every missing letter plus exactly `extra` others, which are never a missing letter (nor, on easy levels, like one);
// the words of a chain differ in one letter; no word twice in a level; everything fits on the smallest screen.
import { levels, makeRounds, alike, diff } from '../src/levels.js';
import { WORDS, find, all, isVowel } from '../src/words.js';
import { PICS } from '../src/pics.js';
import fs from 'node:fs';

const SEEDS = 400;
const seen = new Set();
const fail = (m) => !seen.has(m) && (seen.add(m), console.log(`  ✗ ${m}`));
const i18n = fs.readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

for (const [id, [et, en, move]] of Object.entries(WORDS)) {
  if (!PICS[id]) fail(`no picture for "${id}"`);
  if (!new RegExp(`^  ${move}: `, 'm').test(main)) fail(`"${id}": no move "${move}" in main.js`);
  for (const w of [et, en]) if (w && !/^[a-zõäöüšž]{3,7}$/.test(w)) fail(`"${w}": not 3-7 small letters`);
}
for (const lang of ['et', 'en']) {
  const count = Object.values(WORDS).filter((w) => w[lang === 'en' ? 1 : 0]).length;
  if (all(lang).length !== count) fail(`${lang}: two pictures have the same word`);
  const used = new Set();
  for (const lv of levels) {
    const at = `level ${lv.index + 1} ${lang}`;
    if (lv.tip && !i18n.includes(`'${lv.tip}'`)) fail(`${at}: no text ${lv.tip}`);
    const lists = lv.chains ? lv.chains[lang].map((c) => c.split(' ')) : [lv.words[lang].split(' ')];
    for (const w of lists.flat()) if (!find(w, lang)) fail(`${at}: "${w}" is not in words.js`); else used.add(w);
    if (lv.chains) for (const c of lists) c.forEach((w, i) => {
      if (!i) return;
      const p = c[i - 1], n = [...w].filter((ch, k) => ch !== p[k]).length;
      if (w.length !== p.length || n !== 1) fail(`${at}: ${p} -> ${w} is not one letter`);
    });
    if (seen.size) continue;
    for (let s = 1; s <= SEEDS; s++) {
      const rs = makeRounds(lv, lang, s * 577);
      if (rs.length !== lv.rounds) fail(`${at}: ${rs.length} rounds`);
      if (new Set(rs.map((r) => r.word)).size !== rs.length) fail(`${at}: a word twice`);
      for (const r of rs) {
        const need = r.gaps.map((i) => r.word[i]), rest = [...r.blocks], w = `${at} ${r.word}`;
        if (!need.length || r.gaps.some((i) => !(i >= 0 && i < r.word.length))) fail(`${w}: gaps ${r.gaps}`);
        for (const ch of need) { const i = rest.indexOf(ch); if (i < 0) fail(`${w}: no block ${ch}`); else rest.splice(i, 1); }
        if (rest.length !== lv.extra) fail(`${w}: ${rest.length} extra blocks`);
        if (new Set(rest).size !== rest.length) fail(`${w}: an extra letter twice`);
        for (const x of rest) {
          if (need.includes(x)) fail(`${w}: extra ${x} would fit`);
          if (lv.easy && need.some((m) => alike(lang, m, x))) fail(`${w}: extra ${x} is like a missing letter`);
        }
        if (r.blocks.length > 9) fail(`${w}: ${r.blocks.length} blocks`);
        if (lv.gap === 'double' && need[0] !== need[1]) fail(`${w}: not a double letter`);
        if (lv.gap === 'vowels' && !need.every((ch) => isVowel(ch, lang))) fail(`${w}: not vowels`);
        if (!lv.gap && !lv.chains && need.length !== r.word.length) fail(`${w}: not the whole word`);
        if (need.length > 1 && !lv.extra && new Set(need).size > 1 && r.blocks.join('') === need.join('')) fail(`${w}: already in order`);
        if (r.prev && r.gaps[0] !== diff(r.word, r.prev)) fail(`${w}: the wrong letter changes`);
      }
    }
  }
  const idle = all(lang).filter((p) => !used.has(p.word)).map((p) => p.word);
  if (idle.length) console.log(`  (${lang}: not in any level: ${idle.join(', ')})`);
}
console.log(seen.size ? `${seen.size} problem(s)` : `ok: ${levels.length} levels, ${all('et').length} Estonian and ${all('en').length} English words`);
process.exit(seen.size ? 1 : 0);
