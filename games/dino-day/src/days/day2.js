// Day 2 · Wake-up Day: pick a colour and a hat, wake the sleepy friends, parade out into the sunshine.
import * as THREE from 'three';
import { sfx } from '../audio.js';
import { say } from '../speech.js';
import { t } from '../i18n.js';
import { oops, greet, ring } from './party.js';

export default {
  id: 2,
  name: t('d2.name'),
  sticker: '🎩',
  area: 'cave',
  intro: t('d2.intro'),
  steps: [
    { id: 'look', icon: '🎨', count: 1, hint: t('d2.h.look') },
    { id: 'wake', icon: '💤', count: 3, hint: t('d2.h.wake') },
    { id: 'door', icon: '🌅', count: 1, hint: t('d2.h.door') },
  ],

  start(game) {
    const a = game.area;

    // the colour puddle
    this.puddle = game.addItem({
      pos: a.wardrobePos, hitRadius: 1.8, hitY: 0.3, reach: 2.4,
      run: () =>
        game.openWardrobe(() => {
          this.puddle.enabled = false;
          game.setArrow(null);
          sfx.chime();
          say(t('d2.looks'));
          game.addProgress('look');
        }),
    });
    game.setArrow(a.wardrobePos, 2.8);

    // sleepy friends
    a.sleepers.forEach((c) => {
      const bubble = game.addBubble(c.root, '💤', c.height + 0.5);
      const item = game.addItem({
        track: c.root, hitRadius: 1.1, reach: 2.6, hitY: 0.8,
        run: () => {
          item.enabled = false;
          bubble.remove();
          sfx.boing();
          c.root.position.y = 0;
          c.play('idle');
          c.gesture('stretch', 1.1);
          game.after(1.0, () => greet(game, c));
          game.hearts.emit(c.root.position.x, 1.6, c.root.position.z, 8, { speed: 0.6, up: 1.4, life: 1.6, colors: [0xff5fae, 0xff8fc7] });
          say(t('d2.greet.' + c.name));
          game.after(1.8, () => {
            c.play('idle');
            game.addFollower(c);
          });
          game.addProgress('wake');
        },
      });
    });

    // the way out
    this.door = game.addItem({
      pos: a.doorPos, hitRadius: 2.4, hitY: 1.5, reach: 2.0,
      run: () => {
        if (!game.step || game.step.id !== 'door') {
          say(t('d2.notYet'));
          oops(game);
          return;
        }
        this.parade(game);
      },
    });
  },

  onStep(game, id) {
    if (id === 'door') game.setArrow(game.area.doorPos, 4.2);
  },

  parade(game) {
    game.state = 'party';
    game.target = null;
    game.setArrow(null);
    game.advanceStepSilent();
    sfx.chime();
    game.fadeTo(() => {
      const friends = game.followers.slice();
      game.loadArea('meadow', { keep: friends, followers: true });
      friends.forEach((c, i) => c.root.position.set(-2 + i * 2, 0, 8));
      game.player.userData.cheering = true;
      say(t('d2.parade'));
      sfx.fanfare();
      game.after(0.8, () => {
        game.confettiAt({ x: 0, z: 5 }, 4);
        // the parade goes round the sunny meadow, she walks along
        ring(game, friends, { x: 0, z: 4 }, { r: 3.2, dur: 5.2, me: true, mode: 'marching' });
        for (let i = 0; i < 10; i++) game.after(i * 0.5, () => sfx.scale(i % 8));
      });
      game.after(6.5, () => {
        game.player.userData.cheering = false;
        game.finishDay(t('d2.end'));
      });
    });
  },
};
