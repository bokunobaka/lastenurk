// Draws the living picture: WebGL (one call per creature, the ink is a bending mesh), or plain canvas triangles where there is no WebGL.
// Both know: begin(), mesh(texture, points, n), sprite(name, x, y, w, h, rot, colour, alpha), line(x0, y0, x1, y1, width, colour, alpha), end().
import { canvas, free } from './studio.js';

// ---------- small drawings: white parts take on a colour ----------
const CELL = 256, NX = 8, NY = 3;
const DARK = '#2f2a3d';
const disc = (c, x, y, rx, ry = rx, rot = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, 7);
};
const both = (c, line, w) => {
  c.fill();
  c.lineWidth = w;
  c.strokeStyle = line;
  c.stroke();
};
const SPRITES = {
  solid: (c) => c.fillRect(-128, -128, 256, 256),
  eye: (c) => (disc(c, 0, 0, 108), both(c, DARK, 16)),
  pupil: (c) => {
    c.fillStyle = DARK;
    disc(c, 0, 0, 100);
    c.fill();
    c.fillStyle = '#fff';
    disc(c, -34, -38, 32);
    c.fill();
    disc(c, 32, 34, 15);
    c.fill();
  },
  shut: (c) => {
    c.strokeStyle = DARK;
    c.lineWidth = 26;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, -52, 92, 0.32, Math.PI - 0.32);
    c.stroke();
    c.lineWidth = 16;
    for (const a of [0.6, 1.57, 2.54]) {
      c.beginPath();
      c.moveTo(Math.cos(a) * 92, -52 + Math.sin(a) * 92);
      c.lineTo(Math.cos(a) * 124, -52 + Math.sin(a) * 124);
      c.stroke();
    }
  },
  laugh: (c) => {
    c.strokeStyle = DARK;
    c.lineWidth = 32;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 58, 92, Math.PI + 0.35, -0.35);
    c.stroke();
  },
  smile: (c) => {
    c.strokeStyle = DARK;
    c.lineWidth = 28;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, -52, 98, 0.35, Math.PI - 0.35);
    c.stroke();
  },
  mouth: (c) => {
    c.beginPath();
    c.moveTo(-96, -46);
    c.quadraticCurveTo(0, -22, 96, -46);
    c.bezierCurveTo(92, 96, -92, 96, -96, -46);
    c.fillStyle = '#8c2f4c';
    c.lineJoin = 'round';
    both(c, DARK, 16);
    c.save();
    c.clip();
    c.fillStyle = '#ff8fab';
    disc(c, 0, 74, 58, 40);
    c.fill();
    c.restore();
  },
  foot: (c) => {
    c.beginPath();
    c.moveTo(-104, 66);
    c.bezierCurveTo(-122, -44, -52, -84, 12, -62);
    c.bezierCurveTo(82, -40, 122, 6, 108, 66);
    c.closePath();
    c.lineJoin = 'round';
    both(c, '#777', 14);
    c.fillStyle = 'rgba(255,255,255,1)';
    c.strokeStyle = '#999';
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(-104, 48);
    c.lineTo(106, 48);
    c.stroke();
  },
  hand: (c) => {
    disc(c, 0, 0, 92);
    both(c, '#777', 16);
  },
  // the root is at the left edge
  wing: (c) => {
    c.beginPath();
    c.moveTo(-120, 34);
    c.bezierCurveTo(-90, -60, 10, -122, 112, -96);
    c.bezierCurveTo(126, -56, 106, -34, 90, -22);
    c.bezierCurveTo(100, 14, 72, 30, 48, 34);
    c.bezierCurveTo(46, 68, 4, 74, -22, 66);
    c.bezierCurveTo(-54, 92, -108, 74, -120, 34);
    c.lineJoin = 'round';
    both(c, '#8a8a9c', 9);
    c.strokeStyle = 'rgba(120,120,150,.45)';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-84, 24);
    c.quadraticCurveTo(-20, -40, 78, -58);
    c.moveTo(-70, 40);
    c.quadraticCurveTo(-10, 4, 52, 2);
    c.stroke();
  },
  fin: (c) => {
    c.beginPath();
    c.moveTo(-118, 0);
    c.bezierCurveTo(-60, -84, 40, -96, 112, -70);
    c.quadraticCurveTo(82, -30, 104, 0);
    c.quadraticCurveTo(82, 34, 112, 72);
    c.bezierCurveTo(40, 96, -60, 84, -118, 0);
    c.lineJoin = 'round';
    both(c, '#777', 13);
    c.strokeStyle = '#999';
    c.lineWidth = 9;
    c.lineCap = 'round';
    for (const y of [-34, 0, 34]) {
      c.beginPath();
      c.moveTo(-36, y * 0.4);
      c.lineTo(66, y * 1.2);
      c.stroke();
    }
  },
  // nightcap: its brim is at y = 70
  cap: (c) => {
    c.beginPath();
    c.moveTo(-84, 62);
    c.bezierCurveTo(-70, -60, 10, -120, 66, -78);
    c.bezierCurveTo(100, -52, 104, -20, 98, 8);
    c.bezierCurveTo(78, -22, 58, -26, 48, -16);
    c.bezierCurveTo(68, 10, 78, 36, 84, 62);
    c.closePath();
    c.lineJoin = 'round';
    c.fillStyle = '#7c8fe0';
    both(c, '#4b5aa8', 10);
    c.fillStyle = '#ffe28a';
    for (const [x, y] of [[-24, 8], [22, -40], [34, 26]]) disc(c, x, y, 10), c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.roundRect(-104, 48, 208, 44, 22);
    both(c, '#c9cbe8', 8);
    disc(c, 98, 18, 24);
    both(c, '#c9cbe8', 8);
  },
  bubble: (c) => {
    c.fillStyle = 'rgba(255,255,255,.25)';
    disc(c, 0, 0, 104);
    both(c, 'rgba(255,255,255,.95)', 12);
    c.fillStyle = '#fff';
    disc(c, -40, -44, 24, 16, -0.7);
    c.fill();
  },
  note: (c) => {
    disc(c, -34, 66, 46, 36, -0.4);
    c.fill();
    c.fillRect(-4, -92, 18, 156);
    c.beginPath();
    c.moveTo(4, -98);
    c.quadraticCurveTo(80, -70, 66, 6);
    c.quadraticCurveTo(50, -42, 4, -42);
    c.fill();
  },
  notes: (c) => {
    for (const x of [-64, 50]) disc(c, x, 70, 38, 30, -0.4), c.fill();
    c.fillRect(-42, -76, 16, 146);
    c.fillRect(72, -96, 16, 166);
    c.beginPath();
    c.moveTo(-42, -80);
    c.lineTo(88, -102);
    c.lineTo(88, -60);
    c.lineTo(-42, -38);
    c.fill();
  },
  heart: (c) => {
    c.beginPath();
    c.moveTo(0, 100);
    c.bezierCurveTo(-150, 0, -104, -110, -40, -92);
    c.quadraticCurveTo(-8, -82, 0, -46);
    c.quadraticCurveTo(8, -82, 40, -92);
    c.bezierCurveTo(104, -110, 150, 0, 0, 100);
    c.fill();
  },
  star: (c) => {
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, b = a + Math.PI / 8;
      const r = k % 2 ? 52 : 122;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      c.lineTo(Math.cos(b) * 28, Math.sin(b) * 28);
    }
    c.fill();
  },
  z: (c) => {
    c.beginPath();
    c.moveTo(-64, -74);
    c.lineTo(62, -74);
    c.lineTo(-58, 74);
    c.lineTo(68, 74);
    c.lineWidth = 38;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = '#fff';
    c.stroke();
  },
  shadow: (c) => {
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 124);
    g.addColorStop(0, 'rgba(47,42,61,.5)');
    g.addColorStop(0.6, 'rgba(47,42,61,.28)');
    g.addColorStop(1, 'rgba(47,42,61,0)');
    c.fillStyle = g;
    c.fillRect(-128, -128, 256, 256);
  },
  puff: (c) => {
    const g = c.createRadialGradient(0, 0, 10, 0, 0, 120);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(-128, -128, 256, 256);
  },
  dot: (c) => (disc(c, 0, 0, 110), c.fill()),
};
const NAMES = Object.keys(SPRITES);
let atlas = null;
function sheet() {
  if (atlas) return atlas;
  atlas = canvas(CELL * NX, CELL * NY);
  const c = atlas.getContext('2d');
  NAMES.forEach((n, i) => {
    c.save();
    c.beginPath();
    c.rect((i % NX) * CELL, Math.floor(i / NX) * CELL, CELL, CELL);
    c.clip();
    c.translate(((i % NX) + 0.5) * CELL, (Math.floor(i / NX) + 0.5) * CELL);
    if (n !== 'solid') c.scale(0.94, 0.94);
    c.fillStyle = '#fff';
    SPRITES[n](c);
    c.restore();
  });
  return atlas;
}
const CELLS = Object.fromEntries(NAMES.map((n, i) => [n, [(i % NX) * CELL, Math.floor(i / NX) * CELL]]));

