// Every picture and its word: [Estonian, English]. null = that picture is not used in that language
// (its name is unclear there, or its first sound does not match its first letter).
// The picture is drawn in src/art.js under the same id. npm run check makes sure every word has a picture.
//
// Chosen so a 5-year-old names them the same way the game does: no cake (kook or tort?), no pig
// (siga, põrsas or notsu?), no plane in English (plane or airplane?).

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
};

// the pictures one language can use: [{ id, word }]
export function pool(lang) {
  const k = lang === 'en' ? 1 : 0;
  return Object.entries(WORDS)
    .filter(([, w]) => w[k])
    .map(([id, w]) => ({ id, word: w[k] }));
}

export const ALPHABET = {
  et: 'ABDEFGHIJKLMNOPRSŠZŽTUVÕÄÖÜ',
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
};

export const firstLetter = (word) => word[0].toUpperCase();

// the first sound of a word, written as the letter that usually stands for it. Estonian is spelled as
// it sounds, so that is just the first letter; in English "cat" and "key" start alike, "chair" does not.
export function firstSound(word, lang) {
  const w = word.toLowerCase();
  if (lang === 'en') {
    for (const [d, s] of [['ch', 'ch'], ['sh', 'sh'], ['th', 'th'], ['wh', 'w'], ['ph', 'f'], ['kn', 'n'], ['wr', 'r']])
      if (w.startsWith(d)) return s;
    if (w[0] === 'c') return /^c[eiy]/.test(w) ? 's' : 'k';
    if (w === 'one' || w.startsWith('once')) return 'w';
  }
  return w[0];
}

// the sound a letter stands for at the start of a word
export const letterSound = (L, lang) => (lang === 'en' && L === 'C' ? 'k' : L.toLowerCase());
