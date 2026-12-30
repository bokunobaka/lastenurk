// The brushes. A stroke gets points (paper units) and paints right away; before(x0, y0, x1, y1) is told first, so that undo can put that part aside.
import { mulberry } from './life.js';

export const COLOURS = {
  red: '#f4484d', orange: '#ff9a35', yellow: '#ffd21f', green: '#46b95a', sky: '#58bff2', blue: '#3767d6',
  purple: '#9a5fdc', pink: '#ff7db8', skin: '#ffcfa6', brown: '#96613a', black: '#2f2a3d', white: '#ffffff',
};
// widths for the three thicknesses
export const SIZES = {
  marker: [13, 32, 74], crayon: [18, 42, 88], rainbow: [36, 72, 130], glitter: [22, 46, 92], fur: [34, 64, 116], feet: [46, 84, 150],
  eraser: [44, 96, 190], stamp: [190, 340, 560],
};
export const BRUSHES = ['marker', 'crayon', 'rainbow', 'glitter', 'fur', 'feet'];
export const COLOURED = ['marker', 'crayon', 'glitter', 'fur', 'feet', 'fill']; // the others do not use the chosen colour
export const RAINBOW = ['#f4484d', '#ff9a35', '#ffd21f', '#46b95a', '#4aa8ee', '#9a5fdc'];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// k < 0 darker, k > 0 lighter
export const shade = (hex, k) => `rgb(${rgb(hex).map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join()})`;

// the grain of the paper under a crayon: smooth noise cut off at a height, the same tile for every colour
let grain = null;
const tiles = {};
function crayonTile(colour) {
  if (tiles[colour]) return tiles[colour];
  const N = 256;
  if (!grain) {
    const rnd = mulberry(5), a = Float32Array.from({ length: N * N }, rnd);
    grain = new Float32Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) s += a[((y + dy + N) % N) * N + ((x + dx + N) % N)];
        grain[y * N + x] = s / 15 + (a[y * N + x] - 0.5) * 0.12;
      }
  }
  const t = document.createElement('canvas');
  t.width = t.height = N;
  const c = t.getContext('2d'), im = c.createImageData(N, N), [r, g, b] = rgb(colour);
  for (let i = 0; i < N * N; i++) {
    const v = (grain[i] - 0.405) / 0.05; // most of it covers, the deep places stay bare
    im.data.set([r, g, b, Math.max(0, Math.min(1, v)) * 245], i * 4);
  }
  c.putImageData(im, 0, 0);
  return (tiles[colour] = t);
}

