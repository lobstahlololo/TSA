/**
 * TitleScene — the front door: the game's name, its one rule, its controls, and one key to start.
 * Owns: presenting the game, and starting a fresh run.
 * Does not own: rules (core/), content (data/), or the HUD (UIScene).
 *
 * The game returns here from the pause screen and from the ending screen, so it
 * opens and closes the same way. Nothing carries over: a run always starts clean.
 *
 * Look: a planet seen from orbit, a star field, one bright action bar, and hairline
 * panels. Same language as the HUD: deep navy, one cyan, wide letter spacing.
 */

import Phaser from 'phaser';
import { HUD, SPACE } from '../art/palette';
import { brightBar, heading, label, panel, planetArc, starfield } from '../art/ui';
import { profileFromSave, type SaveData } from '../core/save';
import { CONTROL_HINTS } from '../data/keymap';
import { FIRST_LEVEL, levelById } from '../data/levels';
import { clearSave, readSave } from '../systems/saveStore';
import { session } from '../systems/session';

const VIEW_W = 1280;
const VIEW_H = 720;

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

    const loaded = readSave();
    const save = loaded.status === 'ok' ? loaded.save : null;

    this.drawBackdrop();
    this.drawTitle();
    this.drawActions(save, loaded);
    this.drawControls();

    for (const key of ['keydown-E', 'keydown-ENTER', 'keydown-SPACE']) {
      this.input.keyboard?.on(key, () => this.begin(save));
    }
    this.input.keyboard?.on('keydown-N', () => this.begin(null));

    this.cameras.main.fadeIn(400, 5, 6, 15);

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
    this.cameras.main.fadeOut(320, 5, 6, 15);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('LevelScene', start);
    });
  }

  // ---------------------------------------------------------------- drawing

  private drawBackdrop(): void {
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(SPACE.voidDeep, 1);
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    starfield(g, VIEW_W, VIEW_H, 150, 7);

    // The world below: a pixel planet, one atmosphere line, city lights on the night side.
    planetArc(g, 950, 1250, 660, VIEW_H, 4);

    // A moon, up right, with three craters. Small on purpose: the planet is the landmark.
    this.drawMoon(g, 1132, 132, 26);

    // Top rule with the entry line, and a quiet corner label.
    g.lineStyle(1, HUD.accent, 0.3);
    g.lineBetween(96, 58, 1184, 58);
    g.lineStyle(1, HUD.accent, 0.12);
    g.lineBetween(96, 662, 1184, 662);
  }

  private drawMoon(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number): void {
    g.fillStyle(SPACE.atmosphere, 0.14);
    g.fillCircle(cx, cy, r + 3);
    g.fillStyle(0xd9d4e6, 1);
    g.fillCircle(cx, cy, r);
    // Terminator: the right side falls into shade, so the moon has one direction of light.
    g.fillStyle(0x9e97b8, 1);
    g.fillCircle(cx + 6, cy, r - 2);
    g.fillStyle(0x8c85a8, 1);
    g.fillCircle(cx - 8, cy + 7, 5);
    g.fillCircle(cx + 1, cy - 9, 3);
    g.fillCircle(cx + 4, cy + 14, 4);
    g.fillStyle(0xe8e4f4, 1);
    g.fillCircle(cx - 12, cy - 6, 3);
  }

  private drawTitle(): void {
    label(this, 96, 40, 'DEEP SPACE   ·   HOLOGRAM PUZZLE STORY   ·   E FOR EVERYONE', {
      size: 12,
      color: HUD.faint,
      spacing: 4,
    }).setDepth(2);
    label(this, 1184, 40, '2027 TSA   VIDEO GAME DESIGN', {
      size: 12,
      color: HUD.faint,
      spacing: 4,
    })
      .setOrigin(1, 0)
      .setDepth(2);

    // Chunky title: a dark bevel under a bright face, both on the pixel grid.
    const titleStyle = { size: 62, spacing: 14 } as const;
    label(this, 646, 92, 'HOLO DECK', { ...titleStyle, color: 0x0d1a33 })
      .setOrigin(0.5, 0)
      .setDepth(2);
    const face = label(this, 640, 86, 'HOLO DECK', { ...titleStyle, color: HUD.ink }).setOrigin(0.5, 0).setDepth(3);
    face.setShadow(2, 3, '#122a4a', 0, false, true);
    const glint = this.add.graphics().setDepth(4);
    glint.fillStyle(HUD.accent, 0.85);
    glint.fillRect(412, 218, 96, 2);
    glint.fillStyle(HUD.accent, 0.35);
    glint.fillRect(516, 218, 352, 2);

    label(this, 640, 236, 'one body, one camera, and the copies you leave behind', {
      size: 15,
      color: HUD.accent,
      spacing: 2,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    const premise = [
      'Your courier pod is down on a settled world, far from the lane.',
      'In the dunes lies an Earth ship. Its crew went quiet forty years ago.',
      'You have a camera that records you, and plays you back.',
    ];
    label(this, 640, 268, premise.join('\n'), {
      size: 14,
      color: HUD.dim,
      align: 'center',
      lineSpacing: 9,
      spacing: 1,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    label(this, 640, 344, 'A recording repeats.  You do not.', {
      size: 16,
      color: HUD.mint,
      spacing: 3,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);
  }

  private drawActions(save: SaveData | null, loaded: ReturnType<typeof readSave>): void {
    const g = this.add.graphics().setDepth(1);
    panel(g, 356, 388, 568, 158, { fillAlpha: 0.97 });

    const level = save ? levelById(save.levelId) : null;
    heading(this, 380, 404, save ? 'saved run' : 'no saved run', {
      color: save ? HUD.mint : HUD.faint,
      size: 11,
      spacing: 5,
    }).setDepth(2);

    brightBar(g, 380, 430, 520, 46);
    label(this, 640, 453, save ? '[E]   continue' : '[E]  or  [ENTER]     begin', {
      size: 18,
      color: HUD.panel,
      spacing: 4,
      align: 'center',
    })
      .setOrigin(0.5, 0.5)
      .setDepth(3);

    // The plain facts under the bar: where a run resumes, or how saving works.
    let note = 'the first room teaches the whole mechanic';
    let noteColor: number = HUD.faint;
    if (save) {
      note = `continue   level ${level?.number ?? 1} · ${(level?.name ?? 'deck').toUpperCase()}`;
      noteColor = HUD.ink;
    } else if (loaded.status === 'unreadable') {
      // A save we cannot read is dropped, and the screen says so plainly.
      clearSave();
      note = `${loaded.reason} A new run starts now.`;
      noteColor = HUD.danger;
    }
    label(this, 640, 492, note, { size: 13, color: noteColor, spacing: 2, align: 'center' })
      .setOrigin(0.5, 0)
      .setDepth(2);

    label(this, 640, 516, save ? '[N]   new run' : 'progress saves when you enter a room', {
      size: 12,
      color: HUD.dim,
      spacing: 3,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    const go = label(this, 640, 556, save ? 'a new run clears the saved game' : '', {
      size: 11,
      color: HUD.faint,
      spacing: 2,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);
    if (go.text) this.tweens.add({ targets: go, alpha: 0.45, duration: 1600, yoyo: true, repeat: -1 });
  }

  private drawControls(): void {
    // The controls sit on the planet, so they get their own dark plate to stay legible.
    panel(this.add.graphics().setDepth(1), 96, 552, 1088, 96, { fillAlpha: 0.92, ticks: false });

    heading(this, 116, 562, 'controls  ·  esc pauses, then q returns here', {
      size: 10,
      color: HUD.faint,
      spacing: 4,
    }).setDepth(2);

    const half = Math.ceil(CONTROL_HINTS.length / 2);
    CONTROL_HINTS.forEach((hint, index) => {
      const column = index < half ? 0 : 1;
      const row = column === 0 ? index : index - half;
      const x = 116 + column * 540;
      const y = 586 + row * 17;
      label(this, x, y, hint.keys, { size: 12, color: HUD.ink, spacing: 2 }).setDepth(2);
      label(this, x + 156, y, hint.text, { size: 12, color: HUD.dim, spacing: 1 }).setDepth(2);
    });

    // Footer sits on open space, left of the planet, so it never fights the art.
    label(this, 96, 656, 'V0.1.0   ·   THREE LEVELS   ·   TEN PUZZLES   ·   TWO ENDINGS   ·   NO COMBAT', {
      size: 10,
      color: HUD.faint,
      spacing: 3,
    }).setDepth(2);
  }
}
