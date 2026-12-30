// Looks at a small copy of the picture (RGBA, about 512 cells wide) and finds what can come alive: which ink belongs together, what is only
// background, where the eyes, feet and hands go. No page needed, so tools/check.mjs can try it on hard cases.
//
// find(data, w, h, marks) → { kind, label, bg, things }
//   kind    'empty' nothing drawn, 'page' the ink covers everything (the sheet itself comes alive), 'things'
//   label   per cell: number of its thing + 1, 0 = none
//   bg      per cell: 1 = painted background (stays where it is), or null
//   things  [{ x0, y0, x1, y1, area, hull, eyes, drawn, face, legs, feet, hands, top, facing, colour }] in cells
// marks: { glitter: [[x, y]], eyes: [[x, y, r]] known eyes (from a started picture), stamps: [[x, y, size, face, legs]] }
export const MAX_THINGS = 24;
const INK = 26;

// distance (chamfer) from every cell with mask = 1 to the nearest 0; outside the paper is 0
export function distance(mask, w, h) {
  const d = new Float32Array(w * h), S = Math.SQRT2;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) d[y * w + x] = Math.min(at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + S, at(x + 1, y - 1) + S);
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) if (mask[y * w + x]) d[y * w + x] = Math.min(d[y * w + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + S, at(x - 1, y + 1) + S);
  return d;
}

// calls f(neighbour) for the 8 (or 4) neighbours
function around(i, w, h, f, four = false) {
  const x = i % w, y = (i / w) | 0;
  if (x) f(i - 1);
  if (x < w - 1) f(i + 1);
  if (y) f(i - w);
  if (y < h - 1) f(i + w);
  if (four) return;
  if (x && y) f(i - w - 1);
  if (x < w - 1 && y) f(i - w + 1);
  if (x && y < h - 1) f(i + w - 1);
  if (x < w - 1 && y < h - 1) f(i + w + 1);
}

// cells of the same colour that hang together, starting at i
function region(i, same, w, h, seen) {
  const cells = [i];
  seen[i] = 1;
  for (let k = 0; k < cells.length; k++)
    around(cells[k], w, h, (j) => {
      if (!seen[j] && same(j, cells[k])) {
        seen[j] = 1;
        cells.push(j);
      }
    });
  return cells;
}

function background(data, ink, w, h) {
  const n = w * h, bg = new Uint8Array(n), seen = new Uint8Array(n);
  const diff = (i, r, g, b) => Math.abs(data[i * 4] - r) + Math.abs(data[i * 4 + 1] - g) + Math.abs(data[i * 4 + 2] - b);
  let any = false;
  const start = (i) => {
    if (!ink[i] || seen[i]) return;
    let [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const cells = region(i, (j) => ink[j] && diff(j, r, g, b) < 110, w, h, seen);
    let L = 0, R = 0, T = 0, B = 0;
    for (const c of cells) {
      const x = c % w;
      if (!x) L++;
      if (x === w - 1) R++;
      if (c < w) T++;
      if (c >= n - w) B++;
    }
    const edges = (L > 0) + (R > 0) + (T > 0) + (B > 0), part = cells.length / n;
    if ((L && R) || edges >= 3 || (edges === 2 && part > 0.2) || part > 0.35) {
      any = true;
      for (const c of cells) bg[c] = 1;
    } else for (const c of cells) seen[c] = 0; // may be reached from elsewhere with other colours; `tried` keeps this quick
  };
  const tried = new Set();
  const edge = (i) => {
    const key = `${data[i * 4] >> 5},${data[i * 4 + 1] >> 5},${data[i * 4 + 2] >> 5},${Math.floor((i % w) / 40)},${Math.floor(i / w / 40)}`;
    if (tried.has(key)) return;
    if (ink[i] && !seen[i]) tried.add(key);
    start(i);
  };
  for (let x = 0; x < w; x++) edge(x), edge(n - w + x);
  for (let y = 0; y < h; y++) edge(y * w), edge(y * w + w - 1);
  if (!any) return null;
  // the sky between two legs: cut off from the edge, but the same colour and right beside another piece of background
  const parts = [], all = new Uint8Array(n);
  const mean = (cells) => [0, 1, 2].map((q) => cells.reduce((a, c) => a + data[c * 4 + q], 0) / cells.length);
  for (let i = 0; i < n; i++) if (ink[i] && !all[i]) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    parts.push(region(i, (j) => ink[j] && bg[j] === bg[i] && diff(j, r, g, b) < 110, w, h, all));
  }
  const backs = parts.filter((p) => bg[p[0]] && p.length > 60).map(mean);
  for (const p of parts) {
    if (bg[p[0]] || p.length < 12) continue;
    const m = mean(p);
    if (!backs.some((b) => Math.abs(b[0] - m[0]) + Math.abs(b[1] - m[1]) + Math.abs(b[2] - m[2]) < 45)) continue;
    let touch = 0;
    for (const c of p) {
      const x = c % w;
      if ((x > 1 && bg[c - 2]) || (x < w - 2 && bg[c + 2]) || bg[c - 2 * w] || bg[c + 2 * w]) touch++;
    }
    if (touch > 4) for (const c of p) bg[c] = 2;
  }
  // the soft rim between two colours belongs to neither: give it to the background when it looks half like it
  for (let k = 0; k < 2; k++) {
    const add = [];
    for (let i = 0; i < n; i++) {
      if (!ink[i] || bg[i]) continue;
      let near = false;
      around(i, w, h, (j) => (near ||= bg[j] && diff(i, data[j * 4], data[j * 4 + 1], data[j * 4 + 2]) < 190), true);
      if (near) add.push(i);
    }
    // only thin rims: a cell deep inside a figure is not next to the background anyway
    for (const i of add) bg[i] = 1;
  }
  for (let i = 0; i < n; i++) if (bg[i]) bg[i] = 1;
  return bg;
}

