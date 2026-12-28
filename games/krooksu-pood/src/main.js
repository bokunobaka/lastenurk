// Krooksu pood: Krooks the frog keeps a shop. A customer wants a thing with a price; the child puts coins from the purse on
// the counter (drag or tap; tap again takes one back). Every ring next to the price is one euro, and the money fills the rings,
// so it can be solved by counting. Exactly right: the customer gets the thing and something funny happens. Too much is no
// fail, Krooks shakes his head and the extra is taken back. Screens: title -> play -> win.
import './style.css';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import * as A from './art.js';
import { PICS, THINGS, CUSTOMERS } from './goods.js';
import { levels, makeRounds, nextStep, ways, sum, NOTE } from './levels.js';
import { t, euros, lang, setLang, applyText } from './i18n.js';
import { sfx, unlock, isMuted, toggleMute } from './sound.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const q = new URLSearchParams(location.search);
const FAST = Number(q.get('fast')) || 1; // dev: everything quicker
const wait = (ms) => new Promise((r) => setTimeout(r, ms / FAST));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a + (b - a) * k;
const wave = (k, n = 1) => Math.sin(k * Math.PI * 2 * n);
const arch = (k) => Math.sin(k * Math.PI);
const pop = (k) => (k < 1 ? Math.max(0, 1.14 * Math.sin((k * Math.PI) / 2) - 0.14 * k * k) : 1);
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
const SAVE = 'krooksu-pood.best';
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
  globalThis.LastenurkStickers.progress('krooksu-pood', { done: Object.keys(best).length }, { quiet, lang, muted: isMuted() });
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
let round = null; // see parse() and makeRounds() in levels.js
let coins = []; // the money of this round: { v, gone, x, y, s (now), gx, gy, gs (where it is going) }
let mat = []; // indexes of the money on the counter, in the order it was put there
let G = null; // layout
let drag = null; // { j or item, id, dx, dy, sx, sy, moved }
let mistakes = 0;
let slips = 0; // mistakes in this round
let ghost = 0; // afford: the price that was too high, shown as rings after the money
let busy = false;
let won = false;
let idle = 0;
let guided = false;
let roundId = 0;
let hintRun = 0;
let mood = 'happy';
let moodTimer = 0;
let moving = false;

const board = $('board');
const playEl = $('play');
const picking = () => round.answer >= 0;
const paid = () => sum(mat.map((j) => coins[j].v));
const coinEl = (j) => $('coinsG').children[j];
const itemEl = (k) => $('itemsG').querySelector(`[data-k="${k}"]`);
const customer = () => CUSTOMERS[round.customer];

