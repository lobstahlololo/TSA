/**
 * LevelScene — draws the level and drives the simulation.
 * Owns: input routing, fixed stepping, camera per room, and all world drawing.
 * Does not own: rules (core/sim.ts) or the HUD (UIScene).
 *
 * Look: a deck drawn as a dark screen in deep space. Flat navy plates, one cyan
 * hairline per surface, square corners, and light only where it means something.
 * Characters are 16 x 24 pixel sprites (art/actors.ts) drawn at scale 2.
 */

import Phaser from 'phaser';
import { drawActor } from '../art/actors';
import { HUD, SPACE } from '../art/palette';
import { starfield } from '../art/ui';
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
const SPRITE = 2;

const COLORS = {
  floor: 0x0b1424,
  floorEdge: 0x1d2c46,
  grid: 0x152136,
  wall: 0x0c1422,
  wallTop: 0x1b2c46,
  wallEdge: 0x273f5e,
  rivet: 0x33506f,
  doorBody: 0x101a2b,
  seam: 0xffb454,
  machine: 0x0e1727,
  machineEdge: 0x2a4763,
  plate: 0x0f1929,
  plateOn: 0x133f45,
  exit: 0x10283a,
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
    cam.setBackgroundColor('#05060f');
    cam.fadeIn(300, 5, 6, 15);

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
    this.cameras.main.fadeOut(450, 5, 6, 15);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (next && levelById(next)) this.scene.restart({ levelId: next });
      else this.cameras.main.fadeIn(300, 5, 6, 15);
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
    this.roomLabel.setText(`${room.name.toUpperCase()}  ·  DECK ${s.level.number ?? 1}`);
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
    this.roomLabel.setText(`${room.name.toUpperCase()}  ·  DECK ${s.level.number ?? 1}`);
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
    const signStyle = {
      fontFamily: 'monospace',
      fontSize: '17px',
      color: '#8ef0ff',
      letterSpacing: 3,
    };
    const bodyStyle = {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#8f9bc0',
      lineSpacing: 6,
    };
    for (const sign of this.sim.state.level.signs) {
      this.add.text(sign.x, sign.y, sign.title.toUpperCase(), signStyle).setDepth(12);
      this.add.text(sign.x, sign.y + 28, sign.lines.join('\n'), bodyStyle).setDepth(12);
    }
    for (const machine of this.sim.state.level.machines) {
      this.add
        .text(
          machine.rect.x + machine.rect.w / 2,
          machine.rect.y - 20,
          `${machine.verb.toUpperCase()} · ${machine.label.toUpperCase()}`,
          { fontFamily: 'monospace', fontSize: '11px', color: '#b3c0dd', letterSpacing: 2 },
        )
        .setOrigin(0.5, 0.5)
        .setDepth(12);
    }

    for (const npc of this.sim.state.level.npcs ?? []) {
      this.add
        .text(npc.x + 17, npc.y - 26, `${npc.name.toUpperCase()} · ${npc.role.toUpperCase()}`, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: npc.hologram ? '#7fe3ff' : '#e9dcc6',
          letterSpacing: 2,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(12);
    }

    for (let i = 0; i < MAX_HOLOGRAM_SLOTS; i++) {
      this.holoLabels.push(
        this.add
          .text(0, 0, 'HOLOGRAM', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#7fe3ff',
            letterSpacing: 3,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(14)
          .setVisible(false),
      );
    }

    this.roomLabel = this.add
      .text(VIEW_W / 2, 42, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#5b6688',
        letterSpacing: 5,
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
      const pulse = 0.85 + 0.15 * Math.sin(this.frameCount * 0.05 + index * 1.7);
      this.drawActor(g, pose.x, pose.y, pose.facing, pose.anim, pulse, true);
    });
    const player = s.player;
    this.drawActor(g, player.x, player.y, player.facing, player.anim, 1, false);

    if (s.buffer) {
      g.fillStyle(HUD.danger, 0.95);
      g.fillRect(player.x + player.w / 2 - 5, player.y - 18, 10, 10);
      g.fillStyle(0x1a0a10, 1);
      g.fillRect(player.x + player.w / 2 - 2, player.y - 15, 4, 4);
    }
  }

  /** The deck: a dark plate on deep space, with the level's own star field behind. */
  private drawFloor(g: Phaser.GameObjects.Graphics): void {
    const level = this.sim.state.level;
    g.fillStyle(SPACE.void, 1);
    g.fillRect(0, 0, level.size.w, level.size.h);
    // Stars sit under the plates, so a gap in the deck reads as open space.
    starfield(g, level.size.w, level.size.h, 260, 31);

    for (const room of level.rooms) {
      const x = room.rect.x + 40;
      const y = room.rect.y + 40;
      const w = room.rect.w - 80;
      const h = room.rect.h - 120;
      g.fillStyle(COLORS.floor, 1);
      g.fillRect(x, y, w, h);
      // The plate edge: two lines, so the deck reads as a raised surface.
      g.lineStyle(2, COLORS.floorEdge, 1);
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.lineStyle(1, HUD.accent, 0.16);
      g.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);

      // Panel seams, 80 px apart, barely visible: the deck, not a grid paper.
      g.lineStyle(1, COLORS.grid, 0.9);
      for (let sx = x + 80; sx < x + w; sx += 80) g.lineBetween(sx, y + 2, sx, y + h - 2);
      for (let sy = y + 80; sy < y + h; sy += 80) g.lineBetween(x + 2, sy, x + w - 2, sy);

      // Corner ticks, the one bright detail per room edge.
      g.lineStyle(1, HUD.accent, 0.35);
      const t = 14;
      g.lineBetween(x, y, x + t, y);
      g.lineBetween(x, y, x, y + t);
      g.lineBetween(x + w, y, x + w - t, y);
      g.lineBetween(x + w, y, x + w, y + t);
      g.lineBetween(x, y + h, x + t, y + h);
      g.lineBetween(x, y + h, x, y + h - t);
      g.lineBetween(x + w, y + h, x + w - t, y + h);
      g.lineBetween(x + w, y + h, x + w, y + h - t);
    }
  }

  private drawWalls(g: Phaser.GameObjects.Graphics): void {
    for (const wall of this.sim.state.level.walls) {
      g.fillStyle(COLORS.wall, 1);
      g.fillRect(wall.x, wall.y, wall.w, wall.h);
      // Lit top edge: the key light is upper right, so the top face catches it.
      g.fillStyle(COLORS.wallTop, 1);
      g.fillRect(wall.x, wall.y, wall.w, 2);
      g.lineStyle(1, HUD.accent, 0.4);
      g.lineBetween(wall.x, wall.y + 0.5, wall.x + wall.w, wall.y + 0.5);
      g.lineStyle(1, COLORS.wallEdge, 0.8);
      g.lineBetween(wall.x, wall.y + wall.h - 0.5, wall.x + wall.w, wall.y + wall.h - 0.5);
      g.fillStyle(COLORS.rivet, 0.65);
      for (let x = wall.x + 12; x < wall.x + wall.w - 6; x += 32) {
        g.fillRect(x, wall.y + 6, 2, 2);
      }
    }
  }

  private drawDoor(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    open: boolean,
  ): void {
    if (open) {
      // Open: the frame stays, the panel is gone, brackets mark the threshold.
      g.fillStyle(0x070d18, 0.9);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(1, HUD.accent, 0.55);
      const t = 8;
      g.lineBetween(rect.x + 3, rect.y + 3, rect.x + 3 + t, rect.y + 3);
      g.lineBetween(rect.x + 3, rect.y + 3, rect.x + 3, rect.y + 3 + t);
      g.lineBetween(rect.x + rect.w - 3, rect.y + 3, rect.x + rect.w - 3 - t, rect.y + 3);
      g.lineBetween(rect.x + rect.w - 3, rect.y + 3, rect.x + rect.w - 3, rect.y + 3 + t);
      g.lineBetween(rect.x + 3, rect.y + rect.h - 3, rect.x + 3 + t, rect.y + rect.h - 3);
      g.lineBetween(rect.x + 3, rect.y + rect.h - 3, rect.x + 3, rect.y + rect.h - 3 - t);
      g.lineBetween(rect.x + rect.w - 3, rect.y + rect.h - 3, rect.x + rect.w - 3 - t, rect.y + rect.h - 3);
      g.lineBetween(rect.x + rect.w - 3, rect.y + rect.h - 3, rect.x + rect.w - 3, rect.y + rect.h - 3 - t);
    } else {
      g.fillStyle(COLORS.doorBody, 1);
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
      g.lineStyle(1, COLORS.machineEdge, 1);
      g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
      // Hazard seam: one amber strip, the closed door's only light.
      g.fillStyle(COLORS.seam, 0.9);
      g.fillRect(rect.x + rect.w / 2 - 1, rect.y + 6, 2, rect.h - 12);
      g.fillStyle(COLORS.seam, 0.35);
      for (let y = rect.y + 10; y < rect.y + rect.h - 8; y += 12) {
        g.fillRect(rect.x + 4, y, rect.w - 8, 1);
      }
    }
  }

  private drawPlate(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    pressed: boolean,
  ): void {
    const light = pressed ? HUD.mint : HUD.accent;
    g.fillStyle(pressed ? COLORS.plateOn : COLORS.plate, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);
    g.lineStyle(2, light, pressed ? 1 : 0.45);
    g.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
    g.lineStyle(1, light, pressed ? 0.95 : 0.3);
    g.strokeRect(rect.x + 6, rect.y + 6, rect.w - 12, rect.h - 12);
    g.fillStyle(light, pressed ? 0.9 : 0.35);
    g.fillRect(rect.x + rect.w / 2 - 6, rect.y + rect.h / 2 - 2, 12, 4);
  }

  private drawConsole(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    live: boolean,
  ): void {
    g.fillStyle(COLORS.machine, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);
    g.lineStyle(1, live ? HUD.mint : COLORS.machineEdge, 1);
    g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    // Screen: dark, with three readout bars. Live turns them mint.
    g.fillStyle(0x060d16, 1);
    g.fillRect(rect.x + 8, rect.y + 8, rect.w - 16, rect.h - 26);
    g.fillStyle(live ? HUD.mint : HUD.accent, live ? 0.95 : 0.4);
    const bars = [0.7, 0.45, 0.85];
    bars.forEach((width, i) => {
      g.fillRect(rect.x + 12, rect.y + 14 + i * 6, (rect.w - 24) * width, 2);
    });
    g.fillStyle(live ? HUD.mint : HUD.accent, live ? 1 : 0.45);
    g.fillRect(rect.x + rect.w / 2 - 3, rect.y + rect.h - 10, 6, 4);
  }

  private drawSwitch(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    fired: boolean,
  ): void {
    g.fillStyle(COLORS.machine, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);
    g.lineStyle(1, COLORS.machineEdge, 1);
    g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    g.lineStyle(2, fired ? HUD.mint : HUD.accent, fired ? 1 : 0.5);
    g.strokeRect(rect.x + 8, rect.y + 8, rect.w - 16, rect.h - 16);
    g.fillStyle(fired ? HUD.mint : HUD.accent, fired ? 1 : 0.5);
    g.fillRect(rect.x + rect.w / 2 - 4, rect.y + rect.h / 2 - 4, 8, 8);
  }

  private drawCycle(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    stage: number,
    doorCount: number,
  ): void {
    g.fillStyle(COLORS.machine, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);
    g.lineStyle(1, COLORS.machineEdge, 1);
    g.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    // A column of lamps: one per door, the lit one is where the cycle stands.
    for (let i = 0; i < doorCount; i++) {
      const lit = stage === i + 1;
      g.fillStyle(lit ? HUD.accent : 0x16263a, 1);
      g.fillRect(rect.x + 10, rect.y + 10 + i * 12, rect.w - 20, 8);
    }
    g.fillStyle(HUD.accent, 0.5);
    g.fillRect(rect.x + 10, rect.y + rect.h - 10, rect.w - 20, 2);
  }

  /** An ending machine reads as a warning, not as another switch. */
  private drawEndingSwitch(
    g: Phaser.GameObjects.Graphics,
    rect: { x: number; y: number; w: number; h: number },
    armed: boolean,
  ): void {
    const light = armed ? HUD.warn : HUD.danger;
    g.fillStyle(0x140b12, 1);
    g.fillRect(rect.x, rect.y, rect.w, rect.h);
    g.lineStyle(2, light, armed ? 1 : 0.7);
    g.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
    g.lineStyle(1, light, 0.5);
    g.strokeRect(rect.x + 8, rect.y + 8, rect.w - 16, rect.h - 16);
    // A diamond, so it can never be read as a normal button.
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const r = Math.min(rect.w, rect.h) / 2 - 12;
    g.fillStyle(light, armed ? 0.95 : 0.6);
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.lineTo(cx + r, cy);
    g.lineTo(cx, cy + r);
    g.lineTo(cx - r, cy);
    g.closePath();
    g.fillPath();
  }

  private drawExit(g: Phaser.GameObjects.Graphics): void {
    const exit = this.sim.state.level.exit.rect;
    const done = this.sim.state.completed;
    const light = done ? HUD.mint : HUD.accent;
    g.fillStyle(done ? 0x0d3a2c : COLORS.exit, 1);
    g.fillRect(exit.x, exit.y, exit.w, exit.h);
    g.lineStyle(2, light, done ? 1 : 0.75);
    g.strokeRect(exit.x + 1, exit.y + 1, exit.w - 2, exit.h - 2);
    // Dashes down the middle: a way out, not a wall.
    g.fillStyle(light, done ? 1 : 0.6);
    for (let y = exit.y + 10; y < exit.y + exit.h - 6; y += 14) {
      g.fillRect(exit.x + exit.w / 2 - 1, y, 2, 8);
    }
    g.lineStyle(1, light, 0.5);
    g.lineBetween(exit.x + 6, exit.y + 6, exit.x + 6 + 8, exit.y + 6);
    g.lineBetween(exit.x + exit.w - 6, exit.y + 6, exit.x + exit.w - 14, exit.y + 6);
  }

  /** Townspeople are drawn from the same grid, in their own colour. */
  private drawNpc(g: Phaser.GameObjects.Graphics, npc: NpcDef): void {
    drawActor(g, npc.x + 2, npc.y, {
      look: 'npc',
      tint: npc.color ?? 0x8fb0c2,
      holo: npc.hologram === true,
      scale: SPRITE,
    });
  }

  /** Player and hologram share one sprite, so their shapes always match. */
  private drawActor(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    facing: number,
    anim: string,
    alpha: number,
    ghost: boolean,
  ): void {
    const step = anim === 'walk' && Math.sin(this.frameCount * 0.45) > 0 ? 1 : 0;
    drawActor(g, Math.round(x) + 1, Math.round(y), {
      look: 'player',
      dir: 'east',
      flip: facing < 0,
      holo: ghost,
      step,
      scale: SPRITE,
      alpha,
    });
  }

  // ------------------------------------------------------------------- pause

  private openPause(): void {
    this.keys.reset();
    this.scene.pause('UIScene');
    this.scene.launch('PauseScene');
    this.scene.pause();
  }
}
