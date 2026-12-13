/**
 * Shared test helpers. These drive the Sim exactly like the scene does:
 * one fixed step per call, one input frame per step.
 */

import type { InputFrame } from '../src/core/sim';
import type { Sim } from '../src/core/sim';

export const STILL: InputFrame = {
  moveX: 0,
  moveY: 0,
  interactDown: false,
  interactHeld: false,
};

export function stepWith(sim: Sim, overrides: Partial<InputFrame> = {}): void {
  sim.step({ ...STILL, ...overrides });
}

export function playerCenter(sim: Sim): { x: number; y: number } {
  const p = sim.state.player;
  return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
}

/**
 * Walks the player toward a point. Returns true when within 5 px on both axes.
 * Simple on purpose: the prototype rooms are open enough for straight lines to
 * work, and a path-finder in the test harness would hide rule bugs.
 */
export function walkTo(sim: Sim, tx: number, ty: number, maxTicks = 600): boolean {
  for (let i = 0; i < maxTicks; i++) {
    const { x, y } = playerCenter(sim);
    const dx = tx - x;
    const dy = ty - y;
    if (Math.abs(dx) <= 5 && Math.abs(dy) <= 5) return true;
    stepWith(sim, {
      moveX: Math.abs(dx) <= 5 ? 0 : Math.sign(dx),
      moveY: Math.abs(dy) <= 5 ? 0 : Math.sign(dy),
    });
  }
  return false;
}

export function doorById(sim: Sim, id: string) {
  const door = sim.state.doors.find((d) => d.def.id === id);
  if (!door) throw new Error(`no door ${id}`);
  return door;
}

export function machineById(sim: Sim, id: string) {
  const machine = sim.state.machines.find((m) => m.def.id === id);
  if (!machine) throw new Error(`no machine ${id}`);
  return machine;
}
