/**
 * Story tests: clues, foreshadowing beats, and both endings.
 *
 * The rules under test:
 *  - The bad ending is always reachable, and needs two presses to commit.
 *  - The true ending needs only main-path rewards, and the memory plates must
 *    stay lit for the whole reboot.
 *  - Clues change what an ending says, never whether it is possible.
 */

import { describe, expect, it } from 'vitest';
import { validateLevel, type LevelData } from '../src/core/level';
import { createProfile, type PlayerProfile } from '../src/core/profile';
import { Sim } from '../src/core/sim';
import { endingChecks, hasClue } from '../src/core/story';
import { CLUES, clueById, discoveredClues, endingText } from '../src/data/story';
import { LEVELS } from '../src/data/levels';
import { LEVEL_01 } from '../src/data/levels/level-01';
import { LEVEL_03 } from '../src/data/levels/level-03';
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

const ALL_FRAGMENTS = {
  'code-fragment-1': true as const,
  'code-fragment-2': true as const,
  'code-fragment-3': true as const,
};

function fullKit(extra: Partial<PlayerProfile> = {}): PlayerProfile {
  return createProfile({
    tools: ['resonance-spanner', 'lantern-core'],
    flags: { ...ALL_FRAGMENTS, 'reboot-code': true },
    ...extra,
  });
}

/** Opens the vault with two copies and a body, exactly as the puzzle is played. */
function openVault(sim: Sim): void {
  expect(walkTo(sim, 2760, 530, 900)).toBe(true);
  recordStandAndDeploy(sim, 40);
  expect(walkTo(sim, 3210, 530, 1200)).toBe(true);
  recordStandAndDeploy(sim, 40);
  expect(walkTo(sim, 2985, 530, 1200)).toBe(true);
  idle(sim, 20);
  expect(doorById(sim, 'door133').open).toBe(true);
}

function standAtConsole(sim: Sim): void {
  expect(walkTo(sim, 3410, 332, 1200)).toBe(true);
  expect(sim.state.prompt?.id).toBe('reb133');
}

describe('ending conditions', () => {
  it('lists exactly the two endings, and only the true one can be unavailable', () => {
    const checks = endingChecks(createProfile());
    expect(checks.map((check) => check.id)).toEqual(['escape', 'preserve']);
    expect(checks.find((c) => c.id === 'escape')?.available).toBe(true);
    expect(checks.find((c) => c.id === 'preserve')?.available).toBe(false);

    const full = endingChecks(fullKit());
    expect(full.every((check) => check.available)).toBe(true);
    expect(full.every((check) => check.missing.length === 0)).toBe(true);
  });

  it('says what the true ending is still missing, and why', () => {
    const partial = createProfile({
      tools: ['resonance-spanner'],
      flags: { 'code-fragment-1': true },
    });
    const missing = endingChecks(partial).find((c) => c.id === 'preserve')!.missing.join(' | ');
    expect(missing).toContain('lantern core');
    expect(missing).toContain('reboot phrase');
    expect(missing).toContain('1/3');
  });
});

describe('clues', () => {
  it('records a clue from a conversation and lists it in the sheet', () => {
    const sim = new Sim(LEVEL_01, 'room-113');
    expect(walkTo(sim, 2670, 240, 900)).toBe(true);
    expect(sim.state.prompt?.id).toBe('sol-echo');
    tap(sim);
    expect(sim.state.dialogue?.npcId).toBe('sol-echo');

    const index = sim.state.dialogue!.options.findIndex((o) => o.id === 'listen');
    sim.chooseDialogue(index);
    expect(hasClue(sim.player, 'sol-loop')).toBe(true);
    expect(discoveredClues(sim.player).map((c) => c.id)).toEqual(['sol-loop']);

    // The branch is tracked, and a once-only topic does not come back.
    expect(sim.player.flags['topic:sol-echo:listen']).toBe(true);
    expect(sim.state.dialogue!.options.some((o) => o.id === 'listen')).toBe(false);
  });

  it('every clue a topic grants exists in the catalogue', () => {
    const granted: string[] = [];
    for (const level of LEVELS) {
      for (const npc of level.npcs ?? []) {
        for (const topic of npc.topics) {
          if (topic.grants?.clue) granted.push(topic.grants.clue);
        }
      }
    }
    expect(granted.length).toBeGreaterThan(0);
    for (const id of granted) expect(clueById(id), `unknown clue "${id}"`).toBeDefined();
    // The catalogue is the player-facing record, so it has text for each clue.
    for (const clue of CLUES) {
      expect(clue.title.length).toBeGreaterThan(0);
      expect(clue.note.length).toBeGreaterThan(0);
    }
  });
});

describe('dialogue writing', () => {
  it('every speaker has a greeting and short, complete lines that fit the panel', () => {
    for (const level of LEVELS) {
      for (const npc of level.npcs ?? []) {
        const who = `${level.id}/${npc.id}`;
        expect(npc.greeting, `${who} has no greeting`).toBeTruthy();
        expect(npc.greeting!.length, `${who} greeting is too long for the panel`).toBeLessThanOrEqual(260);
        for (const topic of npc.topics) {
          const at = `${who}.${topic.id}`;
          expect(topic.text.length, `${at} reply is too long for the panel`).toBeLessThanOrEqual(280);
          expect(topic.label.length, `${at} label is too long for the choice row`).toBeLessThanOrEqual(44);
          expect(/[.!?]$/.test(topic.text), `${at} reply does not end a sentence`).toBe(true);
        }
      }
      for (const beat of level.beats ?? []) {
        for (const line of beat.lines) {
          expect(line.length, `${level.id}/${beat.id} line is too long for one subtitle`).toBeLessThanOrEqual(120);
        }
      }
    }
  });
});

