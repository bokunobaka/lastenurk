// The album on the device: IndexedDB "volupliiats". `pictures` = small facts and a thumbnail, `inks` = the ink as a PNG (only read when a picture is opened).
// When the database cannot be used (private window, blocked) the album lives in memory until the page is closed; drawing never notices.
const NAME = 'volupliiats';
let db = null;
const memory = { pictures: new Map(), inks: new Map() };
export const state = { lasting: true, full: false }; // for the notice to the grown-up

function open() {
  return (db ??= new Promise((done) => {
    const fail = () => {
      state.lasting = false;
      done(null);
    };
    try {
      if (new URLSearchParams(location.search).has('nostore')) return fail(); // dev
      const r = indexedDB.open(NAME, 1);
      const late = setTimeout(fail, 4000);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('pictures', { keyPath: 'id' });
        r.result.createObjectStore('inks', { keyPath: 'id' });
      };
      r.onsuccess = () => {
        clearTimeout(late);
        r.result.onversionchange = () => r.result.close();
        r.result.onclose = () => (db = null);
        done(r.result);
      };
      r.onerror = r.onblocked = () => {
        clearTimeout(late);
        fail();
      };
    } catch {
      fail();
    }
  }));
}

async function run(stores, mode, f) {
  const base = await open();
  if (!base) return f(null);
  return new Promise((ok, no) => {
    const tx = base.transaction(stores, mode);
    const out = f(tx);
    tx.oncomplete = () => ok(out instanceof IDBRequest ? out.result : out);
    tx.onerror = tx.onabort = () => no(tx.error || new Error('storage'));
  });
}
const newest = (list) => list.sort((a, b) => b.changed - a.changed);

export async function list() {
  let kept = [];
  try {
    kept = (await run(['pictures'], 'readonly', (tx) => (tx ? tx.objectStore('pictures').getAll() : []))) || [];
  } catch {}
  return newest([...kept.filter((p) => !memory.pictures.has(p.id)), ...memory.pictures.values()]);
}
export async function get(id) {
  const meta = memory.pictures.get(id), ink = memory.inks.get(id);
  if (meta && ink) return { ...meta, png: ink.png };
  try {
    const m = await run(['pictures'], 'readonly', (tx) => (tx ? tx.objectStore('pictures').get(id) : null));
    const i = await run(['inks'], 'readonly', (tx) => (tx ? tx.objectStore('inks').get(id) : null));
    return m && i ? { ...m, png: i.png } : null;
  } catch {
    return null;
  }
}
// true = safely on the device, false = only in memory
export async function put(meta, png) {
  try {
    if (new URLSearchParams(location.search).has('fullstore')) throw new DOMException('full', 'QuotaExceededError'); // dev
    const ok = await run(['pictures', 'inks'], 'readwrite', (tx) => {
      if (!tx) return false;
      tx.objectStore('pictures').put(meta);
      tx.objectStore('inks').put({ id: meta.id, png });
      return true;
    });
    if (ok) {
      memory.pictures.delete(meta.id);
      memory.inks.delete(meta.id);
      state.full = false;
      return true;
    }
  } catch (e) {
    state.full = true;
  }
  // the last few pictures stay at hand until the page is closed
  memory.pictures.set(meta.id, meta);
  memory.inks.set(meta.id, { id: meta.id, png });
  while (memory.pictures.size > 12) {
    const old = newest([...memory.pictures.values()]).pop().id;
    memory.pictures.delete(old);
    memory.inks.delete(old);
  }
  return false;
}
export async function remove(id) {
  memory.pictures.delete(id);
  memory.inks.delete(id);
  try {
    await run(['pictures', 'inks'], 'readwrite', (tx) => {
      if (!tx) return;
      tx.objectStore('pictures').delete(id);
      tx.objectStore('inks').delete(id);
    });
  } catch {}
}
// asks the browser not to throw the album away when space runs low (no question is shown on iPads)
export const persist = () => navigator.storage?.persist?.().catch(() => {});
