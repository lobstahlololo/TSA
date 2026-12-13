/**
 * TitleScene — the front door: the game's name, its one rule, its controls, and one key to start.
 * Owns: presenting the game, and starting a fresh run.
 * Does not own: rules (core/), content (data/), or the HUD (UIScene).
 *
 * The game returns here from the pause screen and from the ending screen, so it
 * opens and closes the same way. Nothing carries over: a run always starts clean.
 */

import Phaser from 'phaser';
import { profileFromSave, type SaveData } from '../core/save';
import { CONTROL_HINTS } from '../data/keymap';
import { FIRST_LEVEL, levelById } from '../data/levels';
import { clearSave, readSave } from '../systems/saveStore';
import { session } from '../systems/session';

const MONO = 'monospace';
const VIEW_W = 1280;

export class TitleScene extends Phaser.Scene {
  private started = false;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    this.started = false;
    // A return from the story can leave scenes behind. Clear them before we draw.
    for (const key of [
      'LevelScene',
      'UIScene',
      'PauseScene',
      'DialogueScene',
      'CharacterScene',
      'EndingScene',
    ]) {
      this.scene.stop(key);
    }

    this.drawBackdrop();
    this.drawText();
    this.drawControls();

    const loaded = readSave();
    const save = loaded.status === 'ok' ? loaded.save : null;
    let note = 'the first room teaches the whole mechanic';
    if (save) {
      const level = levelById(save.levelId);
      note = `continue   level ${level?.number ?? 1} · ${(level?.name ?? 'deck').toUpperCase()}`;
    } else if (loaded.status === 'unreadable') {
      // A save we cannot read is dropped, and the screen says so plainly.
      clearSave();
      note = `${loaded.reason} A new run starts now.`;
    }

    this.add
      .text(640, 564, note, {
        fontFamily: MONO,
        fontSize: '14px',
        color: save ? '#8ff2c8' : loaded.status === 'unreadable' ? '#ffb4a2' : '#5f8aa5',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.add
      .text(640, 604, save ? '[E]  continue        [N]  new run' : '[E]  or  [ENTER]     begin', {
        fontFamily: MONO,
        fontSize: '16px',
        color: '#8ff2c8',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);
    const go = this.add
      .text(640, 632, save ? 'a new run clears the saved game' : 'progress saves when you enter a room', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#5f8aa5',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);
    this.tweens.add({ targets: go, alpha: 0.55, duration: 1600, yoyo: true, repeat: -1 });

    for (const key of ['keydown-E', 'keydown-ENTER', 'keydown-SPACE']) {
      this.input.keyboard?.on(key, () => this.begin(save));
    }
    this.input.keyboard?.on('keydown-N', () => this.begin(null));

    this.cameras.main.fadeIn(400, 3, 7, 13);

    if (import.meta.env.DEV) {
      window.__HOLO_TITLE__ = { scene: this };
    }
  }

  /**
   * Starts a run. With a save it resumes that deck and room; without one it starts
   * level 1 from nothing. A new run over an old save clears the file first.
   */
  private begin(save: SaveData | null): void {
    if (this.started) return;
    this.started = true;
    session.sim = null;
    session.savedTick = null;
    session.profile = save ? profileFromSave(save) : null;
    if (!save) clearSave();
    if (import.meta.env.DEV) delete window.__HOLO_TITLE__;
    const start = save
      ? { levelId: save.levelId, roomId: save.roomId }
      : { levelId: FIRST_LEVEL.id };
    this.cameras.main.fadeOut(320, 3, 7, 13);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('LevelScene', start);
    });
  }

  // ---------------------------------------------------------------- drawing

  private drawBackdrop(): void {
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0x03070d, 1);
    g.fillRect(0, 0, VIEW_W, 720);

    // A dark deck seen from above: faint tiles, then a lit band behind the title.
    g.lineStyle(1, 0x122232, 0.8);
    for (let x = 0; x <= VIEW_W; x += 40) g.lineBetween(x, 0, x, 720);
    for (let y = 0; y <= 720; y += 40) g.lineBetween(0, y, VIEW_W, y);

    g.fillStyle(0x0a1a26, 0.85);
    g.fillRect(0, 96, VIEW_W, 552);

    // One projected body, standing where the title is not: the game's shape in one line.
    g.fillStyle(0x6fe3ff, 0.1);
    g.fillRoundedRect(1000, 210, 116, 150, 26);
    g.lineStyle(1.5, 0x6fe3ff, 0.35);
    g.strokeRoundedRect(1000, 210, 116, 150, 26);
    g.lineStyle(1, 0x9df2ff, 0.18);
    for (let y = 220; y < 356; y += 8) g.lineBetween(1006, y, 1110, y);

    g.lineStyle(1, 0x25506b, 0.9);
    g.lineBetween(96, 214, 1184, 214);
    g.lineBetween(96, 380, 1184, 380);
  }

  private drawText(): void {
    this.add
      .text(96, 66, 'DEEP SPACE  ·  HOLOGRAM PUZZLE STORY  ·  E FOR EVERYONE', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#4f7f9c',
      })
      .setDepth(2);

    this.add
      .text(96, 104, 'HOLO DECK', { fontFamily: MONO, fontSize: '56px', color: '#d8f7ff' })
      .setDepth(2);
    this.add
      .text(96, 182, 'one body, one camera, and the copies you leave behind', {
        fontFamily: MONO,
        fontSize: '15px',
        color: '#6fe3ff',
      })
      .setDepth(2);

    const premise = [
      'Your courier pod is down on a settled world, far from the lane.',
      'In the dunes lies an Earth ship. Its crew went quiet forty years ago.',
      'You have a camera that records you, and plays you back.',
    ];
    this.add
      .text(96, 236, premise.join('\n'), {
        fontFamily: MONO,
        fontSize: '15px',
        color: '#bfe9ff',
        lineSpacing: 10,
      })
      .setDepth(2);

    this.add
      .text(96, 320, 'A recording repeats. You do not.', {
        fontFamily: MONO,
        fontSize: '15px',
        color: '#8ff2c8',
      })
      .setDepth(2);

    this.add
      .text(640, 690, 'PHASER 3  ·  THREE LEVELS  ·  TEN PUZZLES  ·  TWO ENDINGS  ·  NO COMBAT', {
        fontFamily: MONO,
        fontSize: '11px',
        color: '#3f657e',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);
  }

  private drawControls(): void {
    this.add
      .text(96, 406, 'CONTROLS', { fontFamily: MONO, fontSize: '12px', color: '#4f7f9c' })
      .setDepth(2);

    const half = Math.ceil(CONTROL_HINTS.length / 2);
    CONTROL_HINTS.forEach((hint, index) => {
      const column = index < half ? 0 : 1;
      const row = column === 0 ? index : index - half;
      const x = 96 + column * 520;
      const y = 436 + row * 26;
      this.add
        .text(x, y, hint.keys.padEnd(16, ' '), {
          fontFamily: MONO,
          fontSize: '13px',
          color: '#bfe9ff',
        })
        .setDepth(2);
      this.add
        .text(x + 170, y, hint.text, { fontFamily: MONO, fontSize: '13px', color: '#6f93ab' })
        .setDepth(2);
    });

    this.add
      .text(96, 546, 'ESC pauses. From the pause screen, Q returns here.', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#4f7f9c',
      })
      .setDepth(2);
  }
}
