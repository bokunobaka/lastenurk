// Rexi kell: turn the hands of a big cuckoo clock to the time on the card, and Rex does what he does at that time of the day;
// the sky behind goes on from dawn to night. Also: which picture or clock is right, and putting the day in order (see levels.js).
// A wrong time costs nothing but stars: Rex waits, a hint shows where the hand goes. Screens: title -> play -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { SCENES, BOX } from './scenes.js';
import { levels, makeRounds, ACTS } from './levels.js';
import * as T from './time.js';
import { t, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const q = new URLSearchParams(location.search);
const FAST = Number(q.get('fast')) || 1; // dev: everything quicker
const { clamp, mix, smooth: ease, C, CLOCK } = A;
const wait = (ms) => new Promise((r) => setTimeout(r, ms / FAST));
function tween(ms, f) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp(((now - t0) * FAST) / ms);
      f(k);
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

// ---------- saved progress: the best star count per finished level ----------
const SAVE = 'rexi-kell.best';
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
const stickerCheck = (quiet = false) =>
  globalThis.LastenurkStickers.progress('rexi-kell', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
stickerCheck(true);
function frontier() {
  let i = 0;
  while (i < levels.length - 1 && best[i]) i++;
  return i;
}

// ---------- state ----------
let lv = null;
let rounds = [];
let ri = 0;
let round = null; // see makeRounds()
let G = null; // layout
let mistakes = 0;
let slips = 0; // mistakes in this round
let missed = new Set(); // the same wrong answer counts once
let busy = false;
let won = false;
let idle = 0;
let guided = false;
let roundId = 0;
let hintRun = 0;
let restTimer = 0;
// The hands, in minutes: `h` is what the hour hand shows, `m` the minute hand; `toH`, `toM` where they are going. When no hand is
// held they agree (h % 60 = m % 60). While the hour hand is turned by itself the minute hand stands still.
let hands = { h: 0, m: 0, toH: 0, toM: 0 };
let grab = null; // { id, hand: 'hour' | 'minute', last: angle of the finger, raw: minutes, not snapped }
let drag = null; // a picture being carried in "put in order": { j, id, dx, dy, x, y, sx, sy, moved }
let placed = []; // order: per place, the card in it or null

const board = $('board');
const playEl = $('play');
const isTurning = () => lv?.mode === 'set' || lv?.mode === 'later';

// ---------- the sky ----------
let skyAt = 480, skyRun = 0;
const STARS = Array.from({ length: 46 }, (_, i) => A.star((i * 379) % 1000, (i * i * 47 + i * 83) % 620, 4 + ((i * 7) % 6))).join('');
$('stars').setAttribute('viewBox', '0 0 1000 1000');
$('stars').innerHTML = STARS;
function paintSky(at) {
  skyAt = at;
  const h = T.mod(at, 1440) / 60, [top, low] = A.skyColors(at), dark = A.starry(at);
  $('sky').style.background = `linear-gradient(${top}, ${A.between(top, low)} 50%, ${low} 88%)`;
  $('sky').style.setProperty('--hill', A.blend('#9ddb85', '#353a7c', dark * 0.62));
  $('stars').style.opacity = dark;
  const w = innerWidth, y = innerHeight, r = clamp(Math.min(w, y) * 0.07, 30, 60);
  const arc = (p) => [mix(-r, w + r, p), y * 0.85 - Math.sin(p * Math.PI) * y * 0.72];
  const s = (h - 5) / 14.2, m = T.mod(h - 18.6, 24) / 12;
  $('orbs').innerHTML = (s > 0 && s < 1 ? A.sun(...arc(s), r) : '') + (m < 1 ? A.moon(...arc(m), r) : '');
}
// the day only goes forward; `ms` = 0 sets the sky at once
function goSky(at, ms = 1800) {
  const run = ++skyRun, from = skyAt, by = T.mod(at - from, 1440);
  if (!ms || !by) return paintSky(at);
  return tween(ms, (k) => run === skyRun && paintSky(from + by * ease(k)));
}

// ---------- title screen ----------
function leave() {
  roundId++;
  clearTimeout(restTimer);
  stopHint();
  drag = grab = null;
}
function showTitle() {
  leave();
  playEl.hidden = true;
  $('win').hidden = true;
  $('title').hidden = false;
  lv = null;
  goSky(750, 0);
  renderGrid();
  drawHero();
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
const handsAt = (at, r) => `<g transform="rotate(${T.minuteAngle(at)})">${A.minuteHand(r)}</g><g transform="rotate(${T.hourAngle(at)})">${A.hourHand(r)}</g>${A.knob(r)}`;
const wholeClock = (at) => `${A.house(true)}${A.skyWindow(at)}<g transform="translate(${CLOCK.x} ${CLOCK.y})">${handsAt(at, CLOCK.r)}</g>`;
// the clock on the title screen is right: it shows the time it is now
function drawHero() {
  const d = new Date();
  $('hero').innerHTML = A.svg(`${wholeClock(d.getHours() * 60 + d.getMinutes())}<g transform="translate(-172 632) scale(1.35)">${A.rex({ arm: 0.7, mouth: 0.4 })}</g>`, '-430 -10 930 650');
}

// ---------- play screen ----------
// the levels where something is new: the hand of the hint comes by itself when the child waits
const NEW = ['tip.first', 'tip.pick', 'tip.order', 'tip.find', 'tip.later', 'tip.half'];
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  leave();
  lv = levels[i];
  rounds = makeRounds(lv, seed);
  ri = 0;
  mistakes = 0;
  won = false;
  guided = NEW.includes(lv.tip);
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  $('badge').textContent = i + 1;
  goSky(rounds[0].slots ? rounds[0].slots[0].at : rounds[0].start, 0);
  startRound();
  if (lv.tip) toast(t(lv.tip), 7000);
}
const roundTip = () => (round ? t(`do.${lv.mode}`) : '');

async function startRound() {
  const id = ++roundId;
  stopHint();
  clearTimeout(restTimer);
  round = rounds[ri];
  slips = 0;
  missed = new Set();
  drag = grab = null;
  idle = 0;
  busy = true;
  placed = [null, null, null];
  hands = { h: round.start, m: round.start, toH: round.start, toM: round.start };
  $('hintBtn').classList.remove('glow');
  setTip(roundTip());
  goSky(round.slots ? round.slots[0].at : round.start, 900);
  layout();
  const parts = [...board.querySelectorAll('.pop')];
  for (const el of parts) el.setAttribute('transform', 'scale(0)');
  sfx.whoosh();
  await Promise.all(parts.map((el, j) => wait(j * 90).then(() => tween(380, (k) => el.isConnected && el.setAttribute('transform', `scale(${pop(k)})`)))));
  if (id !== roundId) return;
  // a new size of the window may have redrawn everything meanwhile
  for (const el of board.querySelectorAll('.pop')) el.removeAttribute('transform');
  busy = false;
}
const pop = (k) => (k < 1 ? Math.max(0.001, 1.14 * Math.sin((k * Math.PI) / 2) - 0.14 * k * k) : 1);

// ---------- layout ----------
const RATIO = BOX.h / BOX.w;
function layout() {
  if (!lv || !round) return;
  const r = $('boardWrap').getBoundingClientRect();
  const bw = Math.max(200, r.width), bh = Math.max(160, r.height);
  const wide = bw / bh > 1.12;
  const W = wide ? (bw / bh) * 640 : 640;
  const H = wide ? 640 : Math.max(570, (bh / bw) * 640);
  G = { W, H, wide, cards: [], slots: [] };
  // the clock, a 500 × 640 house with its middle at (x, y), and what is left for the rest
  const clockIn = (x, y, w, h) => {
    const s = Math.min(w / CLOCK.w, h / CLOCK.h);
    G.clock = { x: x + w / 2 - (CLOCK.w / 2) * s, y: y + h / 2 - (CLOCK.h / 2) * s, s };
  };
  const mode = lv.mode;
  if (mode === 'order') {
    // three places with their clocks, three pictures; on a tall screen side by side, else one above the other
    if (!wide && H > 1150) {
      // a phone held upright: the clocks above their places, everything as big as it goes
      const row = H / 3, w = Math.min(306, (row - 140) / RATIO), h = w * RATIO, y0 = (row - h - 128) / 2;
      for (let i = 0; i < 3; i++) {
        const y = row * i + y0 + 124 + h / 2;
        G.slots.push({ x: 6 + w / 2, y, w, clock: { x: w / 2 - 16, y: row * i + y0 + 60, r: 52 } });
        G.cards.push({ x: W - w / 2 - 6, y, w });
      }
    } else if (!wide && H > 720) {
      const row = (H - 20) / 3, w = Math.min(262, (row - 24) / RATIO);
      for (let i = 0; i < 3; i++) {
        const y = 10 + row * (i + 0.5);
        G.slots.push({ x: 100 + w / 2, y, w, clock: { x: 47, y, r: 38 } });
        G.cards.push({ x: W - w / 2 - 4, y, w });
      }
    } else {
      const cr = Math.min(52, H * 0.08), w = Math.min((W - 40) / 3 - 16, (H - cr * 2.3 - 70) / 2 / RATIO);
      const gap = Math.min(60, (W - w * 3) / 4), free = H - cr * 2.24 - 2 * w * RATIO, y0 = free * 0.2;
      for (let i = 0; i < 3; i++) {
        const x = W / 2 + (i - 1) * (w + gap);
        G.slots.push({ x, y: y0 + cr * 2.24 + 10 + (w * RATIO) / 2, w, clock: { x, y: y0 + cr * 1.12, r: cr } });
        G.cards.push({ x, y: H - free * 0.2 - (w * RATIO) / 2, w });
      }
    }
  } else if (mode === 'pick') {
    if (wide) {
      clockIn(W - 500, 0, 490, H);
      const L = W - 510, cols = L > 900 ? 3 : 1, w = Math.min(cols === 3 ? L / 3 - 24 : L - 20, cols === 3 ? 420 : (H / 3 - 34) / RATIO);
      for (let i = 0; i < 3; i++) G.cards.push(cols === 3 ? { x: L * ((i + 0.5) / 3), y: H / 2, w } : { x: L / 2, y: (H * (i + 0.5)) / 3 - 7, w });
    } else {
      const col = H > 1180, h = col ? H - 660 : (200 * RATIO + 60);
      const w = col ? Math.min(330, (h / 3 - 32) / RATIO) : 200;
      const two = col && h < 700; // two above, one below: bigger than three in a column
      const w2 = Math.min(300, (h / 2 - 34) / RATIO);
      for (let i = 0; i < 3; i++)
        G.cards.push(!col ? { x: 107 + i * 213, y: (h - 14) / 2, w } : two ? { x: i === 2 ? 320 : 160 + i * 320, y: (h / 2) * (Math.floor(i / 2) + 0.5) - 8, w: w2 } : { x: 320, y: (h / 3) * (i + 0.5) - 8, w });
      clockIn(10, h + 6, 620, H - h - 8);
    }
  } else {
    // the picture, the card with the time, and the clock (or three clocks to choose from)
    let zone; // where the clock or the clocks go
    if (wide) {
      const cw = mode === 'find' ? Math.min(520, W * 0.54) : 490, L = W - cw - 24;
      zone = [W - cw - 6, 0, cw, H];
      if (L > 900) {
        const w = Math.min(L - 350, 560 / RATIO);
        G.scene = { x: (L - w - 330) / 2, y: (H - w * RATIO) / 2, w };
        G.cue = { x: G.scene.x + w + 20, y: H / 2 - 200, w: 310, h: 400 };
      } else {
        const w = Math.min(L, (H - 190) / RATIO), h = w * RATIO, ch = Math.min(210, H - h - 24), y = (H - h - ch - 18) / 2;
        G.scene = { x: (L - w) / 2, y, w };
        G.cue = { x: (L - w) / 2, y: y + h + 18, w, h: ch };
      }
    } else if (H > 1150) {
      const ch = 176, w = Math.min(624, (H - ch - 660) / RATIO), h = w * RATIO;
      G.scene = { x: (W - w) / 2, y: 0, w };
      G.cue = { x: (W - w) / 2, y: h + 14, w, h: ch };
      zone = [10, h + ch + 24, 620, H - h - ch - 26];
    } else {
      const w = 392, h = w * RATIO;
      G.scene = { x: 4, y: 0, w };
      G.cue = { x: w + 18, y: 0, w: 640 - w - 22, h };
      zone = [10, h + 12, 620, H - h - 14];
    }
    if (mode === 'find') {
      const [x, y, w, h] = zone, R = Math.min(w / 4.7, h / 4.6), up = R * 1.95;
      for (let i = 0; i < 3; i++) G.cards.push({ x: x + w / 2 + (i === 0 ? 0 : i === 1 ? -1.18 : 1.18) * R, y: y + h / 2 + (i === 0 ? -up / 2 : up / 2) + (i ? R * 0.12 : -R * 0.12), r: R });
    } else clockIn(...zone);
  }
  draw();
}

// a picture in a rounded frame, w wide, its middle at (0, 0)
const framed = (id, k, w, cls = 'still') =>
  `<g transform="scale(${w / BOX.w}) translate(${-BOX.w / 2} ${-BOX.h / 2})"><rect x="-12" y="0" width="${BOX.w + 24}" height="${BOX.h + 26}" rx="48" fill="#3b2e5a" opacity=".18"/><rect x="-12" y="-12" width="${BOX.w + 24}" height="${BOX.h + 24}" rx="46" fill="#fff"/><g class="pic ${cls}" clip-path="url(#box)">${SCENES[id].draw(k)}</g></g>`;

function draw() {
  board.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
  const parts = [`<defs><clipPath id="box"><rect width="${BOX.w}" height="${BOX.h}" rx="36"/></clipPath></defs>`];
  if (G.scene) {
    const { x, y, w } = G.scene;
    parts.push(`<g id="sceneG" transform="translate(${x + w / 2} ${y + (w * RATIO) / 2})"><g class="pop">${framed(round.act, 0, w - 16, '')}</g></g>`);
    parts.push(`<g transform="translate(${G.cue.x + G.cue.w / 2} ${G.cue.y + G.cue.h / 2})"><g class="pop">${cueCard(G.cue.w - 8, G.cue.h - 8)}</g></g>`);
  }
  if (G.clock) {
    const { x, y, s } = G.clock, { x: cx, y: cy, r } = CLOCK, turning = isTurning();
    parts.push(`<g id="clockG" transform="translate(${x} ${y}) scale(${s})">${A.house(lv.step < 60)}<g id="windowG">${A.skyWindow(turning ? T.mod(round.start, 1440) : round.at)}</g>
      <g transform="translate(${cx} ${cy})"><g id="passedG"></g><g id="ghostG"></g><g id="handsG"></g><g id="hintHand"></g>${turning ? `<circle id="face" r="${r + 20}" fill="#fff" fill-opacity="0"/>` : ''}</g><g id="birdG"></g></g>`);
  }
  if (lv.mode === 'find') round.clocks.forEach((at, j) => parts.push(`<g class="choice" data-j="${j}" transform="translate(${G.cards[j].x} ${G.cards[j].y})"><g class="pop"><g class="in">${A.clock(at, G.cards[j].r * 0.88, { still: lv.step === 60 })}</g></g></g>`));
  if (lv.mode === 'pick')
    round.cards.forEach((c, j) => {
      const { x, y, w } = G.cards[j], label = lv.step === 60 ? T.hour12(c.at) : T.digital(c.at), h = Math.max(40, w * 0.19), lw = h * (lv.step === 60 ? 1.45 : 2.1);
      parts.push(`<g class="choice" data-j="${j}" transform="translate(${x} ${y})"><g class="pop"><g class="in">${framed(c.act, SCENES[c.act].pose, w - 14)}
        <g transform="translate(0 ${(w * RATIO) / 2 - 4})"><rect x="${-lw / 2}" y="${-h / 2}" width="${lw}" height="${h}" rx="${h / 2}" fill="#fff" stroke="${C.red}" stroke-width="4"/><text class="big-num" y="${h * 0.29}" text-anchor="middle" font-size="${h * 0.84}" fill="${C.redD}">${label}</text></g></g></g></g>`);
    });
  if (lv.mode === 'order') {
    parts.push('<g id="slotsG"></g>');
    round.cards.forEach((c, j) => parts.push(`<g class="piece" data-j="${j}"><g class="pop"><g class="in">${framed(c.act, SCENES[c.act].pose, G.cards[j].w - 14)}</g></g></g>`));
  }
  board.innerHTML = `${parts.join('')}<g id="fx"></g><g id="hintG"></g>`;
  if (G.clock) drawHands();
  if (isTurning()) {
    $('face').addEventListener('pointerdown', onFace);
    if (slips >= 3) drawGhost();
  }
  if (lv.mode === 'order') {
    drawSlots();
    round.cards.forEach((_, j) => (place(j), pieceEl(j).addEventListener('pointerdown', (e) => onPiece(e, j))));
  }
  for (const el of board.querySelectorAll('.choice')) el.addEventListener('pointerdown', (e) => onChoice(e, Number(el.dataset.j)));
}

// what time it should be: a clock to copy, "kell 7", 7:30, or the clock now and how many hours to go on
function cueCard(w, h) {
  const flat = w > h * 1.15;
  const box = `<rect x="${-w / 2}" y="${-h / 2 + 8}" width="${w}" height="${h}" rx="34" fill="#3b2e5a" opacity=".18"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="34" fill="#fff"/>`;
  const text = (s, x, y, size, fill = C.ink, max = 0) => `<text class="big-num" x="${x}" y="${y + size * 0.34}" text-anchor="middle" font-size="${size}" fill="${fill}" ${max && s.length * size * 0.52 > max ? `textLength="${max}" lengthAdjust="spacingAndGlyphs"` : ''}>${s}</text>`;
  const phone = (x, y, tall) => `<rect x="${x - tall * 1.33}" y="${y - tall / 2}" width="${tall * 2.66}" height="${tall}" rx="${tall * 0.2}" fill="${C.night}"/>${text(T.digital(round.at), x, y + tall * 0.02, tall * 0.84, '#ffe08a')}`;
  const words = T.timeWords(round.at, lang);
  if (lv.cue === 'clock') {
    const r = flat ? Math.min(h * 0.39, w * 0.2) : Math.min(w * 0.36, h * 0.33);
    if (!flat) return `${box}<g transform="translate(0 ${-h * 0.11})">${A.clock(round.at, r, { still: lv.step === 60 })}</g>${text(words, 0, h * 0.38, Math.min(30, w * 0.13), C.soft, w - 24)}`;
    const room = w - r * 2.5 - 34;
    return `${box}<g transform="translate(${-w / 2 + r * 1.12 + 16} -2)">${A.clock(round.at, r, { still: lv.step === 60 })}</g>${text(words, w / 2 - 14 - room / 2, 0, Math.min(38, h * 0.24), C.soft, room)}`;
  }
  if (lv.cue === 'kell') {
    const size = Math.min(h * 0.74, w * 0.6), small = size * 0.32, first = lang === 'et', hour = String(T.hour12(round.at));
    if (!flat) return `${box}${text(t('cue.kell'), 0, first ? -h * 0.33 : h * 0.36, small, C.soft)}${text(hour, 0, first ? h * 0.09 : -h * 0.08, size, C.redD)}`;
    const wide = size * 0.6 * hour.length, tw = small * (first ? 2 : 3.6), x0 = -(wide + tw + 14) / 2;
    return `${box}${text(t('cue.kell'), first ? x0 + tw / 2 : x0 + wide + 14 + tw / 2, size * 0.2, small, C.soft)}${text(hour, first ? x0 + tw + 14 + wide / 2 : x0 + wide / 2, 0, size, C.redD)}`;
  }
  if (lv.cue === 'digital') return `${box}${phone(0, -h * 0.1, Math.min(h * 0.56, w * 0.33))}${text(words, 0, h * 0.35, Math.min(28, h * 0.15), C.soft, w - 24)}`;
  // later: the clock now, an arrow, and a sunny dot for every hour
  const later = t(`later.${round.plus}`), n = round.plus;
  const go = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 -26 H18 V-52 L70 0 L18 52 V26 H-62 Q-70 26 -70 18 V-18 Q-70 -26 -62 -26Z" fill="${C.yellow}" stroke="${C.yellowD}" stroke-width="5" stroke-linejoin="round"/>${text(`+${n}`, -10, 1, 52, C.redD)}</g>`;
  if (!flat) return `${box}<g transform="translate(0 ${-h * 0.2})">${A.clock(round.from, Math.min(w * 0.3, h * 0.235), { still: lv.step === 60 })}</g>${go(0, h * 0.2, Math.min(0.8, h / 380))}${text(later, 0, h * 0.41, Math.min(25, w * 0.11), C.soft, w - 24)}`;
  const r = Math.min(h * 0.38, w * 0.17), rx = w * 0.19;
  return `${box}<g transform="translate(${-w / 2 + r * 1.12 + 18} -2)">${A.clock(round.from, r, { still: lv.step === 60 })}</g>${go(rx, -h * 0.12, Math.min(1.1, h / 175))}${text(later, rx, h * 0.33, Math.min(27, h * 0.16), C.soft, w * 0.56)}`;
}

// ---------- the hands ----------
function drawHands() {
  const g = $('handsG'), r = CLOCK.r;
  if (!g) return;
  g.innerHTML = `<g transform="rotate(${hands.m * 6})">${A.minuteHand(r, isTurning() && lv.step === 60)}</g><g transform="rotate(${hands.h / 2})">${A.hourHand(r)}</g>${A.knob(r)}`;
  // "so many hours later": what has gone by since the first time fills up like slices of a cake
  if (lv.mode === 'later') {
    const by = clamp(hands.h - round.from, 0, 700), R = r * 0.62, a0 = round.from / 2;
    const at = (d) => `${(Math.sin((d * Math.PI) / 180) * R).toFixed(1)} ${(-Math.cos((d * Math.PI) / 180) * R).toFixed(1)}`;
    let s = by > 3 ? `<path d="M0 0 L${at(a0)} A${R} ${R} 0 ${by > 360 ? 1 : 0} 1 ${at(a0 + by / 2)}Z" fill="${C.yellow}" opacity=".75"/>` : '';
    for (let i = 0; by > 3 && i * 60 <= by + 1; i++) s += `<path d="M0 0 L${at(a0 + i * 30)}" stroke="${C.orangeD}" stroke-width="3"/>`;
    $('passedG').innerHTML = s;
  }
}
// two faint hands at the right time
function drawGhost() {
  const r = CLOCK.r;
  if ($('ghostG')) $('ghostG').innerHTML = `<g class="ghost" opacity=".5">${lv.step < 60 ? `<g transform="rotate(${T.minuteAngle(round.at)})">${A.minuteHand(r)}</g>` : ''}<g transform="rotate(${T.hourAngle(round.at)})">${A.hourHand(r)}</g></g>`;
}
const facePoint = (e) => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('handsG').getScreenCTM().inverse());
  return { a: T.mod((Math.atan2(p.x, -p.y) * 180) / Math.PI, 360), d: Math.hypot(p.x, p.y), x: p.x, y: p.y };
};
// how far a point is from a hand
function farFrom(p, angle, len) {
  const a = (angle * Math.PI) / 180, k = clamp(p.x * Math.sin(a) - p.y * Math.cos(a), 0, len);
  return Math.hypot(p.x - Math.sin(a) * k, p.y + Math.cos(a) * k);
}
function onFace(e) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (busy || won || grab) return;
  const p = facePoint(e), r = CLOCK.r;
  if (p.d < r * 0.09) return;
  stopHint();
  clearTimeout(restTimer);
  let hand = 'hour';
  if (lv.step < 60) {
    const dh = farFrom(p, T.hourAngle(hands.h), r * A.HOUR_LEN), dm = farFrom(p, T.minuteAngle(hands.m), r * A.MINUTE_LEN);
    // on top of both (or near neither) the short hand is meant close to the middle, the long one further out
    if (Math.abs(dh - dm) < r * 0.07) hand = p.d > r * A.HOUR_LEN ? 'minute' : 'hour';
    else hand = dm < dh ? 'minute' : 'hour';
  }
  // the hand comes to the finger, wherever on the face it is: forward, unless back is clearly nearer
  const from = hand === 'hour' ? T.hourAngle(hands.toH) : T.minuteAngle(hands.toM);
  let by = T.turn(from, p.a);
  if (by < -150) by += 360;
  grab = { id: e.pointerId, hand, last: p.a, raw: hand === 'hour' ? hands.toH : hands.toM };
  $('face').classList.add('held');
  turnBy(by);
}
function turnBy(deg) {
  const { hand } = grab;
  grab.raw += hand === 'hour' ? deg * 2 : deg / 6;
  if (hand === 'hour') hands.toH = grab.raw;
  else {
    hands.toH += deg / 6;
    hands.toM = grab.raw;
  }
  spin();
}
window.addEventListener('pointermove', (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  const p = facePoint(e);
  if (p.d < CLOCK.r * 0.09) return; // too near the middle to tell the angle
  const by = T.turn(grab.last, p.a);
  grab.last = p.a;
  if (by) turnBy(by);
});
function letGo(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const { hand } = grab;
  grab = null;
  $('face')?.classList.remove('held');
  if (hand === 'hour') hands.toH = T.snapHour(hands.toH, T.mod(hands.toM, 60));
  else {
    const m = T.snap(hands.toM, lv.step);
    hands.toH += m - hands.toM;
    hands.toM = m;
    hands.toH = T.snapHour(hands.toH, T.mod(m, 60)); // they have to agree to the minute
  }
  sfx.settle();
  spin();
  if (T.sameFace(hands.toH, round.at)) return right();
  // not there (yet): only when the hand has rested for a while is it an answer
  const id = roundId;
  clearTimeout(restTimer);
  restTimer = setTimeout(() => id === roundId && !grab && !busy && restedWrong(), 2600 / FAST);
}
window.addEventListener('pointerup', letGo);
window.addEventListener('pointercancel', letGo);

