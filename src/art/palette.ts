/**
 * palette.ts — the approved colour sets for each zone, plus actors, holograms, and HUD.
 * Owns: colour values only.
 * Does not own: where a colour is used (the scene decides).
 *
 * Rule: a colour belongs to one zone's palette. A prop with a colour from another
 * zone's palette is a review failure, because it breaks the sense of place.
 * Values are mid-tone first; light and dark are hand-picked, never auto-generated.
 */

export type Palette = Record<string, number>;

/**
 * Planet surface, dawn. Unfamiliar and inviting.
 * Away from Earth green: violet sky, coral flora, teal spores, warm sand.
 */
export const PLANET: Palette = {
  outline: 0x1a1226,
  sky0: 0x2a1b4a, // deep violet, top
  sky1: 0x452a63,
  sky2: 0x8a4a6e,
  sky3: 0xd9786b, // coral band at the horizon
  star: 0xf2e4ff,
  moon: 0xf2d9c4,
  moonShade: 0xc9a98f,
  hillFar: 0x3b2a57,
  hillMid: 0x4e3465,
  mossDark: 0x24564a,
  mossMid: 0x32705c,
  mossLight: 0x4a9775,
  floraDeep: 0xa34a52,
  flora: 0xe8735e,
  floraLight: 0xf2a07a,
  spore: 0x6fd3c7,
  sporeLight: 0xa8f0e4,
  stone: 0x6b5b7a,
  stoneLight: 0x8d7c9c,
  sand: 0xc0a47f,
  sandLight: 0xdcc6a4,
  podMetal: 0xb9a98f,
  podShade: 0x7a6a56,
  rimLight: 0xffd9a8,
};

/**
 * Alien town, dusk. Warm, inhabited, culturally distinctive.
 * Terracotta and ochre walls, plum shadows, teal cloth, one warm window light.
 */
export const TOWN: Palette = {
  outline: 0x1c1220,
  sky0: 0x35204c,
  sky1: 0x6b3a58,
  sky2: 0x9c5a55,
  star: 0xffe9cf,
  wall: 0xc9995a,
  wallLight: 0xe3bc86,
  wallShadow: 0x8a6236,
  roof: 0xb4543c,
  roofLight: 0xd97a52,
  roofDark: 0x7e3728,
  tileSeam: 0x6a2c22,
  street: 0x4a3a42,
  cobble: 0x5e4a52,
  cobbleLight: 0x6d5660,
  shadow: 0x2a1b30,
  window: 0xffc66b,
  windowDim: 0xc98a3e,
  frame: 0x3a2a24,
  cloth: 0x2e6f6b,
  clothLight: 0x4e9c92,
  plant: 0x5a8f72,
  plantDark: 0x3d6a56,
  lantern: 0xffd98a,
  lanternGlow: 0xff9d4a,
  stone: 0x8d7c7a,
};

/**
 * Abandoned ship, interior. Isolated, industrial, advanced.
 * Cold graphite and steel, one signal cyan, one warm emergency accent.
 */
export const SHIP: Palette = {
  outline: 0x080c12,
  wallDark: 0x151d28,
  wall: 0x1f2836,
  wallLight: 0x2a3646,
  panelEdge: 0x3d4f63,
  rivet: 0x50647a,
  grate: 0x101821,
  grateLight: 0x1c2734,
  floor: 0x161f2a,
  floorLight: 0x222d3a,
  walkway: 0x27333f,
  pipe: 0x33445a,
  pipeLight: 0x47607d,
  light: 0xc9ecff,
  signal: 0x4be0ff,
  signalDim: 0x1d8aa8,
  emergency: 0xff8a5c,
  scuff: 0x5c6f80,
  dust: 0xd8ecff,
};

/** Holograms are one shared language on purpose: they must read the same in every zone. */
export const HOLOGRAM: Palette = {
  core: 0xd6f8ff,
  body: 0x8ceaff,
  mid: 0x4be0ff,
  rim: 0x24c8f0,
  deep: 0x1686b4,
  afterimage: 0x4be0ff,
  glitch: 0xbff4ff,
};

/** Interface. Flat ink, thin lines, no cards. */
export const HUD: Palette = {
  ink: 0xe7f4fa,
  dim: 0x8fb0c2,
  faint: 0x4a657a,
  accent: 0x4be0ff,
  warn: 0xffc66b,
  danger: 0xff6b78,
  panel: 0x060c12,
  link: 0x9fe8ff,
};

export const ZONES = { planet: PLANET, town: TOWN, ship: SHIP } as const;
export type ZoneName = keyof typeof ZONES;