// ---------- title screen ----------
function leave() {
  roundId++;
  stopHint();
  drag = null;
}
function showTitle() {
  leave();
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
const at = (x, y, s, inner, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;
// Krooks behind his stall, with some goods and money on it
const stall = (mood) => `<rect x="-250" y="-250" width="14" height="330" fill="#d9b583"/><rect x="236" y="-250" width="14" height="330" fill="#d9b583"/>
  <clipPath id="behind"><rect x="-250" y="-300" width="500" height="380"/></clipPath><g clip-path="url(#behind)">${at(0, -10, 1, A.krooks(mood))}</g>
  <rect x="-262" y="58" width="524" height="96" rx="16" fill="#e2ba82"/><rect x="-262" y="50" width="524" height="30" rx="14" fill="#f6d9ab"/>
  ${at(-A.HANDS, 60, 1.05, A.hand())}${at(A.HANDS, 60, 1.05, A.hand())}
  ${at(-200, 8, 0.5, PICS.õun)}${at(204, 4, 0.52, PICS.jäätis)}
  ${at(-110, 116, 0.62, A.money(1), -8)}${at(0, 114, 0.72, A.money(5), 4)}${at(112, 116, 0.6, A.money(2), 8)}
  <g transform="translate(-270 -282)">${A.awning(540, 48)}</g>`;

// ---------- play screen ----------
function startLevel(i, seed = q.has('seed') ? Number(q.get('seed')) : Math.floor(Math.random() * 1e6)) {
  leave();
  lv = levels[i];
  rounds = makeRounds(lv, seed, Object.keys(THINGS), Object.keys(CUSTOMERS));
  ri = 0;
  mistakes = 0;
  won = false;
  guided = [0, 4, 10, 17].includes(i); // the levels where something quite new starts
  $('title').hidden = true;
  $('win').hidden = true;
  playEl.hidden = false;
  $('badge').textContent = i + 1;
  startRound();
  if (lv.tip) toast(t(lv.tip), 6000);
}
function roundTip() {
  if (!round) return '';
  const { kind, prices: p } = round;
  if (kind === 'two') return t('do.two', { a: p[0], b: p[1] });
  if (kind === 'afford') return t('do.afford', { e: euros(sum(round.coins)) });
  if (kind === 'more' || kind === 'less') return t(`do.${kind}${p.length}`);
  return t(kind === 'exact' ? 'do.exact' : kind === 'change' ? 'do.change' : kind === 'share' ? (round.half ? 'do.share2' : 'do.share') : 'do.pay', { e: euros(p[0]) });
}

async function startRound() {
  const id = ++roundId;
  stopHint();
  round = rounds[ri];
  // the second customer of a pair pays with what is left in the purse
  if (!round.half) coins = round.coins.map((v) => ({ v, gone: false, x: 0, y: 0, s: 1 }));
  mat = [];
  slips = 0;
  ghost = 0;
  drag = null;
  idle = 0;
  busy = true;
  mood = 'happy';
  $('hintBtn').classList.remove('glow');
  setTip(roundTip());
  layout();
  person(400);
  const pops = [...board.querySelectorAll('#itemsG .in'), $('noteIn'), $('bubbleIn')].filter(Boolean);
  for (const el of pops) el.setAttribute('transform', 'scale(0)');
  $('barG').setAttribute('opacity', 0);
  if (!round.half) $('coinsG').setAttribute('opacity', 0);
  sfx.bell();
  await tween(620, (k) => id === roundId && person(400 * (1 - ease(k)), -Math.abs(wave(k, 1.5)) * 18));
  if (id !== roundId) return;
  sfx.whoosh();
  await Promise.all(pops.map((el, k) => wait(k * 90).then(() => tween(320, (u) => el.isConnected && el.setAttribute('transform', `scale(${pop(u)})`)))));
  if (id !== roundId) return;
  await tween(200, (k) => id === roundId && ($('barG').setAttribute('opacity', k), !round.half && $('coinsG').setAttribute('opacity', k)));
  if (id !== roundId) return;
  busy = false;
}

// ---------- layout: the shop on top, the counter with rings and mat below, the purse at the bottom (or beside, on low screens) ----------
// money in rows, as big as it fits; at most `max` times its own size
function flow(vals, w, h, max, widthOf = (v) => A.SIZE[v][0]) {
  const GAP = 14, ROW = 110;
  let out = null;
  for (let rows = 1; rows <= Math.min(4, Math.max(1, vals.length)); rows++) {
    const total = sum(vals.map((v) => widthOf(v) + GAP)), list = [[]];
    let used = 0;
    vals.forEach((v, j) => {
      const wv = widthOf(v) + GAP;
      if (list.length < rows && list.at(-1).length && used + wv / 2 > (total / rows) * list.length) list.push([]);
      list.at(-1).push(j);
      used += wv;
    });
    const width = (r) => sum(r.map((j) => widthOf(vals[j]) + GAP)) - GAP;
    const s = Math.min(max, w / Math.max(1, ...list.map(width)), h / (list.length * ROW - 6));
    if (out && s <= out.s) continue;
    const pos = [];
    list.forEach((r, ro) => {
      let x = -width(r) / 2;
      for (const j of r) {
        const wj = widthOf(vals[j]);
        pos[j] = { x: (x + wj / 2) * s, y: (ro - (list.length - 1) / 2) * ROW * s };
        x += wj + GAP;
      }
    });
    out = { s, pos };
  }
  return out;
}

function layout() {
  if (!lv || !round) return;
  const r = $('boardWrap').getBoundingClientRect();
  const a = Math.max(200, r.width) / Math.max(150, r.height);
  const side = a > 1.75, wide = a > 1.05; // side: a phone lying down
  const H = side ? 430 : wide ? 640 : Math.max(760, 640 / a);
  const W = H * a;
  const pick = picking(), money = !pick;
  const aw = side ? 20 : wide ? 34 : 40; // awning
  const cy = side ? (pick ? 176 : 196) : wide ? (round.kind === 'afford' ? 206 : pick ? 236 : 262) : clamp(H * 0.33, 262, 400);
  const ks = Math.min((cy - aw - 22) / 290, (W * 0.26) / 300), cs = Math.min((cy - aw - (wide ? 42 : 30)) / 162, (W * 0.3) / 200);
  const kx = side ? W * 0.17 : 156 * ks + 16, px = side ? W * 0.83 : W - 100 * cs - 8;
  const z0 = kx + 150 * ks + 6, z1 = px - 96 * cs - 6, zx = (z0 + z1) / 2, zw = z1 - z0; // free wall between the two
  const n = round.things.length;
  G = { W, H, side, wide, cy, aw, krooks: { x: kx, s: ks }, cust: { x: px, s: cs }, zone: { x: zx, w: zw } };

  // things for sale
  const waiting = round.kind === 'share'; // two of the same, one for each customer
  const slots = waiting ? 2 : n;
  if (money) {
    const size = Math.min(170, cy - aw - 62, slots > 1 ? zw / 2 - 4 : zw - 20);
    G.items = Array.from({ length: slots }, (_, k) => ({ x: zx + (k - (slots - 1) / 2) * Math.max(size + 6, 112), y: cy + 2 - size / 2, size, tagY: cy + 48, tagS: Math.min(1, (zw / slots) / 112) }));
  } else {
    const iw = side && round.kind === 'afford' ? W * 0.6 : Math.min(W, 860), ix = side && round.kind === 'afford' ? W * 0.31 : W / 2;
    const below = round.kind !== 'afford' || side ? 14 : wide ? 178 : 270; // room for rings and purse
    const ts = clamp((iw / n - 24) / 104, 0.8, round.kind === 'afford' && wide ? 1 : side ? 1 : 1.35), high = Math.max(...round.prices) > 10 ? 104 : Math.max(...round.prices) > 5 ? 90 : 76;
    const free = H - cy - below - 20;
    const size = Math.min(iw / n - 26, free - high * ts, wide ? 230 : 290);
    const y0 = cy + 10 + Math.max(0, (free - size - high * ts) / 2);
    G.items = round.prices.map((_, k) => ({ x: ix + (k - (n - 1) / 2) * Math.min(iw / n, size + 90), y: y0 + size / 2, size, tagY: y0 + size + high * ts, tagS: ts }));
  }

  // the rings, one for each euro
  const rings = round.kind === 'afford' ? sum(round.coins) : round.kind === 'change' ? NOTE : round.need;
  const per = wide ? 20 : 10;
  const afford = round.kind === 'afford';
  const st = Math.min(side ? 36 : wide ? 48 : 58, ((side && afford ? W * 0.36 : W) - 60) / (per === 20 ? Math.max(rings + 4.6, 10) : Math.min(10.8, Math.max(rings + (money ? 4.9 : 1.2), 6))));
  const barRows = per === 10 && (afford ? Math.max(...round.prices) : rings + (money ? 4 : 0)) > 10 ? 2 : 1;
  const purseH = side ? 118 : wide ? 104 : 170;
  const barY = money ? cy + 66 + st / 2 : side ? H - purseH - 56 : H - purseH - 22 - (barRows - 0.5) * st - 10;
  G.bar = { x: side && afford ? W * 0.8 : W / 2, y: barY, st, per, n: rings, rows: barRows };

  // mat and purse
  const top = barY + (barRows - 0.5) * st + 16, rest = H - top - 14;
  if (side && money) {
    G.mat = { x: W * 0.255, y: top + rest / 2 - 2, w: W * 0.47, h: rest };
    G.purse = { x: W * 0.745, y: top + rest / 2 + 2, w: W * 0.47, h: rest - 12 };
  } else if (money) {
    const w = Math.min(W - 30, 800), h1 = Math.min(rest * 0.47, 330);
    const h2 = Math.min(rest - h1 - 22, 400);
    G.mat = { x: W / 2, y: top + h1 / 2, w, h: h1 };
    G.purse = { x: W / 2, y: top + h1 + 20 + h2 / 2, w, h: h2 };
  } else if (afford) G.purse = { x: side ? W * 0.8 : W / 2, y: H - 14 - purseH / 2, w: side ? W * 0.37 : Math.min(W - 40, 700), h: purseH };

  const max = side ? 1 : wide ? 1.05 : 1.3;
  if (G.purse) {
    const f = flow(coins.map((c) => c.v), G.purse.w - 50, G.purse.h - 30, max);
    G.home = f.pos.map((p) => ({ x: G.purse.x + p.x, y: G.purse.y + p.y + 2 }));
    G.scale = f.s;
  }
  if (round.count) {
    const five = round.coins.includes(5) ? 152 : 104;
    const f = flow(Array(round.count).fill(0), G.mat.w - 40, G.mat.h - 24, G.scale, () => five);
    G.places = f.pos.map((p) => ({ x: G.mat.x + p.x, y: G.mat.y + p.y }));
    G.placeS = f.s;
  }

  board.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const shelfRoom = cy - aw - 162 * cs;
  board.innerHTML = `<rect width="${W}" height="${cy + 4}" fill="#dcedf5"/>${wall(W, cy)}
    ${!wide && shelfRoom > 120 ? at(W / 2, aw + shelfRoom * 0.5 + 60, 0.9, A.shelf(W * 0.94)) : ''}
    <g id="flagsG"></g>${A.awning(W, aw)}<g id="krooksG" transform="translate(${kx} ${cy}) scale(${ks}) translate(0 -70)"><g id="krooks">${A.krooks(mood)}</g></g>
    <g id="custG" transform="translate(${px} ${cy}) scale(${cs})"><g id="cust"><g transform="scale(${customer().flip ? -1 : 1} 1) translate(0 ${-customer().edge})">${PICS[round.customer]}</g></g></g>
    ${A.counter(W, cy, H)}
    ${at(kx - A.HANDS * ks, cy + 2, ks * 1.05, A.hand())}${at(kx + A.HANDS * ks, cy + 2, ks * 1.05, A.hand())}
    <g id="paws" transform="translate(${px} ${cy + 2}) scale(${cs})">${customer().paws ? at(-52, 0, 0.6, A.hand(customer().paws)) + at(52, 0, 0.6, A.hand(customer().paws)) : ''}</g>
    ${G.mat ? at(G.mat.x, G.mat.y, 1, A.mat(G.mat.w, G.mat.h)) : ''}${(G.places || []).map((p) => at(p.x, p.y, G.placeS, A.place)).join('')}
    ${G.purse ? at(G.purse.x, G.purse.y, 1, (round.kind === 'change' ? A.till : A.purse)(G.purse.w, G.purse.h)) : ''}
    ${G.home ? G.home.map((p, j) => (coins[j].gone ? '' : `<ellipse cx="${p.x}" cy="${p.y + 3}" rx="${(A.SIZE[coins[j].v][0] / 2) * G.scale * 0.9}" ry="${40 * G.scale}" fill="#000" opacity=".1"/>`)).join('') : ''}
    <g id="barG"></g><g id="bubbleG"></g><g id="noteG"></g><g id="itemsG"></g><g id="coinsG"></g><g id="fx"></g><g id="hintG"></g>`;
  drawFlags(ri);
  if (pick) {
    const bw = Math.min(210, zw), bh = Math.min(150, cy - aw - (G.side ? 46 : 70)), y = cy - 8 - bh / 2;
    $('bubbleG').setAttribute('transform', `translate(${zx} ${y})`);
    $('bubbleG').innerHTML = `<g id="bubbleIn">${A.bubble(bw, bh)}${at(0, 0, Math.min(bh / (afford ? 90 : 130), bw / 170), afford ? A.smallPurse(sum(round.coins)) : A.piles(round.kind))}</g>`;
  }
  if (round.kind === 'change') {
    // the customer's 5 € lies in front of him
    $('noteG').setAttribute('transform', `translate(${px - 6} ${cy + (side || !wide ? 36 : 50)}) scale(${wide && !side ? 0.72 : 0.6})`);
    $('noteG').innerHTML = `<g id="noteIn">${A.money(5)}</g>`;
  }
  drawItems();
  $('coinsG').innerHTML = round.kind === 'more' || round.kind === 'less' ? '' : coins.map((c) => `<g class="coin${pick ? ' still' : ''}" ${c.gone ? 'visibility="hidden"' : ''}>${A.money(c.v)}</g>`).join('');
  [...$('coinsG').children].forEach((el, j) => el.addEventListener('pointerdown', (e) => onCoin(e, j)));
  aim();
  for (const c of coins) if (!c.gone) (c.x = c.gx), (c.y = c.gy), (c.s = c.gs);
  drawCoins();
  drawBar();
  $('krooks').onpointerdown = (e) => {
    e.preventDefault();
    unlock();
    idle = 0;
    sfx.croak();
    hop($('krooks'), 34);
  };
  $('custG').onpointerdown = (e) => {
    e.preventDefault();
    unlock();
    idle = 0;
    if (busy || won) return;
    sfx.boing();
    tween(420, (k) => $('cust') && person(0, -arch(k) * 26));
  };
}
// soft stripes on the wall
const wall = (W, h) => {
  let o = '';
  for (let x = 0; x < W; x += 84) o += `<rect x="${x}" width="42" height="${h}" fill="#cde4ef" opacity=".6"/>`;
  return o;
};
const drawFlags = (have) => {
  const n = rounds.length;
  $('flagsG').setAttribute('transform', `translate(${G.zone.x} ${G.aw + (G.side ? 12 : 20)}) scale(${G.side ? 0.62 : Math.min(picking() ? 0.8 : 1, (G.zone.w + 30) / (n * 46))})`);
  $('flagsG').innerHTML = A.flags(n, have, n * 46);
};
function drawItems() {
  const half = round.half;
  $('itemsG').innerHTML = G.items
    .map((it, k) => {
      const share = round.kind === 'share', thing = round.things[share ? 0 : k], price = round.prices[share ? 0 : k];
      if (share && half && k === 0) return ''; // the first one is sold
      return `<g ${share && !half && k === 1 ? 'opacity=".42"' : ''}><g class="item${picking() ? ' pick' : ''}" data-k="${k}"><g class="in"><rect x="-100" y="-100" width="200" height="200" fill="#fff" opacity="0"/>${PICS[thing]}</g></g>
        <g class="${picking() ? 'item pick' : ''}" data-tag="${k}" transform="translate(${it.x} ${it.tagY}) scale(${it.tagS})"><g class="in">${A.tag(price, share ? 0 : k, picking())}</g></g></g>`;
    })
    .join('');
  G.items.forEach((it, k) => {
    putItem(k, it.x, it.y, it.size / 200);
    for (const el of [itemEl(k), $('itemsG').querySelector(`[data-tag="${k}"]`)]) el?.addEventListener('pointerdown', (e) => onItem(e, k));
  });
}
function putItem(k, x, y, s, r = 0, sx = 1, sy = 1) {
  itemEl(k)?.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${s * sx} ${s * sy})`);
}
// the customer, moved from his place by x, y (in his own units), turned and stretched about the edge of the counter
function person(x = 0, y = 0, r = 0, sx = 1, sy = 1) {
  const tr = `translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})`;
  $('cust')?.setAttribute('transform', tr);
  if ($('paws')) $('paws').style.visibility = Math.abs(y) > 2 || r || Math.abs(x) > 4 ? 'hidden' : '';
}
function setMood(m, ms = 0) {
  clearTimeout(moodTimer);
  mood = m;
  if ($('krooks')) $('krooks').innerHTML = A.krooks(m);
  if (ms) moodTimer = setTimeout(() => !won && setMood('happy'), ms / FAST);
}
const hop = (el, h = 40, ms = 500) => tween(ms, (k) => el?.isConnected && el.setAttribute('transform', `translate(0 ${-arch(k) * h})`));
// Krooks shakes his head, kindly
function headShake() {
  sfx.no();
  setMood('hmm', 1500);
  const el = $('krooks');
  tween(900, (k) => el.isConnected && el.setAttribute('transform', `translate(${wave(k, 2.5) * 20 * (1 - k * 0.4)} 0) rotate(${wave(k, 2.5) * 5 * (1 - k)} 0 60)`)).then(() => el.isConnected && el.setAttribute('transform', ''));
}

// ---------- the rings: one for each euro of the price; money fills them, a 2 € coin two at once ----------
function cell(i) {
  const { x, y, st, per, n } = G.bar;
  const full = Math.min(n, per), gap = (c) => Math.floor(c / 5) * st * 0.3;
  const c = i % per;
  return { x: x + (c - (full - 1) / 2) * st + gap(c) - gap(full - 1) / 2, y: y + Math.floor(i / per) * st };
}
function drawBar(lit = -1) {
  const el = $('barG');
  if (!el || round.kind === 'more' || round.kind === 'less') return;
  const { st, n, per } = G.bar, R = st * 0.4, two = round.kind === 'two';
  let o = '';
  // white ground under the rings
  for (let a = 0; a < n; a += per) {
    const p = cell(a), z = cell(Math.min(n, a + per) - 1);
    o += `<rect x="${p.x - st * 0.62}" y="${p.y - st * 0.52}" width="${z.x - p.x + st * 1.24}" height="${st * 1.04}" rx="${st * 0.5}" fill="#fff" opacity=".92"/>`;
  }
  const ring = (i, k) => `<circle cx="${cell(i).x}" cy="${cell(i).y}" r="${R - 1.5}" fill="${i < n ? '#fff' : '#fff6e2'}" stroke="${A.TAG[k][0]}" stroke-width="3.5"/>`;
  for (let i = 0; i < n; i++) if (round.kind !== 'afford') o += ring(i, two && i >= round.prices[0] ? 1 : 0);
  if (round.kind !== 'afford' && round.kind !== 'change') {
    const z = cell(n - 1);
    o += num(z, n, A.TAG[two ? 1 : 0][0], 0.9);
  }
  // what fills them: [how many, colour, dark colour]
  const parts = [];
  if (round.kind === 'change') parts.push([round.prices[0], ...A.TAG[0]]);
  for (const c of round.kind === 'afford' ? coins : mat.map((j) => coins[j])) parts.push([c.v, ...A.TINT[c.v]]);
  let i = 0;
  for (const [v, c, d] of parts) {
    for (const [col, dy] of [[d, st * 0.05], [c, 0]])
      for (let k = i; k < i + v; k++) {
        const p = cell(k), nx = k + 1 < i + v && (k + 1) % per ? cell(k + 1) : p;
        o += `<path d="M${p.x} ${p.y + dy} H${nx.x + 0.01}" stroke="${col}" stroke-width="${R * 2}" stroke-linecap="round"/>`;
      }
    for (let k = i; k < i + v; k++) {
      const p = cell(k);
      if (k >= n && round.kind !== 'afford') o += `<circle cx="${p.x}" cy="${p.y}" r="${R + 1}" fill="none" stroke="#ff5f6d" stroke-width="4"/>`;
      o += num(p, k + 1, '#fff', k === lit ? 1.35 : 1);
    }
    i += v;
  }
  for (let k = n; k < ghost; k++) o += `<circle class="glowBox" cx="${cell(k).x}" cy="${cell(k).y}" r="${R - 1.5}" fill="#fff" stroke="#ff5f6d" stroke-width="4" stroke-dasharray="6 5"/>`;
  el.innerHTML = o;
}
const num = (p, n, fill, s) => {
  const f = G.bar.st * 0.56 * s;
  return `<text class="num" x="${p.x}" y="${p.y + f * 0.34}" text-anchor="middle" font-size="${f}" fill="${fill}">${n}</text>`;
};

// ---------- moving money: every piece glides to where it belongs ----------
function aim() {
  if (!G.home) return;
  let onMat = null;
  if (!round.count && mat.length) onMat = flow(mat.map((j) => coins[j].v), G.mat.w - 40, G.mat.h - 24, G.scale);
  coins.forEach((c, j) => {
    if (c.gone) return;
    const i = mat.indexOf(j);
    const p = i < 0 ? G.home[j] : round.count ? G.places[i] : { x: G.mat.x + onMat.pos[i].x, y: G.mat.y + onMat.pos[i].y };
    c.gx = p.x;
    c.gy = p.y;
    c.gs = i < 0 ? G.scale : round.count ? G.placeS : onMat.s;
  });
}
function drawCoins() {
  if (!$('coinsG').children.length) return;
  coins.forEach((c, j) => !c.gone && coinEl(j).setAttribute('transform', `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) scale(${c.s.toFixed(3)})`));
}
function kick() {
  if (moving) return;
  moving = true;
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000) * FAST;
    last = now;
    const k = 1 - Math.exp(-dt * 14);
    let still = true;
    if (!lv || playEl.hidden) return (moving = false);
    coins.forEach((c, j) => {
      if (c.gone || (drag?.moved && drag.j === j)) return;
      if (Math.abs(c.x - c.gx) + Math.abs(c.y - c.gy) + Math.abs(c.s - c.gs) * 60 < 0.4) return void ((c.x = c.gx), (c.y = c.gy), (c.s = c.gs));
      still = false;
      c.x = mix(c.x, c.gx, k);
      c.y = mix(c.y, c.gy, k);
      c.s = mix(c.s, c.gs, k);
    });
    drawCoins();
    if (still) moving = false;
    else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function boardPoint(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
function onCoin(e, j) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (won || busy || drag || picking() || coins[j].gone) return;
  stopHint();
  const p = boardPoint(e), c = coins[j];
  drag = { j, id: e.pointerId, dx: c.x - p.x, dy: c.y - p.y, sx: p.x, sy: p.y, moved: false };
}
function onItem(e, k) {
  e.preventDefault();
  unlock();
  idle = 0;
  if (won || busy || drag) return;
  stopHint();
  if (!picking()) {
    sfx.pop();
    const el = itemEl(k)?.querySelector('.in');
    if (el) hop(el, 30, 320);
    return;
  }
  const p = boardPoint(e), it = G.items[k];
  drag = { item: k, j: -1, id: e.pointerId, dx: it.x - p.x, dy: it.y - p.y, x: it.x, y: it.y, sx: p.x, sy: p.y, moved: false };
}
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const p = boardPoint(e);
  if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 14) {
    drag.moved = true;
    sfx.tap();
    if (drag.j >= 0) {
      const el = coinEl(drag.j);
      el.classList.add('held');
      // the held piece is drawn above the others; the order of the elements must stay, so a copy goes on top
      el.setAttribute('opacity', 0);
      const top = el.cloneNode(true);
      top.id = 'heldCoin';
      top.setAttribute('opacity', 1);
      $('fx').append(top);
    } else itemEl(drag.item).classList.add('held');
  }
  if (!drag.moved) return;
  const x = clamp(p.x + drag.dx, 40, G.W - 40), y = clamp(p.y + drag.dy, 40, G.H - 40);
  if (drag.j >= 0) {
    const c = coins[drag.j];
    c.x = x;
    c.y = y;
    c.s = G.scale * 1.08;
    $('heldCoin').setAttribute('transform', `translate(${x} ${y}) scale(${c.s})`);
  } else {
    drag.x = x;
    drag.y = y;
    putItem(drag.item, x, y, (G.items[drag.item].size / 200) * 1.06);
  }
});
function drop(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (d.j < 0) {
    const it = G.items[d.item], c = G.cust;
    itemEl(d.item).classList.remove('held');
    // a thing is chosen with a tap, or by taking it to the customer (or anywhere up off the counter)
    if (!cancelled && (!d.moved || d.y < G.cy + 20 || Math.hypot(d.x - c.x, d.y - G.cy) < 170)) return choose(d.item, d);
    return void tween(260, (k) => putItem(d.item, mix(d.x, it.x, ease(k)), mix(d.y, it.y, ease(k)), it.size / 200));
  }
  if (d.moved) {
    const el = coinEl(d.j);
    el.classList.remove('held');
    el.setAttribute('opacity', 1);
    $('heldCoin')?.remove();
    drawCoins();
  }
  const on = mat.includes(d.j), c = coins[d.j];
  const over = G.side ? c.x < G.W / 2 && c.y > G.cy : c.y < (G.mat.y + G.mat.h / 2 + G.purse.y - G.purse.h / 2) / 2;
  if (cancelled || (d.moved && over === on)) return kick(); // stays where it was
  if (on) takeBack(d.j);
  else pay(d.j);
}
window.addEventListener('pointerup', (e) => drop(e, false));
window.addEventListener('pointercancel', (e) => drop(e, true));

function takeBack(j) {
  mat.splice(mat.indexOf(j), 1);
  sfx.back();
  aim();
  kick();
  drawBar();
  check(true);
}
function pay(j) {
  const s = paid();
  // the counter already holds enough, or every place is taken: something must come back first
  if (s >= round.need || (round.count && mat.length >= round.count)) {
    kick();
    headShake();
    toast(s > round.need ? t('oops.over') : s === round.need ? t('oops.empty') : t('oops.full', { e: euros(s) }));
    return wobble(mat);
  }
  mat.push(j);
  sfx.coin(coins[j].v);
  aim();
  kick();
  drawBar();
  check();
}
function check(quiet = false) {
  const s = paid(), { need, count } = round;
  if (s === need && (!count || mat.length === count)) return finish();
  if (quiet) return;
  if (s > need || (count && mat.length === count)) {
    slip();
    headShake();
    toast(s > need ? t('oops.over') : t('oops.full', { e: euros(s) }), 3600);
    wait(260).then(() => wobble(mat));
  } else if (s === need) {
    headShake();
    toast(t('oops.empty'), 3600);
  }
}
function slip() {
  mistakes++;
  slips++;
  if (slips >= 2) $('hintBtn').classList.add('glow');
}
// the money on the counter shivers: this is what can be taken back
function wobble(list) {
  const id = roundId, els = list.map((j) => coinEl(j)?.firstElementChild && coinEl(j));
  tween(520, (k) => {
    if (id !== roundId || moving) return;
    list.forEach((j, i) => els[i]?.isConnected && !coins[j].gone && els[i].setAttribute('transform', `translate(${coins[j].x + wave(k, 3) * 6 * (1 - k)} ${coins[j].y}) scale(${coins[j].s})`));
  }).then(() => id === roundId && drawCoins());
}

// picking a thing: by its price, or by the money in the purse
async function choose(k, from) {
  const id = roundId, it = G.items[k], p = round.prices[k];
  if (k === round.answer) return finish(k, from);
  slip();
  headShake();
  toast(t(round.kind === 'afford' ? 'oops.dear' : 'oops.pick', { e: euros(p) }), 3600);
  if (round.kind === 'afford') {
    // the rings after the money show how much is missing
    ghost = p;
    drawBar();
    wait(2600).then(() => id === roundId && ((ghost = 0), drawBar()));
  }
  const start = from?.moved ? from : it;
  await tween(420, (u) => id === roundId && putItem(k, start.x + wave(u, 2.5) * 12 * (1 - u), start.y, it.size / 200));
  if (id === roundId && from?.moved && drag?.item !== k) tween(260, (u) => id === roundId && drag?.item !== k && putItem(k, mix(start.x, it.x, ease(u)), mix(start.y, it.y, ease(u)), it.size / 200));
}

// ---------- exactly right: count it once more, the money goes into the till, the customer gets the thing ----------
async function finish(chosen = -1, from = null) {
  const id = roundId, live = () => id === roundId;
  busy = true;
  stopHint();
  $('hintBtn').classList.remove('glow');
  ghost = 0;
  setMood('yay');
  const { kind, prices, need } = round;
  if (chosen >= 0) {
    sfx.pop();
    toast(t('yes', { s: euros(prices[chosen]) }), 4000);
    if (kind === 'afford') {
      const w = ways(round.coins, prices[chosen])[0];
      await collect(w, G.krooks.x);
    } else await wait(200);
  } else {
    await wait(330);
    const parts = kind === 'two' ? prices : mat.map((j) => coins[j].v);
    toast(kind === 'change' ? t('yes.change', { p: prices[0], c: need }) : t('yes', { s: parts.length > 1 ? `${parts.join(' + ')} = ${need}` : euros(need) }), 4500);
    const first = kind === 'change' ? prices[0] : 0;
    for (let i = 0; i < need && live(); i++) {
      sfx.count(i);
      drawBar(first + i);
      await wait(need > 8 ? 85 : 130);
    }
    if (!live()) return;
    drawBar();
    await wait(200);
    if (!live()) return;
    if (kind === 'change') {
      const el = $('noteG'), x = G.cust.x - 6, y = G.cy + 50;
      tween(420, (k) => el.isConnected && el.setAttribute('transform', `translate(${mix(x, G.krooks.x, ease(k))} ${mix(y, G.cy, ease(k)) - arch(k) * 60}) scale(${0.72 * (1 - k * 0.8)})`)).then(() => el.isConnected && (el.innerHTML = ''));
    }
    await collect([...mat], kind === 'change' ? G.cust.x : G.krooks.x);
  }
  if (!live()) return;
  sfx.till();
  drawFlags(ri + 1);
  hop($('krooks'), 30, 420);
  const sold = kind === 'share' ? [round.half] : kind === 'two' ? [0, 1] : [Math.max(0, chosen)];
  for (const k of sold) $('itemsG').querySelector(`[data-tag="${k}"]`).setAttribute('visibility', 'hidden');
  $('bubbleG').innerHTML = '';
  for (const k of sold) {
    if (!live()) return;
    const it = { ...G.items[k], k };
    if (from?.moved) (it.x = from.x), (it.y = from.y);
    await gag(THINGS[round.things[kind === 'share' ? 0 : k]], it, live);
  }
  if (!live()) return;
  await tween(420, (k) => live() && person(420 * k * k, -Math.abs(wave(k, 1)) * 16));
  if (!live()) return;
  await wait(120);
  if (!live()) return;
  ri++;
  if (ri >= rounds.length) return win();
  startRound();
}
async function collect(list, x) {
  const id = roundId, y = G.cy - 10;
  const from = list.map((j) => ({ ...coins[j] }));
  for (const j of list) coins[j].gone = true; // the gliding loop leaves them alone now
  mat = [];
  await Promise.all(
    list.map(async (j, i) => {
      await wait(i * 70);
      if (id !== roundId) return;
      const el = coinEl(j), c = from[i];
      sfx.coin(c.v);
      await tween(430, (k) => el.isConnected && el.setAttribute('transform', `translate(${mix(c.x, x, ease(k))} ${mix(c.y, y, ease(k)) - arch(k) * 70}) scale(${c.s * (1 - 0.75 * k)}) rotate(${k * 220})`));
      el.setAttribute('visibility', 'hidden');
    })
  );
  if (id === roundId && round.kind !== 'afford') drawBar();
}

// ---------- the funny ends: what the customer does with the thing (one kind per thing, see goods.js) ----------
async function gag(kind, it, live) {
  const { cy, W } = G, c = G.cust, u = c.s, who = customer(), f = who.flip ? -1 : 1;
  const s = it.size / 200, k = it.k;
  const head = { x: c.x + f * who.head[0] * u, y: cy + (who.head[1] - who.edge) * u };
  const mouth = { x: c.x + f * who.mouth[0] * u, y: cy + (who.mouth[1] - who.edge) * u };
  const K = { x: G.krooks.x, y: cy - 290 * G.krooks.s };
  const put = (x, y, sc = s, r = 0, sx = 1, sy = 1) => live() && putItem(k, x, y, sc, r, sx, sy);
  const me = (...a) => live() && person(...a);
  const run = (ms, fn) => tween(ms, (v) => live() && fn(v));
  const throwTo = (p, s1 = s, ms = 420, from = it, h = 70, turn = 0) =>
    run(ms, (v) => put(mix(from.x, p.x, v), mix(from.y, p.y, v) - arch(v) * h, mix(from === it ? s : s1, s1, v), turn * v));
  const gone = () => live() && itemEl(k)?.setAttribute('visibility', 'hidden');
  const sh = Math.min(s, 0.52 * u); // on or by the head
  const top = { x: head.x, y: head.y - 62 * sh }; // sitting on the head
  sfx.whoosh();
  itemEl(k).parentNode.parentNode.append(itemEl(k).parentNode); // above the other thing

  const G_ = {
    // three bites, and the customer gets rounder; then a small burp
    async eat() {
      const by = { x: mouth.x - 34 * u, y: mouth.y + 6 };
      await throwTo(by, sh);
      for (let b = 1; b <= 3 && live(); b++) {
        sfx.munch();
        crumbs(mouth);
        const a = 1 - (b - 1) * 0.32, z = b === 3 ? 0 : 1 - b * 0.32;
        await run(300, (v) => (put(mix(by.x, mouth.x, (b - 1 + v) / 3), by.y, sh * mix(a, z, ease(v))), me(0, 0, 0, 1 + 0.05 * b + arch(v) * 0.06, 1 - arch(v) * 0.09)));
      }
      gone();
      sfx.burp();
      const el = air(at(0, 0, 1, '<circle r="13" fill="none" stroke="#9fd6f5" stroke-width="5"/>'));
      await run(620, (v) => (me(0, 0, 0, 1.15 + arch(v) * 0.14 - 0.15 * v, 1 + arch(v) * 0.05), el.setAttribute('transform', `translate(${mouth.x - 30 * v} ${mouth.y - 90 * v}) scale(${0.6 + v})`), el.setAttribute('opacity', 1 - v)));
      el.remove();
    },
    // a hat that slides over the eyes
    async wear() {
      await throwTo(top, sh, 480, it, 90, 360);
      sfx.pop();
      await run(420, (v) => (me(0, -arch(v) * 18), put(top.x, top.y - arch(v) * 40 * u, sh)));
      sfx.fall();
      const low = top.y + 58 * u;
      await run(260, (v) => put(top.x, mix(top.y, low, v * v), sh * 1.12));
      await run(700, (v) => (me(wave(v, 3) * 14, 0, wave(v, 3) * 5), put(top.x + wave(v, 3) * 16 * u, low, sh * 1.12, wave(v, 3) * 8)));
      sfx.boing();
      await run(360, (v) => (me(0, -arch(v) * 24), put(top.x, mix(low, top.y, v) - arch(v) * 70 * u, sh, v * 360)));
    },
    // up and away, and slowly down again
    async lift() {
      const hold = { x: head.x + 10, y: head.y - 88 * sh };
      await throwTo(hold, sh * 1.15);
      const up = (cy + 60) / u;
      sfx.float();
      await run(900, (v) => (me(wave(v, 1) * 14, -up * v * v, wave(v, 1) * 6), put(hold.x + wave(v, 1) * 14 * u, hold.y - up * u * v * v, sh * 1.15)));
      sfx.fall();
      await run(1000, (v) => (me(wave(v, 1.5) * 26 * (1 - v), -up * (1 - v), wave(v, 1.5) * 9), put(hold.x + wave(v, 1.5) * 26 * u * (1 - v), hold.y - up * u * (1 - v), sh * 1.15)));
      sfx.boing();
      await run(300, (v) => me(0, 0, 0, 1 + arch(v) * 0.16, 1 - arch(v) * 0.2));
    },
    // head, Krooks's hat, head
    async bounce() {
      const kr = { x: K.x, y: K.y - 60 * sh };
      await throwTo(top, sh, 440, it, 100, 200);
      const path = [top, kr, top, { x: top.x, y: top.y }];
      for (let b = 0; b < 3 && live(); b++) {
        sfx.boing();
        const onHim = b !== 1;
        await Promise.all([
          run(520, (v) => put(mix(path[b].x, path[b + 1].x, v), mix(path[b].y, path[b + 1].y, v) - arch(v) * Math.min(110, path[b].y - 40), sh, v * 300)),
          onHim ? run(260, (v) => me(0, 0, 0, 1 + arch(v) * 0.1, 1 - arch(v) * 0.16)) : tween(260, (v) => $('krooks')?.setAttribute('transform', `translate(0 ${arch(v) * 26})`)),
        ]);
      }
    },
    // drives off past Krooks and comes back from the other side
    async ride() {
      const big = Math.max(s, 0.95 * u), y = cy - 34 * big + 14, lift = -46;
      await run(420, (v) => (put(mix(it.x, c.x, v), mix(it.y, y, v) - arch(v) * 40, mix(s, big, v), 0, v < 0.5 ? 1 : -1), me(0, lift * ease(v))));
      sfx.honk();
      await wait(260);
      sfx.motor();
      const away = c.x + 260 * u;
      await run(1000, (v) => (put(c.x - away * v * v, y + wave(v, 9) * 3, big, 0, -1), me((-away * v * v) / u, lift + wave(v, 9) * 3)));
      sfx.motor();
      const back = W - c.x + 260 * u;
      await run(900, (v) => (put(c.x + back * (1 - v) ** 2, y + wave(v, 9) * 3, big, 0, -1), me((back * (1 - v) ** 2) / u, lift + wave(v, 9) * 3)));
      sfx.honk();
      await wait(200);
    },
    // everybody dances to it
    async music() {
      const by = { x: (it.x + c.x) / 2, y: cy - 60 * s };
      await throwTo(by, s, 300);
      const kEl = $('krooks'), cols = [A.C.red, A.C.blue, A.C.purple, A.C.green];
      for (let b = 0; b < 6 && live(); b++) {
        sfx.beat(b);
        const n = air(A.note(cols[b % 4])), nx = by.x + (b % 2 ? 50 : -50);
        run(700, (v) => (n.setAttribute('transform', `translate(${nx + wave(v) * 16} ${by.y - 40 - 90 * v})`), n.setAttribute('opacity', 1 - v))).then(() => n.remove());
        await run(260, (v) => {
          put(by.x, by.y, s, wave(v, 1) * 13, 1 + arch(v) * 0.08, 1 - arch(v) * 0.08);
          if (b % 2) me(0, -arch(v) * 34, (b % 4 === 1 ? 1 : -1) * arch(v) * 10);
          else kEl.isConnected && kEl.setAttribute('transform', `translate(0 ${-arch(v) * 40}) rotate(${(b % 4 ? 1 : -1) * arch(v) * 7} 0 60)`);
        });
      }
    },
    // it rains, but only on Krooks
    async rain() {
      const over = { x: head.x, y: head.y - 86 * sh };
      await throwTo(over, sh * 1.25);
      const cl = air(A.cloud), y = Math.max(G.aw + 34, K.y - 20);
      setMood('hmm');
      sfx.splash();
      const drops = Array.from({ length: 9 }, () => air(A.drop));
      await run(1500, (v) => {
        cl.setAttribute('transform', `translate(${mix(W * 0.5, K.x, Math.min(1, v * 3))} ${y}) scale(${G.krooks.s * 1.2})`);
        drops.forEach((d, i) => {
          const w = (v * 4 + i / 9) % 1;
          d.setAttribute('transform', `translate(${K.x + (((i * 37) % 90) - 45) * 2 * G.krooks.s} ${y + 20 + w * (cy - y - 40)}) scale(${G.krooks.s * 1.1})`);
          d.setAttribute('opacity', v > 0.3 && v < 0.95 ? 1 : 0);
        });
        put(over.x + wave(v, 2) * 8, over.y, sh * 1.25, wave(v, 2) * 8);
        me(0, -Math.abs(wave(v, 2)) * 14);
      });
      drops.forEach((d) => d.remove());
      sfx.boing();
      setMood('yay');
      await run(320, (v) => (cl.setAttribute('opacity', 1 - v), $('krooks')?.setAttribute('transform', `rotate(${wave(v, 3) * 6} 0 60)`)));
      cl.remove();
    },
    // the bucket turns over
    async splash() {
      const over = { x: head.x, y: head.y - 105 * sh };
      await throwTo(over, sh);
      await run(300, (v) => put(over.x, over.y, sh, 170 * ease(v)));
      sfx.splash();
      const drops = Array.from({ length: 16 }, () => air(A.drop));
      await run(620, (v) =>
        drops.forEach((d, i) => {
          const w = clamp(v * 1.7 - i * 0.045, 0, 1), side = (((i * 53) % 100) / 50 - 1) * 120 * u;
          d.setAttribute('transform', `translate(${over.x + side * w} ${over.y + 30 * sh + (cy - over.y) * w * w * 0.9 - arch(w) * 30}) scale(${1.3 * u})`);
          d.setAttribute('opacity', w > 0 && w < 1 ? 1 : 0);
        })
      );
      drops.forEach((d) => d.remove());
      await run(260, (v) => put(over.x, mix(over.y, top.y + 26 * u, v * v), sh, 180));
      sfx.pop();
      await run(700, (v) => (me(wave(v, 5) * 10 * (1 - v), 0, wave(v, 5) * 6 * (1 - v)), put(top.x + wave(v, 5) * 12 * (1 - v), top.y + 26 * u, sh, 180 + wave(v, 5) * 9)));
    },
    // round the shop once and onto the head
    async fly() {
      sfx.jet();
      const mx = W / 2, my = mix(G.aw + 40, cy, 0.5), rx = W * 0.4, ry = (cy - G.aw) * 0.3;
      const p = (v) => ({ x: mx + Math.sin(v * Math.PI * 2) * rx, y: my + Math.cos(v * Math.PI * 2) * ry });
      await throwTo(p(0), sh, 260);
      let px = p(0).x;
      await run(1500, (v) => {
        const n = p(v), dir = n.x < px ? -1 : 1;
        if (n.x !== px) put(n.x, n.y, sh, -dir * 12, dir);
        px = n.x;
        me(0, 0, wave(v, 1) * 8);
      });
      await throwTo({ x: top.x, y: top.y }, sh, 380, p(1), 50);
      sfx.pop();
      await run(420, (v) => (me(0, -arch(v) * 30), put(top.x, top.y - arch(v) * 30 * u, sh, wave(v, 1) * 14)));
    },
    // a flower: a deep sniff … and the petals are all over the shop
    async sneeze() {
      const by = { x: mouth.x - 40 * u, y: mouth.y };
      await throwTo(by, sh);
      sfx.sniff();
      await run(800, (v) => (me(0, 0, 6 * v, 1 + 0.12 * v, 1 + 0.08 * v), put(by.x + 14 * u * v, by.y, sh, wave(v, 3) * 5)));
      sfx.sneeze();
      const petals = Array.from({ length: 14 }, (_, i) => air(`<ellipse rx="9" ry="14" fill="${i % 3 ? A.C.pink : A.C.yellow}"/>`));
      gone();
      await run(800, (v) => {
        me(-20 * arch(Math.min(1, v * 2)), 0, -14 * arch(Math.min(1, v * 2)));
        $('krooks')?.setAttribute('transform', `rotate(${-10 * arch(Math.min(1, v * 1.6))} 0 60)`);
        petals.forEach((e, i) => {
          e.setAttribute('transform', `translate(${by.x - (60 + i * 34) * u * ease(v)} ${by.y + Math.sin(i * 2.4) * 70 * v + 60 * v * v}) rotate(${i * 40 + v * 300})`);
          e.setAttribute('opacity', v < 0.7 ? 1 : (1 - v) / 0.3);
        });
      });
      petals.forEach((e) => e.remove());
    },
  };
  await G_[kind]();
  if (!live()) return;
  // what is left of the thing goes along with the customer
  const el = itemEl(k);
  if (el && el.getAttribute('visibility') !== 'hidden') {
    const m = el.getAttribute('transform');
    await run(260, (v) => (el.setAttribute('transform', `${m} scale(${1 - v})`), kind === 'ride' && me(0, -46 * (1 - v))));
    gone();
  }
  me();
}
function air(inner) {
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = inner;
  $('fx').append(g);
  return g;
}
function crumbs(p) {
  for (let i = 0; i < 6; i++) {
    const c = air(`<circle r="${3 + (i % 3) * 2}" fill="${[A.C.orange, A.C.yellow, '#fff'][i % 3]}"/>`);
    const dx = (((i * 47) % 60) - 40) * 1.2;
    tween(420, (k) => (c.setAttribute('transform', `translate(${p.x + dx * k} ${p.y - arch(k) * 26 + 60 * k * k})`), c.setAttribute('opacity', 1 - k * k))).then(() => c.remove());
  }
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
  await tween(900, (k) => $('krooks')?.setAttribute('transform', `translate(0 ${-Math.abs(wave(k, 1.5)) * 40})`));
  await wait(300);
  if (id !== roundId) return;
  $('winPic').innerHTML = A.svg(`${stall('yay')}${last ? A.star5(0, -268, 40, A.C.yellow) : ''}`, '-290 -300 580 460');
  $('winThings').innerHTML = rounds.flatMap((r) => (r.kind === 'two' ? r.things : [r.things[Math.max(0, r.answer)]])).map((x) => A.svg(PICS[x], '-100 -100 200 200')).join('');
  $('winStars').innerHTML = [0, 1, 2].map((j) => `<span class="${j < stars ? '' : 'off'}" style="animation-delay:${0.2 + j * 0.2}s">⭐</span>`).join('');
  $('winTitle').textContent = t(last ? 'win.final' : 'win.title');
  $('nextBtn').onclick = () => (last ? showTitle() : startLevel(i + 1));
  $('againBtn').onclick = () => startLevel(i);
  $('win').hidden = false;
  stickerCheck();
}

// ---------- hints: a hand shows the next piece of money to move, or the thing to pick ----------
function stopHint() {
  hintRun++;
  $('hand').hidden = true;
  if ($('hintG')) $('hintG').innerHTML = '';
}
function screenAt({ x, y }) {
  const p = new DOMPoint(x, y).matrixTransform(board.getScreenCTM());
  return { x: p.x, y: p.y };
}
const step = () => nextStep(round, mat, coins.map((c, j) => (c.gone ? j : -1)).filter((j) => j >= 0));
async function showHint() {
  if (won || busy || drag || !round) return;
  stopHint();
  const id = hintRun;
  let a, b, h;
  if (picking()) {
    const it = G.items[round.answer];
    a = b = { x: it.x, y: it.y };
    h = it.size / 2 + 8;
  } else {
    const s = step();
    if (!s) return;
    const j = s.back ?? s.add;
    a = { x: coins[j].x, y: coins[j].y };
    b = s.back !== undefined ? G.home[j] : round.count ? G.places[mat.length] : { x: G.mat.x, y: G.mat.y };
    h = 0;
    $('hintG').innerHTML = `<ellipse class="glowBox" cx="${a.x}" cy="${a.y}" rx="${(A.SIZE[coins[j].v][0] / 2) * coins[j].s + 9}" ry="${(A.SIZE[coins[j].v][1] / 2) * coins[j].s + 9}" fill="none" stroke="#ff7a3d" stroke-width="8" stroke-dasharray="16 11"/>`;
  }
  if (h) $('hintG').innerHTML = `<circle class="glowBox" cx="${a.x}" cy="${a.y}" r="${h}" fill="none" stroke="#ff7a3d" stroke-width="8" stroke-dasharray="16 11"/>`;
  const hand = $('hand');
  const go = (p) => {
    const s = screenAt(p);
    hand.style.left = `${s.x - 20}px`;
    hand.style.top = `${s.y - 2}px`;
  };
  go(a);
  hand.hidden = false;
  for (let k = 0; k < 2 && id === hintRun; k++) {
    go(a);
    await wait(500);
    await tween(900, (u) => id === hintRun && go(h ? { x: a.x, y: a.y + arch(u) * 24 } : { x: mix(a.x, b.x, ease(u)), y: mix(a.y, b.y, ease(u)) }));
    await wait(350);
  }
  if (id === hintRun) stopHint();
}
// on levels where something new starts the hand comes by itself when the child waits
setInterval(() => {
  if (!lv || won || busy || drag || playEl.hidden) return;
  idle += 0.25;
  if (guided && idle > 6) {
    idle = -5;
    showHint();
  }
}, 250);

// ---------- little helpers ----------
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
  $('hintBtn').classList.remove('glow');
  showHint();
};
const muteBtn = $('muteBtn');
muteBtn.textContent = isMuted() ? '🔇' : '🔊';
muteBtn.onclick = () => (muteBtn.textContent = toggleMute() ? '🔇' : '🔊');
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
  };
applyText();
showLang();
$('hero').innerHTML = A.svg(stall('happy'), '-290 -300 580 460');

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) $('cornerBtn').hidden = false;

// dev shortcuts: ?level=5 opens that level straight away; &seed=N fixes its rounds; &fast=4 hurries; &round=3 starts at the third
// customer; &auto plays by itself, &auto=wrong makes a mistake first in every round, &auto=stop stays on the win card
if (q.has('level')) {
  startLevel(clamp(Number(q.get('level')) - 1, 0, levels.length - 1));
  if (q.has('round')) {
    ri = clamp(Number(q.get('round')) - 1, 0, rounds.length - 1);
    if (rounds[ri].half) ri--;
    startRound();
  }
} else showTitle();
if (q.has('auto')) {
  const tap = (el, p) => {
    const s = screenAt(p), o = { bubbles: true, pointerId: 1, clientX: s.x, clientY: s.y };
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    el.dispatchEvent(new PointerEvent('pointerup', o));
  };
  const tapCoin = (j) => tap(coinEl(j), coins[j]);
  let tried = -1;
  setInterval(() => {
    if (won && !$('win').hidden && q.get('auto') !== 'stop') return $('nextBtn').click();
    if (!lv || won || busy || drag || moving || playEl.hidden) return;
    if (q.get('auto') === 'wrong' && tried !== roundId) {
      if (picking()) {
        tried = roundId;
        const k = (round.answer + 1) % round.prices.length;
        return tap(itemEl(k), G.items[k]);
      }
      // the smallest piece that makes it too much; failing that, whatever is not the way to go, if there is any
      const free = coins.map((c, j) => j).filter((j) => !coins[j].gone && !mat.includes(j)).reverse(), left = round.need - paid();
      const bad = free.find((j) => coins[j].v > left) ?? (round.count && mat.length < round.count - 1 ? free.find((j) => coins[j].v < left && j !== step()?.add) : undefined);
      if (bad !== undefined) {
        tried = roundId;
        return tapCoin(bad);
      }
    }
    if (picking()) return tap(itemEl(round.answer), G.items[round.answer]);
    const s = step();
    if (s) tapCoin(s.back ?? s.add);
  }, 650 / FAST);
}

// lets a test script see the state
window.__kp = () => ({ lv, round, rounds, ri, coins, mat: [...mat], paid: round ? paid() : 0, busy, won, mistakes, G, best, next: round && !picking() ? step() : null, toScreen: screenAt });

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
