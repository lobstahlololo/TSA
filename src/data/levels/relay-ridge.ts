/**
 * relay-ridge.ts — The Relay Ridge (deck 2 of 5).
 * Puzzles 2.1 to 2.3, see PUZZLE_DESIGN.md.
 *
 *   Aerial Deck rr1  a winch console holds the ridge hatch: record the hold
 *   Mast Deck   rr2  a console and a pulse switch must be true in the same tick
 *   Relay Room  rr3  key A latches, a recorded body rests on the pad, key B releases
 *
 * One camera slot, 12 s cap. Sol built the mast to listen for a courier pod.
 */

import type { LevelData } from '../../core/level';
import { doorAt, doorwayWall, shell, signAt } from './common';

const WIDTH = 3840;

export const RELAY_RIDGE: LevelData = {
  id: 'relay-ridge',
  number: 2,
  name: 'The Relay Ridge',
  size: { w: WIDTH, h: 720 },
  spawn: { x: 120, y: 400 },
  hologramSlots: 1,
  recordingCapMs: 12000,
  nextLevelId: 'level-02',

  rooms: [
    {
      id: 'room-rr1',
      name: 'Aerial Deck',
      rect: { x: 0, y: 0, w: 1280, h: 720 },
      entry: { x: 120, y: 400 },
    },
    {
      id: 'room-rr2',
      name: 'Mast Deck',
      rect: { x: 1280, y: 0, w: 1280, h: 720 },
      entry: { x: 1340, y: 520 },
    },
    {
      id: 'room-rr3',
      name: 'Relay Room',
      rect: { x: 2560, y: 0, w: 1280, h: 720 },
      entry: { x: 2620, y: 520 },
    },
  ],

  walls: [
    ...shell(WIDTH),
    ...doorwayWall(1240),
    ...doorwayWall(2520),
    ...doorwayWall(3500),
  ],

  doors: [
    doorAt('doorrr1', 1240, 'ridge_rd1', 'Ridge hatch'),
    doorAt('doorrr2', 2520, 'ridge_rd2', 'Mast gate'),
    doorAt('doorrr3', 3500, 'ridge_rd3', 'Relay door'),
  ],

  plates: [
    {
      id: 'platerr3',
      rect: { x: 2900, y: 490, w: 140, h: 100 },
      channel: 'pad_rd3',
      label: 'Relay pad',
    },
  ],

  machines: [
    {
      type: 'console',
      id: 'conrr1',
      rect: { x: 360, y: 400, w: 80, h: 80 },
      channel: 'ridge_rd1',
      label: 'Ridge winch',
      verb: 'Hold',
    },
    {
      type: 'console',
      id: 'conrr2',
      rect: { x: 1420, y: 400, w: 80, h: 80 },
      channel: 'winch_rd2',
      label: 'Feed mast',
      verb: 'Hold',
    },
    {
      type: 'switch',
      id: 'swrr2',
      rect: { x: 2140, y: 400, w: 72, h: 72 },
      channel: 'pulse_rd2',
      label: 'Relay striker',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'swrr3a',
      rect: { x: 2680, y: 400, w: 72, h: 72 },
      channel: 'pulse_rd3a',
      label: 'Relay key A',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'swrr3b',
      rect: { x: 3260, y: 400, w: 72, h: 72 },
      channel: 'pulse_rd3b',
      label: 'Relay key B',
      verb: 'Press',
    },
  ],

  // Gates are evaluated top to bottom.
  gates: [
    // A held winch and a pulse press must be true in the same tick.
    { id: 'gaterr2', op: 'and', inputs: ['winch_rd2', 'pulse_rd2'], output: 'hand_rd2' },
    { id: 'latchrr2', op: 'latch', inputs: ['hand_rd2'], output: 'ridge_rd2' },
    // Key A arms the door; key B releases it only while a body rests on the pad.
    { id: 'latchrr3a', op: 'latch', inputs: ['pulse_rd3a'], output: 'arm_rd3' },
    {
      id: 'gaterr3b',
      op: 'and',
      inputs: ['arm_rd3', 'pad_rd3', 'pulse_rd3b'],
      output: 'seq_rd3',
    },
    { id: 'latchrr3b', op: 'latch', inputs: ['seq_rd3'], output: 'ridge_rd3' },
  ],

  latches: [],

  npcs: [
    {
      id: 'sol-relay',
      name: 'Sol',
      role: 'recording · relay station',
      x: 1800,
      y: 170,
      hologram: true,
      color: 0x8fe3b0,
      greeting:
        '—relay at four. If a pod comes down, tell the town before you tell the sky. Sorry. I talk to machines a lot up here.',
      topics: [
        {
          id: 'listen',
          label: 'Listen to the station log',
          text: 'Built this mast to listen for a courier pod. The town thinks it is a weather lamp. Let them. A lane should stay lit, and a ridge should keep its ears open.',
          grants: { clue: 'ridge-log', xp: 10 },
          once: true,
        },
        {
          id: 'lamp',
          label: 'Ask what it listens for',
          text: 'Anything with a heartbeat and a bad day. Mostly wind. Then one small engine, three valleys off the lane. Yours, I think. Good ears, this ridge.',
          grants: { xp: 10 },
          once: true,
        },
      ],
    },
  ],

  objectives: [
    { id: 'p211', text: 'Aerial Deck: hold the ridge winch', signal: 'ridge_rd1', xp: 30 },
    { id: 'p212', text: 'Mast Deck: give the mast iron both signals', signal: 'ridge_rd2', xp: 40 },
    { id: 'p213', text: 'Relay Room: open the relay door', signal: 'ridge_rd3', xp: 50 },
  ],

  // The mast carries the courier's call down the valley. Odd hears it in the town.
  beats: [
    {
      id: 'brr2',
      when: 'ridge_rd2',
      speaker: 'SOL',
      lines: ['Both halves at once. That is how a mast answers.'],
    },
    {
      id: 'brr3',
      when: 'ridge_rd3',
      speaker: 'ODD',
      lines: ['The ridge mast is talking. I saw it from the lane. Come down to Lamplight, courier.'],
    },
  ],

  signs: [
    signAt(0, 'AERIAL DECK', [
      "This is Sol's listening post. He built it to hear a courier pod.",
      'A held console stays on only while a body holds it.',
    ]),
    signAt(1, 'MAST DECK', [
      'The striker fires only on a press.',
      'The feed mast hums only while held.',
      'The gate wants both at once.',
    ]),
    signAt(2, 'RELAY ROOM', [
      'Key A wakes the pad. Key B releases the door.',
      'Key B must land while a body rests on the pad.',
      'One recording can carry a key and then a body. Behind the door: the mast.',
    ]),
  ],

  exit: { rect: { x: 3620, y: 260, w: 120, h: 200 }, label: 'Ridge cleared' },
};
