// Every letter and digit as strokes, in the order a child writes them. One string per stroke, in a box
// 100 wide and 130 tall (x right, y down):
//
//     y  20  top of capitals, digits and tall small letters (b d f h k l t)
//     y  60  top of the other small letters (the middle line)
//     y 100  the line letters sit on
//     y 128  bottom of g j p q y
//     y 2–14 accents over capitals (Õ Ä Ö Ü Š Ž), y 40–52 over small letters
//
// A stroke is a little path, drawn from its first point (where the green start dot is) to its end:
//   M x y                  start here
//   L x y                  a straight line to x y
//   Q cx cy x y            a curve (one pull point)
//   C c1x c1y c2x c2y x y  a curve (two pull points)
//   A cx cy rx ry from to  a round piece of an ellipse around cx cy, from angle `from` to `to` in degrees
//                          (0 = right, 90 = down, -90 = up); to < from goes anticlockwise, like O.
// A very short stroke (under 6 long) is a dot: touching it is enough.
// npm run check makes sure every letter a level uses is here, inside the box, and can be traced.

export const BOX = { w: 100, h: 130 };
export const LINES = { top: 20, mid: 60, base: 100, desc: 128 };

// bits that several letters share
const O_BIG = 'A 50 60 31 40 -90 -450';
const U_BIG = 'M26 20 L26 70 C26 108 74 108 74 70 L74 20';
const BOWL = 'A 47 80 22 20 -20 -380'; // the round part of a, d, g, q: from the top right, anticlockwise
const BOWL_R = 'A 50 80 20 20 180 540'; // the round part of b and p: from the stem, clockwise
const O_SMALL = 'A 50 80 22 20 -90 -450';
const U_SMALL = 'M30 60 L30 82 C30 104 70 104 70 82';
const TILDE = (y) => `M30 ${y + 4} C36 ${y - 6} 44 ${y - 4} 50 ${y + 1} C56 ${y + 6} 64 ${y + 8} 70 ${y - 2}`;
const DOT = (x, y) => `M${x} ${y} L${x} ${y + 3}`;
const HACEK = (y) => `M37 ${y} L50 ${y + 9} L63 ${y}`;

