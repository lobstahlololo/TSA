/**
 * level.ts — the shape of a level file, plus a validator.
 * Owns: the data contract for level content.
 * Does not own: runtime state (see world.ts) or rules (see sim.ts).
 *
 * Levels are data. A new puzzle should never need a new class.
 */

import { overlaps, type Rect, type Vec2 } from './geometry';
import type { Requirement } from './profile';

export interface DoorDef {
  id: string;
  rect: Rect;
  /** Signal name that opens the door while true. */
  channel: string;
  label: string;
}

/** Which bodies a plate can read. A hologram carries a memory signature; a body is a body. */
export type PlateAccepts = 'any' | 'player' | 'hologram';

export interface PlateDef {
  id: string;
  rect: Rect;
  /** Signal name that is true while a matching body stands on the plate. */
  channel: string;
  label: string;
  accepts?: PlateAccepts;
}

/**
 * Fields every machine shares. These are what the progression layer reads:
 *  - broken:     needs Engineering 3 (Repair) before it does anything
 *  - requiresTool: needs a tool in the pack (the reboot needs the spanner)
 *  - requiresFlag: needs information (the reboot needs the procedure)
 */
export interface MachineBase {
  id: string;
  rect: Rect;
  label: string;
  verb: string;
  broken?: boolean;
  requiresTool?: string;
  requiresFlag?: string;
  /** Extra tools the machine needs, all of them. */
  requiresTools?: string[];
  /** Extra story flags the machine needs, all of them. */
  requiresFlags?: string[];
  /**
   * A machine that ends the story. The first press arms it and states the cost;
   * the second press commits. No ending sits one accidental keypress away.
   */
  endsGame?: 'escape' | 'preserve';
  /** Warning text for the second press, e.g. "cut the crew loose". */
  confirm?: string;
  /** Reboot only: signals that must stay true for the whole sequence. */
  needsSignals?: string[];
  /** Reboot only: how long those signals must hold, in ms. */
  holdMs?: number;
}

/**
 * A machine the player can use with E.
 *  - switch:  fires once per press, pulses its channel for SWITCH_PULSE_MS
 *  - console: holds its channel while the press is held
 *  - cycle:   steps through its doors on each press (an airlock)
 *  - reboot:  holds its channel, but starting it ends the chapter
 */
export type MachineDef =
  | (MachineBase & { type: 'switch'; channel: string })
  | (MachineBase & { type: 'console'; channel: string })
  | (MachineBase & { type: 'cycle'; doors: string[] })
  | (MachineBase & { type: 'reboot'; channel: string });

/**
 * Logic nodes. Gates are evaluated in file order, so a gate may only read
 * signals that an earlier object or gate produces. That also makes loops
 * impossible, and the validator catches forward reads.
 */
export type GateDef =
  | { id: string; op: 'and' | 'or'; inputs: string[]; output: string }
  | { id: string; op: 'not'; inputs: [string]; output: string }
  /** Holds its output true for `holdMs` after a rising edge on its input. */
  | { id: string; op: 'timer'; inputs: [string]; holdMs: number; output: string }
  /**
   * Stays true once its input has been true. Lives in the gate list so it can be
   * ordered between other gates: that is how chained sequences are built.
   */
  | { id: string; op: 'latch'; inputs: [string]; output: string };

export interface LatchDef {
  id: string;
  /** Signal that sets the latch. */
  input: string;
  /** Signal the latch drives. Stays true until a reset. */
  output: string;
}

export interface RoomDef {
  id: string;
  name: string;
  rect: Rect;
  /** Where a reset or a debug start places the player. Defaults to the left side. */
  entry?: Vec2;
}

export interface SignDef {
  x: number;
  y: number;
  title: string;
  lines: string[];
}

/**
 * One thing the player chose to say to an NPC. Topics are the whole dialogue
 * system: a list, a requirement, a reply, and an optional reward. Kept small on
 * purpose so a writer can add a conversation without touching code.
 */
