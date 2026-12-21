// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and does not read yet: the words are for the grown-up next to them.
// (The levels' names are in src/levels.js.)

const L = {
  'ui.title': ['Leia paar', 'Find the Pair'],
  'ui.tagline': ['Pööra kaardid ümber ja leia paarid!', 'Turn the cards over and find the pairs!'],
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  'ui.turns': ['Käike: {n}', 'Turns: {n}'],
  // what to do, by kind of pair (shown under the level's name)
  'do.same': ['Leia kaks ühesugust pilti.', 'Find two cards that are the same.'],
  'do.shadow': ['Leia pilt ja tema vari.', 'Find each picture and its shadow.'],
  'do.baby': ['Leia ema ja tema poeg: suur ja väike.', 'Find each mother and her baby: big and small.'],
  'do.colour': ['Leia värv ja asi, mis on seda värvi.', 'Find a colour and a thing of that colour.'],
  'do.food': ['Leia loom ja see, mida ta sööb.', 'Find each animal and what it eats.'],
  'do.dots': ['Loe täpid ja leia sama number.', 'Count the dots and find the same number.'],
  'do.letters': ['Leia suur ja väike täht.', 'Find the big and the small letter.'],
  // what the grown-up sees when a level starts
  'tip.peek': ['Vaata hoolega, kus mis on – kohe pöörduvad kaardid ümber!', 'Look carefully where everything is – the cards turn over in a moment!'],
  'tip.first': ['Puuduta kahte kaarti. Kui pildid on samad, jäävad need lahti.', 'Tap two cards. If the pictures match, they stay open.'],
  // a pair found / not
  'yes.0': ['Paar!', 'A pair!'],
  'yes.1': ['Tubli!', 'Well done!'],
  'yes.2': ['Leitud!', 'Found it!'],
  'yes.3': ['Jess!', 'Yes!'],
  'yes.last': ['Viimane paar!', 'The last pair!'],
  'no': ['Need ei ole paar. Jäta meelde, kus need olid!', 'Not a pair. Remember where they were!'],
  'peek.used': ['Piilume natuke…', 'A little peek…'],
  'win.title': ['Kõik paarid leitud!', 'All pairs found!'],
  'win.final': ['Kõik tasemed läbi – mälumeister!', 'Every level done – memory master!'],
  'win.turns': ['{n} käiku', '{n} turns'],
  'aria.corner': ['Tagasi lastenurka', 'Back to the kids’ corner'],
  'aria.levels': ['Tasemed', 'Levels'],
  'aria.hint': ['Piilu', 'Peek'],
  'aria.sound': ['Heli', 'Sound'],
  'aria.again': ['Uuesti', 'Again'],
  'aria.next': ['Järgmine tase', 'Next level'],
  'aria.card': ['Kaart {n}', 'Card {n}'],
};

function pickLang() {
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

export function t(key, vars = {}) {
  const e = L[key];
  let s = e ? e[lang === 'en' ? 1 : 0] : key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
// [estonian, english] -> the one for the current language
export const pick = (pair) => pair[lang === 'en' ? 1 : 0];

// fills every [data-i18n] text and [data-i18n-aria] label on the page
export function applyText() {
  document.documentElement.lang = lang;
  document.title = t('ui.title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
