/**
 * UIScene — the HUD: recording timer, hologram status, prompt, notices.
 * Owns: reading sim state and showing it. Nothing else.
 * It never changes game state. Every value shown comes from session.sim.
 *
 * Look: three hairline panels on deep navy, small caps, square bars. One accent
 * colour per meaning: cyan for the hologram, danger red for the recorder.
 */

import Phaser from 'phaser';
import { HUD } from '../art/palette';
import { FONT } from '../art/ui';
import { TICK_MS } from '../core/constants';
import { LEVEL_XP, levelForXp, pointsAvailable, rankOf } from '../core/profile';
import { CODE_FRAGMENTS, codeFragmentsHeld } from '../core/story';
import { CONTROL_HINTS } from '../data/keymap';
import { session } from '../systems/session';

const VIEW_W = 1280;

const TITLE = { fontFamily: FONT, fontSize: '11px', color: '#5b6688', letterSpacing: 4 } as const;
const VALUE = { fontFamily: FONT, fontSize: '15px', color: '#eef1ff', letterSpacing: 1 } as const;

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

    this.levelText = this.add
      .text(1256, 100, '', { fontFamily: FONT, fontSize: '12px', color: '#5b6688', letterSpacing: 3 })
      .setOrigin(1, 0)
      .setDepth(2);

    // A short confirmation, so a save is never silent.
    this.saveText = this.add
      .text(1256, 118, '', { fontFamily: FONT, fontSize: '11px', color: '#8ff2c8', letterSpacing: 3 })
      .setOrigin(1, 0)
      .setDepth(2);

    this.promptText = this.add
      .text(640, 96, '', { fontFamily: FONT, fontSize: '15px', color: '#eef1ff', letterSpacing: 2 })
      .setOrigin(0.5, 0.5)
      .setDepth(2);

    this.noticeText = this.add
      .text(640, 130, '', { fontFamily: FONT, fontSize: '13px', color: '#9fe8ff', letterSpacing: 2 })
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
      .text(40, 620, '', { fontFamily: FONT, fontSize: '12px', color: '#eef1ff', letterSpacing: 2 })
      .setDepth(2);

    // Story lines sit low and quiet. They never pause the game.
    this.subtitleText = this.add
      .text(640, 566, '', {
        fontFamily: FONT,
        fontSize: '14px',
        color: '#eef1ff',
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
        color: '#3f4a66',
        letterSpacing: 2,
      })
      .setDepth(2);
  }

  override update(): void {
    const sim = session.sim;
    if (!sim) return;
    const state = sim.state;

    this.drawPanels();

    // Character strip
    const profile = state.profile;
    const level = levelForXp(profile.xp);
    const next = LEVEL_XP[level] ?? null;
    const points = pointsAvailable(profile);
    this.charTitle.setText(`CHARACTER · LV ${level}${points > 0 ? ` · ${points} PT` : ''}`);
    this.charTitle.setColor(points > 0 ? '#8ff2c8' : '#5b6688');
    this.charValue.setText(`${profile.credits} CR`);
    this.charRanks.setText(
      `HOL ${rankOf(profile, 'holography')}   ENG ${rankOf(profile, 'engineering')}   COM ${rankOf(profile, 'communication')}   CODE ${codeFragmentsHeld(profile)}/${CODE_FRAGMENTS.length}   C SHEET`,
    );
    const barWidth = 340;
    const from = LEVEL_XP[level - 1] ?? 0;
    const ratio = next === null ? 1 : Math.max(0, Math.min(1, (profile.xp - from) / (next - from)));
    this.panel.fillStyle(0x121a2c, 1);
    this.panel.fillRect(40, 644, barWidth, 4);
    this.panel.fillStyle(points > 0 ? HUD.mint : HUD.accent, 1);
    this.panel.fillRect(40, 644, Math.max(barWidth * ratio, 2), 4);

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
      this.recValue.setColor('#ffd7db');
      const width = 260;
      const used = Math.min(frames / state.recordingCapTicks, 1);
      this.panel.fillStyle(0x2a1218, 1);
      this.panel.fillRect(40, 72, width, 5);
      this.panel.fillStyle(HUD.danger, 1);
      this.panel.fillRect(40, 72, Math.max(width * used, 2), 5);
    } else if (state.lastRecording) {
      const seconds = ((state.lastRecording.frames.length - 1) * TICK_MS) / 1000;
      this.recTitle.setText('RECORDER');
      this.recTitle.setColor('#5b6688');
      this.recValue.setText(`stored ${seconds.toFixed(1)}s    R RE-RECORD`);
      this.recValue.setColor('#eef1ff');
    } else {
      this.recTitle.setText('RECORDER');
      this.recTitle.setColor('#5b6688');
      this.recValue.setText('empty    R RECORD');
      this.recValue.setColor('#8f9bc0');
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
      this.holoValue.setColor('#eef1ff');
      const width = 260;
      this.panel.fillStyle(0x102636, 1);
      this.panel.fillRect(980, 72, width, 5);
      this.panel.fillStyle(HUD.accent, 1);
      this.panel.fillRect(980, 72, Math.max(width * progress, 2), 5);
    } else if (state.lastRecording) {
      this.holoTitle.setText(`HOLOGRAM 0/${state.hologramCap}`);
      this.holoTitle.setColor('#5b6688');
      this.holoValue.setText('ready    Q DEPLOY');
      this.holoValue.setColor('#8f9bc0');
    } else {
      this.holoTitle.setText(`HOLOGRAM 0/${state.hologramCap}`);
      this.holoTitle.setColor('#5b6688');
      this.holoValue.setText('no recording');
      this.holoValue.setColor('#4a5570');
    }

    // Prompt
    const prompt = state.prompt;
    if (prompt) {
      this.promptText.setText(
        prompt.blocked
          ? `[E] ${prompt.label.toUpperCase()} — ${prompt.blocked}`
          : `[E] ${prompt.verb.toUpperCase()} — ${prompt.label}`,
      );
      this.promptText.setColor(prompt.blocked ? '#ff9aa4' : '#eef1ff');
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
        this.noticeText.setColor('#9fe8ff');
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
  }

  /** Three panels: recorder, hologram, character. Square corners, one hairline each. */
  private drawPanels(): void {
    const g = this.panel;
    g.clear();
    const boxes: [number, number, number, number][] = [
      [24, 20, 300, 66],
      [956, 20, 300, 66],
      [24, 588, 380, 78],
    ];
    for (const [x, y, w, h] of boxes) {
      g.fillStyle(HUD.panel, 0.86);
      g.fillRect(x, y, w, h);
      g.lineStyle(1, HUD.accent, 0.28);
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      g.lineStyle(1, HUD.accent, 0.1);
      g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
      // One tick at the top-left corner: the panel's only ornament.
      g.lineStyle(1, HUD.accent, 0.85);
      g.lineBetween(x, y, x + 9, y);
      g.lineBetween(x, y, x, y + 9);
      g.lineBetween(x + w, y + h, x + w - 9, y + h);
      g.lineBetween(x + w, y + h, x + w, y + h - 9);
    }
    // The prompt gets a rule under it, not a box: it floats over the deck.
    g.lineStyle(1, HUD.accent, 0.18);
    g.lineBetween(VIEW_W / 2 - 150, 112, VIEW_W / 2 + 150, 112);
  }
}
