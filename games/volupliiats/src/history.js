// Undo and redo. The paper is cut into square tiles; before a tile is painted for the first time in a step, a copy of it is put aside.
// So a small line costs a few tiles, not a whole picture. Both the number of steps and the memory have a limit (iPads close greedy pages).
// Knows nothing of canvases: `copy`, `paste` and `free` are given from outside, which lets tools/check.mjs test it in Node.
export const TILE = 256;
export const MAX_STEPS = 30;
export const MAX_BYTES = 80 * 1024 * 1024;
const TILE_BYTES = TILE * TILE * 4;

export class History {
  constructor(W, H, { copy, paste, free }) {
    Object.assign(this, { W, H, copy, paste, free });
    this.nx = Math.ceil(W / TILE);
    this.ny = Math.ceil(H / TILE);
    this.used = new Uint8Array(this.nx * this.ny); // 1 = there may be ink on this tile (an empty one needs no copy)
    this.done = [];
    this.undone = [];
    this.op = null;
  }
  at(i) {
    return [(i % this.nx) * TILE, Math.floor(i / this.nx) * TILE];
  }
  begin(marks) {
    if (!this.op) this.op = { tiles: new Map(), marks };
  }
  // call this before painting inside the box
  before(x0, y0, x1, y1) {
    if (!this.op) return;
    const a = Math.max(0, Math.floor(x0 / TILE)), b = Math.min(this.nx - 1, Math.floor(x1 / TILE));
    const c = Math.max(0, Math.floor(y0 / TILE)), d = Math.min(this.ny - 1, Math.floor(y1 / TILE));
    for (let y = c; y <= d; y++)
      for (let x = a; x <= b; x++) {
        const i = y * this.nx + x;
        if (this.op.tiles.has(i)) continue;
        this.op.tiles.set(i, this.used[i] ? this.copy(...this.at(i)) : null);
        this.used[i] = 1;
      }
  }
  // the step is ready; false = nothing was painted
  commit() {
    const op = this.op;
    this.op = null;
    if (!op || !op.tiles.size) return false;
    this.drop(this.undone.splice(0));
    this.done.push(op);
    this.trim();
    return true;
  }
  // puts everything back as it was before begin()
  cancel() {
    const op = this.op;
    this.op = null;
    if (!op) return null;
    this.put(op);
    this.drop([op]);
    return op.marks;
  }
  put(op) {
    for (const [i, t] of op.tiles) {
      this.paste(t, ...this.at(i));
      this.used[i] = t ? 1 : 0;
    }
  }
  swap(from, to, marks) {
    const op = from.pop();
    if (!op) return null;
    const now = { tiles: new Map(), marks };
    for (const i of op.tiles.keys()) now.tiles.set(i, this.used[i] ? this.copy(...this.at(i)) : null);
    this.put(op);
    this.drop([op]);
    to.push(now);
    this.trim();
    return op.marks;
  }
  // both give the marks (glitter, stamps …) that belong to the picture now, or null when there is nothing to undo
  undo(marks) {
    return this.swap(this.done, this.undone, marks);
  }
  redo(marks) {
    return this.swap(this.undone, this.done, marks);
  }
  drop(ops) {
    for (const op of ops) for (const t of op.tiles.values()) if (t) this.free(t);
  }
  bytes() {
    let n = 0;
    for (const op of [...this.done, ...this.undone]) for (const t of op.tiles.values()) if (t) n += TILE_BYTES;
    return n;
  }
  trim() {
    while (this.done.length > MAX_STEPS) this.drop([this.done.shift()]);
    let n = this.bytes();
    while (n > MAX_BYTES && this.done.length + this.undone.length > 1) {
      const op = this.done.length > 1 || !this.undone.length ? this.done.shift() : this.undone.shift();
      for (const t of op.tiles.values()) if (t) n -= TILE_BYTES;
      this.drop([op]);
    }
  }
  // everything forgotten: another picture (full: it already has ink)
  reset(full = false) {
    if (this.op) this.drop([this.op]);
    this.op = null;
    this.drop(this.done.splice(0));
    this.drop(this.undone.splice(0));
    this.used.fill(full ? 1 : 0);
  }
}
