// "Rex ja imelik hääl" — a night in a tent and a strange noise. Same engine as the other books (book.js + motion.js);
// the pictures are live three.js scenes from rex3d/rex3d.js (source: books/rex3d/src/camp.js).

const TITLE = "Rex ja imelik hääl";
const TITLE_EN = "Rex and the Strange Noise";
const CHAPTER_CARD = 2.4;

const PAGES = [
  { scene: "cover", text: "Rex ja imelik hääl", en: "Rex and the Strange Noise", particles: "firefly" },
  {
    scene: "pack",
    chapter: { title: "Telkima!", en: "Let’s Camp!", icon: "tent" },
    text: "„Täna magame telgis!” hõiskas Rex. Ta pani kotti padja, taskulambi ja oma kaisumuna.",
    en: "“Tonight we sleep in a tent!” cheered Rex. He put a pillow, a torch and his cuddly egg into his bag.",
    particles: "bokeh",
  },
  {
    scene: "walk",
    text: "Sõbrad läksid metsa äärde. Rex kandis telki, Tipi patju ja Anki puid. Trampsti-trampsti!",
    en: "The friends went to the edge of the forest. Rex carried the tent, Tipi the pillows and Anki the wood. Stomp-stomp!",
    particles: "petal",
    stickers: [["TRAMPSTI!", "#ff8a00", 24, 20, 2.4]],
  },
  {
    scene: "tent",
    text: "Telki oli raske püsti panna. Plärts! Telk kukkus kokku. Kes seal all on? Stella! Hihii!",
    en: "The tent was hard to put up. Splat! The tent fell down. Who is under there? Stella! Hee-hee!",
    particles: "petal",
    stickers: [["PLÄRTS!", "#ff5c8a", 76, 20, 2.7]],
  },
  {
    scene: "fire",
    chapter: { title: "Õhtu", en: "Evening", icon: "moon" },
    text: "Õhtul tegi suur Bruuno lõkke. Kõik küpsetasid vahukomme. Nämm-nämm!",
    en: "In the evening big Bruuno made a campfire. Everyone toasted marshmallows. Yum-yum!",
    particles: "firefly",
    stickers: [["NÄMM!", "#ff5c8a", 24, 20, 7.0]],
  },
  {
    scene: "stars",
    text: "Siis vaatasid nad tähti. Viuh! Üks täht kukkus. „Soovi midagi!” ütles Stella. Mida sina soovid?",
    en: "Then they looked at the stars. Whoosh! One star fell. “Make a wish!” said Stella. What do you wish for?",
    particles: "star",
    stickers: [["VIUH!", "#2f9bff", 76, 34, 2.8]],
  },
  {
    scene: "shadows",
    text: "Telgis tegi Rex taskulambiga varje. Vaata, lind! Vaata, liblikas! Ja see on … jänes!",
    en: "In the tent Rex made shadows with his torch. Look, a bird! Look, a butterfly! And this one is … a rabbit!",
  },
  {
    scene: "dark",
    text: "„Head ööd!” ütles Rex ja kustutas lambi. Klõps! Järsku oli telgis väga pime ja väga vaikne.",
    en: "“Good night!” said Rex and switched off the torch. Click! Suddenly the tent was very dark and very quiet.",
    stickers: [["KLÕPS!", "#8e44ff", 72, 22, 3.1]],
  },
  {
    scene: "noise",
    chapter: { title: "Mis see oli?", en: "What Was That?", icon: "moon" },
    text: "Aga siis … HRRR-PSSS! HRRR-PSSS! Terve telk värises. „Mis see oli?” sosistas Rex.",
    en: "But then … HONK-SHOO! HONK-SHOO! The whole tent shook. “What was that?” whispered Rex.",
    stickers: [["HRRR-PSSS!", "#8e44ff", 24, 20, 1.8]],
  },
  {
    scene: "monster",
    text: "„Äkki on see kolme silmaga koll?” sosistas Tipi. „Äkki tal on suur-suur kõht?” sosistas Stella.",
    en: "“Maybe it’s a monster with three eyes?” whispered Tipi. “Maybe it has a big, big belly?” whispered Stella.",
  },
  {
    scene: "brave",
    text: "Rexi süda lõi kiiresti: tuks-tuks-tuks! Ta hingas sügavalt sisse … ja välja. Hinga sina ka!",
    en: "Rex’s heart beat fast: ba-dum-ba-dum! He took a deep breath in … and out. You breathe too!",
    stickers: [["TUKS-TUKS!", "#ff5c8a", 24, 22, 1.2]],
  },
  {
    scene: "tiptoe",
    text: "„Ma natuke kardan, aga ma lähen vaatama,” ütles Rex. Sõbrad hiilisid läbi pimeda metsa. Tipa-tapa!",
    en: "“I’m a little scared, but I will go and look,” said Rex. The friends tiptoed through the dark forest. Pitter-patter!",
    particles: "firefly",
    stickers: [["TIPA-TAPA!", "#ff7ab8", 24, 22, 3.0]],
  },
  {
    scene: "eyes",
    text: "„Appi! Kaks suurt silma!” hüüdis Anki. Rex näitas lambiga. Need olid ainult jaanimardikad!",
    en: "“Help! Two big eyes!” cried Anki. Rex pointed the torch at them. They were only fireflies!",
  },
  {
    scene: "hill",
    text: "HRRR-PSSS! Nüüd oli hääl päris lähedal. Seal oli suur must küngas. Ja küngas … liikus!",
    en: "HONK-SHOO! Now the noise was very near. There was a big black hill. And the hill … moved!",
    stickers: [["HRRR-PSSS!", "#8e44ff", 24, 20, 1.6]],
  },
  {
    scene: "reveal",
    chapter: { title: "Kes see on?", en: "Who Is It?", icon: "longneck" },
    text: "Rex näitas lambiga. See ei olnud küngas. See ei olnud koll. See oli Bruuno! Bruuno magas ja norskas!",
    en: "Rex pointed the torch. It wasn’t a hill. It wasn’t a monster. It was Bruuno! Bruuno was asleep and snoring!",
    particles: "firefly",
  },
  {
    scene: "laugh",
    text: "„Oi! Kas mina norskasin?” küsis Bruuno. Kõik naersid nii, et kõhud värisesid. Hihii!",
    en: "“Oh! Was I snoring?” asked Bruuno. Everyone laughed until their tummies shook. Hee-hee!",
    particles: "firefly",
    stickers: [["HIHII!", "#ff8a00", 24, 20, 5.2]],
  },
  {
    scene: "snuggle",
    text: "Siis heitsid kõik Bruuno kõrvale magama. Seal oli soe ja hea. Keegi ei kartnud enam.",
    en: "Then everyone lay down to sleep beside Bruuno. It was warm and cosy there. Nobody was afraid any more.",
    particles: "firefly",
  },
  {
    scene: "lullaby",
    text: "HRRR-PSSS, tegi Bruuno. Nüüd oli see nagu unelaul. Head ööd, Rex! Head ööd, sõbrad!",
    en: "HONK-SHOO, went Bruuno. Now it was like a lullaby. Good night, Rex! Good night, friends!",
    particles: "firefly",
  },
  {
    scene: "morning",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul magas Bruuno täitsa vaikselt. Aga ikka kostis: HRRR-PSSS! Kes siis norskas? Väike hiir!",
    en: "In the morning Bruuno was sleeping quite quietly. But still: HONK-SHOO! So who was snoring? The little mouse!",
    particles: "petal",
    stickers: [["HRRR-PSSS!", "#ff5c8a", 76, 20, 5.6]],
  },
  { scene: "end", text: "Lõpp", en: "The End", particles: "firefly" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "camp/", stage3d: "camp", sticker: "rex-ja-imelik-haal", voices: { female: "evelin", male: "joonas" } };
