/**
 * sim.ts — the whole game rule set for one level, stepped at a fixed rate.
 * Owns: movement, recording, holograms, signals, doors, dialogue, progression.
 * Does not own: drawing, input devices, scenes, or level content.
 *
 * The Sim is the only place gameplay rules live. Scenes call step() and read
 * state to draw. Tests call step() and read state to assert.
 *
 * Hologram rules (see PUZZLE_DESIGN.md and GAMEPLAY_SYSTEMS.md):
 *  1. A hologram presses plates by presence only. Plates are the only contact
 *     objects, and a plate may filter by signature: 'player', 'hologram', 'any'.
 *  2. A hologram uses machines only through its recorded press events.
 *  3. A hologram is a projection: it passes through walls, doors, and the player.
 *  4. Each hologram owns its machine holds and releases them at its own loop point.
 *  5. Recording while holograms are active is allowed. That is what makes layered
 *     plans possible.
 *  6. Reward-granting is idempotent (grantOnce and objective flags), so a reset
 *     or a replay cannot duplicate a reward.
 *
 * Progression rules (see PROGRESSION.md):
 *  - Rank 1 of every attribute finishes the story. Ranks add routes, not keys.
 *  - Nothing is spent except credits, and no credit buys progress.
 *  - Every reward is paid once and never taken back.
 */

import {
  MAX_HOLOGRAM_SLOTS,
  MAX_RECORDING_TICKS,
  MIN_RECORDING_TICKS,
  PLAYER_REACH,
  PLAYER_SPEED,
  SWITCH_PULSE_MS,
  TICKS_PER_SECOND,
  TICK_MS,
} from './constants';
import { moveWithCollision, overlaps, rectGap, type Rect } from './geometry';
import { validateLevel, type GateDef, type MachineDef, type NpcDef } from './level';
import {
  addCredits,
  addTool,
  addXp,
  createProfile,
  meetsRequirement,
  rankOf,
  setFlag,
  spendCredits,
  type PlayerProfile,
} from './profile';
import { eventTimeMs, recordingLengthMs, samplePose, type RecordedEvent } from './recording';
import { CODE_FRAGMENTS, type EndingId } from './story';
import {
  createState,
  hologramHolds,
  playerRect,
  roomAt,
  roomEntry,
  type DialogueOption,
  type HologramState,
  type MachineState,
  type SimState,
} from './world';

export interface InputFrame {
  moveX: number;
  moveY: number;
  interactDown: boolean;
  interactHeld: boolean;
}

export const NO_INPUT: InputFrame = Object.freeze({
  moveX: 0,
  moveY: 0,
  interactDown: false,
  interactHeld: false,
});

const MAX_NOTICES = 4;
/** Holography 2: how long a plate stays lit after a copy steps off, in ms. */
const HOLOGRAM_AFTERGLOW_MS = 500;
/** How long one narrated line stays on screen, in ticks (3 s). */
const SUBTITLE_TICKS = 180;

export interface Pose {
  x: number;
  y: number;
  facing: number;
  anim: string;
}

type Target =
  | { kind: 'machine'; machine: MachineState; gap: number }
  | { kind: 'npc'; npc: NpcDef; gap: number };

export class Sim {
  state: SimState;
  private readonly startRoomId: string | undefined;
  private readonly profile: PlayerProfile;
  /** Tick of the last "find the reboot console" message, so it does not spam. */
  private exitHintAt = -1;
  /** Tick of the last "reboot stalled" message. */
  private rebootHintAt = -1;

  constructor(
    level: import('./level').LevelData,
    startRoomId?: string,
    profile?: PlayerProfile,
  ) {
    const problems = validateLevel(level);
    if (problems.length > 0) {
      throw new Error(`Level "${level.id}" is invalid:\n- ${problems.join('\n- ')}`);
    }
    this.startRoomId = startRoomId;
    this.profile = profile ?? createProfile();
    this.state = createState(level, startRoomId, this.profile);
    this.evaluate();
    this.checkObjectives();
    this.checkBeats();
  }

  // ---------------------------------------------------------------- commands

  get level() {
    return this.state.level;
  }

  get player(): PlayerProfile {
    return this.state.profile;
  }

  get isRecording(): boolean {
    return this.state.buffer !== null;
  }

  get elapsedMs(): number {
    return this.state.tick * TICK_MS;
  }

