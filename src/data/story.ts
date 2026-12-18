/**
 * story.ts — the written narrative: clues, endings, and their text.
 * Owns: player-facing story text. No rules, no Phaser, no scene code.
 * Does not own: where a clue is found (level files) or what it unlocks (core/story.ts).
 *
 * Adding a clue: add it here, then grant `clue: <id>` from an NpcTopic.
 * Adding an ending: add it to core/story.ts first, then write its text here.
 */

import type { EndingId } from '../core/story';
import { hasClue } from '../core/story';
import type { PlayerProfile } from '../core/profile';

export interface ClueDef {
  id: string;
  /** Short title for the character sheet. */
  title: string;
  /** One line of what the player understood. */
  note: string;
}

/** The discoverable record. Order here is the order shown in the sheet. */
export const CLUES: readonly ClueDef[] = [
  { id: 'home', title: 'The pod log', note: 'The package goes to Ansel Station. You would like to go home.' },
  { id: 'ridge-log', title: 'The listening post', note: 'Sol built the ridge mast to hear a courier pod. It waited forty years for one.' },
  { id: 'gangway', title: 'The dock gantry', note: "The ferry dock was built around the ship's old gantry. The crew came through it first." },
  { id: 'sol-loop', title: "Sol's loop", note: 'A recording left for "the new one". It knows too much.' },
  { id: 'sol-copy', title: 'What a copy is', note: 'Sol told you not to think about it. He was thinking about it.' },
  { id: 'nao-glass', title: 'Nao at the glass', note: 'Two bodies, not brave. She had done this before.' },
  { id: 'ferry', title: 'The dusk ferry', note: 'One seat, no hurry. Slower than a ship.' },
  { id: 'sol-lamp', title: "Sol's lamp", note: 'The town keeps the lane lit for nobody in particular.' },
  { id: 'relay', title: 'The relay that heard you', note: "Sol's relay caught your pod. His hands are why you are alive." },
  { id: 'crew-loop', title: 'The same afternoon', note: 'The lights repeat one afternoon. A recording would wear out.' },
  { id: 'no-recordings', title: 'The word they never used', note: "Forty years of the crew's words. They said 'kept'." },
  { id: 'waiting', title: 'A pilot, expected', note: 'Iri has been waiting for a pilot since before you launched.' },
  { id: 'sol-ship', title: 'Sol on the jump', note: 'The ship thinks it is still jumping. It is on a world with good lamps.' },
  { id: 'nao-store', title: 'Nao and the store', note: "Forty years of them, in a seed tin. 'You came.'" },
  { id: 'crew-truth', title: 'What the lights are', note: 'Not messages. The crew, held in the same afternoon.' },
  { id: 'transfer-risk', title: 'The wrong transfer', note: 'A partial code gives you a voice that answers wrong.' },
  { id: 'one-charge', title: 'One charge', note: 'The cell can push a ship or keep a crew. Not both.' },
];

const CLUE_BY_ID = new Map(CLUES.map((clue) => [clue.id, clue]));

export function clueById(id: string): ClueDef | undefined {
  return CLUE_BY_ID.get(id);
}

/** Clues the player has found, in catalogue order. */
export function discoveredClues(profile: PlayerProfile): ClueDef[] {
  return CLUES.filter((clue) => hasClue(profile, clue.id));
}

export interface ClueExtra {
  clue: string;
  lines: string[];
}

export interface EndingDef {
  id: EndingId;
  /** Large title on the ending screen. */
  title: string;
  /** Small line above the title. */
  kicker: string;
  lines: string[];
  /** Extra lines, added when a clue was found. Discovery changes the ending. */
  extras?: ClueExtra[];
}

export const ENDINGS: Record<EndingId, EndingDef> = {
  escape: {
    id: 'escape',
    title: 'THE FAST WAY HOME',
    kicker: 'ENDING 1 OF 2',
    lines: [
      'The cell empties into the drive.',
      'The corridor lights go out one row at a time. The voices stop in the middle of a word.',
      'You launch at dawn. Behind you, the town keeps its lamps lit for a ship that will not come back.',
      'The relay answers on the third day. Home in nine weeks. The seat beside you stays empty.',
    ],
    extras: [
      { clue: 'crew-truth', lines: ['You knew what they were. That is the part you keep.'] },
      { clue: 'nao-store', lines: ['Somewhere behind you, a seed tin holds forty years of quiet.'] },
    ],
  },
  preserve: {
    id: 'preserve',
    title: 'THE LANTERN',
    kicker: 'ENDING 2 OF 2',
    lines: [
      'You hold the vault, speak the phrase, and open the little box.',
      'The store lets go of the ship one thread at a time. Sol arrives mid-sentence. Nao arrives asking if you are warm. Iri arrives last, because she always checks the door.',
      'The ship goes dark. The lantern in your pack does not.',
      'The ferry leaves at dusk. Four passengers, one seat, and a long argument about who sits where.',
      'Home is slower this way. Nobody in the lantern minds.',
    ],
    extras: [
      {
        clue: 'relay',
        lines: [
          'Sol says the relay was the best thing he built. You tell him it caught you. He is quiet for a while.',
        ],
      },
      {
        clue: 'no-recordings',
        lines: [
          'You tell Iri what Ulla noticed. Iri laughs, once, and says: "We were never good at that word."',
        ],
      },
    ],
  },
};

/** The ending screen text, with the lines the player's discoveries added. */
export function endingText(
  profile: PlayerProfile,
  id: EndingId,
): { title: string; kicker: string; lines: string[] } {
  const ending = ENDINGS[id];
  const extra = (ending.extras ?? [])
    .filter((item) => hasClue(profile, item.clue))
    .flatMap((item) => item.lines);
  return { title: ending.title, kicker: ending.kicker, lines: [...ending.lines, ...extra] };
}
