/**
 * tiles.ts — the tile map: floor plates, bulkheads, and the props that sit on the deck.
 * Owns: how the world looks. Nothing else.
 * Does not own: geometry or rules. Walls, doors, plates and machines come from the
 * level file, and every sprite here is drawn inside the rect the rules already use.
 *
 * The look is a spacecraft interior on a 40 px grid: riveted floor plates, a lit
 * walkway between the doors, bulkheads for walls, cable runs and vents along the
 * top, crates and lockers along the bottom. One light direction (upper right),
 * hard edges, no gradients.
 *
 * Three decks, one language: the crashed hull, the lived-in port deck, and the
 * containment core. Only the palette and a few props change between them.
 */

import type Phaser from 'phaser';
import type { Rect } from '../core/geometry';

export type ThemeName = 'hull' | 'hab' | 'core';

/** One tile. The walls are 40 thick, so the grid lines up with the rules exactly. */
export const TILE = 40;

interface Theme {
  ground: number;
  groundAlt: number;
  groundLine: number;
  plate: number;
  bolt: number;
  walk: number;
  walkAlt: number;
  walkEdge: number;
  walkLight: number;
  bulk: number;
  bulkTop: number;
  bulkShade: number;
  bulkTrim: number;
  pipe: number;
  pipeLight: number;
  cable: number;
  stone: number;
  stoneLight: number;
  stoneDark: number;
  metal: number;
  metalTop: number;
  screen: number;
  glow: number;
  warm: number;
  door: number;
  doorFrame: number;
  doorSeam: number;
  board: number;
  boardEdge: number;
  ink: number;
}

/** The crash site: cold, damaged, one working lamp. */
const HULL: Theme = {
  ground: 0x233247,
  groundAlt: 0x26374e,
  groundLine: 0x16212f,
  plate: 0x2c4059,
  bolt: 0x50708f,
  walk: 0x2b4055,
  walkAlt: 0x27394c,
  walkEdge: 0x4c7590,
  walkLight: 0x7fe3ff,
  bulk: 0x1b2740,
  bulkTop: 0x2c3d5c,
  bulkShade: 0x0f1726,
  bulkTrim: 0x4cc9f0,
  pipe: 0x314a66,
  pipeLight: 0x496783,
  cable: 0x36506c,
  stone: 0x455772,
  stoneLight: 0x6b819f,
  stoneDark: 0x2a3b52,
  metal: 0x3a4d6a,
  metalTop: 0x5a7395,
  screen: 0x123a4a,
  glow: 0x7fe3ff,
  warm: 0xffb454,
  door: 0x8e9aa6,
  doorFrame: 0x38495f,
  doorSeam: 0x1d2836,
  board: 0x10203a,
  boardEdge: 0x4cc9f0,
  ink: 0xe9f4ff,
};

/** The port deck: lived in, warm lamps, crates stacked by the wall. */
const HAB: Theme = {
  ...HULL,
  ground: 0x2a3a4e,
  groundAlt: 0x2e3f53,
  groundLine: 0x1c2a3a,
  plate: 0x35495f,
  bolt: 0x5d7d9c,
  walk: 0x2f4660,
  walkAlt: 0x2b4159,
  walkEdge: 0x55799a,
  walkLight: 0x8ef0ff,
  bulk: 0x20304a,
  bulkTop: 0x33476a,
  bulkShade: 0x121c2e,
  bulkTrim: 0x7fe3ff,
  pipe: 0x36506b,
  pipeLight: 0x4f6d8a,
  stone: 0x4a5f7a,
  stoneLight: 0x7189a6,
  stoneDark: 0x2c3d52,
  metal: 0x415877,
  metalTop: 0x6280a2,
  screen: 0x1a3f4f,
  glow: 0x8ef0ff,
  warm: 0xffc46b,
  door: 0x9aa6b2,
  doorFrame: 0x3c4f68,
  doorSeam: 0x1f2b3b,
  board: 0x122139,
  boardEdge: 0x7fe3ff,
};

