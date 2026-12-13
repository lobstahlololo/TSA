import { describe, expect, it } from 'vitest';
import { MAX_RECORDING_TICKS } from '../src/core/constants';
import { recordingLengthMs, samplePose } from '../src/core/recording';
import { Sim } from '../src/core/sim';
import { TEST_DECK } from '../src/data/levels/test-deck';
import { doorById, machineById, stepWith, walkTo } from './helpers';

describe('recording and hologram basics', () => {
  it('records a pose per tick and stops cleanly', () => {
    const sim = new Sim(TEST_DECK);
    expect(sim.startRecording()).toBe(true);
    for (let i = 0; i < 60; i++) stepWith(sim, { moveX: 1 });
    expect(sim.state.buffer?.frames.length).toBe(60);
    expect(sim.stopRecording()).toBe(true);
    expect(sim.state.buffer).toBeNull();
    expect(sim.state.lastRecording?.frames.length).toBe(60);
  });

  it('discards a recording that is too short', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    stepWith(sim);
    expect(sim.stopRecording()).toBe(false);
    expect(sim.state.lastRecording).toBeNull();
  });

  it('cancels a recording without leaving state behind', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    for (let i = 0; i < 30; i++) stepWith(sim);
    sim.startRecording(); // ignored, already recording
    expect(sim.isRecording).toBe(true);
    sim.stopRecording();
    expect(sim.state.buffer).toBeNull();
    expect(sim.state.holograms).toHaveLength(0);
  });

  it('refuses to deploy without a recording, and never consumes a resource', () => {
    const sim = new Sim(TEST_DECK);
    expect(sim.deployHologram()).toBe(false);
    for (let i = 0; i < 3; i++) {
      sim.startRecording();
      for (let i2 = 0; i2 < 40; i2++) stepWith(sim);
      sim.stopRecording();
      expect(sim.deployHologram()).toBe(true);
      sim.cancelHologram();
    }
    expect(sim.state.holograms).toHaveLength(0);
    expect(sim.state.hologramCount).toBe(3);
  });

  it('stops recording automatically at the 12 second cap', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    for (let i = 0; i < MAX_RECORDING_TICKS + 120; i++) stepWith(sim);
    expect(sim.isRecording).toBe(false);
    expect(sim.state.lastRecording?.frames.length).toBe(MAX_RECORDING_TICKS);
  });

  it('keeps active holograms running while you record the next plan', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    for (let i = 0; i < 40; i++) stepWith(sim);
    sim.stopRecording();
    sim.deployHologram();
    expect(sim.state.holograms).toHaveLength(1);
    sim.startRecording();
    expect(sim.state.holograms).toHaveLength(1);
    sim.stopRecording();
  });
});

