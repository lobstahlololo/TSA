/**
 * actors.ts — the character sprite rect data and the shared drawing routine.
 * Owns: sprite outlines for player and crew at native pixel scale, and the
 * hologram treatment applied to them.
 * Does not own: where an actor stands (the scene decides) or animation frames
 * beyond the two poses the review frames need.
 *
 * Sprite grid: 16 wide by 20 tall native pixels. Every value is a whole pixel.
 * The art-direction document specifies 16x20 for the player and 16x24 for crew.
 */

import type Phaser from 'phaser';
import { HOLOGRAM } from './palette';

type Role = 'o' | 'k' | 's' | 'm' | 'd' | 'v' | 'g' | 'b';

interface Spec {
  x: number;
  y: number;
  w: number;
  h: number;
  c: Role;
}

/** Player, facing the camera. Warm cream suit so the silhouette reads on all three zones. */
const PLAYER_FRONT: Spec[] = [
  { x: 5, y: 0, w: 6, h: 1, c: 'k' }, // helmet crown highlight
  { x: 4, y: 1, w: 8, h: 2, c: 's' },
  { x: 3, y: 3, w: 10, h: 4, c: 's' }, // helmet shell
  { x: 5, y: 4, w: 6, h: 3, c: 'v' }, // visor
  { x: 6, y: 4, w: 2, h: 1, c: 'g' }, // visor glint
  { x: 3, y: 7, w: 10, h: 1, c: 'm' }, // helmet rim
  { x: 4, y: 8, w: 8, h: 1, c: 'd' }, // neck shadow
  { x: 3, y: 9, w: 10, h: 2, c: 's' }, // shoulders
  { x: 4, y: 11, w: 8, h: 4, c: 'm' }, // torso
  { x: 6, y: 12, w: 4, h: 1, c: 's' }, // chest stripe
  { x: 2, y: 10, w: 2, h: 4, c: 's' }, // left arm
  { x: 12, y: 10, w: 2, h: 4, c: 's' }, // right arm
  { x: 2, y: 14, w: 2, h: 2, c: 'm' }, // hands
  { x: 12, y: 14, w: 2, h: 2, c: 'm' },
  { x: 1, y: 9, w: 1, h: 6, c: 'd' }, // pack edge
  { x: 4, y: 15, w: 3, h: 3, c: 'm' }, // legs
  { x: 9, y: 15, w: 3, h: 3, c: 'm' },
  { x: 4, y: 18, w: 3, h: 2, c: 'd' }, // boots
  { x: 9, y: 18, w: 3, h: 2, c: 'd' },
  { x: 5, y: 11, w: 1, h: 1, c: 'b' }, // chest badge
];

/** Player, facing right. Narrower body, visor on the leading side. */
const PLAYER_SIDE: Spec[] = [
  { x: 5, y: 0, w: 6, h: 1, c: 'k' },
  { x: 4, y: 1, w: 8, h: 2, c: 's' },
  { x: 3, y: 3, w: 9, h: 4, c: 's' },
  { x: 6, y: 4, w: 5, h: 3, c: 'v' },
  { x: 9, y: 4, w: 2, h: 1, c: 'g' },
  { x: 3, y: 7, w: 9, h: 1, c: 'm' },
  { x: 4, y: 8, w: 8, h: 1, c: 'd' },
  { x: 4, y: 9, w: 8, h: 2, c: 's' },
  { x: 5, y: 11, w: 7, h: 4, c: 'm' },
  { x: 6, y: 12, w: 4, h: 1, c: 's' },
  { x: 2, y: 9, w: 3, h: 5, c: 'd' }, // pack behind
  { x: 11, y: 10, w: 2, h: 4, c: 's' },
  { x: 11, y: 14, w: 2, h: 2, c: 'm' },
  { x: 5, y: 15, w: 3, h: 3, c: 'm' },
  { x: 9, y: 15, w: 3, h: 3, c: 'm' },
  { x: 5, y: 18, w: 3, h: 2, c: 'd' },
  { x: 9, y: 18, w: 3, h: 2, c: 'd' },
  { x: 6, y: 11, w: 1, h: 1, c: 'b' },
];