export const LETTERS = {
  // ---------- capitals ----------
  A: ['M50 20 L22 100', 'M50 20 L78 100', 'M34 70 L66 70'],
  B: ['M30 20 L30 100', 'M30 20 L52 20 C74 20 74 58 52 58 L30 58', 'M30 58 L56 58 C82 58 82 100 56 100 L30 100'],
  C: ['A 53 60 30 40 -45 -315'],
  D: ['M28 20 L28 100', 'M28 20 L42 20 C90 20 90 100 42 100 L28 100'],
  E: ['M30 20 L30 100', 'M30 20 L72 20', 'M30 60 L64 60', 'M30 100 L72 100'],
  F: ['M30 20 L30 100', 'M30 20 L72 20', 'M30 60 L64 60'],
  G: ['A 52 60 30 40 -45 -360', 'M60 60 L82 60'],
  H: ['M26 20 L26 100', 'M74 20 L74 100', 'M26 60 L74 60'],
  I: ['M50 20 L50 100'],
  J: ['M62 20 L62 76 C62 106 26 106 24 80'],
  K: ['M30 20 L30 100', 'M72 20 L30 64', 'M44 50 L74 100'],
  L: ['M32 20 L32 100 L72 100'],
  M: ['M22 20 L22 100', 'M22 20 L50 72 L78 20', 'M78 20 L78 100'],
  N: ['M26 20 L26 100', 'M26 20 L74 100', 'M74 20 L74 100'],
  O: [O_BIG],
  P: ['M30 20 L30 100', 'M30 20 L52 20 C78 20 78 62 52 62 L30 62'],
  Q: [O_BIG, 'M56 76 L82 106'],
  R: ['M30 20 L30 100', 'M30 20 L52 20 C76 20 76 60 52 60 L30 60', 'M48 60 L76 100'],
  S: ['M74 32 C68 16 30 14 28 38 C26 58 74 56 74 78 C74 104 30 104 24 86'],
  T: ['M24 20 L76 20', 'M50 20 L50 100'],
  U: [U_BIG],
  V: ['M24 20 L50 100 L76 20'],
  W: ['M16 20 L32 100 L50 44 L68 100 L84 20'],
  X: ['M26 20 L74 100', 'M74 20 L26 100'],
  Y: ['M26 20 L50 60', 'M74 20 L50 60', 'M50 60 L50 100'],
  Z: ['M26 20 L74 20 L26 100 L74 100'],
  Š: ['M74 32 C68 16 30 14 28 38 C26 58 74 56 74 78 C74 104 30 104 24 86', HACEK(3)],
  Ž: ['M26 20 L74 20 L26 100 L74 100', HACEK(3)],
  Õ: [O_BIG, TILDE(6)],
  Ä: ['M50 20 L22 100', 'M50 20 L78 100', 'M34 70 L66 70', DOT(34, 6), DOT(66, 6)],
  Ö: [O_BIG, DOT(37, 6), DOT(63, 6)],
  Ü: [U_BIG, DOT(37, 6), DOT(63, 6)],

  // ---------- small letters ----------
  a: [BOWL, 'M69 60 L69 100'],
  b: ['M30 20 L30 100', BOWL_R],
  c: ['A 52 80 22 20 -40 -320'],
  d: [BOWL, 'M69 20 L69 100'],
  e: ['M28 80 L72 80 C72 56 28 56 28 80 C28 104 62 104 70 94'],
  f: ['M66 26 C60 16 40 16 40 36 L40 100', 'M26 60 L60 60'],
  g: [BOWL, 'M69 60 L69 114 C69 132 34 132 30 116'],
  h: ['M30 20 L30 100', 'M30 78 C30 52 70 52 70 76 L70 100'],
  i: ['M50 60 L50 100', DOT(50, 42)],
  j: ['M58 60 L58 114 C58 132 30 132 26 116', DOT(58, 42)],
  k: ['M32 20 L32 100', 'M66 60 L32 84', 'M44 76 L68 100'],
  l: ['M50 20 L50 100'],
  m: ['M22 60 L22 100', 'M22 76 C22 54 50 54 50 72 L50 100', 'M50 72 C50 54 78 54 78 72 L78 100'],
  n: ['M30 60 L30 100', 'M30 78 C30 52 70 52 70 76 L70 100'],
  o: [O_SMALL],
  p: ['M30 60 L30 128', BOWL_R],
  q: [BOWL, 'M69 60 L69 128'],
  r: ['M36 60 L36 100', 'M36 80 C36 60 56 56 68 64'],
  s: ['M67 66 C62 58 36 58 34 69 C32 80 66 78 66 90 C66 104 34 104 30 94'],
  t: ['M46 26 L46 90 Q46 100 62 98', 'M30 60 L64 60'],
  u: [U_SMALL, 'M70 60 L70 100'],
  v: ['M28 60 L50 100 L72 60'],
  w: ['M18 60 L34 100 L50 68 L66 100 L82 60'],
  x: ['M30 60 L70 100', 'M70 60 L30 100'],
  y: ['M28 60 L50 100', 'M72 60 L50 100 L36 128'],
  z: ['M30 60 L70 60 L30 100 L70 100'],
  š: ['M67 66 C62 58 36 58 34 69 C32 80 66 78 66 90 C66 104 34 104 30 94', HACEK(41)],
  ž: ['M30 60 L70 60 L30 100 L70 100', HACEK(41)],
  õ: [O_SMALL, TILDE(44)],
  ä: [BOWL, 'M69 60 L69 100', DOT(38, 44), DOT(60, 44)],
  ö: [O_SMALL, DOT(40, 44), DOT(60, 44)],
  ü: [U_SMALL, 'M70 60 L70 100', DOT(40, 44), DOT(60, 44)],

  // ---------- digits ----------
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
  const pts = parseStroke(d);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum.at(-1);
  return { d, pts, cum, len, dot: len < 6 };
}

const cache = new Map();
// the strokes of a letter or digit, ready for tracing (null if there is no such letter)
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
