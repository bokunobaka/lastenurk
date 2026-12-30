// What can be proven without a page: undo keeps its limits and restores exactly, the bucket does not leak, separate drawings are found, eyes and
// feet land on the drawing, every creature stays on the paper however it lives, the starts and texts are complete.   node tools/check.mjs
import { History, TILE, MAX_BYTES, MAX_STEPS } from '../src/history.js';
import { fillMask } from '../src/fill.js';
import { find, MAX_THINGS } from '../src/shapes.js';
import { world, creature, arrange, setMode, advance, warp, poke, drop, MODES, ACTS, mulberry } from '../src/life.js';
import { STARTS, STAMP_IDS, STAMPS, stampArt } from '../src/starts.js';
import { PAPERS, SCENE, FIRST_MODE, LONG, SHORT } from '../src/paper.js';
import { TOOLS, MODE } from '../src/icons.js';
import { KEYS, t } from '../src/i18n.js';

const errors = new Set();
let tests = 0;
const ok = (yes, m) => {
  tests++;
  if (!yes) errors.add(m);
};

// ---------- undo ----------
{
  const nx = LONG / TILE, ny = SHORT / TILE, rnd = mulberry(3);
  const page = new Array(nx * ny).fill(0); // every tile is one number
  let alive = 0, made = 0;
  const at = (x, y) => (y / TILE) * nx + x / TILE;
  const h = new History(LONG, SHORT, { copy: (x, y) => (alive++, { v: page[at(x, y)] }), paste: (t, x, y) => (page[at(x, y)] = t ? t.v : 0), free: () => alive-- });
  const states = [page.join()];
  const paint = (x0, y0, x1, y1) => {
    h.begin(states.length - 1);
    h.before(x0, y0, x1, y1);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (x1 >= x * TILE && x0 < (x + 1) * TILE && y1 >= y * TILE && y0 < (y + 1) * TILE) page[y * nx + x] = ++made;
    ok(h.commit(), 'undo: a step was not kept');
    states.push(page.join());
    ok(h.done.length <= MAX_STEPS && h.bytes() <= MAX_BYTES, `undo: over the limit (${h.done.length} steps, ${h.bytes()} bytes)`);
  };
  for (let round = 0; round < 60; round++) {
    for (let i = 0; i < 1 + rnd() * 12; i++) {
      const x = rnd() * LONG, y = rnd() * SHORT, big = rnd() < 0.2;
      if (big) paint(0, 0, LONG - 1, SHORT - 1);
      else paint(x, y, x + rnd() * 500, y + rnd() * 500);
    }
    let k = states.length - 1, back = 0;
    while (h.done.length && rnd() < 0.85) {
      ok(h.undo(k) === k - 1, 'undo: wrong marks');
      ok(page.join() === states[--k], `undo: step ${k} is not as it was`);
      back++;
      ok(h.bytes() <= MAX_BYTES, 'undo: redo steps over the limit');
    }
    while (h.undone.length && back-- > 0 && rnd() < 0.7) {
      ok(h.redo(k) === k + 1, 'redo: wrong marks');
      ok(page.join() === states[++k], `redo: step ${k} is not as it was`);
    }
    states.length = k + 1;
  }
  h.begin(0);
  h.before(0, 0, 300, 300);
  const was = page.join();
  page[0] = page[1] = -1;
  h.cancel();
  ok(page.join() === was, 'undo: cancel does not restore');
  h.reset();
  ok(alive === 0, `undo: ${alive} tiles leaked`);
  h.begin(0);
  ok(!h.commit(), 'undo: an empty step was kept');
}

