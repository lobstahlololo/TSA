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
import { FONT, chip, panel } from '../art/ui';
import { ATTRIBUTE_INFO } from '../core/profile';
import { session } from '../systems/session';

export class DialogueScene extends Phaser.Scene {
  private nameText!: Phaser.GameObjects.Text;
  private roleText!: Phaser.GameObjects.Text;
  private bodyText!: Phaser.GameObjects.Text;
  private optionTexts: Phaser.GameObjects.Text[] = [];
  private optionGfx!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.Text;

  constructor() {
    super('DialogueScene');
  }

  create(): void {
    this.add.rectangle(0, 0, 1280, 720, 0x040814, 0.35).setOrigin(0, 0).setDepth(0);

    const g = this.add.graphics().setDepth(1);
    panel(g, 140, 322, 1000, 356, { fillAlpha: 0.97, cut: 18, ticks: true });
    g.lineStyle(1, UI.edgeSoft, 0.8);
    g.lineBetween(164, 398, 1116, 398);
    // A lit name plate behind the speaker. The role tag is sized to its text
    // on each render, beside it on the right.
    chip(g, 156, 338, 320, 34, UI.sky);
    g.fillStyle(UI.sunny, 0.95);
    g.fillRect(156, 346, 4, 18);
    this.optionGfx = this.add.graphics().setDepth(1);

    this.nameText = this.add
      .text(176, 345, '', {
        fontFamily: FONT,
        fontSize: '19px',
        color: '#e9f4ff',
        letterSpacing: 4,
      })
      .setDepth(2);
    this.roleText = this.add
      .text(1104, 350, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#9fb6d8',
        letterSpacing: 4,
      })
      .setOrigin(1, 0)
      .setDepth(2);

    this.bodyText = this.add
      .text(164, 420, '', {
        fontFamily: FONT,
        fontSize: '15px',
        color: '#e9f4ff',
        wordWrap: { width: 940 },
        lineSpacing: 8,
        letterSpacing: 1,
      })
      .setDepth(2);

    for (let i = 0; i < 8; i++) {
      this.optionTexts.push(
        this.add
          .text(168, 499 + i * 21, '', {
            fontFamily: FONT,
            fontSize: '14px',
            color: '#9fb6d8',
            letterSpacing: 1,
          })
          .setDepth(2),
      );
    }

    this.hintText = this.add
      .text(1116, 654, '1–8 choose    ESC leave', {
        fontFamily: FONT,
        fontSize: '10px',
        color: '#64789e',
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

    // One row plate per choice, with a lit tick on every open choice.
    const og = this.optionGfx;
    og.clear();
    const roleWidth = Math.round(this.roleText.width) + 28;
    chip(og, 1116 - roleWidth, 340, roleWidth, 30, UI.paperAlt);
    dialogue.options.forEach((option, index) => {
      const line = this.optionTexts[index];
      if (!line) return;
      const y = 496 + index * 21;
      og.fillStyle(index % 2 === 0 ? UI.paperAlt : UI.sky, 0.66);
      og.fillRoundedRect(152, y, 976, 20, 4);
      if (!option.locked) {
        og.fillStyle(UI.sunny, 0.9);
        og.fillRect(152, y + 4, 3, 12);
      }
      if (option.locked) {
        line.setText(`${index + 1}  ${option.label}  —  ${option.reason ?? 'locked'}`);
        line.setColor('#64789e');
      } else {
        line.setText(`${index + 1}  ${option.label}`);
        line.setColor('#e9f4ff');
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
