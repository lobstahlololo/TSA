/**
 * tiles.ts — the tile map: ground, walls, and the props that sit on the map.
 * Owns: how the world looks. Nothing else.
 * Does not own: geometry or rules. Walls, doors, plates and machines come from the
 * level file, and every sprite here is drawn inside the rect the rules already use.
 *
 * The look is the classic top-down RPG map: a 40 px tile grid, flat ground with
 * hand-placed tufts, a dirt road between the doors, hedges for walls, and chunky
 * props. One light direction (upper right), hard edges, no gradients.
 */

import type Phaser from 'phaser';
import type { Rect } from '../core/geometry';

export type ThemeName = 'meadow' | 'town' | 'deck';

/** One tile. The walls are 40 thick, so the grid lines up with the rules exactly. */
export const TILE = 40;

interface Theme {
  ground: number;
  groundAlt: number;
  groundLine: number;
  tuft: number;
  tuftDark: number;
  flower: number;
  flowerAlt: number;
  path: number;
  pathAlt: number;
  pathEdge: number;
  pathDark: number;
  hedge: number;
  hedgeTop: number;
  hedgeShade: number;
  hedgeTrim: number;
  leaf: number;
  leafLight: number;
  leafDark: number;
  stone: number;
  stoneLight: number;
  stoneDark: number;
  metal: number;
  metalTop: number;
  screen: number;
  glow: number;
  door: number;
  doorFrame: number;
  doorSeam: number;
  board: number;
  boardEdge: number;
  ink: number;
  /** True for the ship: bolts and panel seams instead of grass and flowers. */
  mechanical: boolean;
}

const MEADOW: Theme = {
  ground: 0x74b45e,
  groundAlt: 0x6cab57,
  groundLine: 0x5d9a4d,
  tuft: 0x8cc772,
  tuftDark: 0x4e8642,
  flower: 0xf2e071,
  flowerAlt: 0xe8736f,
  path: 0xd3b483,
  pathAlt: 0xc8a878,
  pathEdge: 0xba9a6d,
  pathDark: 0xa2855e,
  hedge: 0x3a7a45,
  hedgeTop: 0x4e9450,
  hedgeShade: 0x28563a,
  hedgeTrim: 0x1b3f28,
  leaf: 0x2f7a3f,
  leafLight: 0x4f9a52,
  leafDark: 0x1f5530,
  stone: 0x9aa0a6,
  stoneLight: 0xc4cace,
  stoneDark: 0x6f767c,
  metal: 0x8fa0ad,
  metalTop: 0xb9c7d2,
  screen: 0x2b8fbf,
  glow: 0x7fe3ff,
  door: 0x8a5a34,
  doorFrame: 0x5f3d22,
  doorSeam: 0x3c2715,
  board: 0xf1e3c2,
  boardEdge: 0x6b4f2e,
  ink: 0x35291a,
  mechanical: false,
};

const TOWN: Theme = {
  ...MEADOW,
  ground: 0x7ab161,
  groundAlt: 0x71a859,
  groundLine: 0x5f9150,
  path: 0xcdb08a,
  pathAlt: 0xc2a581,
  pathEdge: 0xb0916c,
  pathDark: 0x97795a,
  hedge: 0xb07a48,
  hedgeTop: 0xcf9a62,
  hedgeShade: 0x84572f,
  hedgeTrim: 0x5d3d20,
  leaf: 0x357a3f,
  leafLight: 0x539a52,
  leafDark: 0x235530,
  door: 0x9a6a3a,
  doorFrame: 0x5f3d22,
  doorSeam: 0x3c2715,
};

const DECK: Theme = {
  ground: 0x2b3a52,
  groundAlt: 0x27354b,
  groundLine: 0x1f2c40,
  tuft: 0x546b8c,
  tuftDark: 0x1a2638,
  flower: 0x7fe3ff,
  flowerAlt: 0xffb454,
  path: 0x35506b,
  pathAlt: 0x30495f,
  pathEdge: 0x4a6b8c,
  pathDark: 0x22344a,
  hedge: 0x1b2740,
  hedgeTop: 0x2a3c5c,
  hedgeShade: 0x121c2e,
  hedgeTrim: 0x7fe3ff,
  leaf: 0x2a3c5c,
  leafLight: 0x3a4f74,
  leafDark: 0x1a2740,
  stone: 0x455772,
  stoneLight: 0x6b819f,
  stoneDark: 0x2a3b52,
  metal: 0x3a4d6a,
  metalTop: 0x5a7395,
  screen: 0x123a4a,
  glow: 0x7fe3ff,
  door: 0x8e9aa6,
  doorFrame: 0x38495f,
  doorSeam: 0x1d2836,
  board: 0x1b2740,
  boardEdge: 0x7fe3ff,
  ink: 0xeef1ff,
  mechanical: true,
};

