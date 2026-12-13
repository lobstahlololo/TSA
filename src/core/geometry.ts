/**
 * geometry.ts — plain 2D helpers.
 * Owns: rectangles, overlap tests, and axis-separated movement with collision.
 * Does not know about Phaser, entities, or gameplay rules.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export function clamp(value: number, lo: number, hi: number): number {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Strict AABB overlap. Touching edges do not count as an overlap. */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function containsPoint(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function rectCenter(r: Rect): Vec2 {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Shortest distance between two rectangles. Zero when they touch or overlap. */
export function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), 0);
  const dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h), 0);
  return Math.hypot(dx, dy);
}

export interface MoveResult {
  x: number;
  y: number;
  movedX: number;
  movedY: number;
  hitX: boolean;
  hitY: boolean;
}

/**
 * Moves a rectangle by (dx, dy) and resolves it against static solids, one axis
 * at a time. Axis order matters: X then Y gives predictable corner behaviour.
 * Two passes per axis stop a body from slipping through a corner between two
 * solids. This is deliberately simple, and it is deterministic.
 */
export function moveWithCollision(
  rect: Rect,
  dx: number,
  dy: number,
  solids: readonly Rect[],
): MoveResult {
  const startX = rect.x;
  const startY = rect.y;
  let x = rect.x;
  let y = rect.y;

  if (dx !== 0) {
    x += dx;
    for (let pass = 0; pass < 2; pass++) {
      let corrected = false;
      for (const solid of solids) {
        const test: Rect = { x, y, w: rect.w, h: rect.h };
        if (!overlaps(test, solid)) continue;
        x = dx > 0 ? solid.x - rect.w : solid.x + solid.w;
        corrected = true;
      }
      if (!corrected) break;
    }
  }

  if (dy !== 0) {
    y += dy;
    for (let pass = 0; pass < 2; pass++) {
      let corrected = false;
      for (const solid of solids) {
        const test: Rect = { x, y, w: rect.w, h: rect.h };
        if (!overlaps(test, solid)) continue;
        y = dy > 0 ? solid.y - rect.h : solid.y + solid.h;
        corrected = true;
      }
      if (!corrected) break;
    }
  }

  return {
    x,
    y,
    movedX: x - startX,
    movedY: y - startY,
    hitX: Math.abs(x - startX - dx) > 0.001,
    hitY: Math.abs(y - startY - dy) > 0.001,
  };
}
