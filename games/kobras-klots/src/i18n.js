// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and is only learning to read: the texts are for the grown-up next to them.

const L = {
  'ui.title': ['Kobras Klots', 'Klots the Beaver'],
  'ui.tagline': ['Ehita sõna!', 'Build the word!'],
  'ui.word': ['SÕNA', 'WORD'], // the blocks on the title screen
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do in a round
  'do.gap': ['Mis täht on puudu?', 'Which letter is missing?'],
  'do.gaps': ['Mis tähed on puudu?', 'Which letters are missing?'],
  'do.build': ['Mis on pildil? Ehita sõna!', 'What is in the picture? Build the word!'],
  'do.chain': ['Vaheta üks täht!', 'Change one letter!'],
  // what the grown-up sees when a level starts
  'tip.first': ['Ütle sõna aeglaselt: kkkala. Mis häälikuga see algab?', 'Say the word slowly: sss-un. Which sound comes first?'],
  'tip.last': ['Nüüd on puudu viimane täht. Mis häälikut kuuled lõpus?', 'Now the last letter is missing. What do you hear at the end?'],
  'tip.build': ['Terve sõna! Tähed paistavad läbi. Puuduta klotse järjest või lohista need kohale.', 'A whole word! The letters show faintly. Tap the blocks in order or drag them into place.'],
  'tip.chain': ['Üks täht vahetub ja tuleb uus sõna: kuu, puu, luu …', 'One letter changes and it is a new word: cat, hat, bat …'],
  'tip.alone': ['Nüüd ilma abita. Ütle sõna häälikhaaval: õ-u-n.', 'No help now. Say the word sound by sound: c-a-t.'],
  'tip.mid': ['Puudu on täht sõna seest.', 'A letter inside the word is missing.'],
  'tip.double': ['Kaks ühesugust tähte kõrvuti! Venita: kasssss, tooool.', 'Two of the same letter side by side: b-ee, e-gg!'],
  'tip.lower': ['Nüüd väikesed tähed.', 'Small letters now.'],
  'tip.chain2': ['Vaheta üks täht, seekord väikeste tähtedega.', 'Change one letter, this time with small letters.'],
  'tip.extra': ['Üks klots jääb üle!', 'One block is left over!'],
  'tip.double2': ['Siin on topelttähed. Kas kuuled pikka häälikut?', 'Watch out for double letters!'],
  'tip.long': ['Pikemad sõnad! Tähed paistavad läbi.', 'Longer words! The letters show faintly.'],
  'tip.vowels': ['Täishäälikud on ära kadunud! Need on punased klotsid.', 'The vowels are gone! They are the red blocks.'],
  'tip.extra2': ['Kaks klotsi jäävad üle.', 'Two blocks are left over.'],
  'tip.longer': ['Veel pikemad sõnad!', 'Even longer words!'],
  'tip.final': ['Viimane tase: pikad sõnad ja kaks üleliigset klotsi!', 'The last level: long words and two blocks too many!'],
  // answers
  'yes.word': ['Jah! {w}!', 'Yes! {w}!'],
  'its': ['See on {w}.', 'It says {w}.'],
  'oops': ['Hmm, siia {M} ei sobi. Ütle sõna aeglaselt!', 'Hmm, {M} does not go here. Say the word slowly!'],
  'win.title': ['Maja on valmis!', 'The house is ready!'],
  'win.final': ['Sõnameister! Kõik majad on valmis!', 'Word master! Every house is ready!'],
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