// what is inside a thing's outline too: everything the outside cannot reach. Works in the thing's box with a rim of 1
function silhouette(label, id, box, w) {
  const bw = box.x1 - box.x0 + 3, bh = box.y1 - box.y0 + 3, out = new Uint8Array(bw * bh), sil = new Uint8Array(bw * bh);
  const own = (i) => {
    const x = (i % bw) - 1 + box.x0, y = ((i / bw) | 0) - 1 + box.y0;
    return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1 && label[y * w + x] === id;
  };
  const q = [0];
  out[0] = 1;
  while (q.length) {
    const i = q.pop();
    around(i, bw, bh, (j) => {
      if (!out[j] && !own(j)) {
        out[j] = 1;
        q.push(j);
      }
    }, true);
  }
  for (let i = 0; i < out.length; i++) sil[i] = out[i] ? 0 : 1;
  return { sil, bw, bh };
}

function hullOf(sil, bw, bh) {
  const pts = [];
  for (let y = 0; y < bh; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < bw; x++) if (sil[y * bw + x]) (a < 0 && (a = x), (b = x));
    if (a >= 0) pts.push([a, y], [b + 1, y], [a, y + 1], [b + 1, y + 1]);
  }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  const hull = [...half(pts), ...half([...pts].reverse())];
  // enough points for rolling, few enough to be quick
  const step = Math.max(1, hull.length / 28);
  const few = [];
  for (let k = 0; k < hull.length; k += step) few.push(hull[Math.floor(k)]);
  return few;
}

