/**
 * session.ts — the one shared handle to the running simulation.
 * Owns: the current Sim reference, the player profile, and the last save tick.
 *
 * Scenes read and write this instead of importing each other, which keeps the
 * "no scene imports a scene" rule intact and makes the boundary test meaningful.
 * The profile lives here because it must survive a level restart.
 */

import type { PlayerProfile } from '../core/profile';
import type { Sim } from '../core/sim';

export const session: {
  sim: Sim | null;
  profile: PlayerProfile | null;
  /** Game tick of the last save, so the HUD can show a short confirmation. */
  savedTick: number | null;
} = {
  sim: null,
  profile: null,
  savedTick: null,
};