export class Stroke {
  constructor(ctx, { brush, colour, size, before, seed = 1, onGlitter }) {
    Object.assign(this, { ctx, brush, colour, before, onGlitter });
    this.hex = COLOURS[colour];
    this.w = SIZES[brush][size];
    this.rnd = mulberry(seed);
    this.last = null; // the last point
    this.mid = null; // where the painted line ends: halfway to the last point
    this.width = 0;
    this.gone = 0; // way so far
    this.next = 0; // where the next stamp-like thing comes
    this.side = 1;
    this.dir = null; // direction, smoothed
    this.wait = []; // glitter and hairs wait until the base line has gone past, or it would cover them
    if (brush === 'crayon') {
      this.fill = ctx.createPattern(crayonTile(this.hex), 'repeat');
      this.fill.setTransform?.(new DOMMatrix().translate(this.rnd() * 256, this.rnd() * 256));
    }
  }
  // p: pressure of a pencil 0…1, 0 = unknown
  add(x, y, p = 0) {
    const W = this.w * (p ? 0.45 + 0.95 * p : 1);
    if (!this.last) {
      this.last = this.mid = [x, y];
      this.width = W;
      this.start = [x, y];
      return;
    }
    const [lx, ly] = this.last, d = Math.hypot(x - lx, y - ly);
    if (d < 1.5) return;
    const m = [(lx + x) / 2, (ly + y) / 2];
    this.width += (W - this.width) * 0.4;
    this.curve(this.mid, this.last, m);
    this.last = [x, y];
    this.mid = m;
  }
  end() {
    if (!this.last) return;
    if (!this.gone) return this.dot(...this.start);
    this.curve(this.mid, this.last, this.last);
    if (this.wait.length) this.release(Infinity);
  }
  room(...pts) {
    const r = this.width * (this.brush === 'fur' ? 1.25 : this.brush === 'feet' ? 1.3 : 0.8) + 6;
    this.before(Math.min(...pts.map((p) => p[0])) - r, Math.min(...pts.map((p) => p[1])) - r, Math.max(...pts.map((p) => p[0])) + r, Math.max(...pts.map((p) => p[1])) + r);
  }
  curve(a, q, b) {
    this.room(a, q, b);
    const { ctx } = this, w = this.width;
    const len = Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1]);
    if (!len) return;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (this.brush === 'marker' || this.brush === 'eraser' || this.brush === 'crayon' || this.brush === 'glitter' || this.brush === 'fur') {
      ctx.save();
      if (this.brush === 'eraser') ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = this.brush === 'crayon' ? this.fill : this.brush === 'eraser' ? '#000' : this.brush === 'fur' ? shade(this.hex, -0.16) : this.brush === 'glitter' ? shade(this.hex, this.colour === 'white' ? -0.08 : 0.12) : this.hex;
      ctx.lineWidth = w * (this.brush === 'fur' ? 0.62 : this.brush === 'glitter' ? 0.8 : 1);
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.quadraticCurveTo(...q, ...b);
      ctx.stroke();
      if (this.brush === 'crayon') {
        // a rough edge: thin lines that wander to both sides
        ctx.lineWidth = w * 0.22;
        for (const s of [-1, 1]) {
          const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len], o = s * w * (0.42 + this.rnd() * 0.1);
          ctx.beginPath();
          ctx.moveTo(a[0] + nx * o, a[1] + ny * o);
          ctx.quadraticCurveTo(q[0] + nx * o, q[1] + ny * o, b[0] + nx * o, b[1] + ny * o);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    const step = this.brush === 'rainbow' ? 4 : this.brush === 'glitter' ? Math.max(6, w * 0.09) : this.brush === 'fur' ? Math.max(3, w * 0.07) : this.brush === 'feet' ? w * 1.02 : 0;
    if (step) {
      const n = Math.max(1, Math.ceil(len / 2));
      let [px, py] = a;
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const x = u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * q[1] + t * t * b[1];
        const d = Math.hypot(x - px, y - py);
        this.gone += d;
        if (d > 0.01) {
          const n2 = [(x - px) / d, (y - py) / d], k = Math.min(1, d / (w * (this.brush === 'feet' ? 0.35 : 0.22)));
          this.dir = this.dir ? [this.dir[0] + (n2[0] - this.dir[0]) * k, this.dir[1] + (n2[1] - this.dir[1]) * k] : n2;
        }
        [px, py] = [x, y];
        while (this.gone >= this.next) {
          this.next += step;
          if (this.brush === 'glitter' || this.brush === 'fur') this.wait.push([this.gone, x, y, w, this.dir]);
          else this[this.brush](x, y, w);
        }
      }
      if (this.wait.length) this.release(this.gone - w * 0.45);
    } else this.gone += len;
  }
  release(way) {
    const now = this.dir;
    while (this.wait.length && this.wait[0][0] <= way) {
      const [, x, y, w, dir] = this.wait.shift(), width = this.width;
      this.dir = dir;
      this.width = w;
      this.room([x, y]);
      this.width = width;
      this[this.brush](x, y, w);
    }
    this.dir = now;
  }
  // only a tap
  dot(x, y) {
    this.width = Math.max(this.width, this.w * 0.6);
    this.room([x, y]);
    const { ctx } = this, w = this.width;
    this.dir = [0, -1];
    this.gone = 1;
    if (this.brush === 'rainbow') {
      RAINBOW.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, (w / 2) * (1 - i / 6), 0, 7);
        ctx.fill();
      });
      return;
    }
    if (this.brush === 'feet') return this.feet(x, y, w);
    ctx.save();
    if (this.brush === 'eraser') ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = this.brush === 'crayon' ? this.fill : this.brush === 'fur' ? shade(this.hex, -0.16) : this.hex;
    ctx.beginPath();
    ctx.arc(x, y, this.brush === 'fur' ? w * 0.36 : w / 2, 0, 7);
    ctx.fill();
    ctx.restore();
    if (this.brush === 'fur' || this.brush === 'glitter')
      for (let i = 0; i < 14; i++) {
        this.dir = [Math.cos(i * 2.4), Math.sin(i * 2.4)];
        this[this.brush](x, y, w);
      }
  }

  // ---------- one bit of the special brushes ----------
  rainbow(x, y, w) {
    const { ctx } = this, l = Math.hypot(...this.dir) || 1, [dx, dy] = [this.dir[0] / l, this.dir[1] / l], b = w / 6;
    ctx.lineCap = 'butt';
    if (!this.band) {
      this.band = [x, y, dx, dy];
      return;
    }
    // six lanes, from the last bit's crossline to this one
    const [ox, oy, ex, ey] = this.band;
    for (let i = 0; i < 6; i++) {
      const o = -w / 2 + b * i, e = o + b + (i < 5 ? 1.2 : 0);
      ctx.fillStyle = RAINBOW[i];
      ctx.beginPath();
      ctx.moveTo(ox - ey * o - ex * 1.5, oy + ex * o - ey * 1.5);
      ctx.lineTo(x - dy * o, y + dx * o);
      ctx.lineTo(x - dy * e, y + dx * e);
      ctx.lineTo(ox - ey * e - ex * 1.5, oy + ex * e - ey * 1.5);
      ctx.fill();
    }
    this.band = [x, y, dx, dy];
  }
  glitter(x, y, w) {
    const { ctx, rnd } = this;
    // few and small ones on a thin line, or white specks would hide it
    const thin = Math.min(1, 0.45 + w / 110);
    for (let k = w < 34 ? 1 : w < 64 ? 2 : 3; k--;) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * w * 0.52, gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r;
      const s = (1.6 + rnd() * 2.6) * thin + w * 0.018, kind = rnd();
      ctx.fillStyle = kind < 0.3 ? '#fff' : kind < 0.45 ? '#ffe68a' : kind < 0.75 ? shade(this.hex, 0.5) : shade(this.hex, -0.28);
      ctx.beginPath();
      if (kind < 0.12) for (let i = 0; i < 8; i++) ctx.lineTo(gx + Math.cos((i * Math.PI) / 4) * (i % 2 ? s * 0.6 : s * 2.4), gy + Math.sin((i * Math.PI) / 4) * (i % 2 ? s * 0.6 : s * 2.4));
      else ctx.arc(gx, gy, s, 0, 7);
      ctx.fill();
      if (kind < 0.12) this.onGlitter?.(gx, gy, s);
    }
  }
  fur(x, y, w) {
    const { ctx, rnd } = this;
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const a = Math.atan2(this.dir[1], this.dir[0]) + (rnd() - 0.5) * 2.7 + (k % 2 ? 0.5 : -0.5), o = rnd() * w * 0.24, b = rnd() * 6.283, len = w * (0.34 + rnd() * 0.36);
      const hx = x + Math.cos(b) * o, hy = y + Math.sin(b) * o, c = a + (rnd() - 0.5) * 1.1;
      ctx.strokeStyle = shade(this.hex, this.colour === 'white' ? -rnd() * 0.22 : -0.34 + rnd() * 0.72);
      ctx.lineWidth = 2.2 + rnd() * w * 0.045;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + Math.cos(a) * len * 0.6, hy + Math.sin(a) * len * 0.6, hx + Math.cos(c) * len, hy + Math.sin(c) * len);
      ctx.stroke();
    }
  }
  // a dinosaur walked here: three toes, left and right in turn
  feet(x, y, w) {
    const { ctx } = this, a = Math.atan2(this.dir[1], this.dir[0]);
    this.side = -this.side;
    ctx.save();
    ctx.translate(x - Math.sin(a) * this.side * w * 0.36, y + Math.cos(a) * this.side * w * 0.36);
    ctx.rotate(a + this.side * 0.14);
    ctx.scale(w / 100, w / 100);
    ctx.fillStyle = this.hex;
    ctx.beginPath();
    ctx.ellipse(-30, 0, 20, 17, 0, 0, 7);
    ctx.fill();
    for (const [turn, l] of [[-0.74, 76], [0, 94], [0.74, 76]]) {
      ctx.save();
      ctx.translate(-34, 0);
      ctx.rotate(turn);
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.bezierCurveTo(l * 0.4, -19, l * 0.72, -17, l, 0);
      ctx.bezierCurveTo(l * 0.72, 17, l * 0.4, 19, 0, 11);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    this.onFoot?.(this.side);
  }
}
