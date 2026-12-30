// The drawing board: one canvas of ink over the paper, the fingers on it, undo, the bucket, the stamps.
import { History, TILE } from './history.js';
import { Stroke, COLOURS, SIZES } from './brushes.js';
import { fillMask } from './fill.js';
import { STARTS, stampArt, svgOf } from './starts.js';
import { LONG, SHORT, paint } from './paper.js';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
// iPads give the memory of a canvas back at once only when it is made small
export const free = (c) => c && ((c.width = 0), (c.height = 0));
export const picture = (src) =>
  new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = no;
    im.src = src;
  });
const svgPicture = (inner, box, px) => picture('data:image/svg+xml,' + encodeURIComponent(svgOf(inner, box, px)));
export const toBlob = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q));

const NONE = { glitter: [], stamps: [], eyes: [] };
const MAX_GLITTER = 400;
const PALM = 80; // css px: a touch wider than this is a hand, not a finger
const PEN_REST = 20000; // fingers are ignored this long after a pencil was used

export class Studio {
  // hooks: change() after every step, glitter(x, y), sound(kind, …)
  constructor(el, sheet, hooks) {
    Object.assign(this, { el, sheet, hooks });
    this.ctx = el.getContext('2d');
    this.tool = 'marker';
    this.colour = 'red';
    this.size = 1;
    this.stamp = 'rex';
    this.fingers = new Map();
    this.live = 0; // strokes being drawn
    this.penAt = -1e9;
    this.strokes = 0;
    this.way = 0; // how much was drawn since the picture was opened, in paper units
    this.stampPics = {};
    this.locked = false;
    this.pool = [];
    for (let i = 0; i < 12; i++) {
      const t = canvas(TILE, TILE); // ready beforehand, so that the first stroke does not wait
      t.getContext('2d').clearRect(0, 0, 1, 1);
      this.pool.push(t);
    }
    this.setSize(LONG, SHORT);
    this.listen();
  }
  setSize(W, H) {
    this.W = W;
    this.H = H;
    this.hist?.reset();
    this.el.width = W;
    this.el.height = H;
    const { ctx } = this;
    this.hist = new History(W, H, {
      copy: (x, y) => {
        const t = this.pool.pop() || canvas(TILE, TILE), c = t.getContext('2d');
        c.globalCompositeOperation = 'copy';
        c.drawImage(this.el, x, y, TILE, TILE, 0, 0, TILE, TILE);
        return t;
      },
      paste: (t, x, y) => {
        ctx.clearRect(x, y, TILE, TILE);
        if (t) ctx.drawImage(t, x, y);
      },
      free: (t) => (this.pool.length < 24 ? this.pool.push(t) : free(t)),
    });
    this.marks = NONE;
  }
  clear(W = this.W, H = this.H) {
    this.stopAll();
    if (W !== this.W || H !== this.H) this.setSize(W, H);
    else {
      this.ctx.clearRect(0, 0, W, H);
      this.hist.reset();
    }
    this.marks = NONE;
    this.way = this.strokes = 0;
  }
  async load(png, W, H, marks) {
    const url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
    try {
      const im = await picture(url);
      this.clear(W, H);
      this.ctx.drawImage(im, 0, 0, W, H);
      this.hist.reset(true);
      this.marks = { ...NONE, ...marks };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async start(id) {
    const s = STARTS.find((x) => x.id === id), size = Math.round(Math.min(this.W, this.H) * 0.84), { W, H } = this;
    const im = await svgPicture(s.art, 400, size);
    this.ctx.drawImage(im, (W - size) / 2, (H - size) / 2, size, size);
    this.hist.reset(true);
    const k = size / 400;
    this.marks = { ...NONE, eyes: s.eyes.map(([x, y, r]) => [W / 2 + x * k, H / 2 + y * k, r * k]) };
  }

  // ---------- painting (also used by the dev shortcut) ----------
  stroke(brush = this.tool) {
    const s = new Stroke(this.ctx, {
      brush, colour: this.colour, size: this.size, seed: 1 + ((Math.random() * 1e6) | 0),
      before: (a, b, c, d) => this.hist.before(a, b, c, d),
      onGlitter: (x, y) => {
        if (x < 0 || y < 0 || x > this.W || y > this.H) return;
        const g = this.marks.glitter;
        if (g.length < MAX_GLITTER) this.marks = { ...this.marks, glitter: [...g, [Math.round(x), Math.round(y)]] };
        else if (Math.random() < 0.3) this.marks = { ...this.marks, glitter: g.with ? g.with((Math.random() * g.length) | 0, [Math.round(x), Math.round(y)]) : g };
        this.hooks.glitter?.(x, y);
      },
    });
    s.onFoot = (side) => this.hooks.sound?.('foot', side);
    return s;
  }
  open() {
    this.hist.begin(this.marks);
    this.live++;
  }
  shut() {
    if (--this.live > 0) return;
    this.live = 0;
    if (this.hist.commit()) {
      this.strokes++;
      this.hooks.change?.();
    }
  }
  bucket(x, y) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return false;
    const w = this.W / 2, h = this.H / 2, c = canvas(w, h), cc = c.getContext('2d', { willReadFrequently: true });
    cc.drawImage(this.el, 0, 0, w, h);
    const im = cc.getImageData(0, 0, w, h), { mask, under } = fillMask(im.data, w, h, x / 2, y / 2);
    const hex = COLOURS[this.colour], rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0; i < mask.length; i++) {
      const on = mask[i];
      im.data[i * 4] = rgb[0];
      im.data[i * 4 + 1] = rgb[1];
      im.data[i * 4 + 2] = rgb[2];
      im.data[i * 4 + 3] = on ? 255 : 0;
      if (!on) continue;
      const px = i % w, py = (i / w) | 0;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
    cc.putImageData(im, 0, 0);
    this.open();
    this.hist.before(x0 * 2 - 4, y0 * 2 - 4, x1 * 2 + 6, y1 * 2 + 6);
    this.ctx.save();
    this.ctx.globalCompositeOperation = under ? 'destination-over' : 'source-over';
    this.ctx.drawImage(c, 0, 0, this.W, this.H);
    // below a half transparent edge once more, or a pale seam stays
    if (under) this.ctx.drawImage(c, 0, 0, this.W, this.H);
    this.ctx.restore();
    free(c);
    this.way += Math.hypot(x1 - x0, y1 - y0);
    this.shut();
    return true;
  }
  stampPic(id) {
    return (this.stampPics[id] ??= svgPicture(stampArt(id), 208, SIZES.stamp[2]).then((im) => (this.stampPics[id] = im)));
  }
  async put(id, x, y, size) {
    const im = await this.stampPic(id), s = SIZES.stamp[size];
    this.open();
    this.hist.before(x - s / 2, y - s / 2, x + s / 2, y + s / 2);
    this.ctx.drawImage(im, x - s / 2, y - s / 2, s, s);
    this.marks = { ...this.marks, stamps: [...this.marks.stamps.slice(-60), [Math.round(x), Math.round(y), s, id]] };
    this.way += s;
    this.shut();
  }
  undo() {
    return this.travel('undo');
  }
  redo() {
    return this.travel('redo');
  }
  travel(which) {
    this.stopAll();
    const m = this.hist[which](this.marks);
    if (!m) return false;
    this.marks = m;
    this.hooks.change?.();
    return true;
  }

  // ---------- looking at the ink ----------
  small(long = 512) {
    const k = long / Math.max(this.W, this.H), w = Math.round(this.W * k), h = Math.round(this.H * k), c = canvas(w, h);
    const cc = c.getContext('2d', { willReadFrequently: true });
    cc.imageSmoothingQuality = 'high';
    cc.drawImage(this.el, 0, 0, w, h);
    const { data } = cc.getImageData(0, 0, w, h);
    free(c);
    return { data, w, h, k };
  }
  empty() {
    if (!this.hist.used.some((v) => v)) return true;
    const { data } = this.small(512);
    for (let i = 3; i < data.length; i += 4) if (data[i] > 20) return false;
    return true;
  }
  // paper and ink together
  whole(paper, long = LONG) {
    const k = long / Math.max(this.W, this.H), c = canvas(this.W * k, this.H * k), cc = c.getContext('2d');
    paint(cc, paper, this.W, this.H, c.width, c.height);
    cc.imageSmoothingQuality = 'high';
    cc.drawImage(this.el, 0, 0, c.width, c.height);
    return c;
  }

  // ---------- fingers ----------
  listen() {
    const { sheet } = this;
    sheet.addEventListener('pointerdown', (e) => this.down(e));
    sheet.addEventListener('pointermove', (e) => this.move(e));
    sheet.addEventListener('pointerup', (e) => this.up(e));
    sheet.addEventListener('pointercancel', (e) => this.up(e, true));
    sheet.addEventListener('lostpointercapture', (e) => this.up(e, true));
    // Safari: no magnifying glass, no double tap zoom, no page swipe
    for (const ev of ['touchstart', 'touchmove']) sheet.addEventListener(ev, (e) => e.cancelable && e.preventDefault(), { passive: false });
  }
  pos(e) {
    const r = this.rect;
    return [((e.clientX - r.left) / r.width) * this.W, ((e.clientY - r.top) / r.height) * this.H];
  }
  down(e) {
    if (this.locked || e.button > 0) return;
    e.preventDefault();
    const now = performance.now(), touch = e.pointerType === 'touch';
    if (e.pointerType === 'pen') {
      this.penAt = now;
      this.dropPalm(now);
    } else if (touch && now - this.penAt < PEN_REST) return;
    if (touch && Math.max(e.width || 0, e.height || 0) > PALM) return;
    this.rect = this.el.getBoundingClientRect();
    try {
      this.sheet.setPointerCapture(e.pointerId);
    } catch {}
    const f = { id: e.pointerId, touch, at: now, x: e.clientX, y: e.clientY, p: e.pointerType === 'pen' ? e.pressure : 0, stroke: null, pts: [this.pos(e)], lastX: e.clientX, lastY: e.clientY, lastT: e.timeStamp };
    this.fingers.set(e.pointerId, f);
    if (this.tool === 'stamp') {
      f.ghost = this.hooks.ghost?.(this.stamp, this.size);
      f.ghost?.move(...f.pts[0]);
    } else if (this.tool !== 'fill' && !touch) this.begin(f); // a finger draws when it moves: a resting hand leaves no mark
  }
  begin(f) {
    this.open();
    f.stroke = this.stroke();
    f.stroke.add(...f.pts[0], f.p);
  }
  // the pencil came: what the hand did just before it was not meant
  dropPalm(now) {
    const touches = [...this.fingers.values()].filter((f) => f.touch);
    if (!touches.length) return;
    const fresh = touches.every((f) => now - f.at < 700) && this.live === touches.filter((f) => f.stroke).length;
    for (const f of touches) {
      this.fingers.delete(f.id);
      f.ghost?.gone();
      if (f.stroke && !fresh) f.stroke.end(), this.shut();
    }
    if (fresh && this.live) {
      this.live = 0;
      this.marks = this.hist.cancel() || this.marks;
    }
  }
  move(e) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    if (e.pointerType === 'pen') this.penAt = performance.now();
    if (f.touch && Math.max(e.width || 0, e.height || 0) > PALM * 1.3) return this.up(e, true);
    const p = this.pos(e);
    if (f.ghost) {
      f.pts[0] = p;
      return f.ghost.move(...p);
    }
    if (this.tool === 'fill') return;
    if (!f.stroke) {
      if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 3.5) return;
      this.begin(f);
    }
    const list = e.getCoalescedEvents?.() || [];
    for (const c of list.length ? list : [e]) f.stroke.add(...this.pos(c), e.pointerType === 'pen' ? c.pressure : 0);
    const d = Math.hypot(e.clientX - f.lastX, e.clientY - f.lastY), dt = Math.max(1, e.timeStamp - f.lastT);
    this.way += (d / this.rect.width) * this.W;
    this.hooks.sound?.('rub', f.stroke.brush, d / dt, p[0] / this.W + (1 - p[1] / this.H));
    [f.lastX, f.lastY, f.lastT] = [e.clientX, e.clientY, e.timeStamp];
  }
  up(e, cancelled = false) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    const quick = performance.now() - f.at < 700;
    if (f.ghost) {
      f.ghost.gone(!cancelled);
      if (!cancelled) this.put(this.stamp, ...f.pts[0], this.size), this.hooks.sound?.('stamp');
      return;
    }
    if (f.stroke) {
      f.stroke.end();
      return this.shut();
    }
    if (cancelled || (f.touch && !quick)) return;
    if (this.tool === 'fill') {
      if (this.bucket(...f.pts[0])) this.hooks.sound?.('fill', ...f.pts[0]);
      return;
    }
    this.begin(f); // a tap: a dot
    f.stroke.end();
    this.hooks.sound?.('dot');
    this.shut();
  }
  stopAll() {
    for (const f of this.fingers.values()) {
      f.ghost?.gone();
      if (f.stroke) f.stroke.end(), this.shut();
    }
    this.fingers.clear();
  }
}
