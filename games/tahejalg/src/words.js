// Every picture and its word: [Estonian, English]. null = that picture is not used in that language.
// Most come from Tähejaht (games/tahejaht/src/words.js), a few are new. When a letter is traced, Tähti
// shows a picture whose word starts with it (and, in English, with its usual sound: cat for C, not chair).
// The picture is drawn in src/art.js under the same id. npm run check makes sure every word has a picture.

export const WORDS = {
  auto: ['auto', 'car'],
  ahv: ['ahv', 'monkey'],
  ananass: ['ananass', 'pineapple'],
  banaan: ['banaan', 'banana'],
  buss: ['buss', 'bus'],
  delfiin: ['delfiin', 'dolphin'],
  dinosaurus: ['dinosaurus', 'dinosaur'],
  elevant: ['elevant', 'elephant'],
  eesel: ['eesel', 'donkey'],
  hobune: ['hobune', 'horse'],
  hiir: ['hiir', 'mouse'],
  hammas: ['hammas', 'tooth'],
  iglu: ['iglu', 'igloo'],
  ingel: ['ingel', 'angel'],
  jänes: ['jänes', 'rabbit'],
  jäätis: ['jäätis', 'ice cream'],
  kass: ['kass', 'cat'],
  koer: ['koer', 'dog'],
  kala: ['kala', 'fish'],
  konn: ['konn', 'frog'],
  kell: ['kell', 'clock'],
  kroon: ['kroon', 'crown'],
  lill: ['lill', 'flower'],
  lõvi: ['lõvi', 'lion'],
  lusikas: ['lusikas', 'spoon'],
  lumememm: ['lumememm', 'snowman'],
  maja: ['maja', 'house'],
  muna: ['muna', 'egg'],
  müts: ['müts', 'hat'],
  mesilane: ['mesilane', 'bee'],
  nööp: ['nööp', 'button'],
  nool: ['nool', 'arrow'],
  orav: ['orav', 'squirrel'],
  pall: ['pall', 'ball'],
  päike: ['päike', 'sun'],
  puu: ['puu', 'tree'],
  part: ['part', 'duck'],
  porgand: ['porgand', 'carrot'],
  pirn: ['pirn', 'pear'],
  rong: ['rong', 'train'],
  raamat: ['raamat', 'book'],
  rebane: ['rebane', 'fox'],
  robot: ['robot', 'robot'],
  siil: ['siil', 'hedgehog'],
  seen: ['seen', 'mushroom'],
  sokk: ['sokk', 'sock'],
  sebra: ['sebra', 'zebra'],
  tool: ['tool', 'chair'],
  tigu: ['tigu', 'snail'],
  täht: ['täht', 'star'],
  tomat: ['tomat', 'tomato'],
  uss: ['uss', 'worm'],
  uks: ['uks', 'door'],
  vaal: ['vaal', 'whale'],
  võti: ['võti', 'key'],
  vihmavari: ['vihmavari', 'umbrella'],
  õun: ['õun', 'apple'],
  õhupall: ['õhupall', 'balloon'],
  ämber: ['ämber', 'bucket'],
  ämblik: ['ämblik', 'spider'],
  öökull: ['öökull', 'owl'],
  üks: ['üks', null], // English "one" starts with a w sound
  ükssarvik: ['ükssarvik', 'unicorn'],
  tuulelohe: [null, 'kite'], // Estonian children say "tuulelohe" or "lohe"
  // new in Tähejälg, for letters Tähejaht has no picture for
  giraff: ['giraff', 'giraffe'],
  flamingo: ['flamingo', 'flamingo'],
  vulkaan: ['vulkaan', 'volcano'],
  meduus: ['meduus', 'jellyfish'],
  pesa: ['pesa', 'nest'],
  jojo: ['jojo', 'yo-yo'],
  šokolaad: ['šokolaad', null], // English "chocolate" starts with a ch sound
  süda: ['süda', 'heart'],
};

// the pictures one language can use: [{ id, word }]
export function pool(lang) {
  const k = lang === 'en' ? 1 : 0;
  return Object.entries(WORDS)
    .filter(([, w]) => w[k])
    .map(([id, w]) => ({ id, word: w[k] }));
}

// the letters each language traces (Estonian: the whole alphabet, with the foreign letters C Q W X Y)
export const ALPHABET = {
  et: 'ABCDEFGHIJKLMNOPQRSŠZŽTUVWÕÄÖÜXY',
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
};
export const DIGITS = '0123456789';

// the first sound of a word, written as the letter that usually stands for it. Estonian is spelled as
// it sounds, so that is just the first letter; in English "cat" and "key" start alike, "chair" does not.
export function firstSound(word, lang) {
  const w = word.toLowerCase();
  if (lang === 'en') {
    for (const [d, s] of [['ch', 'ch'], ['sh', 'sh'], ['th', 'th'], ['wh', 'w'], ['ph', 'f'], ['kn', 'n'], ['wr', 'r']])
      if (w.startsWith(d)) return s;
    if (w[0] === 'c') return /^c[eiy]/.test(w) ? 's' : 'k';
  }
  return w[0];
}
const letterSound = (L, lang) => (lang === 'en' && L === 'C' ? 'k' : L.toLowerCase());

// the pictures for a letter: words that start with it and with its sound
export const picsFor = (L, lang) =>
  pool(lang).filter((p) => p.word[0].toUpperCase() === L.toUpperCase() && firstSound(p.word, lang) === letterSound(L.toUpperCase(), lang));

// the picture for a traced word (KASS: the cat), if there is one
export const picForWord = (w, lang) => pool(lang).find((p) => p.word === w.toLowerCase()) || null;
