/**
 * world.ts — the live state of one level, and the factory that builds it.
 * Owns: runtime object records, player body, hologram slots, dialogue, messages.
 * Does not own: rules (sim.ts), rendering (scenes), or level content (data/levels).
 *
 * Everything here is plain data. Nothing in this file imports Phaser, so the
 * whole simulation can be stepped inside a unit test.
 */

import { MAX_HOLOGRAM_SLOTS, PLAYER_H, PLAYER_W, TICKS_PER_SECOND } from './constants';
import type { Vec2, Rect } from './geometry';
import type { DoorDef, LevelData, MachineDef, PlateDef } from './level';
import { createProfile, rankOf, type PlayerProfile } from './profile';
import type { AnimState, Facing, Recording } from './recording';
import type { EndingId } from './story';

export type PressedBy = 'player' | 'hologram' | 'both' | null;

export interface DoorState {
  def: DoorDef;
  open: boolean;
  controlledByCycle: boolean;
}

export interface PlateState {
  def: PlateDef;
  pressedBy: PressedBy;
  /** Holography 2: a plate stays lit briefly after the copy steps off. */
  afterglowMs: number;
}

export interface MachineState {
  def: MachineDef;
  /** Switch pulse countdown, in ms. */
  pulseMs: number;
  heldByPlayer: boolean;
  /** Engineering 2: a console stays on after the player lets go. */
  clamped: boolean;
  /** Cycle stage: 0 = all doors shut, n = doors[n-1] open. */
  stage: number;
  /** An ending machine was pressed once. The next press commits. */
  armed: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: Facing;
  anim: AnimState;
  /** Machine the player is holding with E, if any. */
  heldMachineId: string | null;
}

export interface HologramState {
  recording: Recording;
  elapsedMs: number;
  /** Next event index to fire. */
  eventIndex: number;
  loop: boolean;
  loops: number;
  /** Machines this hologram is holding right now. Cleared at its own loop point. */
  holds: string[];
}

export interface RecordingBuffer {
  frames: import('./recording').RecordedFrame[];
  events: import('./recording').RecordedEvent[];
  startPos: Vec2;
}

export interface PromptInfo {
  /** 'machine' prompts use E; 'npc' prompts open a conversation. */
  kind: 'machine' | 'npc';
  id: string;
  label: string;
  verb: string;
  ready: boolean;
  /** Why the player cannot use it yet, if blocked. Always stated, never hidden. */
  blocked?: string;
}

export interface Notice {
  text: string;
  tick: number;
}

/** One narrated line, shown by the HUD. Research: story text, not a cutscene. */
export interface Subtitle {
  speaker?: string;
  text: string;
  tick: number;
}

export interface DialogueOption {
  id: string;
  label: string;
  locked: boolean;
  reason?: string;
}

export interface DialogueState {
  npcId: string;
  name: string;
  role: string;
  /** Latest reply. Empty until the first choice. */
  text: string;
  options: DialogueOption[];
  /** Every topic already used, so `once` topics disappear. */
  used: string[];
}

export interface QuestEntry {
  id: string;
  text: string;
  done: boolean;
  xp: number;
}

export interface SimState {
  level: LevelData;
  tick: number;
  player: PlayerState;
  doors: DoorState[];
  plates: PlateState[];
  machines: MachineState[];
  /** Signals computed from objects, gates, and latches, every step. */
  signals: Record<string, boolean>;
  latches: Record<string, boolean>;
  /** Countdown, in ms, for timer gates. */
  timers: Record<string, number>;
  holograms: HologramState[];
  hologramCap: number;
  /** Longest recording for this level, in ticks. */
  recordingCapTicks: number;
  buffer: RecordingBuffer | null;
  lastRecording: Recording | null;
  prompt: PromptInfo | null;
  notices: Notice[];
  completed: boolean;
  /** True when the reboot procedure has started. */
  rebooted: boolean;
  /** How long the reboot has held its memory plates, in ms. */
  rebootMs: number;
  /** Set once the player commits to an ending. The story is over. */
  ending: EndingId | null;
  /** Open conversation, or null. */
  dialogue: DialogueState | null;
  /** The line on screen now, and the lines waiting behind it. */
  subtitle: Subtitle | null;
  subtitleQueue: { speaker?: string; text: string }[];
  /** Beats already played, so a beat never repeats. */
  beatsShown: string[];
  /** Progression, carried between levels. */
  profile: PlayerProfile;
  /** Counters for the HUD and for later stats work. */
  recordingCount: number;
  hologramCount: number;
  loopCount: number;
}

