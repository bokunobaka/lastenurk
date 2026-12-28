// Kobras Klots: Klots the beaver builds words out of letter blocks. A picture shows; drag the blocks into the empty places
// or just tap them in order. When the word is ready the picture comes alive and Klots's log house grows by a piece.
// A block that does not fit bounces back (no penalty, but fewer mistakes give more stars). Screens: title -> play -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { PICS } from './pics.js';
import { isVowel } from './words.js';
import { levels, makeRounds } from './levels.js';
import { t, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';
import { say, hush } from './voice.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const q = new URLSearchParams(location.search);
const FAST = Number(q.get('fast')) || 1; // dev: everything quicker
const wait = (ms) => new Promise((r) => setTimeout(r, ms / FAST));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function tween(ms, f) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp(((now - t0) * FAST) / ms, 0, 1);
      f(k);
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

// ---------- saved progress: the best star count per finished level ----------
const SAVE = 'kobras-klots.best';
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
  globalThis.LastenurkStickers.progress('kobras-klots', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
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
let round = null; // { id, word, move, gaps, blocks, prev }
let G = null; // layout
let slots = []; // per letter of the word: null = empty, 'given' = there from the start, else the index of the block in it
let drag = null; // { j, id, x, y, x0, y0, moved }
let mistakes = 0;
let slips = 0; // mistakes in this word
let missed = new Set(); // the same wrong block in the same place counts once
let busy = false;
let won = false;
let idle = 0;
let guided = false;
let roundId = 0;
let hintRun = 0;
let mood = 'happy';
let moodTimer = 0;
let picRun = 0;

const board = $('board');
const playEl = $('play');
const show = (s) => (lv?.case === 'lower' ? s : s.toUpperCase());
const nextSlot = () => slots.indexOf(null);
const blockAt = (j) => slots.indexOf(j); // the place block j is in, or -1
const elOf = (j) => $('blocksG').children[j];

// ---------- title screen ----------
function leave() {
  roundId++;
  stopHint();
  hush();
  drag = null;
}
function showTitle() {
  leave();
  playEl.hidden = true;
  $('win').hidden = true;
  $('title').hidden = false;
  lv = null;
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
const wordBlocks = (word, s, x, y) =>
  [...word].map((ch, i) => `<g transform="translate(${x + (i - (word.length - 1) / 2) * (s + 6)} ${y}) rotate(${[-4, 3, -2, 5, -3][i % 5]})">${A.block(ch, isVowel(ch, lang), s)}</g>`).join('');
const drawHero = () => ($('hero').innerHTML = A.svg(`<g transform="translate(-60 0)">${A.beaver('happy')}</g><g transform="translate(160 0) scale(.92)">${A.house(5, 5)}</g>${wordBlocks(t('ui.word'), 62, 20, 42)}`, '-190 -300 470 390'));

// ---------- play screen ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  leave();
  lv = levels[i];
  rounds = makeRounds(lv, lang, seed);
  ri = 0;
  mistakes = 0;
  won = false;
  guided = i === 0 || i === 3;
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  $('badge').textContent = i + 1;
  startRound();
  if (lv.tip) toast(t(lv.tip), 6000);
}
const roundTip = () => (!round ? '' : t(round.prev ? 'do.chain' : round.gaps.length === 1 ? 'do.gap' : lv.gap ? 'do.gaps' : 'do.build'));

async function startRound() {
  const id = ++roundId;
  stopHint();
  round = rounds[ri];
  slots = [...round.word].map((_, i) => (round.gaps.includes(i) ? null : 'given'));
  slips = 0;
  missed = new Set();
  drag = null;
  idle = 0;
  busy = true;
  mood = 'happy';
  $('hintBtn').classList.remove('glow');
  setTip(roundTip());
  layout();
  const pic = $('picG').querySelector('.pop');
  const blocks = [...$('blocksG').children].map((el) => el.querySelector('.in'));
  for (const b of blocks) b.setAttribute('transform', 'scale(0)');
  if (round.prev) await swapOut(id);
  if (id !== roundId) return;
  sfx.whoosh();
  tween(380, (k) => pic.isConnected && pic.setAttribute('transform', `scale(${pop(k)})`));
  await Promise.all(blocks.map((b, j) => wait(j * 60).then(() => tween(300, (k) => b.isConnected && b.setAttribute('transform', `scale(${pop(k)})`)))));
  if (id !== roundId) return;
  // a new size of the window may have redrawn everything meanwhile
  for (const el of $('blocksG').children) el.querySelector('.in').setAttribute('transform', '');
  $('picG').querySelector('.pop').setAttribute('transform', '');
  busy = false;
}
const pop = (k) => (k < 1 ? Math.max(0, 1.14 * Math.sin((k * Math.PI) / 2) - 0.14 * k * k) : 1);

// a chain: the letter that changes hops out of the word before
async function swapOut(id) {
  const i = round.gaps[0], g = document.createElementNS(NS, 'g'), p = G.slot[i];
  $('picG').querySelector('.pop').setAttribute('transform', 'scale(0)');
  g.innerHTML = A.block(show(round.prev[i]), isVowel(round.prev[i], lang), G.s);
  g.setAttribute('transform', `translate(${p.x} ${p.y})`);
  $('fx').append(g);
  await wait(500);
  if (id !== roundId) return g.remove();
  sfx.pop();
  await tween(600, (k) => g.setAttribute('transform', `translate(${p.x + 60 * k} ${p.y - 150 * Math.sin(k * Math.PI * 0.8) + 260 * k * k}) rotate(${k * 200}) scale(${1 - k * 0.7})`));
  g.remove();
}

// ---------- layout: Klots and his house on the left (wide screens) or on both sides of the picture (tall ones) ----------
function layout() {
  if (!lv || !round) return;
  const r = $('boardWrap').getBoundingClientRect();
  const bw = Math.max(200, r.width), bh = Math.max(200, r.height);
  const wide = bw / bh > 1.12;
  const W = wide ? (bw / bh) * 640 : 640;
  const H = wide ? 640 : Math.max(600, (bh / bw) * 640);
  const n = round.word.length, m = round.blocks.length;
  const x0 = wide ? 270 : 0, zone = W - x0 - 24, cx = x0 + (W - x0) / 2;
  const hs = A.houseSize(rounds.length);
  const s = Math.min(104, zone / n - 12);
  const step = s + 14;
  const cols = Math.min(m, Math.max(3, Math.floor((zone + 14) / step)));
  // two even rows rather than one full and one nearly empty
  const rows = Math.ceil(m / cols), per = Math.ceil(m / rows);
  const trayH = rows * (s + 18);
  const picR = clamp((H - s - trayH - 90) / 2, 78, wide ? 130 : 150);
  const free = Math.max(0, H - 2 * picR - s - trayH);
  const y1 = free * 0.16 + picR, y2 = y1 + picR + free * 0.26 + s / 2, y3 = y2 + s / 2 + free * 0.34 + s / 2;
  G = {
    W, H, s, wide,
    pic: { x: cx, y: y1, r: picR },
    slot: [...round.word].map((_, i) => ({ x: cx + (i - (n - 1) / 2) * (s + 10), y: y2 })),
    tray: round.blocks.map((_, j) => {
      const row = Math.floor(j / per), inRow = Math.min(per, m - row * per);
      return { x: cx + ((j % per) - (inRow - 1) / 2) * step, y: y3 + row * (s + 18) };
    }),
    klots: wide ? { x: 118, y: H - 22, s: 0.98 } : { x: 92, y: y1 + picR, s: Math.min(0.68, (cx - picR - 14) / 270) },
    house: wide ? { x: 134, y: H - 345, s: Math.min(1, 250 / hs.h) } : { x: W - 90, y: y1 + picR, s: Math.min(0.8, (cx - picR - 14) / hs.w) },
  };
  board.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const ground = wide
    ? `<ellipse cx="134" cy="${H - 318}" rx="150" ry="36" fill="#cfeebf"/><ellipse cx="110" cy="${H - 4}" rx="190" ry="44" fill="#b9e3a6"/>`
    : `<ellipse cx="${G.klots.x}" cy="${G.klots.y}" rx="88" ry="15" fill="#b9e3a6"/><ellipse cx="${G.house.x}" cy="${G.house.y}" rx="88" ry="15" fill="#b9e3a6"/>`;
  board.innerHTML = `${ground}<g id="houseG"></g><g id="klotsG"></g><g id="picG"></g><g id="slotsG"></g><g id="blocksG"></g><g id="fx"></g><g id="hintG"></g>`;
  drawHouse(ri);
  drawKlots();
  const p = G.pic, u = (p.r - 8) / 100;
  $('picG').setAttribute('transform', `translate(${p.x} ${p.y})`);
  $('picG').innerHTML = `<g class="pop"><rect x="${-p.r}" y="${-p.r + 8}" width="${2 * p.r}" height="${2 * p.r}" rx="34" fill="#cfe4ee"/><rect x="${-p.r}" y="${-p.r}" width="${2 * p.r}" height="${2 * p.r}" rx="34" fill="#fff"/>
    <clipPath id="frame"><rect x="${-p.r}" y="${-p.r}" width="${2 * p.r}" height="${2 * p.r}" rx="34"/></clipPath><g clip-path="url(#frame)"><g transform="scale(${u * 0.94})"><g id="thing">${PICS[round.id]}</g></g></g></g>`;
  $('picG').onpointerdown = onPic;
  drawSlots();
  $('blocksG').innerHTML = round.blocks.map((ch) => `<g class="block"><g class="in">${A.block(show(ch), isVowel(ch, lang), s)}</g></g>`).join('');
  round.blocks.forEach((_, j) => {
    elOf(j).addEventListener('pointerdown', (e) => onBlock(e, j));
    place(j);
  });
}
const place = (j) => {
  const i = blockAt(j), p = i >= 0 ? G.slot[i] : G.tray[j];
  elOf(j).setAttribute('transform', `translate(${p.x} ${p.y})`);
};
function drawSlots() {
  // after three slips in a word the letters show faintly, on any level
  const guide = lv.guide || slips >= 3;
  $('slotsG').innerHTML = [...round.word]
    .map((ch, i) => {
      const g = slots[i] === 'given' ? A.block(show(ch), isVowel(ch, lang), G.s, true) : A.slot(G.s, guide ? show(ch) : '', i === nextSlot());
      return `<g transform="translate(${G.slot[i].x} ${G.slot[i].y})"><g class="in">${g}</g></g>`;
    })
    .join('');
}
function drawHouse(have) {
  const { x, y, s } = G.house;
  $('houseG').setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
  $('houseG').innerHTML = A.house(rounds.length, have);
}
function drawKlots() {
  const { x, y, s } = G.klots;
  $('klotsG').setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
  $('klotsG').innerHTML = `<g id="klots">${A.beaver(mood)}</g>`;
  // tapping Klots: he says (well, writes for the grown-up) what the word is
  $('klots').onpointerdown = (e) => {
    e.preventDefault();
    unlock();
    idle = 0;
    if (won || !round) return;
    sfx.boing();
    say(round.word, lang);
    toast(t('its', { w: round.word }));
    jump($('klots'), 26, 420);
  };
}
function setMood(m, ms = 0) {
  clearTimeout(moodTimer);
  mood = m;
  if ($('klots')) $('klots').innerHTML = A.beaver(m);
  if (ms) moodTimer = setTimeout(() => !won && setMood('happy'), ms / FAST);
}
const jump = (el, h = 40, ms = 500) => tween(ms, (k) => el?.isConnected && el.setAttribute('transform', `translate(0 ${-Math.sin(k * Math.PI) * h})`));

// ---------- moving blocks ----------
function boardPoint(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
function onBlock(e, j) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (won || !round) return;
  const i = blockAt(j);
  if (i >= 0) {
    // already in the word: it only sings its note
    sfx.spell(i);
    jump(elOf(j).querySelector('.in'), 16, 260);
    return;
  }
  if (busy || drag || elOf(j).dataset.flying) return;
  stopHint();
  sfx.tap();
  const p = boardPoint(e), at = G.tray[j];
  drag = { j, id: e.pointerId, dx: at.x - p.x, dy: at.y - p.y, x: at.x, y: at.y, sx: p.x, sy: p.y, moved: false };
  elOf(j).classList.add('held');
  $('fx').before(elOf(j).parentNode); // blocks stay above the places
}
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const p = boardPoint(e);
  if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 14) drag.moved = true;
  if (!drag.moved) return;
  drag.x = clamp(p.x + drag.dx, G.s / 2, G.W - G.s / 2);
  drag.y = clamp(p.y + drag.dy, G.s / 2, G.H - G.s / 2);
  elOf(drag.j).setAttribute('transform', `translate(${drag.x} ${drag.y}) scale(1.1)`);
});
function drop(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const { j, x, y, moved } = drag;
  drag = null;
  elOf(j).classList.remove('held');
  let i = -1;
  if (!cancelled && !moved) i = nextSlot();
  else if (!cancelled) {
    // the nearest empty place, if the block was let go near one
    let d = G.s * 1.05;
    G.slot.forEach((p, k) => {
      const far = Math.hypot(p.x - x, p.y - y);
      if (slots[k] === null && far < d) (d = far), (i = k);
    });
  }
  if (i < 0) return fly(j, { x, y });
  if (round.word[i] === round.blocks[j]) put(j, i, { x, y });
  else refuse(j, i, { x, y }, moved);
}
window.addEventListener('pointerup', (e) => drop(e, false));
window.addEventListener('pointercancel', (e) => drop(e, true));

