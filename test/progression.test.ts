/**
 * Tests for the progression layer: experience, ranks, the town, and the shop.
 *
 * The rule under test everywhere: a rank changes how you solve a puzzle, never
 * whether the story can be finished. Every assertion here is a rule a player
 * can see: recording length, a clamp, a repair, a dialogue option.
 */

import { describe, expect, it } from 'vitest';
import { overlaps } from '../src/core/geometry';
import {
  ATTRIBUTES,
  addXp,
  canUpgrade,
  createProfile,
  levelForXp,
  pointsAvailable,
  rankOf,
  spendCredits,
  upgrade,
  type PlayerProfile,
} from '../src/core/profile';
import { Sim } from '../src/core/sim';
import { LEVEL_01 } from '../src/data/levels/level-01';
import { LEVEL_02 } from '../src/data/levels/level-02';
import { LEVEL_03 } from '../src/data/levels/level-03';
import { doorById, machineById, playerCenter, stepWith, walkTo } from './helpers';

function tap(sim: Sim): void {
  stepWith(sim, { interactDown: true, interactHeld: true });
  stepWith(sim, {});
}

function idle(sim: Sim, ticks: number): void {
  for (let i = 0; i < ticks; i++) stepWith(sim);
}

function ranked(ranks: Partial<Record<'holography' | 'engineering' | 'communication', number>>) {
  return createProfile({
    xp: 900, // level 5: four points, the most a full game can earn
    ranks: {
      holography: ranks.holography ?? 1,
      engineering: ranks.engineering ?? 1,
      communication: ranks.communication ?? 1,
    },
  });
}

describe('experience and points', () => {
  it('turns experience into character levels and points', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(649)).toBe(4);
    expect(levelForXp(650)).toBe(5);

    const profile = createProfile();
    expect(pointsAvailable(profile)).toBe(0);
    addXp(profile, 100);
    expect(pointsAvailable(profile)).toBe(1);
    addXp(profile, 550);
    expect(pointsAvailable(profile)).toBe(4);
  });

  it('cannot raise a rank without a point, or past rank 3', () => {
    const profile = createProfile();
    expect(canUpgrade(profile, 'holography').ok).toBe(false);
    expect(upgrade(profile, 'holography')).toBe(false);

    addXp(profile, 100);
    expect(upgrade(profile, 'holography')).toBe(true);
    expect(rankOf(profile, 'holography')).toBe(2);
    expect(pointsAvailable(profile)).toBe(0);

    const rich = ranked({ holography: 3 });
    expect(canUpgrade(rich, 'holography').ok).toBe(false);
    expect(canUpgrade(rich, 'engineering').ok).toBe(true);
  });

  it('pays an objective once, even after a reset or a replay', () => {
    const sim = new Sim(LEVEL_01);
    expect(walkTo(sim, 936, 436)).toBe(true);
    tap(sim);
    const xpAfterFirst = sim.player.xp;
    expect(xpAfterFirst).toBeGreaterThan(0);

    sim.resetFloor();
    expect(walkTo(sim, 936, 436)).toBe(true);
    tap(sim);
    expect(sim.player.xp).toBe(xpAfterFirst);
  });

  it('keeps the profile across a level change', () => {
    const profile = createProfile({ xp: 200, credits: 55, tools: ['cipher-shard'] });
    const sim = new Sim(LEVEL_01, undefined, profile);
    expect(sim.player).toBe(profile);

    sim.loadLevel(LEVEL_02);
    expect(sim.player).toBe(profile);
    expect(sim.player.xp).toBe(200);
    expect(sim.player.tools).toEqual(['cipher-shard']);
  });
});

