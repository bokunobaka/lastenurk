// Everything about time, without any drawing: npm run check tests all of it.
// A time is minutes since midnight (7:30 in the morning = 450); on the clock's face only `at % 720` shows.

export const HALF = 720;
export const mod = (n, m) => ((n % m) + m) % m;
export const face = (at) => mod(at, HALF);
export const sameFace = (a, b) => face(a) === face(b);

// "19:30" -> 1170
export function parse(s) {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
}

// where the hands point, in degrees clockwise from 12
export const minuteAngle = (at) => mod(at, 60) * 6;
export const hourAngle = (at) => face(at) / 2;

// the number an hour is called by: 0 -> 12, 13 -> 1
export const hour12 = (at) => mod(Math.floor(at / 60) - 1, 12) + 1;
export const digital = (at) => `${hour12(at)}:${String(mod(at, 60)).padStart(2, '0')}`;

export const HOURS = {
  et: ['üks', 'kaks', 'kolm', 'neli', 'viis', 'kuus', 'seitse', 'kaheksa', 'üheksa', 'kümme', 'üksteist', 'kaksteist'],
  en: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
};

// How a time is said. Estonian counts quarters and halves toward the NEXT hour: 7:15 is "veerand kaheksa",
// 7:30 "pool kaheksa", 7:45 "kolmveerand kaheksa"; English says quarter past seven, half past seven, quarter to eight.
export function timeWords(at, lang) {
  const now = HOURS[lang][hour12(at) - 1], next = HOURS[lang][hour12(at + 60) - 1];
  const m = mod(at, 60);
  const say =
    lang === 'et'
      ? { 0: `kell ${now}`, 15: `veerand ${next}`, 30: `pool ${next}`, 45: `kolmveerand ${next}` }
      : { 0: `${now} o’clock`, 15: `quarter past ${now}`, 30: `half past ${now}`, 45: `quarter to ${next}` };
  if (!(m in say)) throw new Error(`no words for ${digital(at)}`);
  return say[m];
}
// "Kell on seitse", "Kell on pool kaheksa" / "It is seven o'clock"
export const itIs = (at, lang) => (lang === 'et' ? `Kell on ${timeWords(at, lang).replace(/^kell /, '')}` : `It is ${timeWords(at, lang)}`);

// is there sun or moon in the sky?
export const isDay = (at) => mod(at, 1440) >= 360 && mod(at, 1440) < 1140;

// Turning a hand. The minute hand carries the hour hand with it, as in a real clock: it changes the time by its own angle.
// The hour hand goes from hour to hour and leaves the minutes as they are.
export const snap = (at, step) => Math.round(at / step) * step;
export const snapHour = (at, minutes) => Math.round((at - minutes) / 60) * 60 + minutes;
// the shorter way from one angle to another, -180 … 180
export const turn = (from, to) => mod(to - from + 180, 360) - 180;

// Which hand to turn next to get to `goal`, and how far (in minutes, the shorter way); null when the time is right.
// First the minute hand (it moves the hour as well), then the hour hand.
export function nextMove(at, goal) {
  const dm = turn(minuteAngle(at), minuteAngle(goal)) / 6;
  if (dm) return { hand: 'minute', by: dm === -30 ? 30 : dm };
  const dh = mod(goal - at + 360, 720) - 360;
  return dh ? { hand: 'hour', by: dh === -360 ? 360 : dh } : null;
}
