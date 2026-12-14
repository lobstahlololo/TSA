/**
 * palette.ts — the approved colour sets for each zone, actors, holograms, space, and HUD.
 * Owns: colour values only.
 * Does not own: where a colour is used (the scene decides).
 *
 * Rule: a colour belongs to one zone's palette. A prop with a colour from another
 * zone's palette is a review failure, because it breaks the sense of place.
 * Values are mid-tone first; light and dark are hand-picked, never auto-generated.
 *
 * Reference: the shared interface reference (nichenaut.app) sets the space and
 * interface values — deep navy, one cyan, lavender as the second accent, and
 * near-white ink. The zone palettes keep their own hues underneath it.
 */

export type Palette = Record<string, number>;

/**
 * Planet surface, dawn. Unfamiliar and inviting.
 * Away from Earth green: violet sky, coral flora, teal spores, warm sand.
 */
export const PLANET: Palette = {
  outline: 0x141024,
  sky0: 0x1e1436, // deepest violet, top
  sky1: 0x35204f,
  sky2: 0x6e3a63,
  sky3: 0xd1706a, // coral band at the horizon
  star: 0xeef1ff,
  moon: 0xe9dcd6,
  moonShade: 0xa896b4,
  hillFar: 0x33265a,
  hillMid: 0x452f63,
  mossDark: 0x1f4a44,
  mossMid: 0x2b6355,
  mossLight: 0x42907a,
  floraDeep: 0x9a4358,
  flora: 0xe0705f,
  floraLight: 0xf2a07a,
  spore: 0x6fd3c7,
  sporeLight: 0xa8f0e4,
  stone: 0x5f5276,
  stoneLight: 0x83749a,
  sand: 0xb59a7c,
  sandLight: 0xd8c2a4,
  podMetal: 0xb9a98f,
  podShade: 0x6f6052,
  rimLight: 0xffd9a8,
};

/**
 * Alien town, dusk. Warm, inhabited, culturally distinctive.
 * Terracotta and ochre walls, plum shadows, teal cloth, one warm window light.
 */
export const TOWN: Palette = {
  outline: 0x161020,
  sky0: 0x241638,
  sky1: 0x4e2a4e,
  sky2: 0x8c504f,
  star: 0xffe9cf,
  wall: 0xc9995a,
  wallLight: 0xe3bc86,
  wallShadow: 0x8a6236,
  roof: 0xb4543c,
  roofLight: 0xd97a52,
  roofDark: 0x6f3226,
  tileSeam: 0x5c2620,
  street: 0x332c3c,
  cobble: 0x473a4e,
  cobbleLight: 0x584758,
  shadow: 0x1c1226,
  window: 0xffc66b,
  windowDim: 0xc98a3e,
  frame: 0x33241f,
  cloth: 0x2e6f6b,
  clothLight: 0x4e9c92,
  plant: 0x5a8f72,
  plantDark: 0x3d6a56,
  lantern: 0xffd98a,
  lanternGlow: 0xff9d4a,
  stone: 0x8d7c8a,
};

/**
 * Abandoned ship, interior. Isolated, industrial, advanced.
 * Cold navy-graphite and steel, one signal cyan, one warm emergency accent.
 */
export const SHIP: Palette = {
  outline: 0x05070f,
  wallDark: 0x0b1220,
  wall: 0x131c2e,
  wallLight: 0x1b2740,
  panelEdge: 0x2c3d5c,
  rivet: 0x415c7a,
  grate: 0x080d18,
  grateLight: 0x121b2c,
  floor: 0x0c1322,
  floorLight: 0x151f33,
  walkway: 0x18243a,
  pipe: 0x27374f,
  pipeLight: 0x3b5170,
  light: 0xc9ecff,
  signal: 0x7fe3ff,
  signalDim: 0x2b7b9b,
  emergency: 0xff8a5c,
  scuff: 0x4a5d76,
  dust: 0xd8ecff,
};

/** Holograms are one shared language on purpose: they must read the same in every zone. */
export const HOLOGRAM: Palette = {
  core: 0xe6fbff,
  body: 0xa8f0ff,
  mid: 0x7fe3ff,
  rim: 0x4cc9f0,
  deep: 0x1e7fa8,
  afterimage: 0x7fe3ff,
  glitch: 0xcff7ff,
};

/**
 * Interface. Deep space panels, one cyan edge, and lit pixels for anything you
 * can press. Bright on dark, so it reads over the map and still feels like space.
 */
export const UI: Palette = {
  paper: 0x0e1a2e, // card fill: deep navy, darker than the map
  paperAlt: 0x122139,
  paperLight: 0x9fe8ff, // the bright inner line, and the sheen on a button
  track: 0x1b2b47,
  edge: 0x4cc9f0, // the card border: one cyan
  edgeSoft: 0x2b6d86,
  ink: 0xe9f4ff,
  inkSoft: 0x9fb6d8,
  heading: 0x7fe3ff,
  onBright: 0x06121f, // text on the bright button
  sky: 0x16233c, // chips
  skyDeep: 0x0a1424,
  sunny: 0x8ef0ff, // the one bright button
  coral: 0xff9fb8,
  mint: 0x7ff0c0,
  mintDeep: 0x8ff2c8,
  lilac: 0xb9a6ff,
  grass: 0x8ef0a8,
  danger: 0xff6b78,
  shadow: 0x02040a,
};

/** Older dark interface values. Kept for the map labels on the ship level. */
export const HUD: Palette = {
  ink: 0xeef1ff,
  dim: 0x8f9bc0,
  faint: 0x5b6688,
  accent: 0x7fe3ff,
  accentSoft: 0x2b6d86,
  lavender: 0x9e9eff,
  mint: 0x8ff2c8,
  warn: 0xffd166,
  danger: 0xff6b78,
  panel: 0x080b16,
  panelRaised: 0x11172a,
  link: 0x9fe8ff,
};

/** Deep space: the title screen, the level backdrop, and the planet in orbit. */
export const SPACE: Palette = {
  void: 0x05060f,
  voidDeep: 0x03040a,
  dust: 0x0a0e1c,
  star: 0xeef1ff,
  planet: 0x141c34,
  planetShade: 0x0c1324,
  land: 0x234a4a,
  landLight: 0x356a5c,
  cloud: 0x9fb6d6,
  atmosphere: 0x7fe3ff,
  lights: 0xffc46b,
  action: 0x8ef0ff,
};

export const ZONES = { planet: PLANET, town: TOWN, ship: SHIP } as const;
export type ZoneName = keyof typeof ZONES;
