// Numbrirada: trace numbers with a finger (the tracing is Tähejälg's, games/tahejalg/). A big digit with a
// fat dotted road per stroke; the stroke to trace now has a green start dot, arrows and a little star at
// its end. The finger pulls the dot along the road and the ink follows (only along the road, src/trace.js).
// After a number: tap its things to count them, an empty plate for 0, ten-frames for 10–20, the missing
// number filled into its row, a rocket counting down. Dot-to-dot pictures use the same tracing: each line
// from one numbered dot to the next is a stroke. Krooks the frog holds the card. Screens: title -> play -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { levels, makeItems, tipOf } from './levels.js';
import { strokesOf, bboxOf, pathOf, LINES } from './letters.js';
import { DOTS, place, bboxOfDots, artOf } from './dots.js';
import { tracker, moveAlong, pointAt, directionAt } from './trace.js';
import { t, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
function tween(ms, f) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      f(k);
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}
const q = new URLSearchParams(location.search);
const r1 = (v) => Math.round(v * 10) / 10;

// ---------- saved progress: the best star count per finished level ----------
const SAVE = 'numbrirada.best';
let best = {};
try {
  best = JSON.parse(localStorage.getItem(SAVE)) || {};
} catch {}
function saveBest(i, stars) {
  best[i] = Math.max(best[i] || 0, stars);
  try {
    localStorage.setItem(SAVE, JSON.stringify(best));
  } catch {}
}
// ---------- stickers for the album on the lastenurk landing page (site/stickers.js lists them) ----------
const stickerCheck = (quiet = false) =>
  globalThis.LastenurkStickers.progress('numbrirada', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
stickerCheck(true);

function frontier() {
  let i = 0;
  while (i < levels.length - 1 && best[i]) i++;
  return i;
}

// ---------- state ----------
const OW = 360, OH = 500, OX = 180, OY = 215; // Krooks's block, and where his middle is in it
const CARD = { w: 250, h: 180, cy: 70 }; // the card he holds
const INKS = ['#ff6f91', '#ffa94d', '#5cc45a', '#4fa8e8', '#a878e8', '#f2b71f'];
let lv = null;
let items = []; // what this level traces
let ii = 0; // which item
let li = 0; // which letter of the item
let si = 0; // which stroke of the letter
let strokes = []; // the letter's strokes (src/letters.js)
let T = null; // the tracker of the stroke being traced
let slips = 0;
let busy = false;
let won = false;
let idle = 0;
let hinted = -1;
let mood = 'happy';
let moodTimer = 0;
let hintRun = 0;
let G = null; // layout
let pointer = null; // the finger being followed: { id, last }
let inkTick = 0;
let strokeRun = 0; // bumped when a stroke ends or the level changes: stale waits stop
let cardPic = false; // Krooks's card shows what comes after the item just traced
let counting = null; // tapping things to count them: { n, thing, done: [order], spots, resolve }

const board = $('board');
const playEl = $('play');
const item = () => items[ii];
const letter = () => item().letters[li];
const isDots = () => item()?.kind === 'dots';
// the box around what is traced now (a digit, or a whole dot-to-dot picture)
const bbNow = () => (isDots() ? bboxOfDots(item().id) : bboxOf(letter()));
const inkColour = () => INKS[(item().letters.length > 1 ? li : ii) % INKS.length];

// ---------- title screen ----------
function showTitle() {
  stopHint();
  endPointer();
  strokeRun++;
  playEl.hidden = true;
  $('win').hidden = true;
  $('title').hidden = false;
  lv = null;
  renderGrid();
}

function renderGrid() {
  const grid = $('levelGrid');
  grid.innerHTML = '';
  const open = frontier();
  levels.forEach((l, i) => {
    const b = document.createElement('button');
    b.className = 'lvl';
    let mark = '';
    if (best[i]) {
      b.classList.add('done');
      mark = '★'.repeat(best[i]) + '☆'.repeat(3 - best[i]);
    } else if (i === open) b.classList.add('next');
    if (i > open) {
      b.disabled = true;
      mark = '🔒';
    }
    b.innerHTML = `${i + 1}<small>${mark}</small>`;
    b.setAttribute('aria-label', t('ui.level', { n: i + 1 }));
    b.onclick = () => startLevel(i);
    grid.append(b);
  });
}

// a letter drawn on a card: its road and (optionally) its ink, k = scale
function cardLetter(ch, k, cy, { ink = null, draw = false } = {}) {
  const bb = bboxOf(ch);
  const top = Math.min(bb.y0, LINES.top), bottom = Math.max(bb.y1, LINES.base);
  const tx = -50 * k, ty = cy - ((top + bottom) / 2) * k;
  const sts = strokesOf(ch);
  const road = sts.map((s) => `<path d="${pathOf(s.pts)}" stroke="#ece4fb" stroke-width="15" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const inked = ink
    ? sts.map((s, i) => `<path ${draw ? `class="heroInk" pathLength="1" style="animation-delay:${0.3 + i * 0.6}s"` : ''} d="${pathOf(s.pts)}" stroke="${ink}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
    : '';
  return `<g transform="translate(${r1(tx)} ${r1(ty)}) scale(${k})">${road}${inked}</g>`;
}

// Krooks holding a card (title screen, win card)
function frogWith(face, moodName = 'happy') {
  return A.svg(
    `${A.frogBack(moodName)}<rect x="${-CARD.w / 2}" y="${CARD.cy - CARD.h / 2}" width="${CARD.w}" height="${CARD.h}" rx="28" fill="#fff"/>
     ${face}${A.frogFront(CARD.w, CARD.cy)}${A.lilyPad()}`,
    '-190 -225 380 440'
  );
}
const HERO = '1234567890';
let heroAt = 0;
function drawHero() {
  const ch = HERO[heroAt % HERO.length];
  $('hero').innerHTML = frogWith(cardLetter(ch, 1.45, CARD.cy, { ink: INKS[heroAt % INKS.length], draw: true }));
}
drawHero();
setInterval(() => {
  if ($('title').hidden) return;
  heroAt++;
  drawHero();
}, 3000);

// ---------- play screen ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  stopHint();
  endPointer();
  strokeRun++;
  cardPic = false;
  counting = null;
  lv = levels[i];
  items = makeItems(lv, lang, seed);
  ii = 0;
  slips = 0;
  won = false;
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  playEl.classList.remove('locked');
  $('badge').textContent = i + 1;
  $('hintBtn').classList.remove('glow');
  startItem();
  const tip = tipOf(lv);
  if (tip) toast(t(tip), 5000);
}

function startItem() {
  li = 0;
  startLetter();
}
function startLetter() {
  strokes = isDots() ? item().strokes : strokesOf(letter());
  si = 0;
  busy = false;
  mood = 'happy';
  hinted = -1;
  idle = 0;
  newTracker();
  setTip(roundTip());
  layout(true);
}
function newTracker() {
  T = tracker(strokes[si], { tol: 10, far: 25, grab: 14 });
  if (G) sizeTracker();
}

function roundTip() {
  if (!lv || !items.length) return '';
  const it = item();
  if (counting) return t('do.count');
  if (isDots()) {
    const n = strokes.length;
    return t('do.dots', { a: si + 1, b: ((si + 1) % n) + 1 });
  }
  if (it.row) return t('do.seq');
  if (it.letters.length > 1) return t('do.word', { w: it.text, L: letter() });
  return lv.guide ? t('do.trace') : t('do.free', { L: letter() });
}

// ---------- layout: Krooks on the left (wide screens) or on top (tall ones), the paper beside him ----------
function frameOf() {
  // one frame for the whole level, so its letters are all the same size (small letters without tall
  // parts fill it too: big letters are easier to trace)
  let x0 = 22, x1 = 78, y0 = Infinity, y1 = -Infinity;
  for (const it of items)
    for (const ch of it.letters) {
      const b = it.kind === 'dots' ? bboxOfDots(it.id) : bboxOf(ch);
      x0 = Math.min(x0, b.x0);
      x1 = Math.max(x1, b.x1);
      y0 = Math.min(y0, b.y0);
      y1 = Math.max(y1, b.y1);
    }
  const pad = items[0]?.kind === 'dots' ? 18 : 14;
  return { x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad };
}

function layout(enter = false) {
  if (!lv || !items.length) return;
  const r = $('boardWrap').getBoundingClientRect();
  const bw = Math.max(200, r.width), bh = Math.max(200, r.height);
  const wide = bw > bh * 1.05;
  let frog, area;
  if (wide) {
    const os = Math.min((bh - 10) / OH, (bw * 0.3) / OW);
    frog = { x: 6 + OX * os, y: (bh - OH * os) / 2 + OY * os, s: os };
    area = { x0: 12 + OW * os, y0: 4, x1: bw - 4, y1: bh - 4 };
  } else {
    const os = Math.min((bw * 0.8) / OW, (bh * 0.3) / OH);
    frog = { x: bw / 2, y: OY * os, s: os };
    area = { x0: 4, y0: OH * os + 6, x1: bw - 4, y1: bh - 4 };
  }
  const F = frameOf();
  const fw = F.x1 - F.x0, fh = F.y1 - F.y0;
  const aw = area.x1 - area.x0, ah = area.y1 - area.y0;
  const k = Math.min(aw / fw, ah / fh);
  const tx = area.x0 + (aw - fw * k) / 2 - F.x0 * k;
  const ty = area.y0 + (ah - fh * k) / 2 - F.y0 * k;
  // sizes in letter-box units, kept between finger-friendly sizes in screen pixels
  const road = Math.min(17, 62 / k);
  G = { bw, bh, frog, area, F, k, tx, ty, road, ink: road * 0.8, bead: Math.max(road * 0.56, 22 / k) };
  if (isDots()) G.bead = Math.max(Math.min(G.bead, dotSizes(DOTS[item().id].pts.map(place)).dmin * 0.42), 16 / k);
  board.setAttribute('viewBox', `0 0 ${bw} ${bh}`);
  board.innerHTML = `<g id="frogG"></g><g id="paperG"></g>
    <g id="letterG" transform="translate(${r1(tx)} ${r1(ty)}) scale(${k})"><g id="roadG"></g><g id="doneG"></g><g id="numG"></g><g id="curG"></g></g>
    <g id="countG"></g><g id="fx"></g><g id="hintG"></g>`;
  sizeTracker();
  drawOwl();
  drawPaper();
  drawLetter();
  if (counting) drawCount();
  if (enter) {
    const g = $('letterG');
    g.setAttribute('opacity', 0);
    tween(320, (kk) => g.isConnected && g.setAttribute('opacity', kk));
  }
}
function sizeTracker() {
  if (!T || !G) return;
  const { k, road } = G;
  const free = lv && !lv.guide;
  const tol = Math.max(road * 0.95, 32 / k) * (free ? 1.35 : 1);
  const grab = Math.max(road * 1.5, 46 / k);
  T.opts = { tol, far: Math.max(tol * 2.4, 80 / k), grab, ...(isDots() ? { endR: grab * 0.9, endAt: 0.4 } : {}) };
}

// the paper: a white card with the writing lines (top, middle, the line letters sit on)
function drawPaper() {
  const { F, k, tx, ty } = G;
  const X = (x) => tx + x * k, Y = (y) => ty + y * k;
  const x0 = X(F.x0), x1 = X(F.x1), y0 = Y(F.y0), y1 = Y(F.y1);
  const line = (y, dash, op) =>
    y > F.y0 && y < F.y1 ? `<path d="M${r1(x0 + 14)} ${r1(Y(y))} H${r1(x1 - 14)}" stroke="#c9b8ef" stroke-width="${Math.max(2, k * 0.6)}" ${dash ? `stroke-dasharray="${k * 3} ${k * 3}"` : ''} opacity="${op}"/>` : '';
  $('paperG').innerHTML = `<rect x="${r1(x0)}" y="${r1(y0 + 6)}" width="${r1(x1 - x0)}" height="${r1(y1 - y0)}" rx="28" fill="#e4d9f7"/>
    <rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(x1 - x0)}" height="${r1(y1 - y0)}" rx="28" fill="#fffdf8"/>
    ${isDots() ? '' : `${line(LINES.top, true, 0.6)}${line(LINES.base, false, 0.9)}`}`;
}

// the letter: every stroke's road, the finished strokes' ink, and the stroke being traced now
function drawLetter() {
  if (isDots()) return drawDots();
  const { road } = G;
  const guide = lv.guide;
  const dots = (s) => `<path d="${pathOf(s.pts)}" stroke="#b99af0" stroke-width="${r1(road * 0.2)}" stroke-dasharray="0 ${r1(road * 0.62)}" fill="none" stroke-linecap="round" opacity=".8"/>`;
  $('roadG').innerHTML = guide
    ? strokes.map((s) => `<path d="${pathOf(s.pts)}" stroke="#ece4fb" stroke-width="${road}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${s.dot ? '' : dots(s)}`).join('')
    : '';
  // the numbers of the strokes still to come
  $('numG').innerHTML = guide
    ? strokes
        .map((s, i) => {
          if (i <= si) return '';
          const [x, y] = s.pts[0];
          const rr = road * 0.42;
          return `<circle cx="${x}" cy="${y}" r="${r1(rr)}" fill="#d8caf5"/><text x="${x}" y="${r1(y + rr * 0.42)}" text-anchor="middle" font-size="${r1(rr * 1.25)}" class="cardText" fill="#fff" style="fill:#fff">${i + 1}</text>`;
        })
        .join('')
    : '';
  $('doneG').innerHTML = strokes
    .slice(0, si)
    .map((s) => inkPath(s.pts, inkColour()))
    .join('');
  drawCurrent();
}
// a dot-to-dot picture: every numbered dot, the lines drawn so far, the line being drawn now
function drawDots() {
  const { road } = G;
  const it = item();
  const pts = DOTS[it.id].pts.map(place);
  const n = pts.length;
  const target = (si + 1) % n;
  const { fs, rr, off } = dotSizes(pts);
  $('roadG').innerHTML = '';
  $('numG').innerHTML = pts
    .map(([x, y], i) => {
      // the number sits outside the picture, away from its middle
      const [nx, ny] = outward(pts, i);
      const lx = x + nx * off, ly = y + ny * off + fs * 0.34;
      const done = i <= si && !(i === 0 && si === 0);
      const next = lv.guide && i === target && !busy;
      const ring = next ? `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(rr * 2)}" fill="none" stroke="#ffa94d" stroke-width="${r1(rr * 0.5)}"><animate attributeName="r" values="${r1(rr * 1.6)};${r1(rr * 2.3)};${r1(rr * 1.6)}" dur="1s" repeatCount="indefinite"/></circle>` : '';
      const label = `<text x="${r1(lx)}" y="${r1(ly)}" text-anchor="middle" font-size="${r1(fs)}" class="dotNum" fill="${next ? '#e08f3c' : '#5b4e7a'}" stroke="#fffdf8" stroke-width="${r1(fs * 0.16)}" paint-order="stroke">${i + 1}</text>`;
      return `${ring}<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(rr)}" fill="${done ? '#4fae45' : '#8a6cc9'}"/>${label}`;
    })
    .join('');
  $('doneG').innerHTML = strokes
    .slice(0, si)
    .map((s) => inkPath(s.pts, inkColour()))
    .join('');
  drawCurrent();
}
// dots, numbers and the pen get smaller when the dots are close together
function dotSizes(pts) {
  let dmin = Infinity;
  pts.forEach((p, i) => pts.forEach((q, j) => j > i && (dmin = Math.min(dmin, Math.hypot(p[0] - q[0], p[1] - q[1])))));
  const road = G.road;
  const fs = Math.max(Math.min(road * 0.95, dmin * 0.62), 20 / G.k);
  return { fs, rr: Math.min(road * 0.3, dmin * 0.2), off: Math.min(road * 1.05, Math.max(dmin * 0.55, fs * 0.8)), dmin };
}
// the direction away from the outline at dot i (the bisector of its two lines, turned to the outside)
function outward(pts, i) {
  const n = pts.length, p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
  const norm = (v) => {
    const l = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / l, v[1] / l];
  };
  const e1 = norm([p[0] - a[0], p[1] - a[1]]), e2 = norm([b[0] - p[0], b[1] - p[1]]);
  let v = norm([e1[1] + e2[1], -(e1[0] + e2[0])]);
  if (!v[0] && !v[1]) v = [0, -1];
  const q = [p[0] + v[0] * 2, p[1] + v[1] * 2];
  // a point just outside must not be inside the outline
  let inside = false;
  for (let j = 0, k = n - 1; j < n; k = j++) {
    const [xj, yj] = pts[j], [xk, yk] = pts[k];
    if (yj > q[1] !== yk > q[1] && q[0] < ((xk - xj) * (q[1] - yj)) / (yk - yj) + xj) inside = !inside;
  }
  return inside ? [-v[0], -v[1]] : v;
}
// ink along some points (a single point is a round blob)
const inkPath = (pts, colour) =>
  `<path d="${pathOf(pts.length > 1 ? pts : [pts[0], [pts[0][0] + 0.01, pts[0][1]]])}" stroke="${colour}" stroke-width="${r1(G.ink * (isDots() ? 0.55 : 1))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

// the stroke being traced: a brighter road, arrows, the star at its end, the ink so far and the pen
function drawCurrent() {
  const g = $('curG');
  if (!g) return;
  if (!T || busy) {
    g.innerHTML = '';
    return;
  }
  const st = T.st;
  const { road, bead } = G;
  let html = '';
  if (lv.guide && !st.dot) {
    html += `<path d="${pathOf(st.pts)}" stroke="#fff0bd" stroke-width="${road}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    // arrows along the road
    const gap = road * 1.6;
    for (let s = gap * 0.9; s < st.len - road * 0.8; s += gap) {
      const [x, y] = pointAt(st, s), [dx, dy] = directionAt(st, s);
      const a = (Math.atan2(dy, dx) * 180) / Math.PI;
      const w = road * 0.22;
      html += `<path d="M${-w} ${-w * 1.3} L${w} 0 L${-w} ${w * 1.3}" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})" stroke="#f0a040" stroke-width="${r1(road * 0.16)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }
  if (!st.dot) {
    // a little star where the stroke ends
    const [ex, ey] = st.pts.at(-1);
    html += lv.guide ? A.star5(r1(ex), r1(ey), r1(road * 0.5), '#ffd36b', `opacity=".95"`) : '';
    html += `<g id="inkNow">${inkPath(inkPts(), inkColour())}</g>`;
  }
  // the pen: the green start dot with the stroke's number, pulled along by the finger
  const [px, py] = T.pen();
  const held = T.on;
  const rr = r1(bead * (held ? 1.12 : 1));
  const pulse = held ? '' : `<animate attributeName="r" values="${rr};${r1(rr * 1.14)};${rr}" dur="1.1s" repeatCount="indefinite"/>`;
  let arrow = '';
  if (!lv.guide && T.p === 0 && !st.dot && !isDots()) {
    // without a road: a single arrow pointing the way from the start dot
    const [dx, dy] = directionAt(st, 4);
    const a = (Math.atan2(dy, dx) * 180) / Math.PI;
    arrow = `<path d="M${rr * 1.3} 0 L${rr * 2.4} 0 M${rr * 1.9} ${-rr * 0.5} L${rr * 2.4} 0 L${rr * 1.9} ${rr * 0.5}" transform="translate(${r1(px)} ${r1(py)}) rotate(${r1(a)})" stroke="#f0a040" stroke-width="${r1(rr * 0.3)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  html += `${arrow}<g id="pen" transform="translate(${r1(px)} ${r1(py)})">
    <circle r="${rr}" fill="${held ? '#4fae45' : '#6fcf5f'}" stroke="#fff" stroke-width="${r1(rr * 0.16)}">${pulse}</circle>
    ${T.p === 0 && strokes.length > 1 ? `<text y="${r1(rr * 0.42)}" text-anchor="middle" font-size="${r1(rr * 1.2)}" class="cardText" style="fill:#fff">${si + 1}</text>` : ''}</g>`;
  g.innerHTML = html;
}
// the points of the ink so far
function inkPts() {
  const { pts, cum } = T.st;
  const out = [];
  for (let i = 0; i < pts.length && cum[i] <= T.p; i++) out.push(pts[i]);
  out.push(T.pen());
  return out;
}
// while tracing only the ink and the pen move
function updateInk() {
  const ink = $('inkNow'), pen = $('pen');
  if (!ink || !pen) return drawCurrent();
  ink.innerHTML = inkPath(inkPts(), inkColour());
  const [px, py] = T.pen();
  pen.setAttribute('transform', `translate(${r1(px)} ${r1(py)})`);
  const txt = pen.querySelector('text');
  if (txt) txt.remove();
}

// ---------- Krooks and his card ----------
function drawOwl() {
  const { x, y, s } = G.frog;
  const n = items.length;
  const sp = Math.min(40, 330 / n);
  const stars = Array.from({ length: n }, (_, i) => A.smallStar(r1((i - (n - 1) / 2) * sp), 250, r1(sp * 0.42), i < ii)).join('');
  $('frogG').setAttribute('transform', `translate(${r1(x)} ${r1(y)}) scale(${r1(s * 1000) / 1000})`);
  $('frogG').innerHTML = `<g id="frogBody">${A.frogBack(mood)}
    <g id="cardG"><rect x="${-CARD.w / 2}" y="${CARD.cy - CARD.h / 2 + 8}" width="${CARD.w}" height="${CARD.h}" rx="28" fill="#d8c8f5"/>
    <rect x="${-CARD.w / 2}" y="${CARD.cy - CARD.h / 2}" width="${CARD.w}" height="${CARD.h}" rx="28" fill="#fff"/><g id="cardFace"></g></g>
    ${A.frogFront(CARD.w, CARD.cy)}</g>${A.lilyPad()}<g id="stars">${stars}</g>`;
  $('frogBody').addEventListener('pointerdown', onOwl);
  drawCard();
}

// the card: the number (a two-digit one with the digit being traced underlined), the row with the missing
// number, or the next dot to go to; after an item, what comes after it (things, ten-frames, the picture …)
const cardText = (txt, fs, extra = '') => `<text class="cardText" y="${r1(CARD.cy + fs * 0.35)}" text-anchor="middle" font-size="${r1(fs)}" ${extra}>${txt}</text>`;
const inBox = (inner, w, h, k0 = 1) => {
  const k = Math.min(210 / w, 150 / h) * k0;
  return `<g transform="translate(0 ${CARD.cy}) scale(${r1(k * 100) / 100})">${inner}</g>`;
};
function rowText(it, filled) {
  const parts = it.row.map((v) => (v === null ? (filled ? `<tspan style="fill:#4fae45">${it.text}</tspan>` : `<tspan style="fill:#ffa94d">?</tspan>`) : v));
  const len = it.row.join(' ').length;
  return cardText(parts.join(' '), Math.min(110, 360 / (len * 0.62 + 0.3)), 'xml:space="preserve"');
}
function drawCard() {
  const face = $('cardFace');
  if (!face) return;
  const it = item();
  if (cardPic) {
    let pic = '';
    if (it.kind === 'dots') {
      const b = bboxOfDots(it.id);
      pic = inBox(`<g transform="translate(${r1(-(b.x0 + b.x1) / 2)} ${r1(-(b.y0 + b.y1) / 2)})">${artOf(it.id)}</g>`, b.x1 - b.x0, b.y1 - b.y0, 0.9);
    } else if (it.after === 'seq') pic = rowText(it, true);
    else if (it.after === 'ten') pic = `<g transform="translate(0 ${CARD.cy}) scale(${it.n > 10 ? 0.92 : 1.1})">${A.tenFrame(it.n)}</g>`;
    else if (it.after === 'rocket') pic = `<g id="rocketG" transform="translate(0 ${CARD.cy}) scale(.68)">${A.rocket(it.n === 0)}</g>`;
    else pic = `<g transform="translate(0 ${CARD.cy - 2}) scale(.8)">${A.countPic(it.n, it.thing || 'täht')}</g>`;
    face.innerHTML = `${pic}<g id="cardWord"></g>`;
    return;
  }
  if (it.kind === 'dots') {
    // the number of the dot to go to next
    const next = ((si + 1) % strokes.length) + 1;
    face.innerHTML = `<g transform="translate(-74 ${CARD.cy})">${A.star5(0, 0, 26, '#ffd36b')}</g>
      <path d="M-40 ${CARD.cy} h34 m-12 -12 l12 12 l-12 12" stroke="#ffa94d" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text class="cardText" x="44" y="${r1(CARD.cy + 130 * 0.35)}" text-anchor="middle" font-size="130">${next}</text>`;
    return;
  }
  if (it.row) {
    face.innerHTML = rowText(it, false);
    return;
  }
  if (it.letters.length > 1) {
    const fs = 140;
    const spans = it.letters.map((ch, i) => `<tspan ${i <= li ? `style="fill:${i < li ? INKS[i % INKS.length] : 'var(--ink)'}"` : 'class="todo"'}>${ch}</tspan>`).join('');
    face.innerHTML = `<text class="cardWord" y="${r1(CARD.cy + fs * 0.35)}" text-anchor="middle" font-size="${fs}">${spans}</text>
      <rect y="${r1(CARD.cy + fs * 0.42)}" width="0" height="9" rx="4.5" fill="#ffa94d"/>`;
    // an orange line under the digit being traced (the text is measured once it is on screen)
    try {
      const ext = face.querySelector('text').getExtentOfChar(li);
      const bar = face.querySelector('rect');
      bar.setAttribute('x', r1(ext.x + ext.width * 0.12));
      bar.setAttribute('width', r1(ext.width * 0.76));
    } catch {}
    return;
  }
  // a single digit: in print, as it looks in books
  face.innerHTML = cardText(it.text, 150);
}

function setMood(m, ms = 0) {
  mood = m;
  clearTimeout(moodTimer);
  const body = $('frogBody');
  if (body) {
    // only her face changes: redraw the back layer, keep the card
    const tmp = document.createElementNS(NS, 'g');
    tmp.innerHTML = A.frogBack(m);
    const card = $('cardG');
    while (body.firstChild && body.firstChild !== card) body.firstChild.remove();
    body.insertBefore(tmp, card);
  }
  if (ms) moodTimer = setTimeout(() => !won && setMood('happy'), ms);
}

// tapping Krooks: he croaks and the card wiggles
function onOwl(e) {
  e.preventDefault();
  e.stopPropagation();
  unlock();
  idle = 0;
  sfx.croak();
  wiggleCard();
}
function wiggleCard(amp = 8, ms = 700) {
  const card = $('cardG');
  if (!card) return Promise.resolve();
  return tween(ms, (k) => card.isConnected && card.setAttribute('transform', `rotate(${Math.sin(k * Math.PI * 4) * amp * (1 - k)} 0 ${CARD.cy}) translate(0 ${-Math.sin(k * Math.PI) * 14})`));
}

// ---------- tracing ----------
// the finger's place in letter-box units
function toBox(e) {
  const m = board.getScreenCTM();
  const p = m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : { x: e.clientX, y: e.clientY };
  return [(p.x - G.tx) / G.k, (p.y - G.ty) / G.k];
}
function onDown(e) {
  if (e.target.closest?.('#frogBody')) return;
  e.preventDefault();
  unlock();
  idle = 0;
  if (counting) return countTap(e);
  if (!lv || busy || won || !T || pointer) return;
  stopHint();
  pointer = { id: e.pointerId, last: toBox(e) };
  try {
    board.setPointerCapture(e.pointerId);
  } catch {}
  board.classList.add('tracing');
  const r = T.down(pointer.last);
  if (r === 'dot') return strokeDone();
  if (r === 'grab') {
    sfx.grab();
    drawCurrent();
    return;
  }
  // touched somewhere else: show where to start (no penalty)
  pokeBead();
}
function onMove(e) {
  if (!pointer || e.pointerId !== pointer.id || busy || won || !T) return;
  e.preventDefault();
  idle = 0;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of evs.length ? evs : [e]) {
    const qq = toBox(ev);
    const was = T.p;
    const r = moveAlong(T, pointer.last, qq, 1.5);
    pointer.last = qq;
    if (r === 'grab') {
      sfx.grab();
      drawCurrent();
    } else if (r === 'lost') {
      slips++;
      sfx.lost();
      toast(t('lost'), 1800);
      drawCurrent();
      return;
    } else if (r === 'done') return strokeDone();
    else if (r === 'move') {
      inkTick += T.p - was;
      if (inkTick > 9) {
        inkTick = 0;
        sfx.ink(T.p / T.st.len);
      }
    }
  }
  updateInk();
}
function onUp(e) {
  if (!pointer || e.pointerId !== pointer.id) return;
  endPointer();
  drawCurrent();
}
function endPointer() {
  if (pointer) {
    try {
      board.releasePointerCapture(pointer.id);
    } catch {}
  }
  pointer = null;
  board.classList.remove('tracing');
  T?.up();
}
board.addEventListener('pointerdown', onDown);
board.addEventListener('pointermove', onMove);
board.addEventListener('pointerup', onUp);
board.addEventListener('pointercancel', onUp);

// the pen hops to show where to begin
function pokeBead(quiet = false) {
  const pen = $('pen');
  if (!pen) return;
  sfx.tap();
  if (T.p === 0 && !quiet) toast(t('start'), 1600);
  const [px, py] = T.pen();
  tween(420, (k) => pen.isConnected && pen.setAttribute('transform', `translate(${r1(px)} ${r1(py)}) scale(${1 + 0.35 * Math.sin(k * Math.PI)})`));
}

// a stroke is finished: it turns solid, then the next one starts (or the letter is done)
function strokeDone() {
  const st = T.st;
  const id = ++strokeRun;
  $('doneG')?.insertAdjacentHTML('beforeend', inkPath(st.pts, inkColour()));
  const [ex, ey] = st.pts.at(-1);
  sfx.stroke();
  sparkle(G.tx + ex * G.k, G.ty + ey * G.k, '#ffd36b', 0.6);
  if (si + 1 < strokes.length) {
    si++;
    // (a finger still down takes the next pen by sliding onto it)
    newTracker();
    drawLetter();
    if (isDots()) {
      drawCard();
      setTip(roundTip());
    } else if (si === 1 && strokes.length > 2) toast(t('yes.stroke'), 900);
    return;
  }
  endPointer();
  letterDone(id);
}

async function letterDone(id) {
  busy = true;
  drawCurrent();
  const it = item();
  const last = li + 1 >= it.letters.length;
  const bb = bbNow();
  const cx = G.tx + ((bb.x0 + bb.x1) / 2) * G.k, cy = G.ty + ((bb.y0 + bb.y1) / 2) * G.k;
  sparkle(cx, cy, inkColour(), 1.6);
  sfx.yes();
  setMood('yay', 1800);
  wiggleCard();
  // the letter bounces
  const g = $('letterG');
  const base = g.getAttribute('transform');
  tween(600, (k) => g.isConnected && g.setAttribute('transform', `translate(0 ${-Math.sin(k * Math.PI) * 26}) ${base}`));
  if (!last) {
    // the next letter of the word
    await wait(900);
    if (id !== strokeRun || !lv) return;
    li++;
    startLetter();
    return;
  }
  await wait(450);
  if (id !== strokeRun || !lv) return;
  const n = it.n;
  if (it.kind === 'dots') {
    // the picture fills in and comes alive
    const art = document.createElementNS(NS, 'g');
    art.innerHTML = artOf(it.id);
    art.setAttribute('opacity', 0);
    $('numG').innerHTML = '';
    $('letterG').append(art);
    sfx.whoosh();
    await tween(500, (k) => art.isConnected && art.setAttribute('opacity', k));
    if (id !== strokeRun || !lv) return;
    cardPic = true;
    drawCard();
    const w = it.text;
    toast(t(w[0] === w[0].toUpperCase() ? 'yes.dotsName' : 'yes.dots', { w }), 2600);
    await spellOnCard(w);
    await wait(600);
  } else if (it.after === 'count') {
    toast(t('yes.count', { L: it.text }), 2000);
    await countThings(it, id);
    if (id !== strokeRun || !lv) return;
    cardPic = true;
    drawCard();
    toast(t('yes.counted', { n }), 2400);
    sfx.yes();
    await wait(900);
  } else {
    cardPic = true;
    drawCard();
    if (it.after === 'zero') toast(t('yes.zero'), 2600);
    else if (it.after === 'ten') toast(n === 10 || n === 20 ? t('yes.ten0', { n }) : t('yes.ten', { n, k: n - 10 }), 2600);
    else if (it.after === 'seq') toast(t('yes.seq', { L: it.text }), 2600);
    else if (it.after === 'rocket') {
      toast(t(n === 0 ? 'yes.liftoff' : 'yes.rocket', { L: it.text }), 2000);
      if (n === 0) await liftOff();
      else wiggleCard(5, 500);
    } else toast(t('yes.pics', { L: it.text }), 2400);
    await wait(it.after === 'rocket' ? 500 : 900);
  }
  if (id !== strokeRun || !lv) return;
  fillStar(ii);
  sfx.star();
  await wait(900);
  if (id !== strokeRun || !lv) return;
  cardPic = false;
  ii++;
  if (ii >= items.length) return win();
  startItem();
}

// the rocket on the card takes off
async function liftOff() {
  const g = $('rocketG');
  if (!g) return;
  sfx.whoosh();
  await tween(1100, (k) => g.isConnected && g.setAttribute('transform', `translate(${Math.sin(k * 40) * 3 * (1 - k)} ${CARD.cy - 520 * k * k}) scale(.68)`));
}

// ---------- counting: the number's things appear on the paper, each tap counts one ----------
function countThings(it, id) {
  return new Promise((resolve) => {
    counting = { n: it.n, thing: it.thing, done: [], resolve, id };
    stopHint();
    hinted = -1;
    idle = 0;
    const g = $('letterG');
    tween(300, (k) => g.isConnected && g.setAttribute('opacity', 1 - k * 0.9));
    setTip(t('do.count'));
    drawCount(true);
  });
}
// where the things sit: rows inside the paper, as on the card
function countSpots() {
  const { F, k, tx, ty } = G;
  const x0 = tx + F.x0 * k, x1 = tx + F.x1 * k, y0 = ty + F.y0 * k, y1 = ty + F.y1 * k;
  const n = counting.n;
  const wide = x1 - x0 > (y1 - y0) * 1.15;
  const rows = wide ? { 1: [1], 2: [2], 3: [3], 4: [4], 5: [3, 2], 6: [3, 3], 7: [4, 3], 8: [4, 4], 9: [5, 4] }[n] : { 1: [1], 2: [1, 1], 3: [2, 1], 4: [2, 2], 5: [2, 1, 2], 6: [2, 2, 2], 7: [3, 2, 2], 8: [3, 3, 2], 9: [3, 3, 3] }[n];
  const cw = (x1 - x0) / Math.max(...rows), ch = (y1 - y0) / rows.length;
  const size = Math.min(cw, ch, 220) * 0.78;
  const out = [];
  rows.forEach((m, ri) => {
    for (let i = 0; i < m; i++) out.push({ x: (x0 + x1) / 2 + (i - (m - 1) / 2) * cw, y: y0 + ch * (ri + 0.5), size });
  });
  return out;
}
function drawCount(enter = false) {
  const g = $('countG');
  if (!g || !counting) return;
  counting.spots = countSpots();
  g.innerHTML = counting.spots
    .map(({ x, y, size }, i) => {
      const at = counting.done.indexOf(i);
      const badge = at >= 0 ? `<g transform="translate(${r1(size * 0.36)} ${r1(-size * 0.36)})"><circle r="${r1(size * 0.2)}" fill="${INKS[at % INKS.length]}" stroke="#fff" stroke-width="${r1(size * 0.03)}"/><text y="${r1(size * 0.08)}" text-anchor="middle" font-size="${r1(size * 0.24)}" class="dotNum" fill="#fff">${at + 1}</text></g>` : '';
      return `<g class="thing" data-i="${i}" transform="translate(${r1(x)} ${r1(y)})" ${enter ? 'opacity="0"' : ''}><g class="thingPic"><circle r="${r1(size * 0.5)}" fill="#fff" opacity="${at >= 0 ? 0.9 : 0}"/><g transform="scale(${r1((size / 200) * 1000) / 1000})">${A.PICS[counting.thing] || A.PICS['täht']}</g></g>${badge}</g>`;
    })
    .join('');
  if (enter)
    [...g.children].forEach((c, i) =>
      setTimeout(() => {
        c.setAttribute('opacity', 1);
        sfx.pop();
      }, 120 + i * 110)
    );
}
function countTap(e) {
  if (!counting.spots) return;
  const m = board.getScreenCTM();
  const p = m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : { x: e.clientX, y: e.clientY };
  let hit = -1, bestD = Infinity;
  counting.spots.forEach(({ x, y, size }, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < size * 0.62 && d < bestD && !counting.done.includes(i)) (hit = i), (bestD = d);
  });
  if (hit < 0) return;
  stopHint();
  counting.done.push(hit);
  sfx.spell(counting.done.length - 1);
  drawCount();
  const thing = $('countG').children[hit]?.querySelector('.thingPic');
  const { x, y, size } = counting.spots[hit];
  if (thing) tween(380, (k) => thing.isConnected && thing.setAttribute('transform', `translate(0 ${-Math.sin(k * Math.PI) * size * 0.2})`));
  toast(String(counting.done.length), 900);
  if (counting.done.length === counting.n) {
    const c = counting;
    sparkle(x, y, '#ffd36b', 1);
    setTimeout(() => {
      if (counting !== c) return;
      counting = null;
      $('countG').innerHTML = '';
      c.resolve();
    }, 700);
  }
}


// the word on a label over the bottom of the card: its letters appear one by one, the first one coloured
async function spellOnCard(word) {
  const g = $('cardWord');
  if (!g) return;
  const fs = Math.min(44, 210 / (word.length * 0.6 + 0.4));
  g.setAttribute('transform', `translate(0 ${CARD.cy + CARD.h / 2 + 6})`);
  g.innerHTML = `<rect x="-118" y="-50" width="236" height="66" rx="22" fill="#fff" stroke="#9ddc8a" stroke-width="5"/>
    <text class="spell" text-anchor="middle" font-size="${r1(fs)}">${[...word].map((ch, i) => `<tspan class="${i ? 'rest' : 'first'}" ${i ? '' : `font-size="${r1(fs * 1.25)}"`}>${ch === ' ' ? '\u00a0' : ch}</tspan>`).join('')}</text>`;
  const spans = g.querySelectorAll('tspan');
  for (let i = 0; i < spans.length; i++) {
    if (!spans[i].isConnected) return;
    spans[i].classList.add('on');
    sfx.spell(i);
    await wait(i ? 120 : 240);
  }
}

function fillStar(i) {
  const st = $('stars')?.children[i];
  if (!st) return;
  st.setAttribute('fill', '#ffd36b');
  st.setAttribute('stroke', '#ffd36b');
  const bb = st.getBBox();
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  tween(400, (k) => st.setAttribute('transform', `translate(${cx} ${cy}) scale(${1 + 0.6 * Math.sin(k * Math.PI)}) translate(${-cx} ${-cy})`));
}

// ---------- finished ----------
async function win() {
  won = true;
  stopHint();
  playEl.classList.add('locked');
  const stars = slips <= Math.max(items.length, lv.dots ? 2 : 0) ? 3 : 2; // tracing is never punished much: at least two stars
  saveBest(lv.index, stars);
  const i = lv.index, last = i === levels.length - 1;
  await wait(300);
  setMood('yay');
  sfx.win();
  confetti();
  const body = $('frogBody');
  if (body) await tween(900, (k) => body.isConnected && body.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(k * Math.PI * 3)) * 30})`));
  await wait(300);
  if (!lv || lv.index !== i || !won) return;
  const texts = items.map((it) => it.text);
  const fs = texts.join(' ').length > 9 ? 60 : texts.join(' ').length > 5 ? 80 : 110;
  const lastIt = items.at(-1);
  let face = `<text class="cardText" y="${CARD.cy + fs * 0.35}" text-anchor="middle" font-size="${fs}">${texts.join(' ')}</text>`;
  if (lv.rocket) face = `<g transform="translate(0 ${CARD.cy}) scale(.68)">${A.rocket(true)}</g>`;
  else if (lastIt.kind === 'dots') {
    const b = bboxOfDots(lastIt.id);
    const k = Math.min(200 / (b.x1 - b.x0), 150 / (b.y1 - b.y0)) * 0.9;
    face = `<g transform="translate(0 ${CARD.cy}) scale(${r1(k * 100) / 100}) translate(${r1(-(b.x0 + b.x1) / 2)} ${r1(-(b.y0 + b.y1) / 2)})">${artOf(lastIt.id)}</g>`;
  } else if (lastIt.row) face = `<text class="cardText" y="${CARD.cy + 90 * 0.35}" text-anchor="middle" font-size="90">${items.map((it) => it.text).join(' ')}</text>`;
  $('winPic').innerHTML = frogWith(face, 'yay');
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}