let spinning = false;
function spin() {
  if (spinning) return;
  spinning = true;
  let last = performance.now();
  const step = (now) => {
    const k = 1 - Math.exp((-(now - last) * FAST) / 45);
    last = now;
    const h0 = hands.h, m0 = hands.m;
    hands.h += (hands.toH - hands.h) * k;
    hands.m += (hands.toM - hands.m) * k;
    const near = Math.abs(hands.toH - hands.h) < 0.08 && Math.abs(hands.toM - hands.m) < 0.08;
    if (near) {
      hands.h = hands.toH;
      hands.m = hands.toM;
    }
    if (lv && $('handsG')) {
      // the hour hand clicks at every hour, the minute hand ticks every five minutes
      const crossed = (a, b, n) => Math.floor(a / n + 0.01) !== Math.floor(b / n + 0.01);
      if (crossed(h0, hands.h, 60)) sfx.tock();
      else if (crossed(m0, hands.m, 5) || (m0 === hands.m && crossed(h0, hands.h, 15))) sfx.tick();
      drawHands();
    }
    if (near) spinning = false; // the next move of the finger starts it again
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function slip(key) {
  if (!missed.has(key)) {
    missed.add(key);
    mistakes++;
    slips++;
  }
  sfx.no();
  if (slips >= 2) $('hintBtn').classList.add('glow');
}
const sentence = (s) => s[0].toUpperCase() + s.slice(1);
function restedWrong() {
  slip(T.face(hands.toH));
  toast(t('oops.set', { now: T.itIs(hands.toH, lang) }), 3600);
  const el = board.querySelector('#sceneG .pop');
  tween(420, (k) => el?.isConnected && el.setAttribute('transform', `rotate(${Math.sin(k * Math.PI * 4) * 2.2 * (1 - k)})`));
  if (slips >= 3) drawGhost();
}

// ---------- right! ----------
// The scene (or the card that was chosen) comes alive: k runs from 0 to 1
function comeAlive(pic, act) {
  const id = roundId, s = SCENES[act], sounds = [...s.sounds].sort((a, b) => a[0] - b[0]);
  pic.classList.remove('still');
  return tween(s.ms, (k) => {
    if (id !== roundId) return;
    while (sounds.length && k >= sounds[0][0]) sfx[sounds.shift()[1]]();
    // a new size of the window draws the picture again
    const el = pic.isConnected ? pic : board.querySelector('#sceneG .pic') ?? null;
    if (el) el.innerHTML = s.draw(k);
  });
}
// Pteri comes out of the window and calls; the bell strikes the hour while the numbers light up one after another
async function callHour(at) {
  const id = roundId, n = T.hour12(at), m = T.mod(at, 60);
  if ($('windowG')) $('windowG').innerHTML = A.skyWindow(at);
  const bird = $('birdG'), { wx, wy } = CLOCK;
  const show = (k) => bird?.isConnected && (bird.innerHTML = k > 0.01 ? `<g transform="translate(${wx} ${wy + 6 - 10 * k}) scale(${0.95 * k})">${A.pteri}</g>` : '');
  sfx.cuckoo();
  await tween(300, (k) => id === roundId && show(pop(k)));
  if (m === 0)
    for (let i = 1; i <= n; i++) {
      if (id !== roundId) return;
      sfx.bell();
      light(i);
      if (i % 3 === 1) tween(230, (k) => id === roundId && show(1 + 0.12 * Math.sin(k * Math.PI)));
      await wait(270);
    }
  else {
    for (let i = 0; i < m / 15; i++) sfx.bell((i * 0.32) / FAST, true);
    light(((m / 15) * 3) % 12 || 12);
    await wait(900);
  }
  await wait(700);
  if (id === roundId) await tween(260, (k) => id === roundId && show(1 - k));
}
function light(h) {
  const el = board.querySelector(`#clockG .num[data-h="${h}"]`);
  if (!el) return;
  el.classList.remove('lit');
  void el.getBoundingClientRect();
  el.classList.add('lit');
}
const yesText = () => `${sentence(T.itIs(round.at, lang))}. ${ACTS[round.act][lang]}`;

async function right() {
  const id = roundId;
  busy = true;
  stopHint();
  clearTimeout(restTimer);
  if ($('ghostG')) $('ghostG').innerHTML = '';
  await wait(260);
  if (id !== roundId) return;
  toast(yesText(), 6000);
  if (G.clock) sparkle(G.clock.x + CLOCK.x * G.clock.s, G.clock.y + CLOCK.y * G.clock.s, C.yellow, 14, 250 * G.clock.s);
  goSky(round.at, 2200);
  await Promise.all([callHour(round.at), comeAlive(board.querySelector('#sceneG .pic'), round.act)]);
  await wait(350);
  if (id === roundId) nextRound();
}
async function nextRound() {
  const id = roundId;
  if (ri + 1 >= rounds.length) return win();
  const parts = [...board.querySelectorAll('.pop')];
  await tween(220, (k) => parts.forEach((el) => el.isConnected && el.setAttribute('opacity', 1 - k)));
  if (id !== roundId) return;
  ri++;
  startRound();
}

// ---------- choosing: which picture (pick) or which clock (find) ----------
async function onChoice(e, j) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (busy || won) return;
  stopHint();
  const id = roundId, el = board.querySelector(`.choice[data-j="${j}"]`), inner = el.querySelector('.in');
  if (j !== round.answer) {
    slip(j);
    toast(lv.mode === 'find' ? t('oops.find', { words: T.timeWords(round.clocks[j], lang) }) : t('oops.pick'), 3600);
    tween(420, (k) => inner.isConnected && inner.setAttribute('transform', `translate(${Math.sin(k * Math.PI * 5) * 10 * (1 - k)} 0)`));
    if (slips >= 3) showHint();
    return;
  }
  busy = true;
  sfx.tap();
  board.append(el, $('fx')); // over its neighbours
  for (const o of board.querySelectorAll('.choice')) if (o !== el) o.classList.add('off');
  sparkle(G.cards[j].x, G.cards[j].y, C.yellow, 12, 170);
  toast(yesText(), 6000);
  goSky(round.at, 1600);
  tween(420, (k) => inner.isConnected && inner.setAttribute('transform', `scale(${1 + 0.1 * pop(k)})`));
  await Promise.all([callHour(round.at), comeAlive(board.querySelector(lv.mode === 'find' ? '#sceneG .pic' : `.choice[data-j="${j}"] .pic`), round.act)]);
  await wait(350);
  if (id === roundId) nextRound();
}

// ---------- putting the day in order ----------
const pieceEl = (j) => board.querySelector(`.piece[data-j="${j}"]`);
const slotOf = (j) => placed.indexOf(j);
const home = (j) => (slotOf(j) >= 0 ? G.slots[slotOf(j)] : G.cards[j]);
const place = (j) => pieceEl(j).setAttribute('transform', `translate(${home(j).x} ${home(j).y})`);
function drawSlots() {
  $('slotsG').innerHTML = G.slots
    .map((s, i) => {
      const h = s.w * RATIO, next = placed.indexOf(null) === i, at = round.slots[i].at, day = T.isDay(at);
      const c = s.clock, side = c.y === s.y;
      const badge = side ? [c.x, c.y - c.r * 1.12 - 27] : [c.x + c.r * 1.12 + 32, c.y];
      return `<rect x="${s.x - s.w / 2 + 6}" y="${s.y - h / 2 + 5}" width="${s.w - 12}" height="${h - 10}" rx="28" fill="${next ? '#fff8dc' : '#fff'}" fill-opacity="${next ? 0.95 : 0.55}" stroke="${next ? C.orange : '#8fa9cf'}" stroke-width="5" stroke-dasharray="14 11"/>
        <g transform="translate(${c.x} ${c.y})">${A.clock(at, c.r, { still: true })}</g><circle cx="${badge[0]}" cy="${badge[1]}" r="22" fill="${A.skyColors(at)[0]}" stroke="#fff" stroke-width="4"/>${day ? A.sun(...badge, 10) : A.moon(...badge, 14)}`;
    })
    .join('');
}
function boardPoint(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
function onPiece(e, j) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (busy || won || drag || slotOf(j) >= 0 || pieceEl(j).dataset.flying) return;
  stopHint();
  sfx.tap();
  const p = boardPoint(e), at = G.cards[j];
  drag = { j, id: e.pointerId, dx: at.x - p.x, dy: at.y - p.y, x: at.x, y: at.y, sx: p.x, sy: p.y, moved: false };
  pieceEl(j).classList.add('held');
  $('fx').before(pieceEl(j));
}
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const p = boardPoint(e);
  if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 14) drag.moved = true;
  if (!drag.moved) return;
  drag.x = clamp(p.x + drag.dx, 60, G.W - 60);
  drag.y = clamp(p.y + drag.dy, 50, G.H - 50);
  pieceEl(drag.j).setAttribute('transform', `translate(${drag.x} ${drag.y}) scale(1.05)`);
});
function drop(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const { j, x, y, moved } = drag;
  drag = null;
  pieceEl(j).classList.remove('held');
  let i = -1;
  if (!cancelled && !moved) i = placed.indexOf(null);
  else if (!cancelled) {
    let d = G.slots[0].w * 0.7;
    G.slots.forEach((s, k) => {
      const far = Math.hypot(s.x - x, s.y - y);
      if (placed[k] === null && far < d) (d = far), (i = k);
    });
  }
  if (i < 0) return fly(j, { x, y });
  if (round.cards[j] === round.slots[i]) put(j, i, { x, y });
  else refuse(j, i, { x, y }, moved);
}
window.addEventListener('pointerup', (e) => drop(e, false));
window.addEventListener('pointercancel', (e) => drop(e, true));
async function fly(j, from, ms = 260) {
  const el = pieceEl(j), id = roundId;
  el.dataset.flying = '1';
  await tween(ms, (k) => {
    if (!el.isConnected) return;
    const e = ease(k), to = home(j);
    el.setAttribute('transform', `translate(${mix(from.x, to.x, e)} ${mix(from.y, to.y, e)}) scale(${1.05 - 0.05 * k})`);
  });
  delete el.dataset.flying;
  if (id === roundId && el.isConnected) place(j);
}
async function put(j, i, from) {
  const id = roundId;
  placed[i] = j;
  drawSlots();
  const ready = placed.indexOf(null) < 0;
  if (ready) busy = true;
  await fly(j, from);
  if (id !== roundId) return;
  sfx.knock();
  sfx.bell(0.05, true);
  sparkle(G.slots[i].x, G.slots[i].y, C.yellow, 8, 130);
  if (!ready) return;
  await wait(400);
  // the whole day once more: each picture comes alive in its turn, and the sky goes along
  toast(t('yes.order'), 9000);
  for (let s = 0; s < 3; s++) {
    if (id !== roundId) return;
    const { act, at } = round.slots[s];
    goSky(at, 900);
    const el = pieceEl(placed[s]);
    $('fx').before(el);
    sfx.cuckoo();
    tween(300, (k) => el.isConnected && el.querySelector('.in').setAttribute('transform', `scale(${1 + 0.08 * ease(k)})`));
    await comeAlive(el.querySelector('.pic'), act);
    if (el.isConnected) el.querySelector('.in').removeAttribute('transform');
  }
  await wait(300);
  if (id === roundId) nextRound();
}
async function refuse(j, i, from, moved) {
  const id = roundId, el = pieceEl(j);
  slip(`${i} ${j}`);
  toast(t('oops.order'), 3600);
  el.dataset.flying = '1';
  const at = moved ? G.slots[i] : from;
  await tween(420, (k) => el.isConnected && el.setAttribute('transform', `translate(${at.x + Math.sin(k * Math.PI * 5) * 12 * (1 - k)} ${at.y})`));
  delete el.dataset.flying;
  if (id !== roundId) return;
  if (moved) await fly(j, at);
  else place(j);
  if (id === roundId && slips >= 3) showHint();
}

