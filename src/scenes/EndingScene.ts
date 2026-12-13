/**
 * EndingScene — the last screen of the story.
 * Owns: showing an ending's text, and starting a new run.
 * Does not own: which ending happened (sim.ts) or its wording (data/story.ts).
 *
 * The text is data. Discovery changes it: clues add lines, so the ending a
 * player reads is the one their run earned.
 */

import Phaser from 'phaser';
import { createProfile } from '../core/profile';
import { endingText } from '../data/story';
import { clearSave } from '../systems/saveStore';
import { session } from '../systems/session';

const MONO = 'monospace';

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

    this.add.rectangle(0, 0, 1280, 720, 0x03070d, 1).setOrigin(0, 0).setDepth(0);
    const g = this.add.graphics().setDepth(1);
    g.lineStyle(1, 0x25506b, 0.8);
    g.lineBetween(120, 196, 1160, 196);

    this.add
      .text(640, 132, ending.kicker, { fontFamily: MONO, fontSize: '13px', color: '#4f7f9c' })
      .setOrigin(0.5, 0.5)
      .setDepth(2);
    this.add
      .text(640, 164, ending.title, {
        fontFamily: MONO,
        fontSize: '34px',
        color: id === 'preserve' ? '#8ff2c8' : '#ffd166',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.add
      .text(200, 228, ending.lines.join('\n\n'), {
        fontFamily: MONO,
        fontSize: '16px',
        color: '#d8f7ff',
        wordWrap: { width: 880 },
        lineSpacing: 6,
      })
      .setDepth(2);

    this.add
      .text(640, 668, 'R  begin again        ESC  title screen', {
        fontFamily: MONO,
        fontSize: '13px',
        color: '#4f7f9c',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-ESC', () => this.toTitle());

    this.cameras.main.fadeIn(600, 3, 7, 13);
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
