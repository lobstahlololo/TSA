/**
 * BootScene — removes the HTML loading note, then shows the title screen.
 * Owns: nothing else. Assets will be preloaded here later.
 *
 * `?play=1` skips the title and drops straight into level 1. The browser QA
 * scripts use it so each check starts on the deck, not on the front door.
 */

import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    document.getElementById('boot')?.remove();
    const params = new URLSearchParams(window.location.search);
    this.scene.start(params.get('play') === '1' ? 'LevelScene' : 'TitleScene');
  }
}
