// Optional recorded voice. Drop recordings into public/audio/ and rebuild:
//   audio/k.mp3     the sound of a letter (lower case file name: k, õ, ä, ö, ü ...)
//   audio/kass.mp3  a word, named exactly as in src/words.js
//   audio/en/k.mp3, audio/en/cat.mp3   the same for English
// The build tells the game which files exist (__AUDIO__ from vite.config.js), so a missing one is never
// asked for: without recordings Estonian stays silent and the grown-up says the sounds.
// English falls back to the device's voice (like the books), when it has one.
import { isMuted } from './sound.js';

const HAVE = new Set(typeof __AUDIO__ !== 'undefined' ? __AUDIO__ : []);
let playing = null;

export function hush() {
  if (playing) {
    playing.pause();
    playing = null;
  }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// says a letter or a word; returns true if something is said
export function say(text, lang) {
  if (isMuted() || !text) return false;
  const name = text.toLowerCase().normalize('NFC');
  const file = `${lang === 'en' ? 'en/' : ''}${name}.mp3`;
  hush();
  if (HAVE.has(file)) {
    const a = new Audio(`audio/${file.split('/').map(encodeURIComponent).join('/')}`);
    a.onerror = () => {};
    a.play().catch(() => {});
    playing = a;
    return true;
  }
  if (lang !== 'en' || !('speechSynthesis' in window)) return false;
  try {
    // a single letter is said by its name, in capitals so "a" is not read as the word "a"
    const u = new SpeechSynthesisUtterance(name.length === 1 ? name.toUpperCase() : name);
    u.lang = 'en-GB';
    u.rate = 0.85;
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang.replace('_', '-') === u.lang) ?? voices.find((x) => x.lang.toLowerCase().startsWith('en'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

// is there a recording (not the device voice) for this letter or word?
export const recorded = (text, lang) => HAVE.has(`${lang === 'en' ? 'en/' : ''}${text.toLowerCase().normalize('NFC')}.mp3`);
