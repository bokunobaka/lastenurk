# Leia paar

A memory game for ages 4–6. Cards lie face down; tap two to turn them over. A pair stays open (the
cards turn green and the picture does a little dance: animals hop, cars drive, stars spin, fish swim),
two that are not a pair shake gently and turn back. 20 levels, from 2 pairs up to 10:

- **1–2** fruit and pets, 2–3 pairs; all the cards show for a moment first
- **3, 8** the dinosaurs of *Väikese Rexi päev* (Rex, Tipi, Stella, Anki, Pteri, Bruuno)
- **4, 5, 7, 10, 12, 14, 17** things that go, toys, the zoo, the woods, Princess Frida's castle (Frida
  with her three-jewel crown), the sea, fruit and vegetables
- pairs that are not the same picture: **6, 18** a picture and its shadow, **9, 19** a mother and her
  baby (big and small), **11** dots and the numeral, **13** a splash of paint and a thing of that colour,
  **15** an animal and what it eats, **16** a capital and a small letter
- **20** all the friends, 10 pairs

Each level has more pairs than it deals, so a replay brings other pictures. No pair is dealt right next
to each other.

- Stars by turns (two cards turned over = one turn), never a fail: 3 stars up to 2 × pairs + 1 turns,
  2 stars up to 3 × pairs + 2 (one more each on levels whose pairs are not the same picture). That is
  about what a child who remembers well / now and then needs; `npm run check` plays it out.
- 👀 peek: every closed card shows for a moment (counts as one turn).
- On the first level a hand shows where to tap when the child waits.
- Tapping a found card makes it dance again.
- The grid is chosen for the screen (phone upright, tablet sideways …): the biggest square cards that fit.
- No voice: the texts are for the grown-up. Sounds are Web Audio beeps (each pair found climbs a little
  tune, a fanfare at the end).
- Stickers for the lastenurk album at levels 1, 7, 14 and 20 (`site/stickers.js`, saved progress
  `localStorage["leia-paar.best"]`).
- English with `?lang=en` (or the landing page choice). Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev        # http://localhost:5173 (?level=12 opens a level, &seed=5 fixes the deal,
                       # &auto plays by itself with a perfect memory, &auto=stop stays on the win card,
                       # &fast=4 makes everything quicker)
    npm run build      # dist/, relative paths
    npm run check      # every level: pictures exist, no pair twice, deals, star limits, card sizes
    npm run gallery    # draws every picture and card face into gallery.png (uses the Playwright in books/)

## Files

    src/levels.js    the levels (name, kind of pair, pairs dealt, the set to deal from), deal(), star limits
    src/art.js       the pictures, face() (shadow, small, colour, dots, numeral, letter), the card back
    src/grid.js      which grid fits the screen best
    src/main.js      screens, turning cards, pairs, peek, the hint hand, stars
    src/i18n.js      Estonian and English texts
    src/sound.js     Web Audio beeps (no sound files)

## Adding a picture or a level

A picture: draw it in `PICS` in `src/art.js` (200 × 200 around 0, 0; a `disc()` background is left out
for shadows and the big/small cards). A level: add it to `RAW` in `src/levels.js` with a set of pairs
made by `same()`, `shadow()`, `baby()`, `colour()`, `food()`, `dots()` or `letters()`. If the number of
levels changes, update the stickers' `at` in `site/stickers.js`. Then `npm run check` and `npm run gallery`.
