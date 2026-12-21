// Leia paar: a memory game. Cards lie face down; tap two to turn them over. A pair stays open and its
// picture does a little dance, two that are not a pair turn back. Later levels have pairs that are not the
// same picture: a picture and its shadow, a mother and her baby, a colour and a thing, an animal and its food,
// dots and a numeral, a capital and a small letter. Stars by turns, never a fail. Screens: title -> play -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { levels, deal, limits, starsFor, BACKS } from './levels.js';
import { place } from './grid.js';
import { t, lang, setLang, applyText, pick } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const q = new URLSearchParams(location.search);
const FAST = q.has('fast') ? Math.max(1, Number(q.get('fast')) || 1) : 1; // dev: everything quicker
const later = (ms) => wait(ms / FAST);
document.body.insertAdjacentHTML('afterbegin', A.SHADOW_DEFS);

// ---------- saved progress: the best star count per finished level ----------
const SAVE = 'leia-paar.best';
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
  globalThis.LastenurkStickers.progress('leia-paar', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
stickerCheck(true);

function frontier() {
  let i = 0;
  while (i < levels.length - 1 && best[i]) i++;
  return i;
}

// ---------- a card: a button with a back and a front that turns over ----------
const faceOf = (f) => (typeof f === 'string' ? { pic: f } : f);
function cardEl(f, backCol = BACKS.purple) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'card';
  el.innerHTML = `<div class="flip">
      <div class="side back">${A.svg(A.back(...backCol), '-100 -100 200 200')}</div>
      <div class="side front">${A.svg(`<g class="pic m-${A.moveOf(f)}">${A.face(f)}</g>`, '-100 -100 200 200')}</div>
    </div>`;
  return el;
}

// ---------- state ----------
let lv = null;
let cards = []; // { pair, face, half, el, open, found }
let first = null; // the card turned over first in this turn
let pending = null; // two cards that were not a pair, waiting to turn back: { a, b, timer }
let turns = 0;
let foundPairs = 0;
let busy = false; // dealing, peeking or finishing: taps wait
let won = false;
let gameId = 0;
let idle = 0;
let guided = false;
const seen = new Map(); // card index -> pair, for the auto player and the hint hand

const board = $('board');
const playEl = $('play');

// ---------- title screen ----------
function showTitle() {
  gameId++;
  stopHint();
  clearPending();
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
    b.setAttribute('aria-label', `${t('ui.level', { n: i + 1 })}: ${pick(l.name)}`);
    b.onclick = () => {
      unlock();
      startLevel(i);
    };
    grid.append(b);
  });
}

// three cards on the title screen: the middle one keeps turning over to show a new friend
const HERO = ['rex', 'frida', 'kass', 'tipi', 'ükssarvik', 'stella', 'mõmmi', 'anki', 'lõvi', 'pteri', 'bruuno', 'jänes'];
let heroAt = 0;
function drawHero() {
  const hero = $('hero');
  hero.innerHTML = '';
  const a = cardEl({ pic: 'täht' }, BACKS.pink), b = cardEl({ pic: HERO[0] }, BACKS.purple), c = cardEl({ pic: 'süda' }, BACKS.blue);
  a.classList.add('open');
  c.classList.add('open');
  for (const el of [a, b, c]) {
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    hero.append(el);
  }
  b.onclick = () => {
    unlock();
    sfx.flip();
    b.classList.toggle('open');
  };
}
drawHero();
setInterval(() => {
  if ($('title').hidden) return;
  const b = $('hero').children[1];
  if (!b) return;
  if (b.classList.contains('open')) {
    b.classList.remove('open');
    // the new picture goes on while the back is showing
    setTimeout(() => {
      heroAt = (heroAt + 1) % HERO.length;
      const f = { pic: HERO[heroAt] };
      b.querySelector('.front').innerHTML = A.svg(`<g class="pic m-${A.moveOf(f)}">${A.face(f)}</g>`, '-100 -100 200 200');
    }, 400);
  } else b.classList.add('open');
}, 1600);

