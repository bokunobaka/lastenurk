// All words, [estonian, english]. The player cannot read: everything works by pictures, the words are for the grown-up and the screen reader.
const L = {
  'ui.title': ['Võlupliiats', 'Magic Pencil'],
  'ui.tagline': ['Joonista, ja pilt ärkab ellu!', 'Draw, and your picture comes alive!'],
  'ui.draw': ['Joonista', 'Draw'],
  'ui.album': ['Minu pildid', 'My pictures'],
  'ui.continue': ['Joonista edasi', 'Go on drawing'],
  'ui.alive': ['Võlu!', 'Magic!'],
  'ui.save': ['Salvesta pilt', 'Save the picture'],
  'album.empty': ['Siin pole veel ühtegi pilti.', 'No pictures here yet.'],
  'album.hold': ['Kustutamiseks hoia prügikasti all.', 'Hold the bin down to delete.'],
  'album.full': ['Seadme mälu on täis: uued pildid ei jää alles. Kustuta mõni vana pilt.', 'The device is full: new pictures will not be kept. Delete some old ones.'],
  'album.memory': ['See brauser ei luba pilte salvestada: need jäävad alles ainult lehe sulgemiseni.', 'This browser does not allow saving: pictures stay only until the page is closed.'],
  'save.failed': ['Salvestamine ei õnnestunud.', 'Saving did not work.'],
  'aria.corner': ['Tagasi lastenurka', 'Back to the kids’ corner'],
  'aria.home': ['Algusesse', 'To the start'],
  'aria.album': ['Minu pildid', 'My pictures'],
  'aria.new': ['Uus leht', 'New sheet'],
  'aria.paper': ['Vaheta paberit', 'Change the paper'],
  'aria.undo': ['Võta tagasi', 'Undo'],
  'aria.redo': ['Tee uuesti', 'Redo'],
  'aria.sound': ['Heli', 'Sound'],
  'aria.magic': ['Võlu pilt ellu', 'Bring the picture to life'],
  'aria.back': ['Tagasi joonistama', 'Back to drawing'],
  'aria.close': ['Sulge', 'Close'],
  'aria.delete': ['Kustuta (hoia all)', 'Delete (hold down)'],
  'aria.canvas': ['Joonistuspaber', 'Drawing paper'],
  'aria.picture': ['Pilt {n}', 'Picture {n}'],
  'size.0': ['Peenike', 'Thin'],
  'size.1': ['Keskmine', 'Medium'],
  'size.2': ['Jäme', 'Thick'],
  'tool.marker': ['Viltpliiats', 'Marker'],
  'tool.crayon': ['Rasvakriit', 'Crayon'],
  'tool.rainbow': ['Vikerkaar', 'Rainbow'],
  'tool.glitter': ['Sädelus', 'Glitter'],
  'tool.fur': ['Karvane pintsel', 'Furry brush'],
  'tool.feet': ['Dinojäljed', 'Dinosaur footprints'],
  'tool.fill': ['Värviämber', 'Paint bucket'],
  'tool.stamp': ['Templid', 'Stamps'],
  'tool.eraser': ['Kustukumm', 'Eraser'],
  'paper.white': ['Valge paber', 'White paper'],
  'paper.sky': ['Taevas', 'Sky'],
  'paper.sea': ['Meri', 'Sea'],
  'paper.meadow': ['Aas', 'Meadow'],
  'paper.night': ['Öö', 'Night'],
  'mode.hop': ['Hüppa', 'Hop'],
  'mode.dance': ['Tantsi', 'Dance'],
  'mode.swim': ['Uju', 'Swim'],
  'mode.fly': ['Lenda', 'Fly'],
  'mode.roll': ['Veere', 'Roll'],
  'mode.sleep': ['Maga', 'Sleep'],
  'col.red': ['punane', 'red'],
  'col.orange': ['oranž', 'orange'],
  'col.yellow': ['kollane', 'yellow'],
  'col.green': ['roheline', 'green'],
  'col.sky': ['helesinine', 'light blue'],
  'col.blue': ['sinine', 'blue'],
  'col.purple': ['lilla', 'purple'],
  'col.pink': ['roosa', 'pink'],
  'col.skin': ['beež', 'peach'],
  'col.brown': ['pruun', 'brown'],
  'col.black': ['must', 'black'],
  'col.white': ['valge', 'white'],
};
export const KEYS = Object.keys(L);
export const pick = (pair) => pair[lang === 'en' ? 1 : 0];

function pickLang() {
  if (typeof location === 'undefined') return 'et';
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
  let s = L[key] ? pick(L[key]) : key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
// fills every [data-i18n] text and [data-i18n-aria] label on the page
export function applyText(root = document) {
  document.documentElement.lang = lang;
  document.title = t('ui.title');
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
}
