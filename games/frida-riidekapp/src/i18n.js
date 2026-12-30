// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and may not read at all: the pictures say what to do, the texts are for the grown-up.
// The names of the clothes are in wear.js.

const L = {
  'ui.title': ['Frida riidekapp', 'Frida’s Wardrobe'],
  'ui.tagline': ['Mis täna selga panna?', 'What shall we wear today?'],
  'ui.play': ['Mängi', 'Play'],
  'ui.free': ['Riietu vabalt', 'Free dress-up'],
  'ui.album': ['Minu pildid', 'My photos'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what to do in a round
  'do.rain': ['Sajab vihma! Mida on vaja?', 'It is raining! What do we need?'],
  'do.snow': ['Õues on lumi! Pane soojalt riidesse.', 'Snow outside! Dress up warm.'],
  'do.beach': ['Päike paistab, läheme randa!', 'The sun is out, let’s go to the beach!'],
  'do.bed': ['Aeg magama minna!', 'Time for bed!'],
  'do.ball': ['Lossis on ball!', 'There is a ball at the palace!'],
  'do.kitchen': ['Hakkame kooki tegema!', 'Let’s bake a cake!'],
  'do.bike': ['Läheme rattaga sõitma!', 'Let’s go for a bike ride!'],
  'do.doctor': ['Kaisukaru on haige. Kes on arst?', 'Teddy is ill. Who is the doctor?'],
  'do.hero': ['Linn vajab kangelast!', 'The city needs a hero!'],
  'do.copy': ['Pane selga samasugused riided nagu pildil!', 'Put on the same clothes as in the picture!'],
  'do.memory': ['Jäta pilt meelde! Mis seljas oli?', 'Remember the picture! What was it wearing?'],
  'do.pair': ['Leia teine samasugune!', 'Find the other one!'],
  'do.order': ['Mis käib enne, mis pärast?', 'What goes on first?'],
  'do.rule': ['Leia kõik sellised!', 'Find everything like this!'],
  // what the grown-up sees when a level starts
  'tip.first': ['Vaata, milline ilm on! Lohista riided Fridale või puuduta neid.', 'Look at the weather! Drag the clothes onto Frida or tap them.'],
  'tip.copy': ['Pane Frida riidesse nagu pildil. Vaata värve!', 'Dress Frida like the picture. Look at the colours!'],
  'tip.rex': ['Nüüd paneme riidesse Rexi!', 'Now let’s dress Rex!'],
  'tip.pair': ['Üks on jalas, teine on kadunud. Leia paariline!', 'One is on, the other is lost. Find its pair!'],
  'tip.order': ['Kõik läheb selga, aga õiges järjekorras: enne sokid, siis tossud.', 'Everything goes on, but in the right order: socks first, then trainers.'],
  'tip.rule': ['Kaardil on värv. Leia kõik seda värvi asjad!', 'The card shows a colour. Find everything in that colour!'],
  'tip.pattern': ['Nüüd vaata mustrit: täpid, triibud, südamed, tähed.', 'Now look at the pattern: dots, stripes, hearts, stars.'],
  'tip.pair2': ['Paarilisel on sama muster.', 'The pair has the same pattern.'],
  'tip.rule2': ['Kaardil on muster. Värv võib olla ükskõik milline!', 'The card shows a pattern. Any colour will do!'],
  'tip.memory': ['Vaata pilti hoolega, varsti keerab see end ümber. Puuduta kaarti, kui tahad piiluda.', 'Look carefully, the picture will turn over. Tap the card to peek.'],
  'tip.mix': ['Vaata nii asja, värvi kui ka mustrit!', 'Look at the thing, the colour and the pattern!'],
  'tip.four': ['Nüüd on palju asju korraga!', 'Many things at once now!'],
  'tip.final': ['Viimane tase: natuke kõike!', 'The last level: a bit of everything!'],
  // answers
  'oops.hot': ['Uhh, nii on liiga palav!', 'Phew, that is too warm!'],
  'oops.cold': ['Brr, nii on külm!', 'Brr, that is too cold!'],
  'oops.wet': ['Oi, see saab ju märjaks!', 'Oh, that will get wet!'],
  'oops.silly': ['Hihii, see on naljakas! Seda pole praegu vaja.', 'Tee-hee, how funny! We do not need that now.'],
  'oops.order': ['Hihii! Enne {a}, siis {b}!', 'Tee-hee! First {a}, then {b}!'],
  'oops.look': ['Peaaegu! Vaata pilti veel kord.', 'Almost! Look at the picture again.'],
  'oops.rule': ['See ei ole selline. Vaata kaarti!', 'Not that one. Look at the card!'],
  'yes': ['Valmis! Väga tore!', 'Ready! Lovely!'],
  'free.tip': ['Vali riided! Puuduta neid seljas, et ära võtta.', 'Pick some clothes! Tap them on the doll to take them off.'],
  'free.photo': ['Pilt on albumis!', 'The photo is in the album!'],
  'album.empty': ['Siin pole veel ühtegi pilti. Tee pilt 📷 nupuga!', 'No photos yet. Take one with 📷!'],
  'win.title': ['Kapp on korras!', 'All dressed up!'],
  'win.final': ['Braavo! Sa oled moemeister!', 'Bravo! You are a fashion star!'],
  'aria.corner': ['Tagasi lastenurka', 'Back to the kids’ corner'],
  'aria.levels': ['Tasemed', 'Levels'],
  'aria.hint': ['Vihje', 'Hint'],
  'aria.sound': ['Heli', 'Sound'],
  'aria.again': ['Uuesti', 'Again'],
  'aria.next': ['Järgmine tase', 'Next level'],
  'aria.dice': ['Üllatusriided', 'Surprise outfit'],
  'aria.place': ['Vaheta kohta', 'Change the place'],
  'aria.dance': ['Tantsi', 'Dance'],
  'aria.photo': ['Tee pilt', 'Take a photo'],
  'aria.album': ['Minu pildid', 'My photos'],
  'aria.close': ['Sulge', 'Close'],
  'aria.delete': ['Kustuta', 'Delete'],
  // the pages of the wardrobe, colours and patterns
  'shelf.head': ['Pähe', 'Hats'],
  'shelf.clothes': ['Selga', 'Clothes'],
  'shelf.coats': ['Peale', 'Coats'],
  'shelf.feet': ['Jalga', 'Feet'],
  'shelf.extras': ['Ehted ja prillid', 'Extras'],
  'shelf.held': ['Kätte', 'In the hand'],
  'col.red': ['punane', 'red'],
  'col.orange': ['oranž', 'orange'],
  'col.yellow': ['kollane', 'yellow'],
  'col.green': ['roheline', 'green'],
  'col.blue': ['sinine', 'blue'],
  'col.purple': ['lilla', 'purple'],
  'col.pink': ['roosa', 'pink'],
  'col.white': ['valge', 'white'],
  'pat.plain': ['ühevärviline', 'plain'],
  'pat.dots': ['täpiline', 'dotted'],
  'pat.stripes': ['triibuline', 'striped'],
  'pat.hearts': ['südametega', 'with hearts'],
  'pat.stars': ['tähtedega', 'with stars'],
};
export const pick = (pair) => pair[lang === 'en' ? 1 : 0];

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
