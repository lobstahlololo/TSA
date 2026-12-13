/**
 * ui.ts — the shared visual language for the title screen, HUD, and menus.
 * Owns: reusable draw helpers (panels, starfield, planet) and the text style.
 * Does not own: layout. Each scene decides where its panels go.
 *
 * The language, taken from the one reference the team agreed on:
 * deep navy space, one cyan hairline per panel, square corners, small caps with
 * wide letter spacing, and light only where it means something.
 */

import type Phaser from 'phaser';
import { HUD, SPACE } from './palette';

export const FONT = 'monospace';

/** A number colour as the CSS string Phaser text wants. */
export function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

export interface TextOptions {
  size?: number;
  color?: number | string;
  /** Extra space between letters. Headings use 4, body copy uses 1. */
  spacing?: number;
  align?: 'left' | 'center' | 'right';
  wrap?: number;
  lineSpacing?: number;
}

/** One text style for the whole interface, so nothing drifts. */
export function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  options: TextOptions = {},
): Phaser.GameObjects.Text {
  const style: Phaser.Types.GameObjects.Text.TextStyle = {
    fontFamily: FONT,
    fontSize: `${options.size ?? 13}px`,
    color: typeof options.color === 'string' ? options.color : hex(options.color ?? HUD.ink),
    align: options.align ?? 'left',
    letterSpacing: options.spacing ?? 1,
    lineSpacing: options.lineSpacing ?? 7,
  };
  if (options.wrap) style.wordWrap = { width: options.wrap };
  return scene.add.text(x, y, text, style);
}

/** A heading: small caps, wide spacing, muted cyan. */
export function heading(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  options: TextOptions = {},
): Phaser.GameObjects.Text {
  return label(scene, x, y, text.toUpperCase(), {
    size: 12,
    color: HUD.accent,
    spacing: 5,
    ...options,
  });
}

export interface PanelOptions {
  fill?: number;
  fillAlpha?: number;
  edge?: number;
  edgeAlpha?: number;
  /** The inset hairline that makes a panel read as a screen, not a card. */
  inner?: boolean;
  /** Short bright ticks at the four corners. */
  ticks?: boolean;
}

/**
 * A panel: flat navy fill, one 1 px edge, one inset hairline, corner ticks.
 * Square corners on purpose. No shadow, no gradient.
 */
export function panel(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  options: PanelOptions = {},
): void {
  const edge = options.edge ?? HUD.accent;
  const edgeAlpha = options.edgeAlpha ?? 0.34;
  g.fillStyle(options.fill ?? HUD.panel, options.fillAlpha ?? 0.94);
  g.fillRect(x, y, w, h);
  g.lineStyle(1, edge, edgeAlpha);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (options.inner !== false) {
    g.lineStyle(1, edge, edgeAlpha * 0.4);
    g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  }
  if (options.ticks !== false) {
    const t = 7;
    g.lineStyle(1, edge, 0.9);
    g.lineBetween(x, y, x + t, y);
    g.lineBetween(x, y, x, y + t);
    g.lineBetween(x + w, y, x + w - t, y);
    g.lineBetween(x + w, y, x + w, y + t);
    g.lineBetween(x, y + h, x + t, y + h);
    g.lineBetween(x, y + h, x, y + h - t);
    g.lineBetween(x + w, y + h, x + w - t, y + h);
    g.lineBetween(x + w, y + h, x + w, y + h - t);
  }
}

/** A filled bar: the one bright shape on a screen, used for the primary action. */
export function brightBar(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  g.fillStyle(SPACE.action, 0.92);
  g.fillRect(x, y, w, h);
  g.fillStyle(0xffffff, 0.5);
  g.fillRect(x, y, w, 1);
  g.lineStyle(1, 0xffffff, 0.7);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

/** Small deterministic random, so a backdrop is the same on every load. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/**
 * Stars: mostly 1 px, a few 2 px, one in ten lavender, and four with a cross
 * sparkle. Hand-picked sizes, not a uniform sprinkle.
 */
export function starfield(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  count = 90,
  seed = 12,
): void {
  const random = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.round(random() * w);
    const y = Math.round(random() * h);
    const roll = random();
    const color = roll > 0.9 ? HUD.lavender : roll > 0.82 ? HUD.mint : SPACE.star;
    const size = random() > 0.9 ? 2 : 1;
    g.fillStyle(color, 0.25 + random() * 0.6);
    g.fillRect(x, y, size, size);
  }
  const sparks: [number, number][] = [
    [Math.round(w * 0.16), Math.round(h * 0.18)],
    [Math.round(w * 0.78), Math.round(h * 0.3)],
    [Math.round(w * 0.62), Math.round(h * 0.12)],
    [Math.round(w * 0.34), Math.round(h * 0.42)],
  ];
  for (const [x, y] of sparks) {
    g.fillStyle(SPACE.star, 0.9);
    g.fillRect(x, y, 1, 1);
    g.fillStyle(SPACE.star, 0.35);
    g.fillRect(x - 2, y, 5, 1);
    g.fillRect(x, y - 2, 1, 5);
  }
}

/**
 * A planet seen from orbit: a stepped arc of pixel bands at the bottom of the
 * screen, a lit atmosphere rim, and a few city lights on the night side.
 * Drawn in whole pixels so it matches the sprite density.
 */
export function planetArc(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  bottom: number,
  step = 4,
): void {
  const random = rng(97);
  const body: { y: number; x0: number; x1: number }[] = [];
  for (let y = cy - radius; y < bottom; y += step) {
    const dy = y - cy;
    const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
    const x0 = Math.round((cx - half) / step) * step;
    const x1 = Math.round((cx + half) / step) * step;
    body.push({ y, x0, x1 });
    g.fillStyle(SPACE.planet, 1);
    g.fillRect(x0, y, x1 - x0, step);
  }

  // Land: irregular blocks clipped to the disc, one raised value.
  for (const row of body) {
    for (let x = row.x0; x < row.x1; x += step) {
      const noise = random();
      if (noise > 0.82) {
        g.fillStyle(noise > 0.94 ? SPACE.landLight : SPACE.land, 1);
        g.fillRect(x, row.y, step, step);
      } else if (noise < 0.045) {
        g.fillStyle(SPACE.cloud, 0.3);
        g.fillRect(x, row.y, step, step);
      }
    }
  }

  // Night side: a few amber city lights, only on the left third.
  for (const row of body) {
    for (let x = row.x0; x < row.x1; x += step) {
      if (x > cx - radius * 0.35) continue;
      if (random() > 0.93) {
        g.fillStyle(SPACE.lights, 0.85);
        g.fillRect(x, row.y, 1, 1);
      }
    }
  }

  // Atmosphere: one bright line along the top of the arc, plus a thin halo.
  const top = body[0];
  if (top) {
    g.fillStyle(SPACE.atmosphere, 0.85);
    g.fillRect(top.x0, top.y, top.x1 - top.x0, 1);
    g.fillStyle(SPACE.atmosphere, 0.22);
    g.fillRect(top.x0, top.y - 3, top.x1 - top.x0, 3);
  }
}
