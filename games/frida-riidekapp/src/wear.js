// Every thing to wear, without its drawing (that is in clothes.js): where it goes, its names, its own colour, who can wear it.
// A thing worn is a "variant": { id, c, p } = thing, colour (COLOURS), pattern (PATTERNS).

export const COLOURS = {
  red: ['#ff6b6b', '#d64a4f'], orange: ['#ffab52', '#df8226'], yellow: ['#ffd45e', '#e0a92c'], green: ['#79cf68', '#4f9e45'],
  blue: ['#5fb0ee', '#2f7fc0'], purple: ['#ae8cf0', '#7f5fc8'], pink: ['#ff9fc8', '#dc6296'], white: ['#ffffff', '#c3bcd6'],
};
export const PATTERNS = ['plain', 'dots', 'stripes', 'hearts', 'stars'];

// slot: where it goes. A dress takes the place of top and bottom and the other way round (see put()).
export const SLOTS = ['legs', 'bottom', 'top', 'dress', 'feet', 'coat', 'back', 'waist', 'neck', 'hands', 'face', 'head', 'held'];

// id: [slot, colour, [estonian, english], who (f, r or fr), fixed = always looks the same]
const T = (slot, c, et, en, who = 'fr', fixed = false) => ({ slot, c, name: [et, en], who, fixed });
export const ITEMS = {
  tshirt: T('top', 'yellow', 'T-särk', 'T-shirt'),
  sweater: T('top', 'red', 'kampsun', 'jumper'),
  trousers: T('bottom', 'blue', 'püksid', 'trousers', 'f'),
  shorts: T('bottom', 'green', 'lühikesed püksid', 'shorts', 'f'),
  skirt: T('bottom', 'pink', 'seelik', 'skirt', 'f'),
  snowpants: T('bottom', 'purple', 'talvepüksid', 'snow trousers', 'f'),
  ballgown: T('dress', 'pink', 'ballikleit', 'ball gown', 'f'),
  sundress: T('dress', 'yellow', 'suvekleit', 'summer dress', 'f'),
  pyjamas: T('dress', 'blue', 'pidžaama', 'pyjamas'),
  swimsuit: T('dress', 'orange', 'ujumistrikoo', 'swimsuit', 'f'),
  raincoat: T('coat', 'yellow', 'vihmajope', 'raincoat'),
  wintercoat: T('coat', 'red', 'talvejope', 'winter coat'),
  doctorcoat: T('coat', 'white', 'arstikittel', 'doctor’s coat', 'fr', true),
  apron: T('coat', 'orange', 'põll', 'apron'),
  cape: T('back', 'red', 'kangelase keep', 'hero’s cape'),
  wings: T('back', 'pink', 'haldjatiivad', 'fairy wings'),
  backpack: T('back', 'orange', 'seljakott', 'backpack'),
  socks: T('legs', 'white', 'sokid', 'socks', 'f'),
  tights: T('legs', 'purple', 'sukkpüksid', 'tights', 'f'),
  sneakers: T('feet', 'red', 'tossud', 'trainers'),
  rainboots: T('feet', 'blue', 'kummikud', 'wellies'),
  winterboots: T('feet', 'purple', 'talvesaapad', 'winter boots'),
  sandals: T('feet', 'orange', 'sandaalid', 'sandals', 'f'),
  partyshoes: T('feet', 'purple', 'peokingad', 'party shoes', 'f'),
  slippers: T('feet', 'pink', 'sussid', 'slippers'),
  crown: T('head', 'yellow', 'kroon', 'crown'),
  winterhat: T('head', 'blue', 'tutimüts', 'bobble hat'),
  sunhat: T('head', 'yellow', 'päikesekübar', 'sun hat'),
  rainhat: T('head', 'yellow', 'vihmamüts', 'rain hat'),
  cap: T('head', 'blue', 'nokamüts', 'cap'),
  bow: T('head', 'red', 'juuksepael', 'hair bow'),
  conehat: T('head', 'purple', 'peomüts', 'party hat'),
  chefhat: T('head', 'white', 'kokamüts', 'chef’s hat', 'fr', true),
  nightcap: T('head', 'blue', 'öömüts', 'nightcap'),
  helmet: T('head', 'red', 'kiiver', 'helmet'),
  wreath: T('head', 'pink', 'lillepärg', 'flower wreath'),
  glasses: T('face', 'blue', 'prillid', 'glasses'),
  sunglasses: T('face', 'pink', 'päikeseprillid', 'sunglasses'),
  mask: T('face', 'red', 'kangelase mask', 'hero’s mask'),
  scarf: T('neck', 'yellow', 'sall', 'scarf'),
  necklace: T('neck', 'blue', 'kaelakee', 'necklace'),
  stethoscope: T('neck', 'blue', 'stetoskoop', 'stethoscope', 'fr', true),
  mittens: T('hands', 'blue', 'kindad', 'mittens'),
  ring: T('waist', 'red', 'ujumisrõngas', 'swim ring'),
  umbrella: T('held', 'red', 'vihmavari', 'umbrella'),
  wand: T('held', 'pink', 'võlukepp', 'magic wand'),
  balloon: T('held', 'red', 'õhupall', 'balloon'),
  teddy: T('held', 'orange', 'kaisukaru', 'teddy bear', 'fr', true),
  bucket: T('held', 'blue', 'liivaämber', 'bucket'),
  whisk: T('held', 'white', 'vispel', 'whisk', 'fr', true),
};
export const slotOf = (v) => ITEMS[v.id].slot;
export const fits = (who, id) => ITEMS[id].who.includes(who[0]);
export const own = (id) => ({ id, c: ITEMS[id].c, p: 'plain' });
export const same = (a, b) => !!a && !!b && a.id === b.id && a.c === b.c && a.p === b.p;

// what has to come off when something goes on
export function clears(slot, id) {
  if (slot === 'dress') return ['top', 'bottom', ...(id === 'swimsuit' ? ['legs'] : [])];
  if (slot === 'top' || slot === 'bottom') return ['dress'];
  return id === 'sandals' ? ['legs'] : [];
}
// a look is { slot: variant }; put() gives a new look
export function put(look, v) {
  const slot = slotOf(v), next = { ...look, [slot]: v };
  for (const s of clears(slot, v.id)) delete next[s];
  return next;
}

// the free dress-up: what is on which page of the wardrobe
export const SHELVES = [
  ['head', ['crown', 'bow', 'cap', 'winterhat', 'sunhat', 'rainhat', 'conehat', 'nightcap', 'helmet', 'wreath', 'chefhat']],
  ['clothes', ['tshirt', 'sweater', 'trousers', 'shorts', 'skirt', 'snowpants', 'ballgown', 'sundress', 'pyjamas', 'swimsuit']],
  ['coats', ['raincoat', 'wintercoat', 'doctorcoat', 'apron', 'cape', 'wings', 'backpack']],
  ['feet', ['socks', 'tights', 'sneakers', 'rainboots', 'winterboots', 'sandals', 'partyshoes', 'slippers']],
  ['extras', ['glasses', 'sunglasses', 'mask', 'scarf', 'necklace', 'stethoscope', 'mittens', 'ring']],
  ['held', ['wand', 'balloon', 'umbrella', 'teddy', 'bucket', 'whisk']],
];