// ---------- hints: a hand slides along the stroke from the pen to its end ----------
function stopHint() {
  hintRun++;
  $('hand').hidden = true;
  const h = $('hintG');
  if (h) h.innerHTML = '';
}
// a point of the letter on the screen
function screenAt(x, y) {
  const p = new DOMPoint(G.tx + x * G.k, G.ty + y * G.k).matrixTransform(board.getScreenCTM());
  return { x: p.x, y: p.y };
}
function handAt({ x, y }) {
  const hand = $('hand');
  hand.style.left = `${x - 20}px`;
  hand.style.top = `${y - 6}px`;
  hand.hidden = false;
}
async function showHint() {
  if (counting) return countHint();
  if (won || !T || busy || pointer) return;
  stopHint();
  const id = hintRun;
  const st = T.st;
  const hand = $('hand');
  hand.classList.add('glide');
  handAt(screenAt(...T.pen()));
  pokeBead(true);
  await wait(700);
  const from = T.p, ms = Math.max(700, (st.len - from) * 22);
  if (!st.dot)
    await tween(ms, (k) => {
      if (id !== hintRun) return;
      handAt(screenAt(...pointAt(st, from + (st.len - from) * ease(k))));
    });
  await wait(600);
  hand.classList.remove('glide');
  if (id === hintRun) stopHint();
}

