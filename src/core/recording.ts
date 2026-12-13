/**
 * recording.ts — the data of a hologram, and the pure function that reads it.
 * Owns: pose samples, interaction events, and sampling at a point in time.
 * Does not own: when recording starts or stops (Sim does), or drawing (scenes do).
 *
 * Model: a recording stores the player's pose once per simulation tick, plus
 * interaction events with tick stamps. Playback is a pure function of elapsed
 * time, so a hologram cannot drift: it is not re-simulated, it is read.
 */

import { TICK_MS, TICKS_PER_SECOND } from './constants';
import { lerp, type Vec2 } from './geometry';

export type Facing = -1 | 1;
export type AnimState = 'idle' | 'walk';

export interface RecordedFrame {
  x: number;
  y: number;
  facing: Facing;
  anim: AnimState;
}

/** A press or release the player performed on one machine. */
export interface RecordedEvent {
  /** Tick index into the recording, not absolute time. */
  tick: number;
  kind: 'down' | 'up';
  targetId: string;
}

export interface Recording {
  frames: RecordedFrame[];
  events: RecordedEvent[];
  startPos: Vec2;
}

export interface SampledPose {
  x: number;
  y: number;
  facing: Facing;
  anim: AnimState;
  /** Index of the frame the sample starts from. Useful for debug readouts. */
  frameIndex: number;
  /** 0..1 blend toward the next frame. */
  blend: number;
}

/** Length of the recording in ms, using the last sample as the end. */
export function recordingLengthMs(rec: Recording): number {
  const last = rec.frames.length - 1;
  return last > 0 ? last * TICK_MS : 0;
}

export function recordingLengthSeconds(rec: Recording): number {
  return Math.round((recordingLengthMs(rec) / 1000) * 10) / 10;
}

export function eventTimeMs(event: RecordedEvent): number {
  return event.tick * TICK_MS;
}

/**
 * Reads the pose at `timeMs`.
 * Loop mode wraps time into the recording; one-shot mode clamps to the end.
 * A single-frame recording returns that frame for any time.
 */
export function samplePose(rec: Recording, timeMs: number, loop: boolean): SampledPose {
  const frames = rec.frames;
  if (frames.length === 0) {
    return {
      x: rec.startPos.x,
      y: rec.startPos.y,
      facing: 1,
      anim: 'idle',
      frameIndex: 0,
      blend: 0,
    };
  }
  const lastIndex = frames.length - 1;
  const duration = lastIndex * TICK_MS;

  let t = timeMs;
  if (!Number.isFinite(t) || t < 0) t = 0;
  if (duration > 0) {
    t = loop ? t % duration : Math.min(t, duration);
  } else {
    t = 0;
  }

  const raw = t / TICK_MS;
  const index = Math.min(Math.floor(raw), lastIndex);
  const blend = Math.min(raw - index, 1);
  const a = frames[index];
  const b = frames[Math.min(index + 1, lastIndex)];

  return {
    x: lerp(a.x, b.x, blend),
    y: lerp(a.y, b.y, blend),
    facing: blend < 0.5 ? a.facing : b.facing,
    anim: a.anim,
    frameIndex: index,
    blend,
  };
}

/** True when this tick index crossed the loop point. Used for debug counters. */
export function ticksToMs(ticks: number): number {
  return ticks * TICK_MS;
}

export function msToTicks(ms: number): number {
  return Math.round((ms / 1000) * TICKS_PER_SECOND);
}
