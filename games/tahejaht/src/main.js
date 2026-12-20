// Tähejaht: Tähti the owl holds up a letter; tap the picture that starts with it. Other rounds: find every
// picture with the letter, tap the letter a picture starts with, or pop the bubbles that carry the letter.
// A right answer jumps and spells its word with the first letter lit up; a wrong one wobbles (no penalty,
// but fewer mistakes give more stars). Screens: title -> play -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { levels, makeRounds, caseOf, tipOf } from './levels.js';
import { t, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';
import { say, hush } from './voice.js';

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

// ---------- saved progress: the best star count per finished level ----------
const SAVE = 'tahejaht.best';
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
  globalThis.LastenurkStickers.progress('tahejaht', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
stickerCheck(true);

function frontier() {
  let i = 0;
  while (i < levels.length - 1 && best[i]) i++;
  return i;
}

// ---------- state ----------
const OW = 360, OH = 500, OX = 180, OY = 215; // Tähti's block, and where her middle is in it
const TW = 240; // one picture's cell
const CARD = { w: 250, h: 180, cy: 70 }; // the card she holds
let lv = null;
let rounds = [];
let ri = 0;
let round = null;
let G = null; // layout
let found = new Set(); // right tiles already tapped
let wrongs = new Set(); // wrong tiles already tapped (each counts once)
let mistakes = 0;
let busy = false;
let won = false;
let idle = 0;
let guided = false;
let mood = 'happy';
let moodTimer = 0;
let hintRun = 0;
let roundId = 0;
let caught = 0; // catch levels
let bubbles = [];
let lastFrame = 0;

const board = $('board');
const playEl = $('play');

// how a letter is shown on this level: "K k", "K" or "k"
const show = (L, c = caseOf(lv, lang)) => (c === 'upper' ? L : c === 'lower' ? L.toLowerCase() : `${L} ${L.toLowerCase()}`);
const named = (L) => (caseOf(lv, lang) === 'lower' ? L.toLowerCase() : L);
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const spellCase = (w) => (caseOf(lv, lang) === 'upper' ? w.toUpperCase() : w);

// ---------- title screen ----------
function showTitle() {
  stopHint();
  stopCatch();
  hush();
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

// Tähti holding a card with some text (title screen, win card)
function owlWith(text, moodName = 'happy', fs = 120) {
  const face = text === '★' ? `<g transform="translate(0 ${CARD.cy}) scale(.8)">${A.PICS['täht']}</g>` : `<text class="cardText" y="${CARD.cy + fs * 0.35}" text-anchor="middle" font-size="${fs}">${text}</text>`;
  return A.svg(
    `${A.owlBack(moodName)}<rect x="${-CARD.w / 2}" y="${CARD.cy - CARD.h / 2}" width="${CARD.w}" height="${CARD.h}" rx="28" fill="#fff"/>
     ${face}${A.owlFront(CARD.w, CARD.cy)}${A.branch()}`,
    '-190 -225 380 440'
  );
}
const HERO = 'AEIOUMSKLPTRNVÕÄÖÜ';
let heroAt = 0;
function drawHero() {
  const L = HERO[heroAt % HERO.length];
  $('hero').innerHTML = owlWith(`${L} ${L.toLowerCase()}`);
}
drawHero();
setInterval(() => {
  if ($('title').hidden) return;
  heroAt++;
  drawHero();
}, 2200);

// ---------- play screen ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  stopHint();
  stopCatch();
  lv = levels[i];
  rounds = makeRounds(lv, lang, seed);
  ri = 0;
  mistakes = 0;
  won = false;
  idle = 0;
  guided = i === 0;
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  playEl.classList.remove('locked');
  $('badge').textContent = i + 1;
  $('hintBtn').classList.remove('glow');
  startRound();
  const tip = tipOf(lv, lang);
  if (tip) toast(t(tip), 4500);
}

function roundTip() {
  if (!round) return '';
  if (round.mode === 'which') return t('do.which');
  return t(`do.${round.mode}`, { L: named(round.letter) });
}

function startRound() {
  const id = ++roundId;
  round = rounds[ri];
  found = new Set();
  wrongs = new Set();
  busy = false;
  mood = 'happy';
  setTip(roundTip());
  layout(true);
  if (round.mode === 'catch') return startCatch();
  // the letter (or in "which" rounds the word) is said, when there is a voice for it
  setTimeout(() => id === roundId && !won && say(round.mode === 'which' ? round.pic.word : round.letter, lang), 450);
}

// ---------- layout: Tähti on the left (wide screens) or on top (tall ones), the choices in a grid ----------
function layout(enter = false) {
  if (!lv || !round) return;
  const r = $('boardWrap').getBoundingClientRect();
  const bw = Math.max(200, r.width), bh = Math.max(200, r.height);
  if (round.mode === 'catch') return layoutCatch(bw, bh);
  const n = round.tiles.length;
  const CH = round.mode === 'which' ? 250 : 300;
  let pick = null;
  for (const side of [true, false]) {
    const os = side ? 1 : 0.74;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const gw = cols * TW, gh = rows * CH;
      const cw = side ? OW + 20 + gw : Math.max(OW * os, gw);
      const ch = side ? Math.max(OH, gh) : OH * os + gh;
      const s = Math.min(bw / (cw + 30), bh / (ch + 20));
      const score = s * (rows === 1 ? 1.15 : 1) * (n % cols && rows > 1 ? 0.95 : 1);
      if (!pick || score > pick.score) pick = { side, os, cols, rows, cw, ch, s, score };
    }
  }
  const { side, os, cols, rows, cw, ch, s } = pick;
  const W = bw / s, H = bh / s;
  const x0 = (W - cw) / 2, y0 = (H - ch) / 2;
  const owl = side ? { x: x0 + OX, y: y0 + (ch - OH) / 2 + OY, s: 1 } : { x: W / 2, y: y0 + OY * os, s: os };
  const gx = side ? x0 + OW + 20 : (W - cols * TW) / 2;
  const gy = side ? y0 + (ch - rows * CH) / 2 : y0 + OH * os;
  const tiles = round.tiles.map((_, j) => {
    const row = Math.floor(j / cols), c = j % cols;
    const inRow = Math.min(cols, n - row * cols);
    return { x: gx + ((cols - inRow) * TW) / 2 + c * TW + TW / 2, y: gy + row * CH + 115 };
  });
  G = { W, H, owl, tiles, s };
  board.setAttribute('viewBox', `0 0 ${W} ${H}`);
  board.innerHTML = `<g id="owlG"></g><g id="tilesG"></g><g id="fx"></g><g id="hintG"></g>`;
  drawOwl();
  round.tiles.forEach((tile, j) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'tile');
    g.setAttribute('transform', `translate(${tiles[j].x} ${tiles[j].y})`);
    g.innerHTML = `<g class="tbody"></g><g class="word"></g>`;
    g.addEventListener('pointerdown', (e) => onTile(e, j));
    $('tilesG').append(g);
    drawTile(j);
    if (found.has(j)) spell(j, false);
    if (enter) {
      const body = g.querySelector('.tbody');
      body.setAttribute('transform', 'scale(0)');
      tween(380, (k) => {
        const kk = Math.max(0, Math.min(1, k * 1.6 - j * 0.15));
        const sc = kk < 1 ? 1.12 * Math.sin((kk * Math.PI) / 2) - 0.12 * kk * kk : 1;
        body.setAttribute('transform', `scale(${Math.max(0, sc)})`);
      });
    }
  });
  if (round.mode === 'which' && busy) spellOnCard(false);
}

