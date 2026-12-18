import { describe, expect, it } from 'vitest';
import { validateLevel, type LevelData } from '../src/core/level';
import { FIRST_LEVEL, LEVELS, levelById } from '../src/data/levels';
import { TEST_DECK } from '../src/data/levels/test-deck';

function cloneLevel(): LevelData {
  return JSON.parse(JSON.stringify(TEST_DECK)) as LevelData;
}

describe('level validation', () => {
  it('accepts the prototype deck', () => {
    expect(validateLevel(TEST_DECK)).toEqual([]);
  });

  it('rejects a door that listens to a signal nothing produces', () => {
    const level = cloneLevel();
    level.doors.push({
      id: 'door_broken',
      rect: { x: 100, y: 100, w: 40, h: 140 },
      channel: 'nobody_produces_this',
      label: 'Broken door',
    });
    const problems = validateLevel(level);
    expect(problems.some((p) => p.includes('nobody_produces_this'))).toBe(true);
  });

  it('rejects duplicate ids', () => {
    const level = cloneLevel();
    level.plates.push({ ...level.plates[0] });
    expect(validateLevel(level).some((p) => p.includes('duplicate'))).toBe(true);
  });

  it('rejects a gate that reads an unknown signal', () => {
    const level = cloneLevel();
    level.gates.push({ id: 'gate_bad', op: 'and', inputs: ['power_raw', 'ghost_signal'], output: 'x' });
    expect(validateLevel(level).some((p) => p.includes('ghost_signal'))).toBe(true);
  });

  it('rejects a signal loop: a gate that reads a later gate', () => {
    const level = cloneLevel();
    level.gates.push(
      { id: 'gate_a', op: 'and', inputs: ['power_raw', 'b_out'], output: 'a_out' },
      { id: 'gate_b', op: 'and', inputs: ['a_out', 'power_raw'], output: 'b_out' },
    );
    // Signals are evaluated in file order, so a loop cannot resolve. The
    // validator catches it because gate_a reads b_out before it exists.
    const problems = validateLevel(level);
    expect(problems.some((p) => p.includes('gate_a') && p.includes('b_out'))).toBe(true);
  });

  it('rejects a spawn point inside a wall', () => {
    const level = cloneLevel();
    level.spawn = { x: 0, y: 0 };
    expect(validateLevel(level).some((p) => p.includes('spawn'))).toBe(true);
  });

  it('accepts every shipped level, with no dead wiring', () => {
    for (const level of LEVELS) {
      expect(validateLevel(level), `level "${level.id}" has problems`).toEqual([]);
    }
  });

  it('chains every deck once, in order, and ends on the ship', () => {
    const seen: string[] = [];
    let current: LevelData | undefined = FIRST_LEVEL;
    while (current) {
      expect(seen, `deck "${current.id}" appears twice in the chain`).not.toContain(current.id);
      seen.push(current.id);
      current = current.nextLevelId ? levelById(current.nextLevelId) : undefined;
    }
    expect(seen).toEqual(LEVELS.map((level) => level.id));
    expect(seen[seen.length - 1]).toBe('level-03');
  });
});
