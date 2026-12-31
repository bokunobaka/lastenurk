// "Printsess Frida ja päkapikud" — December with the Christmas elves: slippers on the windowsill, a potato for a
// grumpy Uku, gingerbread, the tree, Christmas Eve and jõuluvana. A bedtime book. The pictures are live 3D scenes:
// frida3d/frida-winter.js, source in books/frida3d/ (elves.js).
// The 3D camera moves by itself (camera: false); stickers [[text, colour, x%, y%, seconds when it pops]].
// `text` is Estonian, `en` the English shown when the reader picks EN. Media/narration: web/elves/media/pNN.*, audio/<voice>/pNN.mp3

const TITLE = "Printsess Frida ja päkapikud";
const TITLE_EN = "Princess Frida and the Christmas Elves";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Printsess Frida ja päkapikud",
    en: "Princess Frida and the Christmas Elves",
    camera: false,
  },
  {
    scene: "slippers",
    chapter: { title: "Detsember", en: "December", icon: "snow" },
    text: "Detsembris läheb õhtul vara pimedaks ja väljas sajab lund. Frida ja Uku panid oma sussid aknalauale. Äkki tulevad päkapikud?",
    en: "In December it gets dark early, and snow falls outside. Frida and Uku put their slippers on the windowsill. Maybe the Christmas elves will come?",
    camera: false,
  },
  {
    scene: "candy",
    text: "Hommikul jooksid nad kohe akna juurde. Sussides oli komm ja pisike piparkook! „Päkapikud käisid!” hüüdis Frida.",
    en: "In the morning they ran straight to the window. In the slippers there was a sweet and a little gingerbread biscuit! “The elves came!” shouted Frida.",
    camera: false,
    stickers: [["JEE!", "#ff5c8a", 74, 18, 4.4]],
  },
  {
    scene: "footprints",
    chapter: { title: "Päkapikud", en: "The elves", icon: "star" },
    text: "Õues olid lumes pisikesed jäljed. Need viisid akna alt kuuse taha. Kuuse tagant vilksatas punane müts – viuh! – ja oli kadunud.",
    en: "Outside there were tiny footprints in the snow. They led from under the window to behind the fir tree. A red cap flashed behind the tree – whoosh! – and it was gone.",
    camera: false,
    stickers: [["VIUH!", "#2f9bff", 66, 16, 6.3]],
  },
  {
    scene: "peek",
    text: "Õhtul piilus aknast sisse keegi pisike. Punane müts, valge habe ja säravad silmad! Frida ja Uku sosistasid: „Päkapikk!”",
    en: "In the evening someone tiny peeked in at the window. A red cap, a white beard and twinkly eyes! Frida and Uku whispered: “An elf!”",
    camera: false,
  },
  {
    scene: "grumpy",
    chapter: { title: "Pahur Uku", en: "Grumpy Uku", icon: "ball" },
    text: "Ühel õhtul oli Uku pahur. „Ei taha koristada!” ütles ta ja trampis jalgu. Mänguasjad jäid põrandale laiali.",
    en: "One evening Uku was grumpy. “I don’t want to tidy up!” he said, stamping his feet. The toys stayed scattered all over the floor.",
    camera: false,
    stickers: [["TRAMPSTI!", "#a66cff", 62, 36, 1.6]],
  },
  {
    scene: "potato",
    text: "Hommikul vaatas Uku oma sussi. Seal oli… kartul! Uku vaatas kartulit. Kartul vaatas Ukut. Frida itsitas: „Hihii!”",
    en: "In the morning Uku looked in his slipper. There was… a potato! Uku looked at the potato. The potato looked at Uku. Frida giggled: “Hee-hee!”",
    camera: false,
    stickers: [["HIHII!", "#ff8a00", 78, 18, 5.2]],
  },
  {
    scene: "tidy",
    text: "„Päkapikud tahavad, et me aitame,” ütles Frida. Koos korjasid nad klotsid ja autod kasti. Siis pani Uku sussi tagasi aknale.",
    en: "“The elves want us to help,” said Frida. Together they put the blocks and cars back in the box. Then Uku put his slipper back on the windowsill.",
    camera: false,
    stickers: [["HOPP!", "#2fb37a", 50, 18, 2.0]],
  },
  {
    scene: "note",
    text: "Järgmisel hommikul oli sussis komm ja pisike kiri. Ema luges: „Tubli, Uku!” Uku hüppas rõõmust: hopp-hopp!",
    en: "The next morning there was a sweet in the slipper and a tiny note. Mum read it out: “Well done, Uku!” Uku jumped for joy: hop-hop!",
    camera: false,
    stickers: [["HOPP-HOPP!", "#ff5c8a", 50, 15, 4.6]],
  },
  {
    scene: "baking",
    chapter: { title: "Jõulud tulevad", en: "Christmas is coming", icon: "bowl" },
    text: "Siis küpsetasid nad emaga piparkooke: tähti, südameid ja mehikesi. Terve köök lõhnas nii hästi. Mmm!",
    en: "Then they baked gingerbread with Mum: stars, hearts and little gingerbread men. The whole kitchen smelled so good. Mmm!",
    camera: false,
    stickers: [["MMM!", "#a1653f", 86, 16, 3.5]],
  },
  {
    scene: "tree",
    text: "Isa tõi tuppa suure kuuse ja kõik ehtisid seda. Kõige tippu käis täht. Isa tõstis Uku õlgadele ja Uku pani tähe paika!",
    en: "Dad brought a big fir tree indoors and everyone decorated it. The star goes right at the top. Dad lifted Uku onto his shoulders, and Uku put the star in place!",
    camera: false,
    stickers: [["VAU!", "#ffb000", 72, 16, 6]],
  },
  {
    scene: "dinner",
    chapter: { title: "Jõululaupäev", en: "Christmas Eve", icon: "heart" },
    text: "Siis tuli jõululaupäev. Laual põlesid küünlad ja väljas sadas laia lund. Kogu pere sõi koos jõuluõhtusööki. Uku sõi isegi kartulit!",
    en: "Then it was Christmas Eve. Candles glowed on the table and big snowflakes fell outside. The whole family ate Christmas dinner together. Uku even ate a potato!",
    camera: false,
  },
  {
    scene: "knock",
    text: "Äkki – kop-kop! Keegi koputas uksele. Uksel seisis jõuluvana! Tal oli valge habe ja suur kott seljas.",
    en: "Suddenly – knock-knock! Someone was knocking at the door. There stood Santa Claus! He had a white beard and a big sack on his back.",
    camera: false,
    stickers: [["KOP-KOP!", "#e53935", 36, 14, 0.8]],
  },
  {
    scene: "poem",
    text: "Frida luges jõuluvanale luuletuse: „Jõuluvana, habe pikk, sinu sõber päkapikk pani kommi mulle sussi. Aitäh! Annan sulle musi!”",
    en: "Frida said a poem for Santa: “Santa Claus with beard so long, your little elf friend came along and put a sweet into my shoe. Thank you! Here’s a kiss for you!”",
    camera: false,
  },
  {
    scene: "song",
    text: "Uku peitis end ema selja taha. Siis piilus ta välja ja laulis: „Kuusk on ilus, la-la-laa!” „Ho-ho-hoo!” naeris jõuluvana rõõmsalt.",
    en: "Uku hid behind Mum. Then he peeked out and sang: “The tree is pretty, la-la-la!” “Ho-ho-ho!” laughed Santa happily.",
    camera: false,
    stickers: [["HO-HO-HOO!", "#e53935", 22, 14, 8.2]],
  },
  {
    scene: "gifts",
    text: "Kotist tulid kingid! Frida sai nuku ja Uku väikese rongi. Tuut-tuut! „Aitäh, jõuluvana!” hüüdsid lapsed.",
    en: "Out of the sack came presents! Frida got a doll and Uku a little train. Toot-toot! “Thank you, Santa!” the children called.",
    camera: false,
    stickers: [["TUUT-TUUT!", "#2f9bff", 64, 16, 2.5]],
  },
  {
    scene: "bedtime",
    chapter: { title: "Head ööd", en: "Good night", icon: "moon" },
    text: "Hilja õhtul magasid Frida ja Uku, uued mänguasjad kaisus. Akna taga lehvitasid päkapikud: head ööd!",
    en: "Late that evening Frida and Uku were fast asleep, hugging their new toys. Outside the window the elves waved: good night!",
    camera: false,
  },
  {
    scene: "end",
    text: "Häid jõule!",
    en: "Merry Christmas!",
    camera: false,
  },
];

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "elves/", stage3d: "elves", voices: { female: "evelin", male: "joonas" } };