export function themeFor(levelId: string): ThemeName {
  if (levelId === 'level-02') return 'town';
  if (levelId === 'level-03') return 'deck';
  return 'meadow';
}

export function themePalette(name: ThemeName): Theme {
  if (name === 'town') return TOWN;
  if (name === 'deck') return DECK;
  return MEADOW;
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

  // One flat base, then soft patches. A per-tile colour swap would read as a chessboard.
  px(g, left, top, right - left, bottom - top, t.ground);
  for (let y = top; y < bottom; y += TILE) {
    for (let x = left; x < right; x += TILE) {
      const r = hash(x, y);
      if (t.mechanical) {
        // Steel: a panel seam per tile, bolts, and a lighter plate here and there.
        if (r > 0.7) px(g, x, y, TILE, TILE, t.groundAlt, 0.8);
        px(g, x, y, TILE, 1, t.groundLine);
        px(g, x, y, 1, TILE, t.groundLine);
        px(g, x + 4, y + 4, 2, 2, t.tuft, 0.7);
        continue;
      }
      if (r > 0.82) px(g, x, y, TILE, TILE, t.groundAlt, 0.75);
      // Tufts: two short strokes, placed by the hash so they never line up.
      const ox = 5 + Math.floor(hash(x + 7, y + 3) * 26);
      const oy = 7 + Math.floor(hash(x + 11, y + 5) * 26);
      px(g, x + ox, y + oy, 5, 2, t.tuft);
      px(g, x + ox + 3, y + oy + 3, 4, 2, t.tuftDark, 0.5);
      if (r > 0.9) {
        px(g, x + ox + 8, y + oy + 9, 3, 3, t.flowerAlt);
        px(g, x + ox + 9, y + oy + 10, 1, 1, 0xfff2b0);
      } else if (r > 0.6 && r < 0.66) {
        px(g, x + ox + 4, y + oy + 8, 6, 2, t.tuftDark, 0.45);
      }
    }
  }

  drawRoad(g, left, right, rect.y + 300, rect.y + 460, t);
}

/** The dirt road: one band across the room, level with both doorways. */
function drawRoad(g: Phaser.GameObjects.Graphics, left: number, right: number, top: number, bottom: number, t: Theme): void {
  px(g, left, top, right - left, bottom - top, t.path);
  for (let y = top; y < bottom; y += TILE) {
    for (let x = left; x < right; x += TILE) {
      const r = hash(x + 3, y + 17);
      if (t.mechanical) {
        px(g, x, y, TILE, 1, t.pathDark);
        px(g, x + 12, y + 18, 16, 3, t.pathEdge, 0.5);
        continue;
      }
      if (r > 0.7) px(g, x, y, TILE, TILE, t.pathAlt, 0.7);
      // Pebbles and worn patches, never in the same place twice.
      if (r > 0.82) px(g, x + 10, y + 12, 5, 3, t.pathEdge, 0.9);
      if (r < 0.12) px(g, x + 20, y + 26, 8, 3, t.pathDark, 0.5);
      if (r > 0.45 && r < 0.52) px(g, x + 26, y + 8, 4, 2, t.pathDark, 0.7);
    }
  }
  // Soft verges: a broken edge, not a straight line.
  for (let x = left; x < right; x += 10) {
    const broken = hash(x, top) > 0.6;
    if (broken) px(g, x, top - 3, 10, 3, t.pathEdge, 0.85);
    if (hash(x, bottom) > 0.6) px(g, x, bottom, 10, 3, t.pathEdge, 0.85);
  }
  px(g, left, top - 1, right - left, 1, t.pathDark, 0.5);
  px(g, left, bottom, right - left, 1, t.pathDark, 0.5);
}

