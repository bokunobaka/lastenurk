import * as THREE from 'three';
import '../../../site/stickers.js'; // the sticker album shared by every book and game (lastenurk landing page)
import '../../../site/sticker-kit.js';
import { AREAS, AREA_SOUND } from './areas/index.js';
import { makeDinoKid, Dino, thumbnail } from './dinos.js';
import { PET_KINDS, PET_NAMES } from './pet.js';
import { Particles, textures } from './fx.js';
import { World } from './world.js';
import { DAYS, MINIGAMES } from './days/index.js';
import HUB from './days/hub.js';
import { Play } from './play.js';
import * as audio from './audio.js';
import { say, sayNext, dropNext } from './speech.js';
const $ = (id) => document.getElementById(id);
import { t, setLang, lang } from './i18n.js';
import { ui } from './ui.js';
import { load, save, resetAll } from './save.js';
import { REWARDS, START_OF_DAY, MINIGAME_REWARDS, grant } from './rewards.js';

// Stickers for the album on the lastenurk landing page (site/stickers.js lists them): days 1, 4, 8, 12 and 16
// each earn one. Days finished before the album existed are given out quietly when the game starts.
const albumStickers = (done, quiet = false) =>
  globalThis.LastenurkStickers.progress('dino-day', { done }, { quiet, lang, muted: audio.isMuted(), delay: 1800 });

