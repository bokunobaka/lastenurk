// "Väikese Rexi päev" — the dinosaur book. Same engine as the Frida book (book.js + motion.js).
// The pictures are live three.js scenes from rex3d/rex3d.js, shared with the other Rex books (source: books/rex3d/src/day.js).
// The 3D camera moves by itself, so pages have camera: false. stickers: [[text, colour, x%, y%, seconds]].
// Narration: web/dino/audio/<voice>/pNN.mp3

const TITLE = "Väikese Rexi päev";
const TITLE_EN = "Little Rex’s Day";
const CHAPTER_CARD = 2.4;

const PAGES = [
  {
    scene: "cover",
    text: "Väikese Rexi päev",
    en: "Little Rex’s Day",
    particles: "glitter",
  },
  {
    scene: "wake",
    chapter: { title: "Hommik", en: "Morning", icon: "sun" },
    text: "Hommikul paistis päike koopasse. Väike T-rex Rex ärkas üles, sirutas oma lühikesi käsi ja haigutas: „Tere hommikust!”",
    en: "In the morning the sun shone into the cave. Little T-rex Rex woke up, stretched his short arms and yawned: “Good morning!”",
    particles: "bokeh",
    stickers: [["TERE HOMMIKUST!", "#ff8a00", 70, 16, 3]],
  },
  {
    scene: "teeth",
    text: "Rex pesi hambaid. Tal oli nii palju hambaid! Üleval ja all, vasakul ja paremal – kuni kõik hambad särasid!",
    en: "Rex brushed his teeth. He had so many teeth! Top and bottom, left and right – until all his teeth sparkled!",
    particles: "bubble",
  },
  {
    scene: "breakfast",
    text: "Hommikusöögiks sõi Rex suurelt lehelt magusaid marju. Amps-amps! Kõht sai kenasti täis.",
    en: "For breakfast Rex ate sweet berries from a big leaf. Chomp-chomp! His tummy was nicely full.",
    particles: "bokeh",
    stickers: [["AMPS-AMPS!", "#8e44ff", 76, 18, 2.4]],
  },
  {
    scene: "read",
    text: "Siis luges Rex raamatut vulkaanidest. Kõige naljakam pilt oli munast kooruvast dinobeebist.",
    en: "Then Rex read a book about volcanoes. The funniest picture was of a baby dino hatching from an egg.",
    particles: "bokeh",
  },
  {
    scene: "friends",
    chapter: { title: "Mängime!", en: "Let’s play!", icon: "ball" },
    text: "Koopa eest kostis: „Rex, tule mängima!” Seal ootasid sõbrad: triceratops Tipi, stegosaurus Stella, ankülosaurus Anki ja lendsisalik Pteri.",
    en: "From outside the cave came a call: “Rex, come and play!” His friends were waiting: Tipi the triceratops, Stella the stegosaurus, Anki the ankylosaurus and Pteri the pterosaur.",
    particles: "leaf",
  },
  {
    scene: "ball",
    text: "Dinosaurused mängisid palli. Tipi puksis palli sarvedega ja Anki lõi seda oma raske sabaga. Põmm!",
    en: "The dinosaurs played ball. Tipi butted the ball with her horns and Anki hit it with his heavy tail. Boom!",
    particles: "leaf",
    stickers: [["PÕMM!", "#ff5c8a", 74, 20, 2.6]],
  },
  {
    scene: "puddles",
    text: "Siis leidsid nad suured porilombid. Kõik hüppasid sisse – lirts ja lärts! Pori lendas igale poole.",
    en: "Then they found big mud puddles. Everyone jumped in – splish and splash! Mud flew everywhere.",
    particles: "petal",
    stickers: [["LIRTS!", "#a1653f", 24, 20, 2.2], ["LÄRTS!", "#ff8a00", 74, 18, 3.6]],
  },
  {
    scene: "hide",
    text: "Nüüd mängiti peitust. Kõik peitsid end sõnajalgade taha. Aga Stella seljaplaadid paistsid välja! „Leidsin!” hüüdis Rex.",
    en: "Now they played hide-and-seek. Everyone hid behind the ferns. But Stella’s back plates stuck out! “Found you!” shouted Rex.",
    particles: "leaf",
    stickers: [["LEIDSIN!", "#2fb37a", 30, 18, 6.4]],
  },
  {
    scene: "apples",
    text: "Suure puu otsas kasvasid punased õunad. Rex ei ulatunud, aga Pteri lendas üles ja viskas kõigile õuna. Krõmps!",
    en: "Red apples grew high up in a big tree. Rex couldn’t reach, but Pteri flew up and threw everyone an apple. Crunch!",
    particles: "leaf",
    stickers: [["KRÕMPS!", "#e53935", 80, 24, 4.4]],
  },
  {
    scene: "goodbye",
    chapter: { title: "Lõunaaeg", en: "Lunchtime", icon: "bowl" },
    text: "Varsti oli lõunaaeg. Sõbrad lehvitasid üksteisele: „Head aega! Homme mängime jälle!” Ja kõik läksid koju.",
    en: "Soon it was lunchtime. The friends waved: “Goodbye! Let’s play again tomorrow!” And everyone went home.",
    particles: "petal",
  },
  {
    scene: "lunch",
    text: "Kodus ootas Rexi lõunasöök: porgandid ja brokoli. Krõmps-krõmps! „Aitäh, oli väga maitsev!”",
    en: "At home lunch was waiting for Rex: carrots and broccoli. Crunch-crunch! “Thank you, it was delicious!”",
    particles: "bokeh",
    stickers: [["KRÕMPS-KRÕMPS!", "#ff8a00", 76, 18, 2.6]],
  },
  {
    scene: "nest",
    text: "Enne lõunauinakut tegi Rex oma pesa lehtedest pehmeks ja võttis kaissu oma kaisumuna.",
    en: "Before his nap Rex made his nest soft with leaves and hugged his cuddly egg.",
    particles: "bokeh",
  },
  {
    scene: "nap",
    text: "Rex keeras end pesas kerra ja sulges silmad. Ka Tipi, Stella, Anki ja Pteri magasid oma pesades. Magusat und!",
    en: "Rex curled up in his nest and closed his eyes. Tipi, Stella, Anki and Pteri slept in their nests too. Sweet dreams!",
    particles: "star",
  },
  {
    scene: "ready",
    chapter: { title: "Suur Bruuno", en: "Big Bruuno", icon: "longneck" },
    text: "Pärast uinakut olid kõik jälle reipad. Sõbrad jooksid üle heinamaa järve äärde – trampsti, trampsti!",
    en: "After the nap everyone was full of energy again. The friends ran across the meadow to the lake – stomp, stomp!",
    particles: "petal",
    stickers: [["TRAMPSTI!", "#ff8a00", 70, 20]],
  },
  {
    scene: "roar",
    text: "Järve ääres magas nende suur sõber, brahhiosaurus Bruuno. Sõbrad hüüdsid koos: „Üks, kaks, kolm – ärka üles, Bruuno!”",
    en: "By the lake slept their big friend, Bruuno the brachiosaurus. The friends called together: “One, two, three – wake up, Bruuno!”",
    particles: "glitter",
    stickers: [["ÜKS!", "#ff5c8a", 20, 16, 2], ["KAKS!", "#8e44ff", 34, 26, 3.4], ["KOLM!", "#ff8a00", 48, 16, 4.8]],
  },
  {
    scene: "bruunowake",
    text: "Bruuno tegi silmad lahti, sirutas oma pikka kaela ja naeratas: „Tere, väikesed! Kas mängime?”",
    en: "Bruuno opened his eyes, stretched his long neck and smiled: “Hello, little ones! Shall we play?”",
    particles: "confetti",
    stickers: [["TERE!", "#2fb37a", 56, 18, 4.4]],
  },
  {
    scene: "bruunoslide",
    text: "Bruuno tõstis sõbrad ükshaaval oma pea peale. Ja siis – viuh! – lasid nad liugu mööda tema pikka kaela, selga ja saba alla!",
    en: "Bruuno lifted the friends onto his head one by one. And then – whoosh! – they slid down his long neck, back and tail!",
    particles: "confetti",
    stickers: [["VIUH!", "#2f9bff", 70, 20, 5.2]],
  },
  {
    scene: "afternoon",
    text: "Pteri lendas kõrval ja hõiskas. Nii mängisid nad terve pärastlõuna – üles ja alla, ikka ja jälle!",
    en: "Pteri flew alongside, cheering. They played like that the whole afternoon – up and down, again and again!",
    particles: "bokeh",
  },
  {
    scene: "bruunosleep",
    chapter: { title: "Õhtu", en: "Evening", icon: "moon" },
    text: "Õhtu poole oli Bruuno väga väsinud. Ta haigutas suurelt, pani pea murule ja jäi magama. „Head ööd, Bruuno!” sosistasid sõbrad.",
    en: "Towards evening Bruuno was very tired. He yawned a big yawn, laid his head on the grass and fell asleep. “Good night, Bruuno!” whispered the friends.",
    particles: "firefly",
    stickers: [["Z-z-z…", "#6c5fa6", 30, 18, 6]],
  },
  {
    scene: "dinner",
    text: "Rex läks koju. Õhtusöögiks oli soe juurviljasupp. Lürps!",
    en: "Rex went home. For dinner there was warm vegetable soup. Slurp!",
    particles: "firefly",
    stickers: [["LÜRPS!", "#ff8a00", 74, 20, 2.6]],
  },
  {
    scene: "bedtime",
    text: "Siis oli aeg magama minna. Rex pesi hambad – kõik need paljud hambad! – ja valis välja unejutu.",
    en: "Then it was time for bed. Rex brushed his teeth – all those many teeth! – and picked a bedtime story.",
    particles: "star",
  },
  {
    scene: "night",
    text: "Väljas süttisid tähed. Rex kallistas oma kaisumuna ja sulges silmad. Ka sõbrad ja suur Bruuno magasid juba. Head ööd!",
    en: "Outside the stars came out. Rex hugged his cuddly egg and closed his eyes. His friends and big Bruuno were already asleep. Good night!",
    particles: "star",
  },
  {
    scene: "end",
    text: "Lõpp",
    en: "The End",
    particles: "star",
  },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "dino/", stage3d: "day", voices: { female: "evelin", male: "joonas" } };
