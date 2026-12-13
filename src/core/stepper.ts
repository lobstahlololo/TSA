/**
 * stepper.ts — turns variable frame time into a fixed number of simulation steps.
 * Owns: the accumulator and the slow-frame cap.
 * Does not step anything itself; the caller runs the returned count.
 */

import { MAX_STEPS_PER_FRAME, TICK_MS } from './constants';

/** Longest frame we accept. Anything longer is treated as a stall. */
const MAX_FRAME_MS = 250;

export class FixedStepper {
  private accumulatorMs = 0;

  constructor(
    private readonly stepMs: number = TICK_MS,
    private readonly maxSteps: number = MAX_STEPS_PER_FRAME,
  ) {}

  /**
   * Adds one frame of real time and returns how many fixed steps to run now.
   * Extra time beyond the cap is dropped, so a slow frame makes the game skip
   * ahead rather than spiral.
   */
  addFrame(deltaMs: number): number {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0;
    this.accumulatorMs += Math.min(deltaMs, MAX_FRAME_MS);
    const ready = Math.floor(this.accumulatorMs / this.stepMs);
    const steps = Math.min(ready, this.maxSteps);
    this.accumulatorMs -= steps * this.stepMs;
    if (ready > this.maxSteps) this.accumulatorMs = 0;
    return steps;
  }

  reset(): void {
    this.accumulatorMs = 0;
  }

  /** Leftover time, in ms. Used by tests and debug readouts. */
  get pendingMs(): number {
    return this.accumulatorMs;
  }
}
