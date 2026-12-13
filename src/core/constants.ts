/**
 * constants.ts — tuning values in one place.
 * Changing a number here changes gameplay everywhere. Keep it that way.
 */

/** Logical simulation step. Every game rule runs on this step, never on raw frame time. */
export const TICK_MS = 1000 / 60;
export const TICKS_PER_SECOND = 60;

/** Player body and speed. */
export const PLAYER_W = 34;
export const PLAYER_H = 48;
export const PLAYER_SPEED = 190; // pixels per second
export const PLAYER_REACH = 56; // gap in pixels at which E finds a machine

/** Recording limits. Both are design limits, not resource costs. */
export const MAX_RECORDING_TICKS = 12 * TICKS_PER_SECOND; // 12 s
export const MIN_RECORDING_TICKS = Math.round(0.35 * TICKS_PER_SECOND);

/** Machines. */
export const SWITCH_PULSE_MS = 700;

/**
 * Hard ceiling on camera slots. Levels choose 1 or 2; Holography 3 adds one.
 */
export const MAX_HOLOGRAM_SLOTS = 3;

/** A slow frame is cut off here so the simulation cannot spiral. */
export const MAX_STEPS_PER_FRAME = 5;