// ---------- WebGL ----------
const VS = `attribute vec2 p; attribute vec2 t; attribute vec4 c; uniform vec2 s; varying vec2 v; varying vec4 k;
void main(){ v = t; k = c; gl_Position = vec4(p.x * s.x - 1.0, 1.0 - p.y * s.y, 0.0, 1.0); }`;
const FS = `precision mediump float; uniform sampler2D m; varying vec2 v; varying vec4 k; void main(){ gl_FragColor = texture2D(m, v) * k; }`;
const MAXV = 6 * 1400;

class GL {
  constructor(el, W, H) {
    this.el = el;
    Object.assign(this, { W, H });
    const opt = { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' };
    this.gl = el.getContext('webgl', opt);
    if (!this.gl) throw new Error('no webgl');
    this.canvases = [];
    this.data = new Float32Array(MAXV * 8);
    this.n = 0;
    this.lost = (e) => e.preventDefault();
    this.found = () => this.init();
    el.addEventListener('webglcontextlost', this.lost);
    el.addEventListener('webglcontextrestored', this.found);
    this.init();
  }
  init() {
    const { gl } = this, prog = gl.createProgram();
    if (gl.isContextLost()) return;
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('shader');
    gl.useProgram(prog);
    this.prog = prog;
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    ['p', 't', 'c'].forEach((a, i) => {
      const l = gl.getAttribLocation(prog, a);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, i === 2 ? 4 : 2, gl.FLOAT, false, 32, i * 8);
    });
    gl.uniform2f(gl.getUniformLocation(prog, 's'), 2 / this.W, 2 / this.H);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.textures = [];
    this.atlas = this.upload(sheet());
    this.canvases.forEach((c, i) => (this.textures[i] = this.upload(c)));
  }
  upload(c) {
    const { gl } = this, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.now = null;
    return t;
  }
  texture(c) {
    this.canvases.push(c);
    this.textures.push(this.gl.isContextLost() ? null : this.upload(c));
    return this.textures.length - 1;
  }
  begin() {
    const { gl } = this;
    gl.viewport(0, 0, this.el.width, this.el.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.now = null;
  }
  use(t) {
    if (this.now === t) return;
    this.end();
    this.now = t;
    this.gl.bindTexture(this.gl.TEXTURE_2D, t);
  }
  put(x, y, u, v, r, g, b, a) {
    const i = this.n++ * 8, d = this.data;
    d[i] = x;
    d[i + 1] = y;
    d[i + 2] = u;
    d[i + 3] = v;
    d[i + 4] = r;
    d[i + 5] = g;
    d[i + 6] = b;
    d[i + 7] = a;
  }
  end() {
    if (!this.n) return;
    const { gl } = this;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.n * 8));
    gl.drawArrays(gl.TRIANGLES, 0, this.n);
    this.n = 0;
  }
  mesh(tex, pts, n) {
    this.use(this.textures[tex]);
    if (this.n + n * n * 6 > MAXV) this.end();
    const N = n + 1;
    const v = (i, j) => {
      const k = (j * N + i) * 2;
      this.put(pts[k], pts[k + 1], i / n, j / n, 1, 1, 1, 1);
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        v(i, j);
        v(i + 1, j);
        v(i, j + 1);
        v(i + 1, j);
        v(i + 1, j + 1);
        v(i, j + 1);
      }
  }
  quad(name, p, col, a) {
    this.use(this.atlas);
    if (this.n + 6 > MAXV) this.end();
    const [cx, cy] = CELLS[name], w = CELL * NX, h = CELL * NY, e = name === 'solid' ? 60 : 1;
    const [u0, v0, u1, v1] = [(cx + e) / w, (cy + e) / h, (cx + CELL - e) / w, (cy + CELL - e) / h];
    const [r, g, b] = [(col[0] / 255) * a, (col[1] / 255) * a, (col[2] / 255) * a];
    this.put(p[0], p[1], u0, v0, r, g, b, a);
    this.put(p[2], p[3], u1, v0, r, g, b, a);
    this.put(p[6], p[7], u0, v1, r, g, b, a);
    this.put(p[2], p[3], u1, v0, r, g, b, a);
    this.put(p[4], p[5], u1, v1, r, g, b, a);
    this.put(p[6], p[7], u0, v1, r, g, b, a);
  }
  close() {
    const { gl, el } = this;
    el.removeEventListener('webglcontextlost', this.lost);
    el.removeEventListener('webglcontextrestored', this.found);
    for (const t of [...this.textures, this.atlas]) gl.deleteTexture(t);
    gl.deleteBuffer(this.buf);
    gl.deleteProgram(this.prog);
    this.canvases.forEach(free);
  }
}

