/**
 * StyleFrameScene — review key shots, not gameplay.
 * Owns: three hand-placed still frames (planet, town, ship) that set the visual
 * target: palette, pixel density, lighting, sprite scale, and hologram treatment.
 * Does not own: any game rule. Nothing here is wired into the simulation.
 *
 * Native resolution is 320x180, shown at 4x. Every coordinate is a whole native
 * pixel, so the frames are honest about the final sprite density.
 *
 * Open styleframes.html?frame=planet|town|ship in the dev server.
 */

import Phaser from 'phaser';
import { drawActor } from '../art/actors';
import { HOLOGRAM, HUD, PLANET, SHIP, TOWN, ZONES, type ZoneName } from '../art/palette';

const W = 320;
const H = 180;

/** Fixed star field. Hand-placed, not random, so the frame is reproducible. */
const STARS: [number, number][] = [
  [12, 8], [28, 18], [44, 6], [61, 22], [76, 12], [92, 5], [108, 19], [124, 9],
  [139, 24], [156, 7], [172, 16], [188, 4], [203, 21], [216, 11], [231, 26],
  [246, 6], [262, 17], [277, 9], [292, 23], [306, 13], [318, 5], [36, 30],
  [84, 34], [150, 33], [270, 31], [196, 36], [118, 3],
];

export class StyleFrameScene extends Phaser.Scene {
  private frame: ZoneName = 'planet';

  constructor() {
    super('StyleFrameScene');
  }

  create(): void {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('frame') as ZoneName | null;
    this.frame = requested && requested in ZONES ? requested : 'planet';

    const cam = this.cameras.main;
    cam.setBackgroundColor('#070b12');
    cam.setZoom(4);
    cam.setRoundPixels(true);
    cam.centerOn(W / 2, H / 2);

    const g = this.add.graphics();
    if (this.frame === 'planet') this.drawPlanet(g);
    else if (this.frame === 'town') this.drawTown(g);
    else this.drawShip(g);

    const label = document.getElementById('frame-label');
    if (label) label.textContent = `STYLE FRAME — ${this.frame.toUpperCase()}`;
  }

  // ------------------------------------------------------------------ helpers

