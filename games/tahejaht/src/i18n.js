// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and does not read yet: the words are for the grown-up next to them, who says the
// sounds and names the pictures. (The pictures' words are in src/words.js.)

const L = {
  'ui.title': ['Tähejaht', 'Letter Hunt'],
  'ui.tagline': ['Mis algab selle tähega?', 'What starts with this letter?'],
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do in a round
  'do.find': ['Mis algab tähega {L}?', 'What starts with {L}?'],
  'do.all': ['Leia kõik, mis algab tähega {L}!', 'Find everything that starts with {L}!'],
  'do.which': ['Millise tähega see algab?', 'Which letter does it start with?'],
  'do.catch': ['Püüa kinni kõik {L}-tähed!', 'Catch every {L}!'],
  // what the grown-up sees when a level starts
  'tip.first': ['Öökull Tähti näitab tähte. Ütle häälik ette ja nimeta pildid!', 'Tähti the owl shows a letter. Say its sound and name the pictures!'],
  'tip.say': ['Venita häälikut: kkkass, llllill. Mis algab samamoodi?', 'Stretch the sound: c-c-cat, fff-fish. What starts the same way?'],
  'tip.mix': ['Kõik senised tähed segamini.', 'All the letters so far, mixed up.'],
  'tip.which': ['Nüüd teistpidi: Tähtil on pilt. Millise tähega see algab?', 'Now the other way round: Tähti holds a picture. Which letter does it start with?'],
  'tip.four': ['Neli pilti!', 'Four pictures!'],
  'tip.all': ['Õigeid on mitu! Leia kõik pildid, mis algavad selle tähega.', 'Several are right! Find every picture that starts with the letter.'],
  'tip.lower': ['Nüüd ainult väikesed tähed.', 'Small letters only now.'],
  'tip.catch': ['Tähed lendavad mullides! Puuduta mulle, kus on K või k.', 'Letters float up in bubbles! Pop the ones with K or k.'],
  'tip.which2': ['Väikesed tähed. Millega pilt algab?', 'Small letters. Which one does the picture start with?'],
  'tip.new': ['Uued tähed!', 'New letters!'],
  'tip.new2': ['Veel uusi tähti: Ö ja Ü. Öökull, nagu Tähti!', 'More new letters!'],
  'tip.look': ['Need tähed on sarnased. Vaata hoolega!', 'These letters look alike. Look carefully!'],
  'tip.dots': ['O, Õ ja Ö: kas tähe peal on laine või täpid?', 'c and o: is the circle open or closed?'],
  'tip.bd': ['b ja d: ühel on kõht paremal, teisel vasakul.', 'b and d: their tummies face different ways.'],
  'tip.all2': ['Leia kõik! Väikesed tähed.', 'Find them all! Small letters.'],
  'tip.catch2': ['Püüa ainult õiget tähte – teised on väga sarnased!', 'Catch only the right letter – the others look very alike!'],
  'tip.which3': ['Neli sarnast tähte. Millega pilt algab?', 'Four letters that look alike. Which one starts the picture?'],
  'tip.all3': ['Kõik tähed koos!', 'All the letters together!'],
  'tip.catch3': ['Kiired mullid!', 'Fast bubbles!'],
  'tip.last': ['Viimane tase: natuke kõike!', 'The last level: a bit of everything!'],
  // answers
  'yes.word': ['Jah! {w} algab tähega {L}.', 'Yes! {w} starts with {L}.'],
  'yes.more': ['Jah! {w}. Leia veel {n}!', 'Yes! {w}. Find {n} more!'],
  'yes.catch': ['Tubli!', 'Got it!'],
  'oops.find': ['Hmm, {w} algab tähega {M}. Proovi veel!', 'Hmm, {w} starts with {M}. Try again!'],
  'oops.which': ['Hmm, see on {M}. Ütle sõna aeglaselt!', 'Hmm, that is {M}. Say the word slowly!'],
  'oops.catch': ['See on {M}, mitte {L}.', 'That is {M}, not {L}.'],
  'win.title': ['Tubli tähejahtija!', 'Great letter hunter!'],
  'win.final': ['Kõik tähed on leitud!', 'You found all the letters!'],
  'aria.corner': ['Tagasi lastenurka', 'Back to the kids’ corner'],
  'aria.levels': ['Tasemed', 'Levels'],
  'aria.hint': ['Vihje', 'Hint'],
  'aria.sound': ['Heli', 'Sound'],
  'aria.again': ['Uuesti', 'Again'],
  'aria.next': ['Järgmine tase', 'Next level'],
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

// fills every [data-i18n] text and [data-i18n-aria] label on the page
export function applyText() {
  document.documentElement.lang = lang;
  document.title = t('ui.title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