// ---------- finished ----------
async function win() {
  won = true;
  const id = ++roundId, i = lv.index, last = i === levels.length - 1;
  const stars = mistakes <= 2 ? 3 : mistakes <= 6 ? 2 : 1;
  saveBest(i, stars);
  sfx.win();
  confetti();
  await wait(700);
  if (id !== roundId) return;
  $('winPic').innerHTML = A.svg(`${wholeClock(rounds.at(-1).slots?.[2].at ?? round.at)}<g transform="translate(-196 632) scale(1.4)">${A.rex({ arm: 1, mouth: 0.8, eye: 'happy', head: -5 })}</g>`, '-470 0 970 640');
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}

// ---------- hints: a hand shows the way ----------
function stopHint() {
  hintRun++;
  $('hand').hidden = true;
  if ($('hintG')) $('hintG').innerHTML = '';
  if ($('hintHand')) $('hintHand').innerHTML = '';
}
function screenAt({ x, y }, el = board) {
  const p = new DOMPoint(x, y).matrixTransform(el.getScreenCTM());
  return { x: p.x, y: p.y };
}
// a point on the face, `f` of the way out, in screen pixels
const onDial = (deg, f) => screenAt({ x: Math.sin((deg * Math.PI) / 180) * CLOCK.r * f, y: -Math.cos((deg * Math.PI) / 180) * CLOCK.r * f }, $('handsG'));
const pointer = (s) => {
  $('hand').style.left = `${s.x - 20}px`;
  $('hand').style.top = `${s.y - 2}px`;
};
const glow = (x, y, w, h, rx = 30) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${C.orange}" stroke-width="9" stroke-dasharray="18 12" class="glowBox"/>`;
async function showHint() {
  if (won || busy || drag || grab || !round) return;
  stopHint();
  const id = hintRun, hand = $('hand'), on = () => id === hintRun;
  if (isTurning()) {
    const mv = T.nextMove(hands.toH, round.at), r = CLOCK.r;
    if (!mv) return;
    const minute = mv.hand === 'minute', a0 = minute ? T.minuteAngle(hands.toM) : T.hourAngle(hands.toH), by = minute ? mv.by * 6 : mv.by / 2, f = minute ? 0.6 : 0.38;
    hand.hidden = false;
    for (let k = 0; k < 2 && on(); k++) {
      pointer(onDial(a0, f));
      await wait(500);
      await tween(1300, (u) => {
        if (!on()) return;
        const a = a0 + by * ease(u);
        pointer(onDial(a, f));
        $('hintHand').innerHTML = `<g transform="rotate(${a})" opacity=".45">${minute ? A.minuteHand(r) : A.hourHand(r)}</g>`;
      });
      await wait(600);
    }
  } else {
    const order = lv.mode === 'order', i = placed.indexOf(null), j = order ? round.cards.indexOf(round.slots[i]) : round.answer;
    const a = G.cards[j], b = order ? G.slots[i] : a, w = a.r ? a.r * 2.3 : a.w + 8, h = a.r ? w : a.w * RATIO + 8;
    $('hintG').innerHTML = glow(a.x, a.y, w, h, a.r ? w / 2 : 34) + (order ? glow(b.x, b.y, w, h, 34) : '');
    pointer(screenAt(a));
    hand.hidden = false;
    for (let k = 0; k < 2 && on(); k++) {
      pointer(screenAt(a));
      await wait(500);
      await tween(900, (u) => on() && pointer(screenAt(order ? { x: mix(a.x, b.x, ease(u)), y: mix(a.y, b.y, ease(u)) } : { x: a.x, y: a.y + Math.sin(u * Math.PI * 2) * 12 })));
      await wait(350);
    }
  }
  if (on()) stopHint();
}
setInterval(() => {
  if (!lv || won || busy || drag || grab || playEl.hidden) return;
  idle += 0.25;
  if (guided && idle > 7) {
    idle = -6;
    showHint();
  }
}, 250);

