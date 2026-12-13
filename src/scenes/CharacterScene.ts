/**
 * CharacterScene — the character sheet and the only place a point is spent.
 * Owns: showing experience, ranks, tools, credits, and open quests.
 * Does not own: what a rank does. That is sim.ts, and the text here says it.
 *
 * Layout: one row per attribute. Rank pips, the effect you have now, and the
 * effect the next rank adds. A player should never have to guess a rank.
 * Look: a dark screen of hairline panels, square pip bars, wide letter spacing.
 */

import Phaser from 'phaser';
import { UI } from '../art/palette';
import { FONT, heading, label, panel } from '../art/ui';
import {
  ATTRIBUTES,
  ATTRIBUTE_INFO,
  LEVEL_XP,
  MAX_RANK,
  canUpgrade,
  levelForXp,
  pointsAvailable,
  rankOf,
  upgrade,
} from '../core/profile';
import { CODE_FRAGMENTS, codeFragmentsHeld } from '../core/story';
import { questLog } from '../core/world';
import { discoveredClues } from '../data/story';
import { session } from '../systems/session';

export class CharacterScene extends Phaser.Scene {
  private staticGfx!: Phaser.GameObjects.Graphics;
  private headerText!: Phaser.GameObjects.Text;
  private creditText!: Phaser.GameObjects.Text;
  private pointText!: Phaser.GameObjects.Text;
  private toolText!: Phaser.GameObjects.Text;
  private questText!: Phaser.GameObjects.Text;
  private clueText!: Phaser.GameObjects.Text;
  private rowTexts: Phaser.GameObjects.Text[] = [];
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('CharacterScene');
  }

  create(): void {
    this.add.rectangle(0, 0, 1280, 720, 0x2a1a10, 0.5).setOrigin(0, 0).setDepth(0);
    // A solid sheet, so no level text shows through the numbers.
    panel(this.add.graphics().setDepth(1), 96, 24, 1088, 672, { fillAlpha: 0.98 });
    this.staticGfx = this.add.graphics().setDepth(1);

    heading(this, 120, 48, 'character sheet', { size: 12, color: UI.heading, spacing: 8 }).setDepth(2);
    this.headerText = this.add
      .text(120, 68, '', { fontFamily: FONT, fontSize: '22px', color: '#3f2a16', letterSpacing: 4 })
      .setDepth(2);
    this.creditText = this.add
      .text(1160, 60, '', { fontFamily: FONT, fontSize: '15px', color: '#c78212', letterSpacing: 2 })
      .setOrigin(1, 0)
      .setDepth(2);
    this.pointText = this.add
      .text(120, 100, '', { fontFamily: FONT, fontSize: '13px', color: '#2f9e63', letterSpacing: 1 })
      .setDepth(2);

    for (let i = 0; i < ATTRIBUTES.length; i++) {
      this.rowTexts.push(
        this.add
          .text(144, 178 + i * 104, '', {
            fontFamily: FONT,
            fontSize: '13px',
            color: '#5a4227',
            lineSpacing: 6,
            letterSpacing: 1,
          })
          .setDepth(2),
      );
    }

    this.toolText = this.add
      .text(120, 500, '', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#5a4227',
        lineSpacing: 6,
        wordWrap: { width: 520 },
        letterSpacing: 1,
      })
      .setDepth(2);
    this.questText = this.add
      .text(120, 552, '', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#7a5a3c',
        lineSpacing: 6,
        wordWrap: { width: 540 },
        letterSpacing: 1,
      })
      .setDepth(2);
    // Clues are what the player understood, not what they collected. An ending
    // reads them, so the sheet is where a run's story becomes visible.
    this.clueText = this.add
      .text(700, 500, '', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#5a4227',
        lineSpacing: 6,
        wordWrap: { width: 460 },
        letterSpacing: 1,
      })
      .setDepth(2);
    this.statusText = this.add
      .text(640, 682, '', { fontFamily: FONT, fontSize: '12px', color: '#2f9e63', letterSpacing: 2 })
      .setOrigin(0.5, 0)
      .setDepth(2);

    label(this, 120, 660, '1 / 2 / 3  RAISE AN ATTRIBUTE     C OR ESC  CLOSE', {
      size: 11,
      color: UI.inkSoft,
      spacing: 3,
    }).setDepth(2);

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'c' || event.key === 'C') {
        this.close();
        return;
      }
      const slot = /^[1-3]$/.test(event.key) ? Number(event.key) - 1 : -1;
      if (slot < 0) return;
      this.spend(slot);
    });

    this.render();
  }

  private spend(slot: number): void {
    const profile = session.profile;
    const key = ATTRIBUTES[slot];
    if (!profile || !key) return;

    const check = canUpgrade(profile, key);
    if (!check.ok) {
      this.statusText.setText(`${ATTRIBUTE_INFO[key].name}: ${check.reason}`);
      this.statusText.setColor('#d6493a');
      return;
    }
    if (!upgrade(profile, key)) return;
    const rank = rankOf(profile, key);
    this.statusText.setText(
      `${ATTRIBUTE_INFO[key].name} ${rank} — ${ATTRIBUTE_INFO[key].ranks[rank - 1]}`,
    );
    this.statusText.setColor('#2f9e63');
    this.render();
  }

  private render(): void {
    const profile = session.profile;
    if (!profile) return;

    const level = levelForXp(profile.xp);
    const next = LEVEL_XP[level] ?? null;
    const points = pointsAvailable(profile);
    this.headerText.setText(
      `LEVEL ${level}${next === null ? '   ·   MAX' : `   ·   ${profile.xp} / ${next} XP`}`,
    );
    this.creditText.setText(`${profile.credits} CR`);
    this.pointText.setText(
      points > 0
        ? `You have ${points} attribute point${points === 1 ? '' : 's'} to spend.`
        : 'No attribute points yet. Solve puzzles and finish quests.',
    );
    this.pointText.setColor(points > 0 ? '#2f9e63' : '#8a6a4a');

    const g = this.staticGfx;
    g.clear();
    g.lineStyle(1, UI.heading, 0.2);
    g.lineBetween(120, 124, 1160, 124);

    // Experience bar: a square track, one bright fill.
    const from = LEVEL_XP[level - 1] ?? 0;
    const to = next ?? from + 1;
    const ratio = next === null ? 1 : Math.max(0, Math.min(1, (profile.xp - from) / (to - from)));
    g.fillStyle(UI.track, 1);
    g.fillRoundedRect(120, 132, 1040, 10, 5);
    g.fillStyle(UI.mint, 1);
    g.fillRoundedRect(120, 132, Math.max(1040 * ratio, 10), 10, 5);

    ATTRIBUTES.forEach((key, index) => {
      const info = ATTRIBUTE_INFO[key];
      const rank = rankOf(profile, key);
      const y = 162 + index * 104;
      panel(g, 120, y, 1040, 92, { fillAlpha: 0.6, ticks: false });

      for (let i = 0; i < MAX_RANK; i++) {
        g.fillStyle(i < rank ? UI.heading : 0xe3d3b4, 1);
        g.fillRoundedRect(980 + i * 40, y + 22, 30, 10, 5);
        g.lineStyle(2, UI.edge, 0.5);
      }
      g.lineStyle(1, UI.heading, 0.35);
      g.strokeRect(980.5, y + 22.5, 30, 8);

      const line = this.rowTexts[index];
      line.setPosition(144, y + 16);
      line.setText(
        [
          `${index + 1}   ${info.name.toUpperCase()}   ${rank}/${MAX_RANK}`,
          `    now:  ${info.ranks[rank - 1]}`,
          rank < MAX_RANK ? `    next: ${info.ranks[rank]}` : '    next: —',
        ].join('\n'),
      );
    });

    g.lineStyle(1, UI.heading, 0.2);
    g.lineBetween(120, 480, 1160, 480);

    const tools = profile.tools.length > 0 ? profile.tools.join(', ') : 'none';
    this.toolText.setText(
      `TOOLS   ${tools}\nCODE    ${codeFragmentsHeld(profile)}/${CODE_FRAGMENTS.length} fragments`,
    );

    const quests = session.sim ? questLog(session.sim.state) : [];
    const lines = quests.map((q) => `${q.done ? '✓' : '·'} ${q.text}`);
    this.questText.setText(
      quests.length === 0 ? 'NO QUESTS ON THIS DECK' : `QUESTS\n${lines.join('\n')}`,
    );

    const clues = discoveredClues(profile);
    const shown = clues.slice(0, 8).map((clue) => `· ${clue.title}`);
    const more = clues.length > shown.length ? `\n+ ${clues.length - shown.length} more` : '';
    this.clueText.setText(
      clues.length === 0
        ? 'CLUES\nNobody has told you anything yet.'
        : `CLUES  ${clues.length}\n${shown.join('\n')}${more}`,
    );
  }

  private close(): void {
    this.scene.resume('UIScene');
    this.scene.resume('LevelScene');
    this.scene.stop();
  }
}