// block j flies from a point to where it belongs now
async function fly(j, from, ms = 240) {
  const el = elOf(j), id = roundId;
  const goal = () => (blockAt(j) >= 0 ? G.slot[blockAt(j)] : G.tray[j]);
  el.dataset.flying = '1';
  const arc = Math.min(60, Math.hypot(goal().x - from.x, goal().y - from.y) * 0.25);
  await tween(ms, (k) => {
    if (!el.isConnected) return;
    const e = ease(k), to = goal();
    el.setAttribute('transform', `translate(${from.x + (to.x - from.x) * e} ${from.y + (to.y - from.y) * e - arc * Math.sin(k * Math.PI)}) scale(${1.1 - 0.1 * k})`);
  });
  delete el.dataset.flying;
  if (id === roundId && el.isConnected) place(j);
}

async function put(j, i, from) {
  const id = roundId;
  slots[i] = j;
  drawSlots();
  const ready = nextSlot() < 0;
  if (ready) busy = true;
  await fly(j, from, 260);
  if (id !== roundId) return;
  sfx.knock(i);
  ring(G.slot[i], '#ffd36b');
  if (ready) finish();
}

async function refuse(j, i, from, moved) {
  const id = roundId, el = elOf(j), key = `${i}${round.blocks[j]}`;
  if (!missed.has(key)) {
    missed.add(key);
    mistakes++;
    slips++;
  }
  sfx.no();
  setMood('hmm', 1300);
  toast(t('oops', { M: show(round.blocks[j]) }));
  if (slips >= 2) $('hintBtn').classList.add('glow');
  if (slips === 3) drawSlots();
  el.dataset.flying = '1';
  const at = moved ? G.slot[i] : from;
  await tween(380, (k) => el.isConnected && el.setAttribute('transform', `translate(${at.x + Math.sin(k * Math.PI * 5) * 11 * (1 - k)} ${at.y})`));
  delete el.dataset.flying;
  if (id === roundId && moved) fly(j, at);
  else if (id === roundId) place(j);
}

