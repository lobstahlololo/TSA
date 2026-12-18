/**
 * story.ts — the written narrative: clues, endings, and their text.
 * Owns: player-facing story text. No rules, no Phaser, no scene code.
 * Does not own: where a clue is found (level files) or what it unlocks (core/story.ts).
 *
 * The plot in one paragraph: a courier pod (the Kestrel) came down on the ridge
 * world Vesper, on top of the Halcyon's old launch. The Halcyon is an Earth
 * survey ship whose drive failed forty years ago. Its crew of three (Iri, Sol,
 * Nao) held themselves in the deep store to wait for a rescue that never came.
 * The launch holds Sol's camera and three plates that open the ship. The player
 * climbs the ridge, crosses the town of Lamplight, takes the dusk ferry, and
 * reaches the vault, where one charge can push the Halcyon home or carry the
 * crew out in the lantern core. Full canon: STORY.md.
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
  {
    id: 'home',
    title: 'The pod log',
    note: 'Forty doses of fever serum for Ansel Station. The box is intact. You still want to go home.',
  },
  {
    id: 'ridge-log',
    title: 'The listening post',
    note: 'Sol built the ridge mast to hear a courier pod. It waited forty years for one. It heard yours.',
  },
  {
    id: 'gangway',
    title: 'The dock gantry',
    note: "Lamplight built its dock around the Halcyon's gantry. The crew walked down it first, to trade for seeds.",
  },
  {
    id: 'sol-loop',
    title: "Sol's loop",
    note: 'A recording left for whoever found the launch. It knows the camera, and it knows you.',
  },
  {
    id: 'sol-copy',
    title: 'What a copy is',
    note: 'Sol told you not to think about it. He was thinking about it.',
  },
  {
    id: 'nao-glass',
    title: 'Nao at the glass',
    note: 'Two plates, two copies. Not brave. She had done it before.',
  },
  {
    id: 'ferry',
    title: 'The dusk ferry',
    note: 'One seat, no hurry, across the sound to the Halcyon. Slower than a ship.',
  },
  {
    id: 'sol-lamp',
    title: "Sol's lamp",
    note: 'Lamplight keeps the lane lit because Sol asked, even when nobody walks it.',
  },
  {
    id: 'relay',
    title: 'The relay that heard you',
    note: "Sol's ridge mast caught your pod. His hands are why you are alive.",
  },
  {
    id: 'crew-loop',
    title: 'The same afternoon',
    note: 'The lights repeat one afternoon. A recording would wear out.',
  },
  {
    id: 'no-recordings',
    title: 'The word they never used',
    note: "Forty years of the crew's words. They said 'kept', never 'recording'.",
  },
  {
    id: 'waiting',
    title: 'A pilot, expected',
    note: 'Iri has been waiting for a pilot since before you launched.',
  },
  {
    id: 'sol-ship',
    title: 'Sol on the jump',
    note: 'The Halcyon thinks she is still in a jump. She is in a field on Vesper, with good lamps.',
  },
  {
    id: 'nao-store',
    title: 'Nao and the store',
    note: 'The deep store kept the crew for forty years, in one afternoon. She asked if you are warm.',
  },
  {
    id: 'crew-truth',
    title: 'What the lights are',
    note: 'Not messages. The crew, held in the deep store through the same afternoon.',
  },
  {
    id: 'transfer-risk',
    title: 'The wrong transfer',
    note: 'A partial code gives you a voice that answers wrong.',
  },
  {
    id: 'one-charge',
    title: 'One charge',
    note: 'The cell can push the Halcyon home or keep the crew. Not both.',
  },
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
      "You give the Halcyon's last charge to her drive. The cell empties in one long breath.",
      'The corridor lights go out a row at a time. The voices stop in the middle of a word.',
      'You launch at dawn. The launch wreck is empty behind you. Lamplight keeps its lamps lit for a ship that will not come back.',
      'The relay answers on the third day. Ansel Station in nine weeks. Forty doses of serum, cold in their box. The seat beside you stays empty.',
    ],
    extras: [
      { clue: 'crew-truth', lines: ['You knew what they were. That is the part you keep.'] },
      { clue: 'nao-store', lines: ['Somewhere behind you, a quiet room holds forty years of one afternoon.'] },
      { clue: 'ferry', lines: ['At dusk, Bryn waits on the dock with one seat and no passenger.'] },
    ],
  },
  preserve: {
    id: 'preserve',
    title: 'THE LANTERN',
    kicker: 'ENDING 2 OF 2',
    lines: [
      'You hold the vault, speak the phrase, and open the little box.',
      'The deep store lets go of the Halcyon one thread at a time. Sol arrives mid-sentence. Nao arrives asking if you are warm. Iri arrives last, because she always checks the door.',
      'The ship goes dark. The lantern in your pack does not.',
      "Bryn's ferry leaves at dusk. Four passengers, one seat, and a long argument about who sits where. The medicine box rides between Sol's feet.",
      'At the far shore they send the call up the ridge mast. The answer comes on the third day, slower this way. Nobody in the lantern minds.',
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
      {
        clue: 'waiting',
        lines: [
          'Iri says she waited forty years for a pilot. She did not say the pilot would be a courier in a broken pod.',
        ],
      },
      {
        clue: 'one-charge',
        lines: ['On the dock, Iri sets the empty cell down. Her ship is dark. Nobody in the lantern minds.'],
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
