// "Printsess Frida loomaaias" — Frida goes to the zoo with Mum, Dad and her little brother Uku.
// The pictures are live 3D scenes: frida3d/frida-zoo.js, source in books/frida3d/ (src/zoo.js, src/animals.js, blender/zoo.py).
// The 3D camera moves by itself (camera: false); stickers [[text, colour, x%, y%, seconds when it pops]].
// `text` is Estonian, `en` the English shown when the reader picks EN.
// Media and narration live in web/zoo/media/pNN.* and web/zoo/audio/<voice>/pNN.mp3

const TITLE = "Printsess Frida loomaaias";
const TITLE_EN = "Princess Frida at the Zoo";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Printsess Frida loomaaias",
    en: "Princess Frida at the Zoo",
    camera: false,
  },
  {
    scene: "wake",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul ärkas printsess Frida varakult. „Täna on eriline päev,” mõtles ta. „Täna läheme loomaaeda!”",
    en: "In the morning Princess Frida woke up early. “Today is a special day,” she thought. “Today we are going to the zoo!”",
    camera: false,
  },
  {
    scene: "family",
    text: "Ema pakkis kotti võileivad ja vee. Isa võttis väikevennal Ukul käest kinni. Ja kogu pere läks teele!",
    en: "Mum packed sandwiches and water in a bag. Dad took little brother Uku by the hand. And the whole family set off!",
    camera: false,
  },
  {
    scene: "gate",
    chapter: { title: "Loomaaed", en: "The zoo", icon: "longneck" },
    text: "Loomaaia väravas oli palju rõõmsaid inimesi. Uku hüppas ja hüüdis: „Loomad! Lähme loomi vaatama!”",
    en: "There were lots of happy people at the zoo gate. Uku jumped and shouted: “Animals! Let’s go and see the animals!”",
    camera: false,
  },
  {
    scene: "giraffe",
    text: "Kõigepealt nägid nad kaelkirjakut. Tal oli nii pikk kael, et ta sõi lehti otse puu otsast. Amps!",
    en: "First they saw a giraffe. Its neck was so long that it ate leaves right from the top of the tree. Chomp!",
    camera: false,
    stickers: [["AMPS!", "#8e44ff", 80, 16, 2.4]],
  },
  {
    scene: "elephant",
    text: "Elevant imes londiga vett ja pritsis selle laiali – pritsti! Uku kilkas ja peitis end isa selja taha.",
    en: "The elephant sucked up water with its trunk and sprayed it all around – splash! Uku squealed and hid behind Dad.",
    camera: false,
    stickers: [["PRITSTI!", "#2f9bff", 50, 16, 3.3]],
  },
  {
    scene: "lion",
    text: "Lõvi lesis päikese käes ja haigutas suurelt. „Kas lõvi tohib silitada?” küsis Frida. „Ei,” ütles ema. „Lõvi on metsik loom. Teda vaatame ainult eemalt.”",
    en: "The lion lay in the sun and gave a big yawn. “Can we pet the lion?” asked Frida. “No,” said Mum. “A lion is a wild animal. We only look at it from far away.”",
    camera: false,
  },
  {
    scene: "monkeys",
    text: "Ahvid kiikusid köite otsas ja hüppasid oksalt oksale. Hopp! Uku tegi neid järele: „Uu-uu-aa-aa!”",
    en: "The monkeys swung on ropes and jumped from branch to branch. Hop! Uku copied them: “Oo-oo-aa-aa!”",
    camera: false,
    stickers: [["HOPP!", "#ff8a00", 14, 18, 1.0], ["UU-AA!", "#8e44ff", 70, 22, 2.9]],
  },
  {
    scene: "penguins",
    text: "Pingviinid vudisid üksteise järel mööda kivi ja libisesid kõhuli vette – viuh! Frida vudis ka nagu väike pingviin.",
    en: "The penguins waddled along a rock one after another and slid into the water on their tummies – whoosh! Frida waddled like a little penguin too.",
    camera: false,
    stickers: [["VIUH!", "#2f9bff", 58, 20, 1.7]],
  },
  {
    scene: "zebra",
    text: "Sebral olid valged ja mustad triibud. Uku hakkas triipe lugema: „Üks, kaks, kolm … väga palju!”",
    en: "The zebra had white and black stripes. Uku started counting the stripes: “One, two, three … lots and lots!”",
    camera: false,
  },
  {
    scene: "lunch",
    chapter: { title: "Lõunaaeg", en: "Lunchtime", icon: "bowl" },
    text: "Siis oli lõunaaeg. Pere istus tekile ja sõi ema võileibu. Väike varblane hüppas ligi ja korjas puru. Nokk-nokk!",
    en: "Then it was lunchtime. The family sat on a blanket and ate Mum’s sandwiches. A little sparrow hopped up and picked up the crumbs. Peck-peck!",
    camera: false,
    stickers: [["NOKK-NOKK!", "#ff8a00", 74, 22, 5.2]],
  },
  {
    scene: "pettingzoo",
    chapter: { title: "Silitame!", en: "Let’s pet!", icon: "paw" },
    text: "Pärast lõunat läksid nad lasteloomaaeda. „Siin elavad loomad, keda tohib silitada,” ütles isa. „Aga ainult õrnalt!”",
    en: "After lunch they went to the children’s zoo. “The animals here are ones you may pet,” said Dad. “But only gently!”",
    camera: false,
  },
  {
    scene: "goats",
    text: "Väikesed kitsed tulid kohe uudistama. Frida silitas kitse pehmet selga. „Mää!” ütles kits rõõmsalt.",
    en: "The little goats came straight over to have a look. Frida stroked a goat’s soft back. “Baa!” said the goat happily.",
    camera: false,
    stickers: [["MÄÄ!", "#ff5c8a", 64, 22, 5.1]],
  },
  {
    scene: "rabbits",
    text: "Küülikul olid pikad kõrvad ja pehme kasukas. Uku silitas teda väga ettevaatlikult – ainult ühe sõrmega.",
    en: "The rabbit had long ears and a soft fur coat. Uku stroked it very carefully – with just one finger.",
    camera: false,
  },
  {
    scene: "pony",
    text: "Isa tõstis Frida poni selga. Poni kõndis aeglaselt ringi: kopp-kopp! Frida tundis end nagu päris ratsanik.",
    en: "Dad lifted Frida onto a pony. The pony walked slowly round and round: clip-clop! Frida felt like a real rider.",
    camera: false,
    stickers: [["KOPP-KOPP!", "#a1653f", 72, 18, 4.8]],
  },
  {
    scene: "tortoise",
    text: "Suur kilpkonn sõi salatilehte. Frida ja Uku silitasid tema kõva kilpi. Kilpkonnal polnud kuhugi kiiret.",
    en: "A big tortoise was eating a lettuce leaf. Frida and Uku stroked its hard shell. The tortoise was in no hurry at all.",
    camera: false,
  },
  {
    scene: "handwash",
    text: "Pärast loomade silitamist pesid kõik käed seebiga puhtaks. Sulpsti-sulpsti! Nüüd olid käed jälle puhtad.",
    en: "After petting the animals everyone washed their hands with soap. Splosh-splosh! Now their hands were clean again.",
    camera: false,
    stickers: [["SULPSTI!", "#2f9bff", 86, 26, 1.4]],
  },
  {
    scene: "icecream",
    text: "Lõpuks sai igaüks ühe jäätise. Uku jäätis sulas ja tilkus talle ninale. Kõik naersid!",
    en: "At last everyone got an ice cream. Uku’s ice cream melted and dripped onto his nose. Everyone laughed!",
    camera: false,
    stickers: [["NÄMM!", "#ff5c8a", 44, 17, 1.0]],
  },
  {
    scene: "goinghome",
    chapter: { title: "Õhtu", en: "Evening", icon: "moon" },
    text: "Õhtul läks pere koju. Uku jäi isa süles magama. Frida lehvitas: „Head aega, loomad! Me tuleme varsti tagasi!”",
    en: "In the evening the family went home. Uku fell asleep in Dad’s arms. Frida waved: “Goodbye, animals! We’ll come back soon!”",
    camera: false,
    stickers: [["Z-z-z…", "#6c5fa6", 24, 20, 3.6]],
  },
  {
    scene: "bedtime",
    text: "Voodis mõtles Frida kõigile loomadele: kaelkirjakule, elevandile, pingviinidele ja pehmele väikesele kitsele. Head ööd!",
    en: "In bed Frida thought about all the animals: the giraffe, the elephant, the penguins and the soft little goat. Good night!",
    camera: false,
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    camera: false,
  },
];

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "zoo/", stage3d: "zoo", voices: { female: "evelin", male: "joonas" } };