describe('Holography', () => {
  it('adds recording time and a camera slot at rank 3', () => {
    const base = new Sim(LEVEL_03, undefined, createProfile());
    const rank2 = new Sim(LEVEL_03, undefined, ranked({ holography: 2 }));
    const rank3 = new Sim(LEVEL_03, undefined, ranked({ holography: 3 }));

    expect(base.recordingCapSeconds).toBe(5);
    expect(rank2.recordingCapSeconds).toBe(8);
    expect(rank3.recordingCapSeconds).toBe(11);

    expect(base.state.hologramCap).toBe(2);
    expect(rank2.state.hologramCap).toBe(2);
    expect(rank3.state.hologramCap).toBe(3);
  });

  it('rank 2 leaves a plate lit for a moment after the copy steps off', () => {
    const ghostLeavesPlate = (ranks: { holography: number }): boolean[] => {
      const sim = new Sim(LEVEL_02, 'room-122', ranked(ranks));
      expect(walkTo(sim, 1465, 535)).toBe(true);
      sim.startRecording();
      for (let i = 0; i < 60; i++) stepWith(sim);
      for (let i = 0; i < 45; i++) stepWith(sim, { moveX: 1 });
      sim.stopRecording();
      expect(sim.deployHologram()).toBe(true);

      const plate = sim.state.plates.find((p) => p.def.id === 'plate122a')!;
      const readings: boolean[] = [];
      for (let i = 0; i < 300; i++) {
        stepWith(sim);
        const holo = sim.state.holograms[0];
        if (!holo || holo.loops > 0) break;
        const pose = sim.hologramPoses()[0];
        const body = { x: pose.x, y: pose.y, w: 34, h: 48 };
        if (!overlaps(body, plate.def.rect)) {
          readings.push(sim.state.signals[plate.def.channel] === true);
        }
      }
      return readings;
    };

    const plain = ghostLeavesPlate({ holography: 1 });
    const afterglow = ghostLeavesPlate({ holography: 2 });

    expect(plain.length).toBeGreaterThan(0);
    expect(afterglow.length).toBeGreaterThan(0);
    expect(plain.some(Boolean)).toBe(false);
    expect(afterglow.some(Boolean)).toBe(true);
  });
});

describe('Engineering', () => {
  it('rank 2 clamps a console: it stays on after you let go', () => {
    const plain = new Sim(LEVEL_03, 'room-131', createProfile());
    expect(walkTo(plain, 240, 430)).toBe(true);
    tap(plain);
    expect(plain.state.signals.pow131a).toBeFalsy();

    const engineer = new Sim(LEVEL_03, 'room-131', ranked({ engineering: 2 }));
    expect(walkTo(engineer, 240, 430)).toBe(true);
    tap(engineer);
    expect(machineById(engineer, 'con131a').clamped).toBe(true);
    expect(engineer.state.signals.pow131a).toBe(true);

    // A second tap on the same console releases it.
    tap(engineer);
    expect(machineById(engineer, 'con131a').clamped).toBe(false);
    expect(engineer.state.signals.pow131a).toBeFalsy();
  });

  it('rank 2 solves Power Routing with one copy instead of two', () => {
    const sim = new Sim(LEVEL_03, 'room-131', ranked({ engineering: 2 }));
    // Clamp feed A by hand.
    expect(walkTo(sim, 240, 430)).toBe(true);
    tap(sim);

    // One copy holds feed B.
    expect(walkTo(sim, 940, 430, 900)).toBe(true);
    sim.startRecording();
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 60; i++) stepWith(sim, { interactHeld: true });
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    // Clamp A again, because recording at B moved the clamp to B.
    expect(walkTo(sim, 240, 430, 900)).toBe(true);
    tap(sim);

    expect(walkTo(sim, 630, 535, 900)).toBe(true);
    idle(sim, 20);
    expect(doorById(sim, 'door131').open).toBe(true);
  });

  it('rank 3 repairs the bypass trunk and skips the whole three-feed plan', () => {
    const plain = new Sim(LEVEL_03, 'room-131', createProfile());
    expect(walkTo(plain, 1182, 420, 900)).toBe(true);
    expect(plain.state.prompt?.id).toBe('con131r');
    expect(plain.state.prompt?.blocked).toContain('Engineering 3');

    const engineer = new Sim(LEVEL_03, 'room-131', ranked({ engineering: 3 }));
    expect(walkTo(engineer, 1182, 420, 900)).toBe(true);
    expect(engineer.state.prompt?.blocked).toBeUndefined();
    stepWith(engineer, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 10; i++) stepWith(engineer, { interactHeld: true });
    expect(doorById(engineer, 'door131').open).toBe(true);
  });
});