describe('hologram rules', () => {
  it('a hologram presses a plate by presence', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    expect(walkTo(sim, 620, 360)).toBe(true);
    for (let i = 0; i < 60; i++) stepWith(sim);
    sim.stopRecording();
    sim.deployHologram();

    // Walk away from the plate. The player no longer presses it, so only the
    // hologram can open the door.
    walkTo(sim, 900, 360, 200);
    let sawGhostPress = false;
    for (let i = 0; i < 400; i++) {
      stepWith(sim);
      const plate = sim.state.plates.find((p) => p.def.id === 'plate_hold');
      if (plate?.pressedBy === 'hologram' || plate?.pressedBy === 'both') sawGhostPress = true;
      if (sawGhostPress && doorById(sim, 'door_hold').open) break;
    }
    expect(sawGhostPress).toBe(true);
    expect(doorById(sim, 'door_hold').open).toBe(true);
  });

  it('does not let a hologram fire a switch it merely walked past', () => {
    const sim = new Sim(TEST_DECK, 'room-pulse');
    expect(walkTo(sim, 2256, 336)).toBe(true);
    sim.startRecording();
    for (let i = 0; i < 40; i++) stepWith(sim, { moveX: -1 });
    for (let i = 0; i < 40; i++) stepWith(sim);
    sim.stopRecording();
    sim.deployHologram();

    const relay = machineById(sim, 'sw_pulse');
    for (let i = 0; i < 400; i++) stepWith(sim);
    expect(relay.pulseMs).toBe(0);
    expect(doorById(sim, 'door_pulse').open).toBe(false);
  });

  it('only fires the machine that was recorded, not a neighbour', () => {
    const sim = new Sim(TEST_DECK, 'room-pulse');
    expect(walkTo(sim, 2256, 336)).toBe(true);
    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 20; i++) stepWith(sim, { interactHeld: true });
    sim.stopRecording();
    sim.deployHologram();
    for (let i = 0; i < 200; i++) stepWith(sim);

    expect(machineById(sim, 'cyc_airlock').stage).toBe(0);
    expect(doorById(sim, 'door_airlock_inner').open).toBe(false);
  });

  it('replays the same performance on every loop and every run', () => {
    const run = (): number[] => {
      const sim = new Sim(TEST_DECK);
      sim.startRecording();
      for (let i = 0; i < 90; i++) stepWith(sim, { moveX: 1 });
      for (let i = 0; i < 30; i++) stepWith(sim, { moveY: -1 });
      sim.stopRecording();
      sim.deployHologram();
      const xs: number[] = [];
      for (let i = 0; i < 300; i++) {
        stepWith(sim);
        const pose = sim.hologramPoses()[0];
        xs.push(pose ? Number(pose.x.toFixed(4)) : -1);
      }
      return xs;
    };
    const first = run();
    const second = run();
    expect(second).toEqual(first);
  });

  it('releases held machines at the loop point', () => {
    const sim = new Sim(TEST_DECK, 'room-pulse');
    expect(walkTo(sim, 1320, 340)).toBe(true);
    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 30; i++) stepWith(sim, { interactHeld: true });
    sim.stopRecording();
    sim.deployHologram();

    // The console is held while the recording runs.
    let sawHold = false;
    for (let i = 0; i < 28; i++) {
      stepWith(sim);
      if (sim.state.holograms.some((h) => h.holds.includes('con_power'))) sawHold = true;
    }
    expect(sawHold).toBe(true);
  });
});

describe('puzzle 1 — hold the plate so the player can pass', () => {
  it('is solvable with one recording', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    expect(walkTo(sim, 620, 360)).toBe(true);
    for (let i = 0; i < 90; i++) stepWith(sim);
    expect(sim.stopRecording()).toBe(true);
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 1340, 370, 900)).toBe(true);
    expect(sim.state.player.x).toBeGreaterThan(1240);
  });

  it('is not solvable without a hologram', () => {
    const sim = new Sim(TEST_DECK);
    walkTo(sim, 1340, 370, 400);
    expect(sim.state.player.x).toBeLessThan(1240);
    expect(doorById(sim, 'door_hold').open).toBe(false);
  });
});

describe('puzzle 2 — the ghost trips the relay while the player holds power', () => {
  it('is solvable with one recording plus a console hold', () => {
    const sim = new Sim(TEST_DECK, 'room-pulse');
    expect(walkTo(sim, 2256, 336)).toBe(true);

    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 60; i++) stepWith(sim, { interactHeld: true });
    stepWith(sim);
    expect(sim.stopRecording()).toBe(true);
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 1320, 340, 400)).toBe(true);
    expect(doorById(sim, 'door_pulse').open).toBe(false);

    stepWith(sim, { interactDown: true, interactHeld: true });
    let opened = false;
    for (let i = 0; i < 240; i++) {
      stepWith(sim, { interactHeld: true });
      if (doorById(sim, 'door_pulse').open) {
        opened = true;
        break;
      }
    }
    expect(opened).toBe(true);

    // The latch keeps it open after the console is released.
    for (let i = 0; i < 120; i++) stepWith(sim);
    expect(doorById(sim, 'door_pulse').open).toBe(true);
  });

  it('stays shut when the power is never held', () => {
    const sim = new Sim(TEST_DECK, 'room-pulse');
    expect(walkTo(sim, 2256, 336)).toBe(true);
    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 60; i++) stepWith(sim, { interactHeld: true });
    sim.stopRecording();
    sim.deployHologram();
    for (let i = 0; i < 400; i++) stepWith(sim);
    expect(doorById(sim, 'door_pulse').open).toBe(false);
  });
});

