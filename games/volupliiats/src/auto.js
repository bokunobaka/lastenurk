// Dev: the pencil draws by itself and brings the picture to life.
//   ?auto            two friends and a sun; ?auto=dot | line | scribble | several | friends | full | scene | ground | snow | brushes | stick | blank | stamps
//   &mode=swim       stays with one way of living (else all of them in turn), &stop only draws, &fast=4 hurries, &paper=sea, &start=egg
import { MODES } from './life.js';
import { BRUSHES } from './brushes.js';
import { PAPERS } from './paper.js';

const TAU = Math.PI * 2;
export const ring = (x, y, rx, ry = rx, n = 44) => Array.from({ length: n + 3 }, (_, i) => [x + Math.cos((i / n) * TAU) * rx, y + Math.sin((i / n) * TAU) * ry]);
export const path = (...pts) => pts.flatMap((p, i) => (i ? Array.from({ length: 12 }, (_, k) => [pts[i - 1][0] + ((p[0] - pts[i - 1][0]) * (k + 1)) / 12, pts[i - 1][1] + ((p[1] - pts[i - 1][1]) * (k + 1)) / 12]) : [p]));
const zig = (x0, y0, x1, y1, n) => path(...Array.from({ length: n * 2 }, (_, i) => [i % 2 ? x1 : x0, y0 + ((y1 - y0) * i) / (n * 2 - 1)]));
const wave = (x0, y, x1, a, n) => Array.from({ length: 80 }, (_, i) => [x0 + ((x1 - x0) * i) / 79, y + Math.sin((i / 79) * TAU * n) * a]);