// ---------- little helpers ----------
function sparkle(cx, cy, color, n = 12, far = 150) {
  const fx = $('fx');
  if (!fx) return;
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', j % 3 ? 7 : 10);
    c.setAttribute('fill', j % 2 ? '#fff' : color);
    fx.append(c);
    tween(600, (k) => {
      c.setAttribute('cx', cx + Math.cos(a) * far * ease(k));
      c.setAttribute('cy', cy + Math.sin(a) * far * ease(k));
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
function toast(text, ms = 2800) {
  const el = $('tip');
  el.textContent = text;
  el.classList.remove('say');
  void el.offsetWidth;
  el.classList.add('say');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('say');
    if (lv && !won) el.textContent = roundTip();
  }, ms / FAST);
}
function confetti() {
  const box = $('confetti');
  const colors = ['#ff8fa8', '#ffd36b', '#7cc4f0', '#7ccf6a', '#b99af0', '#ffb15c'];
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    c.style.background = colors[i % colors.length];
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
  idle = 0;
  $('hintBtn').classList.remove('glow');
  showHint();
};
const muteBtn = $('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.onclick = () => (muteBtn.textContent = toggleMute() ? '🔇' : '🔊');
window.addEventListener('resize', () => {
  paintSky(skyAt);
  if (!lv || playEl.hidden || won) return;
  stopHint();
  drag = null;
  if (grab) letGo({ pointerId: grab.id });
  layout();
});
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

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes its chance; &fast=4 hurries;
// &auto plays by itself (turns the hands, taps the answers), &auto=wrong is wrong once in every round first,
// &auto=stop stays on the win card
if (q.has('level')) startLevel(clamp(Number(q.get('level')) - 1, 0, levels.length - 1));
else showTitle();
if (q.has('auto')) {
  const fire = (el, type, p) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: p.x, clientY: p.y }));
  const tap = (el, p) => (fire(el, 'pointerdown', p), fire(el, 'pointerup', p));
  let tried = -1, turning = false;
  async function turnTo(goal) {
    const mv = T.nextMove(hands.toH, goal);
    if (!mv) return;
    turning = true;
    const minute = mv.hand === 'minute', a0 = minute ? T.minuteAngle(hands.toM) : T.hourAngle(hands.toH), by = minute ? mv.by * 6 : mv.by / 2, f = minute ? 0.62 : 0.36;
    fire($('face'), 'pointerdown', onDial(a0, f));
    await tween(700, (k) => grab && fire(window, 'pointermove', onDial(a0 + by * ease(k), f)));
    fire(window, 'pointerup', onDial(a0 + by, f));
    turning = false;
  }
  setInterval(() => {
    if (won && !$('win').hidden && q.get('auto') !== 'stop') return $('nextBtn').click();
    if (!lv || won || busy || drag || grab || turning || playEl.hidden) return;
    const wrong = q.get('auto') === 'wrong' && tried !== roundId;
    if (isTurning()) {
      if (wrong) {
        // an hour too far, and wait there until Rex notices
        if (T.sameFace(hands.toH, round.at + 60)) return void (missed.size && (tried = roundId));
        return turnTo(round.at + 60);
      }
      return turnTo(round.at);
    }
    if (wrong) tried = roundId;
    if (lv.mode === 'order') {
      const i = placed.indexOf(null), j = round.cards.findIndex((c, k) => slotOf(k) < 0 && (c === round.slots[i]) !== wrong);
      if (j >= 0 && !pieceEl(j).dataset.flying) tap(pieceEl(j), screenAt(G.cards[j]));
    } else {
      const j = wrong ? (round.answer + 1) % 3 : round.answer;
      tap(board.querySelector(`.choice[data-j="${j}"]`), screenAt(G.cards[j]));
    }
  }, 500 / FAST);
}

// lets a test script see the state
window.__rk = () => ({ lv, round, ri, hands: { ...hands }, placed: [...placed], busy, won, mistakes, slips, G, best, onDial, toScreen: screenAt });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
