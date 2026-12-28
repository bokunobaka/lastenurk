// What Krooks sells and who comes to buy it. The pictures are shared with the other games (200 × 200 box around 0, 0).
import { PICS as WORDS } from '../../kobras-klots/src/pics.js';
import { PICS as PAIRS } from '../../leia-paar/src/art.js';
export const PICS = { ...PAIRS, ...WORDS };

// thing: the funny end it gets when it is sold (GAGS in main.js)
export const THINGS = {
  õun: 'eat', banaan: 'eat', porgand: 'eat', jäätis: 'eat', maasikas: 'eat', apelsin: 'eat', juust: 'eat', pirn: 'eat', tomat: 'eat', viinamarjad: 'eat', ananass: 'eat',
  müts: 'wear', kroon: 'wear', sokk: 'wear',
  õhupall: 'lift', tuulelohe: 'lift',
  pall: 'bounce',
  auto: 'ride', buss: 'ride', rong: 'ride',
  trumm: 'music', kell: 'music', kelluke: 'music', robot: 'music',
  vihmavari: 'rain',
  ämber: 'splash',
  lennuk: 'fly', rakett: 'fly',
  lill: 'sneeze',
};
// customer: { flip: mirrored so that it looks at Krooks; head: top of the head and mouth, in the picture; edge: the y in the
// picture that is level with the edge of the counter (what is below it is hidden); paws: colour of the paws on the edge }
export const CUSTOMERS = {
  rex: { flip: 1, head: [52, -84], mouth: [78, -38], edge: 70 },
  tipi: { flip: 1, head: [56, -40], mouth: [92, 6], edge: 42 },
  stella: { flip: 1, head: [78, -12], mouth: [94, 14], edge: 42 },
  bruuno: { flip: 1, head: [70, -94], mouth: [88, -64], edge: 72 },
  mõmmi: { head: [0, -92], mouth: [0, -14], edge: 62 },
  jänes: { head: [0, -46], mouth: [0, 24], edge: 62 },
  pingviin: { head: [0, -90], mouth: [0, -26], edge: 72 },
  siga: { head: [0, -66], mouth: [0, 34], edge: 72, paws: '#ff9fc8' },
  kass: { head: [0, -52], mouth: [0, 32], edge: 50, paws: '#ffb15c' },
  koer: { head: [0, -58], mouth: [0, 40], edge: 54, paws: '#e8c9a0' },
  elevant: { head: [0, -72], mouth: [0, 44], edge: 62, paws: '#a9a6c0' },
  lõvi: { head: [0, -90], mouth: [0, 26], edge: 66, paws: '#ffd36b' },
  ahv: { head: [0, -76], mouth: [0, 34], edge: 52, paws: '#a5714a' },
  lehm: { head: [0, -66], mouth: [0, 46], edge: 66, paws: '#fff' },
  orav: { head: [-34, -74], mouth: [-62, -22], edge: 72 },
  kana: { flip: 1, head: [42, -72], mouth: [74, -30], edge: 58 },
  krabi: { head: [0, -46], mouth: [0, 14], edge: 44 },
};