  /**
   * Longest recording allowed now, in seconds. Read live, not from the state,
   * so a rank bought in the character sheet takes effect at once.
   */
  get recordingCapSeconds(): number {
    return Math.round(this.capMsFor(this.state) / 100) / 10;
  }

  /** Level cap plus the Holography bonus, in ms. */
  private capMsFor(s: SimState): number {
    return (s.level.recordingCapMs ?? 12000) + (rankOf(s.profile, 'holography') - 1) * 3000;
  }

  /** Re-reads the ranks. A rank can change mid-level in the character sheet. */
  private refreshTraits(s: SimState): void {
    s.recordingCapTicks = Math.round((this.capMsFor(s) / 1000) * TICKS_PER_SECOND);
    const bonusSlots = rankOf(s.profile, 'holography') >= 3 ? 1 : 0;
    s.hologramCap = Math.min(
      (s.level.hologramSlots ?? 1) + bonusSlots,
      MAX_HOLOGRAM_SLOTS,
    );
  }

  /**
   * Starts a recording. Active holograms keep running: layering a new plan on
   * top of the copies you already made is the point of the second camera slot.
   */
  startRecording(): boolean {
    const s = this.state;
    if (s.buffer || s.dialogue) return false;
    s.buffer = { frames: [], events: [], startPos: { x: s.player.x, y: s.player.y } };
    this.notice('Recording… press R to stop');
    return true;
  }

  /** Stops the recording. A very short recording is thrown away, not kept. */
  stopRecording(): boolean {
    const s = this.state;
    if (!s.buffer) return false;
    const buffer = s.buffer;
    s.buffer = null;
    if (buffer.frames.length < MIN_RECORDING_TICKS) {
      this.notice('Recording too short — hold it for at least half a second');
      return false;
    }
    s.lastRecording = {
      frames: buffer.frames,
      events: buffer.events,
      startPos: buffer.startPos,
    };
    s.recordingCount++;
    const seconds = (recordingLengthMs(s.lastRecording) / 1000).toFixed(1);
    this.notice(`Recording stored (${seconds}s)`);
    return true;
  }

  /**
   * Deploys the last recording into a free camera slot. At the cap, the oldest
   * hologram is replaced, so Q still means "put the newest plan to work".
   */
  deployHologram(): boolean {
    const s = this.state;
    if (s.buffer) {
      this.notice('Stop recording first (R)');
      return false;
    }
    if (!s.lastRecording) {
      this.notice('No recording yet — press R to record');
      return false;
    }
    if (s.holograms.length >= s.hologramCap) {
      s.holograms.shift();
      this.notice('Oldest hologram replaced');
    }
    s.holograms.push({
      recording: s.lastRecording,
      elapsedMs: 0,
      eventIndex: 0,
      loop: true,
      loops: 0,
      holds: [],
    });
    s.hologramCount++;
    this.notice(`Hologram active (${s.holograms.length}/${s.hologramCap}) — F to dismiss`);
    return true;
  }

  /** Dismisses every hologram at once. Holds release on the next evaluate. */
  cancelHologram(): boolean {
    const s = this.state;
    if (s.holograms.length === 0) return false;
    s.holograms = [];
    this.notice('Holograms dismissed');
    this.evaluate();
    return true;
  }

  /** Full puzzle reset. The player returns to the entry of the room they are in. */
  resetFloor(): void {
    const s = this.state;
    const room = roomAt(s.level, s.player.x + s.player.w / 2, s.player.y + s.player.h / 2);
    const keptRecording = s.lastRecording;
    const counters = { recordings: s.recordingCount, holograms: s.hologramCount };
    const fresh = createState(s.level, room.id, this.profile);
    // A reset clears puzzle state but keeps the recording you already made,
    // so a player never has to re-record work they already did.
    fresh.lastRecording = keptRecording;
    fresh.recordingCount = counters.recordings;
    fresh.hologramCount = counters.holograms;
    this.state = fresh;
    this.evaluate();
    this.notice(`Room reset — ${room.name}`);
  }

  /** Swaps the level. Used by the scene when the player finishes one. */
  loadLevel(level: import('./level').LevelData, startRoomId?: string): void {
    const problems = validateLevel(level);
    if (problems.length > 0) {
      throw new Error(`Level "${level.id}" is invalid:\n- ${problems.join('\n- ')}`);
    }
    this.state = createState(level, startRoomId ?? this.startRoomId, this.profile);
    this.evaluate();
    this.checkObjectives();
  }

