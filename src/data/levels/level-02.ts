/**
 * level-02.ts — The Alien Town.
 * Puzzles 2.1 to 2.3, see PUZZLE_DESIGN.md.
 *
 *   Lamplighter Lane p121  a relay lights the gate for four seconds
 *   Glass Hall       p122  two memory signatures at once, with two camera slots
 *   Archive          p123  press A, then B, then C: order, not matching
 *
 * The second camera slot arrives in this level. The puzzles assume it.
 */

import type { LevelData } from '../../core/level';
import { doorAt, doorwayWall, shell, signAt } from './common';

const WIDTH = 3840;

export const LEVEL_02: LevelData = {
  id: 'level-02',
  number: 3,
  name: 'The Alien Town',
  size: { w: WIDTH, h: 720 },
  spawn: { x: 120, y: 400 },
  hologramSlots: 2,
  recordingCapMs: 12000,
  nextLevelId: 'ferry-dock',

  rooms: [
    {
      id: 'room-121',
      name: 'Lamplighter Lane',
      rect: { x: 0, y: 0, w: 1280, h: 720 },
      entry: { x: 120, y: 400 },
    },
    {
      id: 'room-122',
      name: 'Glass Hall',
      rect: { x: 1280, y: 0, w: 1280, h: 720 },
      entry: { x: 1340, y: 520 },
    },
    {
      id: 'room-123',
      name: 'Archive',
      rect: { x: 2560, y: 0, w: 1280, h: 720 },
      entry: { x: 2620, y: 520 },
    },
  ],

  walls: [...shell(WIDTH), ...doorwayWall(1240), ...doorwayWall(2520), ...doorwayWall(3500)],

  doors: [
    doorAt('door121', 1240, 'light121', 'Lamp gate'),
    doorAt('door122', 2520, 'mem_latch122', 'Memory gate'),
    doorAt('door123', 3500, 'step123c', 'Archive door'),
  ],

  plates: [
    {
      id: 'plate122a',
      rect: { x: 1400, y: 480, w: 130, h: 110 },
      channel: 'scan122a',
      label: 'Glass plate',
      accepts: 'hologram',
    },
    {
      id: 'plate122b',
      rect: { x: 2200, y: 480, w: 130, h: 110 },
      channel: 'scan122b',
      label: 'Glass plate',
      accepts: 'hologram',
    },
  ],

  machines: [
    {
      type: 'switch',
      id: 'sw121',
      rect: { x: 380, y: 400, w: 72, h: 72 },
      channel: 'pulse121',
      label: 'Lamp relay',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'sw123a',
      rect: { x: 2700, y: 400, w: 72, h: 72 },
      channel: 'a123',
      label: 'Mark A',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'sw123b',
      rect: { x: 3000, y: 400, w: 72, h: 72 },
      channel: 'b123',
      label: 'Mark B',
      verb: 'Press',
    },
    {
      type: 'switch',
      id: 'sw123c',
      rect: { x: 3300, y: 400, w: 72, h: 72 },
      channel: 'c123',
      label: 'Mark C',
      verb: 'Press',
    },
  ],

  // Gates are evaluated top to bottom, so a gate only reads what is above it.
  gates: [
    // The lamp gate is open only while this timer runs. Nothing latches it:
    // the window closes, and that is the puzzle.
    { id: 'timer121', op: 'timer', inputs: ['pulse121'], holdMs: 2000, output: 'light121' },
    { id: 'gate122', op: 'and', inputs: ['scan122a', 'scan122b'], output: 'mem122' },
    { id: 'latchg122', op: 'latch', inputs: ['mem122'], output: 'mem_latch122' },
    { id: 'latch123a', op: 'latch', inputs: ['a123'], output: 'step123a' },
    { id: 'gate123b', op: 'and', inputs: ['step123a', 'b123'], output: 'step123b_raw' },
    { id: 'latch123b', op: 'latch', inputs: ['step123b_raw'], output: 'step123b' },
    { id: 'gate123c', op: 'and', inputs: ['step123b', 'c123'], output: 'step123c_raw' },
    { id: 'latch123c', op: 'latch', inputs: ['step123c_raw'], output: 'step123c' },
  ],

  latches: [],

  signs: [
    signAt(0, 'LAMPLIGHTER LANE', ['The relay lights the gate for two seconds.', 'You cannot press it and reach the gate in time.']),
    signAt(1, 'GLASS HALL', ['Two signatures, together.', 'The camera holds two now.']),
    signAt(2, 'ARCHIVE', ['A · B · C. In that order, or nothing.', 'The spanner and the reboot phrase are kept here.', 'The ferry needs both.']),
  ],

  // Four townspeople. Talking is never required to pass a door, so a player
  // who skips the town still finishes. The town changes how you solve.
  npcs: [
    {
      id: 'mora',
      name: 'Mora',
      role: 'lamp keeper',
      x: 700,
      y: 520,
      color: 0xd68b4a,
      greeting: 'You are the one who walks twice. We felt the ridge shake and the lane lamp went dark. That was your pod, was it not?',
      topics: [
        {
          id: 'lamp',
          label: 'Ask about the lamp',
          text: 'The relay feeds this gate for two seconds. Long enough for a copy. Not long enough for a body. The whole lane waits on you now.',
        },
        {
          id: 'glass',
          label: 'Ask about the Glass Hall',
          text: 'Two plates, and both want a signature. Lit at the same moment, or the gate lets go. You can be in two places now, I hear.',
          requires: { attr: 'communication', rank: 2 },
          grants: { xp: 15, flag: 'hint-122' },
        },
        {
          id: 'thanks',
          label: 'The lane is lit again',
          text: 'You opened the lane. Take this from the lamp fund. The ferry does not take thanks.',
          requires: { flag: 'objective:p121' },
          grants: { credits: 25, xp: 10 },
          once: true,
        },
        {
          id: 'dusk',
          label: 'Ask about the ferry',
          text: "Bryn's ferry leaves at dusk for the far shore, right under the Halcyon's side. Slower than a ship. Safer than a ship. It will wait for you. It will not wait forever.",
          grants: { clue: 'ferry' },
          once: true,
        },
        {
          id: 'sol',
          label: 'Ask who built the lamp',
          text: 'A man from the ship. Sol. He fixed our lamps and asked us to keep the lane lit, even when nobody walks it. So Lamplight keeps it lit. Every night.',
          grants: { clue: 'sol-lamp' },
          once: true,
        },
      ],
    },
    {
      id: 'odd',
      name: 'Odd',
      role: 'wire runner',
      x: 980,
      y: 190,
      color: 0x7fc9a1,
      greeting: 'Odd. I run wire for the lane. Is it true you can make copies? Everyone is talking about it.',
      topics: [
        {
          id: 'hello',
          label: 'Say hello',
          text: 'You are the courier from the pod. Nine days late, they say. You can be in two places? Show me later.',
        },
        {
          id: 'vault',
          label: 'Ask about the ship',
          text: 'The vault in the Halcyon wants three bodies at once. Two are easy for you. The third has to stand still and mean it.',
          requires: { attr: 'communication', rank: 2 },
          grants: { xp: 15, flag: 'hint-133' },
        },
        {
          id: 'deal',
          label: 'Trade stories',
          text: 'You listen. Really listen. Odd hands you the relay cell he was saving, and a grin.',
          requires: { attr: 'communication', rank: 3 },
          grants: { xp: 25, tool: 'signal-amplifier' },
          once: true,
        },
        {
          id: 'relay',
          label: 'Ask how my pod was found',
          text: 'The old relay on the ridge heard it, three valleys east. Sol built that mast. He is dead, or he is a light in the ship, depending on who you ask. Either way, it caught you.',
          grants: { clue: 'relay' },
          once: true,
        },
        {
          id: 'loop',
          label: 'Ask about the lights in the ship',
          text: 'I go up the ridge to watch them. They do the same afternoon. Same joke, same pause. A recording would wear out by now. These have not.',
          grants: { clue: 'crew-loop' },
          once: true,
        },
      ],
    },
    {
      id: 'ulla',
      name: 'Ulla',
      role: 'archive keeper',
      x: 2850,
      y: 180,
      color: 0xa98bd6,
      greeting: 'Keep your voice down. The archive listens to what it is told. And you are late, courier.',
      topics: [
        {
          id: 'archive',
          label: 'Ask about the marks',
          text: 'Three marks, one door. The marks do not care how hard you press. They care what came before.',
        },
        {
          id: 'order',
          label: 'Ask for the order',
          text: 'A, then B, then C. I have watched people guess for a week. You will not guess.',
          requires: { attr: 'communication', rank: 2 },
          grants: { xp: 20, flag: 'know-order' },
        },
        {
          id: 'bounty',
          label: 'Claim the archive bounty',
          text: 'You opened it. The town pays for that, and I keep the ledger.',
          requires: { flag: 'objective:p123' },
          grants: { credits: 50, xp: 15 },
          once: true,
        },
        {
          id: 'shard',
          label: 'Show the cipher shard',
          text: 'Old crew writing. The vault opened on three plates, and the reboot phrase is in the margin. Sol wrote it. He wrote everything down.',
          requires: { tool: 'cipher-shard' },
          grants: { xp: 30, flag: 'reboot-code' },
          once: true,
        },
        {
          id: 'crew',
          label: 'Ask about the crew',
          text: 'They stayed a season, then the ship went quiet. Their lights still walk the corridors. I do not call them ghosts. Ghosts do not keep the same afternoon.',
          grants: { clue: 'crew-loop' },
          once: true,
        },
        {
          id: 'kept',
          label: 'Ask about the crew archive',
          text: 'Forty years of their words. I have read all of it. They never once said the word recording. They said kept.',
          requires: { flag: 'clue:crew-loop' },
          grants: { clue: 'no-recordings' },
          once: true,
        },
      ],
    },
    {
      id: 'vex',
      name: 'Vex',
      role: 'scrap trader',
      x: 3180,
      y: 180,
      color: 0x6fb2d6,
      greeting: 'Ferry leaves at dusk, spanner or no spanner. I sell the kind of thing you are missing.',
      topics: [
        {
          id: 'wares',
          label: 'Look at the wares',
          text: 'Amp: 80 credits, the lamp holds a second longer. Shard: 40, and it is worth more than that to the right keeper.',
        },
        {
          id: 'buy-amp',
          label: 'Buy the signal amplifier (80 cr)',
          text: 'Good. Do not put it near water. Do not put it near Mora.',
          requires: { credits: 80 },
          grants: { spend: 80, tool: 'signal-amplifier' },
          once: true,
        },
        {
          id: 'buy-shard',
          label: 'Buy the cipher shard (40 cr)',
          text: 'Found it in the archive wall. Ulla will want a look at it.',
          requires: { credits: 40 },
          grants: { spend: 40, tool: 'cipher-shard' },
          once: true,
        },
        {
          id: 'gift',
          label: 'Ask for a favour',
          text: 'You talk like the ferry pilots used to. Take the shard. Do not make me regret it.',
          requires: { attr: 'communication', rank: 3 },
          grants: { tool: 'cipher-shard', xp: 20 },
          once: true,
        },
        {
          id: 'passage',
          label: 'Ask about the ferry seat',
          text: 'One seat, no hurry. The Halcyon is faster. Ask her captain: she has been waiting on a pilot since before your pod was a spark in the sky.',
          grants: { clue: 'waiting' },
          once: true,
        },
      ],
    },
  ],

  // Town quests and puzzles. Credits come from these only: no grinding.
  objectives: [
    { id: 'p121', text: 'Lamp gate opened', signal: 'light121', xp: 40, credits: 40 },
    { id: 'p122', text: 'Glass Hall opened', signal: 'mem_latch122', xp: 60, credits: 40 },
    {
      id: 'p123',
      text: 'Archive opened — the spanner and the code are yours',
      signal: 'step123c',
      xp: 80,
      credits: 50,
      tool: 'resonance-spanner',
      flag: 'reboot-code',
      // The second piece of the reboot code, kept with the ledger.
      flags: ['code-fragment-2'],
    },
    { id: 'talk-mora', text: 'Mora thanked you', signal: 'flag:topic:mora:thanks', xp: 10 },
  ],

  // The crew's voice arrives before the crew does. Nao reacts to a puzzle she
  // should not know about yet: the first crack in the recording story.
  beats: [
    {
      id: 'b121',
      when: 'light121',
      speaker: 'MORA',
      lines: ['The lane is lit. Sol would have liked that.'],
    },
    {
      id: 'b122',
      when: 'mem_latch122',
      speaker: 'NAO',
      lines: ['Two of us, standing on a plate. That is how we did it the first time. Not brave. Just two.'],
    },
    {
      id: 'b123',
      when: 'step123c',
      speaker: 'IRI',
      lines: ['Archive open. Take the spanner and the ledger. The launch was only the start; the Halcyon is across the sound.'],
    },
  ],

  exit: { rect: { x: 3620, y: 260, w: 120, h: 200 }, label: 'Ferry to the ship' },
};
