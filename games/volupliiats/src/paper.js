// The papers to draw on and the scenes the drawing lives in, painted on a canvas. Pale, so that every colour shows on them.
import { mulberry } from './life.js';

export const LONG = 2048, SHORT = 1536; // the size of a picture in its own points
export const PAPERS = ['white', 'sky', 'sea', 'meadow', 'night'];
// on white paper every way of living brings its own scene
export const SCENE = { hop: 'meadow', dance: 'party', swim: 'sea', fly: 'sky', roll: 'hills', sleep: 'dusk' };
// and every paper suggests a way
export const FIRST_MODE = { white: 'hop', sky: 'fly', sea: 'swim', meadow: 'hop', night: 'dance' };

const grad = (c, H, stops) => {
  const g = c.createLinearGradient(0, 0, 0, H);
  stops.forEach(([k, col]) => g.addColorStop(k, col));
  return g;
};
const blob = (c, x, y, rx, ry, rot = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, 7);
  c.fill();
};
function cloud(c, x, y, s, col = '#fff') {
  c.fillStyle = col;
  for (const [dx, dy, r] of [[-62, 8, 38], [-18, -18, 54], [40, -4, 44], [78, 14, 28]]) blob(c, x + dx * s, y + dy * s, r * s, r * s);
  c.beginPath();
  c.roundRect(x - 100 * s, y + 6 * s, 206 * s, 38 * s, 19 * s);
  c.fill();
}
function hill(c, W, H, y, amp, k, col) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, H);
  for (let i = 0, x = 0; i <= 40; i++, x = (W * i) / 40) c.lineTo(x, y + Math.sin((x / W) * Math.PI * k + k) * amp);
  c.lineTo(W, H);
  c.fill();
}
function flower(c, x, y, s, col) {
  c.strokeStyle = '#8fcf84';
  c.lineWidth = 5 * s;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + 4 * s, y + 20 * s, x, y + 38 * s);
  c.stroke();
  c.fillStyle = col;
  for (let k = 0; k < 5; k++) blob(c, x + Math.cos(k * 1.257) * 11 * s, y + Math.sin(k * 1.257) * 11 * s, 8 * s, 8 * s);
  c.fillStyle = '#ffe9a8';
  blob(c, x, y, 6 * s, 6 * s);
}
function star(c, x, y, r) {
  c.beginPath();
  for (let k = 0; k < 8; k++) c.lineTo(x + Math.cos((k * Math.PI) / 4) * (k % 2 ? r * 0.35 : r), y + Math.sin((k * Math.PI) / 4) * (k % 2 ? r * 0.35 : r));
  c.fill();
}
const back = (c, W, H, stops) => {
  c.fillStyle = grad(c, H, stops);
  c.fillRect(0, 0, W, H);
};

