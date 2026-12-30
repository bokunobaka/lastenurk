// The paint bucket: which part of the paper gets the paint. Works on a half-size copy of the picture (RGBA) and gives a mask of the same size.
// Small gaps in a child's outline (and the grain of the crayon) do not let the paint out.
const GAP = 4; // half the widest gap that still holds, in cells
const INK = 70; // alpha from which a cell is a line

// distance (in steps, 8 neighbours) from every open cell to the nearest closed one; outside the paper counts as open
function depth(open, w, h, max) {
  const d = new Uint8Array(w * h).fill(max);
  for (let i = 0; i < d.length; i++) if (!open[i]) d[i] = 0;
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (!d[i]) continue;
      let m = d[i];
      if (x) m = Math.min(m, d[i - 1] + 1);
      if (y) m = Math.min(m, d[i - w] + 1, x ? d[i - w - 1] + 1 : 255, x < w - 1 ? d[i - w + 1] + 1 : 255);
      d[i] = m;
    }
  for (let y = h - 1, i = w * h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--, i--) {
      if (!d[i]) continue;
      let m = d[i];
      if (x < w - 1) m = Math.min(m, d[i + 1] + 1);
      if (y < h - 1) m = Math.min(m, d[i + w] + 1, x < w - 1 ? d[i + w + 1] + 1 : 255, x ? d[i + w - 1] + 1 : 255);
      d[i] = m;
    }
  return d;
}

// `list` collects the cells that were reached
function flood(from, ok, w, h, out, list = null) {
  const q = [from];
  out[from] = 1;
  let n = 0;
  while (q.length) {
    const i = q.pop(), x = i % w;
    n++;
    if (list) list.push(i);
    for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
      if (j >= 0 && j < w * h && !out[j] && ok(j)) {
        out[j] = 1;
        q.push(j);
      }
  }
  return n;
}

// one ring of cells more; `ok` says where it may go
function grow(mask, w, h, steps, ok = () => true) {
  let edge = [];
  for (let i = 0; i < mask.length; i++) if (mask[i]) edge.push(i);
  for (let s = 0; s < steps; s++) {
    const next = [];
    for (const i of edge) {
      const x = i % w;
      for (let dy = -w; dy <= w; dy += w)
        for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy + dx;
          if (j < 0 || j >= mask.length || mask[j] || x + dx < 0 || x + dx >= w || !ok(j)) continue;
          mask[j] = 1;
          next.push(j);
        }
    }
    edge = next;
  }
}

// { mask, under } under = the start was bare paper, so the paint goes below the lines; else it covers the old colour
export function fillMask(data, w, h, sx, sy) {
  sx = Math.max(0, Math.min(w - 1, Math.round(sx)));
  sy = Math.max(0, Math.min(h - 1, Math.round(sy)));
  const seed = sy * w + sx, n = w * h;
  const under = data[seed * 4 + 3] < INK;
  const mask = new Uint8Array(n);
  if (!under) {
    const [r, g, b] = [data[seed * 4], data[seed * 4 + 1], data[seed * 4 + 2]];
    const near = (i, tol) => data[i * 4 + 3] >= INK && Math.abs(data[i * 4] - r) + Math.abs(data[i * 4 + 1] - g) + Math.abs(data[i * 4 + 2] - b) < tol;
    // glitter and fur have many shades: when next to nothing is found, look less closely
    for (const tol of [70, 170, 330]) {
      mask.fill(0);
      if (flood(seed, (i) => near(i, tol), w, h, mask) > 500) break;
    }
    grow(mask, w, h, 1);
    return { mask, under };
  }
  const open = new Uint8Array(n);
  for (let i = 0; i < n; i++) open[i] = data[i * 4 + 3] < INK ? 1 : 0;
  const d = depth(open, w, h, GAP + 1);
  // from the tapped cell to the nearest one with room around it
  let core = -1;
  const seen = new Uint8Array(n);
  let ring = [seed];
  seen[seed] = 1;
  for (let s = 0; s < 14 && core < 0 && ring.length; s++) {
    const next = [];
    for (const i of ring) {
      if (d[i] > GAP) {
        core = i;
        break;
      }
      const x = i % w;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < n && !seen[j] && open[j]) {
          seen[j] = 1;
          next.push(j);
        }
    }
    ring = next;
  }
  if (core < 0) flood(seed, (i) => open[i], w, h, mask); // a narrow place: no gap closing
  else {
    flood(core, (i) => d[i] > GAP, w, h, mask);
    grow(mask, w, h, GAP, (i) => open[i]);
    // sharp corners are still bare: small leftovers next to the paint are painted as well, big ones are the outside
    const rest = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (mask[i] || !open[i] || rest[i]) continue;
      const x = i % w;
      if (!((x && mask[i - 1] === 1) || (x < w - 1 && mask[i + 1] === 1) || mask[i - w] === 1 || mask[i + w] === 1)) continue;
      const part = [];
      const size = flood(i, (j) => open[j] && !mask[j], w, h, rest, part);
      if (size < 260) for (const j of part) mask[j] = 1;
    }
  }
  grow(mask, w, h, 2); // a little under the lines, so no pale seam is left
  return { mask, under };
}