/** The containment core: darker, one warm emergency light. */
const CORE: Theme = {
  ...HULL,
  ground: 0x1c2839,
  groundAlt: 0x202d40,
  groundLine: 0x121b28,
  plate: 0x26374d,
  bolt: 0x445e7d,
  walk: 0x243a50,
  walkAlt: 0x213548,
  walkEdge: 0x456881,
  walkLight: 0x8ef0ff,
  bulk: 0x16202f,
  bulkTop: 0x263650,
  bulkShade: 0x0b1220,
  bulkTrim: 0xff8a5c,
  pipe: 0x2c4157,
  pipeLight: 0x415a74,
  cable: 0x334a63,
  stone: 0x3d4e67,
  stoneLight: 0x60758f,
  stoneDark: 0x243246,
  metal: 0x354863,
  metalTop: 0x516a8a,
  screen: 0x2a1a1a,
  glow: 0x8ef0ff,
  warm: 0xff8a5c,
  door: 0x8e9aa6,
  doorFrame: 0x33455b,
  doorSeam: 0x1a2431,
  board: 0x0d1a2c,
  boardEdge: 0xff8a5c,
};

export function themeFor(levelId: string): ThemeName {
  if (levelId === 'level-02' || levelId === 'ferry-dock') return 'hab';
  if (levelId === 'level-03') return 'core';
  return 'hull';
}

export function themePalette(name: ThemeName): Theme {
  if (name === 'hab') return HAB;
  if (name === 'core') return CORE;
  return HULL;
}

