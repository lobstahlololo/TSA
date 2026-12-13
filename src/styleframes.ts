/**
 * styleframes.ts — entry for the art review page. Not part of the game build.
 * Open /styleframes.html?frame=planet|town|ship on the dev server.
 */

import Phaser from 'phaser';
import { StyleFrameScene } from './scenes/StyleFrameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#070b12',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    pixelArt: true,
    antialias: false,
  },
  scene: [StyleFrameScene],
};

new Phaser.Game(config);