  /**
   * Grants a reward once per id. Two calls with the same id, from a hologram or
   * from the player, return false the second time. Guards against duplication.
   */
  grantOnce(id: string): boolean {
    const s = this.state as SimState & { rewards?: Record<string, true> };
    s.rewards ??= {};
    if (s.rewards[id]) return false;
    s.rewards[id] = true;
    return true;
  }

  // ---------------------------------------------------------------- dialogue

  /** Opens the conversation with an NPC. Returns false when it is not possible. */
  openDialogue(npcId: string): boolean {
    const s = this.state;
    const npc = (s.level.npcs ?? []).find((n) => n.id === npcId);
    if (!npc) return false;
    s.dialogue = {
      npcId: npc.id,
      name: npc.name,
      role: npc.role,
      text: npc.greeting ?? '',
      options: this.dialogueOptions(npc),
      used: [],
    };
    return true;
  }

  closeDialogue(): void {
    this.state.dialogue = null;
  }

  /**
   * Picks an option by index. A locked option only explains itself; it never
   * spends or grants anything. A clue is stored as a flag, so the sheet can
   * list it and an ending can react to it.
   */
  chooseDialogue(index: number): void {
    const s = this.state;
    const dialogue = s.dialogue;
    if (!dialogue) return;
    const option = dialogue.options[index];
    if (!option) return;
    if (option.locked) {
      this.notice(option.reason ?? 'You cannot do that yet');
      return;
    }
    const npc = (s.level.npcs ?? []).find((n) => n.id === dialogue.npcId);
    const topic = npc?.topics.find((t) => t.id === option.id);
    if (!npc || !topic) return;

    const grants = topic.grants;
    if (grants?.spend !== undefined) spendCredits(s.profile, grants.spend);
    if (grants?.credits) addCredits(s.profile, grants.credits);
    if (grants?.tool && addTool(s.profile, grants.tool)) {
      this.notice(`You received the ${grants.tool.replace(/-/g, ' ')}`);
    }
    if (grants?.flag) setFlag(s.profile, grants.flag);
    if (grants?.clue) {
      setFlag(s.profile, `clue:${grants.clue}`);
      this.notice('New clue — read it in your sheet (C)');
    }
    if (grants?.xp) {
      const gained = addXp(s.profile, grants.xp);
      this.notice(`+${grants.xp} XP`);
      if (gained > 0) this.notice('Level up — attribute point available (press C)');
    }

    dialogue.text = topic.text;
    if (topic.once) setFlag(s.profile, `topic:${npc.id}:${topic.id}`);
    dialogue.options = this.dialogueOptions(npc);
    this.checkObjectives();
  }

  private dialogueOptions(npc: NpcDef): DialogueOption[] {
    const profile = this.state.profile;
    return npc.topics
      .filter((topic) => !(topic.once && profile.flags[`topic:${npc.id}:${topic.id}`]))
      .map((topic) => {
        const check = meetsRequirement(profile, topic.requires);
        return { id: topic.id, label: topic.label, locked: !check.ok, reason: check.reason };
      });
  }

  // ------------------------------------------------------------------ step

  step(input: InputFrame): void {
    const s = this.state;
    if (s.ending) return;
    s.tick++;
    this.tickTimers(s);
    this.movePlayer(s, input);
    this.advanceHolograms(s);
    this.handleInteraction(s, input);
    this.evaluate();
    this.checkObjectives();
    this.advanceReboot(s);
    this.checkBeats();
    this.advanceSubtitle(s);
    this.capture(s);
    this.checkExit(s);
  }

  /** Poses for drawing. One function per hologram so the view never recomputes rules. */
  hologramPoses(): Pose[] {
    return this.state.holograms.map((h) => {
      const pose = samplePose(h.recording, h.elapsedMs, h.loop);
      return { x: pose.x, y: pose.y, facing: pose.facing, anim: pose.anim };
    });
  }

  hologramProgress(index = 0): number {
    const h = this.state.holograms[index];
    if (!h) return 0;
    const length = recordingLengthMs(h.recording);
    return length > 0 ? Math.min(h.elapsedMs / length, 1) : 0;
  }

  recordingProgress(): number {
    const b = this.state.buffer;
    if (!b) return 0;
    return Math.min(b.frames.length / this.state.recordingCapTicks, 1);
  }

  // ------------------------------------------------------------- internals