// counting: the hand taps the next thing not counted yet
async function countHint() {
  stopHint();
  const id = hintRun;
  const i = counting.spots?.findIndex((_, j) => !counting.done.includes(j));
  if (i == null || i < 0) return;
  const { x, y } = counting.spots[i];
  const p = new DOMPoint(x, y).matrixTransform(board.getScreenCTM());
  handAt({ x: p.x, y: p.y });
  await wait(1200);
  if (id === hintRun) stopHint();
}

// the hand comes by itself when the child waits (soon on the first levels, later afterwards)
setInterval(() => {
  if (!lv || won || pointer || playEl.hidden || !$('win').hidden) return;
  if (counting) {
    idle += 0.25;
    if (idle > 5) {
      idle = 0;
      countHint();
    }
    return;
  }
  if (busy) return;
  idle += 0.25;
  const wait = lv.index < 2 ? 4 : 9;
  if (idle > wait && hinted !== si * 100 + li + ii * 10000) {
    hinted = si * 100 + li + ii * 10000;
    idle = 0;
    showHint();
  }
}, 250);

// ---------- little helpers ----------
function sparkle(cx, cy, color, size = 1) {
  const fx = $('fx');
  if (!fx) return;
  const n = size > 1 ? 14 : 8;
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', (j % 3 ? 7 : 10) * Math.min(1.3, size));
    c.setAttribute('fill', j % 2 ? '#fff' : color);
    if (j % 2) c.setAttribute('stroke', color), c.setAttribute('stroke-width', 2);
    fx.append(c);
    tween(600, (k) => {
      c.setAttribute('cx', cx + Math.cos(a) * 90 * size * ease(k));
      c.setAttribute('cy', cy + Math.sin(a) * 90 * size * ease(k));
      c.setAttribute('opacity', 1 - k);
    }).then(() => c.remove());
  }
}

