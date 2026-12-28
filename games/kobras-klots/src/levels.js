// The levels. Each is a handful of words; which ones, and the letters on the blocks, come from the level's plan and a
// random seed (npm run check tries many seeds in both languages).
//
// words   { et, en }: the words the level picks from
// chains  { et, en }: instead of words; in each chain only one letter changes from word to word (kuu, puu, luu, suu)
// gap     which letters are missing; without it all of them are, and the child builds the whole word
//         first | last | mid (one inside the word) | two (any two) | double (the two same letters) | vowels
// guide   the letters show faintly in their places
// extra   how many blocks do not belong to the word
// easy    an extra letter never looks or sounds like a missing one
// case    'upper' (KASS) or 'lower' (kass)
// rounds  how many words (5)
// tip     what the grown-up sees when the level starts (src/i18n.js)
import { find, isVowel } from './words.js';

const S = (s) => s.split(' ');
const ET3 = 'uss uks puu kuu luu suu õun ahv', EN3 = 'car bus cat dog bee hat sun key fox egg owl hen bed box log cup bat cow';
const ET4 = 'auto kala maja muna tigu lõvi mesi vesi kana karu võti süda', EN4 = 'fish frog lion duck star milk ship drum bear pear boat worm kite sock bone';
const ETD = 'kass kell konn lill nool nööp pall seen siil sokk tool vaal sall tass loss hiir buss paat piim', END = 'bee egg ball bell tree door moon book';
const ET4H = 'koer pirn rong part karp palk kelk lehm müts täht laev orav iglu';
const ET5 = 'eesel ingel juust jänes kroon päike robot sebra tomat trumm voodi ämber', EN5 = 'mouse horse clock crown snail train zebra robot house heart whale chair apple spoon tooth angel honey igloo';
const ET6 = 'banaan hammas hobune jäätis lennuk raamat rakett rebane ämblik öökull', EN6 = 'monkey banana flower donkey button tomato carrot bucket spider rocket castle rabbit cheese';

const LEVELS = [
  // one letter is missing
  { gap: 'first', extra: 2, easy: 1, words: { et: 'kala auto maja muna lõvi tigu', en: 'cat dog sun bus hat fox' }, tip: 'tip.first' },
  { gap: 'first', extra: 2, easy: 1, words: { et: `${ET3} ${ETD}`, en: EN3 } },
  { gap: 'last', extra: 2, easy: 1, words: { et: 'uss uks ahv auto kala lõvi tigu karu muna', en: 'car bus cat dog hat sun fox bed cup log' }, tip: 'tip.last' },
  // the first whole words
  { guide: 1, words: { et: 'uss uks puu õun ahv kuu', en: 'cat dog sun bus car hat' }, tip: 'tip.build' },
  { guide: 1, words: { et: 'auto kala maja muna tigu lõvi karu', en: 'fox bed cup log key box hen cow' } },
  { chains: { et: ['kuu puu luu suu', 'kass tass', 'pall sall'], en: ['car cat hat bat', 'log dog', 'fox box'] }, extra: 2, easy: 1, tip: 'tip.chain' },
  { words: { et: ET3, en: 'cat dog sun bus car hat bat cup' }, tip: 'tip.alone' },
  { words: { et: ET4, en: EN3 } },
  { gap: 'mid', extra: 3, easy: 1, words: { et: `${ET4} ${ET4H}`, en: EN3 }, tip: 'tip.mid' },
  { gap: 'double', extra: 2, easy: 1, words: { et: ETD, en: END }, tip: 'tip.double' },
  // small letters
  { gap: 'first', case: 'lower', extra: 2, easy: 1, words: { et: `${ET4} ${ETD}`, en: `${EN3} ${EN4}` }, tip: 'tip.lower' },
  { case: 'lower', guide: 1, words: { et: ET4, en: EN3 } },
  { case: 'lower', extra: 3, easy: 1, chains: { et: ['nool tool', 'kala kana', 'mesi vesi', 'karu karp', 'sall pall palk', 'kell kelk'], en: ['car cat hat bat', 'ball bell', 'bear pear', 'fox box'] }, tip: 'tip.chain2' },
  { extra: 1, easy: 1, words: { et: `${ET3} ${ET4}`, en: EN3 }, tip: 'tip.extra' },
  { words: { et: ETD, en: `${END} ${EN4}` }, tip: 'tip.double2' },
  { case: 'lower', extra: 1, easy: 1, words: { et: `${ET4} ${ET4H}`, en: EN4 } },
  // longer words
  { guide: 1, words: { et: ET5, en: EN5 }, tip: 'tip.long' },
  { gap: 'vowels', extra: 1, words: { et: ET5, en: EN5 }, tip: 'tip.vowels' },
  { words: { et: ET5, en: EN5 } },
  { case: 'lower', extra: 2, words: { et: `${ET4H} ${ETD}`, en: EN4 }, tip: 'tip.extra2' },
  { case: 'lower', words: { et: ET5, en: EN5 } },
  { guide: 1, words: { et: ET6, en: EN6 }, tip: 'tip.longer' },
  { case: 'lower', extra: 3, chains: { et: ['luu suu kuu puu', 'part paat', 'karp karu', 'tass kass', 'kana kala'], en: ['house mouse', 'bat cat car', 'pear bear', 'bell ball', 'dog log'] }, rounds: 6, tip: 'tip.chain2' },
  { words: { et: ET6, en: EN6 } },
  { case: 'lower', extra: 2, rounds: 6, words: { et: `${ET5} ${ET6} lusikas porgand elevant`, en: `${EN5} ${EN6}` }, tip: 'tip.final' },
];

