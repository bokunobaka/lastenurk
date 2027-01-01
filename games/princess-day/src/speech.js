// Spoken lines + a subtitle for grown-ups.
// Estonian: two storytellers, Evelin and Joonas, recorded line by line (public/voice/et/<name>/<id>.mp3, listed in
// manifest.json with their length in seconds). A line without a recording stays a subtitle: the devices' own Estonian
// voices are bad. English: the device's voice.
import { isMuted, onMuteChange, getVolume } from './audio.js';
import { lang } from './i18n.js';
import { lineId } from './hash.js';

const BASE = import.meta.env.BASE_URL;
const VOICES = { female: 'evelin', male: 'joonas' };
const VOICE_KEY = 'lastenurk.voice'; // the same choice as in the books
const PAUSE = 0.35; // seconds between two lines that follow each other

export const hasVoices = lang === 'et';
let narrator = 'female';
try {
  if (localStorage.getItem(VOICE_KEY) === 'male') narrator = 'male';
} catch {}

let voice = null; // the device's voice (English)
let subtitleTimer = 0;
let clips = {}; // { evelin: { <line id>: seconds }, joonas: … }
let busyUntil = 0; // when the line being spoken ends
let next = null; // the line waiting for it: { text, valid }
let nextTimer = 0;

if (hasVoices)
  fetch(`${BASE}voice/${lang}/manifest.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((m) => (clips = m))
    .catch(() => {});

export const getNarrator = () => narrator;
export function setNarrator(who) {
  narrator = who === 'male' ? 'male' : 'female';
  try {
    localStorage.setItem(VOICE_KEY, narrator);
  } catch {}
}

function pickVoice() {
  const mine = window.speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
  voice = mine.find((v) => /(female|samantha|zira|karen|moira|tessa|serena)/i.test(v.name)) || mine[0] || null;
}

if (!hasVoices && 'speechSynthesis' in window) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

// One player for all clips. iPads let a page play sound by itself only through a player that a tap has started once,
// so the first tap plays a moment of silence (or the line that was refused just before it).
const player = new Audio();
let refused = 0;
const SILENCE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
const TAPS = ['pointerup', 'touchend', 'click', 'keydown'];
function unlock() {
  if (!player.paused) return;
  if (!refused || performance.now() - refused > 4000 || isMuted()) player.src = SILENCE;
  refused = 0;
  player.play().then(() => TAPS.forEach((e) => removeEventListener(e, unlock, true))).catch(() => {});
}
if (hasVoices) TAPS.forEach((e) => addEventListener(e, unlock, true));

function stopClip() {
  refused = 0;
  if (!player.paused) player.pause();
}

onMuteChange((m) => m && stopClip());

export function say(text) {
  if (next && next.text === text) dropNext();
  const id = lineId(text);
  const clip = clips[VOICES[narrator]]?.[id];
  const secs = clip || 0.6 + text.length * 0.07;
  busyUntil = performance.now() + secs * 1000;
  if (next) wait();

  const el = document.getElementById('subtitle');
  if (el) {
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(subtitleTimer);
    subtitleTimer = setTimeout(() => el.classList.remove('show'), Math.max(4200, secs * 1000 + 900));
  }
  stopClip();
  if (isMuted()) return;

  if (clip) {
    player.src = `${BASE}voice/${lang}/${VOICES[narrator]}/${id}.mp3`;
    player.volume = getVolume();
    // sound can be refused before the first tap
    player.play().catch((e) => e.name === 'NotAllowedError' && (refused = performance.now()));
    return;
  }
  if (!voice) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.pitch = 1.25;
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

// says the line once the one being spoken is over, if `valid()` still holds by then; only the newest one waits
export function sayNext(text, valid = () => true) {
  next = { text, valid };
  wait();
}

function wait() {
  clearTimeout(nextTimer);
  const left = busyUntil - performance.now();
  nextTimer = setTimeout(
    () => {
      const n = next;
      next = null;
      if (n && n.valid()) say(n.text);
    },
    left > 0 ? left + PAUSE * 1000 : 0
  );
}

export function dropNext() {
  clearTimeout(nextTimer);
  next = null;
}