/** Crew member, 16x24. Longer coat and a taller helmet than the player. */
const CREW_FRONT: Spec[] = [
  { x: 6, y: 0, w: 4, h: 1, c: 'k' },
  { x: 4, y: 1, w: 8, h: 2, c: 's' },
  { x: 3, y: 3, w: 10, h: 5, c: 's' },
  { x: 5, y: 4, w: 6, h: 3, c: 'v' },
  { x: 3, y: 8, w: 10, h: 1, c: 'm' },
  { x: 4, y: 9, w: 8, h: 1, c: 'd' },
  { x: 3, y: 10, w: 10, h: 2, c: 's' },
  { x: 4, y: 12, w: 8, h: 7, c: 'm' }, // long coat
  { x: 6, y: 13, w: 1, h: 6, c: 'd' }, // coat seam
  { x: 9, y: 13, w: 1, h: 6, c: 'd' },
  { x: 2, y: 11, w: 2, h: 6, c: 's' },
  { x: 12, y: 11, w: 2, h: 6, c: 's' },
  { x: 2, y: 17, w: 2, h: 2, c: 'm' },
  { x: 12, y: 17, w: 2, h: 2, c: 'm' },
  { x: 4, y: 19, w: 3, h: 3, c: 'm' },
  { x: 9, y: 19, w: 3, h: 3, c: 'm' },
  { x: 4, y: 22, w: 3, h: 2, c: 'd' },
  { x: 9, y: 22, w: 3, h: 2, c: 'd' },
  { x: 6, y: 13, w: 2, h: 1, c: 'b' },
];

const PLAYER_COLORS: Record<string, number> = {
  o: 0x1b1420,
  k: 0xf7e6c8,
  s: 0xe0b184,
  m: 0xc08050,
  d: 0x7a4a2a,
  v: 0x1f3b4a,
  g: 0x6fe3ff,
  b: 0xff8a5c,
};

const CREW_COLORS: Record<string, number> = {
  o: 0x141018,
  k: 0xd9cedd,
  s: 0xb9aec4,
  m: 0x8e8299,
  d: 0x5c5268,
  v: 0x2a3a4a,
  g: 0x9fe8ff,
  b: 0x6fd3c7,
};

export type ActorLook = 'player' | 'crew';
export type ActorDir = 'front' | 'east';

export interface ActorOptions {
  look?: ActorLook;
  dir?: ActorDir;
  /** Draw as a hologram: transparency bands, outline, scanlines, afterimage. */
  holo?: boolean;
  /** 0 or 1, for a two-pose walk. */
  step?: number;
}

function specFor(options: ActorOptions): Spec[] {
  if (options.look === 'crew') return CREW_FRONT;
  return options.dir === 'east' ? PLAYER_SIDE : PLAYER_FRONT;
}

/**
 * Draws an actor at native pixel scale.
 * The hologram pass is deliberately restrained: one outline, three alpha levels,
 * a scanline every three rows, and a single afterimage offset. No blur, no bloom.
 */
export function drawActor(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  options: ActorOptions = {},
): void {
  const spec = specFor(options);
  const bob = options.step === 1 ? 1 : 0;
  const ox = Math.round(x);
  const oy = Math.round(y) + bob;

  if (!options.holo) {
    const colors = options.look === 'crew' ? CREW_COLORS : PLAYER_COLORS;
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(ox + 8, oy + 20, 12, 4);
    for (const rect of spec) {
      g.fillStyle(colors[rect.c] ?? 0xff00ff, 1);
      g.fillRect(ox + rect.x, oy + rect.y, rect.w, rect.h);
    }
    return;
  }

  // Afterimage: one ghost of the pose, behind and to the side.
  g.fillStyle(HOLOGRAM.afterimage, 0.14);
  for (const rect of spec) g.fillRect(ox + rect.x - 3, oy + rect.y, rect.w, rect.h);

  // Body: three transparency bands, so the ghost reads as light, not as a solid body.
  for (const rect of spec) {
    const centre = rect.x >= 5 && rect.x <= 10;
    const isVisor = rect.c === 'v' || rect.c === 'g';
    g.fillStyle(isVisor ? HOLOGRAM.core : HOLOGRAM.body, centre ? 0.42 : 0.26);
    g.fillRect(ox + rect.x, oy + rect.y, rect.w, rect.h);
  }

  // Luminous rim: one pixel around the silhouette blocks only.
  g.lineStyle(1, HOLOGRAM.rim, 0.6);
  for (const rect of spec) {
    if (rect.w >= 6 || rect.h >= 4) {
      g.strokeRect(ox + rect.x - 0.5, oy + rect.y - 0.5, rect.w + 1, rect.h + 1);
    }
  }

  // Brighter inner core: a thin bright edge where the volume is dense.
  g.fillStyle(HOLOGRAM.core, 0.5);
  g.fillRect(ox + 6, oy + 12, 1, 8);

  // Scanlines every third row, low alpha, no glow.
  g.fillStyle(HOLOGRAM.mid, 0.12);
  for (let row = 0; row < 21; row += 3) g.fillRect(ox + 2, oy + row, 12, 1);

  // One horizontal slice displacement: the only distortion, and it is small.
  g.fillStyle(HOLOGRAM.glitch, 0.28);
  g.fillRect(ox + 5, oy + 12, 9, 1);

  // Base light pool.
  g.fillStyle(HOLOGRAM.mid, 0.12);
  g.fillEllipse(ox + 8, oy + 21, 14, 4);
}
