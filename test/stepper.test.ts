import { describe, expect, it } from 'vitest';
import { FixedStepper } from '../src/core/stepper';

describe('FixedStepper', () => {
  it('converts smooth frames into whole fixed steps', () => {
    const stepper = new FixedStepper();
    let steps = 0;
    // 25 frames of 4 ms is 100 ms: five whole steps, with the rest carried over.
    for (let i = 0; i < 25; i++) steps += stepper.addFrame(4);
    expect(steps).toBe(5);
    expect(stepper.pendingMs).toBeGreaterThan(16);
    // Four more milliseconds crosses the sixth step boundary.
    expect(stepper.addFrame(4)).toBe(1);
  });

  it('caps a slow frame instead of running a spiral', () => {
    const stepper = new FixedStepper();
    expect(stepper.addFrame(300)).toBe(5);
    // 3.2 s of panic time would be 192 steps; the cap protects the frame rate
    expect(stepper.addFrame(20)).toBeLessThanOrEqual(5);
  });

  it('ignores bad frame times', () => {
    const stepper = new FixedStepper();
    expect(stepper.addFrame(0)).toBe(0);
    expect(stepper.addFrame(-16)).toBe(0);
    expect(stepper.addFrame(Number.NaN)).toBe(0);
  });

  it('does not drift when the same time is split into more frames', () => {
    const a = new FixedStepper();
    const b = new FixedStepper();
    let stepsA = 0;
    let stepsB = 0;
    // One second of real time, delivered as 60 frames and as 120 frames.
    for (let i = 0; i < 60; i++) stepsA += a.addFrame(16.6667);
    for (let i = 0; i < 120; i++) stepsB += b.addFrame(8.3333);
    // Rounding on the frame boundary may cost one step, never more.
    expect(Math.abs(stepsA - stepsB)).toBeLessThanOrEqual(1);
    expect(Math.abs(stepsA - 60)).toBeLessThanOrEqual(1);
    expect(Math.abs(stepsB - 60)).toBeLessThanOrEqual(1);
  });
});