export interface NpcTopic {
  id: string;
  /** Button text in the dialogue panel. */
  label: string;
  /** The reply, shown after the choice. */
  text: string;
  /** Hidden until the requirement is met? No: shown locked, with the reason. */
  requires?: Requirement;
  grants?: {
    xp?: number;
    credits?: number;
    spend?: number;
    tool?: string;
    flag?: string;
    /** Clue id from data/story.ts. Stored as `clue:<id>` in the profile. */
    clue?: string;
  };
  /** A one-off topic disappears after it is used. */
  once?: boolean;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  /** Top-left of the NPC body, same size as the player body. */
  x: number;
  y: number;
  /** First thing the NPC says when the panel opens. */
  greeting?: string;
  /** A recorded crew member reads as a hologram, not a person. */
  hologram?: boolean;
  /** Body colour, so each townsperson is recognisable at a glance. */
  color?: number;
  topics: NpcTopic[];
}

/**
 * A reward for a piece of progress. The signal name completes it; signals are
 * recomputed every step, so an objective can never be missed or double-paid.
 * `flag:<name>` completes when a story flag is set (used by NPC quests).
 */
export interface ObjectiveDef {
  id: string;
  text: string;
  signal: string;
  xp: number;
  credits?: number;
  /** Story flag granted on completion. */
  flag?: string;
  /** More story flags granted on completion. The reboot code is split in three. */
  flags?: string[];
  /** Tool granted on completion. */
  tool?: string;
}

/**
 * A short narrated moment: one or two lines, no cutscene, no pause. It fires
 * once when its signal is true or its flag is set, then never again.
 */
export interface StoryBeatDef {
  id: string;
  /** Signal name, or `flag:<name>`. */
  when: string;
  /** Speaker shown before the line, e.g. 'SOL'. */
  speaker?: string;
  lines: string[];
}

export interface LevelData {
  id: string;
  /** Chapter number shown in the HUD. */
  number?: number;
  name: string;
  size: { w: number; h: number };
  spawn: Vec2;
  rooms: RoomDef[];
  walls: Rect[];
  doors: DoorDef[];
  plates: PlateDef[];
  machines: MachineDef[];
  gates: GateDef[];
  latches: LatchDef[];
  signs: SignDef[];
  /** Townspeople and recorded crew. Optional. */
  npcs?: NpcDef[];
  /** Experience and reward hooks. Optional. */
  objectives?: ObjectiveDef[];
  /** Short narrated moments, tied to signals or flags. Optional. */
  beats?: StoryBeatDef[];
  exit: { rect: Rect; label: string };
  /** Camera capacity for this level. 1 or 2. Default 1. */
  hologramSlots?: number;
  /** Longest recording in this level. Default 12000. Damaged areas cut this short. */
  recordingCapMs?: number;
  /** Level that starts when this one's exit is reached. */
  nextLevelId?: string;
}

/**
 * Checks a level before it is playable. Returns a list of problems; empty means
 * the level can load. Catching a wiring error here beats a silent broken puzzle.
 */
