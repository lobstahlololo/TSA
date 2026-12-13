/**
 * LevelScene — draws the level and drives the simulation.
 * Owns: input routing, fixed stepping, camera per room, and all world drawing.
 * Does not own: rules (core/sim.ts) or the HUD (UIScene).
 *
 * Visual note: this is a grey-box prototype. Shapes are drawn in code on purpose,
 * so no art asset is mistaken for final work. Replace the draw* methods at the art pass.
 */

import Phaser from 'phaser';
import { MAX_HOLOGRAM_SLOTS } from '../core/constants';
import type { NpcDef } from '../core/level';
import { createProfile } from '../core/profile';
import { FixedStepper } from '../core/stepper';
import { Sim } from '../core/sim';
import { hologramHolds, roomAt } from '../core/world';
import { DEFAULT_KEYMAP } from '../data/keymap';
import { FIRST_LEVEL, levelById } from '../data/levels';
import { InputSource } from '../systems/inputSource';
import { writeSave } from '../systems/saveStore';
import { session } from '../systems/session';

const VIEW_W = 1280;
const VIEW_H = 720;

const COLORS = {
  floor: 0x101a26,
  grid: 0x17283a,
  wall: 0x1d2a3a,
  wallEdge: 0x35506b,
  door: 0x8a4a1f,
  doorEdge: 0xf0a860,
  plateIdle: 0x24344a,
  plateOn: 0x1f6f6a,
  player: 0xf2b45c,
  playerDark: 0x2a3444,
  ghost: 0x6fe3ff,
  ghostLine: 0x9df2ff,
  machine: 0x2c3f57,
  machineOn: 0x37d6a4,
  exit: 0x2a5f4a,
};

export class LevelScene extends Phaser.Scene {
  private sim!: Sim;
  private stepper = new FixedStepper();
  private keys!: InputSource;
  private gfx!: Phaser.GameObjects.Graphics;
  private roomLabel!: Phaser.GameObjects.Text;
  private currentRoomId = '';
  private frameCount = 0;
  private blockInputFrames = 0;
  private transitioning = false;
  private holoLabels: Phaser.GameObjects.Text[] = [];

  constructor() {
    super('LevelScene');
  }

  create(): void {
    const data = this.scene.settings.data as { levelId?: string; roomId?: string } | undefined;
    const level = (data?.levelId ? levelById(data.levelId) : undefined) ?? FIRST_LEVEL;
    // The profile outlives the level: experience, ranks, tools, and flags.
    session.profile ??= createProfile();
    // A resumed run enters the room it was saved in. An unknown room falls back
    // to the level's own spawn, so a renamed room can never strand a save.
    this.sim = new Sim(level, data?.roomId, session.profile);
    session.sim = this.sim;
    this.stepper.reset();
    this.transitioning = false;
    this.holoLabels = [];
    this.keys = new InputSource(this, DEFAULT_KEYMAP);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, level.size.w, level.size.h);
    cam.setBackgroundColor('#070b12');
    cam.fadeIn(300, 7, 11, 18);

    this.gfx = this.add.graphics().setDepth(10);
    this.buildStaticText();
    this.snapCamera();

