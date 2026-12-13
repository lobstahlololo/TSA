/**
 * index.ts — the level list and lookup.
 * Owns: which levels exist and which one starts the game.
 * Does not own: level content.
 */

import type { LevelData } from '../../core/level';
import { LEVEL_01 } from './level-01';
import { LEVEL_02 } from './level-02';
import { LEVEL_03 } from './level-03';

export const LEVELS: LevelData[] = [LEVEL_01, LEVEL_02, LEVEL_03];
export const FIRST_LEVEL: LevelData = LEVEL_01;

export function levelById(id: string): LevelData | undefined {
  return LEVELS.find((level) => level.id === id);
}
