/**
 * actors.ts — the character sprites and the shared drawing routine.
 * Owns: the pixel grid for each sprite, its palette, and the hologram treatment.
 * Does not own: where an actor stands (the scene decides), or movement.
 *
 * Sprite grid: 16 wide by 24 tall native pixels, one character per pixel.
 * The game draws them at scale 2, so a player is 32 x 48 on screen and matches
 * the 34 x 48 body box. The style frames draw them at scale 1.
 *
 * Legend: `.` empty, `#` outline, `L` highlight, `W` suit, `G` shade,
 * `D` deep shade and boots, `V` visor dark, `T` visor light, `g` glint,
 * `C` badge or eye light.
 *
 * Three skins, one grid: the courier in a near-white suit with a life pack,
 * the crew in a lavender coat with a centre seam, and the town folk in a
 * mantle and robe with two lit eyes. Light comes from the upper right, so the
 * right side of each form is the highlight and the left is shade.
 */

import type Phaser from 'phaser';
import { HOLOGRAM } from './palette';

export const ACTOR_W = 16;
export const ACTOR_H = 24;

export type ActorLook = 'player' | 'crew' | 'npc';
export type ActorDir = 'front' | 'east';

/** Courier: rounded helmet, three-row visor, shoulder pads, belt, knee boots. */
const PLAYER_FRONT = [
  '....########....',
  '...#LLLLLLLL#...',
  '..#LLWWWWWWLL#..',
  '..#LWWWWWWWWG#..',
  '..#LWTTTTTTWG#..',
  '..#LWggTTTTWG#..',
  '..#LWTTTTTTWG#..',
  '..#LWWVVVVWWG#..',
  '..#GGWWWWWWGG#..',
  '..############..',
  '.#DGGWWWWWWLLL#.',
  '.#DGWWWCCWWWLL#.',
  '.#DGWWWCCWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DDDDDCCDDDLL#.',
  '..#GGWWWWWWLL#..',
  '...#GWW##WWL#...',
  '...#GWW##WWL#...',
  '...#GWW##WWL#...',
  '...#GDD##DDL#...',
  '...#GDD##DDL#...',
  '...#GDD##DDL#...',
  '....###..###....',
];

/** Walk frame for the front view: left leg planted wide, right leg under the hip. */
const PLAYER_FRONT_STEP = [
  '....########....',
  '...#LLLLLLLL#...',
  '..#LLWWWWWWLL#..',
  '..#LWWWWWWWWG#..',
  '..#LWTTTTTTWG#..',
  '..#LWggTTTTWG#..',
  '..#LWTTTTTTWG#..',
  '..#LWWVVVVWWG#..',
  '..#GGWWWWWWGG#..',
  '..############..',
  '.#DGGWWWWWWLLL#.',
  '.#DGWWWCCWWWLL#.',
  '.#DGWWWCCWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DDDDDCCDDDLL#.',
  '..#GGWWWWWWLL#..',
  '...#GWW##WWL#...',
  '..#GWWW##WWL#...',
  '..#GWWW##WWL#...',
  '..#GDDD##DDL#...',
  '..#GDDD##DDL#...',
  '..#GDDD##DDL#...',
  '...####..###....',
];

/** The same courier from the side, with the life pack behind the shoulder. */
const PLAYER_EAST = [
  '...##########...',
  '..#LLLLLLLLLL#..',
  '..#LLWWWWWWLL#..',
  '..#GWWWWWWWWL#..',
  '..#GWWTTTTTTL#..',
  '..#GWWggTTTTL#..',
  '..#GWWTTTTTTL#..',
  '..#GGWWWVVVVL#..',
  '..#GGGWWWWWLL#..',
  '..############..',
  '.##DGWWWWWWWL#..',
  '.##DGWWWCWWWL#..',
  '.##DGWWWCWWWL#..',
  '.##DGWWWWWWWL#..',
  '.##DGGWWWWWWL#..',
  '.##DDDDCCDDDL#..',
  '..#GGWWWWWWWL#..',
  '...#GWW##WWL#...',
  '...#GWW##WWL#...',
  '...#GWW##WWL#...',
  '...#GDD##DDL#...',
  '...#GDD##DDL#...',
  '...#GDD##DDL#...',
  '....###..###....',
];

/** Walk frame for the side view: the leading leg reaches one pixel forward. */
const PLAYER_EAST_STEP = [
  '...##########...',
  '..#LLLLLLLLLL#..',
  '..#LLWWWWWWLL#..',
  '..#GWWWWWWWWL#..',
  '..#GWWTTTTTTL#..',
  '..#GWWggTTTTL#..',
  '..#GWWTTTTTTL#..',
  '..#GGWWWVVVVL#..',
  '..#GGGWWWWWLL#..',
  '..############..',
  '.##DGWWWWWWWL#..',
  '.##DGWWWCWWWL#..',
  '.##DGWWWCWWWL#..',
  '.##DGWWWWWWWL#..',
  '.##DGGWWWWWWL#..',
  '.##DDDDCCDDDL#..',
  '..#GGWWWWWWWL#..',
  '...#GWW##WWL#...',
  '..#GWWW##WWL#...',
  '..#GWWW##WWL#...',
  '..#GDDD##DDL#...',
  '..#GDDD##DDL#...',
  '..#GDDD##DDL#...',
  '...####..###....',
];