// ---------- without WebGL ----------
class Flat {
  constructor(el, W, H) {
    this.el = el;
    Object.assign(this, { W, H, canvases: [], tints: new Map() });
    this.c = el.getContext('2d');
    if (!this.c) throw new Error('no canvas');
  }
  texture(c) {
    return this.canvases.push(c) - 1;
  }
  begin() {
    this.c.setTransform(1, 0, 0, 1, 0, 0);
    this.c.clearRect(0, 0, this.el.width, this.el.height);
    this.k = this.el.width / this.W;
  }
  tri(im, s, d) {
    const { c, k } = this, [x0, y0, x1, y1, x2, y2] = s, [a0, b0, a1, b1, a2, b2] = d;
    const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (!det) return;
    const m = ((a1 - a0) * (y2 - y0) - (a2 - a0) * (y1 - y0)) / det, n = ((a2 - a0) * (x1 - x0) - (a1 - a0) * (x2 - x0)) / det;
    const o = ((b1 - b0) * (y2 - y0) - (b2 - b0) * (y1 - y0)) / det, p = ((b2 - b0) * (x1 - x0) - (b1 - b0) * (x2 - x0)) / det;
    // a little bigger, so that no seams show
    const mx = (a0 + a1 + a2) / 3, my = (b0 + b1 + b2) / 3, g = (x, y) => {
      const l = Math.hypot(x - mx, y - my) || 1;
      return [x + ((x - mx) / l) * 1.2, y + ((y - my) / l) * 1.2];
    };
    c.save();
    c.setTransform(k, 0, 0, k, 0, 0);
    c.beginPath();
    c.moveTo(...g(a0, b0));
    c.lineTo(...g(a1, b1));
    c.lineTo(...g(a2, b2));
    c.clip();
    c.transform(m, o, n, p, a0 - m * x0 - n * y0, b0 - o * x0 - p * y0);
    c.drawImage(im, 0, 0);
    c.restore();
  }
  mesh(tex, pts, n) {
    const im = this.canvases[tex], N = n + 1, q = 2; // every second line of the mesh is enough here
    const at = (i, j) => [pts[(j * N + i) * 2], pts[(j * N + i) * 2 + 1]], src = (i, j) => [(i / n) * im.width, (j / n) * im.height];
    for (let j = 0; j < n; j += q)
      for (let i = 0; i < n; i += q) {
        const [a, b, c, d] = [[i, j], [i + q, j], [i + q, j + q], [i, j + q]];
        this.tri(im, [...src(...a), ...src(...b), ...src(...d)], [...at(...a), ...at(...b), ...at(...d)]);
        this.tri(im, [...src(...b), ...src(...c), ...src(...d)], [...at(...b), ...at(...c), ...at(...d)]);
      }
  }
  tinted(name, col) {
    const key = name + col.map((v) => v >> 4).join();
    let t = this.tints.get(key);
    if (!t) {
      t = canvas(CELL / 2, CELL / 2);
      const c = t.getContext('2d');
      const draw = () => c.drawImage(sheet(), ...CELLS[name], CELL, CELL, 0, 0, CELL / 2, CELL / 2);
      draw();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = `rgb(${col.join()})`;
      c.fillRect(0, 0, CELL / 2, CELL / 2);
      c.globalCompositeOperation = 'destination-in';
      draw();
      this.tints.set(key, t);
    }
    return t;
  }
  quad(name, p, col, a) {
    const { c, k } = this, s = CELL / 2;
    c.globalAlpha = a;
    c.setTransform(((p[2] - p[0]) / s) * k, ((p[3] - p[1]) / s) * k, ((p[6] - p[0]) / s) * k, ((p[7] - p[1]) / s) * k, p[0] * k, p[1] * k);
    c.drawImage(this.tinted(name, col.map(Math.round)), 0, 0);
    c.globalAlpha = 1;
  }
  end() {}
  close() {
    this.canvases.forEach(free);
    this.tints.forEach(free);
  }
}

