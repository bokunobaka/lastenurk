# Rexi kell

A clock game for ages 4–6. Rex the dinosaur's day goes by a big cuckoo clock: the child turns its hands to the time on the card, and Rex
wakes up, eats, goes to kindergarten, jumps in a puddle, has his bath or falls asleep. Pteri comes out of the clock and calls, the bell
strikes the hour while the numbers light up one by one, and the sky behind goes on from dawn to starry night. 25 levels:

- **1–3** copy the small clock, full hours, from morning to bedtime; **5, 7** the card has only a number ("kell 7"); **9, 14** 7:00 as on a phone
- **4, 11** the clock and the sky show a time: which picture belongs to it? Two of the three have the same hour, one by day, one by night
- **6, 13** put three pictures in the order of the day; **8** which clock shows this time?
- **10, 12** one, two or three hours later
- **15–21** half hours: the blue minute hand turns too and carries the hour hand along, as in a real clock
- **22–25** quarter hours

- The hour hand is red, short and thick (like the hour numbers), the minute hand blue, long and slim. The hand comes to the finger from
  anywhere on the face, ticks on the way and snaps to the step of the level.
- The right time counts as soon as the hand is let go. A wrong one is a slip only when the hand has rested for a while (2.6 s), so a child can
  turn it bit by bit. Stars per level: 3 with at most two slips, 2 with up to six, else 1 (saved in the browser as `rexi-kell.best`).
- 💡 shows which hand to turn and how far. After three slips the right hands show faintly on the face.
- Half hours and quarters are said toward the next hour in Estonian: 7:30 is "pool kaheksa", 7:15 "veerand kaheksa", 7:45 "kolmveerand
  kaheksa". The first levels with them show a clock to copy, the words are for the grown-up. Afternoon times are shown as on the face (1:00, not 13:00).
- No voice; all sounds are made with Web Audio. Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev        # ?level=12 opens a level, &seed=5 fixes its chance, &auto plays by itself
                       # (&auto=wrong is wrong once in every round, &auto=stop stays on the win card), &fast=4 hurries
    npm run build      # dist/, relative paths
    npm run check      # time words, hands and every level over 400 random seeds
    npm run gallery    # draws every picture at four moments into gallery.png (uses the Playwright in books/)

## Files

    src/time.js      times, angles, time words in both languages, snapping: no drawing, all of it tested
    src/levels.js    what Rex does in a day, the levels, makeRounds()
    src/scenes.js    the twelve pictures, each a function of a moment from 0 (waiting) to 1 (done)
    src/art.js       Rex, the clock, the sky
    src/main.js      screens, layout, turning the hands, choosing, ordering, hints, stars
    src/sound.js, src/i18n.js      Web Audio sounds, texts
