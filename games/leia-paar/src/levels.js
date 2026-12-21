// The levels of Leia paar. Each level is a set of pairs (more than it needs, so every game deals a
// different set), how many pairs are dealt, and what makes two cards a pair:
//   same     the same picture twice
//   shadow   a picture and its shadow
//   baby     a big animal (the mother) and a small one (the baby)
//   colour   a splash of paint and a thing of that colour
//   food     an animal and what it likes to eat
//   dots     dots and the numeral
//   letters  a capital and a small letter
// Stars: turns (two cards turned over = one turn) against a fair limit; see limits(). Never a fail.

const same = (...ids) => ids.map((id) => [{ pic: id }, { pic: id }]);
const shadow = (...ids) => ids.map((id) => [{ pic: id }, { pic: id, shadow: true }]);
const baby = (...ids) => ids.map((id) => [{ pic: id, big: true }, { pic: id, small: true }]);
const colour = (list) => Object.entries(list).map(([c, id]) => [{ colour: c }, { pic: id }]);
const food = (list) => Object.entries(list).map(([who, what]) => [{ pic: who }, { pic: what }]);
const dots = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => [{ dots: a + k }, { num: a + k }]);
const letters = (s) => [...s].map((L) => [{ text: L }, { text: L.toLowerCase() }]);

// card backs, one colour per theme: [colour, darker]
export const BACKS = {
  red: ['#ff8f8f', '#d95858'], blue: ['#7cc4f0', '#4f9fd1'], green: ['#7ccf6a', '#4f9e45'], orange: ['#ffb15c', '#e08f3c'],
  pink: ['#ff9fc8', '#e070a2'], purple: ['#b99af0', '#8a6cc9'], yellow: ['#f5c04a', '#d49a1c'], teal: ['#5fcfbf', '#3fa597'],
};