/** Trees, bushes, flowers and rocks, placed by hash and kept off the road. */
function drawRoomScatter(g: Phaser.GameObjects.Graphics, rect: Rect, t: Theme, name: ThemeName): void {
  const left = rect.x + TILE;
  const right = rect.x + rect.w - TILE;

  if (name === 'town') {
    // A town reads by its street furniture: lamps on the road, a fence at the
    // bottom, crates and goods in the field.
    for (let x = left + 120; x < right - 120; x += 320) {
      drawLamp(g, x, rect.y + 286, t);
    }
    for (let x = left + 30; x < right - 30; x += 150) {
      const y = rect.y + 566;
      const r = hash(x, 41);
      if (r > 0.66) drawFence(g, x, y, t);
      else if (r > 0.3) drawCrate(g, x + 20, y + 6, t);
      else drawBush(g, x + 10, y - 10, t);
    }
    for (let x = left + 80; x < right - 80; x += 210) {
      if (hash(x, 63) > 0.55) drawBush(g, x, rect.y + 470, t);
    }
  }

  if (!t.mechanical && name !== 'town') {
    // A tree line along the top edge, tucked under the hedge.
    for (let x = left + 40; x < right - 40; x += 190) {
      const nudge = Math.round((hash(x, 3) - 0.5) * 40);
      drawTree(g, x + nudge, rect.y + 74 + Math.round(hash(x, 9) * 16), t);
    }
    // Bushes and tall grass in the lower field.
    for (let x = left + 60; x < right - 60; x += 150) {
      const r = hash(x, 21);
      const y = rect.y + 520 + Math.round(hash(x, 33) * 80);
      if (r > 0.6) drawBush(g, x, y, t);
      else if (r > 0.3) drawTallGrass(g, x, y, t);
      else drawRocks(g, x, y, t);
    }
    // Flowers along the road verge.
    for (let x = left + 30; x < right - 30; x += 70) {
      if (hash(x, 55) > 0.55) {
        px(g, x, rect.y + 470 + Math.round(hash(x, 61) * 10), 4, 4, t.flower);
        px(g, x + 1, rect.y + 471 + Math.round(hash(x, 61) * 10), 2, 2, 0xfff6c4);
      }
    }
  } else if (t.mechanical) {
    // The ship: vents, cable runs, and two warm lamps in the deck.
    for (let x = left + 80; x < right - 80; x += 210) {
      px(g, x, rect.y + 520, 60, 18, t.groundLine, 1);
      for (let i = 0; i < 3; i++) px(g, x + 8 + i * 18, rect.y + 524, 12, 10, t.groundAlt, 1);
      if (hash(x, 77) > 0.5) {
        px(g, x + 90, rect.y + 240, 34, 6, t.tuft, 0.7);
        px(g, x + 104, rect.y + 246, 6, 44, t.tuft, 0.35);
      }
    }
  }
}

function drawTree(g: Phaser.GameObjects.Graphics, cx: number, cy: number, t: Theme): void {
  // Trunk first, then the canopy over it, so the tree stands on the ground.
  px(g, cx - 7, cy + 8, 14, 30, t.doorFrame);
  px(g, cx - 7, cy + 8, 5, 30, t.door);
  px(g, cx - 26, cy + 34, 52, 8, t.leafDark, 0.35);

  g.fillStyle(t.leafDark, 1);
  g.fillCircle(cx, cy, 36);
  g.fillStyle(t.leaf, 1);
  g.fillCircle(cx - 4, cy - 6, 30);
  g.fillStyle(t.leafLight, 1);
  g.fillCircle(cx - 12, cy - 16, 13);
  px(g, cx + 2, cy - 26, 14, 8, t.leafLight, 0.75);
  // Leaf bumps around the edge, so the canopy is not a perfect circle.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.fillStyle(i % 2 === 0 ? t.leaf : t.leafDark, 1);
    g.fillCircle(cx + Math.cos(a) * 30, cy + Math.sin(a) * 28, 11);
  }
  // Two notches and a shaded lower edge, so the canopy is not a flat disc.
  px(g, cx + 10, cy + 8, 12, 8, t.leafDark, 0.55);
  px(g, cx - 30, cy + 6, 10, 8, t.leafDark, 0.5);
  px(g, cx - 22, cy + 20, 44, 6, t.leafDark, 0.45);
}