let toastTimer = 0;
function setTip(text) {
  clearTimeout(toastTimer);
  const el = $('tip');
  el.classList.remove('say');
  el.textContent = text;
}
function toast(text, ms = 2600) {
  const el = $('tip');
  el.textContent = text;
  el.classList.remove('say');
  void el.offsetWidth;
  el.classList.add('say');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('say');
    if (lv && !won) el.textContent = roundTip();
  }, ms);
}

function confetti() {
  const box = $('confetti');
  const colors = ['#ff8fa8', '#ffd36b', '#7cc4f0', '#7ccf6a', '#b99af0', '#ffb15c'];
  const letters = '0123456789';
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    if (i % 4 === 0) {
      c.className = 'l';
      c.textContent = letters[Math.floor(Math.random() * letters.length)];
      c.style.color = colors[i % colors.length];
    } else c.style.background = colors[i % colors.length];
    box.append(c);
    setTimeout(() => c.remove(), 3600);
  }
}

// ---------- wiring ----------
$('playBtn').onclick = () => {
  unlock();
  startLevel(frontier());
};
$('levelsBtn').onclick = showTitle;
$('hintBtn').onclick = () => {
  unlock();
  $('hintBtn').classList.remove('glow');
  showHint();
};
const muteBtn = $('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.onclick = () => {
  const m = toggleMute();
  muteBtn.textContent = m ? '🔇' : '🔊';
};
// a new size (turning the tablet, the tip growing a line): lay out again, the ink so far stays
let lastSize = '';
new ResizeObserver(() => {
  const r = $('boardWrap').getBoundingClientRect();
  const size = `${Math.round(r.width)}x${Math.round(r.height)}`;
  if (size === lastSize) return;
  lastSize = size;
  if (!lv || playEl.hidden || !T) return;
  stopHint();
  layout();
}).observe($('boardWrap'));
window.addEventListener('pointerdown', unlock, { once: true });

