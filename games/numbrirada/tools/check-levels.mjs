// Checks the digits, the dot-to-dot pictures and every level:
// - every digit has strokes; every stroke parses, has at least 2 points, all inside the digits' box, and can
//   be traced: a wobbly finger from its start dot to its end finishes it, one starting at the wrong end or
//   jumping off the path does not
// - every dot-to-dot picture: at least 5 dots, all inside the box, no two dots too close together (so the
//   finger and the numbers have room), every line long enough and traceable
// - every level: numbers 0–20 made of digits with strokes, counting only for 1–9, things that exist,
//   missing-number rows that count by one with one gap, pictures that exist, tips in src/i18n.js
import { LETTERS, BOX, strokesOf } from '../src/letters.js';
import { tracker, moveAlong, pointAt, directionAt } from '../src/trace.js';
import { levels, makeItems, tipOf, rng, parseSeq } from '../src/levels.js';
import { DOTS, place, strokesOfDots } from '../src/dots.js';
import { PICS, THINGS } from '../src/art.js';
import { TEXTS } from '../src/i18n.js';

let bad = 0;
const seen = new Set();
const fail = (msg) => {
  if (seen.has(msg)) return;
  seen.add(msg);
  bad++;
  console.log(`  ✗ ${msg}`);
};
const inBox = ([x, y]) => x >= 0 && x <= BOX.w && y >= 0 && y <= BOX.h;
const DOTBOX = 130; // dot-to-dot pictures are wider than a digit: they get a square box of their own
const inDotBox = ([x, y]) => x >= 0 && x <= DOTBOX && y >= 0 && y <= DOTBOX;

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
function checkStroke(st, where, { wrongEnd = true, dots = false } = {}) {
  if (st.pts.length < 2) fail(`${where}: fewer than 2 points`);
  const out = st.pts.filter((p) => !(dots ? inDotBox : inBox)(p));
  if (out.length) fail(`${where}: ${out.length} point(s) outside the box, e.g. ${out[0].map((v) => v.toFixed(1)).join(' ')}`);
  for (const [tol, far, grab] of [[10, 24, 14], [17, 40, 25]])
    for (let seed = 1; seed <= 12; seed++) {
      const T = traceIt(st, { tol, far, grab, ...(dots ? { endR: grab * 0.9, endAt: 0.4 } : {}) }, rng(seed * 101 + st.len), tol * 0.7);
      if (!T.done) fail(`${where}: a finger along it does not finish it (tol ${tol}, got ${T.p.toFixed(0)} of ${st.len.toFixed(0)})`);
      if (T.slips) fail(`${where}: a close finger slipped off (tol ${tol})`);
    }
  if (st.dot) return;
  const opts = { tol: 10, far: 24, grab: 14 };
  const [a, b] = [st.pts[0], st.pts.at(-1)];
  if (wrongEnd && Math.hypot(a[0] - b[0], a[1] - b[1]) > opts.grab * 1.5) {
    const T = tracker(st, opts);
    if (T.down(b) !== 'miss') fail(`${where}: starting at its end takes hold of the pen`);
  }
  const J = tracker(st, opts);
  J.down(a);
  const [dx, dy] = directionAt(st, 2);
  moveAlong(J, a, [a[0] - dy * 60, a[1] + dx * 60]);
  if (J.on || J.done) fail(`${where}: a jump off the path still holds the pen`);
}

// ---------- digits ----------
let strokeCount = 0;
for (const d of '0123456789') {
  if (!LETTERS[d]) {
    fail(`no strokes for "${d}"`);
    continue;
  }
  strokesOf(d).forEach((st, i) => {
    strokeCount++;
    checkStroke(st, `"${d}" stroke ${i + 1}`);
  });
}