export const levels = LEVELS.map((def, index) => ({ case: 'upper', rounds: 5, extra: 0, ...def, index }));

// letters that look or sound alike
export const ALIKE = {
  et: ['aä', 'oõö', 'uüv', 'eä', 'bpd', 'dt', 'gk', 'ij', 'il', 'mn', 'hn'],
  en: ['bdp', 'mwn', 'coe', 'ef', 'ij', 'il', 'uvw', 'ckgq', 'sz', 'ae', 'hn', 'dt'],
};
export const alike = (lang, a, b) => ALIKE[lang].some((g) => g.includes(a) && g.includes(b));
const FOIL = { et: 'aeiouõäöüklmnprstvhj', en: 'aeioubcdfghklmnprstw' };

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
// where two words of a chain differ
export const diff = (a, b) => [...a].findIndex((ch, i) => ch !== b[i]);

function missing(word, gap, lang, R) {
  const n = word.length, idx = [...word].map((_, i) => i);
  if (!gap) return idx;
  if (gap === 'first') return [0];
  if (gap === 'last') return [n - 1];
  if (gap === 'mid') return [1 + Math.floor(R() * (n - 2))];
  if (gap === 'two') return shuffle(idx, R).slice(0, 2).sort((a, b) => a - b);
  if (gap === 'vowels') return idx.filter((i) => isVowel(word[i], lang));
  const i = idx.find((k) => word[k] === word[k + 1]);
  return [i, i + 1];
}

// the rounds of a level: [{ id, word, move, gaps: [index...], blocks: [letter...], prev: the word before it in its chain }]
export function makeRounds(lv, lang, seed) {
  const R = rng(seed);
  let list = [];
  if (lv.chains) {
    for (const c of shuffle([...lv.chains[lang]], R)) {
      const ws = S(c);
      ws.forEach((w, i) => list.push({ word: w, prev: i ? ws[i - 1] : null, gaps: [i ? diff(w, ws[i - 1]) : ws[1] ? diff(w, ws[1]) : 0] }));
    }
  } else list = shuffle([...new Set(S(lv.words[lang]))], R).map((word) => ({ word, prev: null, gaps: missing(word, lv.gap, lang, R) }));

  return list.slice(0, lv.rounds).map((r) => {
    const need = r.gaps.map((i) => r.word[i]);
    const ok = (ch) => !need.includes(ch) && !(lv.easy && need.some((m) => alike(lang, m, ch)));
    const foil = shuffle([...FOIL[lang]].filter(ok), R);
    // the first extra letter is of the same sort (vowel or not) as a missing one, so the sort alone does not give it away
    const sort = isVowel(need[Math.floor(R() * need.length)], lang);
    foil.sort((a, b) => (isVowel(b, lang) === sort) - (isVowel(a, lang) === sort));
    const extra = lv.extra ? [foil[0], ...shuffle(foil.slice(1), R)].slice(0, lv.extra) : [];
    // never lying in the right order already
    let blocks = [...need, ...extra];
    for (let k = 0; k < 20; k++) {
      shuffle(blocks, R);
      if (new Set(blocks).size < 2 || !blocks.join('').includes(need.join('')) || need.length === 1) break;
    }
    return { ...find(r.word, lang), prev: r.prev, gaps: r.gaps, blocks };
  });
}
