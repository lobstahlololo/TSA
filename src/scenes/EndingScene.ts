/**
 * EndingScene — the last screen of the story.
 * Owns: showing an ending's text, and starting a new run.
 * Does not own: which ending happened (sim.ts) or its wording (data/story.ts).
 *
 * The text is data. Discovery changes it: clues add lines, so the ending a
 * player reads is the one their run earned.
 *
 * Look: deep space behind a lit card, with the planet below. The good ending adds
 * gold to the rim of the world, so the last picture carries the mood.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { FONT, glow, heading, label, panel, planetArc, starfield } from '../art/ui';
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

    // Deep space, so the story ends where it began. The true ending lights the
    // rim of the planet gold instead of cold blue.
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0x03040a, 1);
    g.fillRect(0, 0, 1280, 720);
    glow(g, trueEnding ? 320 : 980, 120, 380, trueEnding ? 0x2a2258 : 0x141a33, 0.5, 22);
    glow(g, 760, 260, 340, 0x10313f, 0.36, 22);
    glow(g, trueEnding ? 980 : 320, 700, 340, trueEnding ? 0x4a3a1a : 0x14233f, 0.28, 22);
    starfield(g, 1280, 720, trueEnding ? 160 : 90, trueEnding ? 21 : 5);
    // A world below the card: cool blue for the escape, gold for the true end.
    planetArc(g, trueEnding ? 1180 : 100, 1080, 440, 720, 4, trueEnding ? UI.sunny : UI.coral);

    panel(this.add.graphics().setDepth(1), 140, 84, 1000, 552, {
      fillAlpha: 1,
      cut: 20,
      ticks: true,
    });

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
        color: '#e9f4ff',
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