// two alike small round spots next to each other in the upper part: the child has drawn the eyes already
// (least: how big at least, glitter and fur are full of small spots)
function drawnEyes(data, sil, bw, bh, box, w, ink, least) {
  const total = sil.reduce((a, v) => a + v, 0), sw = box.x1 - box.x0 + 1, sh = box.y1 - box.y0 + 1;
  if (total < 250) return null;
  const d = distance(sil, bw, bh), seen = new Uint8Array(bw * bh), spots = [];
  const cell = (i) => ((i / bw) | 0) * w - w + box.y0 * w + (i % bw) - 1 + box.x0;
  for (let i = 0; i < sil.length; i++) {
    if (!sil[i] || seen[i] || ((i / bw) | 0) > 1 + sh * 0.7) continue;
    const c = cell(i);
    if (!ink[c]) continue;
    const [r, g, b] = [data[c * 4], data[c * 4 + 1], data[c * 4 + 2]];
    const same = (j) => sil[j] && ink[cell(j)] && Math.abs(data[cell(j) * 4] - r) + Math.abs(data[cell(j) * 4 + 1] - g) + Math.abs(data[cell(j) * 4 + 2] - b) < 120;
    const cells = region(i, same, bw, bh, seen);
    if (cells.length < 5 || cells.length > total * 0.07) continue;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (const j of cells) {
      const x = j % bw, y = (j / bw) | 0;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const a = x1 - x0 + 1, e = y1 - y0 + 1, size = Math.max(a, e);
    if (a / e > 2 || e / a > 2 || cells.length < a * e * 0.3 || size > sw * 0.34 || size < sw * least) continue;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (d[Math.round(cy) * bw + Math.round(cx)] < size * 0.55 + 1) continue; // sticks out: an ear or a leg
    spots.push({ x: cx, y: cy, size });
  }
  // a pupil inside a ring is one eye
  const eyes = spots.filter((s) => !spots.some((o) => o !== s && o.size > s.size && Math.hypot(o.x - s.x, o.y - s.y) < o.size * 0.4));
  if (eyes.length < 2 || eyes.length > 9) return null;
  let best = null, score = 0;
  for (const a of eyes)
    for (const b of eyes) {
      const dx = b.x - a.x, size = Math.max(a.size, b.size);
      if (dx < size * 1.05 || dx > sw * 0.62 || Math.abs(a.y - b.y) > dx * 0.4 || size > 2.1 * Math.min(a.size, b.size)) continue;
      const middle = Math.abs((a.x + b.x) / 2 - bw / 2) / sw, high = 1 - (a.y + b.y) / 2 / bh;
      const s = high * 1.3 + 0.8 - middle + Math.min(1, (size * 8) / sw) * 0.4;
      if (s > score) {
        score = s;
        best = [a, b];
      }
    }
  // more of them in the same row are spots or windows, not eyes
  if (best && eyes.some((o) => !best.includes(o) && Math.abs(o.y - (best[0].y + best[1].y) / 2) < Math.max(best[0].size, best[1].size) * 1.4 && o.size > best[0].size * 0.5)) return null;
  return best && best.map((e) => [e.x - 1 + box.x0 + 0.5, e.y - 1 + box.y0 + 0.5, e.size / 2]);
}

const cxOf = (eyes) => eyes.reduce((a, e) => a + e[0], 0) / eyes.length;
function study(id, data, label, ink, box, w, marks) {
  const t = { ...box, eyes: [], drawn: false, face: true, legs: true, facing: 0 };
  const sw = t.x1 - t.x0 + 1, sh = t.y1 - t.y0 + 1;
  const { sil, bw, bh } = silhouette(label, id, box, w);
  const inside = (x, y) => x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1 && sil[(Math.round(y) - t.y0 + 1) * bw + Math.round(x) - t.x0 + 1];
  t.hull = hullOf(sil, bw, bh).map(([x, y]) => [x - 1 + t.x0, y - 1 + t.y0]);
  // the colour of its feet and hands: the average of the ink, colourful cells count more
  let R = 0, G = 0, B = 0, N = 0;
  for (let y = t.y0; y <= t.y1; y++)
    for (let x = t.x0; x <= t.x1; x++) {
      const i = y * w + x;
      if (label[i] !== id || !ink[i]) continue;
      const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]], k = 1 + (Math.max(r, g, b) - Math.min(r, g, b)) / 16;
      R += r * k;
      G += g * k;
      B += b * k;
      N += k;
    }
  t.colour = N ? [R / N, G / N, B / N].map(Math.round) : [120, 120, 120];

  // eyes: known ones, a stamp with its own face, drawn ones, else where there is most room near the top
  const known = marks.eyes.filter(([x, y]) => inside(x, y));
  const stamp = marks.stamps.filter(([x, y]) => inside(x, y)).sort((a, b) => b[2] - a[2])[0];
  const big = stamp && (stamp[2] * 0.8) ** 2 > sw * sh * 0.4;
  if (big && stamp[4]) t.legs = false;
  const cx = (t.x0 + t.x1 + 1) / 2;
  if (big && stamp[3]) t.face = false;
  else if (known.length) {
    t.eyes = known;
    t.drawn = true;
  } else {
    const drawn = drawnEyes(data, sil, bw, bh, box, w, ink, (marks.glitter || []).filter(([x, y]) => inside(x, y)).length > 2 ? 0.13 : 0.035);
    if (drawn) {
      t.eyes = drawn;
      t.drawn = true;
    } else {
      const d = distance(sil, bw, bh);
      let max = 0;
      for (const v of d) max = Math.max(max, v);
      let best = -1, at = 0;
      for (let i = 0; i < d.length; i++) {
        if (d[i] < Math.max(0.8, max * 0.4)) continue;
        const x = i % bw, y = (i / bw) | 0;
        const s = Math.min(1, d[i] / Math.max(max, 1)) * 0.9 + (1 - y / bh) * 1.25 - (Math.abs(x - bw / 2) / bw) * 0.35;
        if (s > best) {
          best = s;
          at = i;
        }
      }
      const x = (at % bw) - 1 + t.x0 + 0.5, y = ((at / bw) | 0) - 1 + t.y0 + 0.5;
      const r = Math.max(d[at] * 0.42, 0.075 * Math.sqrt(sw * sh), 0.035 * Math.max(sw, sh), 1);
      t.eyes = [[x - r * 1.04, y, r], [x + r * 1.04, y, r]];
    }
  }
  // a smile only where there is a body below the eyes
  t.mouth = !t.drawn && t.eyes.length === 2 && !!inside(cxOf(t.eyes), t.eyes[0][1] + t.eyes[0][2] * 1.6) && !!inside(cxOf(t.eyes), t.eyes[0][1] + t.eyes[0][2] * 2.2);
  if (t.eyes.length) {
    const off = (t.eyes.reduce((a, e) => a + e[0], 0) / t.eyes.length - cx) / sw;
    if (Math.abs(off) > (t.eyes.length === 1 ? 0.08 : 0.2)) t.facing = Math.sign(off);
  }

  // feet: the lowest cells to the left and to the right of the middle; hands: the outermost cells at half height
  const low = (from, to) => {
    let bx = cx, by = -1;
    for (let x = Math.max(t.x0, Math.floor(from)); x <= Math.min(t.x1, to); x++)
      for (let y = t.y1; y > by; y--) if (inside(x, y)) {
        by = y;
        bx = x;
        break;
      }
    return by < 0 ? null : [bx + 0.5, by + 1];
  };
  const spread = sw * 0.24;
  const mid = low(cx - sw * 0.12, cx + sw * 0.12) || low(t.x0, t.x1);
  t.feet = [low(cx - spread - sw * 0.1, cx - spread + sw * 0.1) || mid, low(cx + spread - sw * 0.1, cx + spread + sw * 0.1) || mid];
  t.hands = [];
  for (const side of [-1, 1]) {
    let b = null;
    for (let y = Math.floor(t.y0 + sh * 0.42); y <= t.y0 + sh * 0.62; y++)
      for (let x = side < 0 ? t.x0 : t.x1; side < 0 ? x <= t.x1 : x >= t.x0; x -= side)
        if (inside(x, y)) {
          if (!b || (x - b[0]) * side > 0) b = [x + 0.5, y + 0.5];
          break;
        }
    t.hands.push(b || [cx + side * sw * 0.4, (t.y0 + t.y1) / 2]);
  }
  t.top = [cx, t.y0];
  const eyeX = t.eyes.length ? t.eyes.reduce((a, e) => a + e[0], 0) / t.eyes.length : cx;
  for (let y = t.y0; y <= t.y1; y++) if (inside(eyeX, y)) {
    t.top = [eyeX, y];
    break;
  }
  return t;
}

