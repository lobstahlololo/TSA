/**
 * DialogueScene — the conversation panel.
 * Owns: showing an NPC's words and choices, and routing a choice to the sim.
 * Does not own: what a choice does. That is all in sim.ts and the level data.
 *
 * The level is paused while this scene is open, so nothing moves underneath.
 * Look: one hairline panel, the speaker in small caps, choices as numbered lines.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { FONT, panel } from '../art/ui';
import { ATTRIBUTE_INFO } from '../core/profile';
import { session } from '../systems/session';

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
    this.add.rectangle(0, 0, 1280, 720, 0x2a1a10, 0.35).setOrigin(0, 0).setDepth(0);

    const g = this.add.graphics().setDepth(1);
    panel(g, 140, 322, 1000, 356, { fillAlpha: 0.97 });
    g.lineStyle(1, UI.heading, 0.22);
    g.lineBetween(160, 402, 1120, 402);
    // A tick beside the speaker's name: the panel's only ornament.
    g.fillStyle(UI.heading, 0.9);
    g.fillRect(148, 346, 3, 18);

    this.nameText = this.add
      .text(164, 344, '', {
        fontFamily: FONT,
        fontSize: '19px',
        color: '#3f2a16',
        letterSpacing: 4,
      })
      .setDepth(2);
    this.roleText = this.add
      .text(1116, 350, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#8a6a4a',
        letterSpacing: 4,
      })
      .setOrigin(1, 0)
      .setDepth(2);

    this.bodyText = this.add
      .text(164, 420, '', {
        fontFamily: FONT,
        fontSize: '15px',
        color: '#4a3520',
        wordWrap: { width: 940 },
        lineSpacing: 8,
        letterSpacing: 1,
      })
      .setDepth(2);

    for (let i = 0; i < 8; i++) {
      this.optionTexts.push(
        this.add
          .text(164, 502 + i * 21, '', {
            fontFamily: FONT,
            fontSize: '14px',
            color: '#7a5a3c',
            letterSpacing: 1,
          })
          .setDepth(2),
      );
    }

    this.hintText = this.add
      .text(1116, 652, '1–8 choose    ESC leave', {
        fontFamily: FONT,
        fontSize: '10px',
        color: '#9a7a58',
        letterSpacing: 3,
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
        line.setColor('#9a7a58');
      } else {
        line.setText(`${index + 1}  ${option.label}`);
        line.setColor('#3f2a16');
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
      this.hintText.setText(`1–8 CHOOSE    ESC LEAVE    ·    COM ${rank}/3 · ${effect}`);
    }
  }

  private leave(): void {
    session.sim?.closeDialogue();
    this.scene.resume('UIScene');
    this.scene.resume('LevelScene');
    this.scene.stop();
  }
}
