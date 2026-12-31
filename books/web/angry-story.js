// "Rex on vihane" ("Rex Is Angry"): the finest tower ever falls, a little volcano grows on Rex's head, and he learns to breathe the anger out: smell the
// flower, blow the dandelion. The reader breathes along (hold = in, let go = out). The pictures are live 3D scenes (source: books/rex3d/src/angry.js).
const TITLE = "Rex on vihane";
const TITLE_EN = "Rex Is Angry";

const CHAPTER_CARD = 2.2; // seconds the chapter card covers the first scene of a chapter

const PAGES = [
  { scene: "cover", text: "Rex on vihane", en: "Rex Is Angry" },
  {
    scene: "build",
    chapter: { title: "Torn", en: "The Tower", icon: "blocks" },
    text: "Rex ehitas torni. Klots klotsi peale, klots klotsi peale. Ta ehitas terve hommiku!",
    en: "Rex was building a tower. Block upon block, block upon block. He built all morning long!",
    particles: "petal",
  },
  {
    scene: "treasure",
    text: "Torni sisse pani ta oma aarded: ilusa kivi ja läikiva teokarbi. Kõige otsa läks lipp. „Valmis! Kohe näitan emale!”",
    en: "Inside he put his treasures: a beautiful stone and a shiny shell. A flag went on the very top. “Finished! I must show Mummy!”",
    particles: "glitter",
  },
  {
    scene: "anki",
    text: "Anki tuli joostes. „Vau, kui uhke torn!” hüüdis ta. „Tulge kõik vaatama!” Ta keeras end ringi ja … oi, tema saba!",
    en: "Anki came running. “Wow, what a splendid tower!” he called. “Come and look, everyone!” He turned around and … oh, his tail!",
    stickers: [["VAU!", "#2fb37a", 76, 20, 2.8], ["OI!", "#ff8a00", 24, 20, 8.2]],
  },
  {
    scene: "crash",
    text: "KOLKS! Saba käis vastu torni ja terve torn kukkus kokku. „Oi!” ütles Anki. Ta ei teinud seda meelega.",
    en: "CLONK! His tail hit the tower, and the whole tower fell down. “Oh no!” said Anki. He did not do it on purpose.",
    stickers: [["KOLKS!", "#ff5c8a", 50, 20, 1.7]],
  },
  {
    scene: "heat",
    chapter: { title: "Vulkaan", en: "The Volcano", icon: "volcano" },
    text: "Rexi kõht läks kuumaks. Käed läksid rusikasse. Jalad hakkasid trampima. Ja pea peale kasvas … väike vulkaan! Mulks-mulks!",
    en: "Rex’s tummy went hot. His hands made fists. His feet began to stamp. And on his head there grew … a little volcano! Blub-blub!",
    stickers: [["MULKS!", "#ff6a2b", 74, 20, 10]],
  },
  {
    scene: "roar",
    text: "„MÖÖRRR!” möirgas Rex. Puud vajusid viltu, pilved jooksid minema ja väike hiir lehvis nagu lipp.",
    en: "“ROAAAR!” roared Rex. The trees bent over, the clouds ran away and the little mouse fluttered like a flag.",
    stickers: [["MÖÖRRR!", "#ff5c2b", 50, 17, 1.8]],
  },
  {
    scene: "hurt",
    text: "„Mine ära, Anki!” karjus Rex. „Sa ei ole enam mu sõber!” Anki silmad läksid märjaks. Ta läks tasakesi minema.",
    en: "“Go away, Anki!” shouted Rex. “You are not my friend any more!” Anki’s eyes filled with tears. Quietly, he walked away.",
  },
  {
    scene: "hide",
    text: "Teised pugesid peitu: Tipi põõsa taha, Stella kivi taha ja suur Bruuno … puu taha. Nüüd oli Rex päris üksi.",
    en: "The others hid: Tipi behind a bush, Stella behind a rock and big Bruuno … behind a tree. Now Rex was all alone.",
  },
  {
    scene: "stomp",
    chapter: { title: "Mis aitab?", en: "What Helps?", icon: "volcano" },
    text: "Rex trampis: trampsti-trampsti! Plumps! Õun kukkus otse vulkaani. Välja tuli küpsetatud õun. Aga viha ei läinud üle.",
    en: "Rex stamped his feet: stomp-stomp! Flop! An apple fell right into the volcano. Out came a baked apple. But the anger did not go away.",
    stickers: [["TRAMPSTI!", "#ff8a00", 22, 20, 1.6], ["PLUMPS!", "#ff5c8a", 76, 20, 5.2]],
  },
  {
    scene: "lake",
    text: "Siis hüppas Rex külma järve. Plärts! TSSSS! Tuli palju-palju auru. Aga vulkaan mulksus ikka edasi.",
    en: "Then Rex jumped into the cold lake. Splat! HISSSS! There was lots and lots of steam. But the volcano went on bubbling.",
    stickers: [["PLÄRTS!", "#2f9bff", 24, 20, 1.7], ["TSSSS!", "#8e6cff", 76, 22, 2.7]],
  },
  {
    scene: "mum",
    text: "Siis tuli ema ja istus Rexi kõrvale. „Sa oled väga vihane,” ütles ema. „JAH!” ütles Rex. „Vihane võib olla,” ütles ema. „Ma olen sinuga.”",
    en: "Then Mummy came and sat down beside Rex. “You are very angry,” said Mummy. “YES!” said Rex. “It’s all right to be angry,” said Mummy. “I am here with you.”",
  },
  {
    scene: "flower",
    text: "Ema tõi võilille. „Nuusuta … ja puhu!” Rex puhus hästi kiiresti: PUHH! Nüüd oli emal valge habe. Aga vulkaan mulksus ikka.",
    en: "Mummy brought a dandelion. “Smell it … and blow!” Rex blew very fast: PUFF! Now Mummy had a white beard. But the volcano was still bubbling.",
    stickers: [["PUHH!", "#2f9bff", 50, 17, 3.4]],
  },
  {
    scene: "breathe",
    chapter: { title: "Hinga koos Rexiga", en: "Breathe with Rex", icon: "dandelion" },
    text: "„Proovime aeglaselt,” ütles ema. „Nuusuta lille … ja puhu pikalt-pikalt.” Hinga koos Rexiga! Vulkaan läks väiksemaks.",
    en: "“Let’s try it slowly,” said Mummy. “Smell the flower … and blow, long and slow.” Breathe with Rex! The volcano got smaller.",
  },
  {
    scene: "words",
    text: "„Mu torn läks katki,” ütles Rex tasa. „Ma ehitasin seda nii kaua! Ma tahtsin seda sulle näidata.” Ema võttis ta kaissu.",
    en: "“My tower got broken,” said Rex softly. “I was building it for so long! I wanted to show it to you.” Mummy held him close.",
  },
  {
    scene: "calm",
    text: "Hingame veel! Nuusuta lille … ja puhu pikalt-pikalt. Vulkaan jäi pisikeseks nagu pähkel ja ütles ainult: plups.",
    en: "Let’s breathe some more! Smell the flower … and blow, long and slow. The volcano was as tiny as a nut now, and only said: plip.",
  },
  {
    scene: "sorry",
    chapter: { title: "Jälle koos", en: "Together Again", icon: "heart" },
    text: "Põõsa tagant tuli Anki ja tõi Rexi kivi. „See juhtus kogemata,” ütles ta. „Mul on kahju, et ma karjusin,” ütles Rex. „Sa oled ikka mu sõber!”",
    en: "Anki came out from behind the bush with Rex’s stone. “It was an accident,” he said. “I’m sorry I shouted,” said Rex. “You are still my friend!”",
  },
  {
    scene: "castle",
    text: "Siis hakkasid nad koos ehitama. Mitte torni, vaid suurt lossi! Kõik aitasid. Pane sina ka klotse!",
    en: "Then they began to build together. Not a tower, but a big castle! Everybody helped. You put some blocks on too!",
    particles: "petal",
  },
  {
    scene: "gate",
    text: "Lossil oli lai-lai värav. Sealt mahtus läbi isegi Anki koos oma sabaga! Rex kutsus ema vaatama. „Vau!” ütles ema.",
    en: "The castle had a wide, wide gate. Even Anki could walk through it, tail and all! Rex called Mummy to come and see. “Wow!” said Mummy.",
    particles: "petal",
    stickers: [["VAU!", "#2fb37a", 76, 20, 8.6]],
  },
  {
    scene: "kite",
    chapter: { title: "Järgmisel päeval", en: "The Next Day", icon: "sun" },
    text: "Järgmisel päeval viis tuul Tipi lohe puu otsa. Lohe jäi sinna kinni. Mulks-mulks! Kelle pea peal on nüüd vulkaan?",
    en: "The next day the wind blew Tipi’s kite up into a tree. There it was stuck. Blub-blub! Who has a volcano on her head now?",
    stickers: [["MULKS!", "#ff6a2b", 24, 20, 7.0]],
  },
  {
    scene: "help",
    text: "Rex istus Tipi kõrvale. Võilille ei olnud, aga sõrm oli! „See on lill,” ütles Rex. „Nuusuta … ja puhu pikalt.” Hinga sina ka!",
    en: "Rex sat down beside Tipi. There was no dandelion, but there was a finger! “This is a flower,” said Rex. “Smell it … and blow, long and slow.” You breathe too!",
  },
  {
    scene: "evening",
    text: "Õhtul puhus vana vulkaan taevasse ühe pika valge pilve. Puhhhh! „Tubli, vulkaan!” ütles Rex.",
    en: "In the evening the old volcano blew one long white cloud up into the sky. Puuuuff! “Well done, volcano!” said Rex.",
    particles: "firefly",
  },
  { scene: "end", text: "Lõpp", en: "The End" },
].map((p) => ({ camera: false, ...p }));

globalThis.STORY = { TITLE, TITLE_EN, PAGES, CHAPTER_CARD, assets: "angry/", stage3d: "angry", sticker: "rex-on-vihane", voices: { female: "evelin", male: "joonas" } };
