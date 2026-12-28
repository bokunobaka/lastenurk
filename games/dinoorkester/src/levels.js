// The 25 levels. A tune is a line of tokens (src/band.js: who sings) with an optional length:
//   "3" one beat   "3." half   "3~" one and a half   "3-" two   "3*" three   "3=" four
// Kinds of level:
//   echo    { who, lens }     made-up tunes (makeRounds, from a seed), one per number in lens
//           { grow: [2, 5] }  one tune that gets a note longer every round
//   rhythm  { pool }          drum patterns: one is picked from each list
//   tune    { phrases }       a real tune, phrase by phrase, on big Stella's plates
// guide: the notes to play stay coloured (play by colour); otherwise only grey dots show how many and how fast.
// The songs are all old and free: folk songs and nursery tunes, and Beethoven. The last one was made up for this game.
export const levels = [
  { kind: 'echo', who: 'bp', lens: [2, 2, 2], guide: true, beat: 720, tip: 'tip.first' },
  { kind: 'echo', who: 'bp', lens: [2, 2, 3], beat: 680, tip: 'tip.memory' },
  { kind: 'echo', who: 'brp', lens: [2, 3, 3], beat: 660 },
  { kind: 'echo', who: 'btp', lens: [3, 3, 3], beat: 640, tip: 'tip.tipi' },
  { kind: 'echo', who: 'brp', lens: [3, 3, 4], beat: 620 },
  { kind: 'echo', who: 'btrp', lens: [3, 3, 4], beat: 620, tip: 'tip.four' },
  { kind: 'echo', who: 'bsp', grow: [2, 4], beat: 620, tip: 'tip.grow' },
  { kind: 'echo', who: 'trsp', lens: [3, 4, 4], beat: 600 },
  { kind: 'echo', who: 'btrsp', lens: [4, 4, 4], beat: 600, tip: 'tip.five' },
  { kind: 'echo', who: 'btrsp', grow: [2, 5], beat: 600, tip: 'tip.grow' },

  { kind: 'rhythm', beat: 620, tip: 'tip.drum', pool: [['a a'], ['a a a'], ['a- a a', 'a a- a'], ['a a a a', 'a- a a a']] },
  { kind: 'rhythm', beat: 640, tip: 'tip.fast', pool: [['a. a. a'], ['a a. a.', 'a. a. a'], ['a a. a. a'], ['a. a. a a', 'a a a. a. a']] },
  { kind: 'rhythm', beat: 620, tip: 'tip.two', pool: [['a k', 'k a'], ['a k k', 'a a k'], ['a k a k', 'a a k k'], ['a k k a', 'k a a k']] },
  { kind: 'rhythm', beat: 640, pool: [['a k k', 'k k a'], ['a k. k. a', 'a. a. k a'], ['a k. k. k', 'a. a. k k'], ['a k. k. a k', 'a. a. k a k']] },
  { kind: 'echo', who: 'abrp', lens: [3, 4, 5], beat: 600, tip: 'tip.mixed' },
  { kind: 'rhythm', beat: 640, tip: 'tip.three', pool: [['a k c', 'c k a'], ['a c k c', 'a k c c'], ['a c. c. k c', 'a k. k. a c'], ['a c. c. k c a', 'a. a. k c c a']] },

  { kind: 'tune', song: 'buns', guide: true, beat: 560, tip: 'tip.plates', phrases: ['3 2 1-', '3 2 1-', '1. 1. 1. 1. 2. 2. 2. 2.', '3 2 1-'] },
  { kind: 'tune', song: 'moon', guide: true, beat: 540, phrases: ['1 1 1 2', '3- 2-', '1 3 2 2 1=', '1 1 1 2 3- 2-', '1 3 2 2 1='] },
  { kind: 'tune', song: 'lamb', guide: true, beat: 520, phrases: ['3 2 1 2 3 3 3-', '2 2 2- 3 5 5-', '3 2 1 2 3 3 3 3', '2 2 3 2 1='] },
  { kind: 'tune', song: 'hans', guide: true, beat: 500, phrases: ['5 3 3- 4 2 2-', '1 2 3 4 5 5 5-', '5 3 3- 4 2 2-', '1 3 5 5 1='] },
  { kind: 'tune', song: 'joy', guide: true, beat: 520, phrases: ['3 3 4 5 5 4 3 2', '1 1 2 3 3~ 2. 2-', '3 3 4 5 5 4 3 2', '1 1 2 3 2~ 1. 1-'] },
  { kind: 'tune', song: 'star', guide: true, beat: 520, phrases: ['1 1 5 5 6 6 5-', '4 4 3 3 2 2 1-', '5 5 4 4 3 3 2-', '1 1 5 5 6 6 5-', '4 4 3 3 2 2 1-'] },
  { kind: 'tune', song: 'bridge', guide: true, beat: 540, phrases: ['5~ 6. 5 4 3 4 5-', '2 3 4- 3 4 5-', '5~ 6. 5 4 3 4 5-', '2- 5- 3 1*'] },
  { kind: 'tune', song: 'jaan', guide: true, beat: 540, phrases: ['1 2 3 1 1 2 3 1', '3 4 5- 3 4 5-', '5. 6. 5. 4. 3 1', '5. 6. 5. 4. 3 1', '1 0 1- 1 0 1-'] },
  { kind: 'tune', song: 'march', band: true, beat: 540, phrases: ['b a t a', 'r. r. s p-', 'p s r t-', 'a. a. b t r-', 'b t r s p-'] },
];