// ---------- the word is ready: the letters sing one by one, the picture comes alive, the house grows ----------
async function finish() {
  const id = roundId;
  stopHint();
  setMood('yay', 2600);
  await wait(180);
  for (let i = 0; i < round.word.length; i++) {
    if (id !== roundId) return;
    const j = slots[i], el = (j === 'given' ? $('slotsG').children[i] : elOf(j)).querySelector('.in');
    sfx.spell(i);
    jump(el, 26, 300);
    await wait(170);
  }
  if (id !== roundId) return;
  const w = show(round.word);
  toast(t('yes.word', { w: lv.case === 'lower' ? w[0].toUpperCase() + w.slice(1) : w }), 3000);
  say(round.word, lang);
  sfx.yes();
  sparkle(G.pic.x, G.pic.y, '#ffd36b');
  comeAlive();
  await wait(1500);
  if (id !== roundId) return;
  await buildPiece(id);
  if (id !== roundId) return;
  await wait(450);
  if (id !== roundId) return;
  ri++;
  if (ri >= rounds.length) return win();
  // in a chain the word stays: only one letter will change
  if (!rounds[ri].prev) {
    const parts = [$('slotsG'), $('blocksG'), $('picG')];
    await tween(260, (k) => parts.forEach((el) => el.isConnected && el.setAttribute('opacity', 1 - k)));
    if (id !== roundId) return;
  }
  startRound();
}
async function buildPiece(id) {
  drawHouse(ri + 1);
  const el = $('houseG').querySelectorAll('.piece')[ri];
  const drop = 170;
  await tween(420, (k) => el.isConnected && el.setAttribute('transform', `translate(0 ${-drop * (1 - k * k)})`));
  if (id !== roundId) return;
  sfx.wood();
  ring({ x: G.house.x, y: G.house.y - (ri + 0.5) * A.HOUSE.log * G.house.s }, '#e8c79a', 8);
}

