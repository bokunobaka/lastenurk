// Where the cards go: the grid (columns × rows) that gives the biggest square cards in the space,
// a full last row preferred. A last row that is not full is centred. Pure, so tools/check-levels.mjs can
// test every level on a phone and a tablet.
export function bestGrid(count, W, H) {
  let best = null;
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    // the gap between cards grows with them: an eighth of a card, at least 6 px
    const size = Math.min(W / (cols + (cols - 1) / 8), H / (rows + (rows - 1) / 8));
    const empty = cols * rows - count;
    // a gap in the last row costs a little, a whole empty row is never chosen
    if (empty >= cols) continue;
    const score = size * (empty ? 0.92 : 1);
    if (!best || score > best.score) best = { cols, rows, size, score };
  }
  return best;
}

// card positions (top-left x, y and size, in px) for count cards in a W × H box, at most maxSize big
export function place(count, W, H, maxSize = 230) {
  const g = bestGrid(count, W, H);
  const size = Math.min(maxSize, g.size);
  const gap = Math.max(6, size / 8);
  const gw = g.cols * size + (g.cols - 1) * gap, gh = g.rows * size + (g.rows - 1) * gap;
  const x0 = (W - gw) / 2, y0 = (H - gh) / 2;
  const spots = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / g.cols), c = i % g.cols;
    const inRow = Math.min(g.cols, count - row * g.cols);
    spots.push({ x: x0 + ((g.cols - inRow) * (size + gap)) / 2 + c * (size + gap), y: y0 + row * (size + gap), size });
  }
  return { ...g, size, gap, spots };
}
