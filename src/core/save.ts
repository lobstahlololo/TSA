/**
 * save.ts — the save file as plain data, and the only place it is checked.
 * Owns: the save shape, its version, and validation of untrusted stored text.
 * Does not own: where it is stored (systems/saveStore) or when it is written (scenes).
 *
 * A save holds the profile and the room the player stood in. It never holds
 * puzzle state: a room rebuilds from its level file, so a saved game can never
 * carry a half-open door or a stuck relay into the next session.
 */

import { createProfile, type PlayerProfile } from './profile';

/** Bump when the shape changes. An older or newer file is refused, not guessed at. */
export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  /** ISO time of the write. Shown on the title screen. */
  savedAt: string;
  levelId: string;
  /** Room to resume in. An unknown room falls back to the level's start. */
  roomId: string;
  profile: PlayerProfile;
}

export type SaveRead =
  | { status: 'empty' }
  | { status: 'unreadable'; reason: string }
  | { status: 'ok'; save: SaveData };

/** Builds a save from live state. The profile is copied, so later play cannot edit it. */
export function createSave(
  profile: PlayerProfile,
  levelId: string,
  roomId: string,
  savedAt: string = new Date().toISOString(),
): SaveData {
  return {
    version: SAVE_VERSION,
    savedAt,
    levelId,
    roomId,
    profile: {
      xp: profile.xp,
      ranks: { ...profile.ranks },
      credits: profile.credits,
      tools: [...profile.tools],
      flags: { ...profile.flags },
    },
  };
}

export function serializeSave(save: SaveData): string {
  return JSON.stringify(save);
}

/**
 * Reads stored text. Every field is checked here, so a hand-edited or half-written
 * file becomes a plain message instead of a broken game.
 * `knownLevel` is supplied by the caller, which owns the level list.
 */
export function loadSave(
  raw: string | null | undefined,
  knownLevel: (id: string) => boolean,
): SaveRead {
  if (!raw) return { status: 'empty' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { status: 'unreadable', reason: 'The save file is damaged.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { status: 'unreadable', reason: 'The save file is damaged.' };
  }
  const data = parsed as Partial<SaveData>;
  if (data.version !== SAVE_VERSION) {
    return { status: 'unreadable', reason: 'The save file is from another version.' };
  }
  if (typeof data.levelId !== 'string' || !knownLevel(data.levelId)) {
    return { status: 'unreadable', reason: 'The save names a deck this game does not have.' };
  }
  if (!data.profile || typeof data.profile !== 'object') {
    return { status: 'unreadable', reason: 'The save has no character.' };
  }
  return {
    status: 'ok',
    save: {
      version: SAVE_VERSION,
      savedAt: typeof data.savedAt === 'string' ? data.savedAt : '',
      levelId: data.levelId,
      roomId: typeof data.roomId === 'string' ? data.roomId : '',
      profile: profileFromSave({ profile: data.profile } as SaveData),
    },
  };
}

/** Turns stored data into a clean profile. Bad numbers and unknown flags are dropped. */
export function profileFromSave(save: Pick<SaveData, 'profile'>): PlayerProfile {
  const stored = save.profile as Partial<PlayerProfile> | undefined;
  const tools = Array.isArray(stored?.tools)
    ? stored.tools.filter((tool): tool is string => typeof tool === 'string')
    : [];
  const flags: Record<string, true> = {};
  if (stored?.flags && typeof stored.flags === 'object') {
    for (const [key, value] of Object.entries(stored.flags)) {
      if (value === true) flags[key] = true;
    }
  }
  return createProfile({
    xp: finite(stored?.xp),
    credits: finite(stored?.credits),
    ranks: stored?.ranks,
    tools,
    flags,
  });
}

function finite(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
