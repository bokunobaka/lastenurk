// Every digit as strokes, in the order a child writes them (the same as Tähejälg's, games/tahejalg/).
// One string per stroke, in a box 100 wide and 130 tall (x right, y down):
//
//     y  20  top of the digits
//     y 100  the line they sit on
//
// A stroke is a little path, drawn from its first point (where the green start dot is) to its end:
//   M x y                  start here
//   L x y                  a straight line to x y
//   Q cx cy x y            a curve (one pull point)
//   C c1x c1y c2x c2y x y  a curve (two pull points)
//   A cx cy rx ry from to  a round piece of an ellipse around cx cy, from angle `from` to `to` in degrees
//                          (0 = right, 90 = down, -90 = up); to < from goes anticlockwise, like 0.
// npm run check makes sure every digit is here, inside the box, and can be traced.

export const BOX = { w: 100, h: 130 };
export const LINES = { top: 20, mid: 60, base: 100, desc: 128 };

export const LETTERS = {
  0: ['A 50 60 25 40 -90 -450'],
  1: ['M34 38 L56 20 L56 100'],
  2: ['M28 38 C30 14 72 14 72 40 C72 60 40 76 28 100 L74 100'],
  3: ['M30 30 C40 14 72 16 70 38 C68 54 54 58 44 58 C76 58 78 100 50 100 C38 100 30 96 26 88'],
  4: ['M50 20 L26 74 L78 74', 'M64 42 L64 100'],
  5: ['M34 20 L32 56 C46 46 74 50 74 76 C74 104 38 106 28 90', 'M34 20 L70 20'],
  6: ['M68 26 C56 14 28 22 27 62 C26 104 72 104 72 76 C72 52 36 50 28 70'],
  7: ['M26 20 L74 20 L40 100'],
  8: ['M68 32 C62 16 32 16 32 36 C32 54 72 58 72 80 C72 104 28 104 28 80 C28 58 68 54 68 36'],
  9: ['A 48 42 22 22 -10 -370', 'M70 40 L70 100'],
};

// ---------- turning a stroke into points ----------
const STEP = 1.5; // the points along a stroke are this far apart (in box units)

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

// the points of one stroke, about STEP apart: [[x, y], ...]
export function parseStroke(d) {
  const tok = d.match(/[MLQCA]|-?\d*\.?\d+/g) || [];
  const pts = [];
  let cur = null;
  const add = (p) => pts.push([Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
  const line = (to) => {
    if (!cur) {
      cur = to;
      return add(to);
    }
    const n = Math.max(1, Math.ceil(Math.hypot(to[0] - cur[0], to[1] - cur[1]) / STEP));
    for (let i = 1; i <= n; i++) add([cur[0] + ((to[0] - cur[0]) * i) / n, cur[1] + ((to[1] - cur[1]) * i) / n]);
    cur = to;
  };
  const curve = (c1, c2, to) => {
    // a rough length first, then even steps along t
    let len = 0, prev = cur;
    for (let i = 1; i <= 20; i++) {
      const p = bezier(cur, c1, c2, to, i / 20);
      len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      prev = p;
    }
    const n = Math.max(2, Math.ceil(len / STEP));
    for (let i = 1; i <= n; i++) add(bezier(cur, c1, c2, to, i / n));
    cur = to;
  };
  let i = 0;
  const num = () => Number(tok[i++]);
  while (i < tok.length) {
    const c = tok[i++];
    if (c === 'M') {
      if (cur) throw new Error(`"${d}": M only at the start`);
      cur = [num(), num()];
      add(cur);
    } else if (c === 'L') line([num(), num()]);
    else if (c === 'Q') {
      const q = [num(), num()], to = [num(), num()];
      // a quadratic curve is a cubic one with its pull points 2/3 of the way to q
      curve([cur[0] + ((q[0] - cur[0]) * 2) / 3, cur[1] + ((q[1] - cur[1]) * 2) / 3], [to[0] + ((q[0] - to[0]) * 2) / 3, to[1] + ((q[1] - to[1]) * 2) / 3], to);
    } else if (c === 'C') curve([num(), num()], [num(), num()], [num(), num()]);
    else if (c === 'A') {
      const cx = num(), cy = num(), rx = num(), ry = num(), a0 = num(), a1 = num();
      const at = (a) => [cx + rx * Math.cos((a * Math.PI) / 180), cy + ry * Math.sin((a * Math.PI) / 180)];
      line(at(a0)); // from where the pen is (or start here)
      const len = (Math.abs(a1 - a0) * Math.PI * (rx + ry)) / 360;
      const n = Math.max(4, Math.ceil(len / STEP));
      for (let k = 1; k <= n; k++) add(at(a0 + ((a1 - a0) * k) / n));
      cur = at(a1);
    } else throw new Error(`"${d}": unknown "${c}"`);
  }
  if (!pts.length) throw new Error(`"${d}": empty stroke`);
  return pts;
}

// a stroke ready for tracing: its points, the distance along it to each point, its length
export function prepare(d) {
  return fromPoints(parseStroke(d), d);
}
export function fromPoints(pts, d = '') {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum.at(-1);
  return { d, pts, cum, len, dot: len < 6 };
}

// a straight stroke from a to b, as finely pointed as the parsed ones (dot-to-dot lines)
export function lineStroke(a, b) {
  return prepare(`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`);
}

const cache = new Map();
// the strokes of a digit, ready for tracing (null if there is no such digit)
export function strokesOf(ch) {
  if (!LETTERS[ch]) return null;
  if (!cache.has(ch)) cache.set(ch, LETTERS[ch].map(prepare));
  return cache.get(ch);
}

// the box around a letter's strokes
export function bboxOf(ch) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokesOf(ch))
    for (const [x, y] of s.pts) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
}

// an SVG path for a whole stroke (points joined by lines)
export const pathOf = (pts) => 'M' + pts.map((p) => `${p[0]} ${p[1]}`).join('L');