  private px(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    alpha = 1,
  ): void {
    g.fillStyle(color, alpha);
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** Two-colour checkerboard transition between sky bands. */
  private dither(g: Phaser.GameObjects.Graphics, y: number, rows: number, top: number, bottom: number): void {
    for (let row = 0; row < rows; row++) {
      for (let x = 0; x < W; x += 2) {
        const even = (x / 2 + row) % 2 === 0;
        this.px(g, x, y + row, 1, 1, even ? top : bottom);
        this.px(g, x + 1, y + row, 1, 1, even ? bottom : top);
      }
    }
  }

  private mound(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    w: number,
    h: number,
    color: number,
    alpha = 1,
  ): void {
    g.fillStyle(color, alpha);
    g.fillEllipse(Math.round(cx), Math.round(cy), Math.round(w), Math.round(h));
  }

  /** Stepped light pool: nested shapes, never a soft alpha oval. */
  private pool(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    w: number,
    h: number,
    color: number,
    strength = 1,
  ): void {
    g.fillStyle(color, 0.06 * strength);
    g.fillEllipse(cx, cy, w, h);
    g.fillStyle(color, 0.08 * strength);
    g.fillEllipse(cx, cy, w * 0.64, h * 0.64);
    g.fillStyle(color, 0.11 * strength);
    g.fillEllipse(cx, cy, w * 0.32, h * 0.32);
  }

  // ------------------------------------------------------------------- planet

  private drawPlanet(g: Phaser.GameObjects.Graphics): void {
    const p = PLANET;

    // Sky: four bands with dithered edges, no smooth gradient.
    this.px(g, 0, 0, W, 20, p.sky0);
    this.dither(g, 20, 3, p.sky0, p.sky1);
    this.px(g, 0, 23, W, 13, p.sky1);
    this.dither(g, 36, 3, p.sky1, p.sky2);
    this.px(g, 0, 39, W, 14, p.sky2);
    this.dither(g, 53, 3, p.sky2, p.sky3);
    this.px(g, 0, 56, W, 10, p.sky3);

    for (const [sx, sy] of STARS) this.px(g, sx, sy, 1, 1, p.star, 0.8);

    // Two moons. The large one is the key light for the whole frame.
    this.mound(g, 252, 28, 26, 26, p.moon);
    this.mound(g, 245, 34, 16, 12, p.moonShade);
    this.mound(g, 290, 12, 9, 9, p.stoneLight);
    this.mound(g, 288, 14, 5, 4, p.stone);

    // Ridges. Distant ridges are lighter, near ridges darker: two values only.
    for (let i = 0; i < 7; i++) this.mound(g, 10 + i * 48, 66, 110, 34, p.hillMid);
    for (let i = 0; i < 6; i++) this.mound(g, 34 + i * 56, 74, 104, 32, p.hillFar);
    this.px(g, 0, 66, W, 1, p.floraDeep, 0.35);

    // Ground: three value bands, so the floor has depth without noise.
    this.px(g, 0, 80, W, 100, p.mossDark);
    for (let i = 0; i < 8; i++) this.mound(g, 0 + i * 44, 92, 82, 22, p.mossMid);
    for (let i = 0; i < 7; i++) this.mound(g, 22 + i * 46, 118, 76, 24, p.mossDark);
    for (let i = 0; i < 6; i++) this.mound(g, 30 + i * 56, 150, 90, 30, p.mossMid);
    this.px(g, 0, 166, W, 14, p.mossDark);

    // Worn path from the pod to the plate, hand-placed stones.
    for (let i = 0; i < 14; i++) {
      const x = 62 + i * 7;
      const y = 138 + Math.round(Math.sin(i * 0.6) * 3);
      this.px(g, x, y, 6, 3, p.sand, 0.5);
      this.px(g, x + 1, y, 4, 1, p.sandLight, 0.35);
    }

    // Glowing liquid in a hollow: one colour, two values, a hard rim.
    this.mound(g, 44, 170, 104, 24, p.mossDark);
    this.mound(g, 44, 168, 78, 14, p.spore, 0.28);
    this.mound(g, 44, 167, 60, 8, p.spore, 0.4);
    this.px(g, 20, 166, 46, 1, p.sporeLight, 0.6);

    // Flora: three shapes only. Fewer, larger clumps read better than scatter.
    const fronds: [number, number][] = [
      [18, 118], [58, 106], [96, 134], [174, 126], [214, 112], [256, 136],
    ];
    for (const [x, y] of fronds) this.frond(g, x, y);
    const spores: [number, number][] = [
      [34, 146], [82, 150], [120, 146], [156, 152], [200, 150], [240, 148], [298, 152],
    ];
    for (const [x, y] of spores) this.spore(g, x, y);
    const corals: [number, number][] = [[132, 158], [188, 160], [286, 162]];
    for (const [x, y] of corals) this.coral(g, x, y);

    // Rock outcrop: stacked slabs, not a boulder. Angular, layered, one light source.
    this.px(g, 266, 128, 46, 10, p.stone);
    this.px(g, 272, 138, 40, 8, p.stone);
    this.px(g, 258, 146, 52, 10, p.stone);
    this.px(g, 268, 156, 42, 8, p.stone);
    this.px(g, 266, 126, 46, 2, p.stoneLight);
    this.px(g, 272, 136, 40, 2, p.stoneLight, 0.85);
    this.px(g, 258, 144, 52, 2, p.stoneLight, 0.65);
    this.px(g, 268, 154, 42, 2, p.stoneLight, 0.5);
    this.px(g, 284, 128, 2, 10, p.outline, 0.35);
    this.px(g, 278, 146, 2, 10, p.outline, 0.35);
    this.px(g, 296, 138, 2, 8, p.outline, 0.3);
    this.mound(g, 286, 164, 40, 10, p.mossDark);

    // Crashed pod, tilted and half buried. Sized to read against a 16 pixel player.
    this.mound(g, 46, 124, 32, 14, p.podShade);
    this.mound(g, 44, 120, 26, 18, p.podMetal);
    this.mound(g, 42, 117, 16, 8, p.sand);
    this.px(g, 36, 114, 7, 9, p.stone);
    this.px(g, 38, 116, 3, 5, p.stoneLight);
    this.px(g, 52, 121, 8, 2, p.podShade);
    this.px(g, 45, 111, 6, 2, p.rimLight, 0.55);
    this.pool(g, 48, 100, 14, 9, p.sandLight, 0.8);

    // Alien pressure plate: two posts and a live seam, easy to read as interactive.
    this.px(g, 138, 148, 34, 10, p.stone);
    this.px(g, 140, 146, 30, 3, p.stoneLight);
    this.px(g, 134, 140, 3, 12, p.stone);
    this.px(g, 173, 140, 3, 12, p.stone);
    this.px(g, 145, 150, 20, 3, p.spore, 0.9);
    this.px(g, 149, 149, 12, 1, p.sporeLight);
    g.fillStyle(p.spore, 0.12);
    g.fillEllipse(155, 145, 46, 16);

    // Actors: hologram behind, solid player in front.
    drawActor(g, 128, 118, { holo: true, dir: 'east' });
    drawActor(g, 110, 118, { dir: 'front', look: 'player' });
    this.px(g, 143, 119, 1, 12, p.rimLight, 0.45);

    // Foreground grass line: depth at the bottom edge, no clutter.
    for (let i = 0; i < 26; i++) {
      const x = i * 13 + 3;
      this.px(g, x, 172 - (i % 3) * 2, 1, 8, p.outline, 0.5);
    }
  }

  private frond(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    const p = PLANET;
    this.px(g, x, y, 2, 18, p.mossLight);
    this.px(g, x - 8, y + 4, 8, 2, p.flora);
    this.px(g, x - 12, y + 2, 4, 2, p.floraLight);
    this.px(g, x + 2, y + 7, 9, 2, p.flora);
    this.px(g, x + 10, y + 5, 4, 2, p.floraLight);
    this.px(g, x - 6, y + 13, 6, 2, p.floraDeep);
    this.px(g, x + 2, y + 16, 5, 2, p.floraDeep);
  }

  private spore(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    const p = PLANET;
    this.px(g, x + 2, y, 1, 16, p.mossLight);
    this.px(g, x - 1, y - 4, 6, 4, p.spore);
    this.px(g, x, y - 5, 4, 1, p.sporeLight);
    this.px(g, x + 7, y + 3, 4, 3, p.spore);
    this.px(g, x + 8, y + 2, 2, 1, p.sporeLight);
    this.px(g, x - 4, y + 8, 3, 3, p.spore, 0.9);
  }

  private coral(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    const p = PLANET;
    this.px(g, x + 3, y + 3, 2, 13, p.floraDeep);
    this.px(g, x, y - 1, 2, 9, p.flora);
    this.px(g, x + 6, y, 2, 8, p.flora);
    this.px(g, x + 3, y - 2, 2, 7, p.floraLight);
    this.mound(g, x + 4, y + 14, 14, 6, p.mossMid);
  }

  // --------------------------------------------------------------------- town

  private drawTown(g: Phaser.GameObjects.Graphics): void {
    const t = TOWN;

    this.px(g, 0, 0, W, 12, t.sky0);
    this.dither(g, 12, 3, t.sky0, t.sky1);
    this.px(g, 0, 15, W, 12, t.sky1);
    this.dither(g, 27, 3, t.sky1, t.sky2);
    this.px(g, 0, 30, W, 24, t.sky2);
    for (const [sx, sy] of STARS) if (sy < 30) this.px(g, sx, sy, 1, 1, t.star, 0.7);

    // Far roofline: three masses at different heights, one value, no windows.
    // Read as roofs, not arches: flat top, curved shoulder, hard silhouette.
    const far: [number, number, number][] = [
      [0, 40, 58], [58, 34, 46], [104, 44, 62], [166, 36, 50], [216, 42, 64], [280, 34, 40],
    ];
    for (const [x, y, w] of far) {
      this.px(g, x, y, w, 54 - y + 12, t.roofDark);
      this.mound(g, x + w / 2, y + 1, w, 10, t.roofDark);
      this.px(g, x + 8, y + 10, 6, 6, t.windowDim, 0.55);
    }

    // Street: a flat worn surface with a few stones showing through. Mostly quiet.
    this.px(g, 0, 52, W, H - 52, t.street);
    this.px(g, 0, 52, W, 1, t.shadow);
    for (let row = 0, y = 56; y < H; row++, y += 9) {
      for (let col = 0, x = -6 + (row % 2) * 7; x < W; col++, x += 14) {
        if ((col * 7 + row * 11) % 5 !== 0) continue;
        this.px(g, x, y, 13, 8, t.cobble);
        this.px(g, x, y, 7, 1, t.cobbleLight, 0.55);
      }
    }
    // A darker worn track where people walk.
    this.px(g, 96, 108, 128, 46, t.shadow, 0.18);

    // Left building: ochre wall, tiled roof, lit window, striped awning.
    this.px(g, 0, 30, 108, 40, t.wall);
    this.px(g, 0, 30, 108, 2, t.wallLight);
    this.px(g, 0, 66, 108, 4, t.wallShadow);
    this.roof(g, -4, 12, 116, 20);
    this.px(g, 12, 40, 14, 12, t.window);
    this.px(g, 12, 40, 14, 2, t.windowDim);
    this.px(g, 18, 40, 1, 12, t.frame);
    this.px(g, 40, 36, 22, 18, t.frame);
    this.px(g, 42, 38, 18, 16, t.cloth);
    for (let i = 0; i < 3; i++) this.px(g, 42, 40 + i * 5, 18, 2, t.clothLight);
    this.px(g, 74, 42, 10, 8, t.windowDim);
    this.px(g, 74, 42, 10, 1, t.frame);

    // Clan mark: a spiral, drawn in six strokes.
    this.px(g, 86, 52, 16, 2, t.wallShadow);
    this.px(g, 86, 52, 2, 14, t.wallShadow);
    this.px(g, 86, 64, 12, 2, t.wallShadow);
    this.px(g, 96, 54, 2, 12, t.wallShadow);
    this.px(g, 90, 56, 8, 2, t.wallShadow);
    this.px(g, 90, 56, 2, 6, t.wallShadow);

    // Right building: taller, teal cloth, two windows, closer to the camera.
    this.px(g, 212, 20, 108, 52, t.wall);
    this.px(g, 212, 20, 108, 2, t.wallLight);
    this.px(g, 212, 68, 108, 4, t.wallShadow);
    this.roof(g, 206, 2, 118, 22);
    this.px(g, 226, 32, 16, 14, t.window);
    this.px(g, 226, 32, 16, 2, t.windowDim);
    this.px(g, 233, 32, 1, 14, t.frame);
    this.px(g, 252, 34, 12, 12, t.windowDim);
    this.px(g, 252, 34, 12, 1, t.frame);
    this.px(g, 274, 28, 18, 20, t.cloth);
    for (let i = 0; i < 4; i++) this.px(g, 274, 30 + i * 5, 18, 2, t.clothLight);
    this.px(g, 296, 48, 8, 6, t.windowDim);

    // Foreground roofs: the near edge of the street, in one dark value.
    this.px(g, 0, 158, 132, 22, t.roofDark);
    this.mound(g, 66, 158, 140, 14, t.roofDark);
    this.px(g, 196, 162, 124, 18, t.roof);
    this.mound(g, 258, 162, 128, 12, t.roof);
    this.px(g, 0, 172, W, 8, t.shadow);

    // Lantern wire with two lamps, and stepped light pools on the street.
    this.px(g, 0, 78, W, 1, t.frame, 0.8);
    for (const x of [86, 198]) {
      this.px(g, x, 78, 1, 7, t.frame);
      this.px(g, x - 4, 85, 9, 9, t.lantern);
      this.px(g, x - 4, 85, 9, 2, t.lanternGlow);
      this.px(g, x - 2, 94, 5, 1, t.frame);
      this.pool(g, x + 1, 106, 40, 24, t.lanternGlow, 0.45);
    }

    // A local, mid-distance, silhouette only: scale reference for the player.
    this.px(g, 168, 52, 5, 7, t.shadow);
    this.px(g, 167, 59, 7, 9, t.shadow);
    this.px(g, 168, 68, 2, 5, t.shadow);
    this.px(g, 172, 68, 2, 5, t.shadow);

    // Actors in the street.
    drawActor(g, 140, 104, { holo: true });
    drawActor(g, 122, 104, { dir: 'front', look: 'player' });

    // Street props, kept to the lower edges so they never block the actors.
    this.px(g, 92, 128, 12, 9, t.stone);
    this.px(g, 92, 128, 12, 2, t.wallLight);
    this.px(g, 106, 132, 9, 6, t.wallShadow);
    this.px(g, 206, 122, 11, 11, t.stone);
    this.px(g, 208, 115, 7, 7, t.plant);
    this.px(g, 207, 113, 3, 3, t.plantDark);
    this.px(g, 213, 114, 3, 3, t.plantDark);
  }

  /** A tiled alien roof: rows of 4-tall tiles, offset every other row, curved shoulders. */
  private roof(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
    const t = TOWN;
    this.px(g, x, y, w, h, t.roof);
    this.px(g, x, y, w, 2, t.roofLight);
    for (let row = 0; row < h; row += 5) {
      const offset = (row / 5) % 2 === 0 ? 0 : 5;
      for (let col = 0; col < w; col += 10) {
        this.px(g, x + col + offset, y + row + 2, 9, 3, t.roofLight);
        this.px(g, x + col + offset + 8, y + row + 2, 1, 3, t.tileSeam);
      }
      this.px(g, x, y + row + 4, w, 1, t.tileSeam);
    }
    this.px(g, x, y + h - 3, w, 3, t.roofDark);
    this.px(g, x + 4, y + h - 3, w - 8, 1, t.roof, 0.7);
  }

  // --------------------------------------------------------------------- ship

  private drawShip(g: Phaser.GameObjects.Graphics): void {
    const s = SHIP;

    this.px(g, 0, 0, W, H, s.floor);

    // Floor grating, 16x16, with a seam and a lit edge.
    for (let y = 28; y < H; y += 16) {
      for (let x = 16; x < 304; x += 16) {
        const shade = ((x / 16) * 3 + (y / 16) * 5) % 4;
        this.px(g, x, y, 15, 15, shade === 0 ? s.floorLight : s.floor);
        this.px(g, x, y, 15, 1, s.grateLight);
        this.px(g, x, y, 1, 15, s.grateLight);
        this.px(g, x, y + 14, 15, 1, s.grate);
        this.px(g, x + 14, y, 1, 15, s.grate);
        this.px(g, x + 5, y + 8, 5, 1, s.grateLight, 0.55);
      }
    }

    // Central walkway: narrower, edged, with a centre seam.
    this.px(g, 120, 28, 80, H - 28, s.walkway);
    this.px(g, 120, 28, 2, H - 28, s.panelEdge);
    this.px(g, 198, 28, 2, H - 28, s.panelEdge);
    this.px(g, 159, 28, 1, H - 28, s.wallDark, 0.6);
    for (const [x, y] of [[130, 64], [176, 96], [140, 138], [186, 52], [126, 158], [192, 120]]) {
      this.px(g, x, y, 6, 1, s.scuff, 0.55);
    }

    // Top wall: panels and rivets.
    this.px(g, 0, 0, W, 28, s.wall);
    this.px(g, 0, 24, W, 4, s.wallDark);
    for (let x = 0; x < W; x += 32) {
      this.px(g, x, 0, 1, 24, s.panelEdge);
      this.px(g, x + 4, 4, 24, 16, s.wallLight, 0.3);
      for (let y = 6; y < 22; y += 8) {
        this.px(g, x + 2, y, 1, 1, s.rivet);
        this.px(g, x + 27, y, 1, 1, s.rivet);
      }
    }

    // Side walls.
    this.px(g, 0, 0, 16, H, s.wall);
    this.px(g, 304, 0, 16, H, s.wall);
    this.px(g, 15, 0, 1, H, s.wallDark);
    this.px(g, 304, 0, 1, H, s.wallDark);
    for (let y = 30; y < H; y += 24) {
      this.px(g, 3, y, 10, 1, s.panelEdge, 0.6);
      this.px(g, 307, y, 10, 1, s.panelEdge, 0.6);
    }

    // Cables with a sag, two runs only.
    for (let i = 0; i < 2; i++) {
      const baseY = 9 + i * 4;
      for (let x = 16; x < 304; x += 4) {
        const sag = Math.round(Math.sin(((x - 16) / 288) * Math.PI) * 3);
        this.px(g, x, baseY + sag, 4, 2, i === 0 ? s.pipe : s.pipeLight);
      }
    }

    // Ceiling lamp: the only light source, and the only gradient in the frame.
    this.px(g, 148, 24, 20, 4, s.panelEdge);
    this.px(g, 152, 26, 12, 2, s.light);
    for (let row = 0; row < 92; row++) {
      const y = 28 + row;
      const halfWidth = 6 + row * 0.16;
      const alpha = 0.13 * (1 - row / 92);
      g.fillStyle(s.light, alpha);
      g.fillRect(Math.round(158 - halfWidth), y, Math.round(halfWidth * 2), 1);
    }
    for (const [x, y] of [[150, 56], [170, 74], [154, 100], [178, 44], [144, 88]]) {
      this.px(g, x, y, 1, 1, s.dust, 0.45);
    }

    // Terminal on the left wall: bars, no text.
    this.px(g, 20, 84, 22, 30, s.wallLight);
    this.px(g, 21, 85, 20, 28, s.wallDark);
    this.px(g, 24, 88, 14, 10, s.signalDim);
    for (let i = 0; i < 4; i++) this.px(g, 24, 100 + i * 3, 6 + i * 3, 1, s.signal, 0.8);
    this.px(g, 20, 84, 22, 1, s.panelEdge);

    // Emitter pedestal and the crew memory it holds.
    this.px(g, 208, 126, 26, 8, s.wallLight);
    this.px(g, 210, 128, 22, 4, s.panelEdge);
    this.px(g, 217, 122, 8, 4, s.signalDim);
    this.px(g, 217, 122, 8, 1, s.signal);
    this.pool(g, 221, 130, 38, 13, HOLOGRAM.mid, 0.8);
    drawActor(g, 213, 96, { holo: true, look: 'crew' });

    // Player and their own hologram, standing in the lamp light.
    drawActor(g, 146, 112, { holo: true, dir: 'east' });
    drawActor(g, 130, 112, { dir: 'front', look: 'player' });

    // One warm emergency light: the only warm colour in the room.
    this.px(g, 307, 52, 7, 6, s.emergency, 0.9);
    this.pool(g, 300, 55, 32, 20, s.emergency, 0.4);

    this.drawHud(g);
  }

  /** Interface styling: thin brackets, flat ink, no cards and no rounded panels. */
  private drawHud(g: Phaser.GameObjects.Graphics): void {
    const h = HUD;
    const bracket = (x: number, y: number, w: number, hh: number): void => {
      const c = 6;
      g.lineStyle(1, h.accent, 0.85);
      g.lineBetween(x + 0.5, y + 0.5, x + c, y + 0.5);
      g.lineBetween(x + 0.5, y + 0.5, x + 0.5, y + c);
      g.lineBetween(x + w, y + 0.5, x + w - c, y + 0.5);
      g.lineBetween(x + w, y + 0.5, x + w, y + c);
      g.lineBetween(x + 0.5, y + hh, x + c, y + hh);
      g.lineBetween(x + 0.5, y + hh, x + 0.5, y + hh - c);
      g.lineBetween(x + w, y + hh, x + w - c, y + hh);
      g.lineBetween(x + w, y + hh, x + w, y + hh - c);
    };

    // Recorder block, bottom left.
    g.fillStyle(h.panel, 0.7);
    g.fillRect(8, 143, 76, 24);
    bracket(8, 143, 76, 24);
    this.px(g, 14, 149, 3, 3, h.danger);
    this.px(g, 21, 149, 36, 2, h.ink, 0.9);
    this.px(g, 21, 153, 20, 1, h.faint);
    this.px(g, 14, 158, 64, 2, h.faint);
    this.px(g, 14, 158, 28, 2, h.danger, 0.85);

    // Hologram block, bottom right.
    g.fillStyle(h.panel, 0.7);
    g.fillRect(232, 143, 80, 24);
    bracket(232, 143, 80, 24);
    this.px(g, 238, 149, 32, 2, h.accent);
    this.px(g, 238, 153, 46, 1, h.faint);
    this.px(g, 238, 158, 68, 2, h.faint);
    this.px(g, 238, 158, 42, 2, h.accent);

    // Interaction prompt: a floating label under the player, not a dialog box.
    g.fillStyle(h.panel, 0.55);
    g.fillRect(112, 138, 52, 9);
    g.lineStyle(1, h.accent, 0.45);
    g.lineBetween(112, 147, 164, 147);
    this.px(g, 116, 141, 6, 3, h.accent);
    this.px(g, 126, 141, 30, 2, h.ink, 0.9);
  }
}