// ---------- a little drawing machine without a canvas ----------
class Pic {
  constructor(w = 512, h = 384) {
    Object.assign(this, { w, h, data: new Uint8ClampedArray(w * h * 4) });
  }
  dot(x, y, r, [R, G, B], a = 255) {
    for (let py = Math.floor(y - r); py <= y + r; py++) for (let px = Math.floor(x - r); px <= x + r; px++) {
      if (px < 0 || py < 0 || px >= this.w || py >= this.h || (px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2 > r * r) continue;
      if (this.grain && this.grain() < 0.18) continue;
      this.data.set([R, G, B, a], (py * this.w + px) * 4);
    }
    return this;
  }
  line(pts, r, c) {
    pts.slice(1).forEach((p, i) => {
      const q = pts[i], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]));
      for (let k = 0; k <= n; k++) this.dot(q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n, r, c);
    });
    return this;
  }
  ring(x, y, rx, ry, r, c, from = 0, to = 1) {
    return this.line(Array.from({ length: 61 }, (_, i) => [x + Math.cos((from + ((to - from) * i) / 60) * 6.2832) * rx, y + Math.sin((from + ((to - from) * i) / 60) * 6.2832) * ry]), r, c);
  }
  disc(x, y, r, c) {
    return this.dot(x, y, r, c);
  }
  box(x0, y0, x1, y1, c) {
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) this.data.set([...c, 255], (y * this.w + x) * 4);
    return this;
  }
}
const RED = [244, 72, 77], BLUE = [55, 103, 214], SKY = [88, 191, 242], GREEN = [70, 185, 90], BLACK = [47, 42, 61], YELLOW = [255, 210, 31], WHITE = [255, 255, 255];

// ---------- the bucket ----------
{
  const area = (m) => m.reduce((a, v) => a + v, 0), size = 1024 * 768;
  const run = (p, x, y) => fillMask(p.data, p.w, p.h, x, y);
  let p = new Pic(1024, 768).ring(500, 380, 200, 180, 6, BLACK), m = run(p, 500, 380);
  ok(m.under && Math.abs(area(m.mask) - Math.PI * 194 * 174) < 5500, `bucket: closed ring ${area(m.mask)}`);
  m = run(p, 20, 20);
  ok(area(m.mask) > size * 0.8 && !m.mask[380 * 1024 + 500], 'bucket: outside a ring');
  p = new Pic(1024, 768).ring(500, 380, 200, 180, 6, BLACK, 0.003, 0.994); // a gap the child did not see
  m = run(p, 500, 380);
  ok(area(m.mask) < size * 0.2, `bucket: leaks through a small gap (${area(m.mask)})`);
  p = new Pic(1024, 768).ring(500, 380, 200, 180, 6, BLACK, 0.1, 1);
  ok(area(run(p, 500, 380).mask) > size * 0.7, 'bucket: a wide open ring must let the paint out');
  p = new Pic(1024, 768);
  p.grain = mulberry(2);
  p.ring(500, 380, 200, 180, 9, RED);
  ok(area(run(p, 500, 380).mask) < size * 0.2, 'bucket: leaks through the grain of the crayon');
  p = new Pic(1024, 768).line([[300, 600], [500, 150], [700, 600], [300, 600]], 6, BLACK);
  m = run(p, 500, 450);
  ok(m.mask[(176 + 6) * 1024 + 500], 'bucket: a sharp corner stays bare');
  p = new Pic(1024, 768).disc(300, 300, 100, RED).disc(700, 300, 100, RED);
  m = run(p, 300, 300);
  ok(!m.under && Math.abs(area(m.mask) - Math.PI * 1e4) < 1500, 'bucket: recolouring one of two spots');
  ok(area(run(new Pic(1024, 768), 5, 5).mask) === size, 'bucket: empty paper');
  for (const [x, y] of [[-9, -9], [2000, 2000], [0, 767]]) ok(area(run(new Pic(1024, 768), x, y).mask) > 0, 'bucket: at the edge');
}