  private notice(text: string): void {
    const s = this.state;
    s.notices.push({ text, tick: s.tick });
    while (s.notices.length > MAX_NOTICES) s.notices.shift();
  }

  private tickTimers(s: SimState): void {
    for (const machine of s.machines) {
      if (machine.pulseMs > 0) machine.pulseMs = Math.max(0, machine.pulseMs - TICK_MS);
    }
    for (const id of Object.keys(s.timers)) {
      s.timers[id] = Math.max(0, s.timers[id] - TICK_MS);
    }
  }

  private solids(s: SimState): Rect[] {
    const solids: Rect[] = [...s.level.walls];
    for (const door of s.doors) if (!door.open) solids.push(door.def.rect);
    return solids;
  }

  private movePlayer(s: SimState, input: InputFrame): void {
    let mx = input.moveX;
    let my = input.moveY;
    const length = Math.hypot(mx, my);
    if (length > 0) {
      mx /= length;
      my /= length;
    }
    const distance = (PLAYER_SPEED * TICK_MS) / 1000;
    const result = moveWithCollision(
      playerRect(s.player),
      mx * distance,
      my * distance,
      this.solids(s),
    );
    s.player.x = result.x;
    s.player.y = result.y;
    if (mx !== 0) s.player.facing = mx > 0 ? 1 : -1;
    s.player.anim = Math.abs(result.movedX) + Math.abs(result.movedY) > 0.01 ? 'walk' : 'idle';
  }

  private advanceHolograms(s: SimState): void {
    for (const h of s.holograms) this.advanceHologram(s, h);
  }

  private advanceHologram(s: SimState, h: HologramState): void {
    const length = recordingLengthMs(h.recording);
    const events = h.recording.events;
    h.elapsedMs += TICK_MS;

    if (length > 0 && h.elapsedMs >= length && h.loop) {
      h.elapsedMs = h.elapsedMs % length;
      h.eventIndex = 0;
      h.loops++;
      s.loopCount++;
      // This hologram restarts its performance, so it lets go of what it held.
      h.holds = [];
    }

    while (h.eventIndex < events.length) {
      const event = events[h.eventIndex];
      if (eventTimeMs(event) > h.elapsedMs) break;
      this.applyEvent(s, event, 'hologram', h);
      h.eventIndex++;
    }
  }

  private handleInteraction(s: SimState, input: InputFrame): void {
    const rect = playerRect(s.player);

    const heldId = s.player.heldMachineId;
    if (heldId) {
      const held = s.machines.find((m) => m.def.id === heldId);
      const inRange = held ? rectGap(rect, held.def.rect) <= PLAYER_REACH : false;
      if (!held) {
        s.player.heldMachineId = null;
      } else if (!input.interactHeld || !inRange) {
        held.heldByPlayer = false;
        s.player.heldMachineId = null;
        this.recordEvent(s, heldId, 'up');
        // Engineering 2 (Clamp): the console stays on after you let go.
        if (held.def.type === 'console' && rankOf(s.profile, 'engineering') >= 2) {
          this.clamp(s, held);
        }
      }
    }

    if (!input.interactDown) return;

    const target = this.bestTarget(s);
    if (!target) return;

    if (target.kind === 'npc') {
      this.openDialogue(target.npc.id);
      return;
    }

    const machine = target.machine;
    const blocked = this.machineBlock(s, machine.def);
    if (blocked) {
      this.notice(`${machine.def.label}: ${blocked}`);
      return;
    }

    // An ending machine states its cost, then waits for a second press.
    if (machine.def.endsGame) {
      if (machine.def.confirm && !machine.armed) {
        machine.armed = true;
        this.notice(`${machine.def.label} armed — press E again to ${machine.def.confirm}`);
        return;
      }
      this.finish(machine.def.endsGame);
      return;
    }

    // The reboot is a sequence: starting it is not finishing it.
    if (machine.def.type === 'reboot') {
      if (s.rebooted) {
        this.notice('Reboot already running — keep the memory plates lit');
        return;
      }
      s.rebooted = true;
      s.rebootMs = 0;
      this.notice('Reboot started — keep both memory plates lit');
      return;
    }

    // A clamped console is switched off by the next tap, not switched on again.
    if (machine.def.type === 'console' && machine.clamped) {
      machine.clamped = false;
      this.notice(`${machine.def.label} released`);
      return;
    }

    this.applyEvent(s, { tick: 0, kind: 'down', targetId: machine.def.id }, 'player');
    this.recordEvent(s, machine.def.id, 'down');
    if (machine.def.type === 'console') s.player.heldMachineId = machine.def.id;
  }

