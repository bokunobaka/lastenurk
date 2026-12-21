// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and does not read yet: the words are for the grown-up next to them.
// (The pictures' words are in src/words.js.)

const L = {
  'ui.title': ['Tähejälg', 'Letter Trail'],
  'ui.tagline': ['Vea sõrmega mööda täpilist rada!', 'Trace the dotted trail with a finger!'],
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do now
  'do.trace': ['Alusta rohelisest täpist!', 'Start at the green dot!'],
  'do.free': ['Kirjuta {L} nagu Tähti kaardil!', 'Write {L} like on Tähti’s card!'],
  'do.word': ['Sõna {w}: täht {L}', 'The word {w}: letter {L}'],
  // what the grown-up sees when a level starts
  'tip.first': ['Pane sõrm rohelisele täpile ja vea tähe juurde!', 'Put a finger on the green dot and go to the star!'],
  'tip.lines': ['Sirged jooned. Ülevalt alla, vasakult paremale.', 'Straight lines. Top to bottom, left to right.'],
  'tip.round': ['Ümarad tähed! O ja C algavad ülevalt.', 'Round letters! O and C start at the top.'],
  'tip.slant': ['Viltused jooned.', 'Slanting lines.'],
  'tip.marks': ['Kõigepealt täht, siis laine või täpid.', 'First the letter, then the marks.'],
  'tip.foreign': ['Võõrtähed W, X ja Y.', 'W, X and Y.'],
  'tip.again': ['Kõverad tähed veel kord.', 'Curly letters once more.'],
  'tip.word': ['Nüüd terve sõna! Täht tähe haaval.', 'Now a whole word, one letter at a time!'],
  'tip.small': ['Nüüd väikesed tähed. Pikad ulatuvad ülemise jooneni.', 'Small letters now. The tall ones reach the top line.'],
  'tip.round2': ['Ring algab ülevalt paremalt, nagu c.', 'The round part starts at the top right, like c.'],
  'tip.hump': ['Kõigepealt kepp, siis kühm.', 'First the stick, then the hump.'],
  'tip.bd': ['b, d, p ja q on sarnased. Vaata, kust rada algab!', 'b, d, p and q look alike. Look where the trail starts!'],
  'tip.word2': ['Sõnad väikeste tähtedega.', 'Words in small letters.'],
  'tip.digits': ['Numbrid! Pärast loeme koos tähti.', 'Numbers! Then count the stars together.'],
  'tip.free': ['Ilma rajata! Vaata Tähti kaarti ja kirjuta sama täht.', 'No trail now! Look at Tähti’s card and write the same letter.'],
  'tip.free2': ['Väikesed tähed ilma rajata.', 'Small letters without a trail.'],
  'tip.last': ['Viimane tase: kirjuta nimi!', 'The last level: write a name!'],
  // while tracing
  'yes.stroke': ['Hästi!', 'Good!'],
  'yes.letter': ['Tubli! {L} nagu {w}.', 'Well done! {L} as in {w}.'],
  'yes.plain': ['Tubli! See on {L}.', 'Well done! That is {L}.'],
  'yes.digit': ['Tubli! {L}. Loe tähed kokku!', 'Well done! {L}. Count the stars!'],
  'yes.word': ['Tubli! Sa kirjutasid {w}.', 'Well done! You wrote {w}.'],
  'lost': ['Puuduta palli ja jätka!', 'Touch the ball and carry on!'],
  'start': ['Alusta rohelisest täpist.', 'Start at the green dot.'],
  'win.title': ['Tubli kirjutaja!', 'Great writer!'],
  'win.final': ['Kõik tähed on kirjutatud!', 'You wrote all the letters!'],
  'aria.corner': ['Tagasi lastenurka', 'Back to the kids’ corner'],
  'aria.levels': ['Tasemed', 'Levels'],
  'aria.hint': ['Vihje', 'Hint'],
  'aria.sound': ['Heli', 'Sound'],
  'aria.again': ['Uuesti', 'Again'],
  'aria.next': ['Järgmine tase', 'Next level'],
};

function pickLang() {
  if (typeof location === 'undefined') return 'et'; // npm run check (node)
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'et' || q === 'en') return q;
  try {
    return localStorage.getItem('lastenurk.lang') === 'en' ? 'en' : 'et';
  } catch {
    return 'et';
  }
}

export let lang = pickLang();

export function setLang(l) {
  lang = l;
  try {
    localStorage.setItem('lastenurk.lang', l);
  } catch {}
  applyText();
}

export const has = (key) => key in L;
export const TEXTS = L;

export function t(key, vars = {}) {
  const e = L[key];
  let s = e ? e[lang === 'en' ? 1 : 0] : key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// fills every [data-i18n] text and [data-i18n-aria] label on the page
export function applyText() {
  document.documentElement.lang = lang;
  document.title = t('ui.title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
