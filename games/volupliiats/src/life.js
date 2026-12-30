// How a drawing lives: hop, dance, swim, fly, roll and sleep. Every creature is a box of ink that bends as a whole (warp()), with springs for
// squash and bend, so it keeps moving on its own and nothing jumps when the child picks another way. No drawing here (see stage.js), so
// tools/check.mjs can let hundreds of creatures live for a while and see that they stay on the paper.
export const MODES = ['hop', 'dance', 'swim', 'fly', 'roll', 'sleep'];
export const BEAT = 0.5; // seconds
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function world(W, H, seed = 1) {
  return { W, H, t: 0, beat: 0, rnd: mulberry(seed), events: [], creatures: [] };
}

// thing: from shapes.find(), already in paper units
export function creature(w, thing, index, count) {
  const hw = Math.max(4, (thing.x1 - thing.x0) / 2), hh = Math.max(4, (thing.y1 - thing.y0) / 2);
  const cx = (thing.x0 + thing.x1) / 2, cy = (thing.y0 + thing.y1) / 2;
  const rel = ([x, y]) => [x - cx, y - cy];
  const big = Math.max(hw, hh) * 2;
  // very small drawings grow, very big ones shrink a little so that they have room to move
  const crowd = count > 6 ? 0.8 : 1;
  const k = Math.min((w.H * 0.6) / (hh * 2), (w.W * 0.68) / (hw * 2), Math.max(1, Math.min(150 / big, 11)) * (big > 500 ? crowd : 1));
  // long straight sides get points in between: they bend as well
  const hull = thing.hull.map(rel).flatMap((p, i, a) => {
    const q = a[(i + 1) % a.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (big * 0.13));
    return Array.from({ length: Math.max(1, n) }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
  });
  const R = Math.max(...hull.map(([x, y]) => Math.hypot(x, y)), 4);
  const m = Math.sqrt(hw * hh);
  const c = {
    index, hw, hh, m, R, hull, thing,
    eyes: thing.eyes.map(([x, y, r]) => [x - cx, y - cy, r]),
    feet: thing.feet.map(rel), hands: thing.hands.map(rel), top: rel(thing.top),
    facing: thing.facing, colour: thing.colour,
    home: [cx, cy], spot: cx, x: cx, y: cy, vx: 0, vy: 0, rot: 0, spin: 0, k: 1, kT: 1, base: k, puff: 1, fit: 1,
    sx: 1, sy: 1, vsy: 0, syT: 1, bend: 0, vbend: 0, bendT: 0, flip: 1, flipT: 1, a: 1, sway: 0, wave: 0, jelly: 0, phase: w.rnd() * TAU, flap: 0,
    dir: thing.facing || (index % 2 ? 1 : -1), leg: 0, legT: 0, lane: 0, ground: 0, goal: cx,
    state: 'wake', timer: 0, mode: '', act: null, held: null, happy: 0, shut: 0, look: [0, 0], blink: 1 + w.rnd() * 3, z: index, wokeAt: 0.35 + index * 0.13,
  };
  // the big ones stand further back, the small ones in front
  const lane = count > 1 ? index / (count - 1) : 0.7; // things come sorted by size
  c.ground = w.H * (0.84 + 0.12 * lane);
  c.lane = count > 1 ? (index * 0.618 + 0.15) % 1 : 0.5; // how high it swims and flies
  return c;
}

export function setMode(w, c, mode) {
  c.mode = mode;
  c.legT = mode === 'hop' || mode === 'dance' ? clamp(c.hh * 0.24 * c.base, 24, 62) : 0;
  c.kT = mode === 'roll' ? Math.min(c.base, (Math.min(w.W, w.H) * 0.4) / c.R) : c.base;
  c.a = c.a ?? 1;
  c.state = mode === 'swim' || mode === 'fly' ? 'float' : 'fall';
  c.timer = c.index * 0.09;
  c.bendT = 0;
  c.syT = 1;
  c.act = null;
  c.rot = ((((c.rot + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  if (c.facing && mode !== 'roll') c.flipT = c.facing * c.dir;
  c.goal = c.home[0];
}

// places to dance and to sleep: where each was drawn, but moved apart when they would stand on top of each other
export function arrange(w) {
  const list = [...w.creatures].sort((a, b) => a.home[0] - b.home[0]), half = (c) => c.hw * c.base + 26;
  const fit = Math.min(1, (w.W * 0.98) / list.reduce((a, c) => a + 2 * half(c), 1)) * 0.96;
  for (const c of list) c.spot = clamp(c.home[0], half(c), Math.max(half(c), w.W - half(c)));
  for (let k = 0; k < 60; k++)
    list.forEach((c, i) => {
      const n = list[i + 1];
      if (n) {
        const miss = (half(c) + half(n)) * fit - (n.spot - c.spot);
        if (miss > 0) (c.spot -= miss / 2), (n.spot += miss / 2);
      }
      c.spot = clamp(c.spot, half(c) * fit, w.W - half(c) * fit);
    });
}

// where a point of the drawing (relative to its middle) is on the paper now
export function warp(c, px, py, out = [0, 0]) {
  const { hw, hh, m } = c, u = px / hw, v = (hh - py) / (2 * hh);
  let X = px * c.sx * c.flip, Y = py * c.sy + c.a * hh * (1 - c.sy);
  X += c.bend * hh * v * v * 1.2 + c.sway * m * Math.sin(v * 4.2 - c.phase) * (0.25 + v) + c.jelly * m * 0.09 * Math.sin(v * 8 + c.phase * 3.3);
  Y += c.wave * m * Math.sin(u * 2.5 * c.dir * c.flip + c.phase) * (0.75 - 0.45 * u * c.dir * c.flip) - c.bend * px * v * 0.35;
  const s = c.k * c.puff * c.fit, r = c.rot + c.spin, co = Math.cos(r), si = Math.sin(r);
  out[0] = c.x + (X * co - Y * si) * s;
  out[1] = c.y + (X * si + Y * co) * s;
  return out;
}

const P = [0, 0];
export function extent(c) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of c.hull) {
    warp(c, x, y, P);
    x0 = Math.min(x0, P[0]);
    x1 = Math.max(x1, P[0]);
    y0 = Math.min(y0, P[1]);
    y1 = Math.max(y1, P[1]);
  }
  return [x0, y0, x1, y1];
}
// never off the paper; tells which side was touched
function keep(c, w) {
  const m = 10;
  let [x0, y0, x1, y1] = extent(c);
  // a big one that turns round may need more room than there is: it becomes smaller for that moment
  const tight = Math.min((w.W - 2 * m) / (x1 - x0), (w.H - 2 * m) / (y1 - y0));
  if (tight < 1) {
    c.fit *= tight;
    [x0, y0, x1, y1] = extent(c);
  }
  let side = 0;
  if (x0 < m) (c.x += m - x0), (side = -1);
  else if (x1 > w.W - m) (c.x += w.W - m - x1), (side = 1);
  if (y0 < m) (c.y += m - y0), (c.vy = Math.max(0, c.vy));
  else if (y1 > w.H - m) (c.y += w.H - m - y1), (c.vy = Math.min(0, c.vy));
  return side;
}
// the lowest point below the middle when turned by r: a square wheel bumps
function support(c, r) {
  let b = 0;
  const co = Math.cos(r), si = Math.sin(r);
  for (const [x, y] of c.hull) b = Math.max(b, x * c.flip * si + y * co);
  return b * c.k;
}
const G = 3600;
const turn = (c, dir) => {
  c.dir = dir;
  if (c.facing && c.mode !== 'roll') c.flipT = c.facing * dir; // who rolls is not turned over
};

export function step(c, w, dt) {
  const { mode } = c, rnd = w.rnd;
  c.timer -= dt;
  c.happy = Math.max(0, c.happy - dt);
  c.blink -= dt;
  if (c.blink < -0.14) c.blink = 1.4 + rnd() * 4;
  const soft = (k) => 1 - Math.exp(-dt * k);
  c.k += (c.kT - c.k) * soft(4);
  c.leg += (c.legT - c.leg) * soft(8);
  c.flip += (c.flipT - c.flip) * soft(9);
  c.shut += ((mode === 'sleep' && c.state === 'rest' && !(c.happy > 0) ? 1 : 0) - c.shut) * soft(7);
  const floats = mode === 'swim' || mode === 'fly' || mode === 'roll';
  c.a += ((floats ? 0 : 1) - c.a) * soft(6);

  // reactions to a tap lie on top of everything else
  c.spin = 0;
  c.puff = 1;
  c.fit += (1 - c.fit) * soft(6);
  if (c.act) {
    const k = (c.act.t += dt) / c.act.dur;
    if (k >= 1) c.act = null;
    else if (c.act.kind === 'spin') c.spin = easeInOut(k) * TAU * c.act.dir;
    else if (c.act.kind === 'puff') c.puff = 1 + 0.26 * Math.sin(k * Math.PI) + 0.04 * Math.sin(k * 40) * (1 - k);
    else if (c.act.kind === 'tickle') c.jelly = Math.max(c.jelly, 1.5 * (1 - k));
  }
  c.jelly *= 1 - soft(3.2);

  let sway = 0, wave = 0, rotT = 0;
  const size = c.hh * 2 * c.k, gy = c.ground - c.leg - c.hh * c.k;
  if (c.held) {
    // hanging from a finger: the body trails behind
    const [nx, ny] = [c.x + (c.held.x - c.x) * soft(16), c.y + (c.held.y - c.y) * soft(16)];
    c.vx += ((nx - c.x) / dt - c.vx) * soft(14);
    c.vy += ((ny - c.y) / dt - c.vy) * soft(14);
    c.x = nx;
    c.y = ny;
    c.bendT = clamp(c.vx / 2200, -0.5, 0.5);
    c.syT = 1 + clamp(Math.abs(c.vy) / 5000, 0, 0.22);
    c.state = mode === 'swim' || mode === 'fly' ? 'float' : 'fall';
    c.timer = 0;
    c.phase += dt * 9;
    sway = 0.06;
  } else if (c.state === 'wake') {
    c.phase += dt * 6;
    sway = c.wokeAt < 0 ? 0.03 : 0;
    c.wokeAt -= dt;
  } else if (c.state === 'fall') {
    const floor = mode === 'roll' ? c.ground - support(c, c.rot) : mode === 'sleep' ? c.ground - c.hh * c.k : gy;
    c.vy += G * dt * 0.8;
    c.vx *= 1 - soft(1.5);
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.y >= floor) {
      const v = c.vy;
      c.y = c.y - floor > 60 ? c.y + (floor - c.y) * soft(18) : floor;
      c.vy = 0;
      if (v > 300) {
        c.vsy = -clamp(v / 420, 1, 5);
        w.events.push({ type: 'land', c, v });
      }
      c.state = 'rest';
      c.timer = 0.25 + rnd() * 0.3;
    }
  } else if (mode === 'hop') hop(c, w, dt, gy, size, soft);
  else if (mode === 'dance') {
    const b = w.beat, half = Math.floor(b), f = b - half, side = (half + c.index) % 2 ? 1 : -1;
    const phrase = Math.floor(b / 8) % 3, amp = clamp(size * 0.07 + 14, 14, 60);
    c.goal = c.spot + Math.sin((b / 8) * Math.PI + c.index) * w.W * (w.creatures.length > 1 ? 0.035 : 0.1);
    c.x += (c.goal + side * amp * 0.6 - c.x) * soft(5);
    c.y += (gy - Math.abs(Math.sin(f * Math.PI)) * amp - c.y) * soft(24);
    c.vx = c.vy = 0;
    c.syT = 1 + 0.13 * Math.cos(b * TAU);
    c.bendT = side * 0.26 * Math.sin(f * Math.PI);
    sway = phrase === 1 ? 0.1 : 0.035;
    c.phase += dt * (Math.PI / BEAT);
    // every eighth beat everybody twirls
    if (half % 8 === 7 && !c.act && f < 0.2) c.act = { kind: 'twirl', t: 0, dur: BEAT * 0.95, dir: side };
  } else if (mode === 'swim' || mode === 'fly') {
    const fly = mode === 'fly', pace = (fly ? 230 : 180) * (0.8 + 0.4 * c.lane) * clamp(c.k * 0.5 + 0.6, 0.7, 1.1);
    const room = w.H - size, lane = room * (fly ? 0.12 + 0.62 * c.lane : 0.18 + 0.68 * c.lane) + size / 2;
    c.timer < 0 && (c.timer = 4 + rnd() * 5);
    const y = lane + Math.sin(w.t * (fly ? 0.9 : 0.7) + c.index * 1.9) * Math.min(room * 0.16, 130);
    c.vx += (c.dir * pace - c.vx) * soft(2.2);
    c.vy += (clamp((y - c.y) * 1.6, -360, 360) - c.vy) * soft(3);
    c.x += c.vx * dt;
    c.y += c.vy * dt + (fly ? Math.cos(c.flap) * 46 * dt : 0);
    c.phase += dt * (fly ? 4 : 7.5);
    c.flap += dt * (fly ? 9 + clamp(-c.vy / 40, 0, 6) : 5);
    wave = fly ? 0.045 : 0.15;
    c.syT = 1 + (fly ? 0.05 * Math.sin(c.flap) : 0.03 * Math.sin(c.phase));
    c.bendT = clamp(c.vx / 1400, -0.2, 0.2) * (fly ? 1 : 0.5);
    rotT = clamp((c.vy / 700) * c.dir, -0.2, 0.2);
  } else if (mode === 'roll') {
    // rolls along, a little slower where the way is up over a corner
    const speed = 330 * (0.75 + 0.5 * c.lane), r = Math.max(40, c.R * c.k * 0.8);
    c.vx += (c.dir * speed - c.vx) * soft(2.4);
    c.x += c.vx * dt;
    c.rot += (c.vx / r) * dt;
    const y = c.ground - support(c, c.rot);
    c.y += (y - c.y) * soft(26);
    c.syT = 1;
  } else if (mode === 'sleep') {
    c.x += (c.spot - c.x) * soft(1.6);
    const calm = Math.sin(w.t * 1.8 + c.index);
    c.syT = 0.95 + 0.045 * calm;
    c.bendT = 0.1 * (c.facing || 1) + 0.02 * calm;
    c.y += (c.ground - c.hh * c.k - c.y) * soft(10);
    if (c.timer < 0) {
      c.timer = 1.6 + rnd();
      if (c.shut > 0.8) w.events.push({ type: 'z', c });
    }
  }
  if (c.act?.kind === 'twirl') {
    const k = c.act.t / c.act.dur;
    c.sxT = Math.cos(easeInOut(k) * TAU);
  } else c.sxT = 1;

  // springs
  const n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n;
  for (let i = 0; i < n; i++) {
    c.vsy += (300 * (c.syT - c.sy) - 13 * c.vsy) * h;
    c.sy += c.vsy * h;
    c.vbend += (170 * (c.bendT - c.bend) - 11 * c.vbend) * h;
    c.bend += c.vbend * h;
  }
  c.sy = clamp(c.sy, 0.55, 1.4);
  c.bend = clamp(c.bend, -0.7, 0.7);
  c.sx = clamp(1 / Math.sqrt(c.sy), 0.82, 1.32) * c.sxT;
  c.sway += (sway - c.sway) * soft(5);
  c.wave += (wave - c.wave) * soft(4);
  if (mode !== 'roll' || c.held || c.state === 'wake') c.rot += (rotT - c.rot) * soft(5);

  const side = c.state === 'wake' ? 0 : keep(c, w);
  if (side && side === c.dir && !c.held) {
    if (mode === 'roll') {
      c.vx = -c.vx * 0.5;
      c.vsy = -2;
      w.events.push({ type: 'bump', c });
    }
    if (floats || mode === 'hop') turn(c, -side);
  }
}

function hop(c, w, dt, gy, size, soft) {
  if (c.state === 'rest') {
    c.syT = 1 + 0.02 * Math.sin(w.t * 5 + c.index);
    c.bendT = 0;
    c.vx = c.vy = 0;
    c.y += (gy - c.y) * soft(16);
    if (c.timer < 0) {
      c.state = 'crouch';
      c.timer = 0.17;
    }
  } else if (c.state === 'crouch') {
    c.syT = 0.66;
    c.y += (gy - c.y) * soft(16);
    if (c.timer < 0) {
      const room = gy - c.hh * c.k * 1.12 - 16;
      const up = clamp(size * 0.22 + 110 + w.rnd() * 90, 50, Math.max(50, room)) * (c.high ? 1.6 : 1);
      c.high = false;
      const v = Math.sqrt(2 * G * Math.min(up, Math.max(50, room))), air = (2 * v) / G;
      const wide = c.hw * c.k + 30;
      if (Math.abs(c.goal - c.x) < 90 || w.rnd() < 0.12) c.goal = wide + w.rnd() * Math.max(0, w.W - 2 * wide);
      turn(c, c.goal > c.x ? 1 : -1);
      c.vx = (c.dir * Math.min(Math.abs(c.goal - c.x), 110 + w.rnd() * 170)) / air;
      c.vy = -v;
      c.vsy = 4;
      c.state = 'air';
      w.events.push({ type: 'jump', c });
    }
  } else {
    c.vy += G * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.syT = 1 + clamp(Math.abs(c.vy) / 9000, 0, 0.16);
    c.bendT = clamp(-c.vx / 1500, -0.25, 0.25);
    if (c.y >= gy && c.vy > 0) {
      w.events.push({ type: 'land', c, v: c.vy });
      c.y = gy;
      c.vsy = -clamp(c.vy / 330, 1.5, 6);
      c.jelly = 0.5;
      c.vy = 0;
      c.state = 'rest';
      c.timer = 0.12 + w.rnd() * 0.45;
    }
  }
}

// let go by the finger: it may be thrown, but not too hard
export function drop(c) {
  c.held = null;
  c.vx = clamp(c.vx, -900, 900);
  c.vy = clamp(c.vy, -1100, 900);
}

// tapped: something funny, never the same twice in a row
export const ACTS = ['spin', 'puff', 'tickle', 'jump'];
export function poke(w, c, kind) {
  if (!kind) {
    const list = ACTS.filter((a) => a !== c.last && !(a === 'spin' && c.mode === 'roll'));
    kind = list[Math.floor(w.rnd() * list.length)];
  }
  c.last = kind;
  c.happy = 1.5;
  if (kind === 'jump') {
    c.high = true;
    if (c.mode === 'hop' && c.state !== 'air') (c.state = 'crouch'), (c.timer = 0.12);
    else if (c.mode === 'swim' || c.mode === 'fly') c.vy = -620;
    else if (c.mode !== 'hop' && c.state !== 'wake') (c.state = 'fall'), (c.vy = -Math.sqrt(2 * G * 0.8 * clamp(c.hh * c.k * 0.5, 60, 240)));
    c.vsy = 3;
  } else c.act = { kind, t: 0, dur: kind === 'spin' ? 0.75 : 0.9, dir: w.rnd() < 0.5 ? -1 : 1 };
  return kind;
}

export function advance(w, dt) {
  dt = Math.min(dt, 0.05);
  const n = Math.max(1, Math.ceil(dt / 0.0175));
  for (let i = 0; i < n; i++) {
    w.t += dt / n;
    w.beat += dt / n / BEAT;
    for (const c of w.creatures) step(c, w, dt / n);
  }
  const ev = w.events;
  w.events = [];
  return ev;
}