// ---------- play screen ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  const id = ++gameId;
  stopHint();
  clearPending();
  lv = levels[i];
  cards = deal(lv, seed).map((c) => ({ ...c, open: false, found: false }));
  first = null;
  turns = 0;
  foundPairs = 0;
  won = false;
  busy = true;
  idle = 0;
  guided = i === 0;
  seen.clear();
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  playEl.classList.remove('locked');
  playEl.style.setProperty('--back', BACKS[lv.back][0]);
  $('badge').textContent = i + 1;
  $('tipName').textContent = pick(lv.name);
  setTip(t(`do.${lv.kind}`));
  showTurns();

  board.innerHTML = '';
  cards.forEach((c, k) => {
    c.el = cardEl(c.face, BACKS[lv.back]);
    c.el.setAttribute('aria-label', t('aria.card', { n: k + 1 }));
    c.el.style.setProperty('--d', `${(k * 0.045) / FAST}s`);
    c.el.classList.add('enter');
    c.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onCard(k);
    });
    // keyboard (Enter / space) arrives as a click without a pointer
    c.el.addEventListener('click', (e) => e.detail === 0 && onCard(k));
    board.append(c.el);
  });
  layout();
  (async () => {
    await later(450 + cards.length * 45);
    if (id !== gameId) return;
    for (const c of cards) c.el.classList.remove('enter');
    if (lv.peek) {
      // the first levels show every card for a moment first
      toast(t('tip.peek'), 2600);
      await later(200);
      cards.forEach((c) => c.el.classList.add('open'));
      sfx.peek();
      await later(1400 + cards.length * 180);
      if (id !== gameId) return;
      cards.forEach((c) => c.el.classList.remove('open'));
      sfx.close();
      await later(400);
      if (id !== gameId) return;
      if (guided) toast(t('tip.first'), 3500);
    }
    busy = false;
  })();
}

function layout() {
  if (!lv) return;
  const r = $('boardWrap').getBoundingClientRect();
  const W = Math.max(120, r.width), H = Math.max(120, r.height - 8); // room for the cards' shadows
  const P = place(cards.length, W, H, Math.min(260, Math.max(W, H) / 3));
  cards.forEach((c, k) => {
    const s = P.spots[k];
    Object.assign(c.el.style, { left: `${s.x}px`, top: `${s.y}px`, width: `${s.size}px`, height: `${s.size}px` });
  });
  board.style.setProperty('--size', `${P.size}px`);
}

function showTurns() {
  $('turns').textContent = t('ui.turns', { n: turns });
}

// ---------- turning cards over ----------
function openCard(k) {
  const c = cards[k];
  c.open = true;
  c.el.classList.add('open');
  seen.set(k, c.pair);
  sfx.flip();
}
function closeCard(c) {
  c.open = false;
  c.el.classList.remove('open', 'nope');
}
// two cards that were not a pair turn back now (when their time is up, or when the next card is tapped)
function clearPending() {
  if (!pending) return;
  clearTimeout(pending.timer);
  closeCard(pending.a);
  closeCard(pending.b);
  pending = null;
}

function onCard(k) {
  unlock();
  idle = 0;
  if (!lv || won) return;
  const c = cards[k];
  if (c.found) return replay([c]); // tapping a found card makes it dance again
  if (busy) return;
  stopHint();
  if (pending) {
    // a tap on one of the two that are about to turn back just turns them back
    const own = c === pending.a || c === pending.b;
    clearPending();
    sfx.close();
    if (own) return;
  }
  if (c.open) return;
  openCard(k);
  if (!first) {
    first = c;
    return;
  }
  const a = first;
  first = null;
  turns++;
  showTurns();
  if (a.pair === c.pair) return match(a, c);
  // not a pair: a little shake, then they turn back
  pending = { a, b: c, timer: setTimeout(() => (clearPending(), sfx.close()), 1500 / FAST) };
  setTimeout(() => {
    if (pending?.b !== c) return;
    sfx.miss();
    a.el.classList.add('nope');
    c.el.classList.add('nope');
  }, 380 / FAST);
  if (turns > 2 && !lv.peek) toast(t('no'), 1800);
}

async function match(a, b) {
  const id = gameId;
  a.found = b.found = true;
  foundPairs++;
  const last = foundPairs === lv.n;
  await later(320); // let the second card finish turning
  if (id !== gameId) return;
  sfx.match(foundPairs - 1);
  for (const c of [a, b]) c.el.classList.add('found');
  replay([a, b]);
  sparkle(a.el);
  sparkle(b.el);
  toast(last ? t('yes.last') : t(`yes.${Math.floor(Math.random() * 4)}`), 1500);
  if (last) win();
}
function replay(list) {
  for (const c of list) {
    c.el.classList.remove('dance');
    void c.el.offsetWidth;
    c.el.classList.add('dance');
  }
}

// ---------- finished ----------
async function win() {
  const id = gameId;
  won = true;
  stopHint();
  playEl.classList.add('locked');
  const stars = starsFor(lv, turns);
  saveBest(lv.index, stars);
  stickerCheck(); // straight away, so leaving during the celebration still gives the sticker
  const i = lv.index, last = i === levels.length - 1;
  await later(1100);
  if (id !== gameId) return;
  // every card hops once, one after the other
  cards.forEach((c, k) => setTimeout(() => replay([c]), (k * 60) / FAST));
  sfx.win();
  confetti();
  await later(1300 + cards.length * 30);
  if (id !== gameId) return;
  const ic = faceOf(lv.icon);
  const pic = cardEl(ic, BACKS[lv.back]);
  pic.classList.add('open', 'found', 'dance');
  pic.tabIndex = -1;
  $('winPic').innerHTML = '';
  $('winPic').append(pic);
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('winTurns').textContent = t('win.turns', { n: turns });
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  if (stars === 3) setTimeout(() => sfx.star(), 700);
}

