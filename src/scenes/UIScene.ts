/**
 * UIScene — the HUD: recording timer, hologram status, prompt, notices.
 * Owns: reading sim state and showing it. Nothing else.
 * It never changes game state. Every value shown comes from session.sim.
 */

import Phaser from 'phaser';
import { TICK_MS } from '../core/constants';
import { LEVEL_XP, levelForXp, pointsAvailable, rankOf } from '../core/profile';
import { CODE_FRAGMENTS, codeFragmentsHeld } from '../core/story';
import { CONTROL_HINTS } from '../data/keymap';
import { session } from '../systems/session';

const MONO = 'monospace';

export class UIScene extends Phaser.Scene {
  private panel!: Phaser.GameObjects.Graphics;
  private recTitle!: Phaser.GameObjects.Text;
  private recValue!: Phaser.GameObjects.Text;
  private holoTitle!: Phaser.GameObjects.Text;
  private holoValue!: Phaser.GameObjects.Text;
  private promptText!: Phaser.GameObjects.Text;
  private noticeText!: Phaser.GameObjects.Text;
  private doneText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private saveText!: Phaser.GameObjects.Text;
  private charTitle!: Phaser.GameObjects.Text;
  private charValue!: Phaser.GameObjects.Text;
  private charRanks!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;

  constructor() {
    super('UIScene');
  }

