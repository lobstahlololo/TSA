/**
 * common.ts — shared level geometry helpers.
 * Owns: the shell walls, the divider-with-door shape, and sign placement.
 * Does not own: level content. Every level file places its own objects.
 *
 * Grid: 1280x720 per room, 720 tall. Interior is y 40..640. Doorways are
 * 140 tall at y 300..440, always in a 40-wide divider.
 */

import type { Rect } from '../../core/geometry';
import type { DoorDef } from '../../core/level';

export const ROOM_W = 1280;
export const ROOM_H = 720;
export const DOOR_TOP = 300;
export const DOOR_H = 140;

/** Outer walls for a level `width` pixels wide. */
export function shell(width: number): Rect[] {
  return [
    { x: 0, y: 0, w: width, h: 40 },
    { x: 0, y: 640, w: width, h: 80 },
    { x: 0, y: 0, w: 40, h: 720 },
    { x: width - 40, y: 0, w: 40, h: 720 },
  ];
}

/** Wall segments above and below a doorway at `x`. The door itself fills the gap. */
export function doorwayWall(x: number): Rect[] {
  return [
    { x, y: 40, w: 40, h: DOOR_TOP - 40 },
    { x, y: DOOR_TOP + DOOR_H, w: 40, h: 640 - (DOOR_TOP + DOOR_H) },
  ];
}

export function doorAt(id: string, x: number, channel: string, label: string): DoorDef {
  return { id, rect: { x, y: DOOR_TOP, w: 40, h: DOOR_H }, channel, label };
}

/**
 * Standard sign position at the left of a room.
 * Low enough to clear the HUD panel in the top-left corner of the screen.
 */
export function signAt(roomIndex: number, title: string, lines: string[]) {
  return { x: roomIndex * ROOM_W + 70, y: 132, title, lines };
}
