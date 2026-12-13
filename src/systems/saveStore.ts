/**
 * saveStore.ts — the only file that touches browser storage.
 * Owns: reading, writing, and clearing the save in `localStorage`.
 * Does not own: the save shape (core/save) or when a save is written (scenes).
 *
 * Every call is guarded. A blocked or full store must never break play: the game
 * runs on without a save, and the title screen simply offers no continue.
 */

import type { PlayerProfile } from '../core/profile';
import { createSave, loadSave, serializeSave, type SaveRead } from '../core/save';
import { levelById } from '../data/levels';

export const SAVE_KEY = 'holo-deck-save';

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    // Private mode can refuse access to the object itself.
    return null;
  }
}

export function readSave(): SaveRead {
  const store = storage();
  if (!store) return { status: 'empty' };
  let raw: string | null = null;
  try {
    raw = store.getItem(SAVE_KEY);
  } catch {
    return { status: 'empty' };
  }
  return loadSave(raw, (id) => levelById(id) !== undefined);
}

/** Writes a save. Returns false when the browser refused, never throws. */
export function writeSave(profile: PlayerProfile, levelId: string, roomId: string): boolean {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(SAVE_KEY, serializeSave(createSave(profile, levelId, roomId)));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try {
    storage()?.removeItem(SAVE_KEY);
  } catch {
    // Nothing to do: an unreadable save is refused by loadSave anyway.
  }
}
