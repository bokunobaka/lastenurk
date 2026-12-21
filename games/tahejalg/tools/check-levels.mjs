// Checks the letters, the pictures and every level, in Estonian and English:
// - every letter, small letter and digit has strokes; every stroke parses, has at least 2 points, and all
//   its points are inside the letter box (src/letters.js)
// - every stroke can be traced: a wobbly finger from its start dot to its end finishes it (several
//   tolerances and seeds), while a finger starting at the wrong end does not, nor one jumping off the path
// - every word has a picture in src/art.js and every picture a word; words start with a letter of their alphabet
// - every level: things to trace in both languages, each letter in that language's alphabet (or a digit)
//   with strokes, a picture where one is named, tips that exist in src/i18n.js
import { LETTERS, BOX, strokesOf } from '../src/letters.js';
import { tracker, moveAlong, pointAt, directionAt } from '../src/trace.js';
import { levels, makeItems, rawItems, tipOf, rng } from '../src/levels.js';
import { WORDS, pool, ALPHABET, DIGITS, picsFor } from '../src/words.js';
import { PICS } from '../src/art.js';
import { TEXTS } from '../src/i18n.js';

let bad = 0;
const seen = new Set();
const fail = (msg) => {
  if (seen.has(msg)) return;
  seen.add(msg);
  bad++;
  console.log(`  ✗ ${msg}`);
};

// ---------- letters ----------
const NEED = new Set([...ALPHABET.et, ...ALPHABET.en, ...ALPHABET.et.toLowerCase(), ...ALPHABET.en.toLowerCase(), ...DIGITS]);
for (const ch of NEED) if (!LETTERS[ch]) fail(`no strokes for "${ch}"`);

// a finger tracing a stroke: from its start to its end in small steps, off the line by up to `wob`
function traceIt(st, opts, R, wob) {
  const T = tracker(st, opts);
  const j = () => (R() - 0.5) * 2 * wob;
  let last = [st.pts[0][0] + j() * 0.3, st.pts[0][1] + j() * 0.3];
  if (T.down(last) === 'dot') return T;
  for (let s = 0; s <= st.len + 3 && !T.done; s += 2.5) {
    const p = pointAt(st, s);
    const next = [p[0] + j(), p[1] + j()];
    moveAlong(T, last, next);
    last = next;
  }
  return T;
}

let strokeCount = 0;
for (const [ch, list] of Object.entries(LETTERS)) {
  let sts;
  try {
    sts = strokesOf(ch);
  } catch (e) {
    fail(`"${ch}": ${e.message}`);
    continue;
  }
  if (!sts.length) fail(`"${ch}" has no strokes`);
  sts.forEach((st, i) => {
    strokeCount++;
    const where = `"${ch}" stroke ${i + 1} (${list[i]})`;
    if (st.pts.length < 2) fail(`${where}: fewer than 2 points`);
    const out = st.pts.filter(([x, y]) => !(x >= 0 && x <= BOX.w && y >= 0 && y <= BOX.h));
    if (out.length) fail(`${where}: ${out.length} point(s) outside the box, e.g. ${out[0].map((v) => v.toFixed(1)).join(' ')}`);
    if (st.pts.length - out.length < 2) fail(`${where}: fewer than 2 points inside the box`);
    // a finger along the stroke finishes it, at the game's smallest and largest tolerances
    for (const [tol, far, grab] of [[10, 24, 14], [17, 40, 25]])
      for (let seed = 1; seed <= 12; seed++) {
        const T = traceIt(st, { tol, far, grab }, rng(seed * 101 + i), tol * 0.7);
        if (!T.done) fail(`${where}: a finger along it does not finish it (tol ${tol}, got ${T.p.toFixed(0)} of ${st.len.toFixed(0)})`);
        if (T.slips) fail(`${where}: a close finger slipped off (tol ${tol})`);
      }
    if (st.dot) return;
    // starting at the far end does nothing (unless the stroke ends where it starts, like O)
    const opts = { tol: 10, far: 24, grab: 14 };
    const [a, b] = [st.pts[0], st.pts.at(-1)];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > opts.grab * 1.5) {
      const T = tracker(st, opts);
      if (T.down(b) !== 'miss') fail(`${where}: starting at its end takes hold of the pen`);
    }
    // a closed stroke (O, 8): going the wrong way round from the start leaves the ink near the start
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= opts.grab * 1.5) {
      const T = tracker(st, opts);
      T.down(a);
      let last = a;
      for (let s = st.len; s > st.len * 0.4; s -= 2) {
        const p = pointAt(st, s);
        moveAlong(T, last, p);
        last = p;
      }
      if (T.p > st.len * 0.3) fail(`${where}: tracing it the wrong way round fills it`);
    }
    // a jump far off the path, across it, lets go of the pen
    const J = tracker(st, opts);
    J.down(a);
    const [dx, dy] = directionAt(st, 2);
    moveAlong(J, a, [a[0] - dy * 60, a[1] + dx * 60]);
    if (J.on || J.done) fail(`${where}: a jump off the path still holds the pen`);
  });
}