// what the thing in the picture does, k from 0 to 1; x and y in the picture's 200 × 200 box
const wave = (k, n = 1) => Math.sin(k * Math.PI * 2 * n);
const MOVES = {
  drive: (k) => (k < 0.5 ? `translate(${-230 * (2 * k) ** 2} ${wave(k, 9) * 2})` : `translate(${230 * (1 - (2 * k - 1)) ** 2} ${wave(k, 9) * 2})`),
  hop: (k) => `translate(0 ${-Math.abs(wave(k, 1.5)) * 46 + 6}) rotate(${wave(k, 1.5) * 7})`,
  fly: (k) => (k < 0.5 ? `translate(${30 * wave(k)} ${-230 * (2 * k) ** 2})` : `translate(${30 * wave(k)} ${230 * (2 - 2 * k) ** 2})`),
  swim: (k) => `translate(${wave(k) * 34} ${wave(k, 2) * 14}) rotate(${wave(k, 2) * 8})`,
  spin: (k) => `rotate(${ease(k) * 720}) scale(${1 - 0.18 * Math.sin(k * Math.PI)})`,
  shake: (k) => `rotate(${wave(k, 6) * 13 * (1 - k)})`,
  grow: (k) => `scale(${1 + 0.24 * Math.abs(wave(k, 1.5)) * (1 - k * 0.4)})`,
  nod: (k) => `rotate(${wave(k, 2) * 11 * (1 - k * 0.5)}) translate(0 ${-Math.abs(wave(k, 2)) * 10})`,
  roll: (k) => `translate(${wave(k) * 44} 0) rotate(${wave(k) * 130})`,
};
// the thing in motion has the board's other side for a horizontal flip: cars and mice that look right drive right
const MIRROR = new Set(['auto', 'buss', 'rong']);
function comeAlive() {
  const run = ++picRun, id = roundId;
  sfx[round.move]();
  const m = MOVES[round.move], flip = MIRROR.has(round.id);
  tween(round.move === 'spin' ? 1300 : 1500, (k) => {
    const el = $('thing');
    if (run !== picRun || id !== roundId || !el) return;
    let tr = m(k);
    if (flip) tr = tr.replace(/translate\((-?[\d.e-]+)/, (_, x) => `translate(${-x}`);
    el.setAttribute('transform', k < 1 ? tr : '');
  });
}
function onPic(e) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (!round || won) return;
  comeAlive();
}