  private clamp(s: SimState, machine: MachineState): void {
    for (const other of s.machines) other.clamped = false;
    machine.clamped = true;
    this.notice(`${machine.def.label} clamped — tap E again to release`);
  }

  /** Why a machine cannot be used yet, or null. Always a stated reason. */
  private machineBlock(
    s: SimState,
    def: MachineDef,
  ): string | null {
    if (def.broken && rankOf(s.profile, 'engineering') < 3) {
      return 'damaged — needs Engineering 3 (Repair)';
    }
    // The reboot code is the one requirement with its own wording: a player who
    // has one piece should know that pieces are the point.
    if (def.type === 'reboot') {
      const held = CODE_FRAGMENTS.filter((fragment) => s.profile.flags[fragment]).length;
      if (held < CODE_FRAGMENTS.length) {
        return `needs the rest of the code (${held}/${CODE_FRAGMENTS.length})`;
      }
    }
    for (const tool of def.requiresTools ?? []) {
      const check = meetsRequirement(s.profile, { tool });
      if (!check.ok) return check.reason ?? 'locked';
    }
    for (const flag of def.requiresFlags ?? []) {
      const check = meetsRequirement(s.profile, { flag });
      if (!check.ok) return check.reason ?? 'locked';
    }
    const check = meetsRequirement(s.profile, {
      tool: def.requiresTool,
      flag: def.requiresFlag,
    });
    return check.ok ? null : (check.reason ?? 'locked');
  }

  private recordEvent(s: SimState, targetId: string, kind: 'down' | 'up'): void {
    if (!s.buffer) return;
    const tick = Math.min(s.buffer.frames.length, s.recordingCapTicks - 1);
    s.buffer.events.push({ tick, kind, targetId });
  }

  /** Applies a press or release to one machine. Shared by the player and by ghosts. */
  private applyEvent(
    s: SimState,
    event: RecordedEvent,
    source: 'player' | 'hologram',
    holo?: HologramState,
  ): void {
    const machine = s.machines.find((m) => m.def.id === event.targetId);
    if (!machine) return;
    const def: MachineDef = machine.def;

    // A hologram cannot start the reboot. That is the player's decision.
    if (def.type === 'reboot' && source === 'hologram') return;

    if (event.kind === 'down') {
      if (def.type === 'switch' || def.type === 'reboot') {
        machine.pulseMs = SWITCH_PULSE_MS;
      } else if (def.type === 'console') {
        if (source === 'player') machine.heldByPlayer = true;
        else if (holo && !holo.holds.includes(def.id)) holo.holds.push(def.id);
      } else if (def.type === 'cycle') {
        machine.stage = (machine.stage + 1) % (def.doors.length + 1);
      }
    } else if (def.type === 'console') {
      if (source === 'player') machine.heldByPlayer = false;
      else if (holo) holo.holds = holo.holds.filter((id) => id !== def.id);
    }
  }

  /** Closest machine or NPC within reach. NPCs win ties, so talk beats a switch. */
  private bestTarget(s: SimState): Target | null {
    const rect = playerRect(s.player);
    let best: Target | null = null;

    for (const machine of s.machines) {
      const gap = rectGap(rect, machine.def.rect);
      if (gap > PLAYER_REACH) continue;
      if (!best || gap < best.gap) best = { kind: 'machine', machine, gap };
    }

    for (const npc of s.level.npcs ?? []) {
      const gap = rectGap(rect, { x: npc.x, y: npc.y, w: s.player.w, h: s.player.h });
      if (gap > PLAYER_REACH) continue;
      if (!best || gap <= best.gap) best = { kind: 'npc', npc, gap };
    }

    return best;
  }

