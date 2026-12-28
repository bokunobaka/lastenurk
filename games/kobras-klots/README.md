# Kobras Klots

A word-building game for ages 4–6. A picture shows, and the child puts its name together out of wooden letter blocks: tap them in
order, or drag each one into its place. A block that does not fit wobbles back. When the word is ready its letters sing one by
one, the picture comes alive (the car drives off, the ball rolls) and Klots the beaver's log house grows by a piece. Five or
six words make a house. 25 levels:

- **1–3** one letter is missing, first or last; **4–5** the first whole words, with the letters showing faintly
- **6** change one letter: kuu, puu, luu, suu (English: car, cat, hat, bat)
- **7–8** whole words without help; **9** a letter inside the word; **10** the double letter (kass, tool)
- **11–13** small letters; **14, 16** one block too many; **15** whole words with double letters
- **17–21** five-letter words, missing vowels, two blocks too many; **22–25** words of six and seven letters

- Vowels are red blocks, the other letters blue. On easy levels an extra block never looks or sounds like a missing letter.
- Stars per level: 3 with at most two slips, 2 with up to six, else 1 (saved in the browser as `kobras-klots.best`).
- 💡 shows a hand carrying the right block to its place. After three slips in a word the letters show faintly.
- Tapping the picture makes it move; tapping Klots writes the word for the grown-up at the top.
- No Estonian voice by default. English uses the device's voice. Recordings: `public/audio/<word>.mp3`, `public/audio/en/<word>.mp3`.
- Works offline once loaded (service worker).

## Commands

    npm install
    npm run dev        # ?level=12 opens a level, &seed=5 fixes its words, &auto plays by itself
                       # (&auto=wrong slips first, &auto=stop stays on the win card), &fast=4 hurries
    npm run build      # dist/, relative paths
    npm run check      # words, pictures and every level in both languages over 400 random seeds
    npm run gallery    # draws every picture with its words into gallery.png (uses the Playwright in books/)

## Files

    src/words.js     every word in Estonian and English, and what its picture does
    src/pics.js      the pictures: from ../tahejaht and ../leia-paar, and the ones drawn here
    src/levels.js    the levels, and makeRounds(): a level's words and blocks from its plan and a seed
    src/art.js       Klots, his house, the blocks
    src/main.js      screens, layout, dragging, hints, stars, how the pictures move
    src/voice.js, src/sound.js, src/i18n.js      optional recordings, Web Audio sounds, texts
