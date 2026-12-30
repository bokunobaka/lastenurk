// The magic: cuts the drawing into its things (shapes.js), lets them live (life.js) and draws them with eyes, feet, fins and wings (painter.js).
// Works only on copies: the ink of the drawing board is never touched.
import { find } from './shapes.js';
import { world, creature, arrange, setMode, advance, warp, extent, poke, drop } from './life.js';
import { painter } from './painter.js';
import { canvas, free } from './studio.js';
import { paint, SCENE } from './paper.js';
import { STAMPS } from './starts.js';
import { sfx, musicBeat, musicStop } from './sound.js';

const N = 12; // the mesh
const PAD = 14;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const GOLD = [255, 226, 122];
const PARTY = [[255, 125, 184], [255, 178, 61], [88, 191, 242], [122, 207, 106], [154, 95, 220]];
const LIMBS = { hop: { feet: 1 }, dance: { feet: 1, arms: 1 }, swim: { fins: 1 }, fly: { wings: 1 }, roll: {}, sleep: { cap: 1 } };

export class Stage {
  // els: { world, scenes: [canvas, canvas], still: canvas, live: canvas }
  constructor(els, dev = {}) {
    Object.assign(this, { els, dev, on: false });
    const w = els.world;
    w.addEventListener('pointerdown', (e) => this.down(e));
    w.addEventListener('pointermove', (e) => this.move(e));
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) w.addEventListener(ev, (e) => this.up(e));
    for (const ev of ['touchstart', 'touchmove']) w.addEventListener(ev, (e) => e.cancelable && e.preventDefault(), { passive: false });
    this.tick = this.tick.bind(this);
  }

  // ---------- from ink to creatures ----------
  open(studio, paper, mode) {
    this.close();
    const { W, H } = studio, { still } = this.els;
    this.paper = paper;
    this.mode = mode;
    [this.p, this.els.live] = painter(this.els.live, W, H, this.dev.flat);
    this.w = world(W, H, this.dev.seed || (Math.random() * 1e9) | 0);
    const s = studio.small(512), k = 1 / s.k;
    const marks = {
      glitter: studio.marks.glitter.map((g) => g.map((v) => v * s.k)),
      eyes: studio.marks.eyes.map((e) => e.map((v) => v * s.k)),
      stamps: studio.marks.stamps.map(([x, y, size, id]) => [x * s.k, y * s.k, size * s.k, STAMPS[id]?.[0], STAMPS[id]?.[1]]),
    };
    const f = find(s.data, s.w, s.h, marks);
    this.kind = f.kind;
    still.width = still.height = 0;
    this.painted = !!f.bg;
    this.items = [];
    if (f.kind === 'things') {
      this.cut(studio, f, s, k);
    } else this.sheet(studio, f.kind === 'empty');
    arrange(this.w);
    this.scene(true);
    this.sparks = [];
    this.fingers = new Map();
    this.on = true;
    this.t = 0;
    this.last = performance.now();
    this.touched = this.last;
    this.at = null; // where the finger was last
    this.resize();
    this.draw(0);
    this.raf = requestAnimationFrame(this.tick);
    for (let i = 0; i < 46; i++) this.spark('star', Math.random() * W, Math.random() * H, { life: 0.5 + Math.random() * 0.9, size: 40 + Math.random() * 70, col: PARTY[i % 5].map((v) => v + (255 - v) * 0.3), wait: Math.random() * 0.7 });
    return f;
  }
  add(tex, thing, box, i, n) {
    const c = creature(this.w, thing, i, n);
    c.glitter = [];
    c.limbs = { feet: [0, 0], arms: [0, 0], fins: [0, 0], wings: [0, 0], cap: [0, 0] };
    c.eyed = [0, 0]; // [how big, speed]
    c.sound = clamp(Math.sqrt((c.m * c.base) / 170), 0.6, 1.7);
    c.dark = Math.max(...c.colour) - Math.min(...c.colour) < 40 ? [255, 146, 92] : mix(c.colour, [40, 30, 60], 0.22);
    // the mesh in the creature's own points
    const pts = new Float32Array((N + 1) * (N + 1) * 2);
    for (let y = 0, q = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
      pts[q++] = box[0] + ((box[2] - box[0]) * x) / N - c.home[0];
      pts[q++] = box[1] + ((box[3] - box[1]) * y) / N - c.home[1];
    }
    this.w.creatures.push(c);
    this.items.push({ c, tex: this.p.texture(tex), grid: pts, out: new Float32Array(pts.length) });
    return c;
  }
  cut(studio, f, s, k) {
    const { W, H, el } = studio, { w, h } = s, n = f.things.length, { still } = this.els;
    const all = canvas(w, h), ac = all.getContext('2d'), am = ac.createImageData(w, h);
    const paperPic = f.bg ? canvas(W / 2, H / 2) : null;
    if (paperPic) paint(paperPic.getContext('2d'), this.paper, W, H, W / 2, H / 2);
    // a painted background: what is behind the figures is made up first, it is also needed to cut them out cleanly
    let under = null, ink = el;
    if (f.bg) {
      // read back from the graphics card once, not for every figure
      ink = canvas(W, H);
      ink.getContext('2d', { willReadFrequently: true }).drawImage(el, 0, 0);
      const taken = new Uint8ClampedArray(w * h * 4);
      f.things.forEach((t, i) => this.hole(taken, f, t, i + 1, w, h));
      am.data.set(taken);
      under = this.patch(f, s, taken);
    }
    f.things.forEach((t, i) => {
      const id = i + 1, x0 = Math.max(0, t.x0 - 4), y0 = Math.max(0, t.y0 - 4), x1 = Math.min(w, t.x1 + 5), y1 = Math.min(h, t.y1 + 5), bw = x1 - x0, bh = y1 - y0;
      // its cells, and two more around them when nobody else lives there (the soft edge of the ink)
      const m = new Uint8Array(bw * bh);
      const own = (x, y) => x >= 0 && y >= 0 && x < w && y < h && f.label[y * w + x] === id;
      const reach = 2;
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const gx = x + x0, gy = y + y0, l = f.label[gy * w + gx];
        if (l === id) m[y * bw + x] = 1;
        else if (!l) {
          for (let dy = -reach; dy <= reach && !m[y * bw + x]; dy++) for (let dx = -reach; dx <= reach; dx++) if (own(gx + dx, gy + dy)) {
            m[y * bw + x] = 1;
            break;
          }
        }
      }
      const small = canvas(bw, bh), sc = small.getContext('2d'), im = sc.createImageData(bw, bh);
      for (let j = 0; j < m.length; j++) if (m[j]) {
        im.data[j * 4 + 3] = 255;
        if (!f.bg) am.data[(Math.floor(j / bw) + y0) * w * 4 + ((j % bw) + x0) * 4 + 3] = 255;
      }
      sc.putImageData(im, 0, 0);
      // the piece of ink, masked; big ones get a little smaller because they shrink anyway
      const thing = this.scaled(t, k), box = [x0 * k - PAD, y0 * k - PAD, x1 * k + PAD, y1 * k + PAD];
      const q = Math.min(1, ((H * 0.6) / (thing.y1 - thing.y0)) * 1.2, ((W * 0.68) / (thing.x1 - thing.x0)) * 1.2);
      const tex = canvas((box[2] - box[0]) * q, (box[3] - box[1]) * q), c = tex.getContext('2d', { willReadFrequently: !!f.bg });
      c.setTransform(tex.width / (box[2] - box[0]), 0, 0, tex.height / (box[3] - box[1]), 0, 0);
      c.translate(-box[0], -box[1]);
      c.drawImage(small, x0 * k, y0 * k, bw * k, bh * k);
      c.globalCompositeOperation = 'source-in';
      c.drawImage(ink, 0, 0);
      if (f.bg) this.clean(c, tex, box, f, id, s, k, under.val);
      if (f.bg) this.bare(c, f, t, id, s, k, paperPic);
      free(small);
      const cr = this.add(tex, thing, box, i, n);
      for (const [gx, gy] of studio.marks.glitter) if (cr.glitter.length < 40 && f.label[Math.min(h - 1, Math.round(gy / k)) * w + Math.min(w - 1, Math.round(gx / k))] === id) cr.glitter.push([gx - cr.home[0], gy - cr.home[1], Math.random() * 7]);
    });
    // what stays: the background with its holes filled from around them, and leftovers
    let rest = !!f.bg;
    for (let i = 0; i < w * h && !rest; i++) if (s.data[i * 4 + 3] > 40 && !am.data[i * 4 + 3]) rest = true;
    if (rest) {
      ac.putImageData(am, 0, 0);
      still.width = W;
      still.height = H;
      const c = still.getContext('2d');
      c.drawImage(el, 0, 0);
      c.globalCompositeOperation = 'destination-out';
      c.drawImage(all, 0, 0, W, H);
      if (f.bg) {
        c.globalCompositeOperation = 'destination-over';
        c.drawImage(under.pic, 0, 0, W, H);
        free(under.pic);
      }
    }
    if (ink !== el) free(ink);
    free(all);
    free(paperPic);
  }
  scaled(t, k) {
    const p = (l) => l.map((v) => v * k);
    return { ...t, x0: t.x0 * k, y0: t.y0 * k, x1: (t.x1 + 1) * k, y1: (t.y1 + 1) * k, hull: t.hull.map(p), eyes: t.eyes.map(p), feet: t.feet.map(p), hands: t.hands.map(p), top: p(t.top) };
  }
  // a figure drawn with an outline on a painted background: the bare paper inside goes along with it
  bare(c, f, t, id, s, k, paperPic) {
    const { out, bw, bh } = outside(f, t, id, s.w, s.h);
    const m = canvas(bw, bh), mc = m.getContext('2d'), im = mc.createImageData(bw, bh);
    for (let i = 0; i < out.length; i++) if (!out[i]) im.data[i * 4 + 3] = 255;
    mc.putImageData(im, 0, 0);
    const big = canvas(bw * k * 0.5, bh * k * 0.5), b = big.getContext('2d');
    b.drawImage(m, 0, 0, big.width, big.height);
    b.globalCompositeOperation = 'source-in';
    b.drawImage(paperPic, -(t.x0 - 1) * k * 0.5, -(t.y0 - 1) * k * 0.5);
    c.globalCompositeOperation = 'destination-over';
    c.drawImage(big, (t.x0 - 1) * k, (t.y0 - 1) * k, bw * k, bh * k);
    c.globalCompositeOperation = 'source-over';
    free(m);
    free(big);
  }
  // where a figure stood on a painted background: all of it and a rim of three cells is taken out
  hole(mask, f, t, id, w, h) {
    const { out, bw, bh } = outside(f, t, id, w, h), R = 3;
    for (let i = 0; i < out.length; i++) {
      if (out[i]) continue;
      const x = (i % bw) - 1 + t.x0, y = Math.floor(i / bw) - 1 + t.y0;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R + 1 || x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h) continue;
        mask[((y + dy) * w + x + dx) * 4 + 3] = 255;
      }
    }
  }
  // the hole is filled from its rim inwards, every ring the average of the one before; the rim is smoothed first (crayon has a grain)
  patch(f, s, taken) {
    const { w, h, data } = s, n = w * h, c = canvas(w, h), cc = c.getContext('2d'), im = cc.createImageData(w, h);
    const val = new Float32Array(n * 4), ok = new Uint8Array(n);
    let edge = [];
    for (let i = 0; i < n; i++) ok[i] = taken[i * 4 + 3] ? 0 : 1;
    for (let i = 0; i < n; i++) {
      if (!ok[i]) continue;
      const x = i % w, y = (i / w) | 0;
      let rim = false;
      for (let dy = -2; dy <= 2 && !rim; dy++) for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !ok[i + dy * w + dx]) rim = true;
      if (!rim) continue;
      let N = 0;
      for (let dy = -7; dy <= 7; dy += 2) for (let dx = -7; dx <= 7; dx += 2) {
        const j = i + dy * w + dx;
        if (x + dx < 0 || x + dx >= w || j < 0 || j >= n || !ok[j]) continue;
        const a = data[j * 4 + 3];
        for (let q = 0; q < 3; q++) val[i * 4 + q] += data[j * 4 + q] * a;
        val[i * 4 + 3] += a;
        N++;
      }
      for (let q = 0; q < 4; q++) val[i * 4 + q] /= N;
      edge.push(i);
    }
    const seen = ok;
    while (edge.length) {
      const next = [];
      for (const i of edge) {
        const x = i % w;
        for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !seen[j]) (seen[j] = 2), next.push(j);
      }
      for (const i of next) {
        const x = i % w;
        let N = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy * w + dx;
          if (x + dx < 0 || x + dx >= w || j < 0 || j >= n || !seen[j] || seen[j] === 2 || !(val[j * 4 + 3] || seen[j] === 3)) continue;
          for (let q = 0; q < 4; q++) val[i * 4 + q] += val[j * 4 + q];
          N++;
        }
        if (N) for (let q = 0; q < 4; q++) val[i * 4 + q] /= N;
      }
      for (const i of next) seen[i] = 3;
      edge = next;
    }
    // the rim itself too, so that the seam lies under the old ink
    for (let i = 0; i < n; i++) {
      const a = val[i * 4 + 3];
      if (!a) continue;
      for (let q = 0; q < 3; q++) im.data[i * 4 + q] = val[i * 4 + q] / a;
      im.data[i * 4 + 3] = a;
    }
    cc.putImageData(im, 0, 0);
    return { pic: c, val };
  }
  // the edge of a figure on a painted background: a pixel that is half ink, half background becomes half transparent ink
  clean(c, tex, box, f, id, s, k, val) {
    const { w, h, data } = s, { width: tw, height: th } = tex, im = c.getImageData(0, 0, tw, th), d = im.data;
    const sx = (box[2] - box[0]) / tw / k, sy = (box[3] - box[1]) / th / k, X0 = box[0] / k, Y0 = box[1] / k;
    const plan = new Map(); // per cell: null = inside, leave it; else [figure colour, background colour, their distance]
    const look = (cx, cy) => {
      const i = cy * w + cx;
      if (plan.has(i)) return plan.get(i);
      const a = val[i * 4 + 3], B = a ? [val[i * 4] / a, val[i * 4 + 1] / a, val[i * 4 + 2] / a] : [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
      let edge = false, far = -1, F = null;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const j = y * w + x;
        if (f.label[j] !== id) {
          if (f.bg[j]) edge = true;
          continue;
        }
        const D = Math.hypot(data[j * 4] - B[0], data[j * 4 + 1] - B[1], data[j * 4 + 2] - B[2]);
        if (D > far) (far = D), (F = [data[j * 4], data[j * 4 + 1], data[j * 4 + 2]]);
      }
      const r = !edge || !F || far < 24 ? null : [F, B, far];
      plan.set(i, r);
      return r;
    };
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      const q = (y * tw + x) * 4;
      if (!d[q + 3]) continue;
      const p = look(clamp(Math.floor(X0 + (x + 0.5) * sx), 0, w - 1), clamp(Math.floor(Y0 + (y + 0.5) * sy), 0, h - 1));
      if (!p) continue;
      const [F, B, D] = p, r = d[q] - B[0], g = d[q + 1] - B[1], b = d[q + 2] - B[2];
      const t = (r * (F[0] - B[0]) + g * (F[1] - B[1]) + b * (F[2] - B[2])) / (D * D);
      const off = Math.hypot(r - t * (F[0] - B[0]), g - t * (F[1] - B[1]), b - t * (F[2] - B[2]));
      if (off > 34 && off > D * 0.25) continue; // another colour of the figure
      const a = clamp((t - 0.1) / 0.8, 0, 1);
      if (a >= 1) continue;
      d[q] = F[0];
      d[q + 1] = F[1];
      d[q + 2] = F[2];
      d[q + 3] *= a;
    }
    c.putImageData(im, 0, 0);
  }
  // the whole sheet of paper comes alive: a picture that fills it, or nothing on it at all
  sheet(studio, empty) {
    const { W, H } = studio, pic = studio.whole(this.paper, 1300), k = pic.width / W;
    const tex = canvas(pic.width + 40, pic.height + 40), c = tex.getContext('2d');
    c.translate(20, 20);
    c.fillStyle = '#fff';
    c.beginPath();
    c.roundRect(-14, -14, pic.width + 28, pic.height + 28, 56);
    c.fill();
    c.strokeStyle = '#e3d6ea';
    c.lineWidth = 5;
    c.stroke();
    c.beginPath();
    c.roundRect(4, 4, pic.width - 8, pic.height - 8, 44);
    c.clip();
    c.drawImage(pic, 0, 0);
    free(pic);
    const r = 92, pad = 20 / k;
    const thing = {
      x0: -14, y0: -14, x1: W + 14, y1: H + 14, hull: [[0, 0], [W, 0], [W, H], [0, H], [W / 2, 0], [W / 2, H], [0, H / 2], [W, H / 2]],
      eyes: [[W / 2 - r * 1.05, H * 0.3, r], [W / 2 + r * 1.05, H * 0.3, r]], drawn: false, mouth: true, face: true, legs: true, facing: 0,
      feet: [[W * 0.3, H + 10], [W * 0.7, H + 10]], hands: [[4, H * 0.52], [W - 4, H * 0.52]], top: [W / 2, 0], colour: empty ? [255, 160, 110] : [150, 120, 220], area: W * H,
    };
    this.add(tex, thing, [-pad, -pad, W + pad, H + pad], 0, 1);
  }

  // ---------- the scene behind ----------
  scene(first = false) {
    const own = this.kind === 'things' && (this.painted || this.paper !== 'white');
    const id = own ? this.paper : SCENE[this.mode];
    if (id === this.backId && !first) return;
    this.backId = id;
    const [a, b] = this.els.scenes, { W, H } = this.w;
    if (first) {
      for (const c of [a, b]) c.style.transition = 'none';
      a.width = b.width = W / 2;
      a.height = b.height = H / 2;
      paint(b.getContext('2d'), this.paper, W, H, W / 2, H / 2);
      b.style.opacity = 1;
      a.style.opacity = 0;
      void a.offsetWidth;
      for (const c of [a, b]) c.style.transition = '';
      this.front = b;
    }
    const next = this.front === a ? b : a;
    paint(next.getContext('2d'), id, W, H, W / 2, H / 2);
    next.style.opacity = 1;
    this.front.style.opacity = 0;
    this.front = next;
  }
  setMode(mode) {
    if (!this.on || mode === this.mode) return;
    this.mode = mode;
    this.touched = performance.now();
    for (const c of this.w.creatures) if (c.state !== 'wake') setMode(this.w, c, mode);
    for (const k of this.sparks) k.life = Math.min(k.life, k.age + 0.5); // the old weather goes
    this.scene();
  }
  resize() {
    if (!this.on) return;
    const r = this.els.world.getBoundingClientRect(), { live } = this.els, { W, H } = this.w;
    const k = Math.min(2, window.devicePixelRatio || 1, Math.max(W, H) / Math.max(r.width, r.height, 1));
    live.width = Math.max(1, Math.round(r.width * k));
    live.height = Math.max(1, Math.round(r.height * k));
    this.draw(0);
  }
  close() {
    if (!this.on) return;
    this.on = false;
    cancelAnimationFrame(this.raf);
    musicStop();
    this.p.close();
    for (const c of [...this.els.scenes, this.els.still]) c.width = c.height = 0;
    this.items = [];
    this.w = null;
  }

  // ---------- time ----------
  tick(now) {
    if (!this.on) return;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden) return void (this.last = now);
    // at most 60 pictures a second; half of that when everybody sleeps or nobody has touched the picture for a while
    const calm = (this.mode === 'sleep' && this.t > 3) || now - this.touched > 45000;
    if (now - this.last < (calm ? 31 : 15)) return;
    let dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.dev.fast) dt = Math.min(0.05, dt * this.dev.fast);
    this.update(dt);
    this.draw(dt);
  }
  update(dt) {
    const { w } = this;
    this.t += dt;
    for (const c of w.creatures) {
      if (c.state === 'wake') {
        if (c.wokeAt < 0 && !c.open) {
          c.open = true;
          c.jelly = 1.6;
          c.kT = c.base;
          sfx.pop(c.index);
          for (let i = 0; i < 7; i++) this.spark('star', c.x + (Math.random() - 0.5) * c.hw * 2, c.y + (Math.random() - 0.5) * c.hh * 2, { vy: -90, life: 0.8, size: 60, col: GOLD });
        }
        if (c.wokeAt < -0.75) setMode(w, c, this.mode);
      }
      spring(c.eyed, c.open ? 1 : 0, dt);
      const want = c.state === 'wake' ? {} : LIMBS[c.mode] || {};
      for (const key in c.limbs) spring(c.limbs[key], want[key] && (key !== 'feet' || c.thing.legs) ? 1 : 0, dt);
      // the eyes follow the finger, else the way
      const at = this.at && this.t - this.at[2] < 1.6 ? [this.at[0] - c.x, this.at[1] - c.y] : [c.vx * 2 + Math.sin(this.t * 0.7 + c.index) * 60, c.vy * 0.5 + 40];
      const l = Math.max(120, Math.hypot(...at));
      c.look[0] += (at[0] / l - c.look[0]) * Math.min(1, dt * 9);
      c.look[1] += (at[1] / l - c.look[1]) * Math.min(1, dt * 9);
    }
    const beat = musicBeat(this.mode);
    for (const e of advance(w, dt)) this.event(e);
    // the dancers keep to the music
    if (beat !== null && this.mode === 'dance') {
      const off = beat - w.beat;
      w.beat = Math.abs(off) > 1 ? beat : w.beat + off * Math.min(1, dt * 6);
    }
    this.weather(dt);
    for (const s of this.sparks) {
      if ((s.wait -= dt) > 0) continue;
      s.age += dt;
      s.x += (s.vx + Math.sin(s.age * 3 + s.phase) * s.drift) * dt;
      s.y += s.vy * dt;
      s.vy += s.g * dt;
      s.rot += s.vr * dt;
    }
    this.sparks = this.sparks.filter((s) => s.age < s.life && s.y > -90);
  }
  event({ type, c, v }) {
    const foot = c.y + c.hh * c.k;
    if (type === 'jump') sfx.jump(c.sound);
    if (type === 'bump') sfx.bump(c.sound);
    if (type === 'land') {
      sfx.land(c.sound);
      for (let i = 0; i < clamp(v / 260, 2, 6); i++) this.spark('puff', c.x + (Math.random() - 0.5) * c.hw * c.k * 1.4, Math.min(c.ground, foot + 30), { vx: (Math.random() - 0.5) * 240, vy: -40, life: 0.5, size: 40 + Math.random() * 40, grow: 1.6, a: 0.75 });
    }
    if (type === 'z') {
      const [x, y] = warp(c, ...c.top);
      this.spark('z', x + 30, y - 40, { vx: 26, vy: -70, drift: 30, life: 2.6, size: 62, grow: 0.7, col: [126, 118, 196] });
    }
  }
  weather(dt) {
    const { w } = this, R = Math.random, often = (perSecond) => R() < perSecond * dt;
    const any = () => w.creatures[Math.floor(R() * w.creatures.length)];
    if (this.sparks.length > 110) return;
    if (this.mode === 'swim') {
      if (often(3)) this.spark('bubble', R() * w.W, w.H + 30, { vy: -110 - R() * 90, drift: 40, life: 14, size: 22 + R() * 44, a: 0.9 });
      if (often(2.5)) {
        const c = any(), e = c.eyes[0] || c.top;
        this.spark('bubble', ...warp(c, e[0], e[1] + c.m * 0.2), { vy: -170, drift: 60, life: 2.4, size: 18 + R() * 26 });
      }
    } else if (this.mode === 'fly') {
      if (often(1.4)) this.spark('puff', w.W + 60, R() * w.H * 0.9, { vx: -240 - R() * 160, life: 9, size: 70 + R() * 70, wide: 2.4, a: 0.7 });
    } else if (this.mode === 'dance') {
      if (often(2.6)) {
        const c = any();
        this.spark(R() < 0.5 ? 'note' : 'notes', c.x + (R() - 0.5) * c.hw * c.k * 2, extent(c)[1] + 10, { vx: (R() - 0.5) * 80, vy: -150, drift: 70, life: 1.7, size: 62 + R() * 26, col: PARTY[Math.floor(R() * 5)] });
      }
      if (often(4)) this.spark('dot', R() * w.W, -20, { vy: 170 + R() * 120, drift: 90, life: 9, size: 16 + R() * 14, wide: 1.8, vr: 5, col: PARTY[Math.floor(R() * 5)] });
    }
    this.sparks = this.sparks.filter((s) => s.y < w.H + 80 && s.x > -200);
  }
  spark(kind, x, y, o = {}) {
    this.sparks?.push({ kind, x, y, vx: 0, vy: 0, g: 0, vr: 0, rot: 0, drift: 0, phase: Math.random() * 7, age: 0, wait: 0, life: 1, size: 50, wide: 1, grow: 0, a: 1, col: [255, 255, 255], ...o });
  }

  // ---------- drawing ----------
  draw() {
    const { p, w } = this;
    p.begin();
    const list = [...this.items].sort((a, b) => (a.c.held ? 1 : 0) - (b.c.held ? 1 : 0) || a.c.ground - b.c.ground);
    for (const it of list) this.body(it);
    for (const s of this.sparks || []) {
      if (s.wait > 0) continue;
      const k = s.age / s.life, a = s.a * Math.min(1, (1 - k) * 3) * Math.min(1, k * 8 + 0.1), z = s.size * (1 + s.grow * k) * (s.kind === 'star' ? Math.sin(k * Math.PI) : 1);
      p.sprite(s.kind, s.x, s.y, z * s.wide, z, s.kind === 'star' ? s.phase : s.rot, s.col, a);
    }
    p.end();
  }
  body({ c, tex, grid, out }) {
    const { p, w } = this, { limbs } = c, now = w.t;
    const cr = Math.cos(c.rot + c.spin), sr = Math.sin(c.rot + c.spin);
    // its shadow on the ground
    if (c.mode && c.mode !== 'swim' && c.state !== 'wake') {
      const high = clamp((c.ground - (c.y + c.hh * c.k)) / (w.H * 0.6), 0, 1);
      p.sprite('shadow', c.x, c.ground + 4, c.hw * c.k * 2.1 * (1 - high * 0.35) + 60, clamp(c.hw * c.k * 0.28, 26, 80), 0, undefined, (c.mode === 'fly' ? 0.4 : 0.75) * (1 - high * 0.6));
    }
    const size = clamp(Math.min(c.hh, c.hw) * c.k * 0.36 + 24, 46, 150);
    // wings and fins behind the body
    for (const [name, on] of [['wing', limbs.wings[0]], ['fin', limbs.fins[0]]]) {
      if (on < 0.02) continue;
      const wing = name === 'wing', z = clamp((c.hh * 0.75 + c.hw * 0.45) * c.k, 90, wing ? 430 : 250) * on;
      c.hands.forEach((h, i) => {
        const side = i ? 1 : -1, [x, y] = warp(c, h[0] * (wing ? 0.72 : 0.86), h[1] - c.hh * (wing ? 0.12 : -0.1));
        const flap = wing ? Math.sin(c.flap) * 0.62 - 0.16 : Math.sin(c.phase * 1.3 + i * 1.6) * 0.4 + 0.3;
        const a = (side > 0 ? flap : Math.PI - flap) + c.rot + c.spin, high = wing ? 0.8 + 0.2 * Math.cos(c.flap) : 0.62;
        p.sprite(name, x + Math.cos(a) * z * 0.44, y + Math.sin(a) * z * 0.44, z, z * high * side, a, wing ? mix(c.dark, [255, 255, 255], 0.72) : c.dark);
      });
    }
    // legs
    const feet = limbs.feet[0];
    if (feet > 0.02) {
      const air = c.state === 'air' || c.state === 'fall' || c.held;
      c.feet.forEach((f, i) => {
        const side = i ? 1 : -1, [x, y] = warp(c, f[0], f[1] - Math.min(10, c.hh * 0.1)), rest = (c.hh - f[1]) * c.k + c.leg + 10;
        let fx = x + side * 6, fy = Math.min(c.ground, y + rest * (air ? 0.95 : 1.6)), turn = 0;
        if (air) {
          fx -= clamp(c.vx * 0.05, -26, 26);
          turn = side * 0.25 + Math.sin(now * 14 + i * 2) * 0.2;
        } else if (c.mode === 'dance') {
          const b = w.beat + c.index, up = Math.floor(b) % 2 === i ? Math.sin((b % 1) * Math.PI) : 0;
          fy = c.ground - up * size * 0.7;
          turn = -side * up * 0.5;
        }
        const thick = clamp(size * 0.24, 11, 32);
        p.line(x, y, fx, fy - size * 0.2 * feet, thick * feet, c.dark);
        const dir = c.facing ? Math.sign(c.flip * c.facing) || 1 : side;
        p.sprite('foot', fx + dir * size * 0.16, fy - size * 0.22 * feet, size * feet * dir, size * 0.82 * feet, turn, mix(c.dark, [255, 255, 255], 0.12));
      });
    }
    // the drawing itself
    const o = [0, 0];
    for (let i = 0; i < grid.length; i += 2) {
      warp(c, grid[i], grid[i + 1], o);
      out[i] = o[0];
      out[i + 1] = o[1];
    }
    p.mesh(tex, out, N);
    // arms in front
    const arms = limbs.arms[0];
    if (arms > 0.02) {
      const l = clamp(c.hh * c.k * 0.42, 54, 170) * arms, thick = clamp(size * 0.22, 11, 30) * arms;
      c.hands.forEach((h, i) => {
        const side = i ? 1 : -1, b = w.beat * Math.PI + c.index * Math.PI, [x, y] = warp(c, h[0] * 0.96, h[1]);
        const a = -0.55 - Math.sin(b + (i ? 0 : Math.PI)) * 0.75, a2 = a - 0.5 - Math.sin(b * 2) * 0.3;
        const ex = x + side * Math.cos(a) * l * 0.55, ey = y + Math.sin(a) * l * 0.55, hx = ex + side * Math.cos(a2) * l * 0.55, hy = ey + Math.sin(a2) * l * 0.55;
        p.sprite('dot', x, y, thick * 1.1, thick * 1.1, 0, c.dark);
        p.line(x, y, ex, ey, thick, c.dark);
        p.sprite('dot', ex, ey, thick * 1.1, thick * 1.1, 0, c.dark);
        p.line(ex, ey, hx, hy, thick, c.dark);
        p.sprite('hand', hx, hy, size * 0.62 * arms, size * 0.62 * arms, 0, mix(c.dark, [255, 255, 255], 0.12));
      });
    }
    // eyes and mouth
    const open = c.eyed[0];
    if (open > 0.02 && c.eyes.length) {
      const mid = c.eyes.reduce((a, e) => [a[0] + e[0] / c.eyes.length, a[1] + e[1] / c.eyes.length], [0, 0]), r0 = c.eyes[0][2];
      const [mx, my] = warp(c, mid[0], mid[1]), big = clamp(r0 * c.k, 19, 96) * c.puff;
      const face = c.sxT < 0 && c.act?.kind === 'twirl' ? 0 : 1, flat = Math.abs(c.sx * c.flip); // seen from behind while twirling
      const squeeze = clamp(flat, 0.15, 1);
      if (face)
        c.eyes.forEach((e, i) => {
          let x, y, r = big;
          if (c.thing.drawn) {
            [x, y] = warp(c, e[0], e[1]);
            r = clamp(e[2] * (e[2] * c.k < 30 ? 1.5 : 1.12) * c.k, 20, 90) * c.puff;
          } else {
            const d = (i ? 1 : -1) * big * 1.04 * squeeze;
            [x, y] = [mx + d * cr, my + d * sr];
          }
          r *= open;
          const rot = c.rot + c.spin;
          if (c.shut > 0.5 || (c.blink < 0 && !(c.happy > 0))) p.sprite('eye', x, y, 2.3 * r * squeeze, 2.3 * r, rot, mix(c.dark, [255, 255, 255], 0.5)), p.sprite('shut', x, y + r * 0.1, r * 1.7 * squeeze, r * 1.7, rot);
          else if (c.happy > 0) p.sprite('eye', x, y, 2.3 * r * squeeze, 2.3 * r, rot), p.sprite('laugh', x, y, r * 1.5 * squeeze, r * 1.5, rot);
          else {
            p.sprite('eye', x, y, 2.3 * r * squeeze, 2.3 * r, rot);
            p.sprite('pupil', x + c.look[0] * r * 0.36 * squeeze, y + c.look[1] * r * 0.36, 1.15 * r * squeeze, 1.15 * r, c.mode === 'roll' ? rot : 0);
          }
        });
      if (face && c.thing.mouth && c.shut < 0.5) {
        const d = big * 1.75, x = mx - sr * d, y = my + cr * d, z = big * 1.5 * open * squeeze;
        if (c.happy > 0 || (c.mode === 'dance' && w.beat % 4 < 2)) p.sprite('mouth', x, y + z * 0.1, z, z * 0.86, c.rot + c.spin);
        else p.sprite('smile', x, y, z, z, c.rot + c.spin);
      }
    }
    const cap = limbs.cap[0];
    if (cap > 0.02) {
      const z = clamp(Math.min(c.hw * 1.1, c.hh * 0.9) * c.k, 96, 300) * cap, [x, y] = warp(c, c.top[0], c.top[1]);
      p.sprite('cap', x, y - z * 0.22, z, z, c.rot + c.spin + c.bend * 0.4 - 0.08);
    }
    // glitter goes on twinkling
    for (const [gx, gy, ph] of c.glitter) {
      const k = Math.sin(now * 3.1 + ph * 5);
      if (k < 0.55) continue;
      const [x, y] = warp(c, gx, gy);
      p.sprite('star', x, y, (k - 0.55) * 130 + 8, (k - 0.55) * 130 + 8, ph, ph > 3.5 ? GOLD : [255, 255, 255]);
    }
  }

  // ---------- fingers ----------
  pos(e) {
    const r = this.els.world.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * this.w.W, ((e.clientY - r.top) / r.height) * this.w.H];
  }
  hit(x, y) {
    let best = null, far = 1e9;
    for (const c of this.w.creatures) {
      const [x0, y0, x1, y1] = extent(c), m = 34;
      if (x < x0 - m || x > x1 + m || y < y0 - m || y > y1 + m) continue;
      const d = Math.hypot((x - c.x) / (x1 - x0 + 60), (y - c.y) / (y1 - y0 + 60));
      if (d < far) (far = d), (best = c);
    }
    return best;
  }
  down(e) {
    if (!this.on || e.button > 0) return;
    e.preventDefault();
    const [x, y] = this.pos(e), c = this.hit(x, y);
    this.touched = performance.now();
    this.at = [x, y, this.t];
    try {
      this.els.world.setPointerCapture(e.pointerId);
    } catch {}
    this.fingers.set(e.pointerId, { c, x, y, moved: false });
    if (!c) {
      sfx.tap();
      for (let i = 0; i < 6; i++) this.spark('star', x, y, { vx: Math.cos(i) * 220, vy: Math.sin(i) * 220, life: 0.6, size: 60, col: PARTY[i % 5] });
      for (const k of this.w.creatures) if (k.mode === 'hop') k.goal = clamp(x, k.hw * k.k, this.w.W - k.hw * k.k); // come here!
    }
  }
  move(e) {
    const f = this.fingers?.get(e.pointerId);
    if (!f || !this.on) return;
    const [x, y] = this.pos(e);
    this.at = [x, y, this.t];
    this.touched = performance.now();
    if (!f.c || f.c.state === 'wake') return;
    if (!f.moved && Math.hypot(x - f.x, y - f.y) > 34) {
      f.moved = true;
      if (!f.c.held) {
        f.dx = f.c.x - f.x;
        f.dy = f.c.y - f.y;
        f.c.held = { x: f.c.x, y: f.c.y };
        f.c.happy = 1;
        sfx.whee(f.c.sound);
      } else f.c = null;
    }
    if (f.moved && f.c?.held) (f.c.held.x = x + f.dx), (f.c.held.y = y + f.dy);
  }
  up(e) {
    const f = this.fingers?.get(e.pointerId);
    if (!f || !this.on) return;
    this.fingers.delete(e.pointerId);
    if (!f.c || f.c.state === 'wake') return;
    if (f.moved) {
      drop(f.c);
    } else this.poke(f.c);
  }
  poke(c, kind) {
    const k = poke(this.w, c, kind);
    ({ jump: sfx.whee, spin: sfx.spin, puff: sfx.puff, tickle: sfx.giggle })[k](c.sound);
    if (this.mode === 'swim') sfx.splash();
    const [x0, y0, x1] = extent(c);
    for (let i = 0; i < 5; i++) this.spark('heart', x0 + (x1 - x0) * Math.random(), y0 + 20 + Math.random() * 60, { vx: (Math.random() - 0.5) * 120, vy: -190 - Math.random() * 90, drift: 40, life: 1.1, size: 44 + Math.random() * 26, col: [255, 110, 150], wait: i * 0.05 });
  }
}
// the cells around a thing that its outline keeps out, in its box with a rim of 1
function outside(f, t, id, w, h) {
  const bw = t.x1 - t.x0 + 3, bh = t.y1 - t.y0 + 3, out = new Uint8Array(bw * bh), q = [0];
  const open = (i) => {
    const x = (i % bw) - 1 + t.x0, y = Math.floor(i / bw) - 1 + t.y0;
    return x < t.x0 || y < t.y0 || x > t.x1 || y > t.y1 || f.label[y * w + x] !== id;
  };
  out[0] = 1;
  while (q.length) {
    const i = q.pop(), x = i % bw;
    for (const j of [x ? i - 1 : -1, x < bw - 1 ? i + 1 : -1, i - bw, i + bw]) if (j >= 0 && j < out.length && !out[j] && open(j)) (out[j] = 1), q.push(j);
  }
  return { out, bw, bh };
}
// [value, speed] towards a target, with a little overshoot: things pop out
function spring(v, to, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.01));
  for (let i = 0; i < n; i++) {
    v[1] += ((to - v[0]) * 260 - v[1] * 17) * (dt / n);
    v[0] += (v[1] * dt) / n;
  }
  if (v[0] < 0) (v[0] = 0), (v[1] = 0);
}