function drawTile(j, state = found.has(j) ? 'right' : '') {
  const el = $('tilesG').children[j];
  const tile = round.tiles[j];
  const bg = state === 'right' ? '#e3f9dc' : '#fff';
  const edge = state === 'right' ? '#9ddc8a' : '#e0d4f7';
  let face;
  if (round.mode === 'which') {
    const c = caseOf(lv, lang), txt = show(tile.letter, c);
    const fs = c === 'both' ? 104 : 150;
    face = `<text class="tileLetter" y="${fs * 0.35}" text-anchor="middle" font-size="${fs}">${txt}</text>`;
  } else face = `<g transform="scale(.92)">${A.PICS[tile.id]}</g>`;
  el.querySelector('.tbody').innerHTML = `<rect x="-105" y="-97" width="210" height="210" rx="32" fill="${edge}"/>
    <rect x="-105" y="-105" width="210" height="210" rx="32" fill="${bg}"/>${face}`;
}

// the owl, her card and the row of stars (one per round, or per letter to catch)
function drawOwl() {
  const { x, y, s } = G.owl;
  const n = round.mode === 'catch' ? round.count : rounds.length;
  const done = round.mode === 'catch' ? caught : ri;
  const sp = Math.min(40, 330 / n);
  const stars = Array.from({ length: n }, (_, i) => A.smallStar((i - (n - 1) / 2) * sp, 250, sp * 0.42, i < done)).join('');
  let card;
  if (round.mode === 'which') {
    card = `<g transform="translate(0 ${CARD.cy}) scale(.84)">${A.PICS[round.pic.id]}</g><g id="cardWord"></g>`;
  } else {
    const c = caseOf(lv, lang);
    const fs = c === 'both' ? 120 : 150;
    card = `<text class="cardText" y="${CARD.cy + fs * 0.35}" text-anchor="middle" font-size="${fs}">${show(round.letter, c)}</text>`;
  }
  $('owlG').setAttribute('transform', `translate(${x} ${y}) scale(${s})`);
  $('owlG').innerHTML = `<g id="owlBody">${A.owlBack(mood)}
    <g id="cardG"><rect x="${-CARD.w / 2}" y="${CARD.cy - CARD.h / 2 + 8}" width="${CARD.w}" height="${CARD.h}" rx="28" fill="#d8c8f5"/>
    <rect x="${-CARD.w / 2}" y="${CARD.cy - CARD.h / 2}" width="${CARD.w}" height="${CARD.h}" rx="28" fill="#fff"/>${card}</g>
    ${A.owlFront(CARD.w, CARD.cy)}</g>${A.branch()}<g id="stars">${stars}</g>`;
  $('owlBody').addEventListener('pointerdown', onOwl);
}