const LEN = { '.': 0.5, '~': 1.5, '-': 2, '*': 3, '=': 4 };
// "3 3. 2-" -> [{ tok, at, len }] with at and len in beats
export function parse(line) {
  let at = 0;
  return line.split(' ').map((w) => {
    const long = LEN[w.at(-1)], tok = long ? w.slice(0, -1) : w, len = long || 1;
    const n = { tok, at, len };
    at += len;
    return n;
  });
}
export const beatsOf = (phrase) => phrase.at(-1).at + phrase.at(-1).len;

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a made-up tune: at least two different dinosaurs, nobody three times running; `must` have to be in it
function madeUp(who, n, rnd, must = []) {
  for (;;) {
    const s = Array.from({ length: n }, () => who[Math.floor(rnd() * who.length)]);
    if (new Set(s).size < 2 || s.some((x, i) => i > 1 && x === s[i - 1] && x === s[i - 2])) continue;
    if (must.every((m) => s.includes(m))) return s;
  }
}

// who can be tapped in a level, in the order they stand on the stage
export function targets(lv) {
  if (lv.kind === 'echo') return [...lv.who];
  const used = new Set((lv.pool ? lv.pool.flat() : lv.phrases).flatMap((l) => parse(l).map((n) => n.tok)));
  return (lv.band ? [...'btrspa'] : [...'0123456akc']).filter((t) => used.has(t));
}

// the phrases of a level: [[{ tok, at, len }]]
export function makeRounds(lv, seed) {
  const rnd = rng(seed + 1);
  if (lv.phrases) return lv.phrases.map(parse);
  if (lv.pool) return lv.pool.map((p) => parse(p[Math.floor(rnd() * p.length)]));
  const who = [...lv.who];
  if (lv.grow) {
    const [a, b] = lv.grow;
    let s;
    do s = madeUp(who, b, rnd);
    while (s[0] === s[1]);
    return Array.from({ length: b - a + 1 }, (_, i) => parse(s.slice(0, a + i).join(' ')));
  }
  // every dinosaur gets to sing in the level: those not heard yet have to come into the last tunes
  const out = [], left = new Set(who);
  lv.lens.forEach((n, i) => {
    const room = lv.lens.slice(i + 1).reduce((a, b) => a + b, 0);
    const must = [...left].slice(0, Math.max(0, Math.min(n, left.size - room)));
    let s;
    do s = madeUp(who, n, rnd, i === lv.lens.length - 1 ? [...left] : must);
    while (out.at(-1) === s.join(' ')); // not the same tune twice running
    s.forEach((t) => left.delete(t));
    out.push(s.join(' '));
  });
  return out.map(parse);
}

// Rhythm is never a mistake: only which drum and how many count. But when the child also keeps the long and short gaps,
// Anki does an extra twirl. Very loose on purpose: any speed from half to twice as fast, each gap up to 45 % or a quarter
// of a second off. taps: times in seconds. Only asked where the pattern has long and short gaps at all.
export function inGroove(phrase, taps, beat) {
  const want = phrase.slice(1).map((n, i) => (n.at - phrase[i].at) * beat);
  const got = taps.slice(1).map((t, i) => t - taps[i]);
  if (want.length !== got.length || want.length < 2 || new Set(want).size < 2) return false;
  const speed = got.reduce((a, b) => a + b, 0) / want.reduce((a, b) => a + b, 0);
  if (speed < 0.5 || speed > 2) return false;
  // a short gap must also be shorter than a long one
  const max = Math.max(...want), min = Math.min(...want), avg = (v) => {
    const g = got.filter((_, i) => want[i] === v);
    return g.reduce((a, b) => a + b, 0) / g.length;
  };
  if (avg(max) < avg(min) * 1.05) return false;
  return got.every((g, i) => Math.abs(g / speed - want[i]) <= Math.max(0.45 * want[i], 0.25));
}

export const starsFor = (mistakes) => (mistakes <= 2 ? 3 : mistakes <= 6 ? 2 : 1);

// the bass under the concert at the end: for every two beats the chord (of C major) that fits the tune best
const CHORDS = [[48, [0, 4, 7]], [55, [7, 11, 2, 5]], [53, [5, 9, 0]]];
export function bassLine(phrases, midiOf) {
  const out = [];
  let start = 0;
  phrases.forEach((ph, k) => {
    const len = Math.ceil(beatsOf(ph) / 4) * 4;
    for (let b = 0; b < len; b += 2) {
      const score = ([root, notes], i) => {
        let s = -i * 0.1;
        for (const n of ph) {
          const m = midiOf(n.tok);
          if (m == null) continue;
          const over = Math.min(n.at + n.len, b + 2) - Math.max(n.at, b);
          if (over > 0) s += (notes.includes(m % 12) ? 1 : -1) * over * (n.at <= b ? 1.5 : 1);
        }
        return s;
      };
      const last = k === phrases.length - 1 && b === len - 2;
      out.push({ at: start + b, midi: last ? 48 : CHORDS.map((c, i) => [score(c, i), c[0]]).sort((x, y) => y[0] - x[0])[0][1] });
    }
    start += len;
  });
  return { bass: out, beats: start };
}