function showLang() {
  for (const b of document.querySelectorAll('.langs button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  $('cornerBtn').href = `../../?lang=${lang}`;
}
for (const b of document.querySelectorAll('.langs button'))
  b.onclick = () => {
    setLang(b.dataset.lang);
    showLang();
    renderGrid();
  };
applyText();
showLang();

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) $('cornerBtn').hidden = false;

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes its pictures;
// &auto traces by itself with real pointer events (a wobbly finger), &auto=slip also wanders far off once
// per stroke, &auto=stop stays on the win card; &fast=3 traces faster
if (q.has('level')) startLevel(Math.max(0, Math.min(levels.length - 1, Number(q.get('level')) - 1)));
else showTitle();
if (q.has('auto')) {
  const mode = q.get('auto');
  const speed = Number(q.get('fast')) || 1;
  let running = false;
  const fire = (type, x, y) => {
    const { x: cx, y: cy } = screenAt(x, y);
    board.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: cy, buttons: type === 'pointerup' ? 0 : 1 }));
  };
  async function traceOne() {
    running = true;
    const st = T.st, mine = T;
    const wob = () => (Math.random() - 0.5) * T.opts.tol * 0.8;
    let [x, y] = T.pen();
    fire('pointerdown', x + wob() * 0.3, y + wob() * 0.3);
    let slipAt = mode === 'slip' && !st.dot ? st.len * 0.5 : -1;
    for (let s = T.p; T === mine && !mine.done && s <= st.len + 2; s += 2.2 * speed) {
      await new Promise(requestAnimationFrame);
      if (T !== mine || won) break;
      if (slipAt > 0 && s > slipAt) {
        // wander far off, lift, and come back to the pen
        slipAt = -1;
        const [px, py] = pointAt(st, s);
        fire('pointermove', px + 80, py + 80);
        fire('pointerup', px + 80, py + 80);
        await wait(400);
        [x, y] = T.pen();
        fire('pointerdown', x, y);
        s = T.p;
        continue;
      }
      [x, y] = pointAt(st, Math.min(s, st.len));
      fire('pointermove', x + wob(), y + wob());
    }
    if (pointer) fire('pointerup', x, y);
    running = false;
  }
  setInterval(() => {
    if (!lv || playEl.hidden) return;
    if (won) {
      if (!$('win').hidden && mode !== 'stop') $('nextBtn').click();
      return;
    }
    if (counting && counting.spots && !running) {
      const i = counting.spots.findIndex((_, j) => !counting.done.includes(j));
      if (i >= 0) {
        const { x, y } = counting.spots[i];
        const p = new DOMPoint(x, y).matrixTransform(board.getScreenCTM());
        board.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 8, pointerType: 'touch', isPrimary: true, clientX: p.x, clientY: p.y, buttons: 1 }));
      }
      return;
    }
    if (!busy && T && !T.done && !running) traceOne();
  }, 150);
}

// lets a test script see the state
window.__nr = () => ({ lv: lv && lv.index, items: items.map(({ strokes: _s, ...it }) => it), ii, li, si, won, busy, slips, counting: counting && { n: counting.n, done: counting.done.length }, T: T && { p: T.p, len: T.st.len, on: T.on, done: T.done, opts: T.opts }, G, pen: T && screenAt(...T.pen()), path: T && T.st.pts.map((p) => screenAt(...p)), at: (x, y) => screenAt(x, y) });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