function setMood(m, ms = 0) {
  mood = m;
  clearTimeout(moodTimer);
  const body = $('owlBody');
  if (body) {
    // only her face changes: redraw the back layer, keep the card
    const tmp = document.createElementNS(NS, 'g');
    tmp.innerHTML = A.owlBack(m);
    const card = $('cardG');
    while (body.firstChild && body.firstChild !== card) body.firstChild.remove();
    body.insertBefore(tmp, card);
  }
  if (ms) moodTimer = setTimeout(() => !won && setMood('happy'), ms);
}

// tapping Tähti: she hoots and says the letter again (if there is a voice for it)
function onOwl(e) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (!round) return;
  const said = say(round.mode === 'which' ? round.pic.word : round.letter, lang);
  if (!said) sfx.hoot();
  wiggleCard();
}
function wiggleCard(amp = 8, ms = 700) {
  const card = $('cardG');
  if (!card) return Promise.resolve();
  return tween(ms, (k) => card.isConnected && card.setAttribute('transform', `rotate(${Math.sin(k * Math.PI * 4) * amp * (1 - k)} 0 ${CARD.cy}) translate(0 ${-Math.sin(k * Math.PI) * 14})`));
}
function hop(el, h = 40, ms = 500) {
  return tween(ms, (k) => el.isConnected && el.setAttribute('transform', `translate(0 ${-Math.sin(k * Math.PI) * h}) scale(${1 + 0.1 * Math.sin(k * Math.PI)})`));
}

// ---------- answering ----------
function onTile(e, j) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (busy || won || !round) return;
  stopHint();
  const tile = round.tiles[j];
  const el = $('tilesG').children[j];
  const body = el.querySelector('.tbody');
  if (round.mode !== 'which') say(tile.word, lang);
  if (found.has(j)) {
    hop(body, 16, 300);
    return;
  }
  if (tile.right) return right(j);
  // wrong: a gentle wobble, try again
  sfx.no();
  if (!wrongs.has(j)) {
    wrongs.add(j);
    mistakes++;
  }
  if (wrongs.size >= 2) $('hintBtn').classList.add('glow');
  setMood('hmm', 1300);
  toast(round.mode === 'which' ? t('oops.which', { M: named(tile.letter) }) : t('oops.find', { w: tile.word, M: named(tile.letter) }));
  tween(500, (k) => body.setAttribute('transform', `rotate(${Math.sin(k * Math.PI * 5) * 9 * (1 - k)})`));
}

