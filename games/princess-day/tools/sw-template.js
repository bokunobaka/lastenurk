// Service worker for Princess Day. The build fills in the version and file list below:
// every file is cached on first load, so the whole game then works offline.
const CACHE = 'princess-day-%%VERSION%%';
const FILES = %%FILES%%;

self.addEventListener('install', (e) => {
  // cache each file on its own so one failed download never blocks the install;
  // anything missed is cached the first time the game asks for it
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(FILES.map((f) => c.add(f))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // pages: the network first (so updates arrive), the cached copy when offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match("./index.html", { ignoreVary: true })));
    return;
  }
  // everything else: the cached copy first
  e.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
      (hit) =>
        (hit && part(req, hit)) ||
        fetch(req).then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
    )
  );
});

// iPads ask for sound in pieces (a Range header) and do not play it when the whole file comes back instead
function part(req, hit) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m) return hit;
  return hit.arrayBuffer().then((buf) => {
    const from = Number(m[1]);
    const to = Math.min(m[2] ? Number(m[2]) : Infinity, buf.byteLength - 1);
    const headers = new Headers(hit.headers);
    if (from > to) {
      headers.set('Content-Range', `bytes */${buf.byteLength}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${from}-${to}/${buf.byteLength}`);
    headers.set('Content-Length', String(to - from + 1));
    return new Response(buf.slice(from, to + 1), { status: 206, statusText: 'Partial Content', headers });
  });
}
