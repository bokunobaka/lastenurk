// All words the game shows. Estonian by default; English with ?lang=en or the language picked on
// the lastenurk landing page (localStorage "lastenurk.lang"). Every entry is [estonian, english].
// The player is 4-6 and cannot read much: everything is also shown with pictures, the texts are for the grown-up.

const L = {
  'ui.title': ['Dinoorkester', 'Dino Band'],
  'ui.tagline': ['Iga dinosaurus on pill!', 'Every dinosaur is an instrument!'],
  'ui.play': ['Mängi järele', 'Copy the tune'],
  'ui.free': ['Mängi vabalt', 'Free play'],
  'ui.level': ['Tase {n}', 'Level {n}'],
  // what is going on
  'do.listen': ['Kuula!', 'Listen!'],
  'do.play': ['Nüüd sina!', 'Your turn!'],
  'do.oops': ['Oi! Kuula veel kord.', 'Oops! Listen once more.'],
  'do.yes': ['Tubli!', 'Well done!'],
  'do.groove': ['Tubli! Täpselt rütmis!', 'Well done! Right on the beat!'],
  'do.concert': ['Kontsert!', 'Concert!'],
  'do.free': ['Koputa dinosaurusi!', 'Tap the dinosaurs!'],
  'do.zones': ['Pea laulab kõrgelt, jalad madalalt.', 'The head sings high, the feet sing low.'],
  'do.rec': ['Mängi! Ma salvestan.', 'Play! I am recording.'],
  'do.song': ['Sinu lugu!', 'Your tune!'],
  // what the grown-up sees when a level starts
  'tip.first': ['Kuula, kes laulab, ja koputa samu!', 'Listen who sings, then tap the same ones!'],
  'tip.memory': ['Nüüd jäta lugu meelde.', 'Now remember the tune.'],
  'tip.tipi': ['Tipi puhub trompetit.', 'Tipi plays the trumpet.'],
  'tip.four': ['Neli pilli!', 'Four instruments!'],
  'tip.grow': ['Lugu kasvab iga korraga.', 'The tune grows every time.'],
  'tip.five': ['Viis pilli!', 'Five instruments!'],
  'tip.drum': ['Anki lööb trummi. Mitu lööki kuuled?', 'Anki beats the drum. How many beats can you hear?'],
  'tip.fast': ['Lühikesed ja pikad löögid.', 'Short beats and long beats.'],
  'tip.two': ['Kaks trummi: suur ja väike.', 'Two drums: a big one and a small one.'],
  'tip.mixed': ['Trumm ja pillid koos!', 'The drum and the band together!'],
  'tip.three': ['Suur trumm, väike trumm ja kõristi.', 'Big drum, small drum and shaker.'],
  'tip.plates': ['Stella plaadid mängivad! Vaata värve ja numbreid.', 'Stella’s plates can play! Follow the colours and numbers.'],
  // the tunes
  'song.buns': ['Soojad saiakesed', 'Hot Cross Buns'],
  'song.moon': ['Kuuvalgel', 'Au clair de la lune'],
  'song.lamb': ['Väike talleke', 'Mary Had a Little Lamb'],
  'song.hans': ['Väike Hans', 'Lightly Row'],
  'song.joy': ['Rõõmulaul', 'Ode to Joy'],
  'song.star': ['Väike täheke', 'Twinkle, Twinkle, Little Star'],
  'song.bridge': ['Londoni sild', 'London Bridge'],
  'song.jaan': ['Vennas Jaan', 'Frère Jacques'],
  'song.march': ['Dinode marss', 'The Dino March'],
  'win.title': ['Braavo!', 'Bravo!'],
  'win.final': ['Braavo! Sa oled dirigent!', 'Bravo! You are the conductor!'],
  'aria.corner': ['Tagasi lastenurka', 'Back to the kids’ corner'],
  'aria.home': ['Tagasi algusesse', 'Back to the start'],
  'aria.replay': ['Kuula uuesti', 'Listen again'],
  'aria.skip': ['Jäta vahele', 'Skip'],
  'aria.sound': ['Heli', 'Sound'],
  'aria.again': ['Uuesti', 'Again'],
  'aria.next': ['Järgmine tase', 'Next level'],
  'aria.beat': ['Taustarütm', 'Backing beat'],
  'aria.rec': ['Salvesta', 'Record'],
  'aria.song': ['Mängi salvestus ette', 'Play the recording'],
  'aria.band': ['Orkester', 'The band'],
  'aria.bells': ['Kellukesed', 'Bells'],
  'aria.choir': ['Koor', 'Choir'],
  'aria.bubbles': ['Mullid', 'Bubbles'],
};
export const has = (key) => key in L;

function pickLang() {
  if (typeof location === 'undefined') return 'et'; // the checks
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