// ---------- finding what comes alive ----------
const face = (p, x, y, d = 14) => p.disc(x - d, y, 4, BLACK).disc(x + d, y, 4, BLACK);
const CASES = {
  empty: [new Pic(), 'empty', 0],
  dot: [new Pic().disc(250, 200, 2, RED), 'things', 1],
  corner: [new Pic().disc(1, 1, 3, RED), 'things', 1],
  line: [new Pic().line([[60, 200], [450, 190]], 1.6, BLUE), 'things', 1],
  tall: [new Pic().line([[250, 2], [255, 381]], 1.6, BLUE), 'things', 1],
  ring: [new Pic().ring(250, 190, 90, 80, 3, RED), 'things', 1],
  faceInRing: [face(new Pic().ring(250, 190, 90, 80, 3, RED), 250, 170, 30).ring(250, 210, 30, 20, 2, BLACK, 0.1, 0.4), 'things', 1],
  three: [new Pic().ring(100, 100, 50, 50, 3, RED).disc(300, 100, 40, BLUE).box(200, 250, 300, 330, GREEN), 'things', 3],
  balloon: [new Pic().disc(250, 120, 60, RED).line([[250, 186], [246, 330]], 1.6, BLACK), 'things', 1],
  scene: [new Pic().box(0, 0, 512, 250, SKY).box(0, 250, 512, 384, GREEN).disc(250, 200, 60, RED), 'things', 1],
  twoInScene: [new Pic().box(0, 0, 512, 384, SKY).disc(120, 200, 50, RED).disc(380, 160, 50, YELLOW), 'things', 2],
  outlineInScene: [new Pic().box(0, 0, 512, 384, SKY).disc(250, 200, 70, WHITE).ring(250, 200, 70, 70, 3, BLACK), 'things', 1],
  spots: [[210, 240, 270, 300].reduce((p, x) => p.disc(x, 180, 7, BLACK), new Pic().disc(255, 190, 90, YELLOW)), 'things', 1],
  ground: [new Pic().line([[0, 300], [511, 310]], 3, GREEN).disc(200, 180, 60, RED), 'things', 1],
  onlyGround: [new Pic().line([[0, 300], [511, 310]], 3, GREEN), 'things', 1],
  full: [new Pic().box(0, 0, 512, 384, SKY), 'page', 0],
  halves: [new Pic().box(0, 0, 512, 200, SKY).box(0, 200, 512, 384, GREEN), 'page', 0],
  snow: [Array.from({ length: 70 }, (_, i) => i).reduce((p, i) => p.disc(30 + (i % 10) * 50, 30 + Math.floor(i / 10) * 52, 4, BLUE), new Pic()), 'things', MAX_THINGS],
  big: [new Pic().ring(256, 192, 245, 184, 4, RED), 'things', 1],
  portrait: [new Pic(384, 512).disc(190, 250, 100, RED), 'things', 1],
};
const results = {};
for (const [name, [p, kind, n]] of Object.entries(CASES)) {
  const f = (results[name] = { ...find(p.data, p.w, p.h), w: p.w, h: p.h });
  ok(f.kind === kind, `${name}: ${f.kind} instead of ${kind}`);
  ok(f.things.length === n, `${name}: ${f.things.length} things instead of ${n}`);
  f.things.forEach((t, i) => {
    const say = (m) => `${name} thing ${i + 1}: ${m}`;
    ok(t.x1 >= t.x0 && t.y1 >= t.y0 && t.x0 >= 0 && t.y0 >= 0 && t.x1 < p.w && t.y1 < p.h, say('box'));
    ok(t.eyes.length === 2, say(`${t.eyes.length} eyes`));
    const near = ([x, y], m) => x >= t.x0 - m && x <= t.x1 + m && y >= t.y0 - m && y <= t.y1 + m;
    for (const e of t.eyes) ok(e.every(Number.isFinite) && near(e, e[2] * 1.2 + 1), say(`eye off the drawing ${e}`));
    for (const q of [...t.feet, ...t.hands, t.top]) ok(near(q, 2), say(`foot or hand off the drawing ${q}`));
    ok(t.hull.length >= 3 && t.colour.every(Number.isFinite), say('hull or colour'));
  });
}
ok(results.faceInRing.things[0]?.drawn, 'faceInRing: the drawn eyes are not used');
ok(!results.spots.things[0]?.drawn, 'spots: a row of spots taken for eyes');
ok(!results.three.things.some((x) => x.drawn), 'three: eyes seen where there are none');
ok(results.scene.bg && results.ground.bg && !results.three.bg, 'background seen wrongly');

