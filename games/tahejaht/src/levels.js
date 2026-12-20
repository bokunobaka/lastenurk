// The levels. Each level is a few rounds; the rounds are made from the level's plan with a random seed,
// so a level looks a little different every time (npm run check tries many seeds in both languages).
//
// mode   find   Tähti holds up a letter; tap the picture that starts with it (n pictures, one right)
//        all    find every picture that starts with the letter (n pictures, `right` = [min, max] of them right)
//        which  Tähti holds up a picture; tap the letter it starts with (n letters)
//        catch  letters float up in bubbles; pop every bubble with the letter (`count` of them)
//        mix    the rounds take turns between `modes`
// letters  { et, en }: the letters the level asks about, per language
// case     'both' (K k) | 'upper' (K) | 'lower' (k), or { et, en }
// easy     a wrong picture never starts with a letter that looks or sounds like the right one
// pair     look-alike letters on purpose: every round also shows the level's other letters
//          (find: a picture starting with each; which: those letters among the choices)
// catch    target { et, en }: the letter to catch, foil { et, en }: the other letters in bubbles, speed
// allLetters  (mix) the letters its "all" rounds ask about, each with enough pictures
// tip      what the grown-up sees when the level starts (src/i18n.js)
import { pool, firstLetter, firstSound, letterSound, ALPHABET } from './words.js';

const ALL_ET = 'AEIOUMSKLPTRNVHJBDÕÄÖÜ';
const ALL_EN = 'AEIOUMSCDFPTRBHWKLZ';

const LEVELS = [
  // first sounds that are easy to hear apart, capital and small letter together
  { mode: 'find', n: 3, case: 'both', easy: 1, letters: { et: 'AMS', en: 'AMS' }, tip: 'tip.first' },
  { mode: 'find', n: 3, case: 'both', easy: 1, letters: { et: 'KLO', en: 'CDF' }, tip: 'tip.say' },
  { mode: 'find', n: 3, case: 'both', easy: 1, letters: { et: 'EIPT', en: 'EIPT' } },
  { mode: 'find', n: 3, case: 'both', easy: 1, letters: { et: 'URNV', en: 'URBH' } },
  { mode: 'find', n: 3, case: 'both', easy: 1, letters: { et: 'AEIOUMSKLPTRNV', en: 'AEIOUMSCDFPTRBH' }, tip: 'tip.mix' },
  // the other way round: a picture, which letter?
  { mode: 'which', n: 3, case: 'both', easy: 1, letters: { et: 'AEIOUMSKLPTRNV', en: 'AEIOUMSCDFPTRBH' }, tip: 'tip.which' },
  { mode: 'find', n: 4, case: 'both', easy: 1, letters: { et: 'HJMK', en: 'HWKL' }, tip: 'tip.four' },
  { mode: 'all', n: 6, right: [2, 3], rounds: 4, case: 'both', easy: 1, letters: { et: 'SKP', en: 'SBC' }, tip: 'tip.all' },
  // small letters only
  { mode: 'find', n: 3, case: 'lower', easy: 1, letters: { et: 'AEIOUSM', en: 'AEIOUSM' }, tip: 'tip.lower' },
  { mode: 'catch', case: 'both', target: { et: 'K', en: 'K' }, foil: { et: 'AMSLOTE', en: 'AMSLOTE' }, count: 6, speed: 1, tip: 'tip.catch' },
  { mode: 'find', n: 4, case: 'lower', easy: 1, letters: { et: 'LTRNVHJ', en: 'LTRDFHW' } },
  { mode: 'which', n: 3, case: 'lower', easy: 1, letters: { et: 'AEIOUMSKPLTRNVHJ', en: 'AEIOUMSCDFPTRBHW' }, tip: 'tip.which2' },
  // new letters (Estonian: Õ Ä Ö Ü), then letters that look alike
  { mode: 'find', n: 3, case: 'both', letters: { et: 'ÕÄ', en: 'WZK' }, tip: 'tip.new' },
  { mode: 'find', n: 3, case: 'both', letters: { et: 'ÖÜ', en: 'FHC' }, tip: { et: 'tip.new2', en: 'tip.new' } },
  { mode: 'find', n: 3, pair: 1, case: 'both', letters: { et: 'AÄ', en: 'MW' }, tip: 'tip.look' },
  { mode: 'find', n: 3, pair: 1, case: { et: 'both', en: 'lower' }, letters: { et: 'OÕÖ', en: 'CO' }, tip: 'tip.dots' },
  { mode: 'find', n: 3, pair: 1, case: { et: 'both', en: 'upper' }, letters: { et: 'UÜ', en: 'EF' }, tip: 'tip.look' },
  { mode: 'find', n: 3, pair: 1, case: { et: 'upper', en: 'lower' }, letters: { et: 'BD', en: 'PB' }, tip: 'tip.look' },
  { mode: 'find', n: 3, pair: 1, case: 'lower', letters: { et: 'BD', en: 'BD' }, tip: 'tip.bd' },
  { mode: 'all', n: 6, right: [2, 3], rounds: 4, case: 'lower', letters: { et: 'KPTS', en: 'SBDC' }, tip: 'tip.all2' },
  { mode: 'catch', case: 'both', target: { et: 'Ö', en: 'B' }, foil: { et: 'OÕÄAU', en: 'DPRE' }, count: 8, speed: 1.15, tip: 'tip.catch2' },
  { mode: 'which', n: 4, pair: 1, case: 'lower', letters: { et: 'AÄOÕÖUÜBD', en: 'BDPMWCOEF' }, tip: 'tip.which3' },
  // everything together
  { mode: 'find', n: 4, case: 'lower', letters: { et: ALL_ET, en: ALL_EN }, tip: 'tip.all3' },
  { mode: 'catch', case: 'lower', target: { et: 'Ä', en: 'D' }, foil: { et: 'AOÖEÕ', en: 'BPQO' }, count: 8, speed: 1.4, tip: 'tip.catch3' },
  { mode: 'mix', modes: ['find', 'which', 'all', 'find', 'which', 'all'], n: 4, right: [2, 3], case: 'both',
    letters: { et: ALL_ET, en: ALL_EN }, allLetters: { et: 'KPSTLMRV', en: 'SBCDFTHM' }, tip: 'tip.last' },
];

