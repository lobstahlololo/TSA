/**
 * Five character builds play the whole story to the true ending.
 *
 * This is the anti-lockout test the design promises: no attribute choice, and
 * no spending, can make the main line impossible. Every build walks the same
 * critical path, because rank 1 is always enough for that path. The ranks only
 * change the route a player would choose; see progression.test.ts for those.
 * The run ends at the reboot hold, so the ending conditions are part of the
 * guarantee, not just the puzzles.
 */

import { describe, expect, it } from 'vitest';
import { createProfile, type PlayerProfile } from '../src/core/profile';
import { endingChecks } from '../src/core/story';
import { Sim } from '../src/core/sim';
import { levelById } from '../src/data/levels';
import { doorById, stepWith, walkTo } from './helpers';

function tap(sim: Sim): void {
  stepWith(sim, { interactDown: true, interactHeld: true });
  stepWith(sim, {});
}

function idle(sim: Sim, ticks: number): void {
  for (let i = 0; i < ticks; i++) stepWith(sim);
}

function recordStandAndDeploy(sim: Sim, ticks = 40): void {
  sim.startRecording();
  for (let i = 0; i < ticks; i++) stepWith(sim);
  sim.stopRecording();
  expect(sim.deployHologram()).toBe(true);
  for (let i = 0; i < 3; i++) stepWith(sim);
}

function recordHold(sim: Sim, ticks: number): void {
  sim.startRecording();
  stepWith(sim, { interactDown: true, interactHeld: true });
  for (let i = 0; i < ticks; i++) stepWith(sim, { interactHeld: true });
  sim.stopRecording();
}

function playCrashSite(sim: Sim): void {
  expect(walkTo(sim, 936, 436, 900)).toBe(true);
  tap(sim);
  expect(walkTo(sim, 1340, 380, 900)).toBe(true);

  expect(walkTo(sim, 1970, 535, 900)).toBe(true);
  recordStandAndDeploy(sim);
  expect(walkTo(sim, 2620, 380, 1200)).toBe(true);

  expect(walkTo(sim, 2770, 535, 900)).toBe(true);
  recordStandAndDeploy(sim, 60);
  expect(walkTo(sim, 3900, 380, 1200)).toBe(true);

  expect(walkTo(sim, 4560, 530, 900)).toBe(true);
  recordStandAndDeploy(sim, 60);
  expect(walkTo(sim, 4010, 530, 900)).toBe(true);
  idle(sim, 10);
  expect(doorById(sim, 'door114').open).toBe(true);
  expect(walkTo(sim, 4990, 360, 900)).toBe(true);
  expect(sim.state.completed).toBe(true);
}

function playTown(sim: Sim): void {
  expect(walkTo(sim, 416, 436, 900)).toBe(true);
  sim.startRecording();
  tap(sim);
  idle(sim, 200);
  sim.stopRecording();
  expect(sim.deployHologram()).toBe(true);
  expect(walkTo(sim, 1340, 380, 1200)).toBe(true);

  expect(walkTo(sim, 1465, 535, 900)).toBe(true);
  recordStandAndDeploy(sim);
  expect(walkTo(sim, 2265, 535, 900)).toBe(true);
  recordStandAndDeploy(sim);
  expect(walkTo(sim, 2620, 380, 1200)).toBe(true);

  // The archive: A, then B, then C.
  expect(walkTo(sim, 2736, 436, 900)).toBe(true);
  tap(sim);
  expect(walkTo(sim, 3036, 436, 900)).toBe(true);
  tap(sim);
  expect(walkTo(sim, 3336, 436, 900)).toBe(true);
  tap(sim);
  idle(sim, 10);
  expect(doorById(sim, 'door123').open).toBe(true);
  expect(walkTo(sim, 3680, 360, 1200)).toBe(true);
  expect(sim.state.completed).toBe(true);
}