const RAW = [
  { name: ['Puuviljad', 'Fruit'], kind: 'same', n: 2, back: 'red', icon: 'õun', peek: true, pairs: same('õun', 'banaan', 'pirn', 'maasikas') },
  { name: ['Lemmikloomad', 'Pets'], kind: 'same', n: 3, back: 'blue', icon: 'kass', peek: true, pairs: same('kass', 'koer', 'jänes', 'hiir', 'part') },
  { name: ['Dinosaurused', 'Dinosaurs'], kind: 'same', n: 3, back: 'green', icon: 'rex', pairs: same('rex', 'tipi', 'stella', 'anki', 'pteri', 'bruuno') },
  { name: ['Sõidukid', 'Things that go'], kind: 'same', n: 4, back: 'orange', icon: 'auto', pairs: same('auto', 'buss', 'rong', 'lennuk', 'laev', 'rakett') },
  { name: ['Mänguasjad', 'Toys'], kind: 'same', n: 4, back: 'pink', icon: 'mõmmi', pairs: same('pall', 'õhupall', 'tuulelohe', 'robot', 'mõmmi', 'trumm') },
  { name: ['Pilt ja vari', 'Picture and shadow'], kind: 'shadow', n: 4, back: 'purple', icon: 'täht',
    pairs: shadow('auto', 'banaan', 'täht', 'õhupall', 'jänes', 'süda', 'kroon', 'lill') },
  { name: ['Loomaaias', 'At the zoo'], kind: 'same', n: 5, back: 'yellow', icon: 'lõvi', pairs: same('ahv', 'elevant', 'lõvi', 'sebra', 'pingviin', 'hobune') },
  { name: ['Kõik dinod', 'All the dinosaurs'], kind: 'same', n: 6, back: 'green', icon: 'bruuno', pairs: same('rex', 'tipi', 'stella', 'anki', 'pteri', 'bruuno') },
  { name: ['Ema ja poeg', 'Mother and baby'], kind: 'baby', n: 5, back: 'orange', icon: 'elevant',
    pairs: baby('elevant', 'kass', 'koer', 'jänes', 'part', 'siga', 'lõvi', 'ahv') },
  { name: ['Metsas', 'In the woods'], kind: 'same', n: 6, back: 'teal', icon: 'siil', pairs: same('siil', 'orav', 'rebane', 'seen', 'tigu', 'mesilane', 'öökull', 'lill') },
  { name: ['Täpid ja numbrid', 'Dots and numbers'], kind: 'dots', n: 5, back: 'blue', icon: { dots: 3 }, pairs: dots(1, 5) },
  { name: ['Printsess Frida loss', 'Princess Frida’s castle'], kind: 'same', n: 6, back: 'pink', icon: 'frida',
    pairs: same('frida', 'kroon', 'loss', 'ükssarvik', 'süda', 'täht') },
  { name: ['Värvid', 'Colours'], kind: 'colour', n: 6, back: 'purple', icon: { colour: 'red' },
    pairs: colour({ red: 'tomat', yellow: 'banaan', green: 'konn', blue: 'vaal', orange: 'porgand', purple: 'viinamarjad', pink: 'siga', brown: 'mõmmi' }) },
  { name: ['Meri', 'The sea'], kind: 'same', n: 7, back: 'blue', icon: 'vaal', pairs: same('kala', 'vaal', 'delfiin', 'krabi', 'laev', 'pingviin', 'part') },
  { name: ['Kes mida sööb?', 'Who eats what?'], kind: 'food', n: 6, back: 'yellow', icon: 'juust',
    pairs: food({ jänes: 'porgand', ahv: 'banaan', hiir: 'juust', koer: 'kont', mesilane: 'lill', orav: 'tammetõru', kass: 'kala', siil: 'seen' }) },
  { name: ['Suur ja väike täht', 'Big and small letters'], kind: 'letters', n: 6, back: 'teal', icon: { text: 'Aa' }, pairs: letters('ABEGHRTM') },
  { name: ['Puuviljad ja köögiviljad', 'Fruit and vegetables'], kind: 'same', n: 8, back: 'red', icon: 'maasikas',
    pairs: same('õun', 'banaan', 'pirn', 'ananass', 'tomat', 'porgand', 'viinamarjad', 'maasikas', 'apelsin') },
  { name: ['Varjud', 'Shadows'], kind: 'shadow', n: 9, back: 'purple', icon: 'rakett',
    pairs: shadow('auto', 'banaan', 'täht', 'õhupall', 'jänes', 'süda', 'kroon', 'elevant', 'rakett', 'lennuk', 'tuulelohe', 'pirn', 'kass', 'stella') },
  { name: ['Emad ja pojad', 'Mothers and babies'], kind: 'baby', n: 8, back: 'orange', icon: 'part',
    pairs: baby('elevant', 'kass', 'koer', 'jänes', 'part', 'siga', 'lõvi', 'ahv', 'konn', 'siil', 'rebane', 'pingviin', 'tipi') },
  { name: ['Kõik sõbrad', 'All the friends'], kind: 'same', n: 10, back: 'pink', icon: 'täht',
    pairs: same('frida', 'rex', 'tipi', 'stella', 'anki', 'pteri', 'bruuno', 'ükssarvik', 'kass', 'koer', 'mõmmi', 'robot', 'siil', 'lõvi', 'pingviin', 'loss') },
];

// turns for 3 and for 2 stars: about what a child who remembers well / now and then needs
// (tools/check-levels.mjs plays many deals with such players); pairs that are not the same picture get one more
export function limits(lv) {
  const extra = lv.kind === 'same' ? 0 : 1;
  return { three: 2 * lv.n + 1 + extra, two: 3 * lv.n + 2 + extra };
}
export const starsFor = (lv, turns) => {
  const L = limits(lv);
  return turns <= L.three ? 3 : turns <= L.two ? 2 : 1;
};

export const levels = RAW.map((l, index) => ({ ...l, index }));

// a small seeded random (mulberry32), so ?seed=N deals the same cards every time
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// a level's cards for one game: n pairs picked from its set, both halves of each, shuffled.
// Each card: { pair, set, face, half } (set = the pair's place in lv.pairs, half 0 / 1 = which side of it)
export function deal(lv, seed) {
  const rnd = rng(seed);
  const picked = shuffle(lv.pairs.map((_, k) => k), rnd).slice(0, lv.n);
  const cards = picked.flatMap((k, pair) => lv.pairs[k].map((face, half) => ({ pair, set: k, face, half })));
  shuffle(cards, rnd);
  // no pair right next to each other in reading order, when it can be helped (it looks too easy)
  for (let tries = 0; tries < 20 && cards.some((c, i) => i && cards[i - 1].pair === c.pair); tries++) shuffle(cards, rnd);
  return cards;
}