describe('foreshadowing beats', () => {
  it('plays one line when a puzzle lands, then goes quiet', () => {
    const sim = new Sim(LEVEL_01, 'room-113');
    expect(sim.state.subtitle).toBeNull();

    expect(walkTo(sim, 2770, 535, 600)).toBe(true);
    recordStandAndDeploy(sim, 60);

    expect(sim.state.subtitle?.speaker).toBe('SOL');
    expect(sim.state.subtitle?.text).toContain('copy that means it');
    expect(sim.state.beatsShown).toContain('b113');

    idle(sim, 200);
    expect(sim.state.subtitle).toBeNull();
    // A beat is paid once, not on every later evaluation.
    expect(sim.state.beatsShown.filter((id) => id === 'b113')).toHaveLength(1);
  });

  it('rejects a beat that waits on a signal nothing produces', () => {
    const level = JSON.parse(JSON.stringify(LEVEL_01)) as LevelData;
    level.beats = [{ id: 'bad-beat', when: 'nothing_makes_this', lines: ['x'] }];
    expect(validateLevel(level).some((p) => p.includes('nothing_makes_this'))).toBe(true);
  });

  it('rejects a reboot with no plates to hold', () => {
    const level = JSON.parse(JSON.stringify(LEVEL_03)) as LevelData;
    const machine = level.machines.find((m) => m.id === 'reb133');
    if (!machine || machine.type !== 'reboot') throw new Error('reb133 is not a reboot');
    machine.needsSignals = [];
    expect(validateLevel(level).some((p) => p.includes('needsSignals'))).toBe(true);
  });
});

describe('the true ending', () => {
  it('needs the memory plates held for the whole reboot', () => {
    const profile = fullKit();
    const sim = new Sim(LEVEL_03, 'room-133', profile);
    openVault(sim);
    // Dismiss the copies: the code is right, but nothing holds the plates.
    sim.cancelHologram();
    standAtConsole(sim);
    tap(sim);
    expect(sim.state.rebooted).toBe(true);

    idle(sim, 120);
    expect(sim.state.ending).toBeNull();
    expect(sim.state.rebootMs).toBe(0);
    expect(sim.state.notices.some((n) => n.text.includes('stalled'))).toBe(true);
  });

  it('carries the crew out when the vault is held', () => {
    const profile = fullKit();
    const sim = new Sim(LEVEL_03, 'room-133', profile);
    openVault(sim);
    standAtConsole(sim);
    expect(sim.state.prompt?.blocked).toBeUndefined();

    tap(sim);
    idle(sim, 260);

    expect(sim.state.ending).toBe('preserve');
    expect(sim.state.completed).toBe(true);
    expect(profile.flags['ending:preserve']).toBe(true);
    expect(profile.flags['crew-carried']).toBe(true);
    expect(profile.flags['lattice-deactivated']).toBeUndefined();
    expect(profile.flags['objective:reboot']).toBe(true);
  });
});

describe('the bad ending', () => {
  it('arms on the first press and commits on the second', () => {
    const sim = new Sim(LEVEL_03, 'room-133');
    sim.state.player.x = 3700;
    sim.state.player.y = 308;
    stepWith(sim);
    expect(sim.state.prompt?.id).toBe('reb134');

    tap(sim);
    expect(sim.state.ending).toBeNull();
    expect(sim.state.machines.find((m) => m.def.id === 'reb134')?.armed).toBe(true);
    expect(sim.state.prompt?.label).toContain('second press');

    tap(sim);
    expect(sim.state.ending).toBe('escape');
    expect(sim.state.completed).toBe(true);
    expect(sim.player.flags['ending:escape']).toBe(true);
    expect(sim.player.flags['lattice-deactivated']).toBe(true);
    expect(sim.player.flags['crew-carried']).toBeUndefined();
    // Leaving is not a reboot, so the crew objective is not paid.
    expect(sim.player.flags['objective:reboot']).toBeUndefined();
  });

  it('is available with no discoveries at all', () => {
    const profile = createProfile();
    const sim = new Sim(LEVEL_03, 'room-133', profile);
    sim.state.player.x = 3700;
    sim.state.player.y = 308;
    stepWith(sim);
    expect(sim.state.prompt?.blocked).toBeUndefined();
  });

  it('cannot be undone by a reset of the deck', () => {
    const sim = new Sim(LEVEL_03, 'room-133');
    sim.state.player.x = 3700;
    sim.state.player.y = 308;
    stepWith(sim);
    tap(sim);
    tap(sim);
    expect(sim.state.ending).toBe('escape');
    idle(sim, 5);
    expect(sim.state.ending).toBe('escape');
  });
});

describe('ending text', () => {
  it('has both endings written, with a title and lines', () => {
    for (const id of ['escape', 'preserve'] as const) {
      const text = endingText(createProfile(), id);
      expect(text.title.length).toBeGreaterThan(0);
      expect(text.lines.length).toBeGreaterThanOrEqual(4);
      for (const line of text.lines) expect(line.length).toBeGreaterThan(0);
    }
  });

  it('adds a line when the run discovered the matching clue', () => {
    const plain = endingText(createProfile(), 'escape');
    const informed = endingText(
      createProfile({ flags: { 'clue:crew-truth': true } }),
      'escape',
    );
    expect(informed.lines.length).toBe(plain.lines.length + 1);
    expect(informed.lines.some((line) => line.includes('You knew'))).toBe(true);

    const kind = endingText(createProfile({ flags: { 'clue:relay': true } }), 'preserve');
    expect(kind.lines.some((line) => line.includes('relay was the best thing'))).toBe(true);
  });
});
