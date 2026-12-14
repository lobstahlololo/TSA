/**
 * ui.ts — the shared visual language for the title screen, HUD, and menus.
 * Owns: reusable draw helpers (cards, buttons, pills, sky, planet) and text style.
 * Does not own: layout. Each scene decides where its panels go.
 *
 * The language: deep space cards with one cyan edge and a soft shadow, big bright
 * lettering, and lit pixels for anything you can press. It reads at a glance on a
 * bright map, and it keeps the space mood of the story.
 */

import type Phaser from 'phaser';
import { HUD, SPACE, UI } from './palette';

export const FONT = 'monospace';

/** A number colour as the CSS string Phaser text wants. */
export function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

export interface TextOptions {
  size?: number;
  color?: number | string;
  /** Extra space between letters. Headings use 3, body copy uses 1. */
  spacing?: number;
  align?: 'left' | 'center' | 'right';
  wrap?: number;
  lineSpacing?: number;
  stroke?: number | string;
  strokeWidth?: number;
  /** A CSS colour behind the text, for a label that sits on the map. */
  background?: string;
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
    fontSize: `${options.size ?? 14}px`,
    color: typeof options.color === 'string' ? options.color : hex(options.color ?? UI.ink),
    align: options.align ?? 'left',
    letterSpacing: options.spacing ?? 1,
    lineSpacing: options.lineSpacing ?? 7,
  };
  if (options.wrap) style.wordWrap = { width: options.wrap };
  if (options.background) style.backgroundColor = options.background;
  if (options.stroke) {
    style.stroke = typeof options.stroke === 'string' ? options.stroke : hex(options.stroke);
    style.strokeThickness = options.strokeWidth ?? 4;
  }
  return scene.add.text(x, y, text, style);
}

/** A heading: bright cyan capitals, wide spacing. */
export function heading(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  options: TextOptions = {},
): Phaser.GameObjects.Text {
  return label(scene, x, y, text.toUpperCase(), {
    size: 13,
    color: UI.heading,
    spacing: 3,
    ...options,
  });
}

export interface PanelOptions {
  fill?: number;
  fillAlpha?: number;
  edge?: number;
  edgeAlpha?: number;
  /** The thin bright line just inside the border. */
  inner?: boolean;
  /** Short corner ticks, for the rare technical panel. */
  ticks?: boolean;
  /** Corner radius. Cards use 16, chips use 10. */
  radius?: number;
  /** The soft drop shadow that lifts a card off the map. */
  shadow?: boolean;
}

/**
 * A card: navy fill, one cyan edge, a faint inner line, and a soft shadow.
 * Rounded on purpose. This is the one shape the whole interface uses.
 */
export function panel(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  options: PanelOptions = {},
): void {
  const edge = options.edge ?? UI.edge;
  const radius = options.radius ?? 16;
  if (options.shadow !== false) {
    g.fillStyle(UI.shadow, 0.22);
    g.fillRoundedRect(x + 5, y + 6, w, h, radius);
  }
  g.fillStyle(options.fill ?? UI.paper, options.fillAlpha ?? 1);
  g.fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(4, edge, options.edgeAlpha ?? 1);
  g.strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, radius);
  if (options.inner !== false) {
    g.lineStyle(2, UI.paperLight, 0.3);
    g.strokeRoundedRect(x + 8, y + 8, w - 16, h - 16, Math.max(4, radius - 6));
  }
  if (options.ticks) {
    const t = 8;
    g.lineStyle(3, UI.sunny, 0.95);
    g.lineBetween(x + 12, y + 2, x + 12 + t, y + 2);
    g.lineBetween(x + 12, y + h - 2, x + 12 + t, y + h - 2);
    g.lineBetween(x + w - 12, y + 2, x + w - 12 - t, y + 2);
    g.lineBetween(x + w - 12, y + h - 2, x + w - 12 - t, y + h - 2);
  }
}

