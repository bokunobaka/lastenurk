# Dinoorkester

A music game for ages 4–6. The dinosaurs are the instruments: Bruuno the tuba, Tipi the trumpet, Rex the singer, Stella with her
back plates as a xylophone, Pteri the flute, Anki who drums with his tail.

**Mängi järele** (copy the tune): the dinosaurs sing a short tune, each lit up while it sings, then the child taps it back.
The ear at the top means listen, the hand means your turn; the dots show how many notes there are and how far apart. 25 levels:

- **1–10** made-up tunes: two dinosaurs and two notes, up to five dinosaurs and five notes; in **7** and **10** one tune grows note by note
- **11–14, 16** drum patterns with one, two and three drums; **15** the drum and the band together
- **17–24** real songs, phrase by phrase, on big Stella's plates by colour and number: Hot Cross Buns, Au clair de la lune,
  Mary Had a Little Lamb, Lightly Row, Ode to Joy, Twinkle Twinkle, London Bridge, Frère Jacques; **25** a march of our own for the whole band

After a mistake the dinosaur looks puzzled and the tune is played again; after two slips in a tune the next one glows. Nothing can
be lost. At the end of a level the whole band plays its tunes as a concert (⏩ skips it).

**Mängi vabalt** (free play): tap anybody, with as many fingers as you like. Every note is from the scale C D E G A, so nothing can
sound wrong. Bruuno, Tipi, Rex and Pteri have three notes: feet low, head high. Four sets of instruments (band, bells, choir,
bubbles), a backing beat (tortoise, hare, off), and a recorder: ● records, ▶ plays it back (you can play along).

- Stars per level: 3 with at most two slips, 2 with up to six, else 1 (saved in the browser as `dinoorkester.best`).
- Rhythm is judged very loosely: only which drum and how many count. Whoever also keeps the long and short gaps gets extra stars flying.
- Everything that sounds can also be seen, so the game works with the sound off.
- The last recording is kept in the browser (`dinoorkester.song`). Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev          # ?level=12 opens a level, &seed=5 fixes its tunes, &auto plays by itself (&auto=wrong slips first,
                         # &auto=stop stays on the win card), &fast=4 hurries; ?free opens free play
    npm run build        # dist/, relative paths
    npm run check        # every level over 400 random seeds, the scale of free play, the loose rhythm test
    npm run check:sound  # plays every instrument in headless Chromium and measures pitch, loudness, clipping and clicks
                         # (-- --gains prints new volumes for LEVEL in src/synth.js)
    npm run playthrough  # after a build: all levels in both languages, slips, free play, recorder, offline
    npm run gallery      # draws the band into gallery.png
                         # (the last three use the Playwright in books/)

## Files

    src/band.js      who plays what: notes, colours, instrument sets
    src/synth.js     the instruments, made with Web Audio only; the limiter at the end
    src/sound.js     the audio context, notes in time, the backing beat, mute
    src/levels.js    the levels, made-up tunes from a seed, the loose rhythm test, the bass for the concert
    src/art.js       the drawings
    src/stage.js     puts the dinosaurs on the stage, moves them, fingers
    src/main.js      screens, copying, concert, free play, recorder
