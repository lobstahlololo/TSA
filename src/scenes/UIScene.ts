/**
 * UIScene — the HUD: recording timer, hologram status, prompt, notices.
 * Owns: reading sim state and showing it. Nothing else.
 * It never changes game state. Every value shown comes from session.sim.
 *
 * Look: three lit cards on deep space, one cyan edge, small caps, pill bars. One
 * accent colour per meaning: cyan for the hologram, danger red for the recorder.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { FONT, chip, panel, pill } from '../art/ui';
import { TICK_MS } from '../core/constants';
import { LEVEL_XP, levelForXp, pointsAvailable, rankOf } from '../core/profile';
import { CODE_FRAGMENTS, codeFragmentsHeld } from '../core/story';
import { CONTROL_HINTS } from '../data/keymap';
import { session } from '../systems/session';

const TITLE = { fontFamily: FONT, fontSize: '11px', color: '#9fb6d8', letterSpacing: 4 } as const;
const VALUE = { fontFamily: FONT, fontSize: '15px', color: '#e9f4ff', letterSpacing: 1 } as const;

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

    this.recTitle = this.add.text(40, 32, 'RECORDER', TITLE).setDepth(2);
    this.recValue = this.add.text(40, 50, '', VALUE).setDepth(2);

    this.holoTitle = this.add.text(1240, 32, 'HOLOGRAM', TITLE).setOrigin(1, 0).setDepth(2);
    this.holoValue = this.add.text(1240, 50, '', VALUE).setOrigin(1, 0).setDepth(2);

    // The map is bright, so the small labels get a dark chip behind them.
    this.levelText = this.add
      .text(1256, 100, '', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#9fb6d8',
        letterSpacing: 3,
        backgroundColor: 'rgba(10,20,36,0.92)',
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      })
      .setOrigin(1, 0)
      .setDepth(2);

    // A short confirmation, so a save is never silent.
    this.saveText = this.add
      .text(1256, 128, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#8ff2c8',
        letterSpacing: 3,
        backgroundColor: 'rgba(10,20,36,0.92)',
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      })
      .setOrigin(1, 0)
      .setDepth(2);

    this.promptText = this.add
      .text(640, 96, '', { fontFamily: FONT, fontSize: '15px', color: '#e9f4ff', letterSpacing: 2 })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.noticeText = this.add
      .text(640, 130, '', { fontFamily: FONT, fontSize: '13px', color: '#7fe3ff', letterSpacing: 2 })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    // Character strip: experience, credits, and the three ranks. Always visible,
    // so progression feedback never needs a menu.
    this.charTitle = this.add.text(40, 598, '', TITLE).setDepth(2);
    this.charValue = this.add
      .text(388, 598, '', { fontFamily: FONT, fontSize: '12px', color: '#ffd166', letterSpacing: 2 })
      .setOrigin(1, 0)
      .setDepth(2);
    this.charRanks = this.add
      .text(40, 620, '', { fontFamily: FONT, fontSize: '12px', color: '#e9f4ff', letterSpacing: 2 })
      .setDepth(2);

    // Story lines sit low and quiet. They never pause the game.
    this.subtitleText = this.add
      .text(640, 566, '', {
        fontFamily: FONT,
        fontSize: '14px',
        color: '#e9f4ff',
        align: 'center',
        wordWrap: { width: 880 },
        lineSpacing: 6,
        letterSpacing: 1,
      })
      .setOrigin(0.5, 1)
      .setDepth(2);

    this.doneText = this.add
      .text(640, 300, '', {
        fontFamily: FONT,
        fontSize: '26px',
        color: '#8ff2c8',
        align: 'center',
        lineSpacing: 10,
        letterSpacing: 8,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.add
      .text(40, 682, CONTROL_HINTS.map((h) => `${h.keys}  ${h.text}`).join('   ·   '), {
        fontFamily: FONT,
        fontSize: '10px',
        color: '#9fb6d8',
        letterSpacing: 2,
        backgroundColor: 'rgba(10,20,36,0.9)',
        padding: { left: 8, right: 8, top: 3, bottom: 3 },
      })
      .setDepth(2);
  }

  override update(): void {
    const sim = session.sim;
    if (!sim) return;
    const state = sim.state;

    // Character strip
    const profile = state.profile;
    const level = levelForXp(profile.xp);
    const next = LEVEL_XP[level] ?? null;
    const points = pointsAvailable(profile);
    this.charTitle.setText(`CHARACTER · LV ${level}${points > 0 ? ` · ${points} PT` : ''}`);
    this.charTitle.setColor(points > 0 ? '#8ff2c8' : '#9fb6d8');
    this.charValue.setText(`${profile.credits} CR`);
    this.charRanks.setText(
      `HOL ${rankOf(profile, 'holography')}   ENG ${rankOf(profile, 'engineering')}   COM ${rankOf(profile, 'communication')}   CODE ${codeFragmentsHeld(profile)}/${CODE_FRAGMENTS.length}   C SHEET`,
    );
    const barWidth = 340;
    const from = LEVEL_XP[level - 1] ?? 0;
    const ratio = next === null ? 1 : Math.max(0, Math.min(1, (profile.xp - from) / (next - from)));
    pill(this.panel, 40, 642, barWidth, 10, points > 0 ? UI.mint : UI.sunny, ratio);

    // Recorder
    this.levelText.setText(`LEVEL ${state.level.number ?? 1} — ${state.level.name.toUpperCase()}`);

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
      this.recValue.setText(`${seconds.toFixed(1)}s / ${cap.toFixed(1)}s    R STOP`);
      this.recValue.setColor('#ffb0a0');
      const width = 260;
      const used = Math.min(frames / state.recordingCapTicks, 1);
      pill(this.panel, 40, 70, width, 10, UI.danger, used);
    } else if (state.lastRecording) {
      const seconds = ((state.lastRecording.frames.length - 1) * TICK_MS) / 1000;
      this.recTitle.setText('RECORDER');
      this.recTitle.setColor('#9fb6d8');
      this.recValue.setText(`stored ${seconds.toFixed(1)}s    R RE-RECORD`);
      this.recValue.setColor('#e9f4ff');
    } else {
      this.recTitle.setText('RECORDER');
      this.recTitle.setColor('#9fb6d8');
      this.recValue.setText('empty    R RECORD');
      this.recValue.setColor('#9fb6d8');
    }

    // Holograms: shows the newest active one and how many slots are in use.
    const activeCount = state.holograms.length;
    const newest = state.holograms[activeCount - 1];
    if (newest) {
      const progress = sim.hologramProgress(activeCount - 1);
      const seconds = (newest.elapsedMs / 1000).toFixed(1);
      this.holoTitle.setText(`HOLOGRAM ${activeCount}/${state.hologramCap}`);
      this.holoTitle.setColor('#7fe3ff');
      this.holoValue.setText(`${seconds}s    Q ADD · F CLEAR`);
      this.holoValue.setColor('#e9f4ff');
      const width = 260;
      pill(this.panel, 980, 70, width, 10, UI.grass, progress);
    } else if (state.lastRecording) {
      this.holoTitle.setText(`HOLOGRAM 0/${state.hologramCap}`);
      this.holoTitle.setColor('#9fb6d8');
      this.holoValue.setText('ready    Q DEPLOY');
      this.holoValue.setColor('#9fb6d8');
    } else {
      this.holoTitle.setText(`HOLOGRAM 0/${state.hologramCap}`);
      this.holoTitle.setColor('#9fb6d8');
      this.holoValue.setText('no recording');
      this.holoValue.setColor('#64789e');
    }

    // Prompt
    const prompt = state.prompt;
    if (prompt) {
      this.promptText.setText(
        prompt.blocked
          ? `[E] ${prompt.label.toUpperCase()} — ${prompt.blocked}`
          : `[E] ${prompt.verb.toUpperCase()} — ${prompt.label}`,
      );
      this.promptText.setColor(prompt.blocked ? '#ff8fa0' : '#e9f4ff');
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
      this.noticeText.setText(`REBOOT ${shown} / ${needed} S — KEEP THE MEMORY PLATES LIT`);
      this.noticeText.setColor('#ffd166');
      this.noticeText.setVisible(true);
    } else {
      // Latest notice, shown for 3 seconds of game time
      const last = state.notices[state.notices.length - 1];
      if (last && state.tick - last.tick < 180) {
        this.noticeText.setText(last.text);
        this.noticeText.setColor('#7fe3ff');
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
      const text = state.level.nextLevelId ? 'LEVEL CLEARED' : 'END OF THIS CHAPTER';
      this.doneText.setText(text);
      this.doneText.setVisible(true);
    } else {
      this.doneText.setVisible(false);
    }

    this.drawPanels();
  }

  /**
   * Three cards and the floating strips, drawn last so they track the text.
   * Deep navy, two cut corners, one cyan edge, and a rail that lights up when
   * that card has something live to say.
   */
  private drawPanels(): void {
    const g = this.panel;
    g.clear();
    const sim = session.sim;
    if (!sim) return;
    const state = sim.state;
    const boxes: [number, number, number, number, number][] = [
      [24, 18, 300, 70, sim.isRecording ? UI.danger : UI.edgeSoft],
      [956, 18, 300, 70, state.holograms.length > 0 ? UI.heading : UI.edgeSoft],
      [24, 588, 384, 80, pointsAvailable(state.profile) > 0 ? UI.mint : UI.edgeSoft],
    ];
    for (const [x, y, w, h, rail] of boxes) panel(g, x, y, w, h, { cut: 12, rail });

    // Prompt: a dark plate behind the words, so they read over any deck.
    if (this.promptText.visible) {
      const w = Math.max(180, Math.round(this.promptText.width) + 48);
      chip(g, 640 - w / 2, 78, w, 36, UI.paper);
    }

    // Notices sit just under the prompt, in a thinner strip.
    if (this.noticeText.visible) {
      const w = Math.max(160, Math.round(this.noticeText.width) + 36);
      chip(g, 640 - w / 2, 118, w, 26, UI.paperAlt);
    }

    // Story line: one quiet strip low on the screen.
    if (this.subtitleText.visible) {
      const w = Math.min(920, Math.round(this.subtitleText.width) + 56);
      const h = Math.round(this.subtitleText.height) + 18;
      chip(g, 640 - w / 2, 566 - h, w, h, UI.paper);
    }

    // Level cleared: a wide lit plate behind the banner.
    if (this.doneText.visible) {
      chip(g, 400, 260, 480, 80, UI.paper);
    }
  }
}