export function playerRect(player: PlayerState): Rect {
  return { x: player.x, y: player.y, w: player.w, h: player.h };
}

/** Where a room places its occupant when the level starts or resets. */
export function roomEntry(room: LevelData['rooms'][number]): Vec2 {
  if (room.entry) return { x: room.entry.x, y: room.entry.y };
  return {
    x: room.rect.x + 90,
    y: room.rect.y + room.rect.h / 2 - PLAYER_H / 2,
  };
}

export function roomAt(level: LevelData, x: number, y: number): LevelData['rooms'][number] {
  const found = level.rooms.find(
    (room) =>
      x >= room.rect.x && x <= room.rect.x + room.rect.w && y >= room.rect.y && y <= room.rect.y + room.rect.h,
  );
  return found ?? level.rooms[0];
}

/**
 * Builds fresh state for a level.
 * `startRoomId` is used by tests and debug starts; normal play uses `spawn`.
 * `profile` carries experience and ranks in from the previous level.
 */
export function createState(
  level: LevelData,
  startRoomId?: string,
  profile: PlayerProfile = createProfile(),
): SimState {
  const startRoom = startRoomId ? level.rooms.find((r) => r.id === startRoomId) : undefined;
  const start = startRoom ? roomEntry(startRoom) : level.spawn;
  // Holography raises the camera count by one at rank 3, never above the ceiling.
  const bonusSlots = rankOf(profile, 'holography') >= 3 ? 1 : 0;
  const slots = Math.max(
    1,
    Math.min((level.hologramSlots ?? 1) + bonusSlots, MAX_HOLOGRAM_SLOTS),
  );
  const capMs = level.recordingCapMs ?? 12000;
  // Holography adds 3 s of recording per rank above 1.
  const bonusCapMs = (rankOf(profile, 'holography') - 1) * 3000;

  return {
    level,
    tick: 0,
    player: {
      x: start.x,
      y: start.y,
      w: PLAYER_W,
      h: PLAYER_H,
      facing: 1,
      anim: 'idle',
      heldMachineId: null,
    },
    doors: level.doors.map((def) => ({
      def,
      open: false,
      controlledByCycle: level.machines.some(
        (m) => m.type === 'cycle' && m.doors.includes(def.id),
      ),
    })),
    plates: level.plates.map((def) => ({ def, pressedBy: null, afterglowMs: 0 })),
    machines: level.machines.map((def) => ({
      def,
      pulseMs: 0,
      heldByPlayer: false,
      clamped: false,
      stage: 0,
      armed: false,
    })),
    signals: {},
    latches: {},
    timers: {},
    holograms: [],
    hologramCap: slots,
    recordingCapTicks: Math.round(((capMs + bonusCapMs) / 1000) * TICKS_PER_SECOND),
    buffer: null,
    lastRecording: null,
    prompt: null,
    notices: [],
    completed: false,
    rebooted: false,
    rebootMs: 0,
    ending: null,
    dialogue: null,
    subtitle: null,
    subtitleQueue: [],
    beatsShown: [],
    profile,
    recordingCount: 0,
    hologramCount: 0,
    loopCount: 0,
  };
}

/** True when any active hologram is holding this machine. */
export function hologramHolds(state: SimState, machineId: string): boolean {
  return state.holograms.some((h) => h.holds.includes(machineId));
}

/** Objective progress for the character screen. Flags live in the profile. */
export function questLog(state: SimState): QuestEntry[] {
  return (state.level.objectives ?? []).map((objective) => ({
    id: objective.id,
    text: objective.text,
    done: state.profile.flags[`objective:${objective.id}`] === true,
    xp: objective.xp,
  }));
}