function playShip(sim: Sim): void {
  expect(walkTo(sim, 240, 430, 900)).toBe(true);
  recordHold(sim, 60);
  expect(sim.deployHologram()).toBe(true);
  expect(walkTo(sim, 940, 430, 1200)).toBe(true);
  recordHold(sim, 60);
  expect(sim.deployHologram()).toBe(true);
  expect(walkTo(sim, 630, 535, 1200)).toBe(true);
  idle(sim, 20);
  expect(doorById(sim, 'door131').open).toBe(true);
  expect(walkTo(sim, 1340, 380, 1200)).toBe(true);

  expect(walkTo(sim, 1536, 436, 900)).toBe(true);
  sim.startRecording();
  tap(sim);
  idle(sim, 100);
  sim.stopRecording();
  expect(sim.deployHologram()).toBe(true);
  expect(walkTo(sim, 2300, 380, 1500)).toBe(true);

  expect(walkTo(sim, 2760, 530, 1200)).toBe(true);
  recordStandAndDeploy(sim);
  expect(walkTo(sim, 3210, 530, 1200)).toBe(true);
  recordStandAndDeploy(sim);
  expect(walkTo(sim, 2985, 530, 1200)).toBe(true);
  idle(sim, 20);
  expect(doorById(sim, 'door133').open).toBe(true);

  expect(walkTo(sim, 3380, 380, 1500)).toBe(true);
  expect(walkTo(sim, 3410, 332, 900)).toBe(true);
  // The copies recorded for the vault hold the two memory plates while the
  // player holds the reboot console. That is the true ending's last puzzle.
  expect(sim.state.signals.mem133a).toBe(true);
  expect(sim.state.signals.mem133b).toBe(true);
  tap(sim);
  expect(sim.state.rebooted).toBe(true);
  idle(sim, 260);
  expect(sim.state.ending).toBe('preserve');
  expect(sim.state.completed).toBe(true);
}

function playWholeGame(profile: PlayerProfile): void {
  const sim = new Sim(levelById('level-01')!, undefined, profile);
  playCrashSite(sim);
  sim.loadLevel(levelById('level-02')!);
  playTown(sim);
  sim.loadLevel(levelById('level-03')!);
  playShip(sim);
}

const BUILDS: { name: string; profile: () => PlayerProfile }[] = [
  {
    name: 'no ranks spent (worst case)',
    profile: () => createProfile(),
  },
  {
    name: 'Holography 3',
    profile: () => createProfile({ xp: 900, ranks: { holography: 3, engineering: 1, communication: 1 } }),
  },
  {
    name: 'Engineering 3',
    profile: () => createProfile({ xp: 900, ranks: { holography: 1, engineering: 3, communication: 1 } }),
  },
  {
    name: 'Communication 3',
    profile: () => createProfile({ xp: 900, ranks: { holography: 1, engineering: 1, communication: 3 } }),
  },
  {
    name: 'balanced 2 / 2 / 2',
    profile: () => createProfile({ xp: 900, ranks: { holography: 2, engineering: 2, communication: 2 } }),
  },
];

describe('every build can finish the story', () => {
  for (const build of BUILDS) {
    it(`reaches the reboot with ${build.name}`, () => {
      const profile = build.profile();
      playWholeGame(profile);

      expect(profile.flags['objective:reboot']).toBe(true);
      expect(profile.tools).toContain('resonance-spanner');
      expect(profile.tools).toContain('lantern-core');
      expect(profile.flags['reboot-code']).toBe(true);
      expect(profile.flags['ending:preserve']).toBe(true);
      expect(profile.flags['crew-carried']).toBe(true);
      expect(profile.flags['lattice-deactivated']).toBeUndefined();
      expect(endingChecks(profile).every((check) => check.available)).toBe(true);
      expect(profile.xp).toBeGreaterThan(600);
      expect(profile.credits).toBeGreaterThanOrEqual(0);
    });
  }

  it('the town pays enough for both shop items without grinding', () => {
    const profile = createProfile();
    const sim = new Sim(levelById('level-02')!, undefined, profile);
    playTown(sim);
    // Puzzles pay; there is no repeatable source of credits.
    expect(profile.credits).toBe(130);
    expect(profile.xp).toBeGreaterThanOrEqual(180);
  });
});