// ---------- they live, and never leave the paper ----------
let moved = 0;
const live = (name, f, W, H) => {
  const k = LONG / 512, scale = (t) => ({ ...t, x0: t.x0 * k, y0: t.y0 * k, x1: (t.x1 + 1) * k, y1: (t.y1 + 1) * k, hull: t.hull.map((p) => p.map((v) => v * k)), eyes: t.eyes.map((p) => p.map((v) => v * k)), feet: t.feet.map((p) => p.map((v) => v * k)), hands: t.hands.map((p) => p.map((v) => v * k)), top: t.top.map((v) => v * k) });
  const things = f.kind === 'things' ? f.things.map(scale) : [{ x0: 0, y0: 0, x1: W, y1: H, hull: [[0, 0], [W / 2, 0], [W, 0], [W, H / 2], [W, H], [W / 2, H], [0, H], [0, H / 2]], eyes: [[W / 2 - 90, 400, 80], [W / 2 + 90, 400, 80]], feet: [[W * 0.3, H], [W * 0.7, H]], hands: [[0, H / 2], [W, H / 2]], top: [W / 2, 0], facing: 0, colour: [1, 1, 1] }];
  for (let seed = 1; seed <= 3; seed++) {
    const w = world(W, H, seed), rnd = mulberry(seed * 77), o = [0, 0];
    w.creatures = things.map((t, i) => creature(w, t, i, things.length));
    arrange(w);
    for (const mode of [...MODES, ...MODES.map((_, i) => MODES[(i * 5 + seed) % 6])]) {
      for (const c of w.creatures) setMode(w, c, mode);
      const from = w.creatures.map((c) => [c.x, c.y]);
      let way = 0;
      for (let i = 0; i < 260; i++) {
        const was = w.creatures.map((c) => [c.x, c.y]);
        if (i % 60 === 30) poke(w, w.creatures[Math.floor(rnd() * w.creatures.length)], ACTS[Math.floor(rnd() * 4)]);
        if (i === 150) w.creatures[0].held = { x: rnd() * W * 1.4 - 200, y: rnd() * H * 1.4 - 200 };
        if (i === 190) drop(w.creatures[0]);
        advance(w, i % 50 === 0 ? 0.05 : 1 / 60);
        w.creatures.forEach((c, n) => {
          const d = Math.hypot(c.x - was[n][0], c.y - was[n][1]);
          way = Math.max(way, Math.hypot(c.x - from[n][0], c.y - from[n][1]));
          ok(c.held || c.act || i < 3 || d < 330, `${name} ${mode}: jumps ${Math.round(d)} in one picture`);
          for (let q = 0; q < 25; q++) {
            // the ink lies inside the hull: look at points between its middle and its corners
            const [hx, hy] = c.hull[(q * 7) % c.hull.length], z = q % 3 ? 1 : 0.6;
            warp(c, hx * z, hy * z, o);
            ok(Number.isFinite(o[0] + o[1]), `${name} ${mode}: not a number`);
            ok(o[0] > -12 && o[1] > -12 && o[0] < W + 12 && o[1] < H + 12, `${name} ${mode}: off the paper by ${Math.ceil(Math.max(-o[0], -o[1], o[0] - W, o[1] - H) / 40) * 40}`);
          }
          ok(c.sy >= 0.5 && c.sy <= 1.5 && c.k > 0, `${name} ${mode}: squashed flat`);
        });
      }
      ok(way > 8, `${name} ${mode}: nobody moves`);
      moved++;
    }
  }
};
for (const [name, f] of Object.entries(results)) live(name, f, (f.w * LONG) / 512, (f.h * LONG) / 512);

// ---------- things to choose from ----------
ok(STARTS.length >= 6 && new Set(STARTS.map((s) => s.id)).size === STARTS.length, 'starts');
for (const s of STARTS) {
  ok(s.name.length === 2 && s.name.every(Boolean) && s.art && !/undefined|NaN/.test(s.art), `start ${s.id}`);
  for (const [x, y, r] of s.eyes) ok(Math.abs(x) < 200 && Math.abs(y) < 200 && r > 0, `start ${s.id}: eye`);
}
for (const id of STAMP_IDS) ok(stampArt(id) && STAMPS[id].length === 4, `stamp ${id}`);
for (const p of PAPERS) ok(MODES.includes(FIRST_MODE[p]) && KEYS.includes(`paper.${p}`), `paper ${p}`);
for (const m of MODES) ok(MODE[m] && SCENE[m] && KEYS.includes(`mode.${m}`), `mode ${m}`);
for (const id of Object.keys(TOOLS)) ok(KEYS.includes(`tool.${id}`), `tool ${id}`);
for (const k of KEYS) ok(t(k), `text ${k}`);

if (errors.size) {
  console.error([...errors].slice(0, 40).join('\n'));
  console.error(`${errors.size} kinds of errors`);
  process.exit(1);
}
console.log(`OK: ${tests} checks (undo, bucket, ${Object.keys(CASES).length} pictures, ${moved} lives of 4 s, ${STARTS.length} starts, ${STAMP_IDS.length} stamps)`);