const WHITE = [255, 255, 255];
for (const K of [GL, Flat]) {
  K.prototype.sprite = function (name, x, y, w, h, rot = 0, col = WHITE, a = 1) {
    if (a <= 0.004 || !w || !h) return;
    const c = Math.cos(rot) / 2, s = Math.sin(rot) / 2;
    const [ax, ay, bx, by] = [w * c, w * s, -h * s, h * c];
    this.quad(name, [x - ax - bx, y - ay - by, x + ax - bx, y + ay - by, x + ax + bx, y + ay + by, x - ax + bx, y - ay + by], col, a);
  };
  K.prototype.line = function (x0, y0, x1, y1, w, col, a = 1) {
    this.sprite('solid', (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0), w, Math.atan2(y1 - y0, x1 - x0), col, a);
  };
}
// a canvas keeps the kind of its first context, so a failed one is replaced
export function painter(el, W, H, flat = false) {
  if (!flat && el.dataset.kind !== '2d')
    try {
      const p = new GL(el, W, H);
      el.dataset.kind = 'gl';
      return [p, el];
    } catch {}
  if (el.dataset.kind === 'gl' || !el.dataset.kind) {
    const n = el.cloneNode();
    el.replaceWith(n);
    el = n;
  }
  el.dataset.kind = '2d';
  return [new Flat(el, W, H), el];
}
