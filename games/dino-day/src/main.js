import './style.css';
import { Game } from './game.js';
import { ui } from './ui.js';
import { say } from './speech.js';
import { lang } from './i18n.js';
import { loadModels } from './assets.js';

ui.init();
await loadModels((k) => ui.setLoading(k * 0.95)); // the dinosaurs and the world, before anything is built
const game = new Game(document.getElementById('c'));
ui.onQuestTap = () => game.step && say(game.step.hint);
game.start();

// handy for poking at the game from the dev console
window.__game = game;

game.init().then(() => {
  // dev shortcuts: ?day=3 starts that day straight away, ?area=jungle previews a place
  const q = new URLSearchParams(location.search);
  if (q.has('day')) game.startDay(Number(q.get('day')));
  else if (q.has('area')) {
    game.loadArea(q.get('area'));
    game.snapCamera();
    ui.hideTitle();
    game.state = 'play';
  }
});

// on the lastenurk site (/games/<name>/) the title screen gets a button back to the landing page
if (/\/games\/[^/]+\/(index\.html)?$/.test(location.pathname)) {
  const corner = document.getElementById('cornerBtn');
  corner.href = `../../?lang=${lang}`;
  corner.hidden = false;
}

// offline support: only in the built game (the dev server would cache stale code)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // the models are awaited above, so the page has usually finished loading by now
  const register = () => navigator.serviceWorker.register('./sw.js').catch(() => {});
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
