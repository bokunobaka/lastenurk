// Every picture and its word: [Estonian, English, what it does when its word is ready].
// null = not used in that language (its name is unclear or too long there). The pictures are in src/pics.js under the
// same id. Names a 5-year-old would say too: no pig (siga, põrsas or notsu?), no cake (kook or tort?).
// Moves (src/main.js, MOVES): drive, hop, fly, swim, spin, shake, grow, nod, roll

export const WORDS = {
  // three letters
  uss: ['uss', 'worm', 'swim'],
  uks: ['uks', 'door', 'nod'],
  puu: ['puu', 'tree', 'nod'],
  kuu: ['kuu', 'moon', 'grow'],
  luu: ['luu', 'bone', 'spin'],
  suu: ['suu', null, 'grow'],
  õun: ['õun', 'apple', 'roll'],
  ahv: ['ahv', 'monkey', 'hop'],
  // four
  auto: ['auto', 'car', 'drive'],
  buss: ['buss', 'bus', 'drive'],
  hiir: ['hiir', 'mouse', 'drive'],
  iglu: ['iglu', 'igloo', 'grow'],
  kass: ['kass', 'cat', 'hop'],
  koer: ['koer', 'dog', 'hop'],
  kala: ['kala', 'fish', 'swim'],
  kana: ['kana', 'hen', 'hop'],
  karp: ['karp', 'box', 'shake'],
  karu: ['karu', 'bear', 'nod'],
  kelk: ['kelk', null, 'drive'], // sled or sledge?
  kell: ['kell', 'clock', 'shake'],
  konn: ['konn', 'frog', 'hop'],
  laev: ['laev', 'ship', 'swim'],
  lehm: ['lehm', 'cow', 'nod'],
  lill: ['lill', 'flower', 'grow'],
  loss: ['loss', 'castle', 'grow'],
  lõvi: ['lõvi', 'lion', 'shake'],
  maja: ['maja', 'house', 'hop'],
  mesi: ['mesi', 'honey', 'shake'],
  muna: ['muna', 'egg', 'roll'],
  müts: ['müts', 'hat', 'fly'],
  nool: ['nool', null, 'drive'],
  nööp: ['nööp', 'button', 'spin'],
  orav: ['orav', null, 'hop'],
  paat: ['paat', 'boat', 'swim'],
  palk: ['palk', 'log', 'roll'],
  pall: ['pall', 'ball', 'roll'],
  part: ['part', 'duck', 'swim'],
  piim: ['piim', 'milk', 'shake'],
  pirn: ['pirn', 'pear', 'nod'],
  rong: ['rong', 'train', 'drive'],
  sall: ['sall', null, 'nod'],
  seen: ['seen', null, 'grow'],
  siil: ['siil', null, 'roll'],
  sokk: ['sokk', 'sock', 'hop'],
  süda: ['süda', 'heart', 'grow'],
  tass: ['tass', 'cup', 'shake'],
  tigu: ['tigu', 'snail', 'drive'],
  tool: ['tool', 'chair', 'hop'],
  täht: ['täht', 'star', 'spin'],
  vaal: ['vaal', 'whale', 'swim'],
  vesi: ['vesi', null, 'shake'],
  võti: ['võti', 'key', 'spin'],
  // five and more
  eesel: ['eesel', 'donkey', 'nod'],
  ingel: ['ingel', 'angel', 'fly'],
  juust: ['juust', 'cheese', 'hop'],
  jänes: ['jänes', 'rabbit', 'hop'],
  kroon: ['kroon', 'crown', 'spin'],
  päike: ['päike', 'sun', 'spin'],
  robot: ['robot', 'robot', 'shake'],
  sebra: ['sebra', 'zebra', 'nod'],
  tomat: ['tomat', 'tomato', 'roll'],
  trumm: ['trumm', 'drum', 'shake'],
  voodi: ['voodi', 'bed', 'hop'],
  ämber: ['ämber', 'bucket', 'shake'],
  banaan: ['banaan', 'banana', 'spin'],
  hammas: ['hammas', 'tooth', 'hop'],
  hobune: ['hobune', 'horse', 'nod'],
  jäätis: ['jäätis', null, 'grow'],
  lennuk: ['lennuk', null, 'fly'],
  lusikas: ['lusikas', 'spoon', 'spin'],
  porgand: ['porgand', 'carrot', 'hop'],
  raamat: ['raamat', 'book', 'grow'],
  rakett: ['rakett', 'rocket', 'fly'],
  rebane: ['rebane', 'fox', 'hop'],
  elevant: ['elevant', null, 'nod'],
  ämblik: ['ämblik', 'spider', 'shake'],
  öökull: ['öökull', 'owl', 'fly'],
  mesilane: [null, 'bee', 'fly'],
  nahkhiir: [null, 'bat', 'fly'],
  kelluke: [null, 'bell', 'shake'],
  tuulelohe: [null, 'kite', 'fly'],
};

const K = (lang) => (lang === 'en' ? 1 : 0);
const BY = [0, 1].map((k) => new Map(Object.entries(WORDS).filter(([, w]) => w[k]).map(([id, w]) => [w[k], { id, word: w[k], move: w[2] }])));
// the picture of a word: { id, word, move }
export const find = (word, lang) => BY[K(lang)].get(word);
export const all = (lang) => [...BY[K(lang)].values()];

const VOWELS = { et: 'aeiouõäöü', en: 'aeiou' };
export const isVowel = (ch, lang) => VOWELS[lang].includes(ch.toLowerCase());
