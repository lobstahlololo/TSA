/**
 * ui.ts — the shared visual language for the title screen, HUD, and menus.
 * Owns: reusable draw helpers (cards, buttons, pills, sky, planet) and text style.
 * Does not own: layout. Each scene decides where its panels go.
 *
 * The language: deep space cards with two cut corners, one cyan edge, a faint
 * inner line, and a soft shadow. Big bright lettering, lit pixels for anything
 * you can press, and a thin bracket at each corner of the screen so every
 * screen reads as one console.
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

// ---------------------------------------------------------------- shape tools

/**
 * Trace the card outline: a rectangle with the top-left and bottom-right
 * corners cut on a 45 degree diagonal. Every card, chip, and button uses it.
 */
function chamferPath(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
): void {
  const c = Math.max(0, Math.min(cut, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + c, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w, y + h - c);
  g.lineTo(x + w - c, y + h);
  g.lineTo(x, y + h);
  g.lineTo(x, y + c);
  g.closePath();
}

function chamferFill(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
  color: number,
  alpha: number,
): void {
  chamferPath(g, x, y, w, h, cut);
  g.fillStyle(color, alpha);
  g.fillPath();
}

function chamferStroke(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
  color: number,
  alpha: number,
  width: number,
): void {
  chamferPath(g, x, y, w, h, cut);
  g.lineStyle(width, color, alpha);
  g.strokePath();
}

/** Thin horizontal lines inside a card, like a readout screen. */
export function scanlines(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color = UI.paperLight,
  alpha = 0.035,
  gap = 4,
): void {
  if (w <= 0 || h <= 0) return;
  g.fillStyle(color, alpha);
  for (let row = y + 2; row < y + h; row += gap) {
    g.fillRect(x, row, w, 1);
  }
}

/** Small L brackets at the four corners of the screen. One per screen. */
export function hudFrame(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  inset = 10,
  color = UI.edge,
  size = 22,
): void {
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  g.lineStyle(2, color, 0.55);
  g.lineBetween(x0, y0, x0 + size, y0);
  g.lineBetween(x0, y0, x0, y0 + size);
  g.lineBetween(x1, y0, x1 - size, y0);
  g.lineBetween(x1, y0, x1, y0 + size);
  g.lineBetween(x0, y1, x0 + size, y1);
  g.lineBetween(x0, y1, x0, y1 - size);
  g.lineBetween(x1, y1, x1 - size, y1);
  g.lineBetween(x1, y1, x1, y1 - size);
  g.fillStyle(UI.sunny, 0.9);
  g.fillRect(x0 - 2, y0 - 2, 4, 4);
  g.fillRect(x1 - 2, y0 - 2, 4, 4);
  g.fillRect(x0 - 2, y1 - 2, 4, 4);
  g.fillRect(x1 - 2, y1 - 2, 4, 4);
}

export interface PanelOptions {
  fill?: number;
  fillAlpha?: number;
  edge?: number;
  edgeAlpha?: number;
  /** The thin bright line just inside the border. */
  inner?: boolean;
  /** Bright ticks on the two cut corners. */
  ticks?: boolean;
  /** Size of the two cut corners. Cards use 14, chips use 8. */
  cut?: number;
  /** The soft drop shadow that lifts a card off the map. */
  shadow?: boolean;
  /** Faint readout lines across the fill. */
  scan?: boolean;
  /** A bright rail down the left edge, for a header or a live card. */
  rail?: number;
}

/**
 * A card: navy fill, cut top-left and bottom-right corners, one cyan edge, a
 * faint inner line, and a soft shadow. This is the one shape the whole
 * interface uses. Pass a colour to `rail` for a thin accent down the left edge.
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
  const cut = options.cut ?? 14;
  const fill = options.fill ?? UI.paper;
  const fillAlpha = options.fillAlpha ?? 1;

  if (options.shadow !== false) {
    chamferFill(g, x + 5, y + 7, w, h, cut, UI.shadow, 0.32);
  }
  chamferFill(g, x, y, w, h, cut, fill, fillAlpha);

  if (options.scan !== false) {
    // Inset so the lines never touch the cut corners.
    scanlines(g, x + cut + 4, y + 8, w - cut * 2 - 8, h - 16, UI.paperLight, 0.03, 5);
  }

  // A sheen across the top edge, like light on a glass screen.
  g.fillStyle(UI.paperLight, 0.08);
  g.fillRect(x + cut + 2, y + 3, w - cut - 6, 2);

  if (options.rail !== undefined) {
    g.fillStyle(options.rail, 0.95);
    g.fillRect(x + 1, y + cut + 4, 4, Math.max(8, h - cut * 2 - 8));
  }

  chamferStroke(g, x + 1.5, y + 1.5, w - 3, h - 3, cut, edge, options.edgeAlpha ?? 1, 3);

  if (options.inner !== false) {
    const inset = 8;
    chamferStroke(
      g,
      x + inset,
      y + inset,
      w - inset * 2,
      h - inset * 2,
      Math.max(2, cut - 5),
      UI.paperLight,
      0.24,
      1,
    );
  }

  if (options.ticks) {
    g.lineStyle(3, UI.sunny, 0.95);
    g.lineBetween(x + cut, y + 1.5, x + cut + 14, y + 1.5);
    g.lineBetween(x + 1.5, y + cut, x + 1.5, y + cut + 14);
    g.lineBetween(x + w - 1.5, y + h - cut, x + w - 1.5, y + h - cut - 14);
    g.lineBetween(x + w - cut, y + h - 1.5, x + w - cut - 14, y + h - 1.5);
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
  const cut = 12;
  // A soft halo behind the bar, built from nested low-alpha shapes.
  for (const grow of [14, 9, 4]) {
    chamferFill(g, x - grow, y - grow * 0.6, w + grow * 2, h + grow * 1.2, cut + grow * 0.5, color, 0.045);
  }
  chamferFill(g, x + 4, y + 5, w, h, cut, UI.shadow, 0.3);
  chamferFill(g, x, y, w, h, cut, color, 1);
  // Top sheen and bottom shade, so the bar reads as raised.
  g.fillStyle(0xffffff, 0.4);
  g.fillRect(x + cut + 2, y + 4, w - cut * 2 - 4, Math.round(h * 0.24));
  g.fillStyle(UI.skyDeep, 0.18);
  g.fillRect(x + 4, y + h - 7, w - cut - 6, 4);
  chamferStroke(g, x + 1.5, y + 1.5, w - 3, h - 3, cut, UI.skyDeep, 1, 3);
  // Two bright ticks on the cut corners, matching the cards.
  g.lineStyle(3, UI.skyDeep, 0.65);
  g.lineBetween(x + cut, y + 1.5, x + cut + 12, y + 1.5);
  g.lineBetween(x + w - cut, y + h - 1.5, x + w - cut - 12, y + h - 1.5);
}

/** A rounded segmented track for a bar, so progress reads at a glance. */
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
  g.lineStyle(2, UI.edge, 0.55);
  g.strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, h / 2);
  if (ratio > 0) {
    const filled = Math.max(h, (w - 4) * Math.min(1, ratio));
    g.fillStyle(fill, 1);
    g.fillRoundedRect(x + 2, y + 2, filled, h - 4, (h - 4) / 2);
    // A lit cap at the head of the fill.
    g.fillStyle(0xffffff, 0.3);
    g.fillRoundedRect(x + 4, y + 3, Math.max(2, filled - 4), Math.max(1, (h - 6) * 0.4), 2);
  }
  // Segment marks, so a long bar can be read in pieces.
  for (let tx = x + 16; tx < x + w - 6; tx += 16) {
    g.fillStyle(UI.skyDeep, 0.45);
    g.fillRect(tx, y + 2, 1, Math.max(1, h - 4));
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
  chamferFill(g, x, y, w, h, 8, color, 1);
  chamferStroke(g, x + 1.5, y + 1.5, w - 3, h - 3, 8, UI.edge, 1, 2);
  g.fillStyle(UI.paperLight, 0.12);
  g.fillRect(x + 9, y + 3, Math.max(0, w - 18), 1);
}

/** A wide key-cap behind a control hint, so the keys read as pressable. */
export function keyCap(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  chamferFill(g, x, y, w, h, 5, UI.paperAlt, 1);
  chamferStroke(g, x + 1, y + 1, w - 2, h - 2, 5, UI.edgeSoft, 0.95, 2);
  g.fillStyle(UI.paperLight, 0.16);
  g.fillRect(x + 7, y + 3, Math.max(0, w - 14), 1);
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
