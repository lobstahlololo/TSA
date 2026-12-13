/**
 * profile.ts — the RPG layer: experience, attribute ranks, credits, tools, flags.
 * Owns: what the player has earned and what a rank allows.
 * Does not own: the gameplay effects of a rank (sim.ts reads them) or any drawing.
 *
 * Design rule: rank 1 is always enough to finish the story. Ranks add new ways
 * to solve a puzzle, not keys to doors. Nothing here can make the story
 * unsolvable, and no rank is ever consumed.
 */

export type AttributeKey = 'holography' | 'engineering' | 'communication';

export const ATTRIBUTES: readonly AttributeKey[] = ['holography', 'engineering', 'communication'];

export const MIN_RANK = 1;
export const MAX_RANK = 3;

/** Experience needed for character levels 1 to 5. Four points in a full game. */
export const LEVEL_XP: readonly number[] = [0, 100, 250, 450, 650];

export interface Requirement {
  /** Attribute that must be at least `rank`. */
  attr?: AttributeKey;
  rank?: number;
  /** Credits the player must have. */
  credits?: number;
  /** Tool the player must carry. */
  tool?: string;
  /** Story flag the player must hold. */
  flag?: string;
}

export interface PlayerProfile {
  xp: number;
  ranks: Record<AttributeKey, number>;
  credits: number;
  tools: string[];
  flags: Record<string, true>;
}

export interface RankInfo {
  name: string;
  summary: string;
  /** One line per rank, starting at rank 1. Shown in the character screen. */
  ranks: [string, string, string];
}

/** Player-facing text. The character screen is built from this table. */
export const ATTRIBUTE_INFO: Record<AttributeKey, RankInfo> = {
  holography: {
    name: 'Holography',
    summary: 'Longer recordings and better coordination.',
    ranks: [
      'Base recording time and one camera slot.',
      'Recording +3 s. A plate stays lit for a moment after the copy steps off.',
      'Recording +6 s total. A third camera slot.',
    ],
  },
  engineering: {
    name: 'Engineering',
    summary: 'Better use of machinery, and repairs.',
    ranks: [
      'Hold a console with E. Use working machines.',
      'Clamp: tap a console and it stays on after you let go.',
      'Repair: broken machinery works for you.',
    ],
  },
  communication: {
    name: 'Communication',
    summary: 'More dialogue, more clues, more ways to get tools.',
    ranks: [
      'Talk to everyone. Basic answers only.',
      'Ask about the ship. People share what they know.',
      'Persuade. Some people hand over a tool instead of a hint.',
    ],
  },
};

export function createProfile(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  const ranks: Record<AttributeKey, number> = {
    holography: MIN_RANK,
    engineering: MIN_RANK,
    communication: MIN_RANK,
  };
  if (overrides.ranks) {
    for (const key of ATTRIBUTES) {
      const value = overrides.ranks[key];
      if (value !== undefined) ranks[key] = clampRank(value);
    }
  }
  return {
    xp: Math.max(0, overrides.xp ?? 0),
    ranks,
    credits: Math.max(0, overrides.credits ?? 0),
    tools: [...(overrides.tools ?? [])],
    flags: { ...(overrides.flags ?? {}) },
  };
}

export function clampRank(rank: number): number {
  return Math.max(MIN_RANK, Math.min(MAX_RANK, Math.round(rank)));
}

export function rankOf(profile: PlayerProfile, key: AttributeKey): number {
  return profile.ranks[key] ?? MIN_RANK;
}

/** Character level for a given experience total. */
export function levelForXp(xp: number): number {
  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  return level;
}

/** Points earned so far: one per character level after the first. */
export function pointsEarned(profile: PlayerProfile): number {
  return levelForXp(profile.xp) - 1;
}

export function pointsSpent(profile: PlayerProfile): number {
  return ATTRIBUTES.reduce((sum, key) => sum + rankOf(profile, key) - MIN_RANK, 0);
}

export function pointsAvailable(profile: PlayerProfile): number {
  return Math.max(0, pointsEarned(profile) - pointsSpent(profile));
}

/** Adds experience. Returns how many character levels were gained. */
export function addXp(profile: PlayerProfile, amount: number): number {
  if (amount <= 0) return 0;
  const before = levelForXp(profile.xp);
  profile.xp += amount;
  return levelForXp(profile.xp) - before;
}

export interface UpgradeCheck {
  ok: boolean;
  reason?: string;
}

export function canUpgrade(profile: PlayerProfile, key: AttributeKey): UpgradeCheck {
  if (rankOf(profile, key) >= MAX_RANK) return { ok: false, reason: 'Already at rank 3' };
  if (pointsAvailable(profile) < 1) return { ok: false, reason: 'No attribute points yet' };
  return { ok: true };
}

export function upgrade(profile: PlayerProfile, key: AttributeKey): boolean {
  if (!canUpgrade(profile, key).ok) return false;
  profile.ranks[key] = clampRank(rankOf(profile, key) + 1);
  return true;
}

export function hasTool(profile: PlayerProfile, id: string): boolean {
  return profile.tools.includes(id);
}

export function addTool(profile: PlayerProfile, id: string): boolean {
  if (hasTool(profile, id)) return false;
  profile.tools.push(id);
  return true;
}

export function hasFlag(profile: PlayerProfile, flag: string): boolean {
  return profile.flags[flag] === true;
}

export function setFlag(profile: PlayerProfile, flag: string): boolean {
  if (hasFlag(profile, flag)) return false;
  profile.flags[flag] = true;
  return true;
}

export function addCredits(profile: PlayerProfile, amount: number): void {
  profile.credits += Math.max(0, Math.round(amount));
}

/** Spends credits only if the player has them. Never goes negative. */
export function spendCredits(profile: PlayerProfile, amount: number): boolean {
  if (profile.credits < amount) return false;
  profile.credits -= amount;
  return true;
}

/**
 * Checks a dialogue or machine requirement. The reason text is shown to the
 * player: a stated block teaches, a hidden one teaches nothing.
 */
export function meetsRequirement(profile: PlayerProfile, req?: Requirement): UpgradeCheck {
  if (!req) return { ok: true };
  if (req.attr) {
    const need = req.rank ?? MIN_RANK;
    if (rankOf(profile, req.attr) < need) {
      return { ok: false, reason: `Needs ${ATTRIBUTE_INFO[req.attr].name} ${need}` };
    }
  }
  if (req.tool && !hasTool(profile, req.tool)) {
    return { ok: false, reason: `Needs the ${req.tool.replace(/-/g, ' ')}` };
  }
  if (req.flag && !hasFlag(profile, req.flag)) {
    return { ok: false, reason: 'You do not know this yet' };
  }
  if (req.credits !== undefined && profile.credits < req.credits) {
    return { ok: false, reason: `Costs ${req.credits} credits (you have ${profile.credits})` };
  }
  return { ok: true };
}
