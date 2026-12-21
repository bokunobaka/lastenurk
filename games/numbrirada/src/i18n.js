// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and does not read yet: the words are for the grown-up next to them.

const L = {
  'ui.title': ['Numbrirada', 'Number Trail'],
  'ui.tagline': ['Vea sõrmega numbreid!', 'Trace the numbers with a finger!'],
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do now
  'do.trace': ['Alusta rohelisest täpist!', 'Start at the green dot!'],
  'do.free': ['Kirjuta {L} nagu Krooksu kaardil!', 'Write {L} like on Krooks’s card!'],
  'do.word': ['Number {w}: kõigepealt {L}', 'The number {w}: now {L}'],
  'do.dots': ['Vea joon täpist {a} täpini {b}!', 'Draw a line from dot {a} to dot {b}!'],
  'do.count': ['Puuduta igaüht ja loe: üks, kaks, …', 'Touch each one and count: one, two, …'],
  'do.seq': ['Mis number puudu on?', 'Which number is missing?'],
  // what the grown-up sees when a level starts
  'tip.first': ['Vea rohelisest täpist tähekeseni!', 'Go from the green dot to the star!'],
  'tip.count': ['Pärast puuduta asju ja loe valjusti.', 'Then touch the things and count aloud.'],
  'tip.zero': ['Null on mitte midagi. Kümme on 1 ja 0.', 'Zero is nothing. Ten is 1 and 0.'],
  'tip.dots': ['Ühenda täpid: 1, 2, 3 … Mis pilt tuleb?', 'Join the dots: 1, 2, 3 … What is it?'],
  'tip.mix': ['Numbrid segamini!', 'Numbers in a jumble!'],
  'tip.missing': ['Üks number on puudu. Mis see on?', 'A number is missing. Which one?'],
  'tip.teens': ['Kümme ja veel natuke!', 'Ten and a little more!'],
  'tip.twenty': ['Kakskümmend on kaks täit kümmet!', 'Twenty is two full tens!'],
  'tip.nodots': ['Ilma rajata: leia ise järgmine number!', 'No trail: find the next number!'],
  'tip.back': ['Tagurpidi ka! 5, 4, 3 …', 'Backwards too! 5, 4, 3 …'],
  'tip.free': ['Ilma rajata! Kirjuta nagu kaardil.', 'No trail! Write it like the card.'],
  'tip.missing2': ['Suured numbrid: mis on puudu?', 'Big numbers: which is missing?'],
  'tip.big': ['Palju täppe! Kes see on?', 'Lots of dots! Who is it?'],
  'tip.twentyDots': ['Kakskümmend täppi!', 'Twenty dots!'],
  'tip.rocket': ['Rakett loeb: 5, 4, 3, 2, 1, 0 – start!', 'Rocket countdown: 5, 4, 3, 2, 1, 0!'],
  // while tracing
  'yes.stroke': ['Hästi!', 'Good!'],
  'yes.count': ['Tubli! {L}. Nüüd loe kokku!', 'Well done! {L}. Now count them!'],
  'yes.counted': ['{n}! Täpselt nii palju.', '{n}! Exactly that many.'],
  'yes.zero': ['Null: taldrik on tühi!', 'Zero: the plate is empty!'],
  'yes.ten': ['{n} on kümme ja {k}.', '{n} is ten and {k}.'],
  'yes.ten0': ['{n}: täis kümme!', '{n}: a full ten!'],
  'yes.pics': ['Tubli! {L}.', 'Well done! {L}.'],
  'yes.seq': ['Jah! {L} oli puudu.', 'Yes! {L} was missing.'],
  'yes.rocket': ['{L} …', '{L} …'],
  'yes.liftoff': ['0 – start!', '0 – lift-off!'],
  'yes.dots': ['Tubli! See on {w}.', 'Well done! It is a {w}.'],
  'yes.dotsName': ['Tubli! See on {w}.', 'Well done! It is {w}.'],
  'lost': ['Puuduta rohelist palli ja jätka!', 'Touch the green ball and carry on!'],
  'start': ['Alusta rohelisest täpist.', 'Start at the green dot.'],
  'win.title': ['Tubli kirjutaja!', 'Great writer!'],
  'win.final': ['Kõik numbrid on kirjutatud!', 'You wrote all the numbers!'],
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
