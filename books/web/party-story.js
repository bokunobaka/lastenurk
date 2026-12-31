// "Rexi sünnipäev" — Rex's birthday, in 3D. Same engine as the other books (book.js + motion.js); the pictures are
// live three.js scenes from rex3d/rex3d.js, shared with the other Rex books (source and Blender models: books/rex3d/).
// The 3D camera moves by itself, so pages here have camera: false.

const TITLE = "Rexi sünnipäev";
const TITLE_EN = "Rex’s Birthday";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Rexi sünnipäev",
    en: "Rex’s Birthday",
    particles: "glitter",
  },
  {
    scene: "wake",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul tegi Rex silmad lahti ja hüppas pesast välja. Hopp! „Täna on minu sünnipäev! Ma saan viieaastaseks!”",
    en: "In the morning Rex opened his eyes and jumped out of his nest. Hop! “Today is my birthday! I’m turning five!”",
    particles: "bokeh",
    stickers: [["HOPP!", "#ff5c8a", 34, 18, 3.3]],
  },
  {
    scene: "empty",
    text: "Rex jooksis õue. Aga heinamaa oli tühi. „Tipi? Stella? Anki? Kus te olete?”",
    en: "Rex ran outside. But the meadow was empty. “Tipi? Stella? Anki? Where are you?”",
    particles: "petal",
  },
  {
    scene: "tracks",
    text: "Siis nägi Rex maas jälgi. Suured jäljed, väikesed jäljed ja päris pisikesed jäljed. Kuhu need küll viivad?",
    en: "Then Rex saw footprints on the ground. Big ones, small ones and really tiny ones. Where could they lead?",
    particles: "leaf",
  },
  {
    scene: "secret",
    chapter: { title: "Suur saladus", en: "A Big Secret", icon: "balloon" },
    text: "Puude taga oli sõpradel väga kiire. „Tss!” sosistas Tipi. „Rex ei tohi veel midagi teada. See on üllatus!”",
    en: "Behind the trees the friends were very busy. “Shh!” whispered Tipi. “Rex mustn’t know yet. It’s a surprise!”",
    particles: "leaf",
    stickers: [["TSS!", "#8e44ff", 66, 20]],
  },
  {
    scene: "balloons",
    text: "Stella puhus õhupalle. Puhh-puhh-puhh! Üks õhupall läks vastu Stella seljaplaate. Pauk! „Oi!” ütles Stella.",
    en: "Stella blew up balloons. Puff-puff-puff! One balloon touched the plates on Stella’s back. Bang! “Oops!” said Stella.",
    particles: "bokeh",
    stickers: [["PUHH!", "#2f9bff", 56, 20], ["PAUK!", "#ff5c8a", 30, 20, 6.5]],
  },
  {
    scene: "baking",
    text: "Anki segas tainast – oma sabaga! Ja Tipi viskas tordile maasikaid. Hopp ja hopp! Tuli väga uhke tort.",
    en: "Anki stirred the batter – with his tail! And Tipi tossed strawberries onto the cake. Hop and hop! It was a splendid cake.",
    particles: "bokeh",
    stickers: [["NÄMM!", "#ff5c8a", 80, 18]],
  },
  {
    scene: "bunting",
    text: "Pteri lendas lipukestega üles. Pikk Bruuno hoidis teisest otsast kinni. Nii kõrgele ei ulatu keegi teine!",
    en: "Pteri flew up with the bunting. Tall Bruuno held the other end. Nobody else can reach that high!",
    particles: "petal",
  },
  {
    scene: "surprise",
    chapter: { title: "Üllatus!", en: "Surprise!", icon: "star" },
    text: "Rex jõudis jälgede lõppu. Kõik oli vaikne … „ÜLLATUS!” hüüdsid sõbrad. „Palju õnne, Rex!”",
    en: "Rex came to the end of the footprints. Everything was quiet … “SURPRISE!” shouted his friends. “Happy birthday, Rex!”",
    stickers: [["ÜLLATUS!", "#ff5c8a", 50, 18, 4.1]],
  },
  {
    scene: "song",
    text: "Kõik laulsid koos: „Palju õnne sünnipäevaks! Palju õnne, kallis Rex!” Bruuno laulis kõige kõvemini.",
    en: "They all sang together: “Happy birthday to you! Happy birthday, dear Rex!” Bruuno sang the loudest.",
    particles: "confetti",
  },
  {
    scene: "candles",
    text: "Tordil põles viis küünalt. Üks, kaks, kolm, neli, viis! Rex mõtles välja soovi. Aita Rexil puhuda! Puhh!",
    en: "Five candles were burning on the cake. One, two, three, four, five! Rex made a wish. Help Rex blow! Puff!",
    particles: "firefly",
  },
  {
    scene: "eating",
    text: "Siis said kõik torti. Nämm-nämm! Kõige suurem tükk oli Bruunole, sest Bruuno on ju nii suur.",
    en: "Then everyone had cake. Yum-yum! The biggest piece was for Bruuno, because Bruuno is so very big.",
    particles: "bokeh",
    stickers: [["NÄMM!", "#ff8a00", 26, 20]],
  },
  {
    scene: "gifts",
    chapter: { title: "Kingitused", en: "Presents", icon: "gift" },
    text: "Rex tegi kingitused lahti. Tipi kinkis palli, Stella trummi ja Anki … kivi! „See on maailma kõige ilusam kivi!” rõõmustas Rex.",
    en: "Rex opened his presents. Tipi gave him a ball, Stella a drum and Anki … a stone! “It’s the most beautiful stone in the world!” cheered Rex.",
    particles: "glitter",
  },
  {
    scene: "dance",
    text: "Rex lõi trummi: põmm-põmm-põmm! Tipi keerutas, Anki vehkis sabaga ja kui Bruuno tantsis, siis maa värises.",
    en: "Rex beat the drum: boom-boom-boom! Tipi twirled, Anki swung his tail, and when Bruuno danced, the ground shook.",
    particles: "confetti",
    stickers: [["PÕMM!", "#ff5c8a", 24, 18], ["PÕMM!", "#8e44ff", 76, 22]],
  },
  {
    scene: "fireworks",
    chapter: { title: "Õhtu", en: "Evening", icon: "moon" },
    text: "Kui läks pimedaks, tegi vana vulkaan ilutulestiku. Viuh! Viuh! Taevas oli punane, kollane ja sinine.",
    en: "When it got dark, the old volcano made fireworks. Whoosh! Whoosh! The sky was red, yellow and blue.",
    stickers: [["VIUH!", "#2f9bff", 18, 24]],
  },
  {
    scene: "hugs",
    text: "„Aitäh, sõbrad!” ütles Rex ja kallistas kõiki. „See oli kõige parem sünnipäev!”",
    en: "“Thank you, friends!” said Rex and hugged everyone. “This was the best birthday ever!”",
    particles: "firefly",
  },
  {
    scene: "night",
    text: "Rex keeras end pesas kerra, ilus kivi kõrval. Mida ta soovis? Et sõbrad oleksid alati olemas. Head ööd, Rex!",
    en: "Rex curled up in his nest with the beautiful stone beside him. What did he wish for? That his friends would always be there. Good night, Rex!",
    particles: "star",
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    particles: "star",
  },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "party/", stage3d: "party", sticker: "rexi-sunnipaev", voices: { female: "evelin", male: "joonas" } };
