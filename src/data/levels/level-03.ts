/**
 * level-03.ts — The Abandoned Ship.
 * Puzzles 3.1 to 3.3, see PUZZLE_DESIGN.md.
 *
 *   Power Routing p131  three feeds at once: two held consoles and your body
 *   Containment   p132  an airlock on a short recording clock
 *   Vault         p133  the signature puzzle: two memories and a body
 *
 * The ship is damaged, so every recording here is capped at 5 seconds. That cap
 * is the point of Containment and it makes the vault a tighter plan.
 */

import type { LevelData } from '../../core/level';
import { doorAt, doorwayWall, shell, signAt } from './common';

const WIDTH = 3840;

export const LEVEL_03: LevelData = {
  id: 'level-03',
  number: 5,
  name: 'The Abandoned Ship',
  size: { w: WIDTH, h: 720 },
  spawn: { x: 120, y: 400 },
  hologramSlots: 2,
  recordingCapMs: 5000,

  rooms: [
    {
      id: 'room-131',
      name: 'Power Routing',
      rect: { x: 0, y: 0, w: 1280, h: 720 },
      entry: { x: 120, y: 400 },
    },
    {
      id: 'room-132',
      name: 'Containment',
      rect: { x: 1280, y: 0, w: 1280, h: 720 },
      entry: { x: 1340, y: 520 },
    },
    {
      id: 'room-133',
      name: 'Vault',
      rect: { x: 2560, y: 0, w: 1280, h: 720 },
      entry: { x: 2620, y: 520 },
    },
  ],

  walls: [
    ...shell(WIDTH),
    ...doorwayWall(1240),
    // Airlock bulkheads between room 132 and room 133.
    ...doorwayWall(2000),
    ...doorwayWall(2200),
    // Vault door.
    ...doorwayWall(3400),
  ],

  doors: [
    doorAt('door131', 1240, 'door131', 'Blast door'),
    doorAt('door132a', 2000, 'release132', 'Airlock inner'),
    doorAt('door132b', 2200, 'unused132', 'Airlock outer'),
    doorAt('door133', 3400, 'vault133', 'Vault door'),
  ],

  plates: [
    {
      id: 'plate131',
      rect: { x: 560, y: 480, w: 140, h: 110 },
      channel: 'stand131',
      label: 'Floor plate',
      accepts: 'player',
    },
    {
      id: 'plate132',
      rect: { x: 2080, y: 480, w: 90, h: 90 },
      channel: 'rel132',
      label: 'Emergency release',
    },
    {
      // A pressure mat across the deck: the honest record of "got through".
      id: 'plate132cross',
      rect: { x: 2340, y: 100, w: 50, h: 520 },
      channel: 'crossed132',
      label: 'Deck threshold',
    },
    {
      id: 'plate133a',
      rect: { x: 2700, y: 480, w: 120, h: 100 },
      channel: 'mem133a',
      label: 'Memory plate',
      accepts: 'hologram',
    },
    {
      id: 'plate133c',
      rect: { x: 2925, y: 480, w: 120, h: 100 },
      channel: 'body133',
      label: 'Crew plate',
      accepts: 'player',
    },
    {
      id: 'plate133b',
      rect: { x: 3150, y: 480, w: 120, h: 100 },
      channel: 'mem133b',
      label: 'Memory plate',
      accepts: 'hologram',
    },
  ],

  machines: [
    {
      type: 'console',
      id: 'con131a',
      rect: { x: 200, y: 300, w: 80, h: 80 },
      channel: 'pow131a',
      label: 'Feed A',
      verb: 'Hold',
    },
    {
      type: 'console',
      id: 'con131b',
      rect: { x: 900, y: 300, w: 80, h: 80 },
      channel: 'pow131b',
      label: 'Feed B',
      verb: 'Hold',
    },
    {
      type: 'cycle',
      id: 'cyc132',
      rect: { x: 1500, y: 400, w: 72, h: 72 },
      doors: ['door132a', 'door132b'],
      label: 'Airlock cycle',
      verb: 'Turn',
    },
    // Engineering 3 (Repair) route past the blast door. No copy needed.
    {
      type: 'console',
      id: 'con131r',
      rect: { x: 1150, y: 300, w: 64, h: 64 },
      channel: 'pow131c',
      label: 'Bypass trunk',
      verb: 'Hold',
      broken: true,
    },
    // The hidden reboot. It needs the rare tool, the lantern core, the phrase,
    // and all three code fragments. Then it needs the two memory plates to stay
    // lit for four seconds: the crew has to be held while it moves.
    {
      type: 'reboot',
      id: 'reb133',
      rect: { x: 3440, y: 300, w: 64, h: 64 },
      channel: 'reboot133',
      label: 'Reboot console',
      verb: 'Reboot',
      requiresTool: 'resonance-spanner',
      requiresFlag: 'reboot-code',
      requiresTools: ['lantern-core'],
      needsSignals: ['mem133a', 'mem133b'],
      holdMs: 4000,
    },
    // The other choice. Cheap, fast, and clear about its price.
    {
      type: 'switch',
      id: 'reb134',
      rect: { x: 3660, y: 300, w: 72, h: 72 },
      channel: 'escape134',
      label: 'Energy redirect',
      verb: 'Divert',
      endsGame: 'escape',
      confirm: 'cut the crew loose',
    },
  ],

  gates: [
    { id: 'gate131', op: 'and', inputs: ['pow131a', 'pow131b', 'stand131'], output: 'all131' },
    { id: 'gate131alt', op: 'or', inputs: ['all131', 'pow131c'], output: 'open131' },
    { id: 'latchg131', op: 'latch', inputs: ['open131'], output: 'door131' },
    { id: 'latchg132', op: 'latch', inputs: ['rel132'], output: 'release132' },
    { id: 'gate133', op: 'and', inputs: ['mem133a', 'mem133b', 'body133'], output: 'all133' },
    { id: 'latchg133', op: 'latch', inputs: ['all133'], output: 'vault133' },
  ],

  latches: [],

  // Two crew recordings and the captain. Sol and Nao talk about their own work,
  // then about the store, and the loop shows its seams as they go.
  npcs: [
    {
      id: 'captain',
      name: 'Captain Iri',
      role: 'recording',
      x: 2640,
      y: 190,
      hologram: true,
      color: 0x6fe3ff,
      greeting: 'You are standing in my last afternoon. Ask me what you need before it loops again.',
      topics: [
        {
          id: 'hello',
          label: 'Ask who she is',
          text: 'Iri. Captain of the Halcyon. I flew her nineteen years, then kept her forty more, in here. This is the last of me that still speaks.',
        },
        {
          id: 'procedure',
          label: 'Ask about the reboot',
          text: 'The reboot is not a switch. Hold the vault open, speak the phrase, and give the crew somewhere to go. A box. Something with a battery and a door.',
          requires: { attr: 'communication', rank: 2 },
          grants: { xp: 30, flag: 'reboot-code' },
        },
        {
          id: 'spanner',
          label: 'Ask for the spanner',
          text: 'You left yours in the town? Take mine. I have no hands to miss it.',
          requires: { attr: 'communication', rank: 3 },
          grants: { tool: 'resonance-spanner', xp: 20 },
          once: true,
        },
        {
          id: 'truth',
          label: 'Ask what happened here',
          text: 'We did not crash. The drive failed. The air was going, so we held ourselves in the deep store and waited for a rescue. That was forty years ago. You came. Late, and in the wrong ship. But you came.',
          requires: { flag: 'reboot-code' },
          grants: { xp: 40, clue: 'crew-truth' },
        },
        {
          id: 'warning',
          label: 'Ask what can go wrong',
          text: 'Do the transfer with the whole code. A partial one gives you a voice that answers wrong. You will hear it. You will not be able to fix it.',
          requires: { flag: 'code-fragment-3' },
          grants: { clue: 'transfer-risk' },
          once: true,
        },
        {
          id: 'charge',
          label: 'Ask what the cell can do',
          text: 'One charge left in the cell. It can push the Halcyon home, or it can keep the crew. I will not choose for you. I have had forty years of choosing.',
          requires: { flag: 'objective:p132' },
          grants: { clue: 'one-charge' },
          once: true,
        },
        {
          id: 'pod',
          label: 'Tell her about your pod',
          text: "Sol's relay caught it. Of course it did. He said a courier would come. He was right, and he never got to be smug about it.",
          requires: { flag: 'clue:relay' },
          grants: { clue: 'waiting' },
          once: true,
        },
      ],
    },
    {
      id: 'sol-log',
      name: 'Sol',
      role: 'recording · engineer',
      x: 700,
      y: 190,
      hologram: true,
      color: 0x8fe3b0,
      greeting: '—hold the feed, do not let the deck breathe. Sorry. Busy afternoon.',
      topics: [
        {
          id: 'listen',
          label: 'Listen to the log',
          text: 'Sol. Engineer. If the blast door is shut, the Halcyon still thinks she is in a jump. She is not. She is in a field on Vesper, with two moons and very good lamps.',
          grants: { clue: 'sol-ship', xp: 10 },
          once: true,
        },
        {
          id: 'lamp',
          label: 'Mention the lane lamp',
          text: 'You met my lamp. Small world. I kept the lane lit because Lamplight needed it. Then I kept myself lit because the crew needed it. Same job, really.',
          requires: { flag: 'clue:sol-lamp' },
          grants: { clue: 'sol-copy', xp: 10 },
          once: true,
        },
      ],
    },
    {
      id: 'nao-log',
      name: 'Nao',
      role: 'recording · medic',
      x: 1400,
      y: 200,
      hologram: true,
      color: 0xd8a8c8,
      greeting: 'Mind the cycle. It bites.',
      topics: [
        {
          id: 'listen',
          label: 'Listen to the log',
          text: 'The containment deck is where we kept the deep store. After the drive failed it was the only room with heat. After that it was the only room with any of us in it.',
          grants: { clue: 'nao-store', xp: 10 },
          once: true,
        },
        {
          id: 'warm',
          label: 'Ask if she is all right',
          text: 'That is a kind question to ask a light. Yes. I am warm enough. Forty years of one afternoon and nobody to check on. Stay a moment. It helps.',
          requires: { flag: 'clue:nao-store' },
          grants: { clue: 'crew-truth', xp: 10 },
          once: true,
        },
      ],
    },
  ],

  objectives: [
    { id: 'p131', text: 'Blast door opened', signal: 'door131', xp: 60 },
    {
      id: 'p132',
      text: 'Containment crossed — the lantern core is yours',
      signal: 'crossed132',
      xp: 60,
      tool: 'lantern-core',
      // The third piece of the reboot code, held in containment.
      flags: ['code-fragment-3'],
    },
    { id: 'p133', text: 'Vault opened', signal: 'vault133', xp: 100 },
    // Paid only for the true ending. Leaving is not a reboot.
    { id: 'reboot', text: 'The crew is carried out', signal: 'flag:ending:preserve', xp: 100 },
  ],

  // The crew's voices answer the player's progress. Each one is a single line,
  // and each one is a little too knowing.
  beats: [
    {
      id: 'b131',
      when: 'door131',
      speaker: 'SOL',
      lines: ['Feed C is a liar. Hold A and B. — S.'],
    },
    {
      id: 'b132',
      when: 'crossed132',
      speaker: 'NAO',
      lines: ['You crossed. Good. Do not look in the store yet.'],
    },
    {
      id: 'b133',
      when: 'vault133',
      speaker: 'IRI',
      lines: [
        'Vault open. The store is not a recording. It is the crew. Choose with your eyes open.',
      ],
    },
  ],

  signs: [
    signAt(0, 'POWER ROUTING', ['The Halcyon has three feeds. One door.', 'Two consoles, one floor plate.']),
    signAt(1, 'CONTAINMENT', ['Inner, then outer.', 'This deck cuts your recording short.', 'Deep store: one charge. Handle with care.']),
    signAt(2, 'VAULT', [
      'The crew opened this with three of them.',
      'Two memories and a body.',
      'Reboot: spanner, lantern, phrase, code. Hold the two memory plates.',
    ]),
  ],

  exit: { rect: { x: 3520, y: 260, w: 120, h: 200 }, label: 'The ship, and the choice' },
};
