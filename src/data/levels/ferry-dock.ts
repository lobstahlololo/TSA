/**
 * ferry-dock.ts — The Ferry Dock (deck 4 of 5).
 * Puzzles 4.1 to 4.3, see PUZZLE_DESIGN.md.
 *
 *   Crossing Gate fd1  two memory plates and one hand on the release
 *   Tether Deck   fd2  the shore bell opens a short window; a second hand is far away
 *   Gangway       fd3  gantry arm first, then a memory on the plate and a hand on the release
 *
 * Two camera slots, 12 s cap. The dock was built around the ship's old gantry.
 */

import type { LevelData } from '../../core/level';
import { doorAt, doorwayWall, shell, signAt } from './common';

const WIDTH = 3840;

export const FERRY_DOCK: LevelData = {
  id: 'ferry-dock',
  number: 4,
  name: 'The Ferry Dock',
  size: { w: WIDTH, h: 720 },
  spawn: { x: 120, y: 400 },
  hologramSlots: 2,
  recordingCapMs: 12000,
  nextLevelId: 'level-03',

  rooms: [
    {
      id: 'room-fd1',
      name: 'Crossing Gate',
      rect: { x: 0, y: 0, w: 1280, h: 720 },
      entry: { x: 120, y: 400 },
    },
    {
      id: 'room-fd2',
      name: 'Tether Deck',
      rect: { x: 1280, y: 0, w: 1280, h: 720 },
      entry: { x: 1340, y: 520 },
    },
    {
      id: 'room-fd3',
      name: 'Gangway',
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
    doorAt('doorfd1', 1240, 'ferry_fd1', 'Dock gate'),
    doorAt('doorfd2', 2520, 'ferry_fd2', 'Tether gate'),
    doorAt('doorfd3', 3500, 'ferry_fd3', 'Gangway door'),
  ],

  plates: [
    {
      id: 'platefd1a',
      rect: { x: 260, y: 490, w: 130, h: 100 },
      channel: 'scan_fd1a',
      label: 'Berth plate',
      accepts: 'hologram',
    },
    {
      id: 'platefd1b',
      rect: { x: 860, y: 490, w: 130, h: 100 },
      channel: 'scan_fd1b',
      label: 'Berth plate',
      accepts: 'hologram',
    },
    {
      id: 'platefd3',
      rect: { x: 2920, y: 490, w: 130, h: 100 },
      channel: 'scan_fd3',
      label: 'Tether plate',
      accepts: 'hologram',
    },
  ],

  machines: [
    {
      type: 'switch',
      id: 'swfd1',
      rect: { x: 540, y: 400, w: 72, h: 72 },
      channel: 'pulse_fd1',
      label: 'Berth release',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'swfd2a',
      rect: { x: 1360, y: 400, w: 72, h: 72 },
      channel: 'pulse_fd2a',
      label: 'Shore bell',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'swfd2b',
      rect: { x: 2280, y: 400, w: 72, h: 72 },
      channel: 'pulse_fd2b',
      label: 'Tether pin',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'swfd3a',
      rect: { x: 2680, y: 400, w: 72, h: 72 },
      channel: 'pulse_fd3a',
      label: 'Gantry arm',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'swfd3b',
      rect: { x: 3300, y: 400, w: 72, h: 72 },
      channel: 'pulse_fd3b',
      label: 'Gangway release',
      verb: 'Press',
    },
  ],

  // Gates are evaluated top to bottom.
  gates: [
    // Two memory plates and one press in the same tick.
    {
      id: 'gatefd1',
      op: 'and',
      inputs: ['scan_fd1a', 'scan_fd1b', 'pulse_fd1'],
      output: 'berth_fd1',
    },
    { id: 'latchfd1', op: 'latch', inputs: ['berth_fd1'], output: 'ferry_fd1' },
    // The shore bell opens a 2.5 s window. The pin is 920 px away.
    { id: 'timerfd2', op: 'timer', inputs: ['pulse_fd2a'], holdMs: 2500, output: 'window_fd2' },
    { id: 'gatefd2', op: 'and', inputs: ['window_fd2', 'pulse_fd2b'], output: 'tether_fd2' },
    { id: 'latchfd2', op: 'latch', inputs: ['tether_fd2'], output: 'ferry_fd2' },
    // Gantry arm first, then a memory plate and a hand on the release.
    { id: 'latchfd3a', op: 'latch', inputs: ['pulse_fd3a'], output: 'arm_fd3' },
    {
      id: 'gatefd3b',
      op: 'and',
      inputs: ['arm_fd3', 'scan_fd3', 'pulse_fd3b'],
      output: 'open_fd3',
    },
    { id: 'latchfd3b', op: 'latch', inputs: ['open_fd3'], output: 'ferry_fd3' },
  ],

  latches: [],

  npcs: [
    {
      id: 'bryn',
      name: 'Bryn',
      role: 'ferry pilot',
      x: 1120,
      y: 180,
      color: 0xc98b5a,
      greeting:
        'Ferry leaves at dusk. It has left at dusk every day for forty years, and it has never once had a passenger from the ship.',
      topics: [
        {
          id: 'dock',
          label: 'Ask about the dock',
          text: "The dock was built around the ship's old gantry. The crew used it first. We just kept the bolts tight. Now the gantry only answers to two memories and a firm hand on the release.",
          grants: { clue: 'gangway' },
          once: true,
        },
        {
          id: 'book',
          label: 'Ask how the ferry is booked',
          text: 'No booking. You stand on the dock, you get a seat. If the ship is fast, I take you across anyway. Someone should see you off.',
        },
        {
          id: 'crew',
          label: 'Ask about the lights on the ship',
          text: 'I see them from the water. Same warm windows. Same hour. I stopped waving.',
          requires: { flag: 'clue:crew-loop' },
          grants: { xp: 15 },
          once: true,
        },
      ],
    },
  ],

  objectives: [
    { id: 'p411', text: 'Crossing Gate: two memories and one hand', signal: 'ferry_fd1', xp: 50 },
    { id: 'p412', text: "Tether Deck: reach the pin inside the bell's window", signal: 'ferry_fd2', xp: 60 },
    { id: 'p413', text: 'Gangway: wake the arm and release the door', signal: 'ferry_fd3', xp: 70 },
  ],

  beats: [
    {
      id: 'bfd1',
      when: 'ferry_fd1',
      speaker: 'BRYN',
      lines: ['Berth released. The gantry has not moved in years.'],
    },
    {
      id: 'bfd3',
      when: 'ferry_fd3',
      speaker: 'BRYN',
      lines: ['The gantry is live. Step on, and mind the gap.'],
    },
  ],

  signs: [
    signAt(0, 'CROSSING GATE', [
      'Two memories light the berth plates.',
      'Then one hand on the release.',
    ]),
    signAt(1, 'TETHER DECK', [
      'The shore bell rings the tether line open for two and a half seconds.',
      'You cannot ring it and reach the pin in time.',
      'A copy can ring it for you.',
    ]),
    signAt(2, 'GANGWAY', [
      'The gantry arm must wake first.',
      'Then a memory on the plate, and a hand on the release.',
      'Two copies can do it.',
    ]),
  ],

  exit: { rect: { x: 3620, y: 260, w: 120, h: 200 }, label: 'Ferry to the ship' },
};