// letters that look or sound alike: on easy levels a wrong picture never starts with one of the same group
const CONFUSE = {
  et: ['AÄ', 'OÕÖ', 'UÜ', 'EÄ', 'BPD', 'DT', 'GK', 'IJ', 'MN'],
  en: ['BDP', 'MWN', 'CO', 'EF', 'IJ', 'UV', 'CKG', 'SZ'],
};
// letters that look alike: "which" pair levels offer these first
const LOOK = { et: ['AÄ', 'OÕÖ', 'UÜ', 'BDP', 'MN'], en: ['BDP', 'MW', 'CO', 'EF', 'NU'] };

const inGroup = (groups, a, b) => groups.some((g) => g.includes(a) && g.includes(b));
const per = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v);

export const levels = LEVELS.map((def, index) => ({ ...def, index }));

// the case a level shows its letters in, for one language
export const caseOf = (lv, lang) => per(lv.case, lang) || 'both';
export const tipOf = (lv, lang) => per(lv.tip, lang);

export function rng(seed) {
  let s = (Math.abs(Math.floor(seed)) % 233280) || 1;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function shuffle(a, R) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// pictures that start with letter L (and with its usual sound)
const rightFor = (P, L, lang) => P.filter((p) => firstLetter(p.word) === L && firstSound(p.word, lang) === letterSound(L, lang));
// pictures that do not start with L, nor with its sound (nor, on easy levels, with a look-alike letter)
const wrongFor = (P, L, lang, easy) =>
  P.filter((p) => {
    const f = firstLetter(p.word);
    if (f === L || firstSound(p.word, lang) === letterSound(L, lang)) return false;
    return !(easy && inGroup(CONFUSE[lang], f, L));
  });

// makes the rounds of a level: [{ mode, letter, tiles: [{ id, word, letter, right }], pic? }]
export function makeRounds(lv, lang, seed) {
  const R = rng(seed);
  const P = pool(lang);
  const used = new Map(); // how often a picture was shown already this level
  const use = (p) => used.set(p.id, (used.get(p.id) || 0) + 1);
  // the least shown ones first, random among equals
  const pick = (list, k, avoid = new Set()) => {
    const out = [];
    const firsts = new Set();
    const cand = shuffle(list.filter((p) => !avoid.has(p.id)), R).sort((a, b) => (used.get(a.id) || 0) - (used.get(b.id) || 0));
    // first try pictures with different first letters, so the wrong ones are easy to tell apart
    for (const p of cand) if (out.length < k && !firsts.has(firstLetter(p.word))) out.push(p), firsts.add(firstLetter(p.word));
    for (const p of cand) if (out.length < k && !out.includes(p)) out.push(p);
    return out;
  };

  if (lv.mode === 'catch') {
    const target = lv.target[lang];
    return [{ mode: 'catch', letter: target, foil: [...lv.foil[lang]], count: lv.count, speed: lv.speed || 1 }];
  }

  const letters = [...lv.letters[lang]];
  const nRounds = lv.mode === 'mix' ? lv.modes.length : lv.rounds || 5;
  // the letters take turns, never the same twice in a row
  const order = [];
  while (order.length < nRounds) {
    const bag = shuffle([...letters], R);
    if (order.length && bag[0] === order.at(-1) && bag.length > 1) bag.push(bag.shift());
    order.push(...bag);
  }
  const rounds = [];
  for (let r = 0; r < nRounds; r++) {
    const mode = lv.mode === 'mix' ? lv.modes[r] : lv.mode;
    let L = order[r];
    if (mode === 'all' && lv.allLetters) {
      const ls = [...lv.allLetters[lang]].filter((M) => M !== order[r - 1] && M !== order[r + 1]);
      L = order[r] = ls[Math.floor(R() * ls.length)];
    }
    const right = rightFor(P, L, lang);
    let wrong = wrongFor(P, L, lang, lv.easy);
    const n = lv.n;
    if (mode === 'which') {
      const [pic] = pick(right, 1);
      use(pic);
      const ok = (M) => M !== L && letterSound(M, lang) !== firstSound(pic.word, lang) && !(lv.easy && inGroup(CONFUSE[lang], M, L));
      const opts = [L];
      if (lv.pair) for (const g of LOOK[lang]) if (g.includes(L)) for (const M of shuffle([...g], R)) if (opts.length < n && ok(M) && !opts.includes(M)) opts.push(M);
      for (const M of shuffle([...letters], R)) if (opts.length < n && ok(M) && !opts.includes(M)) opts.push(M);
      for (const M of shuffle([...ALPHABET[lang]].filter((M) => rightFor(P, M, lang).length), R))
        if (opts.length < n && ok(M) && !opts.includes(M)) opts.push(M);
      rounds.push({ mode, letter: L, pic, tiles: shuffle(opts, R).map((M) => ({ letter: M, right: M === L })) });
      continue;
    }
    const k = mode === 'all' ? lv.right[0] + Math.floor(R() * (lv.right[1] - lv.right[0] + 1)) : 1;
    const rights = pick(right, Math.min(k, right.length));
    const tiles = [...rights];
    if (lv.pair && mode === 'find')
      for (const M of letters) if (M !== L) tiles.push(...pick(rightFor(P, M, lang).filter((p) => !tiles.includes(p)), 1));
    wrong = wrong.filter((p) => !tiles.includes(p));
    tiles.push(...pick(wrong, n - tiles.length, new Set(tiles.map((p) => p.id))));
    tiles.forEach(use);
    rounds.push({
      mode,
      letter: L,
      tiles: shuffle(tiles.slice(0, n), R).map((p) => ({ id: p.id, word: p.word, letter: firstLetter(p.word), right: rights.includes(p) })),
    });
  }
  return rounds;
}
