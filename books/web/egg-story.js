// "Rex ja suur muna" — Rex finds an egg, looks for its mother, and a baby comes out. Same engine as the other books
// (book.js + motion.js); the pictures are live three.js scenes from rex3d/rex3d.js (source: books/rex3d/src/egg.js).

const TITLE = "Rex ja suur muna";
const TITLE_EN = "Rex and the Big Egg";
const CHAPTER_CARD = 2.4;

const PAGES = [
  { scene: "cover", text: "Rex ja suur muna", en: "Rex and the Big Egg", particles: "glitter" },
  {
    scene: "find",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul läks Rex jalutama. Kõps! Ta komistas millegi otsa. Rohu sees oli suur täpiline muna!",
    en: "In the morning Rex went for a walk. Bump! He tripped over something. In the grass there was a big spotted egg!",
    particles: "petal",
    stickers: [["KÕPS!", "#ff5c8a", 74, 20, 3.3]],
  },
  {
    scene: "knock",
    text: "„Kelle muna see on?” imestas Rex. Ta pani kõrva vastu koort. Kop-kop! Keegi koputas seestpoolt!",
    en: "“Whose egg is this?” wondered Rex. He put his ear to the shell. Knock-knock! Someone was knocking from the inside!",
    particles: "petal",
    stickers: [["KOP-KOP!", "#8e44ff", 76, 20, 4.2]],
  },
  {
    scene: "leaves",
    text: "Munal oli jahe. Rex tegi talle lehtedest pehme pesa. „Ära karda! Ma otsin su emme üles,” lubas ta.",
    en: "The egg was chilly. Rex made it a soft nest of leaves. “Don’t be afraid! I will find your mummy,” he promised.",
    particles: "leaf",
  },
  {
    scene: "tipi",
    chapter: { title: "Kelle muna?", en: "Whose Egg?", icon: "egg" },
    text: "„Tipi, kas see on teie muna?” küsis Rex. „Ei ole,” ütles Tipi. „Meie pere munad on sinised.”",
    en: "“Tipi, is this your family’s egg?” asked Rex. “No, it isn’t,” said Tipi. “Our eggs are blue.”",
    particles: "petal",
  },
  {
    scene: "others",
    text: "„Meie munad on triibulised,” ütles Stella. „Ja meie munad on pisikesed,” ütles Anki. Kelle muna see siis on?",
    en: "“Our eggs have stripes,” said Stella. “And our eggs are tiny,” said Anki. So whose egg is it?",
    particles: "petal",
  },
  {
    scene: "roll",
    text: "Oi-oi! Muna hakkas mäest alla veerema. Veere-veere-veere! „Püüdke kinni!” hüüdis Rex.",
    en: "Oh no! The egg began to roll down the hill. Roly-poly-roly! “Catch it!” shouted Rex.",
    particles: "leaf",
    stickers: [["OI-OI!", "#ff8a00", 78, 20, 1.4]],
  },
  {
    scene: "stop",
    text: "Anki pani oma tugeva saba ette. Stopp! Muna jäi seisma. Ta oli täiesti terve. Tubli, Anki!",
    en: "Anki put his strong tail in the way. Stop! The egg stood still. It was not hurt at all. Well done, Anki!",
    particles: "leaf",
    stickers: [["STOPP!", "#ff5c8a", 50, 20, 3.0]],
  },
  {
    scene: "lookout",
    text: "Bruuno sirutas kaela ja vaatas üle metsa. Pteri lendas kõrgele ja vaatas ka. Aga emmet ei olnud kuskil.",
    en: "Bruuno stretched his neck and looked over the forest. Pteri flew up high and looked too. But the mummy was nowhere to be seen.",
    particles: "petal",
  },
  {
    scene: "warm",
    text: "Õhtul istusid sõbrad muna ümber ja hoidsid teda soojas. Rex laulis munale tasakesi unelaulu.",
    en: "In the evening the friends sat around the egg and kept it warm. Rex sang it a quiet lullaby.",
    particles: "firefly",
  },
  {
    scene: "crack",
    chapter: { title: "Krõks!", en: "Crack!", icon: "egg" },
    text: "Hommikul tegi muna: krõks! Koore sisse tuli pragu. Krõks! Veel üks! Koputa sina ka!",
    en: "In the morning the egg went: crack! There was a crack in the shell. Crack! Another one! You knock too!",
    particles: "bokeh",
    stickers: [["KRÕKS!", "#ff8a00", 24, 20, 2.4]],
  },
  {
    scene: "hatch",
    text: "Plõks! Munast vaatas välja pisike dinobeebi. Tal oli munakoor mütsiks peas. „Piu!” ütles beebi.",
    en: "Pop! A tiny baby dino looked out of the egg. It wore the eggshell like a hat. “Peep!” said the baby.",
    particles: "confetti",
    stickers: [["PLÕKS!", "#ff5c8a", 24, 20, 1.8], ["PIU!", "#2f9bff", 76, 20, 3.4]],
  },
  {
    scene: "mama",
    text: "Beebi vaatas Rexile otsa. „Emme?” küsis ta. „Ei, mina olen Rex!” naeris Rex. „Ja sina oled Piu.”",
    en: "The baby looked at Rex. “Mummy?” it asked. “No, I’m Rex!” laughed Rex. “And you are Piu.”",
    particles: "petal",
  },
  {
    scene: "copy",
    chapter: { title: "Väike Piu", en: "Little Piu", icon: "paw" },
    text: "Piu tegi kõike nii nagu Rex. Rex hüppas ja Piu hüppas. Rex keerutas ja Piu keerutas. Tee sina ka!",
    en: "Piu did everything just like Rex. Rex jumped and Piu jumped. Rex twirled and Piu twirled. You do it too!",
    particles: "petal",
    stickers: [["HOPP!", "#2fb37a", 76, 18, 1.8]],
  },
  {
    scene: "food",
    text: "Siis sõi Piu marju. Nämm! Ja porgandit. Krõmps! Ja siis … Rexi saba! „Ai! Saba ei sööda!” naeris Rex.",
    en: "Then Piu ate some berries. Yum! And a carrot. Crunch! And then … Rex’s tail! “Ouch! Tails are not for eating!” laughed Rex.",
    particles: "bokeh",
    stickers: [["AI!", "#ff5c8a", 72, 18, 9.6]],
  },
  {
    scene: "call",
    text: "Aga õhtul jäi Piu kurvaks. „Emme?” piiksus ta. Äkki kostis kaugelt: tuut-tuut! Kes see on?",
    en: "But in the evening Piu grew sad. “Mummy?” it peeped. Suddenly from far away came: toot-toot! Who is that?",
    particles: "firefly",
    stickers: [["TUUT-TUUT!", "#8e44ff", 50, 18, 4.5]],
  },
  {
    scene: "mother",
    chapter: { title: "Emme!", en: "Mummy!", icon: "heart" },
    text: "Metsast jooksis välja suur kollane dinosaurus. Tal olid samasugused täpid nagu munal! „Emme!” hõiskas Piu.",
    en: "A big yellow dinosaur came running out of the forest. She had the same spots as the egg! “Mummy!” cheered Piu.",
    particles: "petal",
  },
  {
    scene: "hug",
    text: "„Tuul veeretas mu muna ära,” ütles emme. „Aitäh, Rex, et sa mu beebit hoidsid!” Ja ta kallistas mõlemat.",
    en: "“The wind rolled my egg away,” said the mummy. “Thank you, Rex, for looking after my baby!” And she hugged them both.",
    particles: "glitter",
  },
  {
    scene: "night",
    chapter: { title: "Öö", en: "Night", icon: "moon" },
    text: "Öösel magas Piu emme kõrval. Rex vaatas tähti ja mõtles: „Nüüd on mul üks sõber rohkem.” Head ööd!",
    en: "At night Piu slept beside its mummy. Rex looked at the stars and thought: “Now I have one more friend.” Good night!",
    particles: "firefly",
  },
  { scene: "end", text: "Lõpp", en: "The End", particles: "petal" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "egg/", stage3d: "egg", sticker: "rex-ja-suur-muna", voices: { female: "evelin", male: "joonas" } };
