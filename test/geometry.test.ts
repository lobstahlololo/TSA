import { describe, expect, it } from 'vitest';
import { moveWithCollision, overlaps, rectGap, type Rect } from '../src/core/geometry';

const solid: Rect = { x: 100, y: 0, w: 40, h: 720 };

describe('geometry', () => {
  it('detects overlap and rejects touching edges', () => {
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(overlaps({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
  });

  it('measures the gap between rectangles', () => {
    expect(rectGap({ x: 0, y: 0, w: 10, h: 10 }, { x: 30, y: 0, w: 10, h: 10 })).toBe(20);
    expect(rectGap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(0);
  });

  it('stops a body at a wall instead of passing through it', () => {
    const body: Rect = { x: 0, y: 300, w: 34, h: 48 };
    const result = moveWithCollision(body, 120, 0, [solid]);
    expect(result.x).toBe(66);
    expect(result.hitX).toBe(true);
    expect(result.movedX).toBeLessThan(120);
  });

  it('lets a body move freely when nothing blocks it', () => {
    const body: Rect = { x: 0, y: 300, w: 34, h: 48 };
    const result = moveWithCollision(body, 20, 10, [solid]);
    expect(result.x).toBe(20);
    expect(result.y).toBe(310);
    expect(result.hitX).toBe(false);
    expect(result.hitY).toBe(false);
  });
});
