// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and may not read at all: the pictures say what to do, the texts are for the grown-up.
// How a time is said ("pool kaheksa") is in time.js, what Rex does in levels.js.

const L = {
  'ui.title': ['Rexi kell', 'Rex’s Clock'],
  'ui.tagline': ['Keera kell õigeks!', 'Turn the hands!'],
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do in a round
  'do.set': ['Keera kell õigeks!', 'Set the clock!'],
  'do.later': ['Mis kell on siis?', 'What time is it then?'],
  'do.find': ['Milline kell on õige?', 'Which clock is right?'],
  'do.pick': ['Mida Rex praegu teeb?', 'What is Rex doing now?'],
  'do.order': ['Mis on enne, mis pärast?', 'What comes first, what comes next?'],
  // on the card
  'cue.kell': ['kell', 'o’clock'],
  'later.1': ['üks tund hiljem', 'one hour later'],
  'later.2': ['kaks tundi hiljem', 'two hours later'],
  'later.3': ['kolm tundi hiljem', 'three hours later'],
  // what the grown-up sees when a level starts
  'tip.first': ['Keera punast osutit, kuni suur kell näitab sama mis väike.', 'Turn the red hand until the big clock shows the same as the small one.'],
  'tip.pick': ['Vaata kella ja taevast: kas on hommik või õhtu?', 'Look at the clock and the sky: is it morning or evening?'],
  'tip.kell': ['Nüüd on kaardil number. Punane osuti näitab tunde.', 'Now the card has a number. The red hand shows the hours.'],
  'tip.order': ['Pane pildid päeva järjekorda: hommik, lõuna, õhtu.', 'Put the pictures in the order of the day: morning, noon, evening.'],
  'tip.find': ['Puuduta kella, mis näitab sama aega.', 'Tap the clock that shows this time.'],
  'tip.digital': ['Nii näitab aega telefon: 8:00 on kell kaheksa.', 'This is how a phone shows the time: 8:00 is eight o’clock.'],
  'tip.later': ['Üks tund hiljem: keera punane osuti ühe numbri võrra edasi.', 'One hour later: turn the red hand on by one number.'],
  'tip.later2': ['Loe tunnid kokku: iga number on üks tund.', 'Count the hours: every number is one hour.'],
  'tip.order2': ['Vaata hoolega: mida teeb Rex enne ja mida pärast?', 'Look closely: what does Rex do first and what next?'],
  'tip.day': ['Terve Rexi päev, hommikust õhtuni!', 'Rex’s whole day, from morning to night!'],
  'tip.half': ['Nüüd keera ka sinist osutit. All kuue peal on pool: 7:30 on pool kaheksa.', 'Now turn the blue hand too. Down at six it is half past: 7:30 is half past seven.'],
  'tip.half2': ['Pool üks: punane osuti on kaheteistkümne ja ühe vahel.', 'Half past twelve: the red hand is between twelve and one.'],
  'tip.half3': ['7:30 on pool kaheksa: kaheksandast tunnist on pool läbi.', '7:30 is half past seven: half an hour after seven.'],
  'tip.later3': ['Üks tund hiljem: sinine osuti teeb terve ringi.', 'One hour later: the blue hand goes all the way round.'],
  'tip.quarter': ['Veerand: sinine osuti on kolme peal. 7:15 on veerand kaheksa.', 'Quarter past: the blue hand is on three.'],
  'tip.quarter3': ['Kolmveerand: sinine osuti on üheksa peal. 11:45 on kolmveerand kaksteist.', 'Quarter to: the blue hand is on nine.'],
  'tip.final': ['Viimane tase: terve päev!', 'The last level: the whole day!'],
  // answers
  'oops.set': ['{now}. Keera veel!', '{now}. Turn some more!'],
  'oops.find': ['Hmm, siin on {words}. Vaata teisi!', 'Hmm, this one says {words}. Look at the others!'],
  'oops.pick': ['Hmm, vaata kella ja taevast!', 'Hmm, look at the clock and the sky!'],
  'oops.order': ['Hmm, seda teeb Rex teisel ajal!', 'Hmm, Rex does that at another time!'],
  'yes.order': ['Just nii läheb Rexi päev!', 'That is how Rex’s day goes!'],
  'win.title': ['Tubli! Kell on õige!', 'Well done! Right on time!'],
  'win.final': ['Kellameister! Terve päev on tehtud!', 'Clock master! The whole day is done!'],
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
