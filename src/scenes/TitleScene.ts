/**
 * TitleScene — the front door: the game's name, its one rule, its controls, and one key to start.
 * Owns: presenting the game, and starting a fresh run.
 * Does not own: rules (core/), content (data/), or the HUD (UIScene).
 *
 * The game returns here from the pause screen and from the ending screen, so it
 * opens and closes the same way. Nothing carries over: a run always starts clean.
 *
 * Look: a bright morning sky, green hills, one sunny button, and paper cards.
 * Friendly first: a young player should know where to start without reading much.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { brightBar, cloud, heading, label, panel } from '../art/ui';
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
    // A bright morning sky: four flat bands, no gradient.
    const sky = [0x5cb9e8, 0x79cbf0, 0x9adcf7, 0xc4ecfb];
    sky.forEach((color, i) => {
      g.fillStyle(color, 1);
      g.fillRect(0, (VIEW_H / 4) * i, VIEW_W, VIEW_H / 4 + 1);
    });

    // Sun, up right: one warm disc and a soft ring around it.
    g.fillStyle(0xffe9a8, 0.4);
    g.fillCircle(1150, 168, 74);
    g.fillStyle(0xffd766, 1);
    g.fillCircle(1150, 168, 52);
    g.fillStyle(0xfff4c8, 1);
    g.fillCircle(1134, 152, 22);

    cloud(g, 190, 116, 1.2);
    cloud(g, 540, 74, 0.85);
    cloud(g, 880, 168, 1.05);
    cloud(g, 1160, 322, 0.7);

    // Hills: a far row, then a near row, each with a flat top and round shoulders.
    g.fillStyle(0x8ecb6a, 1);
    for (let i = 0; i < 6; i++) g.fillCircle(70 + i * 250, 610, 200);
    g.fillRect(0, 610, VIEW_W, 110);
    g.fillStyle(0x6cb554, 1);
    for (let i = 0; i < 6; i++) g.fillCircle(10 + i * 270, 706, 170);
    g.fillRect(0, 706, VIEW_W, 14);

    // A few trees on the far hill, so the ground has a scale.
    this.drawTree(g, 96, 596);
    this.drawTree(g, 1190, 604);
    this.drawTree(g, 300, 620);

    // Tufts along the near hill.
    g.fillStyle(0x88cf6a, 1);
    for (let x = 20; x < VIEW_W; x += 46) {
      g.fillRect(x, 682 - ((x / 46) % 3) * 4, 9, 4);
    }
  }

  private drawTree(g: Phaser.GameObjects.Graphics, cx: number, cy: number): void {
    g.fillStyle(0x6b4423, 1);
    g.fillRect(cx - 6, cy, 12, 46);
    g.fillStyle(0x2f7a3f, 1);
    g.fillCircle(cx, cy - 12, 38);
    g.fillStyle(0x3f9a4c, 1);
    g.fillCircle(cx - 6, cy - 22, 30);
    g.fillStyle(0x6cc25a, 1);
    g.fillCircle(cx - 14, cy - 32, 14);
  }

  private drawTitle(): void {
    label(this, 96, 40, 'DEEP SPACE   ·   HOLOGRAM PUZZLE STORY   ·   E FOR EVERYONE', {
      size: 12,
      color: UI.inkSoft,
      spacing: 4,
    }).setDepth(2);
    label(this, 1184, 40, '2027 TSA   VIDEO GAME DESIGN', {
      size: 12,
      color: UI.inkSoft,
      spacing: 4,
    })
      .setOrigin(1, 0)
      .setDepth(2);

    // Chunky title: fat white letters with a thick brown outline and a soft shadow.
    const titleStyle = { size: 64, spacing: 14 } as const;
    label(this, 640, 86, 'HOLO DECK', {
      ...titleStyle,
      color: 0xffffff,
      stroke: UI.edge,
      strokeWidth: 12,
    })
      .setOrigin(0.5, 0)
      .setDepth(3)
      .setShadow(4, 6, '#2a1a10', 0, false, true);
    const underline = this.add.graphics().setDepth(4);
    underline.fillStyle(UI.sunny, 1);
    underline.fillRoundedRect(420, 172, 440, 10, 5);
    underline.lineStyle(3, UI.edge, 1);
    underline.strokeRoundedRect(422, 174, 436, 6, 3);

    label(this, 640, 202, 'one body, one camera, and the copies you leave behind', {
      size: 16,
      color: UI.edge,
      spacing: 2,
      stroke: 0xffffff,
      strokeWidth: 5,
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
      color: UI.inkSoft,
      align: 'center',
      lineSpacing: 9,
      spacing: 1,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    label(this, 640, 344, 'A recording repeats.  You do not.', {
      size: 17,
      color: 0xffffff,
      spacing: 3,
      stroke: UI.edge,
      strokeWidth: 6,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);
  }

  private drawActions(save: SaveData | null, loaded: ReturnType<typeof readSave>): void {
    const g = this.add.graphics().setDepth(1);
    panel(g, 356, 388, 568, 158, { fillAlpha: 0.97 });

    const level = save ? levelById(save.levelId) : null;
    heading(this, 380, 404, save ? 'saved run' : 'no saved run', {
      color: save ? UI.mintDeep : UI.inkSoft,
      size: 11,
      spacing: 5,
    }).setDepth(2);

    brightBar(g, 380, 430, 520, 46);
    label(this, 640, 453, save ? '[E]   continue' : '[E]  or  [ENTER]     begin', {
      size: 18,
      color: UI.edge,
      spacing: 4,
      align: 'center',
    })
      .setOrigin(0.5, 0.5)
      .setDepth(3);

    // The plain facts under the bar: where a run resumes, or how saving works.
    let note = 'the first room teaches the whole mechanic';
    let noteColor: number = UI.inkSoft;
    if (save) {
      note = `continue   level ${level?.number ?? 1} · ${(level?.name ?? 'deck').toUpperCase()}`;
      noteColor = UI.ink;
    } else if (loaded.status === 'unreadable') {
      // A save we cannot read is dropped, and the screen says so plainly.
      clearSave();
      note = `${loaded.reason} A new run starts now.`;
      noteColor = UI.danger;
    }
    label(this, 640, 492, note, { size: 13, color: noteColor, spacing: 2, align: 'center' })
      .setOrigin(0.5, 0)
      .setDepth(2);

    label(this, 640, 516, save ? '[N]   new run' : 'progress saves when you enter a room', {
      size: 12,
      color: UI.inkSoft,
      spacing: 3,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    const go = label(this, 640, 556, save ? 'a new run clears the saved game' : '', {
      size: 11,
      color: UI.inkSoft,
      spacing: 2,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);
    if (go.text) this.tweens.add({ targets: go, alpha: 0.45, duration: 1600, yoyo: true, repeat: -1 });
  }

  private drawControls(): void {
    // Controls sit on the hills, so they get their own card.
    panel(this.add.graphics().setDepth(1), 96, 548, 1088, 116, { radius: 14 });

    heading(this, 120, 560, 'controls  ·  esc pauses, then q returns here', {
      size: 11,
      color: UI.heading,
      spacing: 3,
    }).setDepth(2);

    const half = Math.ceil(CONTROL_HINTS.length / 2);
    CONTROL_HINTS.forEach((hint, index) => {
      const column = index < half ? 0 : 1;
      const row = column === 0 ? index : index - half;
      const x = 120 + column * 540;
      const y = 586 + row * 19;
      label(this, x, y, hint.keys, { size: 12, color: UI.ink, spacing: 2 }).setDepth(2);
      label(this, x + 156, y, hint.text, { size: 12, color: UI.inkSoft, spacing: 1 }).setDepth(2);
    });

    label(this, 640, 674, 'V0.1.0   ·   THREE LEVELS   ·   TEN PUZZLES   ·   TWO ENDINGS   ·   NO COMBAT', {
      size: 10,
      color: UI.edge,
      spacing: 3,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);
  }
}
