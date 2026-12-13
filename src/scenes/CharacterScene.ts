/**
 * CharacterScene — the character sheet and the only place a point is spent.
 * Owns: showing experience, ranks, tools, credits, and open quests.
 * Does not own: what a rank does. That is sim.ts, and the text here says it.
 *
 * Layout: one row per attribute. Rank pips, the effect you have now, and the
 * effect the next rank adds. A player should never have to guess a rank.
 */

import Phaser from 'phaser';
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

const MONO = 'monospace';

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
    this.add.rectangle(0, 0, 1280, 720, 0x03070d, 0.88).setOrigin(0, 0).setDepth(0);
    // A solid sheet, so no level text shows through the numbers.
    const sheet = this.add.graphics().setDepth(1);
    sheet.fillStyle(0x060d15, 0.98);
    sheet.fillRoundedRect(96, 24, 1088, 672, 14);
    sheet.lineStyle(1.5, 0x25506b, 1);
    sheet.strokeRoundedRect(96, 24, 1088, 672, 14);
    this.staticGfx = this.add.graphics().setDepth(1);

    this.headerText = this.add
      .text(120, 52, '', { fontFamily: MONO, fontSize: '22px', color: '#bfe9ff' })
      .setDepth(2);
    this.creditText = this.add
      .text(1160, 58, '', { fontFamily: MONO, fontSize: '15px', color: '#ffd166' })
      .setOrigin(1, 0)
      .setDepth(2);
    this.pointText = this.add
      .text(120, 86, '', { fontFamily: MONO, fontSize: '14px', color: '#8ff2c8' })
      .setDepth(2);

    for (let i = 0; i < ATTRIBUTES.length; i++) {
      this.rowTexts.push(
        this.add
          .text(140, 150 + i * 104, '', {
            fontFamily: MONO,
            fontSize: '13px',
            color: '#9fc4da',
            lineSpacing: 5,
          })
          .setDepth(2),
      );
    }

    this.toolText = this.add
      .text(120, 476, '', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#8fbfd6',
        lineSpacing: 5,
        wordWrap: { width: 520 },
      })
      .setDepth(2);
    this.questText = this.add
      .text(120, 528, '', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#7fa9c2',
        lineSpacing: 5,
        wordWrap: { width: 540 },
      })
      .setDepth(2);
    // Clues are what the player understood, not what they collected. An ending
    // reads them, so the sheet is where a run's story becomes visible.
    this.clueText = this.add
      .text(700, 476, '', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#9fc4da',
        lineSpacing: 5,
        wordWrap: { width: 460 },
      })
      .setDepth(2);
    this.statusText = this.add
      .text(640, 682, '', { fontFamily: MONO, fontSize: '12px', color: '#8ff2c8' })
      .setOrigin(0.5, 0)
      .setDepth(2);

    this.add
      .text(120, 660, '1 / 2 / 3  raise an attribute     C or ESC  close', {
        fontFamily: MONO,
        fontSize: '12px',
        color: '#4f7f9c',
      })
      .setDepth(2);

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
      this.statusText.setColor('#ff9aa4');
      return;
    }
    if (!upgrade(profile, key)) return;
    const rank = rankOf(profile, key);
    this.statusText.setText(
      `${ATTRIBUTE_INFO[key].name} ${rank} — ${ATTRIBUTE_INFO[key].ranks[rank - 1]}`,
    );
    this.statusText.setColor('#8ff2c8');
    this.render();
  }

  private render(): void {
    const profile = session.profile;
    if (!profile) return;

    const level = levelForXp(profile.xp);
    const next = LEVEL_XP[level] ?? null;
    const points = pointsAvailable(profile);
    this.headerText.setText(
      `CHARACTER   ·   LEVEL ${level}${next === null ? '   (max)' : `   ·   ${profile.xp} / ${next} XP`}`,
    );
    this.creditText.setText(`${profile.credits} cr`);
    this.pointText.setText(
      points > 0
        ? `You have ${points} attribute point${points === 1 ? '' : 's'} to spend.`
        : 'No attribute points yet. Solve puzzles and finish quests.',
    );
    this.pointText.setColor(points > 0 ? '#8ff2c8' : '#5d7488');

    this.staticGfx.clear();
    // Experience bar
    const from = LEVEL_XP[level - 1] ?? 0;
    const to = next ?? from + 1;
    const ratio = next === null ? 1 : Math.max(0, Math.min(1, (profile.xp - from) / (to - from)));
    this.staticGfx.fillStyle(0x10202e, 1);
    this.staticGfx.fillRoundedRect(120, 108, 1040, 8, 4);
    this.staticGfx.fillStyle(0x4be0ff, 1);
    this.staticGfx.fillRoundedRect(120, 108, Math.max(1040 * ratio, 3), 8, 4);

    ATTRIBUTES.forEach((key, index) => {
      const info = ATTRIBUTE_INFO[key];
      const rank = rankOf(profile, key);
      const y = 150 + index * 104;
      this.staticGfx.fillStyle(0x081019, 0.9);
      this.staticGfx.fillRoundedRect(120, y - 12, 1040, 92, 8);
      this.staticGfx.lineStyle(1, 0x25506b, 0.9);
      this.staticGfx.strokeRoundedRect(120, y - 12, 1040, 92, 8);

      for (let i = 0; i < MAX_RANK; i++) {
        this.staticGfx.fillStyle(i < rank ? 0x4be0ff : 0x1c3247, 1);
        this.staticGfx.fillRoundedRect(980 + i * 40, y + 4, 30, 10, 5);
      }

      const line = this.rowTexts[index];
      line.setText(
        [
          `${index + 1}   ${info.name.toUpperCase()}   ${rank}/${MAX_RANK}`,
          `    now:  ${info.ranks[rank - 1]}`,
          rank < MAX_RANK ? `    next: ${info.ranks[rank]}` : '    next: —',
        ].join('\n'),
      );
    });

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