async function right(j) {
  const id = roundId;
  found.add(j);
  const tile = round.tiles[j];
  const el = $('tilesG').children[j];
  const body = el.querySelector('.tbody');
  sfx.yes();
  drawTile(j, 'right');
  sparkle(G.tiles[j].x, G.tiles[j].y, '#ffd36b');
  setMood('yay', 1400);
  wiggleCard();
  const need = round.tiles.filter((x) => x.right).length;
  const doneRound = found.size >= need;
  if (doneRound) busy = true;
  if (round.mode === 'which') {
    say(round.pic.word, lang);
    toast(t('yes.word', { w: cap(round.pic.word), L: named(round.letter) }));
    hop(body, 50, 550);
    await spellOnCard(true);
  } else {
    toast(need > 1 && !doneRound ? t('yes.more', { w: cap(tile.word), n: need - found.size }) : t('yes.word', { w: cap(tile.word), L: named(round.letter) }));
    hop(body, 50, 550);
    await spell(j, true);
  }
  if (!doneRound || id !== roundId) return;
  await wait(900);
  if (id !== roundId) return;
  nextRound();
}

// the word under a picture: its letters appear one by one, the first one big and coloured
function wordSvg(word, maxW = 230, maxFs = 50) {
  const w = spellCase(word);
  const fs = Math.min(maxFs, maxW / (w.length * 0.6 + 0.4));
  return [...w]
    .map((ch, i) => `<tspan class="${i ? 'rest' : 'first'}" ${i ? '' : `font-size="${fs * 1.25}"`}>${ch === ' ' ? '\u00a0' : ch}</tspan>`)
    .join('')
    .replace(/^/, `<text class="spell" text-anchor="middle" font-size="${fs}">`)
    .concat('</text>');
}
async function revealWord(g, n, animate) {
  const spans = g.querySelectorAll('tspan');
  if (!animate) return spans.forEach((s) => s.classList.add('on'));
  const id = roundId;
  for (let i = 0; i < spans.length; i++) {
    if (id !== roundId || !spans[i].isConnected) return;
    spans[i].classList.add('on');
    if (spans[i].textContent.trim()) sfx.spell(i);
    await wait(i ? 130 : 260);
  }
}
function spell(j, animate) {
  const g = $('tilesG').children[j].querySelector('.word');
  g.setAttribute('transform', 'translate(0 160)');
  g.innerHTML = wordSvg(round.tiles[j].word);
  return revealWord(g, 0, animate);
}
function spellOnCard(animate) {
  const g = $('cardWord');
  if (!g) return;
  // a label over the bottom of the card
  g.setAttribute('transform', `translate(0 ${CARD.cy + CARD.h / 2 + 6})`);
  g.innerHTML = `<rect x="-118" y="-50" width="236" height="66" rx="22" fill="#fff" stroke="#9ddc8a" stroke-width="5"/>${wordSvg(round.pic.word, 210, 44)}`;
  return revealWord(g, 0, animate);
}