/** A street lamp: dark post, warm head, a soft pool of light on the road. */
function drawLamp(g: Phaser.GameObjects.Graphics, cx: number, cy: number, t: Theme): void {
  px(g, cx - 3, cy, 6, 74, t.doorFrame);
  px(g, cx - 1, cy, 2, 74, t.door);
  px(g, cx - 9, cy - 10, 18, 12, t.doorFrame);
  px(g, cx - 6, cy - 8, 12, 8, 0xffd98a);
  px(g, cx - 4, cy - 7, 4, 3, 0xfff4c8);
  g.fillStyle(0xffd98a, 0.12);
  g.fillEllipse(cx, cy + 34, 60, 26);
  g.fillStyle(0xffd98a, 0.09);
  g.fillEllipse(cx, cy + 34, 96, 40);
  px(g, cx - 7, cy + 72, 14, 4, t.doorSeam, 0.7);
}

/** A short fence: two rails on three posts. */
function drawFence(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  for (let i = 0; i < 3; i++) px(g, x + i * 22, y - 6, 6, 30, t.doorFrame);
  px(g, x, y, 50, 5, t.door);
  px(g, x, y + 12, 50, 5, t.door);
  px(g, x, y + 17, 50, 2, t.doorSeam, 0.6);
}

/** A crate: a wooden box with cross braces. */
function drawCrate(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  px(g, x + 2, y + 26, 32, 6, 0x000000, 0.16);
  px(g, x, y, 32, 30, t.door);
  px(g, x, y, 32, 4, t.pathEdge);
  px(g, x, y + 26, 32, 4, t.doorSeam);
  g.lineStyle(2, t.doorSeam, 0.7);
  g.strokeRect(x + 1, y + 1, 30, 28);
  px(g, x + 4, y + 6, 24, 2, t.doorFrame, 0.7);
  px(g, x + 14, y + 4, 3, 22, t.doorFrame, 0.5);
}

function drawBush(g: Phaser.GameObjects.Graphics, cx: number, cy: number, t: Theme): void {
  g.fillStyle(t.leafDark, 1);
  g.fillCircle(cx, cy, 22);
  g.fillStyle(t.leaf, 1);
  g.fillCircle(cx - 2, cy - 3, 18);
  px(g, cx - 12, cy - 12, 12, 4, t.leafLight, 0.8);
  px(g, cx - 16, cy + 10, 26, 4, t.leafDark, 0.6);
}

function drawTallGrass(g: Phaser.GameObjects.Graphics, cx: number, cy: number, t: Theme): void {
  px(g, cx - 22, cy, 52, 16, t.tuftDark, 0.5);
  for (let i = 0; i < 9; i++) {
    const x = cx - 20 + i * 6;
    const h = 10 + Math.round(hash(cx + i, cy) * 8);
    px(g, x, cy - h, 3, h + 12, t.groundLine, 1);
    px(g, x + 1, cy - h, 1, h, t.tuft, 0.9);
  }
}

function drawRocks(g: Phaser.GameObjects.Graphics, cx: number, cy: number, t: Theme): void {
  px(g, cx - 18, cy + 8, 40, 8, t.stoneDark, 0.4);
  px(g, cx - 16, cy - 4, 26, 16, t.stoneDark);
  px(g, cx - 16, cy - 10, 18, 10, t.stone);
  px(g, cx - 12, cy - 12, 10, 4, t.stoneLight);
  px(g, cx + 6, cy + 2, 12, 10, t.stone);
  px(g, cx + 8, cy, 8, 3, t.stoneLight, 0.8);
}

// --------------------------------------------------------------------- walls