// ---------- words and pictures ----------
for (const [id, w] of Object.entries(WORDS)) {
  if (!PICS[id]) fail(`no picture for "${id}"`);
  w.forEach((word, k) => {
    if (word === null) return;
    const lang = k ? 'en' : 'et';
    if (word !== word.toLowerCase()) fail(`"${word}" is not lower case`);
    if (!ALPHABET[lang].includes(word[0].toUpperCase())) fail(`"${word}" does not start with an ${lang} letter`);
  });
}
for (const id of Object.keys(PICS)) if (!WORDS[id]) fail(`picture "${id}" has no word`);
for (const lang of ['et', 'en']) {
  const words = pool(lang).map((p) => p.word);
  if (new Set(words).size !== words.length) fail(`${lang}: two pictures have the same word`);
}

// ---------- levels ----------
const nopic = { et: new Set(), en: new Set() };
for (const lv of levels) {
  const name = `level ${lv.index + 1}`;
  for (const lang of ['et', 'en']) {
    const ln = `${name} (${lang})`;
    const raw = lv.items?.[lang];
    if (!raw || !raw.length) {
      fail(`${ln}: nothing to trace`);
      continue;
    }
    const tip = tipOf(lv, lang);
    if (tip && !TEXTS[tip]) fail(`${ln}: no text "${tip}"`);
    for (const r of rawItems(lv, lang)) {
      const [text, pic] = r.split(':');
      if (!text) fail(`${ln}: an empty item`);
      if (pic && !PICS[pic]) fail(`${ln}: no picture "${pic}"`);
      for (const ch of text) {
        const isDigit = DIGITS.includes(ch);
        if (!isDigit && !ALPHABET[lang].includes(ch.toUpperCase())) fail(`${ln}: "${ch}" is not an ${lang} letter`);
        if (!LETTERS[ch]) fail(`${ln}: no strokes for "${ch}"`);
      }
      if ([...text].length === 1 && !DIGITS.includes(text) && !picsFor(text, lang).length) nopic[lang].add(text);
    }
    for (let seed = 1; seed <= 50; seed++) {
      const items = makeItems(lv, lang, seed * 7919);
      if (items.length !== rawItems(lv, lang).length) fail(`${ln}: ${items.length} items`);
      for (const it of items) if (it.pic && !it.pic.startsWith('count:') && !PICS[it.pic]) fail(`${ln}: no picture "${it.pic}"`);
    }
  }
  const show = (lang) => rawItems(lv, lang).map((r) => r.split(':')[0]).join(' ');
  console.log(`  ${String(lv.index + 1).padStart(2)}: ${show('et')}  |  ${show('en')}${lv.guide ? '' : '   (no road)'}`);
}
for (const lang of ['et', 'en']) if (nopic[lang].size) console.log(`  (${lang}: no picture for ${[...nopic[lang]].join(' ')}: Tähti shows a star)`);
console.log(
  bad
    ? `\n${bad} problem(s)`
    : `\nAll ${Object.keys(LETTERS).length} letters and digits (${strokeCount} strokes), ${Object.keys(WORDS).length} words and ${levels.length} levels are fine (both languages).`
);
process.exit(bad ? 1 : 0);