// ---------- finished ----------
async function win() {
  won = true;
  const id = ++roundId, i = lv.index, last = i === levels.length - 1;
  const stars = mistakes <= 2 ? 3 : mistakes <= 6 ? 2 : 1;
  saveBest(i, stars);
  setMood('yay');
  sfx.win();
  confetti();
  await tween(900, (k) => $('klots')?.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(k * Math.PI * 3)) * 26})`));
  await wait(300);
  if (id !== roundId) return;
  $('winPic').innerHTML = A.svg(`<g transform="translate(-70 0)">${A.beaver('yay')}</g><g transform="translate(150 0)">${A.house(rounds.length, rounds.length)}</g>${last ? A.star5(150, -245, 34, A.C.yellow) : ''}`, '-200 -310 470 330');
  $('winWords').textContent = rounds.map((r) => show(r.word)).join(' · ');
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}

// ---------- hints: a hand carries the right block to its place ----------
function stopHint() {
  hintRun++;
  $('hand').hidden = true;
  if ($('hintG')) $('hintG').innerHTML = '';
}
function screenAt({ x, y }) {
  const p = new DOMPoint(x, y).matrixTransform(board.getScreenCTM());
  return { x: p.x, y: p.y };
}
const rightBlock = (i = nextSlot()) => round.blocks.findIndex((ch, j) => ch === round.word[i] && blockAt(j) < 0);
async function showHint() {
  if (won || busy || drag || !round || nextSlot() < 0) return;
  stopHint();
  const id = hintRun, i = nextSlot(), j = rightBlock(i), a = G.tray[j], b = G.slot[i], h = G.s / 2 + 9;
  $('hintG').innerHTML = [a, b].map((p) => `<rect x="${p.x - h}" y="${p.y - h}" width="${2 * h}" height="${2 * h}" rx="${G.s * 0.28}" fill="none" stroke="#ffb15c" stroke-width="9" stroke-dasharray="16 11" class="glowBox"/>`).join('');
  const hand = $('hand');
  const at = (p) => {
    const s = screenAt(p);
    hand.style.left = `${s.x - 20}px`;
    hand.style.top = `${s.y - 2}px`;
  };
  at(a);
  hand.hidden = false;
  for (let k = 0; k < 2 && id === hintRun; k++) {
    at(a);
    await wait(500);
    await tween(900, (u) => id === hintRun && at({ x: a.x + (b.x - a.x) * ease(u), y: a.y + (b.y - a.y) * ease(u) }));
    await wait(350);
  }
  if (id === hintRun) stopHint();
}
// on the first level, and the first with whole words, the hand comes by itself when the child waits
setInterval(() => {
  if (!lv || won || busy || drag || playEl.hidden) return;
  idle += 0.25;
  if (guided && idle > 6) {
    idle = -5;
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
const ring = (p, color, n = 8) => sparkle(p.x, p.y, color, n, G.s * 0.85);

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
  }, ms);
}
function confetti() {
  const box = $('confetti');
  const colors = ['#ff8fa8', '#ffd36b', '#7cc4f0', '#7ccf6a', '#b99af0', '#ffb15c'];
  const letters = [...new Set(rounds.map((r) => show(r.word)).join(''))];
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    if (i % 3 === 0) {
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
  if (m) hush();
};
window.addEventListener('resize', () => {
  if (!lv || playEl.hidden || won) return;
  stopHint();
  drag = null;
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
    drawHero();
  };
applyText();
showLang();

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) $('cornerBtn').hidden = false;

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes its words; &fast=4 hurries;
// &auto plays by itself (taps the right blocks), &auto=wrong taps a wrong one first, &auto=stop stays on the win card
if (q.has('level')) startLevel(clamp(Number(q.get('level')) - 1, 0, levels.length - 1));
else showTitle();
if (q.has('auto')) {
  const tap = (j) => {
    const p = screenAt(G.tray[j]);
    const o = { bubbles: true, pointerId: 1, clientX: p.x, clientY: p.y };
    elOf(j).dispatchEvent(new PointerEvent('pointerdown', o));
    elOf(j).dispatchEvent(new PointerEvent('pointerup', o));
  };
  let tried = -1;
  setInterval(() => {
    if (won && !$('win').hidden && q.get('auto') !== 'stop') return $('nextBtn').click();
    if (!lv || won || busy || drag || playEl.hidden || nextSlot() < 0) return;
    if (q.get('auto') === 'wrong' && tried !== roundId) {
      tried = roundId;
      const j = round.blocks.findIndex((ch, k) => blockAt(k) < 0 && ch !== round.word[nextSlot()]);
      if (j >= 0) return tap(j);
    }
    tap(rightBlock());
  }, 700 / FAST);
}

// lets a test script see the state
window.__kk = () => ({ lv, round, ri, slots: [...slots], busy, won, mistakes, G, best, toScreen: screenAt });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