// a step: [brush, colour, size, points] or ['fill', colour, x, y] or ['stamp', id, size, x, y]. In parts of the width and height (0 … 1000)
const flower = (x, y, c) => [['marker', 'green', 1, path([x, y], [x + 6, y + 170])], ['marker', c, 2, ring(x, y, 44)], ['marker', 'yellow', 1, ring(x, y, 10)]];
const cat = (x, y, s, c, brush = 'marker') => [
  [brush, c, 1, ring(x, y, 110 * s, 100 * s)], [brush, c, 1, path([x - 96 * s, y - 50 * s], [x - 90 * s, y - 160 * s], [x - 40 * s, y - 92 * s])], [brush, c, 1, path([x + 96 * s, y - 50 * s], [x + 90 * s, y - 160 * s], [x + 40 * s, y - 92 * s])],
  [brush, c, 1, ring(x, y + 230 * s, 90 * s, 130 * s)], [brush, c, 1, path([x - 40 * s, y + 350 * s], [x - 50 * s, y + 430 * s])], [brush, c, 1, path([x + 40 * s, y + 350 * s], [x + 50 * s, y + 430 * s])],
];
export const CASES = {
  blank: () => [],
  dot: () => [['marker', 'red', 0, [[480, 520]]]],
  line: () => [['marker', 'blue', 0, wave(180, 500, 820, 40, 2)]],
  scribble: () => [['crayon', 'purple', 0, Array.from({ length: 160 }, (_, i) => [500 + Math.sin(i * 0.31) * (120 + i), 480 + Math.cos(i * 0.47) * (90 + i * 0.9)])]],
  several: () => [...flower(150, 380, 'pink'), ['marker', 'blue', 1, ring(480, 300, 80, 70)], ['fill', 'sky', 480, 300], ['crayon', 'orange', 1, zig(660, 420, 900, 640, 8)], ['glitter', 'purple', 1, ring(420, 760, 90, 80)], ['fur', 'brown', 1, wave(620, 850, 860, 14, 1)]],
  friends: () => [...cat(300, 380, 1, 'black'), ['fill', 'pink', 300, 380], ['fill', 'yellow', 300, 640], ['marker', 'black', 0, ring(268, 360, 9, 12)], ['marker', 'black', 0, ring(336, 360, 9, 12)], ['marker', 'black', 0, wave(270, 424, 334, 14, 0.5)],
    ['marker', 'blue', 1, [...ring(690, 560, 130, 100)]], ['marker', 'blue', 1, path([815, 560], [920, 470], [920, 650], [815, 560])], ['fill', 'sky', 690, 560], ['rainbow', 'red', 0, path([650, 480], [650, 640])], ['glitter', 'yellow', 1, ring(840, 170, 60, 70)], ['fill', 'yellow', 840, 170]],
  full: () => [['crayon', 'sky', 2, zig(-20, 20, 1020, 480, 12)], ['crayon', 'green', 2, zig(-20, 520, 1020, 990, 12)], ['crayon', 'yellow', 2, ring(760, 220, 70, 80)]],
  scene: () => [['fill', 'sky', 500, 300], ['marker', 'green', 2, wave(-20, 780, 1020, 12, 2)], ['fill', 'green', 500, 950], ...cat(430, 400, 0.85, 'black'), ['fill', 'orange', 430, 400], ['fill', 'yellow', 430, 590]],
  // an outline on a painted sky: the paper inside the figure stays white
  open: () => [...cat(480, 380, 1, 'red'), ['fill', 'yellow', 40, 40]],
  ground: () => [['marker', 'green', 1, wave(-20, 850, 1020, 14, 3)], ['marker', 'brown', 1, path([300, 780], [300, 560], [560, 560], [560, 780], [300, 780])], ['marker', 'red', 1, path([270, 560], [430, 380], [590, 560], [270, 560])], ['marker', 'yellow', 2, ring(830, 200, 50, 60)]],
  snow: () => Array.from({ length: 34 }, (_, i) => ['marker', 'blue', 1, ring(60 + (i % 7) * 145, 90 + Math.floor(i / 7) * 190, 10, 13, 12)]),
  stick: () => [['marker', 'black', 0, ring(500, 270, 74, 90)], ['marker', 'black', 0, path([500, 360], [500, 640])], ['marker', 'black', 0, path([380, 430], [500, 420], [620, 430])], ['marker', 'black', 0, path([410, 850], [500, 640], [590, 850])], ['marker', 'black', 0, ring(476, 256, 4, 5, 8)], ['marker', 'black', 0, ring(526, 256, 4, 5, 8)], ['marker', 'red', 0, wave(470, 306, 530, 16, 0.5)]],
  brushes: () => BRUSHES.flatMap((b, i) => [0, 1, 2].map((s) => [b, ['red', 'blue', 'red', 'purple', 'orange', 'green'][i], s, wave(60 + s * 320, 90 + i * 160, 320 + s * 320, 34, 1)])),
  stamps: () => [['stamp', 'rex', 2, 300, 600], ['stamp', 'loss', 1, 720, 380], ['stamp', 'päike', 0, 880, 130], ['stamp', 'kass', 1, 620, 800], ['stamp', 'süda', 0, 120, 200]],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function drawCase(api, name, quick = 1) {
  const { studio } = api, X = studio.W / 1000, Y = studio.H / 1000;
  for (const [kind, ...a] of (CASES[name] || CASES.friends)()) {
    if (kind === 'fill') {
      studio.colour = a[0];
      studio.bucket(a[1] * X, a[2] * Y);
    } else if (kind === 'stamp') await studio.put(a[0], a[2] * X, a[3] * Y, a[1]);
    else {
      [studio.colour, studio.size] = a;
      studio.open();
      const s = studio.stroke(kind);
      let k = 0;
      for (const [x, y] of a[2]) {
        s.add(x * X, y * Y);
        studio.way += 20;
        if (quick < 100 && ++k % Math.ceil(3 * quick) === 0) await new Promise(requestAnimationFrame);
      }
      s.end();
      studio.shut();
    }
    api.look();
    if (quick < 100) await sleep(160 / quick);
  }
}
export async function run(api, q) {
  const quick = Number(q.get('fast')) || 1, name = q.get('auto') || 'friends', mode = q.get('mode');
  await api.draw();
  await api.fresh(PAPERS.includes(q.get('paper')) ? q.get('paper') : 'white', q.get('start'));
  if (!q.has('auto')) return;
  await drawCase(api, name, quick);
  if (q.has('stop')) return;
  await sleep(700 / quick);
  api.magic();
  if (mode) return api.live(mode);
  for (let i = 1; api.screen === 'alive'; i++) {
    await sleep(6500 / quick);
    if (api.screen === 'alive') api.live(MODES[i % MODES.length]);
  }
}