export function validateLevel(level: LevelData): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const addId = (id: string, kind: string): void => {
    if (!id) problems.push(`${kind} has an empty id`);
    if (ids.has(id)) problems.push(`duplicate id "${id}"`);
    ids.add(id);
  };

  level.doors.forEach((d) => addId(d.id, 'door'));
  level.plates.forEach((p) => addId(p.id, 'plate'));
  level.machines.forEach((m) => addId(m.id, `machine (${m.type})`));
  level.gates.forEach((g) => addId(g.id, 'gate'));
  level.latches.forEach((l) => addId(l.id, 'latch'));
  (level.npcs ?? []).forEach((n) => {
    addId(n.id, 'npc');
    if (n.topics.length === 0) problems.push(`npc "${n.id}" has no topics`);
    n.topics.forEach((topic) => {
      if (!topic.id) problems.push(`npc "${n.id}" has a topic with an empty id`);
      if (!topic.text) problems.push(`topic "${n.id}.${topic.id}" has no text`);
    });
  });
  (level.objectives ?? []).forEach((o) => addId(o.id, 'objective'));
  (level.beats ?? []).forEach((b) => addId(b.id, 'beat'));

  // Every signal a door listens to must come from something.
  const produced = new Set<string>();
  level.plates.forEach((p) => produced.add(p.channel));
  level.machines.forEach((m) => {
    if (m.type === 'cycle') m.doors.forEach((id) => produced.add(`cycle:${id}`));
    else produced.add(m.channel);
  });

  const available = new Set<string>(produced);
  for (const gate of level.gates) {
    if (gate.op === 'and' || gate.op === 'or') {
      if (gate.inputs.length < 2) problems.push(`gate "${gate.id}" needs at least two inputs`);
    } else if (gate.op === 'not' || gate.op === 'timer' || gate.op === 'latch') {
      if (gate.inputs.length !== 1) problems.push(`gate "${gate.id}" (${gate.op}) needs exactly one input`);
    }
    if (gate.op === 'timer' && (!gate.holdMs || gate.holdMs <= 0)) {
      problems.push(`timer gate "${gate.id}" needs a positive holdMs`);
    }
    for (const input of gate.inputs) {
      if (!available.has(input)) {
        problems.push(`gate "${gate.id}" reads "${input}", which nothing produces yet`);
      }
    }
    available.add(gate.output);
    produced.add(gate.output);
  }

  for (const latch of level.latches) {
    if (!available.has(latch.input)) {
      problems.push(`latch "${latch.id}" reads "${latch.input}", which nothing produces`);
    }
    available.add(latch.output);
    produced.add(latch.output);
  }

  // A reboot is a sequence, not a switch: it needs plates to stay lit.
  for (const machine of level.machines) {
    if (machine.type !== 'reboot') continue;
    if (!machine.holdMs || machine.holdMs <= 0) {
      problems.push(`reboot machine "${machine.id}" needs a positive holdMs`);
    }
    for (const signal of machine.needsSignals ?? []) {
      if (!produced.has(signal)) {
        problems.push(`reboot machine "${machine.id}" needs "${signal}", which nothing produces`);
      }
    }
    if ((machine.needsSignals ?? []).length === 0) {
      problems.push(`reboot machine "${machine.id}" needs at least one needsSignals entry`);
    }
  }

  const doorIds = new Set(level.doors.map((d) => d.id));
  const cycleDoors = new Set<string>();
  for (const machine of level.machines) {
    if (machine.type === 'cycle') {
      for (const doorId of machine.doors) {
        cycleDoors.add(doorId);
        if (!doorIds.has(doorId)) problems.push(`cycle "${machine.id}" drives unknown door "${doorId}"`);
      }
    }
  }

  for (const door of level.doors) {
    if (cycleDoors.has(door.id)) continue; // driven by a cycle, channel unused
    if (!produced.has(door.channel)) {
      problems.push(`door "${door.id}" listens to "${door.channel}", which nothing produces`);
    }
  }

  // An objective must listen to a signal that exists, or to a story flag.
  for (const objective of level.objectives ?? []) {
    if (objective.signal.startsWith('flag:')) continue;
    if (!produced.has(objective.signal)) {
      problems.push(
        `objective "${objective.id}" waits on "${objective.signal}", which nothing produces`,
      );
    }
  }

  // A story beat is the same contract: a signal that exists, or a flag.
  for (const beat of level.beats ?? []) {
    if (beat.lines.length === 0) problems.push(`beat "${beat.id}" has no lines`);
    if (beat.when.startsWith('flag:')) continue;
    if (!produced.has(beat.when)) {
      problems.push(`beat "${beat.id}" waits on "${beat.when}", which nothing produces`);
    }
  }

  const spawnRect: Rect = { x: level.spawn.x, y: level.spawn.y, w: 34, h: 48 };
  for (const wall of level.walls) {
    if (overlaps(spawnRect, wall)) problems.push('spawn point is inside a wall');
  }
  if (level.rooms.length === 0) problems.push('level has no rooms');
  if (!level.rooms.some((room) => overlaps(spawnRect, room.rect))) {
    problems.push('spawn point is outside every room');
  }
  if (level.hologramSlots !== undefined && (level.hologramSlots < 1 || level.hologramSlots > 2)) {
    problems.push('hologramSlots must be 1 or 2');
  }
  if (level.recordingCapMs !== undefined && level.recordingCapMs < 1500) {
    problems.push('recordingCapMs must be at least 1500 ms');
  }

  return problems;
}