  /** Recomputes every signal, plate, door, prompt, and objective. */
  private evaluate(): void {
    const s = this.state;
    this.refreshTraits(s);
    const playerBody = playerRect(s.player);
    const ghostBodies = this.hologramBodies(s);
    const signals: Record<string, boolean> = {};
    const afterglow = rankOf(s.profile, 'holography') >= 2 ? HOLOGRAM_AFTERGLOW_MS : 0;

    for (const plate of s.plates) {
      const accepts = plate.def.accepts ?? 'any';
      const bodyOn = overlaps(playerBody, plate.def.rect);
      const ghostBody = ghostBodies.some((body) => overlaps(body, plate.def.rect));
      // Holography 2: the copy's signature lingers for a moment.
      if (ghostBody && accepts !== 'player') plate.afterglowMs = afterglow;
      else plate.afterglowMs = Math.max(0, plate.afterglowMs - TICK_MS);
      const ghostOn = ghostBody || plate.afterglowMs > 0;
      const playerCounts = bodyOn && accepts !== 'hologram';
      const ghostCounts = ghostOn && accepts !== 'player';
      plate.pressedBy = playerCounts && ghostCounts
        ? 'both'
        : playerCounts
          ? 'player'
          : ghostCounts
            ? 'hologram'
            : null;
      if (plate.pressedBy) signals[plate.def.channel] = true;
    }

    const cycleDriven: Record<string, boolean> = {};
    for (const machine of s.machines) {
      const def = machine.def;
      if (def.type === 'switch' || def.type === 'reboot') {
        if (machine.pulseMs > 0) signals[def.channel] = true;
      } else if (def.type === 'console') {
        if (machine.heldByPlayer || machine.clamped || hologramHolds(s, def.id)) {
          signals[def.channel] = true;
        }
      } else {
        const index = machine.stage - 1;
        if (index >= 0 && index < def.doors.length) cycleDriven[def.doors[index]] = true;
      }
    }

    for (const gate of s.level.gates) {
      signals[gate.output] = this.evaluateGate(gate, signals);
    }

    for (const latch of s.level.latches) {
      if (signals[latch.input] === true) s.latches[latch.id] = true;
      signals[latch.output] = s.latches[latch.id] === true;
    }

    for (const door of s.doors) {
      let open = signals[door.def.channel] === true || cycleDriven[door.def.id] === true;
      // A door never closes on the player. This is the anti-trap rule; without it
      // a cycling airlock could hold a body inside a solid rectangle.
      if (!open && overlaps(playerBody, door.def.rect)) open = true;
      door.open = open;
    }

    s.signals = signals;

    const target = this.bestTarget(s);
    if (!target) {
      s.prompt = null;
    } else if (target.kind === 'npc') {
      s.prompt = {
        kind: 'npc',
        id: target.npc.id,
        label: `${target.npc.name} · ${target.npc.role}`,
        verb: 'Talk',
        ready: true,
      };
    } else {
      const blocked = this.machineBlock(s, target.machine.def);
      const armed = target.machine.armed;
      s.prompt = {
        kind: 'machine',
        id: target.machine.def.id,
        label: armed
          ? `${target.machine.def.label} — second press`
          : target.machine.def.label,
        verb: armed ? 'Confirm' : target.machine.def.verb,
        ready: !blocked,
        blocked: blocked ?? undefined,
      };
    }
  }

  /**
   * Pays every objective that is complete. Objectives are paid once and stored
   * in the profile, so a reset, a replay, or a level change cannot pay twice.
   */
  private checkObjectives(): void {
    const s = this.state;
    for (const objective of s.level.objectives ?? []) {
      const key = `objective:${objective.id}`;
      if (s.profile.flags[key]) continue;
      const done = objective.signal.startsWith('flag:')
        ? s.profile.flags[objective.signal.slice(5)] === true
        : s.signals[objective.signal] === true;
      if (!done) continue;

      s.profile.flags[key] = true;
      const gained = addXp(s.profile, objective.xp);
      if (objective.credits) addCredits(s.profile, objective.credits);
      if (objective.flag) setFlag(s.profile, objective.flag);
      for (const flag of objective.flags ?? []) setFlag(s.profile, flag);

      let reward = `+${objective.xp} XP`;
      if (objective.credits) reward += `  +${objective.credits} cr`;
      if (objective.tool && addTool(s.profile, objective.tool)) {
        reward += `  +${objective.tool.replace(/-/g, ' ')}`;
      }
      this.notice(`${objective.text} — ${reward}`);
      if (gained > 0) this.notice('Level up — 1 attribute point (press C)');
    }
  }

