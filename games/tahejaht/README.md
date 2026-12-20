# Tähejaht

A letter game for ages 4–6: first letters and first sounds. Tähti the owl holds up a big letter
("K k"); three pictures appear (kass, auto, lill) and the child taps the one that starts with it. A right
picture jumps, sparkles and spells its word underneath with the first letter lit up (**k**ass); a wrong
one wobbles (no penalty, try again). Estonian is spelled as it sounds, so the first letter is the first
sound. 25 levels, 4–6 rounds each, a star per round under Tähti:

- **1–5** distinct first sounds, capital and small letter together (A M S, K L O, E I P T, U R N V, all mixed)
- **6** the other way round: Tähti holds a picture, tap the letter it starts with
- **7** four pictures; **8** several are right: find them all
- **9–12** small letters only; **10** a catch round: letters float up in bubbles, pop every K and k
- **13–14** new letters Õ Ä Ö Ü
- **15–19** letters that look alike, always shown together: a/ä, o/õ/ö, u/ü, B/D, b/d
- **20–25** find-all with small letters, catching ö among o õ ä, picking from four look-alike letters,
  everything mixed, fast bubbles, and a last level with a bit of everything

- Easy levels never put a look-alike or sound-alike letter among the wrong pictures (o/õ, b/p, d/t, m/n…).
- Stars per level: 3 with at most one mistake, 2 with up to three, else 1 (saved in the browser).
- 💡 rings the right picture and a hand taps it; on catch levels the right bubbles glow. On the first
  level the hand comes by itself when the child waits.
- No voice by default: the texts are for the grown-up, who says the sound and names the pictures.
  Tapping Tähti hoots (or says the letter again, see below).
- English (`?lang=en`, or the landing page choice) has its own words for the same pictures, so the first
  letter is right in English too (cat for C, never for K; no "chair" for C, no "one" for O).
- Works offline once loaded (service worker).

## Recordings (optional)

Put mp3 files in `public/audio/` and rebuild; without them the game is silent and nothing is requested:

    public/audio/k.mp3        the sound of a letter (file name in lower case: a, b, … õ, ä, ö, ü)
    public/audio/kass.mp3     a word, named as in src/words.js (õun.mp3, ämblik.mp3 …)
    public/audio/en/c.mp3, public/audio/en/cat.mp3      the same for English

The letter is said when a round starts and when Tähti is tapped, the word when its picture is tapped.
English without recordings uses the device's voice (like the books), when there is one.

## Commands

    npm install
    npm run dev        # http://localhost:5173 (?level=12 opens a level, &seed=5 fixes its rounds,
                       # &auto plays by itself, &auto=wrong taps one wrong answer per round first)
    npm run build      # dist/, relative paths
    npm run check      # words, pictures and every level in both languages over 400 random seeds
    npm run gallery    # draws every picture with its words into gallery.png (uses the Playwright in books/)

## Files

    src/words.js     every picture's word in Estonian and English, first letters and first sounds
    src/levels.js    the levels, and makeRounds(): a level's rounds from its plan and a seed
    src/art.js       the pictures, Tähti the owl, bubbles, as SVG strings
    src/main.js      screens, layout, answering, spelling, catch bubbles, hints, stars
    src/voice.js     the optional recordings (and the English device voice)
    src/i18n.js      Estonian and English texts
    src/sound.js     Web Audio beeps (no sound files)

## Adding a picture or a level

A picture: draw it in `PICS` in `src/art.js` (200 × 200 around 0, 0) and add its words to `WORDS` in
`src/words.js` (null where the word would be unclear in that language). A level: add a plan to `LEVELS` in
`src/levels.js`. Then `npm run check` and `npm run gallery`.
