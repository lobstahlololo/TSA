/**
 * EndingScene — the last screen of the story.
 * Owns: showing an ending's text, and starting a new run.
 * Does not own: which ending happened (sim.ts) or its wording (data/story.ts).
 *
 * The text is data. Discovery changes it: clues add lines, so the ending a
 * player reads is the one their run earned.
 *
 * Look: a sunset sky behind a paper card, so the story closes on a warm picture.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { FONT, heading, label, panel } from '../art/ui';
import { createProfile } from '../core/profile';
import { endingText } from '../data/story';
import { clearSave } from '../systems/saveStore';
import { session } from '../systems/session';

export class EndingScene extends Phaser.Scene {
  constructor() {
    super('EndingScene');
  }

  create(): void {
    const sim = session.sim;
    const profile = sim?.state.profile ?? session.profile;
    const id = sim?.state.ending;
    if (!profile || !id) {
      this.scene.stop();
      return;
    }
    // The story is over: there is nothing left to continue.
    clearSave();
    const ending = endingText(profile, id);
    const trueEnding = id === 'preserve';

    // A sunset sky, so the story closes on a warm picture.
    const g = this.add.graphics().setDepth(0);
    const sky = trueEnding ? [0x4c6fa8, 0x7f7fb5, 0xd79b8a, 0xffc08a] : [0x39405e, 0x6b5570, 0xb8766c, 0xe0a06f];
    sky.forEach((color, i) => {
      g.fillStyle(color, 1);
      g.fillRect(0, 180 * i, 1280, 181);
    });
    g.fillStyle(0xfff0c0, 0.35);
    g.fillCircle(trueEnding ? 640 : 980, 470, 120);
    g.fillStyle(0xffd98a, 1);
    g.fillCircle(trueEnding ? 640 : 980, 470, 78);
    for (let i = 0; i < 6; i++) {
      g.fillStyle(i % 2 === 0 ? 0x2f5a4a : 0x24483b, 1);
      g.fillCircle(100 + i * 250, 640, 180);
    }
    g.fillStyle(0x1e3b31, 1);
    g.fillRect(0, 700, 1280, 20);

    panel(this.add.graphics().setDepth(1), 140, 84, 1000, 552, { fillAlpha: 1 });

    heading(this, 640, 118, ending.kicker, { size: 12, color: UI.heading, spacing: 6 })
      .setOrigin(0.5, 0)
      .setDepth(2);
    label(this, 640, 146, ending.title.toUpperCase(), {
      size: 40,
      color: trueEnding ? UI.mintDeep : UI.coral,
      spacing: 10,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    const rule = this.add.graphics().setDepth(2);
    rule.fillStyle(trueEnding ? UI.mint : UI.sunny, 0.8);
    rule.fillRoundedRect(240, 232, 800, 4, 2);

    this.add
      .text(220, 268, ending.lines.join('\n\n'), {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#4a3520',
        wordWrap: { width: 840 },
        lineSpacing: 8,
        letterSpacing: 1,
      })
      .setDepth(2);

    const footer = this.add.graphics().setDepth(2);
    footer.lineStyle(1, UI.heading, 0.2);
    footer.lineBetween(200, 592, 1080, 592);

    label(this, 640, 596, 'R  begin again        ESC  title screen', {
      size: 12,
      color: UI.inkSoft,
      spacing: 3,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-ESC', () => this.toTitle());

    this.cameras.main.fadeIn(600, 5, 6, 15);
  }

  /** A new run starts from level 1 with a fresh profile. Nothing carries over. */
  private restart(): void {
    this.scene.stop('UIScene');
    this.scene.stop('LevelScene');
    session.sim = null;
    session.profile = createProfile();
    this.scene.start('LevelScene', { levelId: 'level-01' });
  }

  /** The other way out: back to the front door, with the run dropped. */
  private toTitle(): void {
    this.scene.stop('UIScene');
    this.scene.stop('LevelScene');
    session.sim = null;
    session.profile = null;
    this.scene.start('TitleScene');
  }
}
