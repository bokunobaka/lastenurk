// Checks the words and every level, in Estonian and English, over many random seeds:
// - every word has a picture in src/art.js and every picture is used; words are lower case and
//   start with a letter of that language's alphabet
// - every round has the right number of right answers: one (find, which) or what the level asks (all);
//   a right picture starts with the letter and its sound, a wrong one starts with neither
//   (English: "cat" is never a wrong answer for K, "chair" never a right one for C)
// - on easy levels no wrong picture starts with a look-alike or sound-alike letter
// - no picture or letter twice in a round; letters asked about have enough pictures
// - catch levels: the target is not among the other letters
import { levels, makeRounds, caseOf } from '../src/levels.js';
import { WORDS, pool, ALPHABET, firstLetter, firstSound, letterSound } from '../src/words.js';
import { PICS } from '../src/art.js';

const SEEDS = 400;
let bad = 0;
const seen = new Set();
const fail = (msg) => {
  if (seen.has(msg)) return;
  seen.add(msg);
  bad++;
  console.log(`  ✗ ${msg}`);
};

// ---------- words and pictures ----------
for (const [id, w] of Object.entries(WORDS)) {
  if (!PICS[id]) fail(`no picture for "${id}"`);
  w.forEach((word, k) => {
    if (word === null) return;
    const lang = k ? 'en' : 'et';
    if (word !== word.toLowerCase()) fail(`"${word}" is not lower case`);
    if (!ALPHABET[lang].includes(firstLetter(word))) fail(`"${word}" does not start with an ${lang} letter`);
  });
  if (w.every((x) => x === null)) fail(`"${id}" has no word`);
}
for (const id of Object.keys(PICS)) if (!WORDS[id]) fail(`picture "${id}" has no word`);
for (const lang of ['et', 'en']) {
  const words = pool(lang).map((p) => p.word);
  if (new Set(words).size !== words.length) fail(`${lang}: two pictures have the same word`);
}

// ---------- levels ----------
const CONFUSE = {
  et: ['AÄ', 'OÕÖ', 'UÜ', 'EÄ', 'BPD', 'DT', 'GK', 'IJ', 'MN'],
  en: ['BDP', 'MWN', 'CO', 'EF', 'IJ', 'UV', 'CKG', 'SZ'],
};
const alike = (lang, a, b) => CONFUSE[lang].some((g) => g.includes(a) && g.includes(b));