/** Crew: lavender coat, deep centre seam, one mint badge on the belt. */
const CREW_FRONT = [
  '...##########...',
  '..#LLLLLLLLLL#..',
  '..#LLWWWWWWLL#..',
  '..#GWWWWWWWWL#..',
  '..#GVVVVVVVVL#..',
  '..#GVggTTTTVL#..',
  '..#GVTTTTTTVL#..',
  '..#GVVVVVVVVL#..',
  '..#GGWWWWWWLL#..',
  '..############..',
  '.#GGGWWWWWWLLL#.',
  '.#DGWWWDWWWWLL#.',
  '.#DGWWWDWWWWLL#.',
  '.#DGWWWDWWWWLL#.',
  '.#DGWWWDWWWWLL#.',
  '.#DDDDDCDDDDLL#.',
  '..#GGWWWWWWLL#..',
  '...#GWW##WWL#...',
  '...#GWW##WWL#...',
  '...#GWW##WWL#...',
  '...#GDD##DDL#...',
  '...#GDD##DDL#...',
  '...#GDD##DDL#...',
  '....###..###....',
];

/** Town folk: two antennae, two lit eyes, a mantle, and a robe that widens. */
const NPC_FRONT = [
  '..CC........CC..',
  '...#........#...',
  '...#........#...',
  '..############..',
  '..#GWWWWWWWWL#..',
  '..#GWCCWWCCWL#..',
  '..#GWWWWWWWWL#..',
  '..#GGWWWWWWLL#..',
  '.#DDGWWWWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGWWCCWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '..#GWWWWWWWWL#..',
  '.#DGWWWWWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGGWWWWWWGLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DGGWWWWWWGLL#.',
  '.#DGWWWWWWWWLL#.',
  '.#DDDDDDDDDDLL#.',
  '..############..',
  '..####..####....',
];

/** Every grid, so a test can check each one is 16 wide by 24 tall. */
export const ACTOR_GRIDS: Record<string, string[]> = {
  front: PLAYER_FRONT,
  frontStep: PLAYER_FRONT_STEP,
  east: PLAYER_EAST,
  eastStep: PLAYER_EAST_STEP,
  crew: CREW_FRONT,
  npc: NPC_FRONT,
};

type Roles = Record<string, number>;

const PLAYER_COLORS: Roles = {
  '#': 0x080a14,
  L: 0xf4f7ff,
  W: 0xccd4ea,
  G: 0x8f9cbb,
  D: 0x55607d,
  V: 0x081422,
  T: 0x45d9ff,
  g: 0xffffff,
  C: 0x9e9eff,
};

const CREW_COLORS: Roles = {
  '#': 0x080a14,
  L: 0xf2eeff,
  W: 0xc4bced,
  G: 0x8e87bd,
  D: 0x5b5588,
  V: 0x0b1024,
  T: 0x9fe8ff,
  g: 0xffffff,
  C: 0x8ff2c8,
};

/** Town palette: the body takes the person's own colour, shades are derived. */
function npcColors(tint: number): Roles {
  const split = (color: number, f: number): number => {
    const r = Math.min(255, Math.round(((color >> 16) & 0xff) * f));
    const g = Math.min(255, Math.round(((color >> 8) & 0xff) * f));
    const b = Math.min(255, Math.round((color & 0xff) * f));
    return (r << 16) | (g << 8) | b;
  };
  return {
    '#': 0x080a14,
    L: split(tint, 1.35),
    W: tint,
    G: split(tint, 0.72),
    D: split(tint, 0.52),
    V: 0x0b1024,
    T: 0x0b1024,
    g: 0xffffff,
    C: 0xffd166,
  };
}

export interface ActorOptions {
  look?: ActorLook;
  dir?: ActorDir;
  /** Draw as a hologram: cyan tint, transparency, scanlines, afterimage. */
  holo?: boolean;
  /** 0 or 1, for a two-pose walk. */
  step?: number;
  /** Native pixel to screen pixel. Default 1. The game uses 2. */
  scale?: number;
  /** NPC body colour. Ignored for the player and the crew. */
  tint?: number;
  /** Mirror the sprite, for a body facing left. */
  flip?: boolean;
  /** Multiplies every alpha, so a hologram can pulse. */
  alpha?: number;
}

