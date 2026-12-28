// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and cannot read much yet: the texts are for the grown-up next to them.

const L = {
  'ui.title': ['Krooksu pood', 'Krooks’s Shop'],
  'ui.tagline': ['Loe raha ja maksa!', 'Count the money and pay!'],
  'ui.play': ['▶ Mängi', '▶ Play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do in a round
  'do.pay': ['Maksa {e}!', 'Pay {e}!'],
  'do.two': ['Kaks asja: {a} + {b}. Kui palju on kokku?', 'Two things: {a} + {b}. How much together?'],
  'do.exact': ['Täida kõik kohad! Kokku {e}.', 'Fill every place! {e} in all.'],
  'do.share': ['Maksa {e}. Ülejäänud raha saab järgmine ostja.', 'Pay {e}. The rest of the money is for the next customer.'],
  'do.share2': ['Nüüd teine ostja. Maksa {e}!', 'Now the second customer. Pay {e}!'],
  'do.afford': ['Rahakotis on {e}. Mida saab selle eest osta?', 'The purse holds {e}. What can you buy?'],
  'do.more2': ['Kumb maksab rohkem?', 'Which one costs more?'],
  'do.less2': ['Kumb maksab vähem?', 'Which one costs less?'],
  'do.more3': ['Mis maksab kõige rohkem?', 'Which one costs the most?'],
  'do.less3': ['Mis maksab kõige vähem?', 'Which one costs the least?'],
  'do.change': ['Hind on {e}, ostja andis 5 eurot. Anna ülejääk tagasi!', 'It costs {e}, the customer gave 5 euros. Give the rest back!'],
  // what the grown-up sees when a level starts
  'tip.first': ['Lohista mündid letile või puuduta neid. Täida kõik ringid!', 'Drag the coins onto the counter or tap them. Fill every ring!'],
  'tip.twos': ['Kahene münt täidab kaks ringi.', 'A two-euro coin fills two rings.'],
  'tip.both': ['Ühe- ja kaheeurosed segamini. Mündi saab letilt tagasi võtta.', 'Ones and twos together. You can take a coin back from the counter.'],
  'tip.compare': ['Mull näitab, kumba ostja tahab: suur või väike kuhi raha.', 'The bubble shows which one the customer wants: the big pile of money or the small one.'],
  'tip.share': ['Kaks ostjat, üks rahakott: maksta saab mitut moodi.', 'Two customers, one purse: there are many ways to pay.'],
  'tip.five': ['Uus raha! Viieeurone on paberist ja täidab viis ringi.', 'New money! Five euros is a paper note and fills five rings.'],
  'tip.exact': ['Igasse kohta käib üks münt.', 'One coin goes into each place.'],
  'tip.exact2': ['Igasse kohta käib üks münt või viieeurone.', 'One coin or note goes into each place.'],
  'tip.afford': ['Vali asi, mille jaoks raha jätkub. Loe täppe!', 'Pick the thing you have enough money for. Count the dots!'],
  'tip.two': ['Kaks asja korraga: maksa mõlema eest!', 'Two things at once: pay for both!'],
  'tip.tight': ['Raha on vähe. Mõtle, mida valida!', 'There is not much money. Think about what to use!'],
  'tip.change': ['Nüüd oled sina poes müüja: anna ostjale raha tagasi.', 'Now you are the shopkeeper: give the customer change.'],
  'tip.ten': ['Hinnad lähevad üle kümne!', 'Prices go past ten!'],
  'tip.final': ['Viimane tase: natuke kõike!', 'The last level: a bit of everything!'],
  // answers
  'yes': ['Aitäh! {s}', 'Thank you! {s}'],
  'yes.change': ['Aitäh! 5 − {p} = {c}', 'Thank you! 5 − {p} = {c}'],
  'its': ['See maksab {e}.', 'It costs {e}.'],
  'oops.over': ['Oi, natuke palju! Võta midagi tagasi.', 'Oh, a little too much! Take something back.'],
  'oops.full': ['Kohad on täis, aga kokku on {e}. Vaheta mõni raha suurema vastu!', 'The places are full, but that makes {e}. Swap something for a bigger one!'],
  'oops.empty': ['Summa on õige, aga mõni koht on tühi. Võta väiksemad mündid!', 'The sum is right, but a place is empty. Use smaller coins!'],
  'oops.dear': ['See maksab {e}. Raha ei jätku!', 'This costs {e}. Not enough money!'],
  'oops.pick': ['See maksab {e}. Loe täppe!', 'This costs {e}. Count the dots!'],
  'win.title': ['Kõik on müüdud!', 'All sold out!'],
  'win.final': ['Tubli poepidaja! Krooks on sinu üle uhke!', 'What a shopkeeper! Krooks is proud of you!'],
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

// 1 euro, 2 eurot / 1 euro, 2 euros
export const euros = (n) => `${n} ${n === 1 ? 'euro' : lang === 'en' ? 'euros' : 'eurot'}`;

// fills every [data-i18n] text and [data-i18n-aria] label on the page
export function applyText() {
  document.documentElement.lang = lang;
  document.title = t('ui.title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
