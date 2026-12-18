/**
 * Guard tests for the sprite grids in src/art/actors.ts.
 * A miscounted row would draw the wrong pixel at the wrong place, or throw
 * when a row is undefined. These checks catch that in Node, before a browser.
 */

import { describe, expect, it } from 'vitest';
import { ACTOR_GRIDS, ACTOR_H, ACTOR_W } from '../src/art/actors';

const LEGEND = new Set(['.', '#', 'L', 'W', 'G', 'D', 'V', 'T', 'g', 'C']);

describe('sprite grids', () => {
  for (const [name, rows] of Object.entries(ACTOR_GRIDS)) {
    it(`${name} is ${ACTOR_W} x ${ACTOR_H} and uses only legend pixels`, () => {
      expect(rows).toHaveLength(ACTOR_H);
      for (const row of rows) {
        expect(row.length).toBe(ACTOR_W);
        for (const ch of row) expect(LEGEND.has(ch), `bad pixel "${ch}" in ${name}`).toBe(true);
      }
    });
  }

  it('has a second walk frame for the player in both views', () => {
    expect(ACTOR_GRIDS.frontStep).not.toEqual(ACTOR_GRIDS.front);
    expect(ACTOR_GRIDS.eastStep).not.toEqual(ACTOR_GRIDS.east);
    // The two frames differ only below the waist, so the torso stays steady.
    for (let row = 0; row < 17; row++) {
      expect(ACTOR_GRIDS.eastStep[row]).toBe(ACTOR_GRIDS.east[row]);
      expect(ACTOR_GRIDS.frontStep[row]).toBe(ACTOR_GRIDS.front[row]);
    }
  });
});
