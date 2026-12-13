/**
 * story.ts — ending rules and clue bookkeeping.
 * Owns: which endings exist, what each ending needs, and what the profile knows.
 * Does not own: ending text (data/story.ts) or the choice UI (EndingScene).
 *
 * Rules that keep the endings honest:
 *  - The bad ending is always reachable in the vault. It costs a second keypress,
 *    not a hidden condition.
 *  - The true ending needs only things the main path gives: the spanner, the
 *    lantern core, the phrase, and the three code fragments.
 *  - A clue never gates an ending. Clues change what the ending says.
 */

import { hasFlag, hasTool, type PlayerProfile } from './profile';

export type EndingId = 'escape' | 'preserve';

/** The reboot phrase is split in three places. The main path finds all three. */
export const CODE_FRAGMENTS = [
  'code-fragment-1',
  'code-fragment-2',
  'code-fragment-3',
] as const;

/** Tools the true ending needs. Both are main-path rewards. */
export const TRUE_ENDING_TOOLS = ['resonance-spanner', 'lantern-core'] as const;

/** Story flags the true ending needs, besides the fragments. */
export const TRUE_ENDING_FLAGS = ['reboot-code'] as const;

export function clueFlag(clue: string): string {
  return `clue:${clue}`;
}

export function hasClue(profile: PlayerProfile, clue: string): boolean {
  return hasFlag(profile, clueFlag(clue));
}

export function codeFragmentsHeld(profile: PlayerProfile): number {
  return CODE_FRAGMENTS.filter((fragment) => hasFlag(profile, fragment)).length;
}

export interface EndingCheck {
  id: EndingId;
  available: boolean;
  /** What is still missing, in player words. Empty when available. */
  missing: string[];
}

/**
 * The ending conditions, for tests, the character sheet, and any future UI.
 * `escape` is always available: leaving is always a choice.
 */
export function endingChecks(profile: PlayerProfile): EndingCheck[] {
  const missing: string[] = [];
  for (const tool of TRUE_ENDING_TOOLS) {
    if (!hasTool(profile, tool)) missing.push(tool.replace(/-/g, ' '));
  }
  for (const flag of TRUE_ENDING_FLAGS) {
    if (!hasFlag(profile, flag)) missing.push('the reboot phrase');
  }
  const fragments = codeFragmentsHeld(profile);
  if (fragments < CODE_FRAGMENTS.length) {
    missing.push(`the rest of the code (${fragments}/${CODE_FRAGMENTS.length})`);
  }
  return [
    { id: 'escape', available: true, missing: [] },
    { id: 'preserve', available: missing.length === 0, missing },
  ];
}
