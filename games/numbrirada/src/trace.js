// Following a finger along one stroke. No DOM here, so npm run check can trace every letter too.
//
// The ink never goes where the finger goes, only along the stroke: the finger pulls the pen (the start dot)
// forward along the path as long as it stays near it. Backwards does nothing, wandering a little off the
// path just holds the pen, and going far off lets go of it (no penalty): touch the pen again to go on.
// All distances are in letter-box units (src/letters.js); the game turns its finger sizes into those.

export const AHEAD = 26; // how far ahead along the stroke the finger may be matched (so it cannot jump across)

// the point at distance s along a stroke
export function pointAt(st, s) {
  const { pts, cum } = st;
  if (s <= 0) return pts[0];
  if (s >= st.len) return pts.at(-1);
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid;
    else hi = mid;
  }
  const k = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * k, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * k];
}

// the direction of the stroke at distance s (a unit vector)
export function directionAt(st, s) {
  const a = pointAt(st, Math.max(0, s - 2)), b = pointAt(st, Math.min(st.len, s + 2));
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
}

// the nearest point to q on the stroke between distances s0 and s1: { s, d }
export function nearest(st, q, s0 = 0, s1 = st.len) {
  const { pts, cum } = st;
  let best = { s: s0, d: Infinity };
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] < s0 || cum[i - 1] > s1) continue;
    const a = pts[i - 1], b = pts[i];
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const l2 = vx * vx + vy * vy || 1;
    let k = ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / l2;
    k = Math.max(0, Math.min(1, k));
    let s = cum[i - 1] + (cum[i] - cum[i - 1]) * k;
    s = Math.max(s0, Math.min(s1, s));
    const p = pointAt(st, s);
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < best.d) best = { s, d };
  }
  return best;
}

// A tracker for one stroke. opts: { tol, far, grab, endR?, endAt? } in box units:
//   tol   the finger within this of the path pulls the pen along
//   far   further than this from the path lets go of the pen
//   grab  how near the pen (or a dot) the finger must come to take hold of it
export function tracker(st, opts) {
  const T = {
    st,
    p: 0, // how far along the stroke the ink has got
    on: false, // the finger holds the pen
    done: false,
    slips: 0, // times the finger went far off while holding the pen
    opts,
    pen: () => pointAt(st, T.p),
    // the finger touches the screen at q: 'dot' (a dot stroke is done), 'grab', or 'miss'
    down(q) {
      if (T.done) return 'miss';
      const pen = T.pen();
      const near = Math.hypot(q[0] - pen[0], q[1] - pen[1]) <= opts.grab;
      if (st.dot) {
        if (!near) return 'miss';
        T.p = st.len;
        T.done = true;
        return 'dot';
      }
      if (!near) return 'miss';
      T.on = true;
      return 'grab';
    },
    // the finger moved to q (call it often: every few units): 'move' (the ink grew), 'hold', 'lost',
    // 'grab' (slid onto the pen again), 'done', or 'idle' (not holding the pen)
    move(q) {
      if (T.done) return 'idle';
      if (!T.on) {
        // sliding onto the pen takes hold of it again
        const pen = T.pen();
        if (Math.hypot(q[0] - pen[0], q[1] - pen[1]) > opts.grab * 0.8) return 'idle';
        if (st.dot) return T.down(q);
        T.on = true;
        return 'grab';
      }
      const n = nearest(st, q, Math.max(0, T.p - 4), Math.min(st.len, T.p + AHEAD));
      if (n.d > opts.far) {
        T.on = false;
        T.slips++;
        return 'lost';
      }
      // at the end: the finger reaches the stroke's end (the star) once most of it is inked
      // (opts.endR / opts.endAt: a dot-to-dot line ends once the finger reaches the next dot, past endAt of it)
      const end = st.pts.at(-1);
      const atEnd = T.p >= st.len * (opts.endAt ?? 0.75) && Math.hypot(q[0] - end[0], q[1] - end[1]) <= (opts.endR ?? opts.tol * 0.8);
      if (!atEnd && (n.d > opts.tol || n.s <= T.p)) return 'hold';
      T.p = Math.max(T.p, n.s);
      if (atEnd || T.p >= st.len - Math.min(5, st.len * 0.06)) {
        T.p = st.len;
        T.done = true;
        T.on = false;
        return 'done';
      }
      return 'move';
    },
    up() {
      T.on = false;
    },
  };
  return T;
}

// feeds the finger's way from a to b to the tracker in small steps; returns the last result that mattered
export function moveAlong(T, a, b, step = 2) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  let out = 'idle';
  for (let i = 1; i <= n; i++) {
    const r = T.move([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
    if (r !== 'idle' && r !== 'hold') out = r;
    if (r === 'done' || r === 'lost') break;
  }
  return out;
}
