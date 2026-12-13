/**
 * test-deck.ts — the prototype level: three puzzle rooms plus a corridor exit.
 *
 * Room 1 "Hold":      a plate holds the door. The plate needs a body on it.
 * Room 2 "Pulse":     a switch fires only on a press; power must be live at that moment.
 * Room 3 "Airlock":   one switch cycles two doors. The recording is the schedule.
 *
 * Coordinates: level is 3840x720. Rooms are 1280 wide, 720 tall, laid left to right.
 * Interior height is 40..640. Doorways are 140 tall at y 300..440.
 */

import type { LevelData } from '../../core/level';

export const TEST_DECK: LevelData = {
  id: 'test-deck',
  name: 'Test Deck',
  size: { w: 3840, h: 720 },
  spawn: { x: 120, y: 300 },

  rooms: [
    {
      id: 'room-hold',
      name: 'Hold Test',
      rect: { x: 0, y: 0, w: 1280, h: 720 },
      entry: { x: 120, y: 300 },
    },
    {
      id: 'room-pulse',
      name: 'Pulse Test',
      rect: { x: 1280, y: 0, w: 1280, h: 720 },
      entry: { x: 1320, y: 480 },
    },
    {
      id: 'room-airlock',
      name: 'Airlock Test',
      rect: { x: 2560, y: 0, w: 1280, h: 720 },
      entry: { x: 2600, y: 480 },
    },
  ],

  walls: [
    // Outer shell
    { x: 0, y: 0, w: 3840, h: 40 },
    { x: 0, y: 640, w: 3840, h: 80 },
    { x: 0, y: 0, w: 40, h: 720 },
    { x: 3800, y: 0, w: 40, h: 720 },

    // Divider 1 (Hold -> Pulse), doorway at y 300..440
    { x: 1240, y: 40, w: 40, h: 260 },
    { x: 1240, y: 440, w: 40, h: 200 },

    // Divider 2 (Pulse -> Airlock), doorway at y 300..440
    { x: 2520, y: 40, w: 40, h: 260 },
    { x: 2520, y: 440, w: 40, h: 200 },

    // Airlock inner bulkhead
    { x: 2980, y: 40, w: 40, h: 260 },
    { x: 2980, y: 440, w: 40, h: 200 },

    // Airlock outer bulkhead
    { x: 3260, y: 40, w: 40, h: 260 },
    { x: 3260, y: 440, w: 40, h: 200 },
  ],

  // Door channels are listed even for cycle-driven doors. The validator skips the
  // channel check for those, because the cycle opens them directly.
  doors: [
    { id: 'door_hold', rect: { x: 1240, y: 300, w: 40, h: 140 }, channel: 'hold', label: 'Hold door' },
    {
      id: 'door_pulse',
      rect: { x: 2520, y: 300, w: 40, h: 140 },
      channel: 'pulse_latch',
      label: 'Pulse door',
    },
    {
      id: 'door_airlock_inner',
      rect: { x: 2980, y: 300, w: 40, h: 140 },
      channel: 'release_latch',
      label: 'Airlock inner door',
    },
    {
      id: 'door_airlock_outer',
      rect: { x: 3260, y: 300, w: 40, h: 140 },
      channel: 'outer_never',
      label: 'Airlock outer door',
    },
  ],

  plates: [
    { id: 'plate_hold', rect: { x: 540, y: 300, w: 160, h: 120 }, channel: 'hold', label: 'Hold plate' },
    {
      id: 'plate_release',
      rect: { x: 3080, y: 330, w: 90, h: 90 },
      channel: 'release_raw',
      label: 'Emergency release',
    },
  ],

  machines: [
    {
      type: 'console',
      id: 'con_power',
      rect: { x: 1360, y: 300, w: 80, h: 80 },
      channel: 'power_raw',
      label: 'Power console',
      verb: 'Hold',
    },
    {
      type: 'switch',
      id: 'sw_pulse',
      rect: { x: 2220, y: 300, w: 72, h: 72 },
      channel: 'pulse_raw',
      label: 'Pulse relay',
      verb: 'Press',
    },
    {
      type: 'cycle',
      id: 'cyc_airlock',
      rect: { x: 2660, y: 300, w: 72, h: 72 },
      doors: ['door_airlock_inner', 'door_airlock_outer'],
      label: 'Airlock cycle',
      verb: 'Turn',
    },
  ],

  gates: [
    {
      id: 'gate_pulse',
      op: 'and',
      inputs: ['power_raw', 'pulse_raw'],
      output: 'pulse_gate',
    },
  ],

  latches: [
    { id: 'latch_pulse', input: 'pulse_gate', output: 'pulse_latch' },
    { id: 'latch_release', input: 'release_raw', output: 'release_latch' },
  ],

  signs: [
    {
      x: 80,
      y: 80,
      title: 'HOLD TEST',
      lines: ['A plate holds only while a body stands on it.', 'R record · Q replay · F dismiss'],
    },
    {
      x: 1360,
      y: 80,
      title: 'PULSE TEST',
      lines: ['The relay fires on a press, not on contact.', 'Power must be live at that moment.'],
    },
    {
      x: 2620,
      y: 80,
      title: 'AIRLOCK TEST',
      lines: ['One lever cycles two doors.', 'Your recording is the schedule.'],
    },
  ],

  exit: { rect: { x: 3440, y: 240, w: 140, h: 240 }, label: 'Deck exit' },
};