// ---------- 👀 peek: every closed card shows for a moment (counts as a turn) ----------
async function peek() {
  if (!lv || won || busy) return;
  const id = gameId;
  stopHint();
  clearPending();
  if (first) {
    closeCard(first);
    first = null;
  }
  busy = true;
  turns++;
  showTurns();
  toast(t('peek.used'), 1600);
  const shut = cards.filter((c) => !c.found);
  shut.forEach((c) => c.el.classList.add('open'));
  sfx.peek();
  await later(1300 + shut.length * 60);
  if (id !== gameId) return;
  shut.forEach((c) => c.el.classList.remove('open'));
  sfx.close();
  await later(380);
  if (id === gameId) busy = false;
}

// ---------- the hint hand on the first level: shows where to tap when the child waits ----------
function stopHint() {
  $('hand').hidden = true;
}
function pointAt(c) {
  const r = c.el.getBoundingClientRect();
  const hand = $('hand');
  hand.style.left = `${r.left + r.width / 2 - 20}px`;
  hand.style.top = `${r.top + r.height / 2}px`;
  hand.hidden = false;
  setTimeout(stopHint, 2400);
}
function nextGoodCard() {
  const shut = cards.map((c, k) => k).filter((k) => !cards[k].found && !cards[k].open);
  if (first) {
    const pairK = shut.find((k) => cards[k].pair === first.pair && seen.has(k));
    if (pairK !== undefined) return pairK;
  } else {
    // a pair whose both cards have been seen
    for (const k of shut) if (seen.has(k) && shut.some((j) => j !== k && seen.has(j) && cards[j].pair === cards[k].pair)) return k;
  }
  const unseen = shut.filter((k) => !seen.has(k));
  const from = unseen.length ? unseen : shut;
  return from[Math.floor(Math.random() * from.length)];
}
setInterval(() => {
  if (!lv || won || busy || playEl.hidden || !$('win').hidden) return;
  idle += 0.25;
  if (guided && idle > 6) {
    idle = -3;
    const k = nextGoodCard();
    if (k !== undefined) pointAt(cards[k]);
  }
}, 250);

// ---------- little helpers ----------
function sparkle(el) {
  const fx = $('fx');
  const r = el.getBoundingClientRect(), w = $('boardWrap').getBoundingClientRect();
  const cx = r.left - w.left + r.width / 2, cy = r.top - w.top + r.height / 2;
  const colors = ['#ffd36b', '#fff', '#ff9fc8', '#7cc4f0'];
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2, d = r.width * (0.55 + Math.random() * 0.2);
    const s = document.createElement('i');
    s.style.left = `${cx}px`;
    s.style.top = `${cy}px`;
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    s.style.background = colors[j % colors.length];
    if (j % 3 === 0) s.className = 'sp';
    fx.append(s);
    setTimeout(() => s.remove(), 800);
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
    if (lv && !won) el.textContent = t(`do.${lv.kind}`);
  }, ms);
}

function confetti() {
  const box = $('confetti');
  const colors = ['#ff8fa8', '#ffd36b', '#7cc4f0', '#7ccf6a', '#b99af0', '#ffb15c'];
  for (let i = 0; i < 44; i++) {
    const c = document.createElement('i');
    c.style.left = `${Math.random() * 100}%`;
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * 0.4}s`;
    if (i % 4 === 0) {
      c.className = 'l';
      c.textContent = ['★', '♥', '●', '◆'][(i / 4) % 4];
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
  peek();
};
const muteBtn = $('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.onclick = () => {
  const m = toggleMute();
  muteBtn.textContent = m ? '🔇' : '🔊';
};
window.addEventListener('resize', () => {
  if (!lv || playEl.hidden) return;
  stopHint();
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

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes the deal; &fast=4 makes everything
// quicker; &auto plays by itself with a perfect memory (&auto=stop stays on the win screen)
if (q.has('level')) startLevel(Math.max(0, Math.min(levels.length - 1, Number(q.get('level')) - 1)));
else showTitle();
if (q.has('auto')) {
  setInterval(() => {
    if (!lv || playEl.hidden) return;
    if (won) {
      if (!$('win').hidden && q.get('auto') !== 'stop') $('nextBtn').click();
      return;
    }
    if (busy || pending) return;
    const k = nextGoodCard();
    if (k !== undefined) onCard(k);
  }, 650 / FAST);
}

// lets a test script see the state
window.__lp = () => ({ level: lv?.index, n: lv?.n, turns, foundPairs, won, busy, limits: lv && limits(lv), cards: cards.map((c) => ({ pair: c.pair, open: c.open, found: c.found })) });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
