// The levels. A level is a few things to trace, one after another: letters, digits or short words.
//
// items  { et, en }: what each language traces. A string is one letter (or digit) per item: 'ILT';
//        a list is words: ['EMA', 'ISA']. 'EMA:süda' gives the word its picture (an id in src/art.js);
//        without one a word gets the picture with that word, if there is one (KASS: the cat).
// guide  false = no dotted road: only the start dot, the letter to copy is on Tähti's card
// tip    what the grown-up sees when the level starts (src/i18n.js), or { et, en }
//
// After a letter Tähti shows a picture that starts with it (src/words.js), chosen at random each time;
// after a digit, that many stars.
import { picsFor, picForWord } from './words.js';

const LEVELS = [
  // capitals: straight lines first
  { items: { et: 'ILT', en: 'ILT' }, tip: 'tip.first' },
  { items: { et: 'HEF', en: 'HEF' }, tip: 'tip.lines' },
  // round ones
  { items: { et: 'OCU', en: 'OCU' }, tip: 'tip.round' },
  { items: { et: 'JDPG', en: 'JDPG' } },
  { items: { et: 'BRSŠ', en: 'BRSQ' } },
  // slanting lines
  { items: { et: 'VAK', en: 'VAK' }, tip: 'tip.slant' },
  { items: { et: 'MNZŽ', en: 'MNZ' } },
  { items: { et: 'ÕÄÖÜ', en: 'WXY' }, tip: { et: 'tip.marks', en: 'tip.slant' } },
  { items: { et: 'WXY', en: 'GSQJ' }, tip: { et: 'tip.foreign', en: 'tip.again' } },
  // a word
  { items: { et: ['EMA:süda', 'ISA:süda', 'UKU:süda'], en: ['MOM:süda', 'DAD:süda', 'CAT'] }, tip: 'tip.word' },
  // small letters
  { items: { et: 'lit', en: 'lit' }, tip: 'tip.small' },
  { items: { et: 'ocae', en: 'ocae' }, tip: 'tip.round2' },
  { items: { et: 'dgq', en: 'dgq' } },
  { items: { et: 'nmhr', en: 'nmhr' }, tip: 'tip.hump' },
  { items: { et: 'ubp', en: 'ubp' } },
  { items: { et: 'kfj', en: 'kfj' } },
  { items: { et: 'svwš', en: 'svw' } },
  { items: { et: 'xyzž', en: 'xyz' } },
  { items: { et: 'õäöü', en: 'bdpq' }, tip: { et: 'tip.marks', en: 'tip.bd' } },
  { items: { et: ['kass', 'auto', 'pall'], en: ['dog', 'sun', 'egg'] }, tip: 'tip.word2' },
  // digits
  { items: { et: '12345', en: '12345' }, tip: 'tip.digits' },
  { items: { et: '67890', en: '67890' } },
  // no dotted road: copy the letter from Tähti's card
  { items: { et: 'AEOS', en: 'AEOS' }, guide: false, tip: 'tip.free' },
  { items: { et: 'oaes', en: 'oaes' }, guide: false, tip: 'tip.free2' },
  // the last one: a name
  { items: { et: ['FRIDA:kroon'], en: ['FRIDA:kroon'] }, tip: 'tip.last' },
];

const per = (v, lang) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] : v);

export const levels = LEVELS.map((def, index) => ({ guide: true, ...def, index }));
export const tipOf = (lv, lang) => per(lv.tip, lang);

export function rng(seed) {
  let s = (Math.abs(Math.floor(seed)) % 233280) || 1;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

// the raw items of a level in one language: ['I', 'L', 'T'] or ['EMA:süda', ...]
export const rawItems = (lv, lang) => (Array.isArray(lv.items[lang]) ? lv.items[lang] : [...lv.items[lang]]);

// what a level traces: [{ text, letters, pic, word }]
//   text     what is traced ('A', 'k', '3', 'KASS'); letters: its letters
//   pic      the picture Tähti shows afterwards (an id in src/art.js, 'count:3' for three stars, or null)
//   word     the picture's word, spelled under it (null for none)
export function makeItems(lv, lang, seed = 1) {
  const R = rng(seed);
  const used = new Set();
  return rawItems(lv, lang).map((raw) => {
    const [text, picId] = raw.split(':');
    const letters = [...text];
    if (/^\d$/.test(text)) return { text, letters, pic: `count:${text}`, word: null };
    if (letters.length > 1) {
      const p = picForWord(text, lang);
      return { text, letters, pic: picId || p?.id || null, word: text };
    }
    const all = picsFor(text, lang);
    const fresh = all.filter((p) => !used.has(p.id));
    const list = fresh.length ? fresh : all;
    const p = list.length ? list[Math.floor(R() * list.length)] : null;
    if (p) used.add(p.id);
    return { text, letters, pic: p?.id || null, word: p?.word || null };
  });
}
