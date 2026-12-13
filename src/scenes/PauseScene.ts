/**
 * PauseScene — a static overlay. It stops the level and the HUD.
 * Owns: resume, reset, and returning to the title screen while paused.
 * It does not step the simulation, so nothing moves while paused.
 */

import Phaser from 'phaser';
import { roomAt } from '../core/world';
import { writeSave } from '../systems/saveStore';
import { session } from '../systems/session';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create(): void {
    this.add.rectangle(0, 0, 1280, 720, 0x03070d, 0.75).setOrigin(0, 0).setDepth(0);
    this.add
      .text(640, 260, 'PAUSED', { fontFamily: 'monospace', fontSize: '34px', color: '#bfe9ff' })
      .setOrigin(0.5, 0.5);
    this.add
      .text(640, 340, 'ESC  resume\nT    reset deck\nQ    return to title', {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#7fa9c2',
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5, 0.5);
    this.add
      .text(640, 440, 'progress is saved when you enter a room', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#4f7f9c',
      })
      .setOrigin(0.5, 0.5);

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