function rowsFor(options: ActorOptions): string[] {
  if (options.look === 'crew') return CREW_FRONT;
  if (options.look === 'npc') return NPC_FRONT;
  if (options.dir === 'east') return options.step === 1 ? PLAYER_EAST_STEP : PLAYER_EAST;
  return options.step === 1 ? PLAYER_FRONT_STEP : PLAYER_FRONT;
}

function colorsFor(options: ActorOptions): Roles {
  if (options.look === 'crew') return CREW_COLORS;
  if (options.look === 'npc') return npcColors(options.tint ?? 0x8fb0c2);
  return PLAYER_COLORS;
}

/**
 * Draws one actor. The body bobs one native pixel on the second walk pose, above
 * the waist only, so the feet stay on the ground.
 */
export function drawActor(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: ActorOptions = {},
): void {
  const rows = rowsFor(options);
  const scale = options.scale ?? 1;
  const ox = Math.round(x);
  const oy = Math.round(y);
  const colors = colorsFor(options);
  const legRow = 17;

  if (options.holo) {
    drawHologram(g, ox, oy, rows, scale, legRow, options);
    return;
  }

  // Contact shadow: one flat band, offset down-left, never soft.
  g.fillStyle(0x000000, 0.34);
  g.fillEllipse(ox + 8 * scale, oy + 23 * scale, 14 * scale, 4 * scale);

  const bob = options.step === 1 ? 1 : 0;
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row];
    const dy = (row < legRow ? row - bob : row) * scale;
    for (let col = 0; col < line.length; col++) {
      const key = line[col];
      if (!key || key === '.') continue;
      const cx = options.flip ? ACTOR_W - 1 - col : col;
      g.fillStyle(colors[key] ?? 0xff00ff, 1);
      g.fillRect(ox + cx * scale, oy + dy, scale, scale);
    }
  }
}

/**
 * The hologram pass. Restrained on purpose: one afterimage, three alpha levels,
 * a scanline every three rows, a bright rim, and one shifted slice. No blur.
 */
function drawHologram(
  g: Phaser.GameObjects.Graphics,
  ox: number,
  oy: number,
  rows: string[],
  scale: number,
  legRow: number,
  options: ActorOptions,
): void {
  const flip = options.flip === true;
  const mul = options.alpha ?? 1;
  const solid = (row: number, col: number): boolean =>
    rows[row]?.[col] !== undefined && rows[row][col] !== '.';
  const px = (col: number): number => ox + (flip ? ACTOR_W - 1 - col : col) * scale;

  // Afterimage: the same pose, two native pixels to the left.
  g.fillStyle(HOLOGRAM.afterimage, 0.16 * mul);
  for (let row = 0; row < rows.length; row++) {
    for (let col = 0; col < rows[row].length; col++) {
      if (solid(row, col)) g.fillRect(px(col) - 2 * scale, oy + row * scale, scale, scale);
    }
  }

  for (let row = 0; row < rows.length; row++) {
    const line = rows[row];
    let first = -1;
    let last = -1;
    for (let col = 0; col < line.length; col++) {
      const key = line[col];
      if (!key || key === '.') continue;
      if (first < 0) first = col;
      last = col;
      const visor = key === 'V' || key === 'T' || key === 'g';
      const outline = key === '#' || key === 'D';
      const alpha = (visor ? 0.85 : outline ? 0.24 : 0.4) * mul;
      g.fillStyle(visor ? HOLOGRAM.core : HOLOGRAM.body, alpha);
      g.fillRect(px(col), oy + row * scale, scale, scale);
    }
    // Rim: the outer pixel of each row is brighter, so the shape reads as light.
    if (first >= 0) {
      g.fillStyle(HOLOGRAM.mid, 0.8 * mul);
      g.fillRect(px(flip ? last : first), oy + row * scale, scale, scale);
      g.fillRect(px(flip ? first : last), oy + row * scale, scale, scale);
    }
    if (row % 3 === 0) {
      g.fillStyle(HOLOGRAM.mid, 0.14 * mul);
      g.fillRect(ox, oy + row * scale, ACTOR_W * scale, Math.max(1, scale / 2));
    }
  }

  // One displaced slice at the waist, the only distortion.
  g.fillStyle(HOLOGRAM.glitch, 0.35 * mul);
  g.fillRect(ox + 2 * scale, oy + (legRow - 3) * scale, 12 * scale, Math.max(1, scale / 2));

  // Base light pool: the one soft edge in the whole drawing.
  g.fillStyle(HOLOGRAM.mid, 0.1 * mul);
  g.fillEllipse(ox + 8 * scale, oy + 23 * scale, 15 * scale, 4 * scale);
  g.fillStyle(HOLOGRAM.mid, 0.14 * mul);
  g.fillEllipse(ox + 8 * scale, oy + 23 * scale, 7 * scale, 2 * scale);
}