// species names the call synth knows
const CALLS = new Set(['rex', 'tri', 'steg', 'bronto', 'raptor', 'anky', 'para', 'spino', 'pachy', 'ptero', 'plesio', 'ichthyo', 'turtle']);
const SPEED = 4.2;
const PLAYER_R = 0.4;
const SPARKLE_COLORS = [0xffffff, 0xffe9a8, 0xcdf5a8, 0xffd0a0];
const STICK_R = 62; // px of drag for full speed
const UP = new THREE.Vector3(0, 1, 0);

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ui = ui;
    this.state = 'loading'; // loading | title | play | party | wardrobe | done
    this.day = null;
    this.stepIndex = 0;
    this.progress = 0;
    this.pending = {};
    this.bag = {};
    this.saved = load();
    albumStickers(this.saved.stickers.length, true);
    if (!this.saved.outfit) this.saved.outfit = { skin: 0, hat: 0 };
    this.t = 0;
    this.idle = 0;
    this.tweens = [];
    this.timers = [];
    this.items = [];
    this.critters = [];
    this.followers = [];
    this.bubbles = [];
    this.area = null;
    this.hintSpots = null;
    this.camZoom = 1;
    this.camZoomTarget = 1;

    // the renderer, the light and the sky (world.js); an area's mood decides how it all looks
    const world = (this.world = new World(canvas));
    this.renderer = world.renderer;
    const scene = (this.scene = world.scene);
    this.hemi = world.hemi;
    this.sun = world.sun;
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.2, 260);


    // the little dino (lives across areas)
    this.player = makeDinoKid(this.saved.outfit);
    scene.add(this.player);
    this.heading = Math.PI;
    this.walk = 0;
    this.target = null;
    this.stop = 0.05;
    this.targetItem = null;
    this.stuck = 0;
    this.vel = new THREE.Vector3(); // only used on slippery ice
    this.input = { x: 0, y: 0, mag: 0 }; // joystick: x right, y down, mag 0..1
    this.ptr = null; // the finger / mouse button currently down on the canvas

    // fx
    this.sparkles = new Particles(scene, textures.star, { max: 700, size: 0.5 });
    this.hearts = new Particles(scene, textures.heart, { max: 160, size: 0.5, additive: false });
    this.confetti = new Particles(scene, textures.confetti, { max: 400, size: 0.28, additive: false });

    this.marker = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.07, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x27ae60, transparent: true, opacity: 0.9 })
    );
    this.marker.rotation.x = Math.PI / 2;
    this.marker.visible = false;
    scene.add(this.marker);

    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    this.arrow.rotation.x = Math.PI;
    this.arrow.visible = false;
    scene.add(this.arrow);
    this.arrowTarget = null;

    this.camAngle = 0;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.camLead = new THREE.Vector3(); // the camera looks a little to where the player is going
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(UP.clone(), 0);
    this.hitMat = new THREE.MeshBasicMaterial({ visible: false });

    this.toys = new Play(this); // jumping, roaring, toys to poke (play.js)

    Dino.callHook = (n) => {
      const now = performance.now();
      if (!CALLS.has(n) || now - (this.lastCall || 0) < 700) return;
      this.lastCall = now;
      audio.sfx.animal(n);
    };
    this.onResize();
    window.addEventListener('resize', () => this.onResize());
    canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, (e) => this.onPointerUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  async init() {
    ui.setLoading(1);
    if (this.saved.pet) this.makePet();
    this.loadArea('meadow');
    this.snapCamera();
    this.state = 'title';
    this.showTitle();
    ui.bindHold($('parentBtn'), () => this.openParent());
  }

  showTitle() {
    ui.showTitle(this.saved, DAYS, () => this.onPlay(), (id) => this.beginDay(id));
  }

  // "Play": the valley is home. First time ever, choose a pet friend on the way in.
  async onPlay() {
    audio.unlock();
    audio.startMusic();
    if (!this.saved.pet) return this.pickPet(() => this.goHub());
    this.goHub();
  }

  beginDay(id) {
    audio.unlock();
    audio.startMusic();
    if (!this.saved.pet) return this.pickPet(() => this.startDay(id));
    this.startDay(id);
  }

  // ------------------------------------------------------------ pet
  makePet() {
    const kind = this.saved.pet.kind;
    this.pet = new Dino(kind, 0.95, { baby: true });
    this.pet.petKind = kind;
    this.petTaps = 0;
  }

  pickPet(then) {
    this.ui.hideTitle();
    say(t('pet.pick'));
    this.petThumbs = this.petThumbs || PET_KINDS.map((k) => ({ ...k, img: thumbnail(this.renderer, k.id, { baby: true }) }));
    ui.showPetPicker(this.petThumbs, PET_NAMES, (choice) => {
      this.saved.pet = choice;
      save(this.saved);
      this.makePet();
      audio.sfx.animal(choice.kind);
      audio.sfx.chime();
      this.attachPet();
      this.pet.gesture('gesture-positive');
      this.hearts.emit(this.pet.root.position.x, 1.5, this.pet.root.position.z, 10, { speed: 0.8, up: 1.4, life: 1.6, colors: [0xff5fae, 0xff8fc7, 0xffffff] });
      say(t('pet.name.' + choice.name));
      this.after(2.2, then);
    }, (what, id) => audio.sfx.animal(id));
  }

  attachPet() {
    if (!this.pet || !this.area) return;
    this.area.group.add(this.pet.root);
    this.pet.root.visible = true;
    if (!this.critters.includes(this.pet)) this.critters.push(this.pet);
    const p = this.player.position;
    this.pet.dest = null;
    this.pet.root.position.set(p.x - 1.4, 0, p.z + 0.9);
    this.pet.heading = this.heading;
    this.pet.root.rotation.y = this.heading;
  }

  addPetItem() {
    if (!this.pet) return;
    this.addItem({
      track: this.pet.root, hitRadius: 0.9, reach: 2.2, hitY: 0.6,
      run: () => this.petTap(),
    });
  }

  petTap() {
    const c = this.pet;
    const now = performance.now();
    this.petTaps = now - (this.lastPetTap || 0) < 2500 ? this.petTaps + 1 : 1;
    this.lastPetTap = now;
    audio.sfx.animal(c.petKind);
    this.hearts.emit(c.root.position.x, 1.6, c.root.position.z, 5, { speed: 0.5, up: 1.3, life: 1.4, colors: [0xff5fae, 0xff8fc7] });
    if (this.petTaps >= 5) {
      // lots of tapping: a silly trick
      this.petTaps = 0;
      this.pet.play('dance');
      const y0 = c.root.position.y;
      this.tween(0.9, (k) => {
        c.root.position.y = y0 + Math.sin(k * Math.PI) * 1.4;
        c.model.rotation.x = k * Math.PI * 2;
      }, () => {
        c.model.rotation.x = 0;
        c.root.position.y = y0;
        c.play('idle');
      });
      audio.sfx.chime();
      this.confettiAt(c.root.position, 3);
      return;
    }
    c.gesture('gesture-positive');
    if (this.petTaps === 1 && Math.random() < 0.5) say(t('pet.name.' + this.saved.pet.name));
  }

  changePet() {
    this.state = 'menu';
    this.target = null;
    this.saved.pet = null;
    if (this.pet) {
      this.pet.root.removeFromParent();
      this.critters = this.critters.filter((c) => c !== this.pet);
      this.pet = null;
    }
    this.pickPet(() => this.goHub());
  }

  // ------------------------------------------------------------ photo booth
  startPhoto(booth) {
    this.state = 'photo';
    this.target = null;
    this.player.position.copy(booth.standAt);
    this.heading = 0;
    this.player.rotation.y = 0;
    this.player.userData.cheering = true;
    if (this.pet) {
      this.pet.dest = null;
      this.pet.root.position.set(booth.standAt.x + 1.6, 0, booth.standAt.z + 0.7);
      this.pet.heading = 0;
      this.pet.root.rotation.y = 0;
    }
    this.camOverride = { pos: booth.camPos, look: booth.camLook };
    say(t('hub.photo'));
    ui.showPhotoUi(['🌋', '🌴', '🌙'], (i) => {
      audio.sfx.tap();
      booth.setBackdrop(i);
    }, () => this.shoot(), () => this.endPhoto(booth));
  }

  shoot() {
    ui.flash();
    audio.sfx.shutter();
    this.renderer.render(this.scene, this.camera);
    const src = this.canvas;
    const out = document.createElement('canvas');
    out.width = 360;
    out.height = 225;
    const ar = 360 / 225;
    let cw = src.width;
    let ch = cw / ar;
    if (ch > src.height) {
      ch = src.height;
      cw = ch * ar;
    }
    out.getContext('2d').drawImage(src, (src.width - cw) / 2, (src.height - ch) / 2, cw, ch, 0, 0, 360, 225);
    this.saved.photos.unshift(out.toDataURL('image/jpeg', 0.8));
    this.saved.photos = this.saved.photos.slice(0, 12);
    save(this.saved);
    this.after(0.6, () => {
      say(t('hub.photoSaved'));
    });
    if (this.pet) this.pet.gesture('gesture-positive');
  }

  endPhoto(booth) {
    ui.hidePhotoUi();
    this.camOverride = null;
    this.player.userData.cheering = false;
    this.player.position.copy(booth.exitAt);
    this.state = 'play';
  }

  petCheer() {
    if (!this.pet || this.state === 'wardrobe') return;
    this.pet.play('dance');
    this.after(1.6, () => this.pet && this.state !== 'party' && this.pet.play('idle'));
  }

  // ------------------------------------------------------------ areas
  loadArea(name, { keep = [], followers = false } = {}) {
    const old = this.area && this.area.group;
    if (old) this.scene.remove(old);
    this.items = [];
    this.critters = [];
    this.followers = [];
    this.tweens = [];
    this.timers = [];
    this.hintSpots = null;
    this.noFollow = false;
    this.clearBubbles();
    this.setArrow(null);
    this.target = null;

    this.toys.leave(name);
    this.area = AREAS[name](this);
    this.scene.add(this.area.group);
    // free the GPU buffers of the place we left (shared shapes simply upload again when next used)
    if (old) this.world.leave(old);
    for (const c of keep) {
      this.area.group.add(c.root);
      this.critters.push(c);
    }
    if (followers) this.followers = keep.slice();
    this.attachPetLater = true;

    this.world.enter(this.area); // sky, light, fog, things in the air
    this.player.position.copy(this.area.spawn);
    this.heading = this.area.heading;
    this.player.rotation.y = this.heading;
    this.camZoom = this.camZoomTarget = 1;
    this.camOverride = null;
    this.vel.set(0, 0, 0);
    this.attachPet();
    this.toys.enter(name);
    audio.setScene(AREA_SOUND[name] || {});
  }

  addCritter(c) {
    this.critters.push(c);
    return c;
  }

  addFollower(c) {
    if (this.noFollow) return; // a day that sent the friends to their places must not get them back
    if (!this.followers.includes(c)) this.followers.push(c);
  }

  clearFollowers() {
    this.followers = [];
    this.noFollow = true;
  }

  addItem({ pos, track = null, hitRadius = 0.8, reach = 1, hitY = 0.6, run }) {
    const p = track ? track.position : pos;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(hitRadius, 8, 6), this.hitMat);
    hit.position.set(p.x, hitY, p.z);
    this.area.group.add(hit);
    const item = { pos: new THREE.Vector3(p.x, 0, p.z), hit, reach, run, enabled: true, track, hitY };
    hit.userData.item = item;
    this.items.push(item);
    return item;
  }

  // ------------------------------------------------------------ days
  nextDayId() {
    const done = this.saved.stickers;
    const next = DAYS.find((d) => !done.includes(d.id));
    return next ? next.id : 1;
  }

  async startDay(id) {
    const day = DAYS.find((d) => d.id === id) || MINIGAMES.find((d) => d.id === id);
    if (!day) return;
    audio.unlock();
    audio.startMusic();
    this.state = 'loading';
    ui.hideTitle();
    await ui.fade(true);
    ui.hideEnd();
    ui.hideTray();
    this.day = day;
    this.stepIndex = 0;
    this.progress = 0;
    this.pending = {};
    this.bag = {};
    this.target = null;
    this.player.userData.cheering = false;
    this.camZoomTarget = 1;
    this.loadArea(day.area);
    grant(this.saved, START_OF_DAY[day.id]);
    this.score = 0;
    ui.setScore(null);
    day.start(this);
    if (!day.minigame || day.minigame === 'dance') this.addPetItem();
    ui.showHud(day);
    this.refreshQuestUi();
    this.snapCamera();
    this.state = day.minigame === 'ride' ? 'minigame' : 'play';
    if (day.minigame) ui.setScore(0);
    this.idle = 0;
    await ui.fade(false);
    say(day.intro);
    if (!day.minigame) this.maybeTutorial();
  }

  // the very first time: a pointing hand shows where to tap to walk
  maybeTutorial() {
    if (this.saved.tutorial) return;
    this.tutorialOn = true;
    this.after(3.5, () => {
      if (!this.tutorialOn) return;
      sayNext(t('tutorial.tap'), () => this.tutorialOn);
      const p = this.player.position;
      const ahead = new THREE.Vector3(p.x, 0, p.z - 4).project(this.camera);
      ui.showHand(((ahead.x + 1) / 2) * innerWidth, ((1 - ahead.y) / 2) * innerHeight);
    });
  }

  endTutorial() {
    if (!this.tutorialOn) return;
    this.tutorialOn = false;
    ui.hideHand();
    this.saved.tutorial = true;
    save(this.saved);
  }

  async goTitle() {
    this.state = 'loading';
    ui.hideEnd();
    ui.hideHud();
    ui.hideTray();
    ui.hideHand();
    await ui.fade(true);
    this.day = null;
    this.player.userData.cheering = false;
    this.loadArea('meadow');
    this.snapCamera();
    this.state = 'title';
    this.showTitle();
    await ui.fade(false);
  }

  // home: the valley
  async goHub() {
    this.state = 'loading';
    ui.hideEnd();
    ui.hideTitle();
    ui.hideHud();
    ui.hideTray();
    await ui.fade(true);
    this.day = HUB;
    this.stepIndex = 0;
    this.progress = 0;
    this.pending = {};
    this.bag = {};
    this.target = null;
    this.player.userData.cheering = false;
    this.camZoomTarget = 1;
    this.loadArea('valley');
    HUB.start(this);
    this.addPetItem();
    ui.showHud(HUB);
    ui.setSteps([], 0, 0);
    this.snapCamera();
    this.state = 'play';
    await ui.fade(false);
    if (!this.hubGreeted) {
      this.hubGreeted = true;
      say(t('hub.welcome'));
    }
    this.maybeTutorial();
  }

  // run a scene change behind a quick fade (used for door / location changes mid-day)
  fadeTo(fn) {
    ui.fade(true).then(() => {
      fn();
      this.snapCamera();
      ui.fade(false);
    });
  }

  get step() {
    return this.day ? this.day.steps[this.stepIndex] : null;
  }

  refreshQuestUi() {
    ui.setSteps(this.day.steps, this.stepIndex, this.progress);
    ui.setBag(this.bag);
  }

  addToBag(kind, n = 1) {
    this.bag[kind] = (this.bag[kind] || 0) + n;
    ui.setBag(this.bag);
    if (n > 0) this.toys.picked(kind);
    else ui.bumpBag();
  }

  // Count progress toward a step. Progress made "early" (before its step starts) is remembered.
  addProgress(stepId, n = 1) {
    if (!this.step || this.step.id !== stepId) {
      this.pending[stepId] = (this.pending[stepId] || 0) + n;
      return;
    }
    if (this.progress >= this.step.count) return; // already complete: the next step is on its way
    this.progress = Math.min(this.step.count, this.progress + n);
    this.refreshQuestUi();
    if (this.progress >= this.step.count) {
      const idx = this.stepIndex;
      this.after(0.9, () => this.stepIndex === idx && this.advanceStep());
    }
  }

  advanceStep() {
    audio.sfx.chime();
    this.petCheer();
    this.burst(this.player.position, 28, 1.4);
    this.advanceStepSilent();
    const next = this.step;
    if (!next) {
      this.day.onDone && this.day.onDone(this);
      return;
    }
    this.after(1.2, () => sayNext(next.hint, () => this.step === next && !['done', 'loading'].includes(this.state)));
    // anything already done ahead of time counts now
    const early = this.pending[next.id] || 0;
    if (early) {
      this.progress = Math.min(next.count, early);
      this.refreshQuestUi();
      if (this.progress >= next.count) {
        const idx = this.stepIndex;
        this.after(1.8, () => this.stepIndex === idx && this.advanceStep());
      }
    }
  }

  advanceStepSilent() {
    this.stepIndex++;
    this.progress = 0;
    this.refreshQuestUi();
    const s = this.step;
    if (s && this.day.onStep) this.day.onStep(this, s.id);
  }

  finishDay(message) {
    if (this.state === 'done') return;
    this.state = 'done';
    if (this.day.minigame) {
      const kind = this.day.minigame;
      this.saved.best[kind] = Math.max(this.saved.best[kind] || 0, this.score);
      const got = grant(this.saved, MINIGAME_REWARDS[kind]);
      save(this.saved);
      this.petCheer();
      ui.setScore(null);
      ui.showEnd(this.day, this.score, false, null, () => this.goHub(), got);
      if (got.length) this.after(1.5, () => sayNext(t(got[0].type === 'skin' ? 'ui.newSkin' : 'ui.newHat'), () => this.state === 'done'));
      return;
    }
    if (!this.saved.stickers.includes(this.day.id)) this.saved.stickers.push(this.day.id);
    const fresh = grant(this.saved, REWARDS[this.day.id]);
    this.saved.daysPlayed++;
    // eggs that were kept warm grow one step for every day played
    this.saved.plots = this.saved.plots.map((p) => (p && p.warmed && p.stage < 3 ? { ...p, stage: p.stage + 1, warmed: false } : p));
    save(this.saved);
    this.petCheer();
    albumStickers(this.saved.stickers.length);
    const next = DAYS.find((d) => d.id === this.day.id + 1);
    ui.showEnd(this.day, this.saved.stickers.length, !!next, () => (next ? this.startDay(next.id) : this.goHub()), () => this.goHub(), fresh);
    dropNext();
    if (message) say(message);
    if (fresh.length) this.after(1.5, () => sayNext(t(fresh[0].type === 'skin' ? 'ui.newSkin' : 'ui.newHat'), () => this.state === 'done'));
  }

  // ------------------------------------------------------------ parent corner, sticker book, day map
  openParent() {
    audio.unlock();
    ui.showParent({
      volume: audio.getVolume(),
      controls: this.saved.controls,
      onControls: (m) => {
        this.saved.controls = m;
        save(this.saved);
      },
      onVolume: (v) => {
        audio.setVolume(v);
        this.saved.volume = v;
        save(this.saved);
      },
      onLang: (l) => setLang(l),
      onHome: () => this.goHub(),
      onTitle: () => this.goTitle(),
      onReset: () => {
        resetAll();
        location.reload();
      },
    });
  }

  openBook() {
    this.state = 'menu';
    this.target = null;
    const show = () => {
      ui.showBook(this.saved, DAYS, () => (this.state = 'play'), (i) => {
        $('book').hidden = true;
        ui.showPhotoView(
          this.saved.photos[i],
          () => {
            this.saved.photos.splice(i, 1);
            save(this.saved);
            show();
          },
          () => show()
        );
      });
    };
    show();
  }

  openDayMap() {
    this.state = 'menu';
    this.target = null;
    ui.showDayMap(this.saved, DAYS, (id) => this.beginDay(id), () => (this.state = 'play'));
  }

  // ------------------------------------------------------------ wardrobe
  openWardrobe(onDone) {
    this.state = 'wardrobe';
    this.target = null;
    this.heading = 0; // face the camera
    if (this.pet) {
      // the pet watches from the side, never in front of the hero
      const p = this.player.position;
      this.pet.dest = null;
      this.pet.root.position.set(p.x + 1.7, this.pet.root.position.y, p.z - 0.2);
      this.pet.heading = 0;
    }
    this.camZoomTarget = 0.55;
    ui.showWardrobe(
      this.saved.outfit,
      this.saved.unlocked,
      (o) => {
        this.saved.outfit = o;
        this.player.userData.setOutfit(o);
        this.burst(this.player.position, 12, 1, 1.4);
        audio.sfx.sparkle();
      },
      () => {
        save(this.saved);
        this.camZoomTarget = 1;
        this.state = 'play';
        this.player.userData.cheering = true;
        this.after(1.4, () => (this.player.userData.cheering = false));
        onDone();
      },
      () => {
        audio.sfx.nope();
        say(t('wardrobe.locked'));
      }
    );
    say(t('wardrobe.pick'));
  }

  // ------------------------------------------------------------ bubbles (emoji over friends)
  addBubble(track, html, yOff = 2) {
    const el = ui.makeBubble(html);
    const b = {
      track,
      yOff,
      el,
      remove: () => {
        el.remove();
        this.bubbles = this.bubbles.filter((x) => x !== b);
      },
    };
    this.bubbles.push(b);
    return b;
  }

  clearBubbles() {
    this.bubbles.forEach((b) => b.el.remove());
    this.bubbles = [];
  }

  updateBubbles() {
    const v = new THREE.Vector3();
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const small = this.day && this.day.hub && Math.min(w, h) < 640;
    const me = this.player.position;
    for (const b of this.bubbles) {
      const p = b.track.position;
      v.set(p.x, p.y + b.yOff, p.z).project(this.camera);
      b.el.style.display = v.z < 1 ? '' : 'none';
      // at home there are many signs: the ones far away are smaller
      const s = small ? Math.max(0.78, Math.min(1.1, 1.35 - Math.hypot(p.x - me.x, p.z - me.z) * 0.05)) : 1;
      b.el.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) scale(${s.toFixed(3)})`;
    }
  }

  // when the place to go next is off screen, a yellow arrow at the screen edge points toward it
  updateEdgeArrow() {
    const el = (this.edgeEl = this.edgeEl || $('edgeArrow'));
    let target = null;
    if (this.state === 'play' && this.step) {
      if (this.arrowTarget && this.arrow.visible) target = this.arrowTarget.pos;
      else if (this.idle > 10 && this.hintSpots) {
        // lost for a while: point to the nearest thing that still needs finding
        const p = this.player.position;
        let best = 1e9;
        for (const s of this.hintSpots()) {
          const d = Math.hypot(s.x - p.x, s.z - p.z);
          if (d < best) {
            best = d;
            target = s;
          }
        }
      }
    }
    if (!target) return void (el.hidden = true);
    const v = new THREE.Vector3(target.x, 1, target.z).project(this.camera);
    let x = v.x;
    let y = v.y;
    if (v.z > 1) {
      x = -x;
      y = -y;
    } else if (Math.abs(x) < 0.9 && Math.abs(y) < 0.85) return void (el.hidden = true);
    const m = Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.8, 1e-4);
    x /= m;
    y /= m;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    el.style.transform = `translate(${((x + 1) / 2) * w}px, ${((1 - y) / 2) * h}px) rotate(${Math.atan2(-y, x)}rad)`;
    el.hidden = false;
  }

  setArrow(pos, y = 3) {
    this.arrowTarget = pos ? { pos, y } : null;
    this.arrow.visible = !!pos;
  }

  // ------------------------------------------------------------ input
  // A quick tap walks to that spot (or uses the thing tapped). Pressing and dragging steers like a joystick:
  // drag up to walk away from the camera, down to walk back, left and right to turn. Both work together.
  ndcOf(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 };
  }

  onPointerDown(e) {
    audio.unlock();
    if (this.state === 'minigame' && this.day && this.day.onTap) {
      this.canvas.setPointerCapture(e.pointerId);
      this.ptr = { id: e.pointerId, mini: true };
      this.day.onTap(this, this.ndcOf(e));
      return;
    }
    if (this.state !== 'play' || this.ptr) return;
    this.idle = 0;
    this.endTutorial();
    this.canvas.setPointerCapture(e.pointerId);
    this.ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, stick: false };
  }

  onPointerMove(e) {
    const p = this.ptr;
    if (!p || p.id !== e.pointerId) return;
    if (p.mini) {
      if (this.day && this.day.onTap) this.day.onTap(this, this.ndcOf(e));
      return;
    }
    const dx = e.clientX - p.x0;
    const dy = e.clientY - p.y0;
    if (!p.stick) {
      if (this.saved.controls === 'tap' || Math.hypot(dx, dy) < 14) return;
      p.stick = true;
      this.target = null;
      this.targetItem = null;
      this.onArrive = null;
      ui.showStick(p.x0, p.y0);
    }
    let x = dx / STICK_R;
    let y = dy / STICK_R;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    ui.moveStick(x, y);
    // a small dead zone in the middle, then full speed a little before the edge
    const mag = THREE.MathUtils.clamp((Math.min(m, 1) - 0.12) / 0.7, 0, 1);
    this.input.x = m > 0 ? x / Math.max(m, 1e-4) : 0;
    this.input.y = m > 0 ? y / Math.max(m, 1e-4) : 0;
    this.input.mag = mag;
    this.idle = 0;
  }

  onPointerUp(e) {
    const p = this.ptr;
    if (!p || p.id !== e.pointerId) return;
    this.ptr = null;
    if (p.mini) return;
    if (p.stick) {
      this.input.mag = 0;
      ui.hideStick();
      return;
    }
    if (this.state === 'play') this.tap(e);
  }

  tap(e) {
    const ndc = this.ndcOf(e);
    this.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), this.camera);

    const live = this.items.filter((i) => i.enabled);
    const hits = this.raycaster.intersectObjects(live.map((i) => i.hit), false);
    let item = hits.length ? hits[0].object.userData.item : null;

    const point = new THREE.Vector3();
    const onGround = this.raycaster.ray.intersectPlane(this.groundPlane, point);
    if (!item && onGround) {
      let best = 1.3;
      for (const it of live) {
        const d = Math.hypot(it.pos.x - point.x, it.pos.z - point.z);
        if (d < best) {
          best = d;
          item = it;
        }
      }
    }

    if (item) {
      audio.sfx.tap();
      const dist = Math.hypot(item.pos.x - this.player.position.x, item.pos.z - this.player.position.z);
      if (dist <= item.reach) this.arrive(item);
      else this.walkTo(item.pos.x, item.pos.z, item.reach - 0.1, item);
    } else if (this.toys.poke(onGround ? point : null) && this.saved.controls === 'stick') {
      audio.sfx.tap();
    } else if (onGround && this.saved.controls !== 'stick') {
      this.freeGround(point);
      audio.sfx.tap();
      this.showMarker(point);
      this.walkTo(point.x, point.z, 0.05, null);
    }
  }

  // a tap inside a rock or a tree means the ground beside it, on the side where she stands
  freeGround(point) {
    const p = this.player.position;
    for (let round = 0; round < 3; round++) {
      let hit = false;
      for (const c of this.area.colliders) {
        const hw = (c.hw || c.r) + PLAYER_R + 0.05;
        const hd = (c.hw ? c.hd : c.r) + PLAYER_R + 0.05;
        const dx = point.x - c.x;
        const dz = point.z - c.z;
        if (c.hw ? Math.abs(dx) >= hw || Math.abs(dz) >= hd : Math.hypot(dx, dz) >= hw) continue;
        hit = true;
        let ex = p.x - c.x;
        let ez = p.z - c.z;
        const k = c.hw ? 1 / Math.max(Math.abs(ex) / hw, Math.abs(ez) / hd, 1e-3) : hw / Math.max(Math.hypot(ex, ez), 1e-3);
        ex *= Math.min(k, 1e3);
        ez *= Math.min(k, 1e3);
        point.x = c.x + ex;
        point.z = c.z + ez;
      }
      this.area.clamp(point);
      if (!hit) break;
    }
    return point;
  }

  walkTo(x, z, stop, item, onArrive) {
    this.target = new THREE.Vector3(x, 0, z);
    this.stop = Math.max(stop, 0.05);
    this.targetItem = item;
    this.onArrive = onArrive || null;
    this.stuck = 0;
    this.closest = Infinity;
    this.lost = 0;
  }

  arrive(item) {
    this.target = null;
    if (item) {
      this.heading = Math.atan2(item.pos.x - this.player.position.x, item.pos.z - this.player.position.z);
      item.run();
    } else if (this.onArrive) {
      const cb = this.onArrive;
      this.onArrive = null;
      cb();
    }
  }

  faceToward(p) {
    this.heading = Math.atan2(p.x - this.player.position.x, p.z - this.player.position.z);
  }

  showMarker(p) {
    this.marker.position.set(p.x, 0.08, p.z);
    this.marker.visible = true;
    const m = this.marker;
    this.tween(0.6, (k) => {
      m.scale.setScalar(0.6 + k * 0.9);
      m.material.opacity = 0.9 * (1 - k);
    }, () => (m.visible = false));
    this.sparkles.emit(p.x, 0.2, p.z, 5, { speed: 0.8, up: 1, life: 0.6, colors: SPARKLE_COLORS });
  }

  // ------------------------------------------------------------ helpers
  burst(pos, n, speed = 1.2, y = 1, colors = SPARKLE_COLORS) {
    this.sparkles.emit(pos.x, (pos.y || 0) + y, pos.z, n, { speed, up: speed, life: 1.0, colors, gravity: 0.5, spread: 0.6 });
  }

  confettiAt(pos, y = 3.2) {
    this.confetti.emit(pos.x, y, pos.z, 120, {
      colors: [0xff5fae, 0xffd23f, 0x6ad7ff, 0xb48cff, 0x7be37a],
      speed: 3, up: 3, life: 3, gravity: 3, spread: 3,
    });
  }

  tween(dur, fn, done) {
    this.tweens.push({ t: 0, dur, fn, done });
  }

  after(sec, fn) {
    this.timers.push({ t: sec, fn });
  }

  // true when the same thing is tapped four times within three seconds: time for a silly reaction
  sillyTap(key) {
    const now = performance.now();
    const rec = (this.tapLog = this.tapLog || {});
    const r = rec[key] && now - rec[key].t < 3000 ? rec[key] : (rec[key] = { n: 0, t: now });
    r.n++;
    r.t = now;
    if (r.n >= 4) {
      r.n = 0;
      return true;
    }
    return false;
  }

  // an item shrinks away as it goes into the bag
  pickUp(obj, rise = 0.9, dur = 0.4) {
    const y0 = obj.position.y;
    const s0 = obj.scale.x;
    this.tween(dur, (k) => {
      obj.position.y = y0 + k * rise;
      obj.scale.setScalar(Math.max(0.001, s0 * (1 - k * k)));
      obj.rotation.y += 0.3;
    }, () => (obj.visible = false));
  }

  // jump an object to a point along an arc (used for pool jumps, flying balloons...)
  hop(obj, to, dur = 0.8, height = 2, done) {
    const pos = obj.position || obj; // an Object3D or a bare position vector
    const from = pos.clone();
    this.tween(dur, (k) => {
      pos.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * height, from.z + (to.z - from.z) * k);
    }, done);
  }

  wobble(obj) {
    const base = obj.rotation.z;
    this.tween(0.5, (k) => (obj.rotation.z = base + Math.sin(k * 20) * 0.35 * (1 - k)), () => (obj.rotation.z = base));
  }

  // ------------------------------------------------------------ frame
  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.world.resize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  cameraOffset() {
    const aspect = this.camera.aspect;
    const { up, back } = this.world.cam;
    const k = (aspect < 1 ? 1 / Math.pow(aspect, 0.55) : 1) * (this.area ? this.area.camScale : 1) * this.camZoom;
    return new THREE.Vector3(0, up * k, back * k);
  }

  snapCamera() {
    this.camZoom = this.camZoomTarget;
    this.camLead.set(0, 0, 0);
    this.camSnap = true;
    this.updateCamera(1);
    this.camPos.copy(this.camera.position);
  }

  updateCamera(dt) {
    this.camZoom += (this.camZoomTarget - this.camZoom) * Math.min(1, dt * 4);
    const title = this.state === 'title';
    const p = this.player.position;
    const cam = this.world.cam;
    let off;
    let lookY;
    let ahead;
    if (title) {
      this.camAngle = Math.sin(this.t * 0.4) * 0.5;
      off = new THREE.Vector3(0, 2.2, 7.5).applyAxisAngle(UP, this.camAngle);
      lookY = 2.7;
      // on a wide screen the little dino stands to the left of the title card
      ahead = new THREE.Vector3(this.camera.aspect > 1.3 ? 1.6 * this.camera.aspect : 0, 0, 0).applyAxisAngle(UP, this.camAngle);
    } else {
      this.camAngle = THREE.MathUtils.euclideanModulo(this.camAngle + Math.PI, Math.PI * 2) - Math.PI;
      this.camAngle *= Math.max(0, 1 - dt * 2.2);
      off = this.cameraOffset().applyAxisAngle(UP, this.camAngle);
      // zoomed in (wardrobe): aim below her so she sits in the top half, above the panel
      const z = THREE.MathUtils.clamp((1 - this.camZoom) / 0.5, 0, 1);
      lookY = cam.lookY * (1 - z) - 0.6 * z + (p.y > 3 ? p.y : 0); // a jump does not shake the camera, a flight is followed
      ahead = new THREE.Vector3(0, 0, -cam.ahead * (1 - z)).applyAxisAngle(UP, this.camAngle);
    }
    // lean gently towards where she walks
    const lead = !title && this.walk > 0.2 && this.camZoomTarget === 1 ? this.walk : 0;
    this.camLead.x += (Math.sin(this.heading) * 1.7 * lead - this.camLead.x) * (1 - Math.exp(-dt * 1.4));
    this.camLead.z += (Math.cos(this.heading) * 1.1 * lead - this.camLead.z) * (1 - Math.exp(-dt * 1.4));
    const look = new THREE.Vector3(p.x + ahead.x + this.camLead.x, lookY, p.z + ahead.z + this.camLead.z);
    if (this.camOverride) {
      this.camPos.lerp(this.camOverride.pos, 1 - Math.exp(-dt * 3));
      if (this.camSnap) this.camLook.copy(this.camOverride.look);
      else this.camLook.lerp(this.camOverride.look, 1 - Math.exp(-dt * 6));
    } else {
      this.camPos.lerp(p.clone().add(off).addScaledVector(this.camLead, 0.6), 1 - Math.exp(-dt * 4));
      if (this.camSnap || title) this.camLook.copy(look);
      else this.camLook.lerp(look, 1 - Math.exp(-dt * 7));
    }
    this.camSnap = false;
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.world.follow(this.camera);
  }

  resolveCollisions() {
    const p = this.player.position;
    this.push = null; // direction of the last obstacle we were pushed away from
    for (const c of this.area.colliders) {
      // circles {x,z,r} or axis-aligned boxes {x,z,hw,hd}
      const nx = c.hw ? Math.max(c.x - c.hw, Math.min(c.x + c.hw, p.x)) : c.x;
      const nz = c.hw ? Math.max(c.z - c.hd, Math.min(c.z + c.hd, p.z)) : c.z;
      const dx = p.x - nx;
      const dz = p.z - nz;
      const d = Math.hypot(dx, dz);
      const min = (c.hw ? 0 : c.r) + PLAYER_R;
      if (d < min && d > 0.0001) {
        p.x = nx + (dx / d) * min;
        p.z = nz + (dz / d) * min;
        this.push = { x: dx / d, z: dz / d };
      } else if (c.hw && d <= 0.0001) {
        // centre inside the box: push out along the shallow axis
        const px = c.hw - Math.abs(p.x - c.x);
        const pz = c.hd - Math.abs(p.z - c.z);
        if (px < pz) p.x = c.x + Math.sign(p.x - c.x || 1) * (c.hw + PLAYER_R);
        else p.z = c.z + Math.sign(p.z - c.z || 1) * (c.hd + PLAYER_R);
      }
    }
    this.area.clamp(p);
  }

  noCloser(d, dt) {
    if (d < this.closest - 0.15) {
      this.closest = d;
      this.lost = 0;
    } else this.lost += dt;
    return this.lost > 1.8;
  }

  updatePlayer(dt) {
    const p = this.player.position;
    const slip = !!(this.area && this.area.slippery);
    let moving = 0;
    const stick = this.input.mag > 0;
    if (stick) {
      // camera-relative: screen-up is away from the camera
      const a = this.camAngle;
      const fwd = -this.input.y;
      const dirx = -Math.sin(a) * fwd + Math.cos(a) * this.input.x;
      const dirz = -Math.cos(a) * fwd - Math.sin(a) * this.input.x;
      const len = Math.hypot(dirx, dirz) || 1;
      const nx = dirx / len;
      const nz = dirz / len;
      const sp = SPEED * this.input.mag;
      this.target = null;
      this.targetItem = null;
      if (slip) {
        this.vel.lerp(new THREE.Vector3(nx * sp, 0, nz * sp), 1 - Math.exp(-dt * 2.2));
        p.x += this.vel.x * dt;
        p.z += this.vel.z * dt;
        this.resolveCollisions();
        if (this.vel.length() > 0.4) this.heading = Math.atan2(this.vel.x, this.vel.z);
      } else {
        const bx = p.x;
        const bz = p.z;
        p.x += nx * sp * dt;
        p.z += nz * sp * dt;
        this.resolveCollisions();
        moving = Math.min(1, Math.hypot(p.x - bx, p.z - bz) / (SPEED * dt));
        this.heading = Math.atan2(nx, nz);
      }
    } else if (this.target) {
      const dx = this.target.x - p.x;
      const dz = this.target.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d <= (slip ? Math.max(this.stop, 0.45) : this.stop)) {
        this.arrive(this.targetItem);
      } else if (this.noCloser(d, dt)) {
        // walking and walking without getting any closer: that will do
        const item = this.targetItem;
        this.target = null;
        if (!item) this.arrive(null);
        else if (d < item.reach + 1.5) this.arrive(item);
      } else if (slip) {
        // on ice: speed builds up and fades slowly, so she glides
        this.vel.lerp(new THREE.Vector3((dx / d) * SPEED, 0, (dz / d) * SPEED), 1 - Math.exp(-dt * 2.2));
        p.x += this.vel.x * dt;
        p.z += this.vel.z * dt;
        this.resolveCollisions();
        this.heading = Math.atan2(this.vel.x, this.vel.z);
      } else {
        const step = Math.min(SPEED * dt, d - this.stop + 0.001);
        const bx = p.x;
        const bz = p.z;
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
        this.resolveCollisions();
        let moved = Math.hypot(p.x - bx, p.z - bz);
        if (moved < step * 0.5 && this.push) {
          // blocked head-on: slide sideways along the obstacle, toward whichever side gets us to the target
          let tx = -this.push.z;
          let tz = this.push.x;
          if (tx * dx + tz * dz < 0) {
            tx = -tx;
            tz = -tz;
          }
          p.x += tx * SPEED * dt * 0.9;
          p.z += tz * SPEED * dt * 0.9;
          this.resolveCollisions();
          moved = Math.hypot(p.x - bx, p.z - bz);
        }
        moving = Math.min(1, moved / (SPEED * dt));
        this.heading = Math.atan2(dx, dz);
        this.stuck = moved < step * 0.3 ? this.stuck + dt : 0;
        if (this.stuck > 0.5) {
          const item = this.targetItem;
          const near = item && Math.hypot(item.pos.x - p.x, item.pos.z - p.z) < item.reach + 1.5;
          this.target = null;
          if (near || !item) this.arrive(item);
        }
      }
    }
    if (slip) {
      if (!this.target && !stick) {
        this.vel.multiplyScalar(Math.exp(-dt * 1.6));
        p.x += this.vel.x * dt;
        p.z += this.vel.z * dt;
        this.resolveCollisions();
        if (this.vel.length() > 0.4) this.heading = Math.atan2(this.vel.x, this.vel.z);
      }
      moving = Math.min(1, this.vel.length() / SPEED);
    }
    this.walk += (moving - this.walk) * Math.min(1, dt * 10);
    let diff = this.heading - this.player.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.player.rotation.y += diff * Math.min(1, dt * 12);
    this.player.userData.animate(dt, this.walk, this.t);
  }

  updateFollowers() {
    const p = this.player.position;
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    this.followers.forEach((c, i) => {
      const side = i % 2 ? 1 : -1;
      const back = 1.9 + i * 0.9;
      const tx = p.x - fx * back + fz * side * 0.9;
      const tz = p.z - fz * back - fx * side * 0.9;
      const d = Math.hypot(tx - c.root.position.x, tz - c.root.position.z);
      if (d > 0.7) {
        c.speed = Math.min(5.4, 2.2 + d * 0.9);
        c.dest = c.dest || new THREE.Vector3();
        c.dest.set(tx, 0, tz);
      } else if (c.dest) {
        c.dest = null;
        c.play('idle');
        c.heading = Math.atan2(p.x - c.root.position.x, p.z - c.root.position.z);
      }
    });
  }

  // the pet trots along behind-left of the little dino whenever the game is in free play
  updatePet() {
    const c = this.pet;
    if (!c || this.state !== 'play') return;
    const p = this.player.position;
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    let tx = p.x - fx * 1.5 - fz * 0.9;
    let tz = p.z - fz * 1.5 + fx * 0.9;
    // never stand in the pool or inside a box obstacle
    for (const o of this.area.colliders) {
      if (!o.hw) continue;
      if (Math.abs(tx - o.x) < o.hw + 0.5 && Math.abs(tz - o.z) < o.hd + 0.5) {
        tz = o.z + o.hd + 0.7;
      }
    }
    const d = Math.hypot(tx - c.root.position.x, tz - c.root.position.z);
    if (d > 0.8) {
      c.speed = Math.min(5.4, 2.2 + d * 0.9);
      c.dest = c.dest || new THREE.Vector3();
      c.dest.set(tx, 0, tz);
    } else if (c.dest) {
      c.dest = null;
      c.play('idle');
      c.heading = Math.atan2(p.x - c.root.position.x, p.z - c.root.position.z);
    }
  }

  updateHints(dt) {
    if (this.hintSpots && this.state === 'play') {
      this.sparkleClock = (this.sparkleClock || 0) - dt;
      if (this.sparkleClock <= 0) {
        this.sparkleClock = 0.25;
        const spots = this.hintSpots();
        if (spots.length) {
          const s = spots[(Math.random() * spots.length) | 0];
          this.sparkles.emit(s.x, s.y, s.z, 2, { speed: 0.3, up: 0.8, life: 0.9, colors: SPARKLE_COLORS });
        }
      }
    }
    if (this.state === 'play' && this.step) {
      this.idle += dt;
      if (this.idle > 14) {
        this.idle = 0;
        say(this.step.hint);
      }
    }
    if (this.arrowTarget && this.arrow.visible) {
      const { pos, y } = this.arrowTarget;
      this.arrow.position.set(pos.x, y + Math.sin(this.t * 4) * 0.25, pos.z);
      this.arrow.rotation.y = this.t * 2;
    }
    const beam = this.area && this.area.beam;
    if (beam && beam.parent.visible) beam.material.opacity = 0.22 + Math.sin(this.t * 3) * 0.08;
  }

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (!this.area) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const due = [];
    this.timers = this.timers.filter((tm) => {
      tm.t -= dt;
      if (tm.t <= 0) {
        due.push(tm.fn);
        return false;
      }
      return true;
    });
    due.forEach((fn) => fn());

    for (const tw of this.tweens.slice()) {
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) {
        this.tweens = this.tweens.filter((x) => x !== tw);
        tw.done && tw.done();
      }
    }

    if (this.state !== 'play') {
      if (this.input.mag) {
        this.input.mag = 0;
        ui.hideStick();
      }
      if (this.ptr && !this.ptr.mini) this.ptr = null;
    }
    if (this.ptr && this.ptr.mini && this.state !== 'minigame') this.ptr = null;
    this.toys.update(dt);
    this.updatePlayer(dt);
    this.updateFollowers();
    this.updatePet();
    this.area.update(dt, this.t);
    for (const c of this.critters) c.update(dt, this.area.clamp);
    if (this.day && this.day.update) this.day.update(this, dt, this.t);
    this.updateHints(dt);
    this.sparkles.update(dt);
    this.hearts.update(dt);
    this.confetti.update(dt);

    for (const it of this.items) {
      if (it.track) {
        it.pos.set(it.track.position.x, 0, it.track.position.z);
        it.hit.position.set(it.track.position.x, it.hitY, it.track.position.z);
      }
    }

    this.world.update(this, dt);
    this.updateCamera(dt);
    this.updateBubbles();
    this.updateEdgeArrow();
    this.toys.pose(dt);
    this.renderer.render(this.scene, this.camera);
    this.toys.unpose();
  }

  start() {
    const timer = new THREE.Timer();
    let last = 0;
    this.renderer.setAnimationLoop((ts) => {
      if (ts - last < 1000 / 60 - 3) return; // new tablets ask for 120 pictures a second: 60 are enough and save the battery
      last = ts;
      timer.update(ts);
      this.update(timer.getDelta());
    });
  }
}
