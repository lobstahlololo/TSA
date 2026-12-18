/**
 * index.ts — the level list and lookup.
 * Owns: which levels exist and which one starts the game.
 * Does not own: level content.
 *
 * Deck order: Crash Site → Relay Ridge → Alien Town → Ferry Dock → Abandoned Ship.
 * The `number` shown in the HUD is the deck order. The id (e.g. level-02) is
 * the stable key used by saves and tests, so it does not always match the number.
 */

import type { LevelData } from '../../core/level';
import { FERRY_DOCK } from './ferry-dock';
import { LEVEL_01 } from './level-01';
import { LEVEL_02 } from './level-02';
import { LEVEL_03 } from './level-03';
import { RELAY_RIDGE } from './relay-ridge';

export const LEVELS: LevelData[] = [LEVEL_01, RELAY_RIDGE, LEVEL_02, FERRY_DOCK, LEVEL_03];
export const FIRST_LEVEL: LevelData = LEVEL_01;

export function levelById(id: string): LevelData | undefined {
  return LEVELS.find((level) => level.id === id);
}
