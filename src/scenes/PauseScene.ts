/**
 * PauseScene — a static overlay. It stops the level and the UI.
 * Owns: resume, reset, and returning to the title screen while paused.
 * It does not step the simulation, so nothing moves while paused.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { heading, label, panel } from '../art/ui';
import { roomAt } from '../core/world';
import { writeSave } from '../systems/saveStore';
import { session } from '../systems/session';

const KEYS: [string, string][] = [
  ['ESC', 'resume'],
  ['T', 'reset deck'],
  ['Q', 'return to title'],
];

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create(): void {
    this.add.rectangle(0, 0, 1280, 720, 0x040814, 0.45).setOrigin(0, 0).setDepth(0);
    const g = this.add.graphics().setDepth(1);
    panel(g, 440, 226, 400, 268);
    g.lineStyle(1, UI.heading, 0.22);
    g.lineBetween(464, 292, 816, 292);
    g.lineBetween(464, 452, 816, 452);

    heading(this, 640, 250, 'paused', { size: 13, color: UI.heading, spacing: 12 })
      .setOrigin(0.5, 0)
      .setDepth(2);
    label(this, 640, 306, 'DEEP SPACE · HOLOGRAM PUZZLE STORY', {
      size: 11,
      color: UI.inkSoft,
      spacing: 4,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    KEYS.forEach(([key, action], index) => {
      const y = 332 + index * 34;
      label(this, 480, y, key, { size: 15, color: UI.mintDeep, spacing: 4 }).setDepth(2);
      label(this, 560, y, action, { size: 14, color: UI.ink, spacing: 2 }).setDepth(2);
    });

    label(this, 640, 464, 'progress is saved when you enter a room', {
      size: 11,
      color: UI.inkSoft,
      spacing: 2,
    })
      .setOrigin(0.5, 0)
      .setDepth(2);

    this.input.keyboard?.on('keydown-ESC', () => this.resumeGame());
    this.input.keyboard?.on('keydown-T', () => {
      session.sim?.resetFloor();
      this.resumeGame();
    });
    this.input.keyboard?.on('keydown-Q', () => this.quitToTitle());
  }

  private resumeGame(): void {
    this.scene.resume('UIScene');
    this.scene.resume('LevelScene');
    this.scene.stop();
  }

  /** Saves where the player stands, then hands the run back to the title screen. */
  private quitToTitle(): void {
    const sim = session.sim;
    if (sim) {
      const s = sim.state;
      const room = roomAt(s.level, s.player.x + s.player.w / 2, s.player.y + s.player.h / 2);
      writeSave(s.profile, s.level.id, room.id);
    }
    session.sim = null;
    this.scene.stop('UIScene');
    this.scene.stop('LevelScene');
    this.scene.start('TitleScene');
  }
}