function drawWall(g: Phaser.GameObjects.Graphics, wall: Rect, t: Theme): void {
  const horizontal = wall.w >= wall.h;
  px(g, wall.x, wall.y, wall.w, wall.h, t.hedge);
  px(g, wall.x, wall.y, wall.w, Math.min(10, wall.h), t.hedgeTop);
  px(g, wall.x, wall.y + wall.h - 8, wall.w, 8, t.hedgeShade, 0.9);

  if (t.mechanical) {
    // Steel: panel seams, rivets, and one cyan trim line along the top.
    for (let x = wall.x; x < wall.x + wall.w; x += 40) {
      px(g, x, wall.y, 1, wall.h, t.hedgeShade, 0.8);
      px(g, x + 8, wall.y + 8, 2, 2, t.tuft, 0.8);
      px(g, x + 8, wall.y + wall.h - 12, 2, 2, t.tuft, 0.6);
    }
    for (let y = wall.y; y < wall.y + wall.h; y += 40) {
      px(g, wall.x, y, 1, 1 + 40, t.hedgeShade, 0.6);
    }
    px(g, wall.x, wall.y, wall.w, 2, t.hedgeTrim, 0.85);
    return;
  }

  if (horizontal) {
    // Hedge: leaf blocks in rows, a lit top band, and a dark lip at the bottom.
    for (let y = wall.y + 10; y < wall.y + wall.h - 10; y += 14) {
      for (let x = wall.x; x < wall.x + wall.w; x += 18) {
        const r = hash(x, y);
        if (r > 0.62) px(g, x + 2, y, 7, 5, t.hedgeTop, 0.55);
        else if (r < 0.3) px(g, x + 9, y + 4, 6, 4, t.hedgeShade, 0.55);
      }
    }
    px(g, wall.x, wall.y + 8, wall.w, 3, t.hedgeTrim, t.mechanical ? 0.3 : 0.5);
    px(g, wall.x, wall.y + wall.h - 6, wall.w, 6, t.hedgeTrim, t.mechanical ? 0.32 : 1);
    return;
  }

  // Vertical hedge or gate pillar: stone columns, as tall as the wall gap.
  if (wall.w <= 48) {
    px(g, wall.x, wall.y, wall.w, wall.h, t.stone);
    px(g, wall.x, wall.y, 6, wall.h, t.stoneLight);
    px(g, wall.x + wall.w - 6, wall.y, 6, wall.h, t.stoneDark);
    for (let y = wall.y + 20; y < wall.y + wall.h - 10; y += 48) {
      px(g, wall.x + 6, y, wall.w - 12, 3, t.stoneDark, 0.6);
      px(g, wall.x + 10, y + 8, 4, 4, t.stoneLight, 0.8);
    }
    return;
  }
  for (let y = wall.y; y < wall.y + wall.h; y += 24) {
    px(g, wall.x + 10, y + 8, 8, 3, t.hedgeTop, 0.5);
    px(g, wall.x + 18, y + 14, 6, 2, t.hedgeShade, 0.6);
  }
}

/** A signboard, so map text sits on cream instead of on grass. */
function drawSignBoard(g: Phaser.GameObjects.Graphics, x: number, y: number, t: Theme): void {
  const bx = x - 14;
  const by = y - 14;
  const bw = 404;
  const bh = 96;
  px(g, bx + 4, by + 6, bw, bh, 0x000000, 0.18);
  px(g, bx, by, bw, bh, t.board);
  g.lineStyle(3, t.boardEdge, 1);
  g.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
  g.lineStyle(1, t.boardEdge, 0.45);
  g.strokeRect(bx + 7.5, by + 7.5, bw - 15, bh - 15);
  // Two nails, because a board needs them.
  px(g, bx + 10, by + bh - 10, 3, 3, t.boardEdge, 0.7);
  px(g, bx + bw - 13, by + bh - 10, 3, 3, t.boardEdge, 0.7);
}

// --------------------------------------------------------------------- props

export function drawDoor(g: Phaser.GameObjects.Graphics, rect: Rect, open: boolean, name: ThemeName): void {
  const t = themePalette(name);
  const frame = 7;
  // Frame around the opening, and a dark passage behind the leaves.
  px(g, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, t.stoneDark);
  px(g, rect.x, rect.y, rect.w, rect.h, 0x1b2530);
  px(g, rect.x + 2, rect.y + rect.h - 16, rect.w - 4, 12, 0x2b3a48, 0.9);

  if (open) {
    // Leaves pulled into the frame; the way through is dark, with a lit sill.
    px(g, rect.x, rect.y, frame, rect.h, t.doorFrame);
    px(g, rect.x + rect.w - frame, rect.y, frame, rect.h, t.doorFrame);
    px(g, rect.x + frame, rect.y, 3, rect.h, 0x0d141c);
    px(g, rect.x + rect.w - frame - 3, rect.y, 3, rect.h, 0x0d141c);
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
  px(g, rect.x + 4, rect.y + rect.h - 8, rect.w - 8, 8, 0x000000, 0.18);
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
  px(g, rect.x + 4, rect.y + rect.h - 6, rect.w - 8, 8, 0x000000, 0.2);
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
  px(g, rect.x, rect.y, rect.w, rect.h, done ? 0x2b5a48 : 0x24303f);
  px(g, rect.x, rect.y, rect.w, 6, done ? 0x4f9a7a : 0x3a4a5e);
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