  create(): void {
    this.panel = this.add.graphics().setDepth(1);

    const titleStyle = { fontFamily: MONO, fontSize: '11px', color: '#4f7f9c' };
    const valueStyle = { fontFamily: MONO, fontSize: '15px', color: '#bfe9ff' };

    this.recTitle = this.add.text(40, 30, 'RECORDER', titleStyle).setDepth(2);
    this.recValue = this.add.text(40, 48, '', valueStyle).setDepth(2);

    this.holoTitle = this.add
      .text(1240, 30, 'HOLOGRAM', titleStyle)
      .setOrigin(1, 0)
      .setDepth(2);
    this.holoValue = this.add
      .text(1240, 48, '', valueStyle)
      .setOrigin(1, 0)
      .setDepth(2);

    this.levelText = this.add
      .text(1256, 98, '', { fontFamily: MONO, fontSize: '12px', color: '#4f7f9c' })
      .setOrigin(1, 0)
      .setDepth(2);

    // A short confirmation, so a save is never silent.
    this.saveText = this.add
      .text(1256, 116, '', { fontFamily: MONO, fontSize: '11px', color: '#8ff2c8' })
      .setOrigin(1, 0)
      .setDepth(2);

    this.promptText = this.add
      .text(640, 96, '', { fontFamily: MONO, fontSize: '15px', color: '#d8f7ff' })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.noticeText = this.add
      .text(640, 130, '', { fontFamily: MONO, fontSize: '13px', color: '#8fd0e8' })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    // Character strip: experience, credits, and the three ranks. Always visible,
    // so progression feedback never needs a menu.
    this.charTitle = this.add
      .text(40, 596, 'CHARACTER', titleStyle)
      .setDepth(2);
    this.charValue = this.add
      .text(308, 596, '', { fontFamily: MONO, fontSize: '12px', color: '#ffd166' })
      .setOrigin(1, 0)
      .setDepth(2);
    this.charRanks = this.add
      .text(40, 616, '', { fontFamily: MONO, fontSize: '13px', color: '#bfe9ff' })
      .setDepth(2);

    // Story lines sit low and quiet. They never pause the game.
    this.subtitleText = this.add
      .text(640, 566, '', {
        fontFamily: MONO,
        fontSize: '14px',
        color: '#d8f7ff',
        align: 'center',
        wordWrap: { width: 880 },
        lineSpacing: 5,
      })
      .setOrigin(0.5, 1)
      .setDepth(2);

    this.doneText = this.add
      .text(640, 300, '', {
        fontFamily: MONO,
        fontSize: '26px',
        color: '#8ff2c8',
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.add
      .text(40, 676, CONTROL_HINTS.map((h) => `${h.keys}  ${h.text}`).join('     '), {
        fontFamily: MONO,
        fontSize: '11px',
        color: '#3d5b73',
      })
      .setDepth(2);
  }

  override update(): void {
    const sim = session.sim;
    if (!sim) return;
    const state = sim.state;

    // Panels
    this.panel.clear();
    this.panel.fillStyle(0x081019, 0.82);
    this.panel.fillRoundedRect(24, 20, 300, 62, 8);
    this.panel.fillRoundedRect(956, 20, 300, 62, 8);
    this.panel.fillRoundedRect(24, 586, 300, 74, 8);
    this.panel.lineStyle(1, 0x25506b, 0.9);
    this.panel.strokeRoundedRect(24, 20, 300, 62, 8);
    this.panel.strokeRoundedRect(956, 20, 300, 62, 8);
    this.panel.strokeRoundedRect(24, 586, 300, 74, 8);

    // Character strip
    const profile = state.profile;
    const level = levelForXp(profile.xp);
    const next = LEVEL_XP[level] ?? null;
    const points = pointsAvailable(profile);
    this.charTitle.setText(`CHARACTER · LV ${level}${points > 0 ? ` · ${points} pt` : ''}`);
    this.charTitle.setColor(points > 0 ? '#8ff2c8' : '#4f7f9c');
    this.charValue.setText(
      `${profile.credits} cr · CODE ${codeFragmentsHeld(profile)}/${CODE_FRAGMENTS.length}`,
    );
    this.charRanks.setText(
      `HOL ${rankOf(profile, 'holography')}   ENG ${rankOf(profile, 'engineering')}   COM ${rankOf(profile, 'communication')}      C sheet`,
    );
    const barWidth = 260;
    const from = LEVEL_XP[level - 1] ?? 0;
    const ratio = next === null ? 1 : Math.max(0, Math.min(1, (profile.xp - from) / (next - from)));
    this.panel.fillStyle(0x10202e, 1);
    this.panel.fillRoundedRect(40, 638, barWidth, 6, 3);
    this.panel.fillStyle(points > 0 ? 0x8ff2c8 : 0x4be0ff, 1);
    this.panel.fillRoundedRect(40, 638, Math.max(barWidth * ratio, 2), 6, 3);

    // Recorder
    this.levelText.setText(
      `LEVEL ${state.level.number ?? 1} — ${state.level.name.toUpperCase()}`,
    );

    if (session.savedTick !== null) {
      const age = state.tick - session.savedTick;
      this.saveText.setText(age >= 0 && age < 100 ? 'PROGRESS SAVED' : '');
    } else {
      this.saveText.setText('');
    }

    if (sim.isRecording) {
      const frames = state.buffer ? state.buffer.frames.length : 0;
      const seconds = (frames * TICK_MS) / 1000;
      const cap = sim.recordingCapSeconds;
      this.recTitle.setText('● RECORDING');
      this.recTitle.setColor('#ff6b78');
      this.recValue.setText(`${seconds.toFixed(1)}s / ${cap.toFixed(1)}s    R stop`);
      this.recValue.setColor('#ffd7db');
      const width = 260;
      const used = Math.min(frames / state.recordingCapTicks, 1);
      this.panel.fillStyle(0x2a1218, 1);
      this.panel.fillRoundedRect(40, 66, width, 6, 3);
      this.panel.fillStyle(0xff6b78, 1);
      this.panel.fillRoundedRect(40, 66, Math.max(width * used, 2), 6, 3);
    } else if (state.lastRecording) {
      const seconds = ((state.lastRecording.frames.length - 1) * TICK_MS) / 1000;
      this.recTitle.setText('RECORDER');
      this.recTitle.setColor('#4f7f9c');
      this.recValue.setText(`stored ${seconds.toFixed(1)}s    R re-record`);
      this.recValue.setColor('#bfe9ff');
    } else {
      this.recTitle.setText('RECORDER');
      this.recTitle.setColor('#4f7f9c');
      this.recValue.setText('empty    R record');
      this.recValue.setColor('#6f93ab');
    }

    // Holograms: shows the newest active one and how many slots are in use.
    const activeCount = state.holograms.length;
    const newest = state.holograms[activeCount - 1];
    if (newest) {
      const progress = sim.hologramProgress(activeCount - 1);
      const seconds = (newest.elapsedMs / 1000).toFixed(1);
      this.holoTitle.setText(`HOLOGRAM ${activeCount}/${state.hologramCap}`);
      this.holoTitle.setColor('#6fe3ff');
      this.holoValue.setText(`${seconds}s    Q add · F clear`);
      this.holoValue.setColor('#bfe9ff');
      const width = 260;
      this.panel.fillStyle(0x0d2634, 1);
      this.panel.fillRoundedRect(980, 66, width, 6, 3);
      this.panel.fillStyle(0x4be0ff, 1);
      this.panel.fillRoundedRect(980, 66, Math.max(width * progress, 2), 6, 3);
    } else if (state.lastRecording) {
      this.holoTitle.setText(`HOLOGRAM 0/${state.hologramCap}`);
      this.holoTitle.setColor('#4f7f9c');
      this.holoValue.setText('ready    Q deploy');
      this.holoValue.setColor('#8fbfd6');
    } else {
      this.holoTitle.setText(`HOLOGRAM 0/${state.hologramCap}`);
      this.holoTitle.setColor('#4f7f9c');
      this.holoValue.setText('no recording');
      this.holoValue.setColor('#4a6b80');
    }

    // Prompt
    const prompt = state.prompt;
    if (prompt) {
      this.promptText.setText(
        prompt.blocked
          ? `[E] ${prompt.label.toUpperCase()} — ${prompt.blocked}`
          : `[E] ${prompt.verb.toUpperCase()} — ${prompt.label}`,
      );
      this.promptText.setColor(prompt.blocked ? '#ffb4a2' : '#d8f7ff');
      this.promptText.setVisible(true);
    } else {
      this.promptText.setVisible(false);
    }

    // The reboot is a held sequence, so it gets live feedback, not a surprise.
    const rebootDef = state.level.machines.find((m) => m.type === 'reboot');
    const rebootHoldMs = rebootDef && rebootDef.type === 'reboot' ? (rebootDef.holdMs ?? 0) : 0;
    if (state.rebooted && !state.ending) {
      const shown = (state.rebootMs / 1000).toFixed(1);
      const needed = (rebootHoldMs / 1000).toFixed(1);
      this.noticeText.setText(`REBOOT ${shown} / ${needed} s — keep the memory plates lit`);
      this.noticeText.setColor('#ffd166');
      this.noticeText.setVisible(true);
    } else {
      // Latest notice, shown for 3 seconds of game time
      const last = state.notices[state.notices.length - 1];
      if (last && state.tick - last.tick < 180) {
        this.noticeText.setText(last.text);
        this.noticeText.setColor('#8fd0e8');
        this.noticeText.setVisible(true);
      } else {
        this.noticeText.setVisible(false);
      }
    }

    // Story line, one at a time.
    if (state.subtitle) {
      const line = state.subtitle;
      this.subtitleText.setText(line.speaker ? `${line.speaker}   ${line.text}` : line.text);
      this.subtitleText.setVisible(true);
    } else {
      this.subtitleText.setVisible(false);
    }

    // Completion banner. An ending has its own screen, so no banner under it.
    if (state.completed && !state.ending) {
      const text = state.level.nextLevelId
        ? 'LEVEL CLEARED'
        : 'END OF THIS CHAPTER';
      this.doneText.setText(text);
      this.doneText.setVisible(true);
    } else {
      this.doneText.setVisible(false);
    }
  }
}