/** A bright, pressable button: the one thing on a screen you are meant to hit. */
export function brightBar(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color = UI.sunny,
): void {
  g.fillStyle(UI.shadow, 0.22);
  g.fillRoundedRect(x + 3, y + 4, w, h, 12);
  g.fillStyle(color, 1);
  g.fillRoundedRect(x, y, w, h, 12);
  g.fillStyle(0xffffff, 0.35);
  g.fillRoundedRect(x + 5, y + 4, w - 10, Math.round(h * 0.34), 8);
  g.lineStyle(3, UI.skyDeep, 1);
  g.strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 12);
}

/** A rounded track for a bar, so progress reads as a candy stripe. */
export function pill(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: number,
  ratio = 1,
): void {
  g.fillStyle(UI.track, 1);
  g.fillRoundedRect(x, y, w, h, h / 2);
  g.lineStyle(2, UI.edge, 0.5);
  g.strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, h / 2);
  if (ratio > 0) {
    g.fillStyle(fill, 1);
    g.fillRoundedRect(x + 2, y + 2, Math.max(h, (w - 4) * Math.min(1, ratio)), h - 4, (h - 4) / 2);
  }
}

/** A small chip, for a tag or a key cap. */
export function chip(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color = UI.sky,
): void {
  g.fillStyle(color, 1);
  g.fillRoundedRect(x, y, w, h, 8);
  g.lineStyle(3, UI.edge, 1);
  g.strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, 8);
}

/** Small deterministic random, so a backdrop is the same on every load. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** Stars, for the night sky and the ending. */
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
}

/** A fluffy cloud: three fat circles and a flat base. */
export function cloud(g: Phaser.GameObjects.Graphics, cx: number, cy: number, scale = 1): void {
  const r = 18 * scale;
  g.fillStyle(0xffffff, 0.85);
  g.fillCircle(cx - r, cy, r);
  g.fillCircle(cx + r * 0.6, cy - r * 0.3, r * 0.95);
  g.fillCircle(cx, cy - r * 0.7, r * 1.15);
  g.fillRoundedRect(cx - r * 1.7, cy, r * 3.4, r * 1.1, r * 0.5);
}

/**
 * A soft round glow: nested circles at a low alpha, so the edge never shows.
 * Use it for a nebula or a lamp, never for a solid shape.
 */
export function glow(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  color: number,
  alpha = 0.5,
  rings = 10,
): void {
  const step = alpha / rings;
  for (let i = rings; i >= 1; i--) {
    g.fillStyle(color, step);
    g.fillCircle(cx, cy, (radius * i) / rings);
  }
}

/**
 * A planet seen from orbit: a stepped arc of pixel bands, a lit atmosphere rim,
 * and a few city lights on the night side. The rim colour sets the mood.
 */
export function planetArc(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  bottom: number,
  step = 4,
  rim = SPACE.atmosphere,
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

  for (const row of body) {
    for (let x = row.x0; x < row.x1; x += step) {
      const noise = random();
      if (noise > 0.9) {
        g.fillStyle(noise > 0.965 ? SPACE.landLight : SPACE.land, 0.9);
        g.fillRect(x, row.y, step, step);
      } else if (noise < 0.03) {
        g.fillStyle(SPACE.cloud, 0.3);
        g.fillRect(x, row.y, step, step);
      }
    }
  }

  for (const row of body) {
    for (let x = row.x0; x < row.x1; x += step) {
      if (x > cx - radius * 0.35) continue;
      if (random() > 0.96) {
        g.fillStyle(SPACE.lights, 0.5);
        g.fillRect(x, row.y, 1, 1);
      }
    }
  }

  const top = body[0];
  if (top) {
    g.fillStyle(rim, 0.85);
    g.fillRect(top.x0, top.y, top.x1 - top.x0, 1);
    g.fillStyle(rim, 0.16);
    g.fillRect(top.x0, top.y - 3, top.x1 - top.x0, 3);
    g.fillStyle(rim, 0.07);
    g.fillRect(top.x0, top.y - 9, top.x1 - top.x0, 6);
  }
}