for (const lv of levels) {
  const name = `level ${lv.index + 1}`;
  for (const lang of ['et', 'en']) {
    const ln = `${name} (${lang})`;
    if (!['both', 'upper', 'lower'].includes(caseOf(lv, lang))) fail(`${ln}: case "${caseOf(lv, lang)}"`);
    if (lv.mode === 'catch') {
      const t = lv.target[lang], foil = lv.foil[lang];
      if (!ALPHABET[lang].includes(t)) fail(`${ln}: "${t}" is not a letter`);
      for (const f of foil) if (!ALPHABET[lang].includes(f)) fail(`${ln}: "${f}" is not a letter`);
      if (foil.includes(t)) fail(`${ln}: the target is also a foil`);
      if (!(lv.count >= 3)) fail(`${ln}: count ${lv.count}`);
      continue;
    }
    const P = pool(lang);
    const count = (L) => P.filter((p) => firstLetter(p.word) === L && firstSound(p.word, lang) === letterSound(L, lang)).length;
    for (const L of lv.allLetters?.[lang] || '') if (count(L) < lv.right[1]) fail(`${ln}: only ${count(L)} picture(s) for ${L}`);
    for (const L of lv.letters[lang]) {
      if (!ALPHABET[lang].includes(L)) fail(`${ln}: "${L}" is not a letter`);
      const has = count(L);
      const need = lv.mode === 'all' || (lv.modes?.includes('all') && !lv.allLetters) ? lv.right[1] : 1;
      if (has < need) fail(`${ln}: only ${has} picture(s) for ${L}, needs ${need}`);
    }
    const stats = { rounds: 0 };
    for (let seed = 1; seed <= SEEDS; seed++) {
      const rounds = makeRounds(lv, lang, seed * 7919);
      const want = lv.mode === 'mix' ? lv.modes.length : lv.rounds || 5;
      if (rounds.length !== want) fail(`${ln}: ${rounds.length} rounds, not ${want}`);
      rounds.forEach((r, ri) => {
        stats.rounds++;
        const where = `${ln} round ${ri + 1} [${r.letter}]`;
        const asked = r.mode === 'all' && lv.allLetters ? lv.allLetters[lang] : lv.letters[lang];
        if (ri && rounds[ri - 1].letter === r.letter) fail(`${where}: the same letter twice in a row`);
        if (!asked.includes(r.letter)) fail(`${where}: asks about a letter the level does not have`);
        if (r.tiles.length !== lv.n) fail(`${where}: ${r.tiles.length} choices, not ${lv.n}`);
        const rights = r.tiles.filter((t) => t.right).length;
        if (r.mode === 'which') {
          const s = firstSound(r.pic.word, lang);
          if (firstLetter(r.pic.word) !== r.letter || s !== letterSound(r.letter, lang)) fail(`${where}: "${r.pic.word}" does not start with ${r.letter}`);
          const ls = r.tiles.map((t) => t.letter);
          if (new Set(ls).size !== ls.length) fail(`${where}: a letter twice`);
          for (const t of r.tiles) {
            if (t.right !== (t.letter === r.letter)) fail(`${where}: ${t.letter} marked wrongly`);
            if (!t.right && letterSound(t.letter, lang) === s) fail(`${where}: ${t.letter} also sounds like the start of "${r.pic.word}"`);
            if (!t.right && lv.easy && alike(lang, t.letter, r.letter)) fail(`${where}: ${t.letter} looks like ${r.letter} on an easy level`);
          }
          if (rights !== 1) fail(`${where}: ${rights} right letters`);
          if (lv.pair) {
            const look = r.tiles.filter((t) => !t.right && alike(lang, t.letter, r.letter));
            if (!look.length && ['AÄ', 'OÕÖ', 'UÜ', 'BDP', 'MW', 'CO', 'EF'].some((g) => g.includes(r.letter)))
              fail(`${where}: no look-alike letter among ${r.tiles.map((t) => t.letter).join(' ')}`);
          }
          return;
        }
        const ids = r.tiles.map((t) => t.id);
        if (new Set(ids).size !== ids.length) fail(`${where}: a picture twice`);
        for (const t of r.tiles) {
          const ok = firstLetter(t.word) === r.letter && firstSound(t.word, lang) === letterSound(r.letter, lang);
          const clash = firstLetter(t.word) === r.letter || firstSound(t.word, lang) === letterSound(r.letter, lang);
          if (t.right && !ok) fail(`${where}: "${t.word}" is marked right`);
          if (!t.right && clash) fail(`${where}: "${t.word}" also starts with ${r.letter} (or its sound)`);
          if (!t.right && lv.easy && alike(lang, t.letter, r.letter)) fail(`${where}: "${t.word}" starts with a letter like ${r.letter}`);
          if (!PICS[t.id]) fail(`${where}: no picture for ${t.id}`);
        }
        if (r.mode === 'find' && rights !== 1) fail(`${where}: ${rights} right pictures`);
        if (r.mode === 'all' && (rights < lv.right[0] || rights > lv.right[1])) fail(`${where}: ${rights} right pictures`);
        if (lv.pair && r.mode === 'find')
          for (const M of lv.letters[lang]) if (!r.tiles.some((t) => t.letter === M)) fail(`${where}: no picture with ${M}`);
      });
    }
  }
  const ex = lv.mode === 'catch' ? `catch ${lv.target.et} / ${lv.target.en}` : `${lv.mode} ×${lv.n}: ${lv.letters.et} / ${lv.letters.en}`;
  console.log(`  ${String(lv.index + 1).padStart(2)}: ${ex}`);
}
console.log(bad ? `\n${bad} problem(s)` : `\nAll ${Object.keys(WORDS).length} words and ${levels.length} levels are fine (${SEEDS} seeds each, both languages).`);
process.exit(bad ? 1 : 0);
