/**
 * keymap.ts — the action-to-key table.
 * Owns: which physical keys map to which action.
 * The input system reads this, so a remap screen later changes data, not code.
 */

export type ActionName =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'interact'
  | 'record'
  | 'deploy'
  | 'cancel'
  | 'reset'
  | 'character'
  | 'pause';

export type Keymap = Record<ActionName, string[]>;

export const ACTION_ORDER: ActionName[] = [
  'left',
  'right',
  'up',
  'down',
  'interact',
  'record',
  'deploy',
  'cancel',
  'reset',
  'character',
  'pause',
];

export const DEFAULT_KEYMAP: Keymap = {
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  interact: ['E'],
  record: ['R'],
  deploy: ['Q'],
  cancel: ['F'],
  reset: ['T'],
  character: ['C'],
  pause: ['ESC'],
};

/** Hints for the on-screen key legend, derived from the keymap. */
export const CONTROL_HINTS: { keys: string; text: string }[] = [
  { keys: 'WASD / ARROWS', text: 'move' },
  { keys: 'E', text: 'interact' },
  { keys: 'R', text: 'record' },
  { keys: 'Q', text: 'deploy / replay' },
  { keys: 'F', text: 'dismiss' },
  { keys: 'T', text: 'reset deck' },
  { keys: 'C', text: 'character' },
  { keys: 'ESC', text: 'pause' },
];