// ---------- dot-to-dot pictures ----------
for (const [id, pic] of Object.entries(DOTS)) {
  const pts = pic.pts.map(place);
  if (pts.length < 5) fail(`dots "${id}": only ${pts.length} dots`);
  if (pts.length > 20) fail(`dots "${id}": ${pts.length} dots, more than 20`);
  pts.forEach((p, i) => {
    if (!inDotBox(p)) fail(`dots "${id}": dot ${i + 1} outside the box`);
    pts.forEach((q, j) => {
      if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 8) fail(`dots "${id}": dots ${i + 1} and ${j + 1} are too close`);
    });
  });
  if (!pic.word?.[0] || !pic.word?.[1]) fail(`dots "${id}": no word`);
  strokesOfDots(id).forEach((st, i) => {
    strokeCount++;
    if (st.len < 8) fail(`dots "${id}": line ${i + 1} is only ${st.len.toFixed(1)} long`);
    checkStroke(st, `dots "${id}" line ${i + 1}→${((i + 1) % pts.length) + 1}`, { wrongEnd: false, dots: true });
  });
  if (typeof pic.art(pic.pts) !== 'string') fail(`dots "${id}": no art`);
}

// ---------- levels ----------
for (const t of THINGS) if (!PICS[t]) fail(`no picture for the thing "${t}"`);
for (const lv of levels) {
  const name = `level ${lv.index + 1}`;
  const tip = tipOf(lv);
  if (tip && !TEXTS[tip]) fail(`${name}: no text "${tip}"`);
  if (lv.seq)
    for (const s of lv.seq) {
      const { row, answer, step } = parseSeq(s);
      if (row.filter((v) => v === null).length !== 1) fail(`${name}: "${s}" needs exactly one gap`);
      if (Math.abs(step) !== 1) fail(`${name}: "${s}" does not count by one`);
      const full = row.map((v) => (v === null ? answer : v)).map(Number);
      for (let i = 1; i < full.length; i++) if (full[i] - full[i - 1] !== step) fail(`${name}: "${s}" is not a counting row`);
    }
  if (lv.dots) for (const id of lv.dots) if (!DOTS[id]) fail(`${name}: no dot-to-dot "${id}"`);
  for (const lang of ['et', 'en'])
    for (let seed = 1; seed <= 50; seed++) {
      const items = makeItems(lv, lang, seed * 7919);
      if (!items.length) fail(`${name}: nothing to trace`);
      for (const it of items) {
        if (it.kind === 'dots') {
          if (!it.text) fail(`${name} (${lang}): "${it.id}" has no word`);
          continue;
        }
        const n = Number(it.text);
        if (!(n >= 0 && n <= 20) || String(n) !== it.text) fail(`${name}: "${it.text}" is not a number 0–20`);
        for (const ch of it.letters) if (!LETTERS[ch]) fail(`${name}: no strokes for "${ch}"`);
        if (it.after === 'count' && !(n >= 1 && n <= 9)) fail(`${name}: counting ${n} things`);
        if ((it.after === 'count' || it.after === 'pics') && !PICS[it.thing]) fail(`${name}: no thing to count for ${n}`);
      }
      const things = items.map((it) => it.thing).filter(Boolean);
      if (new Set(things).size !== things.length) fail(`${name}: the same thing twice`);
    }
  const show = lv.dots ? `dots ${lv.dots.map((id) => `${id} (1–${DOTS[id].pts.length})`).join(', ')}` : lv.seq ? `missing: ${lv.seq.join(' | ')}` : `${(Array.isArray(lv.items) ? lv.items : [...lv.items]).join(' ')}${lv.count ? ' + count' : ''}${lv.rocket ? ' (rocket)' : ''}`;
  console.log(`  ${String(lv.index + 1).padStart(2)}: ${show}${lv.guide ? '' : '   (no road)'}`);
}
console.log(bad ? `\n${bad} problem(s)` : `\nAll 10 digits, ${Object.keys(DOTS).length} dot-to-dot pictures (${strokeCount} strokes) and ${levels.length} levels are fine.`);
process.exit(bad ? 1 : 0);