  /**
   * Runs the reboot sequence: the memory plates must stay lit for `holdMs`.
   * If they go dark the count restarts, so the ship never lies to the player.
   */
  private advanceReboot(s: SimState): void {
    if (!s.rebooted || s.ending) return;
    const machine = s.machines.find((m) => m.def.type === 'reboot');
    if (!machine || machine.def.type !== 'reboot') return;
    const def = machine.def;
    const ready = (def.needsSignals ?? []).every((signal) => s.signals[signal] === true);
    if (!ready) {
      // A dark plate stops the count, and the player is told why at once. If it
      // never started, the message repeats slowly instead of every second.
      const hadProgress = s.rebootMs > 0;
      s.rebootMs = 0;
      const wait = hadProgress ? 90 : 240;
      if (s.tick - this.rebootHintAt > wait) {
        this.rebootHintAt = s.tick;
        this.notice('Reboot stalled — a memory plate went dark');
      }
      return;
    }
    s.rebootMs += TICK_MS;
    if (s.rebootMs >= (def.holdMs ?? 0)) this.finish('preserve');
  }

  /** Commits an ending once. The story is over; nothing can undo it. */
  private finish(ending: EndingId): void {
    const s = this.state;
    if (s.ending) return;
    s.ending = ending;
    s.completed = true;
    s.dialogue = null;
    setFlag(s.profile, `ending:${ending}`);
    if (ending === 'escape') {
      setFlag(s.profile, 'lattice-deactivated');
      s.holograms = [];
      this.notice('The store goes dark');
    } else {
      setFlag(s.profile, 'crew-carried');
      this.notice('The crew is in the lantern');
    }
    this.checkObjectives();
  }

  /** Fires each story beat once, in file order. */
  private checkBeats(): void {
    const s = this.state;
    for (const beat of s.level.beats ?? []) {
      if (s.beatsShown.includes(beat.id)) continue;
      const done = beat.when.startsWith('flag:')
        ? s.profile.flags[beat.when.slice(5)] === true
        : s.signals[beat.when] === true;
      if (!done) continue;
      s.beatsShown.push(beat.id);
      for (const text of beat.lines) {
        s.subtitleQueue.push({ speaker: beat.speaker, text });
      }
      this.advanceSubtitle(s);
    }
  }

  /** Shows the next narrated line when the current one has had its time. */
  private advanceSubtitle(s: SimState): void {
    if (s.subtitle && s.tick - s.subtitle.tick < SUBTITLE_TICKS) return;
    const next = s.subtitleQueue.shift();
    s.subtitle = next ? { ...next, tick: s.tick } : null;
  }

  private evaluateGate(gate: GateDef, signals: Record<string, boolean>): boolean {
    if (gate.op === 'timer') {
      const input = signals[gate.inputs[0]] === true;
      if (input) this.state.timers[gate.id] = gate.holdMs;
      return (this.state.timers[gate.id] ?? 0) > 0;
    }
    if (gate.op === 'latch') {
      if (signals[gate.inputs[0]] === true) this.state.latches[gate.id] = true;
      return this.state.latches[gate.id] === true;
    }
    const values = gate.inputs.map((input) => signals[input] === true);
    if (gate.op === 'and') return values.every(Boolean);
    if (gate.op === 'or') return values.some(Boolean);
    return !values[0];
  }

  private hologramBodies(s: SimState): Rect[] {
    return s.holograms.map((h) => {
      const pose = samplePose(h.recording, h.elapsedMs, h.loop);
      return { x: pose.x, y: pose.y, w: s.player.w, h: s.player.h };
    });
  }

  private capture(s: SimState): void {
    const buffer = s.buffer;
    if (!buffer) return;
    if (buffer.frames.length >= s.recordingCapTicks) {
      this.stopRecording();
      this.notice(`Recording reached the ${this.recordingCapSeconds}s limit`);
      return;
    }
    buffer.frames.push({
      x: s.player.x,
      y: s.player.y,
      facing: s.player.facing,
      anim: s.player.anim,
    });
  }

  private checkExit(s: SimState): void {
    if (s.completed) return;
    if (!overlaps(playerRect(s.player), s.level.exit.rect)) return;
    // On the ship the exit is a promise, not a doorway: reboot first.
    const needsReboot = s.level.machines.some((m) => m.type === 'reboot');
    if (needsReboot && !s.rebooted) {
      if (s.tick - this.exitHintAt > 150) {
        this.exitHintAt = s.tick;
        this.notice('The ship is dark. Find the reboot console');
      }
      return;
    }
    s.completed = true;
    this.notice('Level complete');
  }
}

export { createState, roomEntry, MAX_RECORDING_TICKS, MAX_HOLOGRAM_SLOTS };