/** Fixed hash, so the same map is drawn on every load. */
function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function px(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export interface MapLevel {
  rooms: { rect: Rect }[];
  walls: Rect[];
  signs?: { x: number; y: number }[];
  size: { w: number; h: number };
}

/**
 * Builds the static map: one baked texture per room, plus one thin layer for the
 * walls. Baking matters: a room is a few thousand shapes, and a Graphics object
 * is rebuilt every frame. A texture is drawn once and costs nothing after that.
 *
 * Keys are stable per level, so a level restart reuses what is already baked.
 */
export function createMap(
  scene: Phaser.Scene,
  level: MapLevel,
  name: ThemeName,
): Phaser.GameObjects.GameObject[] {
  const theme = themePalette(name);
  const objects: Phaser.GameObjects.GameObject[] = [];

  level.rooms.forEach((room, index) => {
    const key = `map-${name}-${index}-${room.rect.w}`;
    if (!scene.textures.exists(key)) {
      const g = scene.make.graphics({ x: 0, y: 0 });
      // Room-local coordinates, so every room bakes the same way.
      const local: Rect = { x: 0, y: 0, w: room.rect.w, h: room.rect.h };
      drawRoomGround(g, local, theme);
      drawRoomScatter(g, local, theme, name);
      // Walls are baked in too, so nothing on the map is redrawn per frame.
      for (const wall of level.walls) {
        const hit = !(
          wall.x + wall.w <= room.rect.x ||
          wall.x >= room.rect.x + room.rect.w ||
          wall.y + wall.h <= room.rect.y ||
          wall.y >= room.rect.y + room.rect.h
        );
        if (!hit) continue;
        drawWall(
          g,
          { x: wall.x - room.rect.x, y: wall.y - room.rect.y, w: wall.w, h: wall.h },
          theme,
        );
      }
      for (const sign of level.signs ?? []) {
        const inside =
          sign.x - 30 >= room.rect.x &&
          sign.x - 30 < room.rect.x + room.rect.w &&
          sign.y >= room.rect.y &&
          sign.y < room.rect.y + room.rect.h;
        if (inside) drawSignBoard(g, sign.x - room.rect.x, sign.y - room.rect.y, theme);
      }
      g.generateTexture(key, room.rect.w, room.rect.h);
      g.destroy();
    }
    objects.push(
      scene.add.image(room.rect.x, room.rect.y, key).setOrigin(0, 0).setDepth(5).setName(`map-${index}`),
    );
  });

  return objects;
}

// ------------------------------------------------------------------- ground

function drawRoomGround(g: Phaser.GameObjects.Graphics, rect: Rect, t: Theme): void {
  const left = rect.x + TILE;
  const top = rect.y + TILE;
  const right = rect.x + rect.w - TILE;
  const bottom = rect.y + rect.h - 2 * TILE;
  const walkTop = rect.y + 300;
  const walkBottom = rect.y + 440;

  // One flat base, then 80 px plates. A per-tile colour swap would read as a chessboard.
  px(g, left, top, right - left, bottom - top, t.ground);
  for (let x = left; x < right; x += 80) px(g, x, top, 1, bottom - top, t.plate, 0.6);
  for (let y = top; y < bottom; y += 80) px(g, left, y, right - left, 1, t.plate, 0.6);

  for (let y = top; y < bottom; y += TILE) {
    for (let x = left; x < right; x += TILE) {
      const r = hash(x, y);
      if (r > 0.9) px(g, x, y, TILE, TILE, t.groundAlt, 0.8);
      // A floor grate here and there, always whole tiles.
      if (r > 0.94 && y + TILE < walkTop) drawGrate(g, { x, y, w: TILE, h: TILE }, t);
      // Bolts at every plate corner, with one lit edge so they read as raised.
      if (x % 80 === 0 && y % 80 === 0) {
        px(g, x + 4, y + 4, 3, 3, t.bolt, 0.9);
        px(g, x + 4, y + 4, 1, 1, t.stoneLight, 0.7);
      }
      // Wear: short scuffs, never in the same place twice.
      if (r > 0.55 && r < 0.6) px(g, x + 12, y + 26, 9, 2, t.groundLine, 0.7);
      if (r > 0.2 && r < 0.23) px(g, x + 24, y + 14, 2, 8, t.groundLine, 0.6);
    }
  }

  drawWalkway(g, left, right, walkTop, walkBottom, t);
}

/** The lit walkway: a metal deck between the doorways, with a cyan strip. */
function drawWalkway(g: Phaser.GameObjects.Graphics, left: number, right: number, top: number, bottom: number, t: Theme): void {
  px(g, left, top, right - left, bottom - top, t.walk);
  // Cross plates and a raised edge on each side.
  for (let x = left; x < right; x += 80) {
    px(g, x, top + 2, 1, bottom - top - 4, t.walkEdge, 0.35);
    px(g, x + 8, top + 10, 2, 2, t.bolt, 0.8);
    px(g, x + 8, bottom - 12, 2, 2, t.bolt, 0.8);
  }
  px(g, left, top, right - left, 3, t.walkEdge, 0.9);
  px(g, left, bottom - 3, right - left, 3, t.walkEdge, 0.9);
  px(g, left, top + 3, right - left, 2, t.walkLight, 0.22);
  // The light strip down the middle, drawn as two thin lines with a soft halo.
  const mid = Math.round((top + bottom) / 2) + 22;
  g.fillStyle(t.walkLight, 0.05);
  g.fillRect(left, mid - 7, right - left, 14);
  px(g, left, mid - 2, right - left, 2, t.walkLight, 0.5);
  px(g, left, mid + 2, right - left, 1, t.walkLight, 0.24);
  // Grating under the strip, so the deck reads as metal, not paint.
  for (let x = left + 6; x < right; x += 12) {
    px(g, x, mid - 16, 2, 10, t.walkAlt, 0.7);
    px(g, x, mid + 8, 2, 10, t.walkAlt, 0.7);
  }
}

/** A vent grille on the floor. */
function drawGrate(g: Phaser.GameObjects.Graphics, r: Rect, t: Theme): void {
  px(g, r.x + 4, r.y + 4, r.w - 8, r.h - 8, t.groundLine, 0.9);
  for (let i = 0; i < 5; i++) {
    px(g, r.x + 7, r.y + 8 + i * 6, r.w - 14, 2, t.plate, 0.75);
  }
  g.lineStyle(1, t.bolt, 0.6);
  g.strokeRect(r.x + 4.5, r.y + 4.5, r.w - 9, r.h - 9);
}

/** Props on the deck. Placed by hash and kept off the walkway. */
function drawRoomScatter(g: Phaser.GameObjects.Graphics, rect: Rect, t: Theme, name: ThemeName): void {
  const left = rect.x + TILE;
  const right = rect.x + rect.w - TILE;
  const walkTop = rect.y + 300;

  // Cable runs and a pipe along the top wall, with brackets.
  px(g, left + 20, rect.y + 86, right - left - 40, 8, t.pipe);
  px(g, left + 20, rect.y + 86, right - left - 40, 2, t.pipeLight, 0.8);
  px(g, left + 20, rect.y + 96, right - left - 40, 4, t.pipe, 0.8);
  for (let x = left + 40; x < right - 40; x += 180) {
    px(g, x, rect.y + 82, 6, 22, t.stoneDark);
    px(g, x, rect.y + 82, 2, 22, t.stoneLight, 0.5);
  }
  // Two ceiling vents, so the top of the room is not an empty band.
  for (let x = left + 220; x < right - 120; x += 560) {
    px(g, x, rect.y + 48, 96, 26, t.stoneDark, 0.85);
    for (let i = 0; i < 5; i++) px(g, x + 10, rect.y + 54 + i * 4, 76, 2, t.plate, 0.6);
    px(g, x, rect.y + 48, 96, 2, t.stoneLight, 0.6);
  }

  // Lamp pools on the walkway: three soft ellipses under each housing, so the
  // light fades out instead of ending on a visible edge.
  for (let x = left + 160; x < right - 80; x += 320) {
    for (let i = 0; i < 3; i++) {
      g.fillStyle(t.walkLight, 0.05 - i * 0.012);
      g.fillEllipse(x, rect.y + 356, 104 + i * 56, 38 + i * 20);
    }
    // The housing above the pool.
    px(g, x - 26, walkTop - 14, 52, 8, t.stoneDark);
    px(g, x - 22, walkTop - 12, 44, 4, t.walkLight, 0.8);
  }

  if (name === 'hull') {
    // Crash damage: a buckled plate, a cable spill, and debris.
    const bx = left + 96;
    px(g, bx, rect.y + 176, 120, 74, t.stoneDark, 0.9);
    px(g, bx + 6, rect.y + 182, 108, 62, t.groundAlt, 0.9);
    g.lineStyle(3, t.groundLine, 0.9);
    g.beginPath();
    g.moveTo(bx + 10, rect.y + 190);
    g.lineTo(bx + 46, rect.y + 214);
    g.lineTo(bx + 30, rect.y + 236);
    g.lineTo(bx + 74, rect.y + 240);
    g.strokePath();
    px(g, bx + 4, rect.y + 176, 112, 3, t.warm, 0.5);
    // Cable spilling from the wall.
    for (let i = 0; i < 3; i++) {
      const cy = rect.y + 246 + i * 9;
      g.lineStyle(3, t.cable, 0.9);
      g.beginPath();
      g.moveTo(left, cy);
      g.lineTo(left + 60, cy + 6);
      g.lineTo(left + 74, cy + 22 - i * 4);
      g.strokePath();
    }
    // Scattered shards, low and small.
    for (let x = left + 320; x < right - 80; x += 240) {
      if (hash(x, 91) < 0.4) continue;
      px(g, x, rect.y + 560, 18, 4, t.stoneDark);
      px(g, x + 4, rect.y + 556, 8, 4, t.stone);
      px(g, x + 38, rect.y + 572, 12, 3, t.stoneDark, 0.8);
    }
  }

  if (name === 'hab') {
    // Lockers at the top, a bench and crates at the bottom.
    for (let x = left + 380; x < right - 320; x += 520) {
      drawLockers(g, x, rect.y + 148, t);
    }
    for (let x = left + 120; x < right - 120; x += 260) {
      const stack = hash(x, 63) > 0.5;
      drawCrate(g, x, rect.y + 540, t);
      if (stack) drawCrate(g, x + 8, rect.y + 508, t);
      if (hash(x, 71) > 0.6) drawBench(g, x + 90, rect.y + 560, t);
    }
  }

  if (name === 'core') {
    // Coolant tanks, pipe bends, and hazard stripes by the doorways.
    for (let x = left + 180; x < right - 160; x += 400) {
      drawTank(g, x, rect.y + 502, t);
      if (hash(x, 47) > 0.45) drawTank(g, x + 54, rect.y + 502, t);
    }
    for (let x = left + 100; x < right - 100; x += 300) {
      px(g, x, rect.y + 210, 60, 40, t.stoneDark, 0.9);
      px(g, x + 4, rect.y + 214, 52, 32, t.groundLine, 0.9);
      for (let i = 0; i < 4; i++) {
        px(g, x + 8 + i * 13, rect.y + 220, 7, 20, t.warm, 0.35);
      }
      px(g, x, rect.y + 210, 60, 2, t.warm, 0.6);
    }
  }

  // One warm emergency lamp in every deck, near the left door.
  const lx = left + 60;
  px(g, lx, rect.y + 300, 12, 26, t.stoneDark);
  px(g, lx + 2, rect.y + 303, 8, 8, t.warm);
  g.fillStyle(t.warm, 0.06);
  g.fillEllipse(lx + 6, rect.y + 330, 90, 46);
}

function drawLockers(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  px(g, x + 3, y + 6, 126, 60, 0x000000, 0.25);
  for (let i = 0; i < 3; i++) {
    const lx = x + i * 42;
    px(g, lx, y, 40, 60, t.metal);
    px(g, lx, y, 40, 4, t.metalTop);
    px(g, lx, y + 56, 40, 4, t.stoneDark);
    px(g, lx + 30, y + 26, 4, 12, t.bolt);
    for (let v = 0; v < 3; v++) px(g, lx + 6, y + 12 + v * 6, 28, 2, t.stoneDark, 0.5);
  }
  px(g, x, y, 122, 2, t.stoneLight, 0.4);
}

function drawCrate(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  px(g, x + 3, y + 26, 34, 6, 0x000000, 0.22);
  px(g, x, y, 34, 30, t.metal);
  px(g, x, y, 34, 4, t.metalTop);
  px(g, x, y + 26, 34, 4, t.stoneDark);
  g.lineStyle(2, t.stoneDark, 0.8);
  g.strokeRect(x + 1, y + 1, 32, 28);
  px(g, x + 6, y + 8, 22, 3, t.stoneDark, 0.6);
  px(g, x + 15, y + 4, 4, 22, t.glow, 0.5);
}

function drawBench(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  px(g, x + 2, y + 14, 70, 6, 0x000000, 0.22);
  px(g, x, y, 72, 8, t.metalTop);
  px(g, x, y + 8, 72, 5, t.stoneDark);
  px(g, x + 6, y + 13, 6, 14, t.stoneDark);
  px(g, x + 60, y + 13, 6, 14, t.stoneDark);
  px(g, x, y, 72, 2, t.glow, 0.4);
}

function drawTank(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  px(g, x + 4, y + 78, 34, 8, 0x000000, 0.25);
  px(g, x, y + 10, 32, 68, t.metal);
  px(g, x, y + 10, 32, 3, t.metalTop);
  g.fillStyle(t.metal, 1);
  g.fillCircle(x + 16, y + 12, 16);
  g.fillStyle(t.metalTop, 1);
  g.fillCircle(x + 16, y + 12, 12);
  px(g, x + 6, y + 28, 20, 6, t.stoneDark, 0.8);
  px(g, x + 6, y + 44, 20, 6, t.stoneDark, 0.8);
  px(g, x + 12, y + 20, 8, 4, t.warm, 0.8);
  px(g, x, y + 10, 3, 68, t.stoneDark, 0.6);
}

// --------------------------------------------------------------------- walls

function drawWall(g: Phaser.GameObjects.Graphics, wall: Rect, t: Theme): void {
  px(g, wall.x, wall.y, wall.w, wall.h, t.bulk);
  px(g, wall.x, wall.y, wall.w, Math.min(10, wall.h), t.bulkTop);
  px(g, wall.x, wall.y + wall.h - 8, wall.w, 8, t.bulkShade, 0.9);

  // Panel seams, rivets, and one lit trim line along the walkway edge.
  for (let x = wall.x; x < wall.x + wall.w; x += 40) {
    px(g, x, wall.y, 1, wall.h, t.bulkShade, 0.8);
    px(g, x + 8, wall.y + 8, 2, 2, t.bolt, 0.8);
    px(g, x + 8, wall.y + wall.h - 12, 2, 2, t.bolt, 0.6);
  }
  for (let y = wall.y; y < wall.y + wall.h; y += 40) {
    px(g, wall.x, y, wall.w, 1, t.bulkShade, 0.5);
    px(g, wall.x + 8, y + 8, 2, 2, t.bolt, 0.5);
  }
  px(g, wall.x, wall.y, wall.w, 2, t.bulkTrim, 0.62);

  // A short wall is a door pillar: give it a light strip so the gap reads as a door.
  if (wall.w < 48 && wall.h > wall.w) {
    px(g, wall.x + wall.w - 12, wall.y + 8, 3, wall.h - 16, t.bulkTrim, 0.5);
    px(g, wall.x + 6, wall.y + 10, 2, wall.h - 20, t.stoneLight, 0.3);
  }
}

/** A sign board: dark navy plate with a cyan edge, so map text sits on dark. */
function drawSignBoard(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  const bx = x - 14;
  const by = y - 14;
  const bw = 404;
  const bh = 96;
  px(g, bx + 4, by + 6, bw, bh, 0x000000, 0.3);
  px(g, bx, by, bw, bh, t.board);
  g.lineStyle(3, t.boardEdge, 1);
  g.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
  g.lineStyle(1, t.boardEdge, 0.4);
  g.strokeRect(bx + 7.5, by + 7.5, bw - 15, bh - 15);
  // Two bolts, because a plate needs them.
  px(g, bx + 10, by + bh - 10, 3, 3, t.boardEdge, 0.8);
  px(g, bx + bw - 13, by + bh - 10, 3, 3, t.boardEdge, 0.8);
}

// --------------------------------------------------------------------- props

export function drawDoor(g: Phaser.GameObjects.Graphics, rect: Rect, open: boolean, name: ThemeName): void {
  const t = themePalette(name);
  const frame = 7;
  // Frame around the opening, and a dark passage behind the leaves.
  px(g, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, t.stoneDark);
  px(g, rect.x, rect.y, rect.w, rect.h, 0x0b1220);
  px(g, rect.x + 2, rect.y + rect.h - 16, rect.w - 4, 12, t.stoneDark, 0.9);

  if (open) {
    // Leaves pulled into the frame; the way through is dark, with a lit sill.
    px(g, rect.x, rect.y, frame, rect.h, t.doorFrame);
    px(g, rect.x + rect.w - frame, rect.y, frame, rect.h, t.doorFrame);
    px(g, rect.x + frame, rect.y, 3, rect.h, 0x05080f);
    px(g, rect.x + rect.w - frame - 3, rect.y, 3, rect.h, 0x05080f);
    px(g, rect.x + frame + 3, rect.y + 8, rect.w - (frame + 3) * 2, 3, t.glow, 0.35);
    return;
  }

  // Closed: two leaves, a centre seam, one bright handle.
  const half = Math.round((rect.w - frame * 2) / 2);
  for (const leafX of [rect.x + frame, rect.x + frame + half]) {
    px(g, leafX, rect.y + 4, half, rect.h - 8, t.door);
    px(g, leafX, rect.y + 4, half, 3, t.doorFrame, 0.6);
    px(g, leafX, rect.y + 4, 3, rect.h - 8, t.doorFrame, 0.5);
    for (let y = rect.y + 16; y < rect.y + rect.h - 14; y += 28) {
      px(g, leafX + 6, y, half - 12, 2, t.doorSeam, 0.6);
    }
  }
  px(g, rect.x + rect.w / 2 - 1, rect.y + 4, 2, rect.h - 8, t.doorSeam, 0.9);
  px(g, rect.x + frame + 1, rect.y + rect.h / 2 - 2, 4, 10, t.glow, 0.8);
}

export function drawPlate(g: Phaser.GameObjects.Graphics, rect: Rect, pressed: boolean, name: ThemeName): void {
  const t = themePalette(name);
  const light = pressed ? 0x8ff2c8 : t.glow;
  px(g, rect.x + 4, rect.y + rect.h - 8, rect.w - 8, 8, 0x000000, 0.25);
  px(g, rect.x, rect.y, rect.w, rect.h, pressed ? 0x3f7a68 : t.stone);
  px(g, rect.x, rect.y, rect.w, 6, pressed ? 0x63b79c : t.stoneLight);
  px(g, rect.x, rect.y + rect.h - 8, rect.w, 8, t.stoneDark);
  g.lineStyle(2, t.stoneDark, 0.9);
  g.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
  // Inset ring and a diamond, so it reads as a mechanism, not a floor patch.
  g.lineStyle(2, light, pressed ? 1 : 0.55);
  g.strokeRect(rect.x + 12, rect.y + 12, rect.w - 24, rect.h - 30);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2 - 4;
  g.fillStyle(light, pressed ? 1 : 0.6);
  g.beginPath();
  g.moveTo(cx, cy - 12);
  g.lineTo(cx + 12, cy);
  g.lineTo(cx, cy + 12);
  g.lineTo(cx - 12, cy);
  g.closePath();
  g.fillPath();
  if (pressed) {
    g.lineStyle(2, 0x8ff2c8, 0.5);
    g.strokeRect(rect.x - 5, rect.y - 5, rect.w + 10, rect.h + 10);
  }
}

export type PropKind = 'console' | 'switch' | 'cycle' | 'ending';

export function drawMachine(
  g: Phaser.GameObjects.Graphics,
  rect: Rect,
  kind: PropKind,
  lit: boolean,
  name: ThemeName,
): void {
  const t = themePalette(name);
  px(g, rect.x + 4, rect.y + rect.h - 6, rect.w - 8, 8, 0x000000, 0.25);
  px(g, rect.x, rect.y, rect.w, rect.h, t.metal);
  px(g, rect.x, rect.y, rect.w, 6, t.metalTop);
  px(g, rect.x, rect.y + rect.h - 8, rect.w, 8, t.stoneDark);
  g.lineStyle(2, t.stoneDark, 0.9);
  g.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);

  if (kind === 'console' || kind === 'ending' || kind === 'cycle') {
    // A screen with readout bars: the one bright window on the machine.
    const sx = rect.x + 10;
    const sy = rect.y + 12;
    const sw = rect.w - 20;
    const sh = rect.h - 26;
    px(g, sx, sy, sw, sh, kind === 'ending' ? 0x2a1a1a : t.screen);
    const glow = kind === 'ending' ? (lit ? 0xffd166 : 0xff8a5c) : lit ? 0x8ff2c8 : t.glow;
    const bars = kind === 'cycle' ? 3 : 3;
    for (let i = 0; i < bars; i++) {
      px(g, sx + 5, sy + 6 + i * 7, (sw - 10) * (lit ? 0.9 : 0.55), 3, glow, lit ? 1 : 0.65);
    }
    px(g, sx, sy, sw, 2, 0xffffff, 0.18);
  } else {
    // A big round button, sitting proud of the box.
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    g.fillStyle(t.stoneDark, 1);
    g.fillCircle(cx, cy + 2, rect.w * 0.3);
    g.fillStyle(lit ? 0x8ff2c8 : t.stoneLight, 1);
    g.fillCircle(cx, cy, rect.w * 0.26);
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(cx - rect.w * 0.08, cy - rect.w * 0.08, rect.w * 0.1);
  }
  if (lit) {
    g.lineStyle(2, kind === 'ending' ? 0xffd166 : 0x8ff2c8, 0.55);
    g.strokeRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
  }
}

export function drawExit(g: Phaser.GameObjects.Graphics, rect: Rect, done: boolean, name: ThemeName): void {
  const t = themePalette(name);
  const light = done ? 0x8ff2c8 : t.glow;
  px(g, rect.x, rect.y, rect.w, rect.h, done ? 0x2b5a48 : 0x1b2740);
  px(g, rect.x, rect.y, rect.w, 6, done ? 0x4f9a7a : 0x2c3d5c);
  g.lineStyle(2, light, 0.9);
  g.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
  // Three chevrons, the classic way out.
  for (let i = 0; i < 3; i++) {
    const cx = rect.x + rect.w / 2 + 12 - i * 22;
    const cy = rect.y + rect.h / 2;
    g.lineStyle(4, light, 1 - i * 0.22);
    g.beginPath();
    g.moveTo(cx - 8, cy - 20);
    g.lineTo(cx + 8, cy);
    g.lineTo(cx - 8, cy + 20);
    g.strokePath();
  }
  px(g, rect.x + 10, rect.y + rect.h - 16, rect.w - 20, 6, light, 0.5);
}