// a star in the row lights up, then the next round comes in
async function nextRound() {
  const id = roundId;
  ri++;
  fillStar(ri - 1);
  sfx.star();
  if (ri >= rounds.length) return win();
  await tween(300, (k) => {
    for (const el of $('tilesG').children) el.setAttribute('opacity', 1 - k);
  });
  if (id !== roundId || won) return;
  startRound();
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

// ---------- catch: bubbles with letters float up; pop the right ones ----------
const BR = 64; // a bubble
function layoutCatch(bw, bh) {
  const wide = bw / bh > 1;
  let W, H, owl, sky;
  if (wide) {
    H = 640;
    W = (bw / bh) * H;
    const os = 0.92;
    owl = { x: 20 + OX * os, y: (H - OH * os) / 2 + OY * os, s: os };
    sky = { x0: OW * os + 40 + BR, x1: W - BR - 10, top: -BR, bottom: H + BR };
  } else {
    W = 640;
    H = (bh / bw) * W;
    const os = 0.66;
    owl = { x: W / 2, y: 8 + OY * os, s: os };
    sky = { x0: BR + 10, x1: W - BR - 10, top: OH * os + BR * 0.2, bottom: H + BR };
  }
  G = { W, H, owl, sky, tiles: [], s: bw / W };
  board.setAttribute('viewBox', `0 0 ${W} ${H}`);
  board.innerHTML = `<g id="owlG"></g><g id="bubG"></g><g id="fx"></g><g id="hintG"></g>`;
  drawOwl();
  bubbles = [];
}

let catchOn = false;
let spawnIn = 0;
let sinceTarget = 0;
function startCatch() {
  caught = 0;
  bubbles = [];
  spawnIn = 0.3;
  sinceTarget = 0;
  if (!catchOn) {
    catchOn = true;
    lastFrame = performance.now();
    requestAnimationFrame(catchFrame);
  }
}
function stopCatch() {
  catchOn = false;
  bubbles = [];
}
function spawn() {
  const r = round, sky = G.sky;
  const target = sinceTarget >= 2 || Math.random() < 0.42;
  sinceTarget = target ? 0 : sinceTarget + 1;
  const L = target ? r.letter : r.foil[Math.floor(Math.random() * r.foil.length)];
  const c = caseOf(lv, lang);
  const ch = c === 'upper' ? L : c === 'lower' ? L.toLowerCase() : Math.random() < 0.5 ? L : L.toLowerCase();
  // not on top of a bubble that is still low
  let x = 0;
  for (let tries = 0; tries < 8; tries++) {
    x = sky.x0 + Math.random() * Math.max(1, sky.x1 - sky.x0);
    if (!bubbles.some((b) => Math.abs(b.x0 - x) < BR * 2.2 && b.y > sky.bottom - BR * 3)) break;
  }
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'bub');
  g.innerHTML = `<g class="bin">${A.bubble(BR)}<text class="bubLetter" y="${BR * 0.42}" text-anchor="middle" font-size="${BR * 1.25}">${ch}</text></g>`;
  const b = { el: g, x0: x, x, y: sky.bottom, ph: Math.random() * 6, L, ch, target, shake: 0, gone: false };
  g.addEventListener('pointerdown', (e) => onBubble(e, b));
  $('bubG').append(g);
  bubbles.push(b);
}
function catchFrame(now) {
  if (!catchOn) return;
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (round?.mode === 'catch' && !won && !playEl.hidden && G?.sky) {
    const sp = round.speed;
    spawnIn -= dt;
    if (spawnIn <= 0 && bubbles.length < 7) {
      spawn();
      spawnIn = (1.25 + Math.random() * 0.5) / sp;
    }
    const sky = G.sky;
    for (const b of bubbles) {
      b.y -= 95 * sp * dt;
      b.ph += dt * 1.6;
      b.x = b.x0 + Math.sin(b.ph) * 18;
      if (b.shake > 0) b.shake = Math.max(0, b.shake - dt);
      const wob = b.shake ? Math.sin(b.shake * 40) * 10 * b.shake * 2 : 0;
      // fade out near the top of the sky
      const fade = Math.min(1, (b.y - sky.top) / (BR * 1.5));
      b.el.setAttribute('transform', `translate(${b.x + wob} ${b.y})`);
      b.el.setAttribute('opacity', Math.max(0, fade));
      if (b.y < sky.top) b.gone = true;
    }
    for (const b of bubbles) if (b.gone) b.el.remove();
    bubbles = bubbles.filter((b) => !b.gone);
  }
  requestAnimationFrame(catchFrame);
}
function onBubble(e, b) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (won || b.gone || b.popped) return;
  stopHint();
  if (!b.target) {
    sfx.no();
    b.shake = 0.5;
    if (!b.counted) {
      b.counted = true;
      mistakes++;
    }
    setMood('hmm', 1100);
    toast(t('oops.catch', { M: b.ch, L: named(round.letter) }));
    return;
  }
  b.popped = true;
  b.gone = true;
  b.el.remove();
  sfx.pop();
  say(round.letter, lang);
  sparkle(b.x, b.y, '#7cc4f0');
  caught++;
  fillStar(caught - 1);
  setMood('yay', 900);
  wiggleCard(6, 500);
  if (caught >= round.count) {
    ri = rounds.length;
    win();
  } else toast(t('yes.catch'), 1200);
}

// ---------- finished ----------
async function win() {
  won = true;
  stopHint();
  playEl.classList.add('locked');
  const stars = mistakes <= 1 ? 3 : mistakes <= 3 ? 2 : 1;
  saveBest(lv.index, stars);
  const i = lv.index, last = i === levels.length - 1;
  await wait(500);
  setMood('yay');
  sfx.win();
  confetti();
  const body = $('owlBody');
  if (body) await tween(900, (k) => body.isConnected && body.setAttribute('transform', `translate(0 ${-Math.abs(Math.sin(k * Math.PI * 3)) * 30})`));
  for (const b of bubbles) b.el.remove();
  stopCatch();
  await wait(400);
  if (!lv || lv.index !== i || !won) return;
  const letters = lv.mode === 'catch' ? [lv.target[lang]] : [...new Set(rounds.map((r) => r.letter))];
  const c = caseOf(lv, lang);
  const text = last ? '★' : letters.slice(0, 4).map((L) => (c === 'lower' ? L.toLowerCase() : L)).join(' ');
  $('winPic').innerHTML = owlWith(text, 'yay', letters.length > 3 && !last ? 80 : 110);
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}

