# Tähejälg

A letter-tracing game for ages 4–6, the follow-up to Tähejaht. A big letter is drawn as a fat dotted
road, one road per stroke. The stroke to trace now is yellow, with arrows, a little star at its end and a
green start dot with the stroke's number in it. The child puts a finger on the green dot and pulls it
along the road; the ink follows the road, never the finger. Wandering a little off the road holds the
ink, going far off lets go of the dot (no penalty, touch the dot again and carry on). A finished stroke
turns solid, then the next one starts. A finished letter bounces and Tähti the owl cheers and shows a
picture that starts with it, its word spelled underneath (**B**ANAAN). After a digit she shows that many
stars.

25 levels, 3–5 letters each, a star per letter under Tähti:

- **1–2** capitals with straight lines: I L T, H E F
- **3–5** round ones: O C U, J D P G, B R S Š (English: B R S Q)
- **6–7** slanting lines: V A K, M N Z Ž (English: M N Z)
- **8–9** Õ Ä Ö Ü, then W X Y (English: W X Y, then G S Q J)
- **10** whole words, one letter at a time: EMA ISA UKU (English: MOM DAD CAT)
- **11–19** small letters: l i t, o c a e, d g q, n m h r, u b p, k f j, s v w (š), x y z (ž),
  õ ä ö ü (English: b d p q)
- **20** small-letter words: kass auto pall (English: dog sun egg)
- **21–22** digits 1–5 and 6–9, 0
- **23–24** no road: only the start dot and an arrow; the letter to copy is on Tähti's card
- **25** a name: FRIDA

- Stars per level: 3 when the finger let go of the dot at most once per letter, else 2 (saved in the browser).
- 💡 slides a hand along the stroke from the dot to its end. The hand also comes by itself when the child
  waits (after 4 s on the first two levels, 9 s later on).
- No voice: the texts are for the grown-up. Sounds are Web Audio beeps (a soft blip climbs as the ink
  grows). Tapping Tähti hoots.
- English (`?lang=en`, or the landing page choice) traces the English alphabet and has its own words.
- Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev        # http://localhost:5173 (?level=12 opens a level, &seed=5 fixes its pictures,
                       # &auto traces by itself with real pointer events, &auto=slip also goes far off once
                       # per stroke, &auto=stop stays on the win card, &fast=3 traces faster)
    npm run build      # dist/, relative paths
    npm run check      # every letter's strokes (inside the box, traceable, not backwards), words, pictures,
                       # and every level in both languages
    npm run gallery    # draws every letter with its numbered strokes, the digit pictures and every picture
                       # into gallery.png (uses the Playwright in books/)

## Files

    src/letters.js   every letter, small letter and digit as strokes (little paths in a 100 × 130 box)
    src/trace.js     following the finger along a stroke (no DOM: npm run check uses it too)
    src/levels.js    the levels, and makeItems(): what a level traces and the pictures after each
    src/words.js     every picture's word in Estonian and English (most from Tähejaht)
    src/art.js       the pictures and Tähti the owl (from Tähejaht), a few new pictures, the digit stars
    src/main.js      screens, layout, tracing, the card, hints, stars
    src/i18n.js      Estonian and English texts
    src/sound.js     Web Audio beeps (no sound files)

## Adding a letter or a level

A letter: add its strokes to `LETTERS` in `src/letters.js` (the comment at the top explains the little
path language), in the order a child writes them. A level: add it to `LEVELS` in `src/levels.js`. Then
`npm run check` and `npm run gallery`. If the number of levels changes, update the `tahejalg` stickers'
`at` values in `site/stickers.js`.
