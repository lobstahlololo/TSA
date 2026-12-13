/**
 * inputSource.ts — reads the keyboard and produces sim input frames.
 * Owns: key binding, held state, and latched press edges.
 * Does not own: what the input means (sim.ts) or what it draws (scenes).
 *
 * Why presses are latched instead of using Phaser's JustDown:
 * Phaser clears a key's "just pressed" flag on key up. A quick tap that starts
 * and ends inside one frame therefore reads as "never pressed" and the action is
 * lost. That is a real dropped-input bug, not a test artefact. So a press is
 * recorded the moment Phaser reports the keydown, and it waits in `pressed`
 * until a consumer takes it.
 */

import Phaser from 'phaser';
import type { InputFrame } from '../core/sim';
import { ACTION_ORDER, type ActionName, type Keymap } from '../data/keymap';

const ALL_ACTIONS: ActionName[] = ACTION_ORDER;

export class InputSource {
  private readonly keys: Partial<Record<ActionName, Phaser.Input.Keyboard.Key[]>> = {};
  private readonly codes: Partial<Record<ActionName, number[]>> = {};
  private readonly pressed = new Set<number>();
  private interactLatch = false;

  constructor(scene: Phaser.Scene, keymap: Keymap) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is not available in this browser');

    for (const action of ALL_ACTIONS) {
      const names = keymap[action];
      const codes: number[] = [];
      this.keys[action] = names.map((name) => {
        const key = keyboard.addKey(name, true, false);
        codes.push(key.keyCode);
        return key;
      });
      this.codes[action] = codes;
    }

    // One listener for every key. Fires during Phaser's own input update, which
    // runs before the scene update, so a press is always visible for one frame.
    keyboard.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) return;
      this.pressed.add(event.keyCode);
    });
  }

  isDown(action: ActionName): boolean {
    return (this.keys[action] ?? []).some((key) => key.isDown);
  }

  /** True once per physical press, even if the release came in the same frame. */
  justPressed(action: ActionName): boolean {
    let pressed = false;
    for (const code of this.codes[action] ?? []) {
      if (this.pressed.delete(code)) pressed = true;
    }
    return pressed;
  }

  /** Builds one input frame. Latches the interact edge for the next sim step. */
  frame(): InputFrame {
    if (this.justPressed('interact')) this.interactLatch = true;
    return {
      moveX: (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0),
      moveY: (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0),
      interactDown: this.interactLatch,
      interactHeld: this.isDown('interact'),
    };
  }

  /** Called after the first step of a frame consumes the interact edge. */
  consumeInteract(): void {
    this.interactLatch = false;
  }

  /** Drops latched input. Used when the game pauses or resumes. */
  reset(): void {
    this.interactLatch = false;
    this.pressed.clear();
  }
}