export function find(data, w, h, marks = { eyes: [], stamps: [] }) {
  const n = w * h, ink = new Uint8Array(n);
  let count = 0;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] > INK) (ink[i] = 1), count++;
  const label = new Int16Array(n);
  if (count < 3) return { kind: 'empty', label, bg: null, things: [] };

  let bg = background(data, ink, w, h);
  let fg = ink;
  if (bg) {
    fg = new Uint8Array(n);
    let left = 0;
    for (let i = 0; i < n; i++) if (ink[i] && !bg[i]) (fg[i] = 1), left++;
    // a figure must be more than crumbs
    const seen = new Uint8Array(n);
    let biggest = 0;
    for (let i = 0; i < n; i++) {
      if (!fg[i] || seen[i]) continue;
      const cells = region(i, (j) => fg[j], w, h, seen);
      if (cells.length < 14) for (const c of cells) (fg[c] = 0), (bg[c] = 1), left--;
      else biggest = Math.max(biggest, cells.length);
    }
    if (biggest < 40) {
      bg = null;
      fg = ink;
    }
  }
  if (!bg && count > n * 0.6) return { kind: 'page', label, bg: null, things: [] };

  // ink that touches (or almost) is one part
  const near = new Uint8Array(n);
  let edge = [];
  for (let i = 0; i < n; i++) if (fg[i]) (near[i] = 1), edge.push(i);
  for (let k = 0; k < 2; k++) {
    const next = [];
    for (const i of edge) around(i, w, h, (j) => {
      if (!near[j] && !(bg && bg[j] && k)) (near[j] = 1), next.push(j);
    });
    edge = next;
  }
  const part = new Int32Array(n), seen = new Uint8Array(n);
  let parts = [null];
  for (let i = 0; i < n; i++) {
    if (!near[i] || seen[i]) continue;
    const id = parts.length, p = { area: 0, x0: w, y0: h, x1: 0, y1: 0, id };
    for (const c of region(i, (j) => near[j], w, h, seen)) {
      part[c] = id;
      if (!fg[c]) continue;
      const x = c % w, y = (c / w) | 0;
      p.area++;
      p.x0 = Math.min(p.x0, x);
      p.x1 = Math.max(p.x1, x);
      p.y0 = Math.min(p.y0, y);
      p.y1 = Math.max(p.y1, y);
    }
    parts.push(p);
  }
  // union-find over the parts
  const up = parts.map((_, i) => i);
  const root = (i) => (up[i] === i ? i : (up[i] = root(up[i])));
  const join = (a, b) => {
    a = root(a);
    b = root(b);
    if (a === b) return;
    const [p, q] = [parts[a], parts[b]];
    up[b] = a;
    p.area += q.area;
    p.x0 = Math.min(p.x0, q.x0);
    p.y0 = Math.min(p.y0, q.y0);
    p.x1 = Math.max(p.x1, q.x1);
    p.y1 = Math.max(p.y1, q.y1);
  };
  const roots = () => parts.filter((p, i) => i && up[i] === i);
  const size = (p) => (p.x1 - p.x0 + 3) * (p.y1 - p.y0 + 3);
  // eyes, buttons, windows: whatever is inside the outline of something belongs to it
  for (const p of roots().sort((a, b) => size(b) - size(a))) {
    if (up[p.id] !== p.id || size(p) < 60) continue;
    const { sil, bw } = silhouette(part, p.id, p, w);
    for (const q of roots()) {
      if (q === p || q.x0 < p.x0 || q.x1 > p.x1 || q.y0 < p.y0 || q.y1 > p.y1) continue;
      let hit = false;
      for (let y = q.y0; y <= q.y1 && !hit; y++) for (let x = q.x0; x <= q.x1; x++) if (part[y * w + x] === q.id && fg[y * w + x]) {
        hit = !!sil[(y - p.y0 + 1) * bw + x - p.x0 + 1];
        break;
      }
      if (hit) join(p.id, q.id);
    }
  }
  // small things right beside a big one (hair, a hat, a balloon's string) go along with it: gaps from waves that spread from every part
  const from = new Int32Array(n), steps = new Int16Array(n), gaps = new Map();
  edge = [];
  for (let i = 0; i < n; i++) if (part[i]) (from[i] = part[i]), edge.push(i);
  for (let k = 1; k <= 40; k++) {
    const next = [];
    for (const i of edge) around(i, w, h, (j) => {
      if (!from[j]) {
        from[j] = from[i];
        steps[j] = k;
        next.push(j);
      } else if (root(from[j]) !== root(from[i])) {
        const a = Math.min(from[i], from[j]), b = Math.max(from[i], from[j]), g = steps[i] + steps[j], key = a * 65536 + b;
        if (!(gaps.get(key) <= g)) gaps.set(key, g);
      }
    }, true);
    edge = next;
  }
  const links = [...gaps].map(([key, g]) => [Math.floor(key / 65536), key % 65536, g]).sort((a, b) => a[2] - b[2]);
  for (const [a, b, g] of links) {
    const [p, q] = [parts[root(a)], parts[root(b)]];
    if (p === q) continue;
    const small = Math.min(size(p), size(q)) / Math.max(size(p), size(q));
    if (g <= 2 || (small < 0.12 && g <= 8) || (small < 0.03 && g <= 12)) join(size(p) > size(q) ? a : b, size(p) > size(q) ? b : a);
  }
  // too many: the biggest come alive, the rest stays on the paper (falling snow, a starry sky)
  let list = roots().filter((p) => p.area >= 3 || roots().length === 1).sort((a, b) => size(b) - size(a));
  if (!list.length) list = roots().sort((a, b) => b.area - a.area).slice(0, 1);
  list = list.slice(0, MAX_THINGS);
  const id = new Map(list.map((p, k) => [p.id, k + 1]));
  for (let i = 0; i < n; i++) if (part[i] && fg[i]) label[i] = id.get(root(part[i])) || 0;
  const things = list.map((p, k) => ({ ...study(k + 1, data, label, ink, { x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1 }, w, marks), area: p.area }));
  return { kind: 'things', label, bg, things };
}
