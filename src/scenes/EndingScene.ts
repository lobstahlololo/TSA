/**
 * EndingScene — the last screen of the story.
 * Owns: showing an ending's text, and starting a new run.
 * Does not own: which ending happened (sim.ts) or its wording (data/story.ts).
 *
 * The text is data. Discovery changes it: clues add lines, so the ending a
 * player reads is the one their run earned.
 *
 * Look: the same space as the title screen, so the story closes where it opened.
 */

import Phaser from 'phaser';
import { HUD, SPACE } from '../art/palette';
import { FONT, heading, label, panel, planetArc, starfield } from '../art/ui';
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

    const g = this.add.graphics().setDepth(0);
    g.fillStyle(SPACE.voidDeep, 1);
    g.fillRect(0, 0, 1280, 720);
    starfield(g, 1280, 720, 120, 41);
    planetArc(g, trueEnding ? 640 : 980, trueEnding ? 1030 : 1120, 620, 720, 4);

    panel(this.add.graphics().setDepth(1), 140, 84, 1000, 552, { fillAlpha: 0.9 });

    heading(this, 640, 118, ending.kicker, { size: 12, color: HUD.faint, spacing: 6 })
      .setOrigin(0.5, 0)
      .setDepth(2);
    label(this, 640, 146, ending.title.toUpperCase(), {
      size: 40,
      color: trueEnding ? HUD.mint : HUD.warn,
      spacing: 10,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    const rule = this.add.graphics().setDepth(2);
    rule.fillStyle(trueEnding ? HUD.mint : HUD.warn, 0.6);
    rule.fillRect(240, 232, 800, 1);

    this.add
      .text(220, 268, ending.lines.join('\n\n'), {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#dfe6f7',
        wordWrap: { width: 840 },
        lineSpacing: 8,
        letterSpacing: 1,
      })
      .setDepth(2);

    const footer = this.add.graphics().setDepth(2);
    footer.lineStyle(1, HUD.accent, 0.2);
    footer.lineBetween(200, 592, 1080, 592);

    label(this, 640, 596, 'R  begin again        ESC  title screen', {
      size: 12,
      color: HUD.dim,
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