    if (!this.scene.isActive('UIScene')) this.scene.launch('UIScene');

    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.keys.reset();
      this.stepper.reset();
      this.blockInputFrames = 2;
    });

    this.render();
    // Entering a level is a checkpoint. The save now names this deck.
    this.autosave();

    if (import.meta.env.DEV) {
      window.__HOLO__ = { sim: this.sim, scene: this, ready: true, frames: 0 };
    }
  }

  override update(_time: number, delta: number): void {
    if (!this.sim) return;
    this.frameCount++;
    if (import.meta.env.DEV && window.__HOLO__) window.__HOLO__.frames = this.frameCount;

    if (this.blockInputFrames > 0) {
      this.blockInputFrames--;
    } else if (this.keys.justPressed('pause')) {
      this.openPause();
      return;
    } else {
      if (this.keys.justPressed('record')) {
        if (this.sim.isRecording) this.sim.stopRecording();
        else this.sim.startRecording();
      }
      if (this.keys.justPressed('deploy')) this.sim.deployHologram();
      if (this.keys.justPressed('cancel')) this.sim.cancelHologram();
      if (this.keys.justPressed('reset')) this.sim.resetFloor();
      if (this.keys.justPressed('character')) {
        this.openOverlay('CharacterScene');
        return;
      }
    }

    const input = this.keys.frame();
    const steps = this.stepper.addFrame(delta);
    for (let i = 0; i < steps; i++) {
      this.sim.step(i === 0 ? input : { ...input, interactDown: false });
      if (i === 0) this.keys.consumeInteract();
    }

    this.render();
    this.followRoom();
    this.updateLabels();

    if (this.sim.state.dialogue && !this.scene.isActive('DialogueScene')) {
      this.openOverlay('DialogueScene');
      return;
    }

    // An ending is not a level change: the story stops here.
    if (this.sim.state.ending && !this.scene.isActive('EndingScene')) {
      this.openOverlay('EndingScene');
      return;
    }

    if (this.sim.state.completed && !this.transitioning) this.beginTransition();
  }

  /**
   * Level change: fade out, restart the scene with the next level id.
   * The HUD scene stays alive and re-reads session.sim.
   */
  private beginTransition(): void {
    this.transitioning = true;
    const next = this.sim.level.nextLevelId;
    this.cameras.main.fadeOut(450, 7, 11, 18);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (next && levelById(next)) this.scene.restart({ levelId: next });
      else this.cameras.main.fadeIn(300, 7, 11, 18);
    });
  }

  /** Opens a paused overlay (dialogue, character sheet, ending). */
  private openOverlay(key: 'DialogueScene' | 'CharacterScene' | 'EndingScene'): void {
    this.keys.reset();
    this.scene.pause('UIScene');
    this.scene.launch(key);
    this.scene.pause();
  }

  // ------------------------------------------------------------------ camera

  private snapCamera(): void {
    const s = this.sim.state;
    const room = roomAt(s.level, s.player.x + s.player.w / 2, s.player.y + s.player.h / 2);
    this.currentRoomId = room.id;
    this.cameras.main.centerOn(room.rect.x + VIEW_W / 2, room.rect.y + VIEW_H / 2);
    this.roomLabel.setText(room.name.toUpperCase());
  }

  /** One screen per puzzle, so the whole puzzle is always visible. */
  private followRoom(): void {
    const s = this.sim.state;
    const room = roomAt(s.level, s.player.x + s.player.w / 2, s.player.y + s.player.h / 2);
    if (room.id === this.currentRoomId) return;
    this.currentRoomId = room.id;
    this.cameras.main.pan(
      room.rect.x + VIEW_W / 2,
      room.rect.y + VIEW_H / 2,
      280,
      'Sine.easeInOut',
      true,
    );
    this.roomLabel.setText(room.name.toUpperCase());
    // A room change is the checkpoint. Puzzle state is not saved, so resuming
    // always starts this room fresh, with the profile intact.
    this.autosave();
  }

  /** Writes the profile and the current room, and tells the HUD it happened. */
  private autosave(): void {
    const s = this.sim.state;
    const room = roomAt(s.level, s.player.x + s.player.w / 2, s.player.y + s.player.h / 2);
    if (writeSave(s.profile, s.level.id, room.id)) session.savedTick = s.tick;
  }

  // ------------------------------------------------------------------- text

  private buildStaticText(): void {
    const signStyle = { fontFamily: 'monospace', fontSize: '18px', color: '#7fd9ff' };
    const bodyStyle = {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#5f86a3',
      lineSpacing: 5,
    };
    for (const sign of this.sim.state.level.signs) {
      this.add.text(sign.x, sign.y, sign.title, signStyle).setDepth(12);
      this.add.text(sign.x, sign.y + 26, sign.lines.join('\n'), bodyStyle).setDepth(12);
    }
    for (const machine of this.sim.state.level.machines) {
      this.add
        .text(
          machine.rect.x + machine.rect.w / 2,
          machine.rect.y - 20,
          `${machine.verb.toUpperCase()} · ${machine.label}`,
          { fontFamily: 'monospace', fontSize: '11px', color: '#96b7cd' },
        )
        .setOrigin(0.5, 0.5)
        .setDepth(12);
    }

    for (const npc of this.sim.state.level.npcs ?? []) {
      this.add
        .text(npc.x + 17, npc.y - 26, `${npc.name.toUpperCase()} · ${npc.role}`, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: npc.hologram ? '#9df2ff' : '#c9b8a0',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(12);
    }

    for (let i = 0; i < MAX_HOLOGRAM_SLOTS; i++) {
      this.holoLabels.push(
        this.add
          .text(0, 0, 'HOLOGRAM', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9df2ff',
          })
          .setOrigin(0.5, 0.5)
          .setDepth(14)
          .setVisible(false),
      );
    }

    this.roomLabel = this.add
      .text(VIEW_W / 2, 40, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#4b6b84',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(20);
  }

  private updateLabels(): void {
    const poses = this.sim.hologramPoses();
    this.holoLabels.forEach((label, index) => {
      const pose = poses[index];
      if (!pose) {
        label.setVisible(false);
        return;
      }
      label.setVisible(true);
      label.setPosition(pose.x + 17, pose.y - 12);
    });
  }

  // ------------------------------------------------------------------ render

  private render(): void {
    const s = this.sim.state;
    const g = this.gfx;
    g.clear();

    this.drawFloor(g);
    this.drawExit(g);
    for (const plate of s.plates) this.drawPlate(g, plate.def.rect, plate.pressedBy !== null);
    for (const door of s.doors) this.drawDoor(g, door.def.rect, door.open);
    for (const machine of s.machines) {
      if (machine.def.type === 'console') {
        this.drawConsole(
          g,
          machine.def.rect,
          machine.heldByPlayer || hologramHolds(this.sim.state, machine.def.id),
        );
      } else if (machine.def.type === 'switch' || machine.def.type === 'reboot') {
        if (machine.def.endsGame) this.drawEndingSwitch(g, machine.def.rect, machine.armed);
        else this.drawSwitch(g, machine.def.rect, machine.pulseMs > 0);
      } else if (machine.def.type === 'cycle') {
        this.drawCycle(g, machine.def.rect, machine.stage, machine.def.doors.length);
      }
    }
    this.drawWalls(g);

    for (const npc of s.level.npcs ?? []) this.drawNpc(g, npc);

    const poses = this.sim.hologramPoses();
    poses.forEach((pose, index) => {
      const alpha = 0.42 + 0.1 * Math.sin(this.frameCount * 0.05 + index * 1.7);
      this.drawActor(g, pose.x, pose.y, pose.facing, pose.anim, alpha, true);
    });
    const player = s.player;
    this.drawActor(g, player.x, player.y, player.facing, player.anim, 1, false);

    if (s.buffer) {
      g.fillStyle(0xff4d5a, 0.9);
      g.fillCircle(player.x + player.w / 2, player.y - 16, 5);
    }
  }

  private drawFloor(g: Phaser.GameObjects.Graphics): void {
    const level = this.sim.state.level;
    for (const room of level.rooms) {
      g.fillStyle(COLORS.floor, 1);
      g.fillRect(room.rect.x + 40, room.rect.y + 40, room.rect.w - 80, room.rect.h - 120);
    }
    g.lineStyle(1, COLORS.grid, 0.7);
    for (let x = 40; x <= level.size.w; x += 80) g.lineBetween(x, 40, x, 640);
    for (let y = 80; y <= 600; y += 80) g.lineBetween(0, y, level.size.w, y);
  }

  private drawWalls(g: Phaser.GameObjects.Graphics): void {
    for (const wall of this.sim.state.level.walls) {
      g.fillStyle(COLORS.wall, 1);
      g.fillRect(wall.x, wall.y, wall.w, wall.h);
      g.lineStyle(1.5, COLORS.wallEdge, 1);
      g.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);
    }
  }

  private drawDoor(g: Phaser.GameObjects.Graphics, rect: { x: number; y: number; w: number; h: number }, open: boolean): void {
    if (open) {
      g.fillStyle(0x0e2a38, 0.8);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(2, 0x4be0ff, 0.9);
      g.lineBetween(rect.x + 5, rect.y + 6, rect.x + 5, rect.y + rect.h - 6);
      g.lineBetween(rect.x + rect.w - 5, rect.y + 6, rect.x + rect.w - 5, rect.y + rect.h - 6);
    } else {
      g.fillStyle(COLORS.door, 1);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(2, COLORS.doorEdge, 1);
      g.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
      g.lineStyle(2, 0x2a1608, 0.5);
      for (let y = rect.y + 10; y < rect.y + rect.h - 4; y += 14) {
        g.lineBetween(rect.x + 5, y, rect.x + rect.w - 5, y);
      }
    }
  }

  private drawPlate(g: Phaser.GameObjects.Graphics, rect: { x: number; y: number; w: number; h: number }, pressed: boolean): void {
    g.fillStyle(pressed ? COLORS.plateOn : COLORS.plateIdle, 1);
    g.fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 12);
    g.lineStyle(2, pressed ? 0x63f2d8 : 0x3c5872, 1);
    g.strokeRoundedRect(rect.x, rect.y, rect.w, rect.h, 12);
    g.lineStyle(2, pressed ? 0x9dfbe8 : 0x36506b, pressed ? 0.95 : 0.55);
    g.strokeCircle(rect.x + rect.w / 2, rect.y + rect.h / 2, Math.min(rect.w, rect.h) * 0.26);
  }

  private drawConsole(g: Phaser.GameObjects.Graphics, rect: { x: number; y: number; w: number; h: number }, live: boolean): void {
    g.fillStyle(COLORS.machine, 1);
    g.fillRoundedRect(rect.x, rect.y, rect.w, rect.h, 8);
    g.lineStyle(2, live ? COLORS.machineOn : 0x3f5d7a, 1);
    g.strokeRoundedRect(rect.x, rect.y, rect.w, rect.h, 8);
    g.fillStyle(live ? 0x2ea77e : 0x16222f, 1);
    g.fillRect(rect.x + 10, rect.y + 10, rect.w - 20, rect.h - 34);
    g.fillStyle(live ? COLORS.machineOn : 0x2a3d50, 1);
    g.fillCircle(rect.x + rect.w / 2, rect.y + rect.h - 12, 5);
  }

  private drawSwitch(g: Phaser.GameObjects.Graphics, rect: { x: number; y: number; w: number; h: number }, fired: boolean): void {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    g.fillStyle(COLORS.machine, 1);
    g.fillCircle(cx, cy, rect.w / 2);
    g.lineStyle(2, fired ? 0xffd166 : 0x3f5d7a, 1);
    g.strokeCircle(cx, cy, rect.w / 2);
    g.fillStyle(fired ? 0xffd166 : 0x2a3d50, 1);
    g.fillCircle(cx, cy, rect.w / 4);
  }

  private drawCycle(g: Phaser.GameObjects.Graphics, rect: { x: number; y: number; w: number; h: number }, stage: number, doorCount: number): void {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    g.fillStyle(COLORS.machine, 1);
    g.fillCircle(cx, cy, rect.w / 2);
    g.lineStyle(2, stage > 0 ? 0x4be0ff : 0x3f5d7a, 1);
    g.strokeCircle(cx, cy, rect.w / 2);
    for (let i = 0; i < doorCount; i++) {
      const lit = stage === i + 1;
      g.fillStyle(lit ? 0x4be0ff : 0x21344a, 1);
      g.fillCircle(cx, cy - 16 + i * 14, 4);
    }
    g.lineStyle(2, 0x9df2ff, 0.5);
    g.lineBetween(cx - 6, cy + 14, cx + 6, cy + 14);
  }

  /** An ending machine reads as a warning, not as another switch. */
  private drawEndingSwitch(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    armed: boolean,
  ): void {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    g.fillStyle(0x2a1a22, 1);
    g.fillCircle(cx, cy, rect.w / 2);
    g.lineStyle(2, armed ? 0xff8f7a : 0x8a5a63, 1);
    g.strokeCircle(cx, cy, rect.w / 2);
    g.lineStyle(1.5, armed ? 0xffc2b2 : 0x6b4550, 0.9);
    g.strokeCircle(cx, cy, rect.w / 2 - 8);
    g.fillStyle(armed ? 0xff8f7a : 0x4a2f36, 1);
    g.fillCircle(cx, cy, rect.w / 5);
  }

  private drawExit(g: Phaser.GameObjects.Graphics): void {
    const exit = this.sim.state.level.exit.rect;
    const done = this.sim.state.completed;
    g.fillStyle(done ? 0x2f8f6a : COLORS.exit, done ? 0.95 : 0.5);
    g.fillRect(exit.x, exit.y, exit.w, exit.h);
    g.lineStyle(2, done ? 0x8ff2c8 : 0x4d9d7e, 1);
    g.strokeRect(exit.x + 1, exit.y + 1, exit.w - 2, exit.h - 2);
    g.lineStyle(1, 0x8ff2c8, 0.4);
    for (let y = exit.y + 12; y < exit.y + exit.h; y += 22) {
      g.lineBetween(exit.x + 8, y, exit.x + exit.w - 8, y);
    }
  }

  /** Townspeople get antennae and their own colour, so they read as aliens. */
  private drawNpc(g: Phaser.GameObjects.Graphics, npc: NpcDef): void {
    const color = npc.color ?? 0x8fb7c9;
    const x = npc.x;
    const y = npc.y;
    const alpha = npc.hologram ? 0.55 : 1;
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(x + 17, y + 44, 30, 10);
    g.fillStyle(color, alpha);
    g.fillRoundedRect(x + 4, y + 6, 26, 30, 9);
    g.fillStyle(0x16222f, 0.85);
    g.fillRect(x + 11, y + 14, 12, 6);
    g.lineStyle(1.5, npc.hologram ? 0x9df2ff : 0x1a2430, 0.9);
    g.strokeRoundedRect(x + 4, y + 6, 26, 30, 9);
    g.lineStyle(2, color, alpha);
    g.lineBetween(x + 12, y + 6, x + 8, y - 8);
    g.lineBetween(x + 22, y + 6, x + 26, y - 8);
    g.fillStyle(color, alpha);
    g.fillCircle(x + 8, y - 9, 3);
    g.fillCircle(x + 26, y - 9, 3);
  }

  /** One body drawing for player and hologram, so their shapes always match. */
  private drawActor(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    facing: number,
    anim: string,
    alpha: number,
    ghost: boolean,
  ): void {
    const cx = x + 17;
    const cy = y + 24;
    const bob = anim === 'walk' ? Math.sin(this.frameCount * 0.5) * 1.6 : 0;
    const bodyColor = ghost ? COLORS.ghost : COLORS.player;
    const lineColor = ghost ? COLORS.ghostLine : 0xffe0a3;

    g.fillStyle(0x000000, ghost ? 0.1 : 0.28);
    g.fillEllipse(cx, y + 44, 30, 10);

    g.fillStyle(bodyColor, ghost ? 0.32 * alpha : 1);
    g.fillRoundedRect(x + 4, y + 5 + bob, 26, 32, 9);

    g.fillStyle(ghost ? 0x0d3a4a : COLORS.playerDark, ghost ? 0.45 : 1);
    g.fillRect(x + 9, y + 21 + bob, 16, 5);

    g.fillStyle(ghost ? COLORS.ghostLine : 0x1a2430, ghost ? 0.75 : 1);
    const visorX = facing >= 0 ? x + 19 : x + 7;
    g.fillRect(visorX, y + 10 + bob, 8, 6);

    g.lineStyle(1.5, lineColor, ghost ? 0.85 : 0.55);
    g.strokeRoundedRect(x + 4, y + 5 + bob, 26, 32, 9);

    if (ghost) {
      // Scanlines and a dashed ring: the hologram reads as a copy even in grayscale.
      g.lineStyle(1, COLORS.ghostLine, 0.22);
      for (let i = 6; i < 36; i += 4) g.lineBetween(x + 6, y + 5 + i, x + 28, y + 5 + i);
      g.lineStyle(1.5, COLORS.ghostLine, 0.55);
      const radius = 30;
      for (let i = 0; i < 12; i += 2) {
        const a0 = (i / 12) * Math.PI * 2;
        const a1 = ((i + 1) / 12) * Math.PI * 2;
        g.lineBetween(
          cx + Math.cos(a0) * radius,
          cy + Math.sin(a0) * radius * 0.7,
          cx + Math.cos(a1) * radius,
          cy + Math.sin(a1) * radius * 0.7,
        );
      }
    }
  }

  // ------------------------------------------------------------------- pause

  private openPause(): void {
    this.keys.reset();
    this.scene.pause('UIScene');
    this.scene.launch('PauseScene');
    this.scene.pause();
  }
}