const PAINT = {
  white(c, W, H) {
    c.fillStyle = '#fffefb';
    c.fillRect(0, 0, W, H);
  },
  sky(c, W, H) {
    back(c, W, H, [[0, '#bfe6fb'], [1, '#eef9ff']]);
    for (const [x, y, s] of [[0.16, 0.2, 1.7], [0.7, 0.13, 1.3], [0.88, 0.44, 1.7], [0.42, 0.52, 1.1], [0.1, 0.72, 1.4], [0.66, 0.84, 2]]) cloud(c, x * W, y * H, s, 'rgba(255,255,255,.85)');
  },
  sea(c, W, H, rnd) {
    back(c, W, H, [[0, '#d3f3fa'], [0.6, '#a6dff0'], [1, '#8ccfe6']]);
    c.fillStyle = 'rgba(255,255,255,.22)';
    for (const x of [0.1, 0.34, 0.62, 0.86]) {
      c.beginPath();
      c.moveTo(W * x, 0);
      c.lineTo(W * (x + 0.09), 0);
      c.lineTo(W * (x - 0.02), H * 0.9);
      c.lineTo(W * (x - 0.16), H * 0.9);
      c.fill();
    }
    hill(c, W, H, H * 0.9, 18, 3, '#f6e6bb');
    for (let k = 0; k < 13; k++) {
      const x = (k + 0.2 + rnd() * 0.6) * (W / 13), y = H * 0.93, h = 70 + rnd() * 130;
      if (k % 3 === 1) {
        c.fillStyle = '#efd79f';
        blob(c, x, y + 40, 34, 14);
        continue;
      }
      c.strokeStyle = k % 2 ? '#8fd3b0' : '#7cc7b8';
      c.lineWidth = 13;
      c.lineCap = 'round';
      for (const d of [-16, 14]) {
        c.beginPath();
        c.moveTo(x + d, y + 26);
        c.bezierCurveTo(x + d + 34, y - h * 0.3, x + d - 34, y - h * 0.6, x + d + 12, y - h * (d < 0 ? 1 : 0.7));
        c.stroke();
      }
    }
    c.strokeStyle = 'rgba(255,255,255,.6)';
    c.lineWidth = 5;
    for (let k = 0; k < 16; k++) {
      c.beginPath();
      c.arc(rnd() * W, rnd() * H * 0.8, 8 + rnd() * 16, 0, 7);
      c.stroke();
    }
  },
  meadow(c, W, H, rnd) {
    back(c, W, H, [[0, '#d2effc'], [0.7, '#f3fbfd']]);
    cloud(c, W * 0.2, H * 0.16, 1.5, 'rgba(255,255,255,.9)');
    cloud(c, W * 0.74, H * 0.24, 1.9, 'rgba(255,255,255,.9)');
    hill(c, W, H, H * 0.68, 46, 2.2, '#d5efc0');
    hill(c, W, H, H * 0.77, 26, 3.1, '#c2e7ab');
    const cols = ['#ffc2dc', '#fff', '#ffd9a6', '#d9c8f7'];
    for (let k = 0; k < 22; k++) flower(c, (k + rnd()) * (W / 22), H * (0.82 + rnd() * 0.14), 0.8 + rnd() * 0.5, cols[k % 4]);
  },
  night(c, W, H, rnd) {
    back(c, W, H, [[0, '#2f3569'], [0.7, '#4b4f8f'], [1, '#666aa8']]);
    c.fillStyle = '#fff6cf';
    for (let k = 0; k < 60; k++) {
      c.globalAlpha = 0.45 + rnd() * 0.55;
      star(c, rnd() * W, rnd() * H * 0.86, 5 + rnd() ** 3 * 22);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#ffefb0';
    blob(c, W * 0.84, H * 0.16, 90, 90);
    c.fillStyle = '#f3dc92';
    blob(c, W * 0.84 - 30, H * 0.16 - 16, 17, 17);
    blob(c, W * 0.84 + 28, H * 0.16 + 24, 23, 23);
    blob(c, W * 0.84 + 26, H * 0.16 - 38, 11, 11);
    hill(c, W, H, H * 0.93, 22, 2.4, '#3d427c');
  },
  party(c, W, H, rnd) {
    back(c, W, H, [[0, '#ffe3f1'], [0.8, '#fff3dc']]);
    c.fillStyle = 'rgba(255,255,255,.55)';
    for (const x of [0.12, 0.5, 0.88]) {
      c.beginPath();
      c.moveTo(W * x - 20, 0);
      c.lineTo(W * x + 20, 0);
      c.lineTo(W * (0.5 + (x - 0.5) * 0.4) + 230, H * 0.86);
      c.lineTo(W * (0.5 + (x - 0.5) * 0.4) - 230, H * 0.86);
      c.fill();
    }
    c.fillStyle = '#e8d4f7';
    c.fillRect(0, H * 0.8, W, H * 0.2);
    c.fillStyle = '#dcc3f2';
    for (let k = 0; k < 12; k += 2) {
      c.beginPath();
      c.moveTo(W / 2 + (k - 6) * W * 0.09, H * 0.8);
      c.lineTo(W / 2 + (k - 5) * W * 0.09, H * 0.8);
      c.lineTo(W / 2 + (k - 5) * W * 0.15, H);
      c.lineTo(W / 2 + (k - 6) * W * 0.15, H);
      c.fill();
    }
    // bunting
    const cols = ['#ff9fc8', '#ffd36b', '#9fdcfa', '#a9e29a', '#c9b3f5'];
    const n = 14, at = (k) => [(k / n) * W, 50 + Math.sin(((k / n) * Math.PI * 2) % Math.PI) * 90];
    c.strokeStyle = '#d9a9c8';
    c.lineWidth = 6;
    c.beginPath();
    for (let k = 0; k <= n * 6; k++) c.lineTo(...at(k / 6));
    c.stroke();
    for (let k = 0; k < n; k++) {
      const [x, y] = at(k + 0.5);
      c.fillStyle = cols[k % 5];
      c.beginPath();
      c.moveTo(x - 42, y - 4);
      c.lineTo(x + 42, y - 4);
      c.lineTo(x, y + 82);
      c.fill();
    }
    for (let k = 0; k < 40; k++) {
      c.fillStyle = cols[k % 5];
      c.globalAlpha = 0.5;
      blob(c, rnd() * W, 190 + rnd() * H * 0.55, 8 + rnd() * 8, 8 + rnd() * 8);
    }
    c.globalAlpha = 1;
  },
  hills(c, W, H, rnd) {
    back(c, W, H, [[0, '#ffeccb'], [0.7, '#fffaf0']]);
    c.fillStyle = '#ffdc8c';
    blob(c, W * 0.82, H * 0.18, 96, 96);
    hill(c, W, H, H * 0.62, 70, 2.7, '#dff0c4');
    hill(c, W, H, H * 0.74, 34, 1.7, '#cbe8b2');
    c.fillStyle = '#f6e3bf';
    c.beginPath();
    c.moveTo(0, H * 0.83);
    c.quadraticCurveTo(W * 0.5, H * 0.79, W, H * 0.83);
    c.lineTo(W, H);
    c.lineTo(0, H);
    c.fill();
    c.fillStyle = '#ead1a2';
    for (let k = 0; k < 26; k++) blob(c, rnd() * W, H * (0.86 + rnd() * 0.12), 8 + rnd() * 14, 5 + rnd() * 6);
  },
  dusk(c, W, H, rnd) {
    back(c, W, H, [[0, '#c5c1ec'], [0.6, '#e3d6f3'], [1, '#f4e2ee']]);
    c.fillStyle = '#fff';
    for (let k = 0; k < 40; k++) {
      c.globalAlpha = 0.4 + rnd() * 0.6;
      star(c, rnd() * W, rnd() * H * 0.62, 6 + rnd() ** 3 * 18);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#fff4c4';
    c.beginPath();
    c.moveTo(W * 0.83 + 20, H * 0.18 - 95);
    c.bezierCurveTo(W * 0.83 - 130, H * 0.18 - 90, W * 0.83 - 110, H * 0.18 + 120, W * 0.83 + 66, H * 0.18 + 74);
    c.bezierCurveTo(W * 0.83 - 24, H * 0.18 + 62, W * 0.83 - 48, H * 0.18 - 44, W * 0.83 + 20, H * 0.18 - 95);
    c.fill();
    hill(c, W, H, H * 0.79, 22, 2.1, '#cbdccb');
  },
};

// w × h: the pixels of the canvas; the picture is painted as if it was W × H
export function paint(ctx, id, W, H, w = W, h = H) {
  ctx.save();
  ctx.setTransform(w / W, 0, 0, h / H, 0, 0);
  (PAINT[id] || PAINT.white)(ctx, W, H, mulberry(7));
  ctx.restore();
}
export const DARK = new Set(['night']);
