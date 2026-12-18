/**
 * level-01.ts — The Crash Site.
 * Puzzles 1.1 to 1.4, see PUZZLE_DESIGN.md.
 *
 *   Wake Deck      p111  lever + latch opens the hatch
 *   Camera Bay     p112  a plate holds a door; record yourself standing on it
 *   Signature Hall p113  a plate that only accepts a memory signature
 *   Twin Lock      p114  two plates, one body: the first simultaneity puzzle
 */

import type { LevelData } from '../../core/level';
import { doorAt, doorwayWall, shell, signAt } from './common';

const WIDTH = 5120;

export const LEVEL_01: LevelData = {
  id: 'level-01',
  number: 1,
  name: 'The Crash Site',
  size: { w: WIDTH, h: 720 },
  spawn: { x: 120, y: 400 },
  hologramSlots: 1,
  recordingCapMs: 12000,
  nextLevelId: 'relay-ridge',

  rooms: [
    {
      id: 'room-111',
      name: 'Wake Deck',
      rect: { x: 0, y: 0, w: 1280, h: 720 },
      entry: { x: 120, y: 400 },
    },
    {
      id: 'room-112',
      name: 'Camera Bay',
      rect: { x: 1280, y: 0, w: 1280, h: 720 },
      entry: { x: 1340, y: 520 },
    },
    {
      id: 'room-113',
      name: 'Signature Hall',
      rect: { x: 2560, y: 0, w: 1280, h: 720 },
      entry: { x: 2620, y: 520 },
    },
    {
      id: 'room-114',
      name: 'Twin Lock',
      rect: { x: 3840, y: 0, w: 1280, h: 720 },
      entry: { x: 3900, y: 520 },
    },
  ],

  walls: [
    ...shell(WIDTH),
    ...doorwayWall(1240),
    ...doorwayWall(2520),
    ...doorwayWall(3800),
    // Twin Lock bulkhead, with the exit behind it.
    ...doorwayWall(4800),
  ],

  doors: [
    doorAt('door111', 1240, 'hatch_open111', 'Hatch'),
    doorAt('door112', 2520, 'hold112', 'Bulkhead'),
    doorAt('door113', 3800, 'scan113', 'Signature door'),
    // Latched: the twin lock opens, and you must be able to leave the plate.
    doorAt('door114', 4800, 'both_latch114', 'Twin lock'),
  ],

  plates: [
    { id: 'plate112', rect: { x: 1900, y: 480, w: 140, h: 110 }, channel: 'hold112', label: 'Floor plate' },
    {
      id: 'plate113',
      rect: { x: 2700, y: 480, w: 140, h: 110 },
      channel: 'scan113',
      label: 'Signature plate',
      accepts: 'hologram',
    },
    {
      id: 'plate114a',
      rect: { x: 3950, y: 480, w: 120, h: 100 },
      channel: 'phys114',
      label: 'Physical plate',
      accepts: 'player',
    },
    {
      id: 'plate114b',
      rect: { x: 4500, y: 480, w: 120, h: 100 },
      channel: 'scan114',
      label: 'Signature plate',
      accepts: 'hologram',
    },
  ],

  machines: [
    {
      type: 'switch',
      id: 'sw111',
      rect: { x: 900, y: 400, w: 72, h: 72 },
      channel: 'pulse111',
      label: 'Hatch lever',
      verb: 'Press',
    },
  ],

  gates: [
    { id: 'gate114', op: 'and', inputs: ['phys114', 'scan114'], output: 'both114' },
    { id: 'latchg114', op: 'latch', inputs: ['both114'], output: 'both_latch114' },
  ],

  latches: [
    { id: 'latch111', input: 'pulse111', output: 'hatch_open111' },
  ],

  // The crash site is the Halcyon's old launch, down forty years ago.
  // Your pod hit it on the way in, and it broke open: its rooms are now open
  // to you. The pod log is your own message home. Sol's echo is the first hint
  // that a recording can know too much.
  npcs: [
    {
      id: 'podlog',
      name: 'Pod Log',
      role: 'your recording',
      x: 380,
      y: 520,
      hologram: true,
      color: 0xf2b45c,
      greeting:
        'Day nine. The Kestrel is down. The box is intact: forty doses of fever serum for Ansel Station. If this is the last entry, tell Ansel the lane beacon failed, not the pilot.',
      topics: [
        {
          id: 'home',
          label: 'Listen to the end',
          text: 'If someone finds the pod: the box goes to Ansel Station. If someone finds me: I would like to go home. Either way, I have a job to finish.',
          grants: { clue: 'home' },
          once: true,
        },
      ],
    },
    {
      id: 'sol-echo',
      name: 'Sol',
      role: 'recording · engineer',
      x: 2700,
      y: 210,
      hologram: true,
      color: 0x8fe3b0,
      greeting: '—and the plate reads a person, not a body. That is the whole trick. That is the whole—',
      topics: [
        {
          id: 'listen',
          label: 'Listen to the loop',
          text: 'Right. Loop. If you are hearing this, you found our launch, and you have my camera. Good. The plates want a signature. Yours will do. Mine does. That is the problem, and the fix.',
          grants: { clue: 'sol-loop' },
          once: true,
        },
        {
          id: 'copy',
          label: 'Ask what a copy is',
          text: 'You sent one. It walked when you walked. Do not think too hard about what a copy is. I did, and I am still standing here, saying the same line.',
          requires: { flag: 'objective:p113' },
          grants: { clue: 'sol-copy' },
          once: true,
        },
      ],
    },
  ],

  // Experience hooks. A signal pays once, when it first becomes true.
  objectives: [
    { id: 'p111', text: 'Wake Deck: open the hatch', signal: 'hatch_open111', xp: 20 },
    { id: 'p112', text: 'Camera Bay: hold the bulkhead with a copy', signal: 'hold112', xp: 30 },
    {
      id: 'p113',
      text: 'Signature Hall: pass the signature check',
      signal: 'scan113',
      xp: 40,
      // The crew split the reboot code in three places. This is the first.
      flags: ['code-fragment-1'],
    },
    { id: 'p114', text: 'Twin Lock: open the twin lock', signal: 'both_latch114', xp: 50 },
  ],

  // One line, no cutscene. The crew's voices arrive before their story does.
  beats: [
    {
      id: 'b113',
      when: 'scan113',
      speaker: 'SOL',
      lines: ['Nice. A copy that means it. That is rarer than you think.'],
    },
    {
      id: 'b114',
      when: 'both_latch114',
      speaker: 'IRI',
      lines: [
        'Launch is down on the west ridge. One camera, three plates. If a courier hears this: the Halcyon is across the sound.',
      ],
    },
  ],

  signs: [
    signAt(0, 'WAKE DECK', [
      'Your courier pod hit a wreck on the way down.',
      "The wreck is the Halcyon's old launch. It fell empty forty years ago.",
      'E use · R record · Q replay · T reset',
    ]),
    signAt(1, 'CAMERA BAY', [
      'A plate holds while a body stands on it.',
      'A recording can stand for you.',
      'The camera in the locker is marked: SOL.',
    ]),
    signAt(2, 'SIGNATURE HALL', [
      'This plate reads memory signatures.',
      'You are not a signature. A recording is.',
    ]),
    signAt(3, 'TWIN LOCK', [
      'The lock watches both plates at once.',
      'One body cannot be in two places.',
      'The launch door leads out to the ridge.',
    ]),
  ],

  exit: { rect: { x: 4930, y: 260, w: 120, h: 200 }, label: 'Crash site cleared' },
};