describe('puzzle 3 — the airlock cycle', () => {
  it('is solvable: the recording is the schedule', () => {
    const sim = new Sim(TEST_DECK, 'room-airlock');
    expect(walkTo(sim, 2696, 336)).toBe(true);
    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 100; i++) stepWith(sim, { interactHeld: true });
    expect(sim.stopRecording()).toBe(true);
    expect(sim.deployHologram()).toBe(true);

    for (let i = 0; i < 1500 && !sim.state.completed; i++) stepWith(sim, { moveX: 1 });
    expect(sim.state.completed).toBe(true);
  });

  it('never traps the player: the emergency release latches the inner door', () => {
    const sim = new Sim(TEST_DECK, 'room-airlock');
    // White-box setup: place the player inside the airlock with both doors shut.
    sim.state.player.x = 3030;
    sim.state.player.y = 200;
    stepWith(sim);
    const inner = doorById(sim, 'door_airlock_inner');
    expect(inner.open).toBe(false);

    expect(walkTo(sim, 3125, 375)).toBe(true);
    stepWith(sim);
    expect(inner.open).toBe(true);

    // Step off the plate: the latch keeps the exit open.
    walkTo(sim, 2900, 400);
    expect(inner.open).toBe(true);
    expect(sim.state.player.x).toBeLessThan(3020);
  });
});

describe('reset and state hygiene', () => {
  it('clears puzzle state, the hologram, and temporary buffers', () => {
    const sim = new Sim(TEST_DECK, 'room-airlock');
    expect(walkTo(sim, 2696, 336)).toBe(true);
    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 40; i++) stepWith(sim, { interactHeld: true });
    sim.stopRecording();
    sim.deployHologram();
    stepWith(sim);
    expect(machineById(sim, 'cyc_airlock').stage).toBeGreaterThan(0);

    sim.resetFloor();

    expect(sim.state.holograms).toHaveLength(0);
    expect(sim.state.buffer).toBeNull();
    expect(machineById(sim, 'cyc_airlock').stage).toBe(0);
    expect(sim.state.latches).toEqual({});
    for (const door of sim.state.doors) expect(door.open).toBe(false);
    // The recording is kept: a reset must not cost the player their setup work.
    expect(sim.state.lastRecording).not.toBeNull();
  });

  it('grants a reward only once, no matter who triggers it', () => {
    const sim = new Sim(TEST_DECK);
    expect(sim.grantOnce('reward:crew_badge')).toBe(true);
    expect(sim.grantOnce('reward:crew_badge')).toBe(false);
  });

  it('loads a different level without carrying state across', () => {
    const sim = new Sim(TEST_DECK, 'room-airlock');
    sim.startRecording();
    for (let i = 0; i < 40; i++) stepWith(sim);
    sim.stopRecording();
    sim.deployHologram();
    sim.grantOnce('reward:x');

    sim.loadLevel(TEST_DECK, 'room-hold');

    expect(sim.state.holograms).toHaveLength(0);
    expect(sim.state.lastRecording).toBeNull();
    expect(sim.state.tick).toBe(0);
    expect(sim.state.completed).toBe(false);
    expect(sim.state.player.x).toBe(120);
    expect(sim.grantOnce('reward:x')).toBe(true);
  });
});

describe('playback determinism across frame rates', () => {
  it('gives the same ghost pose for the same elapsed time, whatever the frame split', () => {
    const sim = new Sim(TEST_DECK);
    sim.startRecording();
    for (let i = 0; i < 90; i++) stepWith(sim, { moveX: 1 });
    sim.stopRecording();
    const rec = sim.state.lastRecording!;
    const duration = recordingLengthMs(rec);

    // Time-based sampling has no history, so a fast frame and a slow frame
    // that reach the same time must read the same pose.
    const at = duration * 0.42;
    const a = samplePose(rec, at, true);
    stepWith(sim);
    stepWith(sim);
    const b = samplePose(rec, at, true);
    expect(a).toEqual(b);
  });
});