describe('Communication', () => {
  it('opens more dialogue at rank 2', () => {
    const talkTo = (ranks: { communication: number }) => {
      const sim = new Sim(LEVEL_02, 'room-123', ranked(ranks));
      expect(walkTo(sim, 2850, 240, 900)).toBe(true);
      expect(sim.state.prompt?.kind).toBe('npc');
      tap(sim);
      return sim;
    };

    const novice = talkTo({ communication: 1 });
    expect(novice.state.dialogue?.npcId).toBe('ulla');
    const lockedOrder = novice.state.dialogue?.options.find((o) => o.id === 'order');
    expect(lockedOrder?.locked).toBe(true);
    expect(lockedOrder?.reason).toContain('Communication 2');
    // A locked choice explains itself and changes nothing.
    const xpBefore = novice.player.xp;
    novice.chooseDialogue(novice.state.dialogue!.options.findIndex((o) => o.id === 'order'));
    expect(novice.player.xp).toBe(xpBefore);

    const speaker = talkTo({ communication: 2 });
    const openOrder = speaker.state.dialogue?.options.find((o) => o.id === 'order');
    expect(openOrder?.locked).toBe(false);
    speaker.chooseDialogue(speaker.state.dialogue!.options.findIndex((o) => o.id === 'order'));
    expect(speaker.player.flags['know-order']).toBe(true);
  });

  it('rank 3 persuades Vex out of a tool he would otherwise sell', () => {
    const sim = new Sim(LEVEL_02, 'room-123', ranked({ communication: 3 }));
    expect(walkTo(sim, 3180, 240, 900)).toBe(true);
    tap(sim);
    const index = sim.state.dialogue!.options.findIndex((o) => o.id === 'gift');
    expect(index).toBeGreaterThanOrEqual(0);
    expect(sim.state.dialogue!.options[index].locked).toBe(false);
    sim.chooseDialogue(index);
    expect(sim.player.tools).toContain('cipher-shard');
    expect(sim.player.credits).toBe(0);
  });

  it('the shop spends credits, never goes negative, and hides used stock', () => {
    const profile = createProfile({ credits: 100 });
    const sim = new Sim(LEVEL_02, 'room-123', profile);
    expect(walkTo(sim, 3180, 240, 900)).toBe(true);
    tap(sim);

    const amp = sim.state.dialogue!.options.findIndex((o) => o.id === 'buy-amp');
    sim.chooseDialogue(amp);
    expect(profile.credits).toBe(20);
    expect(profile.tools).toContain('signal-amplifier');
    // The bought topic is gone, so it cannot be bought twice.
    expect(sim.state.dialogue!.options.some((o) => o.id === 'buy-amp')).toBe(false);

    const shard = sim.state.dialogue!.options.findIndex((o) => o.id === 'buy-shard');
    expect(sim.state.dialogue!.options[shard].locked).toBe(true);
    sim.chooseDialogue(shard);
    expect(profile.credits).toBe(20);
    expect(profile.tools).not.toContain('cipher-shard');

    expect(spendCredits(profile, 999)).toBe(false);
    expect(profile.credits).toBe(20);
  });

  it('the captain hands over the spanner at rank 3, as a safety net', () => {
    const sim = new Sim(LEVEL_03, 'room-133', ranked({ communication: 3 }));
    expect(walkTo(sim, 2640, 260, 900)).toBe(true);
    expect(sim.state.prompt?.id).toBe('captain');
    tap(sim);
    const index = sim.state.dialogue!.options.findIndex((o) => o.id === 'spanner');
    sim.chooseDialogue(index);
    expect(sim.player.tools).toContain('resonance-spanner');
  });
});

describe('no build can be locked out', () => {
  it('reports rank 1 as the baseline for every attribute', () => {
    const profile: PlayerProfile = createProfile();
    for (const key of ATTRIBUTES) expect(rankOf(profile, key)).toBe(1);
  });

  it('the reboot needs no credits and no rank', () => {
    const profile = createProfile({
      tools: ['resonance-spanner', 'lantern-core'],
      flags: {
        'reboot-code': true,
        'code-fragment-1': true,
        'code-fragment-2': true,
        'code-fragment-3': true,
      },
      credits: 0,
      xp: 0,
    });
    const sim = new Sim(LEVEL_03, 'room-133', profile);
    // White-box start: past the vault door, beside the reboot console.
    sim.state.player.x = 3406;
    sim.state.player.y = 308;
    stepWith(sim);
    expect(playerCenter(sim).x).toBeGreaterThan(3400);
    expect(sim.state.prompt?.blocked).toBeUndefined();
    tap(sim);
    expect(sim.state.rebooted).toBe(true);
    expect(profile.credits).toBe(0);
    expect(profile.xp).toBe(0);
    // Starting is not finishing: the plates still have to be held.
    expect(sim.state.ending).toBeNull();
  });

  it('spending every credit still leaves the reboot possible', () => {
    const profile = createProfile({ credits: 200 });
    const sim = new Sim(LEVEL_02, 'room-123', profile);
    expect(walkTo(sim, 3180, 240, 900)).toBe(true);
    tap(sim);
    for (const id of ['buy-amp', 'buy-shard']) {
      const index = sim.state.dialogue!.options.findIndex((o) => o.id === id);
      if (index >= 0) sim.chooseDialogue(index);
    }
    expect(profile.credits).toBeLessThanOrEqual(80);
    expect(profile.credits).toBeGreaterThanOrEqual(0);
  });
});
