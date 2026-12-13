/**
 * DialogueScene — the conversation panel.
 * Owns: showing an NPC's words and choices, and routing a choice to the sim.
 * Does not own: what a choice does. That is all in sim.ts and the level data.
 *
 * The level is paused while this scene is open, so nothing moves underneath.
 */

import Phaser from 'phaser';
import { ATTRIBUTE_INFO } from '../core/profile';
import { session } from '../systems/session';

const MONO = 'monospace';

export class DialogueScene extends Phaser.Scene {
  private nameText!: Phaser.GameObjects.Text;
  private roleText!: Phaser.GameObjects.Text;
  private bodyText!: Phaser.GameObjects.Text;
  private optionTexts: Phaser.GameObjects.Text[] = [];
  private hintText!: Phaser.GameObjects.Text;

  constructor() {
    super('DialogueScene');
  }

  create(): void {
    this.add.rectangle(0, 0, 1280, 720, 0x03070d, 0.55).setOrigin(0, 0).setDepth(0);

    const g = this.add.graphics().setDepth(1);
    g.fillStyle(0x081019, 0.96);
    g.fillRoundedRect(140, 330, 1000, 340, 12);
    g.lineStyle(1.5, 0x25506b, 1);
    g.strokeRoundedRect(140, 330, 1000, 340, 12);
    g.lineStyle(1, 0x25506b, 0.7);
    g.lineBetween(160, 414, 1120, 414);

    this.nameText = this.add
      .text(164, 346, '', { fontFamily: MONO, fontSize: '20px', color: '#bfe9ff' })
      .setDepth(2);
    this.roleText = this.add
      .text(1116, 352, '', { fontFamily: MONO, fontSize: '12px', color: '#4f7f9c' })
      .setOrigin(1, 0)
      .setDepth(2);

    this.bodyText = this.add
      .text(164, 428, '', {
        fontFamily: MONO,
        fontSize: '15px',
        color: '#d8f7ff',
        wordWrap: { width: 940 },
        lineSpacing: 7,
      })
      .setDepth(2);

    for (let i = 0; i < 8; i++) {
      this.optionTexts.push(
        this.add
          .text(164, 498 + i * 21, '', { fontFamily: MONO, fontSize: '14px', color: '#8fbfd6' })
          .setDepth(2),
      );
    }

    this.hintText = this.add
      .text(1116, 648, '1–8 choose    ESC leave', {
        fontFamily: MONO,
        fontSize: '11px',
        color: '#3d5b73',
      })
      .setOrigin(1, 0)
      .setDepth(2);

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.leave();
        return;
      }
      const slot = /^[1-8]$/.test(event.key) ? Number(event.key) - 1 : -1;
      if (slot >= 0 && slot < 8) {
        const sim = session.sim;
        if (!sim) return;
        sim.chooseDialogue(slot);
        this.render();
      }
    });

    this.render();
  }

  private render(): void {
    const dialogue = session.sim?.state.dialogue;
    if (!dialogue) {
      this.leave();
      return;
    }

    this.nameText.setText(dialogue.name.toUpperCase());
    this.roleText.setText(dialogue.role.toUpperCase());

    this.bodyText.setText(dialogue.text || 'Choose what to say.');

    dialogue.options.forEach((option, index) => {
      const line = this.optionTexts[index];
      if (!line) return;
      if (option.locked) {
        line.setText(`${index + 1}  ${option.label}  —  ${option.reason ?? 'locked'}`);
        line.setColor('#5d7488');
      } else {
        line.setText(`${index + 1}  ${option.label}`);
        line.setColor('#bfe9ff');
      }
      line.setVisible(true);
    });
    for (let i = dialogue.options.length; i < this.optionTexts.length; i++) {
      this.optionTexts[i].setVisible(false);
    }

    // A quiet reminder of what this attribute does, so ranks are never a mystery.
    const profile = session.sim?.state.profile;
    if (profile) {
      const rank = profile.ranks.communication;
      const effect = ATTRIBUTE_INFO.communication.ranks[rank - 1] ?? '';
      this.hintText.setText(`1–8 choose    ESC leave    ·    COM ${rank}/3 · ${effect}`);
    }
  }

  private leave(): void {
    session.sim?.closeDialogue();
    this.scene.resume('UIScene');
    this.scene.resume('LevelScene');
    this.scene.stop();
  }
}
