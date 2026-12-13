/**
 * LevelScene — draws the level and drives the simulation.
 * Owns: input routing, fixed stepping, camera per room, and all world drawing.
 * Does not own: rules (core/sim.ts) or the HUD (UIScene).
 *
 * Look: a classic top-down map. Grass and a dirt road on the planet, a town of
 * brick and lane in the settlement, steel plate on the ship. The ground is drawn
 * once into its own layer; only moving parts are redrawn each frame.
 */

import Phaser from 'phaser';
import { drawActor } from '../art/actors';
import { HUD } from '../art/palette';
import {
  createMap,
  drawDoor,
  drawExit,
  drawMachine,
  drawPlate,
  themeFor,
  type ThemeName,
} from '../art/tiles';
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

export class LevelScene extends Phaser.Scene {
  private sim!: Sim;
  private stepper = new FixedStepper();
  private keys!: InputSource;
  private gfx!: Phaser.GameObjects.Graphics;
  private mapLayer: Phaser.GameObjects.GameObject[] = [];
  private theme: ThemeName = 'meadow';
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
    this.theme = themeFor(level.id);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, level.size.w, level.size.h);
    cam.setBackgroundColor('#05060f');
    cam.fadeIn(300, 5, 6, 15);

    // The ground never changes inside a level, so it is baked once into textures.
    for (const old of this.mapLayer) old.destroy();
    this.mapLayer = createMap(this, level, this.theme);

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
    // On a bright map, small text gets a light outline so it stays legible.
    const dark = this.theme !== 'deck';
    const ink = dark ? '#25301b' : '#dfe6f7';
    const halo = dark ? '#f4f8e6' : '#05060f';

    const signTitle = {
      fontFamily: 'monospace',
      fontSize: '17px',
      color: dark ? '#3b2b16' : '#d8f7ff',
      letterSpacing: 2,
    };
    const signBody = {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: dark ? '#5c4a30' : '#9fc4da',
      lineSpacing: 6,
    };
    for (const sign of this.sim.state.level.signs) {
      this.add.text(sign.x, sign.y, sign.title.toUpperCase(), signTitle).setDepth(12);
      this.add.text(sign.x, sign.y + 28, sign.lines.join('\n'), signBody).setDepth(12);
    }

    for (const machine of this.sim.state.level.machines) {
      this.add
        .text(
          machine.rect.x + machine.rect.w / 2,
          machine.rect.y - 18,
          `${machine.verb.toUpperCase()} · ${machine.label.toUpperCase()}`,
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: ink,
            letterSpacing: 2,
            stroke: halo,
            strokeThickness: 3,
          },
        )
        .setOrigin(0.5, 0.5)
        .setDepth(12);
    }

    for (const npc of this.sim.state.level.npcs ?? []) {
      this.add
        .text(npc.x + 17, npc.y - 26, `${npc.name.toUpperCase()} · ${npc.role.toUpperCase()}`, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: npc.hologram ? '#0d6b7a' : ink,
          letterSpacing: 2,
          stroke: halo,
          strokeThickness: 3,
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
            color: dark ? '#0d6b7a' : '#7fe3ff',
            letterSpacing: 3,
            stroke: halo,
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(14)
          .setVisible(false),
      );
    }

    // The room name sits in a dark chip, so it reads over bright ground.
    this.roomLabel = this.add
      .text(VIEW_W / 2, 46, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#3f2a16',
        letterSpacing: 3,
        backgroundColor: 'rgba(253,246,227,0.95)',
        padding: { left: 12, right: 12, top: 5, bottom: 5 },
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

    drawExit(g, s.level.exit.rect, s.completed, this.theme);
    for (const plate of s.plates) drawPlate(g, plate.def.rect, plate.pressedBy !== null, this.theme);
    for (const door of s.doors) drawDoor(g, door.def.rect, door.open, this.theme);
    for (const machine of s.machines) {
      const rect = machine.def.rect;
      if (machine.def.type === 'console') {
        const live = machine.heldByPlayer || hologramHolds(this.sim.state, machine.def.id);
        drawMachine(g, rect, 'console', live, this.theme);
      } else if (machine.def.type === 'cycle') {
        drawMachine(g, rect, 'cycle', machine.stage > 0, this.theme);
      } else if (machine.def.endsGame) {
        drawMachine(g, rect, 'ending', machine.armed, this.theme);
      } else {
        drawMachine(g, rect, 'switch', machine.pulseMs > 0, this.theme);
      }
    }

    for (const npc of s.level.npcs ?? []) this.drawNpc(g, npc);

    const poses = this.sim.hologramPoses();
    poses.forEach((pose, index) => {
      const pulse = 0.85 + 0.15 * Math.sin(this.frameCount * 0.05 + index * 1.7);
      this.drawActor(g, pose.x, pose.y, pose.facing, pose.anim, pulse, true);
    });
    const player = s.player;
    this.drawActor(g, player.x, player.y, player.facing, player.anim, 1, false);

    if (s.buffer) {
      // Recording light: one red dot above the player, and nothing else.
      g.fillStyle(0x1a0a10, 1);
      g.fillRect(player.x + player.w / 2 - 6, player.y - 20, 12, 12);
      g.fillStyle(HUD.danger, 1);
      g.fillRect(player.x + player.w / 2 - 4, player.y - 18, 8, 8);
    }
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
