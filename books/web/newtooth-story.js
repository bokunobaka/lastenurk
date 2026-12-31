// "Rexi uus hammas" — Rex loses a tooth and grows a new one, in 3D. Same engine as the other books (book.js + motion.js);
// the pictures are live three.js scenes from rex3d/rex3d.js, shared with the other Rex books (source: books/rex3d/).
// The 3D camera moves by itself, so pages here have camera: false.

const TITLE = "Rexi uus hammas";
const TITLE_EN = "Rex’s New Tooth";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Rexi uus hammas",
    en: "Rex’s New Tooth",
    particles: "glitter",
  },
  {
    scene: "brush",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul pesi Rex hambaid. Tal oli palju-palju hambaid! Aga äkki üks hammas liikus. Logi-logi!",
    en: "In the morning Rex brushed his teeth. He had lots and lots of teeth! But suddenly one tooth moved. Wibble-wobble!",
    particles: "bokeh",
    stickers: [["LOGI-LOGI!", "#ff5c8a", 74, 18, 6.4]],
  },
  {
    scene: "wobble",
    text: "„Oi! Mu hammas logiseb!” ütles Rex. Hammas liikus siia ja sinna. Proovi sina ka!",
    en: "“Oh! My tooth is wobbly!” said Rex. The tooth moved this way and that way. You try it too!",
    particles: "petal",
  },
  {
    scene: "worry",
    text: "Rex jäi mõttesse. „Mis siis, kui kõik mu hambad ära kukuvad? Millega ma siis söön?”",
    en: "Rex began to think. “What if all my teeth fall out? What will I eat with then?”",
    particles: "leaf",
  },
  {
    scene: "bruuno",
    chapter: { title: "Sõbrad aitavad", en: "Friends Help", icon: "paw" },
    text: "„Ära karda!” ütles Bruuno. „Vana hammas kukub välja ja uus kasvab asemele. Nii on kõigil lastel.”",
    en: "“Don’t be afraid!” said Bruuno. “The old tooth falls out and a new one grows in its place. All children have that.”",
    particles: "petal",
  },
  {
    scene: "jump",
    text: "Rex hüppas koos sõpradega. Hopp-hopp-hopp! Hammas logises ja logises, aga välja ei kukkunud.",
    en: "Rex jumped with his friends. Hop-hop-hop! The tooth wobbled and wobbled, but it did not fall out.",
    particles: "leaf",
    stickers: [["HOPP-HOPP!", "#2f9bff", 22, 18]],
  },
  {
    scene: "sneeze",
    text: "Stella kõditas Rexi nina lillega. Aa … aa … aatsihh! Lill lendas minema, aga hammas jäi paigale.",
    en: "Stella tickled Rex’s nose with a flower. Ah … ah … achoo! The flower flew away, but the tooth stayed put.",
    particles: "petal",
    stickers: [["AATSIHH!", "#8e44ff", 60, 17, 5.8]],
  },
  {
    scene: "apple",
    text: "Siis läks Rexil kõht tühjaks. Ta võttis suure punase õuna ja hammustas. Krõmps!",
    en: "Then Rex got hungry. He took a big red apple and bit into it. Crunch!",
    particles: "bokeh",
    stickers: [["KRÕMPS!", "#ff5c8a", 76, 20, 6.1]],
  },
  {
    scene: "gap",
    text: "„Oi! Mu hammas on läinud!” Hamba asemel oli auk. Aga valus ei olnud üldse! Kuhu hammas jäi?",
    en: "“Oh! My tooth is gone!” There was a gap instead of the tooth. But it didn’t hurt at all! Where did the tooth go?",
    particles: "petal",
  },
  {
    scene: "search",
    chapter: { title: "Kus on hammas?", en: "Where Is the Tooth?", icon: "tooth" },
    text: "Kõik otsisid Rexi hammast. Põõsa tagant ei leidnud. Kivi alt ei leidnud. Kas sina näed hammast?",
    en: "Everyone looked for Rex’s tooth. It wasn’t behind the bush. It wasn’t under the rock. Can you see the tooth?",
    particles: "leaf",
  },
  {
    scene: "found",
    text: "„Vaadake! Hammas on õuna sees!” hüüdis Rex. Ja siis hakkasid kõik naerma.",
    en: "“Look! The tooth is in the apple!” cried Rex. And then everyone began to laugh.",
    particles: "confetti",
    stickers: [["HIHII!", "#ff8a00", 24, 20, 5.4]],
  },
  {
    scene: "evening",
    chapter: { title: "Öö", en: "Night", icon: "moon" },
    text: "Õhtul pani Rex hamba pesa kõrvale ja ütles: „Hiir, hiir, siin on sulle vana hammas. Too mulle uus ja tugev!”",
    en: "In the evening Rex put the tooth beside his nest and said: “Mouse, mouse, here’s my old tooth. Bring me a new one, big and strong!”",
    particles: "firefly",
  },
  {
    scene: "mouse",
    text: "Kui Rex magas, tuli väike hiir. Tipa-tapa, tipa-tapa! Hiir võttis hamba ja jättis midagi läikivat.",
    en: "While Rex was asleep, a little mouse came. Pitter-patter, pitter-patter! The mouse took the tooth and left something shiny.",
    particles: "star",
    stickers: [["TIPA-TAPA!", "#ff7ab8", 78, 22, 1.4]],
  },
  {
    scene: "shell",
    text: "Hommikul leidis Rex ilusa teokarbi. See läikis nagu vikerkaar! „Aitäh, hiireke!” ütles Rex.",
    en: "In the morning Rex found a beautiful snail shell. It shone like a rainbow! “Thank you, little mouse!” said Rex.",
    particles: "glitter",
  },
  {
    scene: "wait",
    chapter: { title: "Uus hammas", en: "The New Tooth", icon: "tooth" },
    text: "Nüüd tuli oodata. Üks päev, kaks päeva, kolm päeva … Iga päev vaatas Rex vette. Kas uus hammas juba paistab?",
    en: "Now it was time to wait. One day, two days, three days … Every day Rex looked into the water. Can you see the new tooth yet?",
  },
  {
    scene: "grow",
    text: "Ühel hommikul paistis suus midagi valget. Uus hammas! Alguses pisike, siis aina suurem ja suurem.",
    en: "One morning there was something white in his mouth. A new tooth! First it was tiny, then it grew bigger and bigger.",
    particles: "glitter",
  },
  {
    scene: "bite",
    text: "Rex hammustas õuna. Krõmps! Seekord jäi hammas paigale. Uus hammas on suur ja tugev!",
    en: "Rex bit into an apple. Crunch! This time the tooth stayed where it was. The new tooth is big and strong!",
    particles: "confetti",
    stickers: [["KRÕMPS!", "#2fb37a", 24, 20, 4.5]],
  },
  {
    scene: "another",
    text: "Õhtul pesi Rex hoolega hambaid. Ja siis … logi-logi! Veel üks hammas liikus. „Tore!” naeris Rex.",
    en: "In the evening Rex brushed his teeth carefully. And then … wibble-wobble! Another tooth moved. “Great!” laughed Rex.",
    particles: "firefly",
    stickers: [["LOGI-LOGI!", "#ff5c8a", 24, 18, 5.8]],
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    particles: "star",
  },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "newtooth/", stage3d: "newtooth", sticker: "rexi-uus-hammas", voices: { female: "evelin", male: "joonas" } };
