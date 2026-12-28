// The stage: puts the dinosaurs on it, moves them when they play, and tells which one a finger is on.
// One loop moves everything (a tail, a head, a plate per note) by setting transforms; it stops when nobody moves.
import * as A from './art.js';
import { TOKENS, colourOf } from './band.js';

const NS = 'http://www.w3.org/2000/svg';
const HIT = 460; // how long a note moves its player, ms
// quick up, slow and a little springy down
const hitCurve = (ms) => (ms < 0 || ms > HIT ? 0 : ms < 55 ? ms / 55 : Math.cos(((ms - 55) / (HIT - 55)) * Math.PI * 1.5) * (1 - (ms - 55) / (HIT - 55)));
const pivot = (el) => el.dataset.p.split(' ').map(Number);

export function makeStage(board, onTap) {
  let actors = [], W = 0, H = 0, raf = 0, beat = null, listening = false, fx = null, k = 1;

  // spec: { W, H, floorY, list: [{ who, x, y, scale, big: [tokens] | null, toks: [tokens], w, cell: [x, y, w, h], quiet }] }
  function build(spec) {
    ({ W, H } = spec);
    board.setAttribute('viewBox', `0 0 ${W} ${H}`);
    k = spec.k;
    board.innerHTML = `${A.backdrop(W, H, spec.floorY)}${A.lamps(W)}<g id="actors"></g><g id="strip"></g><g id="fx"></g>`;
    fx = board.querySelector('#fx');
    const root = board.querySelector('#actors');
    actors = spec.list.map((s) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', `actor ${s.who}${s.big ? ' big' : ''}${s.quiet ? ' quiet' : ''}`);
      g.setAttribute('transform', `translate(${s.x} ${s.y}) scale(${s.scale})`);
      const [bx, by, bw, bh] = s.box, cx = bx + bw / 2;
      const art = s.big ? (s.who === 'stella' ? A.bigStella(s.big) : A.bigAnki(s.big)) : A.dino(s.who);
      const c = s.cell;
      // the whole cell can be tapped, not only the drawing
      const hits = s.quiet
        ? ''
        : s.big
          ? s.big.map((t) => { const [x, w] = column(s, t); return `<rect data-hit="${t}" x="${x}" y="${by - 40}" width="${w}" height="${bh + 70}" fill="transparent"/>`; }).join('')
          : `<rect data-hit="${s.toks.join(' ')}" x="${(c[0] - s.x) / s.scale}" y="${(c[1] - s.y) / s.scale}" width="${c[2] / s.scale}" height="${c[3] / s.scale}" fill="transparent"/>`;
      g.innerHTML = `<g transform="translate(${cx} 0)">${A.podium(s.who, bw * 0.47)}</g>
        <ellipse class="halo" cx="${cx}" cy="${by + bh / 2}" rx="${bw * 0.62}" ry="${bh * 0.66}" fill="url(#halo)" opacity="0"/>
        <g class="jump"><g class="${s.who === 'pteri' ? 'hover' : ''}">${art}</g></g>${hits}`;
      root.append(g);
      const part = (sel) => [...g.querySelectorAll(sel)].map((el) => ({ el, p: pivot(el), tok: el.dataset.tok, t0: -1e9 }));
      const a = {
        ...s, g, cx, jump: g.querySelector('.jump'), halo: g.querySelector('.halo'), t0: -1e9, sad: 0,
        head: part('.head')[0], tail: part('.tail')[0], wl: part('.wingL')[0], wr: part('.wingR')[0], plates: part('.plate'), drums: part('.drum'), horn: part('.horn')[0],
      };
      // eyes blink now and then, not all together
      g.querySelectorAll('.blink').forEach((el) => (el.style.animationDelay = `${-Math.random() * 5}s`));
      return a;
    });
    if (!board.querySelector('defs')) board.insertAdjacentHTML('afterbegin', `<defs><radialGradient id="halo"><stop offset="0" stop-color="#fffbe0" stop-opacity=".95"/><stop offset=".55" stop-color="#ffe9a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient></defs>`);
    setListening(listening);
    frame(performance.now());
  }
  // a big one's columns side by side, in its own coordinates: [x, width]
  function column(s, t) {
    if (s.who === 'stella') {
      const i = s.big.indexOf(t), n = s.big.length, x = A.plateX(n, i);
      return [x - 41 - (i ? 0 : 25), 82 + (i ? 0 : 25) + (i === n - 1 ? 25 : 0)];
    }
    return { a: [-275, 440], k: [170, 126], c: [298, 120] }[t];
  }
  const actorOf = (tok) => actors.find((a) => !a.quiet && a.toks.includes(tok)) || actors.find((a) => a.toks.includes(tok)) || actors.find((a) => a.who === TOKENS[tok].who);
  // where a token's place is on the board: for flying notes, glows and the test finger
  function spot(tok) {
    const a = actorOf(tok);
    if (!a) return null;
    const [bx, by, bw, bh] = a.box;
    let x = a.cx, y = by + bh * 0.45;
    if (a.big) {
      const [cx, w] = column(a, tok);
      x = a.who === 'anki' && tok === 'a' ? -120 : cx + w / 2;
      y = a.who === 'stella' ? by + 90 : -90;
    } else if (TOKENS[tok].zone !== undefined) {
      // free play: feet, tummy, head
      return { x: a.x + a.cx * a.scale, y: a.cell[1] + a.cell[3] * [0.84, 0.5, 0.16][TOKENS[tok].zone] };
    }
    return { x: a.x + x * a.scale, y: a.y + y * a.scale };
  }

  // ---------- moving ----------
  function wake() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  const turn = (part, deg, s = 1) => part && part.el.setAttribute('transform', `rotate(${deg.toFixed(2)} ${part.p[0]} ${part.p[1]})${s === 1 ? '' : ` translate(${part.p[0]} ${part.p[1]}) scale(${s.toFixed(3)}) translate(${-part.p[0]} ${-part.p[1]})`}`);
  function frame(now) {
    raf = 0;
    let busy = !!beat;
    // a gentle sway while the backing beat (or the concert) runs
    const phase = beat ? ((now - beat.t0) / beat.ms) * Math.PI : 0, sway = beat ? Math.sin(phase) : 0, bob = beat ? Math.abs(Math.sin(phase)) : 0;
    for (const a of actors) {
      const e = hitCurve(now - a.t0), up = Math.max(0, e), side = a.x > W / 2 ? 1 : -1;
      if (now - a.t0 < HIT) busy = true;
      else if (a.sing) (a.sing = false), a.g.classList.remove('sing');
      a.jump.setAttribute('transform', `translate(0 ${(-(a.big ? 5 : 16) * up - 7 * bob).toFixed(2)}) scale(${(1 - 0.025 * e).toFixed(4)} ${(1 + (a.big ? 0.02 : 0.05) * e).toFixed(4)})`);
      a.halo.setAttribute('opacity', (up * 0.95).toFixed(3));
      const h = a.who === 'anki' ? 0.5 : 1;
      turn(a.head, -7 * e * h + sway * 3 * side);
      if (a.who === 'anki') {
        // the club waits in the air and comes down on the drum
        const since = now - (a.drums[0]?.t0 ?? -1e9);
        const down = since < 45 ? since / 45 : since < 380 ? 1 - (since - 45) / 335 : 0;
        if (since < 400) busy = true;
        turn(a.tail, 26 - 25 * down + sway * 2);
      } else turn(a.tail, 5 * e + sway * 3);
      turn(a.wl, 26 * e + sway * 6);
      turn(a.wr, -26 * e - sway * 6);
      turn(a.horn, 0, 1 + 0.08 * up);
      for (const p of [...a.plates, ...a.drums]) {
        const u = hitCurve(now - p.t0);
        if (now - p.t0 < HIT) busy = true;
        else if (p.lit) (p.lit = false), p.el.classList.remove('lit');
        if (p.tok === 'c') turn(p, Math.sin((now - p.t0) / 22) * 9 * Math.max(0, 1 - (now - p.t0) / 300));
        else turn(p, 0, 1 + (p.tok === 'a' || p.tok === 'k' ? 0.07 : 0.13) * u);
      }
    }
    if (busy) wake();
  }
  // a note is played: its dinosaur sings, its plate or drum jumps, a little note flies up
  function hit(tok, { at, notes = true } = {}) {
    const a = actorOf(tok);
    if (!a) return;
    const now = performance.now();
    a.t0 = now;
    a.sing = true;
    a.g.classList.add('sing');
    a.g.classList.remove('hmm');
    if (a.big || a.who === 'anki') {
      const p = [...a.plates, ...a.drums].find((x) => x.tok === tok);
      if (p) (p.t0 = now), (p.lit = true), p.el.classList.add('lit');
    } else if (a.who === 'stella') a.plates.forEach((p, i) => (p.t0 = now + i * 28));
    if (notes) flyNote(at || spot(tok), colourOf(tok));
    wake();
  }
  // a tap that does not count now: only a small nod
  function nod(tok) {
    const a = actorOf(tok);
    if (a && performance.now() - a.t0 > HIT) (a.t0 = performance.now() - HIT * 0.42), wake();
  }
  let flying = 0;
  function flyNote(p, colour) {
    if (!p || flying > 14) return;
    flying++;
    const g = document.createElementNS(NS, 'g'), dx = (Math.random() - 0.5) * 90, tilt = (Math.random() - 0.5) * 50;
    g.innerHTML = `<g class="rise" style="--dx:${dx.toFixed(0)}px;--rot:${tilt.toFixed(0)}deg">${A.noteShape(colour, Math.random() < 0.4)}</g>`;
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y - 30).toFixed(1)}) scale(1.3)`);
    fx.append(g);
    setTimeout(() => (g.remove(), flying--), 1000);
  }
  function burst(p, n = 10, far = 120) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${p.x} ${p.y})`);
    g.innerHTML = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return `<g class="fling" style="--x:${(Math.cos(a) * far).toFixed(0)}px;--y:${(Math.sin(a) * far).toFixed(0)}px">${A.star5(0, 0, i % 2 ? 9 : 13, i % 2 ? '#fff' : '#ffd36b')}</g>`;
    }).join('');
    fx.append(g);
    setTimeout(() => g.remove(), 800);
  }
  // puzzled: a look up and a question mark
  function puzzled(tok, ms) {
    const a = actorOf(tok);
    if (!a) return;
    a.g.classList.remove('sing');
    a.sing = false;
    a.t0 = -1e9;
    a.g.classList.add('hmm');
    const g = document.createElementNS(NS, 'g'), right = { stella: 0.36, anki: a.big ? 0.0 : 0.3, pteri: 0.1, tipi: 0.1, bruuno: 0.47 }[a.who] ?? 0.2;
    const x = Math.min(W - 50, a.x + (a.cx + a.box[2] * right) * a.scale), y = Math.max(130, a.y + (a.who === 'stella' && a.big ? -210 : a.box[1] + 6) * a.scale);
    g.setAttribute('transform', `translate(${x} ${y})`);
    g.innerHTML = `<g class="q"><circle r="34" fill="#fff"/><text class="num" y="19" text-anchor="middle" font-size="54" fill="#e070a2">?</text></g>`;
    fx.append(g);
    setTimeout(() => (g.remove(), a.g.classList.remove('hmm')), ms);
    wake();
  }
  // the next one glows faintly
  function glow(tok) {
    board.querySelectorAll('.hintGlow').forEach((e) => e.remove());
    if (!tok) return;
    const a = actorOf(tok), p = spot(tok);
    let html;
    if (a.big) {
      const [x, w] = column(a, tok), y = a.who === 'stella' ? a.box[1] - 14 : a.box[1] + (tok === 'a' ? 0 : 20);
      html = `<rect class="hintGlow" x="${a.x + (x + 2) * a.scale}" y="${a.y + y * a.scale}" width="${(w - 4) * a.scale}" height="${(-y + 14) * a.scale}" rx="${26 * a.scale}"/>`;
    } else html = `<ellipse class="hintGlow" cx="${a.x + a.cx * a.scale}" cy="${a.y + (a.box[1] + a.box[3] / 2) * a.scale}" rx="${a.box[2] * 0.56 * a.scale}" ry="${a.box[3] * 0.62 * a.scale}"/>`;
    board.querySelector('#actors').insertAdjacentHTML('beforebegin', html);
  }
  function setListening(v) {
    listening = v;
    board.classList.toggle('listening', v);
  }
  function setBeat(ms, t0 = performance.now()) {
    beat = ms ? { ms, t0 } : null;
    wake();
  }
  const cheer = () => actors.forEach((a, i) => setTimeout(() => ((a.t0 = performance.now()), (a.sing = true), a.g.classList.add('sing'), wake()), i * 70));

  // ---------- fingers: sound starts the moment one touches, each finger on its own ----------
  board.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const el = e.target.closest?.('[data-hit]');
    if (!el) return onTap(null, null);
    const toks = el.dataset.hit.split(' '), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
    let tok = toks[0];
    if (toks.length > 1) {
      // three notes in one dinosaur: feet low, head high
      const r = el.getBoundingClientRect(), v = (e.clientY - r.top) / r.height;
      tok = toks[v > 0.67 ? 0 : v > 0.33 ? 1 : 2];
    }
    onTap(tok, { x: p.x, y: p.y });
  });
  const toScreen = (p) => {
    const q = new DOMPoint(p.x, p.y).matrixTransform(board.getScreenCTM());
    return { x: q.x, y: q.y };
  };
  return { build, hit, nod, spot, puzzled, glow, burst, cheer, setListening, setBeat, toScreen, size: () => ({ W, H }) };
}
