# Numbrirada

A number game for ages 4–6, built on Tähejälg's tracing (`games/tahejalg/`). A big digit is drawn as a fat
dotted road, one road per stroke. The child puts a finger on the green start dot and pulls it along the road;
the ink follows the road, never the finger. Wandering a little off holds the ink, going far off lets go of the
dot (no penalty, touch it again and carry on). Krooks the frog (from Konn Krooks) holds a card with the number.

What comes after a number:

- **counting** (1–9): that many things pop up on the paper; tapping each one counts it (1, 2, 3 … badges)
- **0**: an empty plate; **10–20**: ten-frames, one full ten and the rest ("12 on kümme ja 2")
- **missing number**: the card shows a row like `3 ? 5 6`, the child traces the missing one, it turns green
- **dot-to-dot**: numbered dots joined 1 → 2 → … → back to 1, one line at a time; the card shows the next
  number to go to. The finished picture fills in and moves (smoke from the chimney, a beating heart …)
- **countdown**: 5 4 3 2 1 0, then the rocket on the card takes off

24 levels:

| | |
|---|---|
| 1–4 | 1 2 3, 4 5, 6 7, 8 9, each counted |
| 5 | 0 and 10 |
| 6, 8, 11, 12 | dot-to-dot with a road: house (1–5), crown (1–7), boat (1–7), star (1–10) |
| 7, 9 | mixed digits, counted |
| 10, 17, 21 | missing numbers: counting up, backwards, then 10–20 |
| 13, 14, 16 | 11–20 digit by digit, ten-frames |
| 15, 18, 20, 22, 23 | dot-to-dot without a road (find the next number): fish, rocket, cat and heart, Rex (1–16), Stella (1–20) |
| 19 | digits without a road (only the start dot) |
| 24 | rocket countdown |

- Stars per level: 3 when the finger let go of the dot at most once per number, else 2 (saved in the browser).
- 💡 slides a hand along the stroke (or points at the next thing to count); it also comes by itself when the
  child waits.
- No voice: the texts are for the grown-up. Sounds are Web Audio beeps. Tapping Krooks croaks.
- English with `?lang=en` (or the landing page choice). Works offline once loaded (service worker).
- Stickers for the lastenurk album at levels 1, 6, 13 and 24 (`site/stickers.js`, saved progress
  `localStorage["numbrirada.best"]`).

## Commands

    npm install
    npm run dev        # http://localhost:5173 (?level=12 opens a level, &seed=5 fixes the things to count,
                       # &auto plays by itself with real pointer events, &auto=slip also goes far off once
                       # per stroke, &auto=stop stays on the win card, &fast=3 traces faster)
    npm run build      # dist/, relative paths
    npm run check      # every digit and dot-to-dot line can be traced, every level is valid

## Files

- `src/letters.js` the digits' strokes (same as Tähejälg) and the stroke parser
- `src/dots.js` the dot-to-dot pictures: dots in a 200 × 200 design box, the finished drawing
- `src/trace.js` following the finger along a stroke (no DOM; the check uses it too). `endR`/`endAt` let a
  dot-to-dot line finish as soon as the finger reaches the next dot.
- `src/levels.js` the levels, `src/art.js` Krooks, the things to count, ten-frames, the rocket
- `src/main.js` the game, `src/i18n.js` texts, `src/sound.js` beeps
