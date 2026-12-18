/**
 * TitleScene — the front door: the game's name, its one rule, its controls, and one key to start.
 * Owns: presenting the game, and starting a fresh run.
 * Does not own: rules (core/), content (data/), or the HUD (UIScene).
 *
 * The game returns here from the pause screen and from the ending screen, so it
 * opens and closes the same way. Nothing carries over: a run always starts clean.
 *
 * Look: deep space, drifting stars, a ringed world, the planet below, and one lit
 * button. Friendly first: a young player should know where to start without
 * reading much, and the sky should tell them it is a space game.
 */

import Phaser from 'phaser';
import { SPACE, UI } from '../art/palette';
import { brightBar, glow, heading, hudFrame, label, panel, starfield } from '../art/ui';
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
    // Deep space: the void, three soft nebula clouds, and a field of stars.
    g.fillStyle(SPACE.void, 1);
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    glow(g, 180, 148, 340, 0x1b2a63, 0.42);
    glow(g, 1084, 84, 300, 0x3a2160, 0.36);
    glow(g, 660, 320, 400, 0x10313f, 0.4);
    starfield(g, VIEW_W, VIEW_H, 170, 7);

    // A slow layer of stars, so the sky is never quite still.
    const drift = this.add.graphics().setDepth(0);
    starfield(drift, VIEW_W, VIEW_H + 80, 40, 31);
    this.tweens.add({ targets: drift, y: -58, duration: 26000, yoyo: true, repeat: -1 });

    // A far sun, up right: one bright point in a wide cool glow.
    glow(g, 1128, 158, 120, 0x8ef0ff, 0.3, 14);
    g.fillStyle(0xc9f4ff, 0.5);
    g.fillCircle(1128, 158, 26);
    g.fillStyle(0xe6fbff, 1);
    g.fillCircle(1128, 158, 15);

    // A small ringed world, up left: the one shape that says space at a glance.
    this.drawRingedWorld(g, 176, 160, 44);

    // A second, smaller world far off, and a soft haze along the bottom edge, so
    // the horizon reads as distance rather than a hard line.
    this.drawRingedWorld(g, 1236, 520, 26);
    glow(g, 640, 760, 520, 0x1b2a63, 0.3);

    // One shooting star, now and then. It only ever crosses the top corner.
    const shot = this.add.graphics().setDepth(1);
    shot.fillStyle(0xffffff, 0.9);
    shot.fillRect(0, 0, 46, 2);
    shot.fillStyle(0x8ef0ff, 0.35);
    shot.fillRect(-18, 0, 20, 2);
    shot.setPosition(210, 92).setRotation(0.34);
    this.tweens.add({
      targets: shot,
      x: 640,
      y: 238,
      alpha: { from: 1, to: 0 },
      duration: 950,
      delay: 1400,
      repeat: -1,
      repeatDelay: 5200,
    });
  }

  /** A little planet with a bright dotted ring, drawn at pixel size. */
  private drawRingedWorld(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number): void {
    g.fillStyle(0xb9a6ff, 0.16);
    g.fillEllipse(cx, cy, r * 3.4, r * 1.1);
    g.fillStyle(0x16233c, 1);
    g.fillCircle(cx, cy, r);
    g.fillStyle(0x234a4a, 1);
    g.fillCircle(cx - 10, cy + 8, r * 0.46);
    g.fillStyle(0x356a5c, 1);
    g.fillCircle(cx - 16, cy + 1, r * 0.27);
    g.fillStyle(0x8ef0ff, 0.85);
    g.fillCircle(cx - r * 0.66, cy - r * 0.66, 4);
    for (let t = 0; t <= Math.PI; t += 0.1) {
      const x = cx + Math.cos(t) * r * 1.7;
      const y = cy + Math.sin(t) * r * 0.55;
      g.fillStyle(0xd8ccff, 0.9);
      g.fillRect(x - 2, y - 1, 5, 3);
    }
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
      .setShadow(0, 0, '#4cc9f0', 14, true, true);
    const underline = this.add.graphics().setDepth(4);
    underline.fillStyle(UI.sunny, 1);
    underline.fillRoundedRect(420, 172, 440, 10, 5);
    underline.lineStyle(3, UI.skyDeep, 1);
    underline.strokeRoundedRect(422, 174, 436, 6, 3);

    label(this, 640, 202, 'one body, one camera, and the copies you leave behind', {
      size: 16,
      color: UI.ink,
      spacing: 2,
      stroke: '#02040a',
      strokeWidth: 5,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    const premise = [
      'Your courier pod is down on Vesper. Forty doses of medicine are still in the hold.',
      'Across the sound lies the Halcyon, an Earth ship whose crew went quiet forty years ago.',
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
    panel(g, 356, 388, 568, 158, { fillAlpha: 0.97, ticks: true });

    const level = save ? levelById(save.levelId) : null;
    heading(this, 380, 404, save ? 'saved run' : 'no saved run', {
      color: save ? UI.mintDeep : UI.inkSoft,
      size: 11,
      spacing: 5,
    }).setDepth(2);

    brightBar(g, 380, 430, 520, 46);
    label(this, 640, 453, save ? '[E]   continue' : '[E]  or  [ENTER]     begin', {
      size: 18,
      color: UI.onBright,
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
    panel(this.add.graphics().setDepth(1), 96, 548, 1088, 116, { cut: 12 });
    hudFrame(this.add.graphics().setDepth(4), VIEW_W, VIEW_H, 10);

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

    // The footer sits on the planet, so it gets its own dark strip.
    label(this, 640, 674, 'V0.1.0   ·   FIVE LEVELS   ·   SIXTEEN PUZZLES   ·   TWO ENDINGS   ·   NO COMBAT', {
      size: 10,
      color: UI.edge,
      spacing: 3,
      align: 'center',
    })
      .setOrigin(0.5, 0)
      .setDepth(2);
  }
}
