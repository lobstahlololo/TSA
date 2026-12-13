/**
 * save.test.ts — the save file: its shape, its version, and its refusal rules.
 *
 * These tests never touch a browser. `localStorage` lives in systems/saveStore;
 * everything worth trusting is pure and runs here.
 */

import { describe, expect, it } from 'vitest';
import { levelById } from '../src/data/levels';
import { createProfile } from '../src/core/profile';
import { SAVE_VERSION, createSave, loadSave, profileFromSave, serializeSave } from '../src/core/save';
import { Sim } from '../src/core/sim';
import { endingChecks } from '../src/core/story';

const known = (id: string) => levelById(id) !== undefined;

function richProfile() {
  return createProfile({
    xp: 300,
    credits: 45,
    ranks: { holography: 2, engineering: 3, communication: 1 },
    tools: ['resonance-spanner', 'lantern-core'],
    flags: {
      'code-fragment-1': true,
      'code-fragment-2': true,
      'code-fragment-3': true,
      'reboot-code': true,
      'clue:sol-loop': true,
    },
  });
}

describe('save file', () => {
  it('keeps the whole character through a round trip', () => {
    const save = createSave(richProfile(), 'level-03', 'vault', '2026-12-13T10:00:00.000Z');
    const read = loadSave(serializeSave(save), known);
    expect(read.status).toBe('ok');
    if (read.status !== 'ok') return;
    expect(read.save.levelId).toBe('level-03');
    expect(read.save.roomId).toBe('vault');
    expect(read.save.savedAt).toBe('2026-12-13T10:00:00.000Z');
    expect(read.save.profile.xp).toBe(300);
    expect(read.save.profile.credits).toBe(45);
    expect(read.save.profile.ranks).toEqual({ holography: 2, engineering: 3, communication: 1 });
    expect(read.save.profile.tools).toEqual(['resonance-spanner', 'lantern-core']);
    expect(read.save.profile.flags['reboot-code']).toBe(true);
  });

  it('stores a copy, so later play cannot rewrite a saved file', () => {
    const profile = createProfile({ xp: 10, tools: ['lantern-core'] });
    const save = createSave(profile, 'level-01', 'wake');
    profile.xp = 999;
    profile.tools.push('resonance-spanner');
    profile.flags['clue:sol-loop'] = true;
    expect(save.profile.xp).toBe(10);
    expect(save.profile.tools).toEqual(['lantern-core']);
    expect(save.profile.flags['clue:sol-loop']).toBeUndefined();
  });

  it('reports an empty store as empty, not as damage', () => {
    expect(loadSave(null, known).status).toBe('empty');
    expect(loadSave('', known).status).toBe('empty');
  });

  it('refuses damaged text and names the problem', () => {
    const read = loadSave('{ not json', known);
    expect(read.status).toBe('unreadable');
    if (read.status === 'unreadable') expect(read.reason.length).toBeGreaterThan(5);
  });

  it('refuses a save from another version', () => {
    const save = { ...createSave(richProfile(), 'level-02', 'town'), version: SAVE_VERSION + 1 };
    expect(loadSave(JSON.stringify(save), known).status).toBe('unreadable');
  });

  it('refuses a save that names a deck this game does not have', () => {
    const save = { ...createSave(richProfile(), 'level-02', 'town'), levelId: 'level-99' };
    expect(loadSave(JSON.stringify(save), known).status).toBe('unreadable');
  });

  it('refuses a save with no character', () => {
    const save = createSave(richProfile(), 'level-02', 'town') as unknown as Record<string, unknown>;
    delete save.profile;
    expect(loadSave(JSON.stringify(save), known).status).toBe('unreadable');
  });

  it('cleans bad numbers and false flags instead of trusting them', () => {
    const read = loadSave(
      JSON.stringify({
        version: SAVE_VERSION,
        savedAt: '2026-12-13T10:00:00.000Z',
        levelId: 'level-01',
        roomId: 'wake',
        profile: {
          xp: 'lots',
          credits: null,
          ranks: { holography: 9, engineering: -4, communication: 2 },
          tools: ['lantern-core', 7],
          flags: { 'clue:relay': true, 'clue:fake': false, 'clue:zero': 1 },
        },
      }),
      known,
    );
    expect(read.status).toBe('ok');
    if (read.status !== 'ok') return;
    expect(read.save.profile.xp).toBe(0);
    expect(read.save.profile.credits).toBe(0);
    expect(read.save.profile.ranks).toEqual({ holography: 3, engineering: 1, communication: 2 });
    expect(read.save.profile.tools).toEqual(['lantern-core']);
    expect(read.save.profile.flags).toEqual({ 'clue:relay': true });
  });

  it('keeps a full run able to reach the true ending after a load', () => {
    const save = createSave(richProfile(), 'level-03', 'vault');
    const loaded = profileFromSave(save);
    const checks = endingChecks(loaded);
    expect(checks.find((check) => check.id === 'preserve')?.available).toBe(true);
    expect(checks.find((check) => check.id === 'escape')?.available).toBe(true);
  });

  it('falls back to the level start when the saved room is gone', () => {
    const level = levelById('level-02');
    if (!level) throw new Error('level-02 is missing');
    const sim = new Sim(level, 'room-that-was-renamed', createProfile());
    expect(sim.state.player.x).toBe(level.spawn.x);
    expect(sim.state.player.y).toBe(level.spawn.y);
  });
});