// ---------- hints: a ring and a tapping hand on a right answer ----------
function stopHint() {
  hintRun++;
  $('hand').hidden = true;
  const h = $('hintG');
  if (h) h.innerHTML = '';
  for (const b of bubbles) b.el.classList.remove('glow');
}
function screenAt(x, y) {
  const p = new DOMPoint(x, y).matrixTransform(board.getScreenCTM());
  return { x: p.x, y: p.y };
}
function handAt({ x, y }) {
  const hand = $('hand');
  hand.style.left = `${x - 20}px`;
  hand.style.top = `${y - 6}px`;
  hand.hidden = false;
}
async function showHint() {
  if (won || !round || busy) return;
  stopHint();
  const id = hintRun;
  if (round.mode === 'catch') {
    for (const b of bubbles) if (b.target) b.el.classList.add('glow');
    const b = bubbles.find((x) => x.target && x.y > G.sky.top + BR * 2);
    if (b) handAt(screenAt(b.x, b.y));
    await wait(1600);
    if (id === hintRun) $('hand').hidden = true;
    await wait(1400);
    if (id === hintRun) stopHint();
    return;
  }
  const j = round.tiles.findIndex((x, k) => x.right && !found.has(k));
  if (j < 0) return;
  const { x, y } = G.tiles[j];
  $('hintG').innerHTML = `<rect x="${x - 122}" y="${y - 122}" width="244" height="244" rx="44" fill="none" stroke="#ffb15c" stroke-width="10" stroke-dasharray="20 14" class="glowBox"/>`;
  handAt(screenAt(x, y + 40));
  await wait(2600);
  if (id === hintRun) stopHint();
}

// the first level shows the hand by itself when the child waits
setInterval(() => {
  if (!lv || won || busy || playEl.hidden || !$('win').hidden) return;
  idle += 0.25;
  if (guided && idle > 6) {
    idle = -4;
    showHint();
  }
}, 250);

// ---------- little helpers ----------
function sparkle(cx, cy, color) {
  const fx = $('fx');
  if (!fx) return;
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', j % 3 ? 8 : 11);
    c.setAttribute('fill', j % 2 ? '#fff' : color);
    fx.append(c);
    tween(600, (k) => {
      c.setAttribute('cx', cx + Math.cos(a) * 120 * ease(k));
      c.setAttribute('cy', cy + Math.sin(a) * 120 * ease(k));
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
  const letters = 'AEIOUKLMSTÕÄÖÜ';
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
  if (m) hush();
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

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes its rounds;
// &auto plays by itself (taps right answers), &auto=wrong taps a wrong one first
if (q.has('level')) startLevel(Math.max(0, Math.min(levels.length - 1, Number(q.get('level')) - 1)));
else showTitle();
if (q.has('auto')) {
  const fumble = q.get('auto') === 'wrong';
  let tried = -1;
  setInterval(() => {
    if (!lv || won || busy || playEl.hidden) {
      if (won && !$('win').hidden && q.get('auto') !== 'stop') $('nextBtn').click();
      return;
    }
    if (round.mode === 'catch') {
      const b = bubbles.find((x) => x.target && x.y < G.sky.bottom - BR && x.y > G.sky.top + BR);
      if (b) b.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return;
    }
    let j = round.tiles.findIndex((x, k) => x.right && !found.has(k));
    if (fumble && tried !== roundId) {
      tried = roundId;
      j = round.tiles.findIndex((x) => !x.right);
    }
    if (j >= 0) $('tilesG').children[j].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  }, 1100);
}

// lets a test script see the state
window.__tj = () => ({ lv, round, rounds, ri, won, mistakes, found: [...found], G, bubbles: bubbles.map((b) => ({ x: b.x, y: b.y, target: b.target })), toScreen: screenAt });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
