# Holo Deck — Prototype Slice

Deep-space puzzle RPG, 2027 TSA Video Game Design entry.
Repo: https://github.com/lobstahlololo/TSA
Look: a spacecraft interior seen from above — riveted floor plates, a lit walkway
between the doors, bulkheads, cable runs, crates and coolant tanks — with 16 × 24
pixel sprites drawn at 2×. The interface is the same world: deep navy cards with cut
corners, one cyan edge, segmented bars, a frame of corner brackets, and one lit button
(`ART_DIRECTION.md`).
This repository holds a **complete five-deck playable slice**: recording, replay, sixteen
puzzles, the relay ridge, the alien town, the ferry dock, the abandoned ship, a
three-attribute progression layer, the captain's crew recordings, and two endings.
Decks in order: 1 Crash Site, 2 Relay Ridge, 3 Alien Town, 4 Ferry Dock, 5 Abandoned Ship.
Story and clues: `STORY.md`. Progression: `PROGRESSION.md`.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

The game opens on a title screen: the premise, the controls, and one key to begin.
Press E, Enter or Space to start. Add `?play=1` to the address to skip the title and
load level 1 directly; the browser QA scripts use that.

Other commands:

```bash
npm run typecheck  # TypeScript only
npm test           # 131 unit tests, no browser needed
npm run build      # type check, then production build into dist/
npm run qa         # real Chrome playthrough of level 1 with screenshots (needs the dev server)
npm run qa:levels  # loads all five decks in Chrome and screenshots each
npm run qa:rpg     # dialogue and character sheet checks in Chrome (needs the dev server)
npm run qa:story   # title screen, both endings, quit to title, clues, a story beat in Chrome
npm run qa:save    # save, reload, continue, new run, and a damaged file in Chrome
```

## Controls

| Action | Keys |
| --- | --- |
| Begin (title screen) | E, Enter or Space |
| Continue a saved game | E or Enter on the title screen |
| Start a new run | N on the title screen |
| Move | WASD or arrow keys |
| Interact / hold | E |
| Start or stop recording | R |
| Deploy, or restart, the hologram | Q |
| Dismiss the hologram | F |
| Reset the deck | T |
| Character sheet | C |
| Talk to a person | E |
| Choose a reply | 1–8 |
| Pause | Esc |
| Return to title | Q, while paused |
| Save | automatic, on entering a room |

Keys are data. Change them in `src/data/keymap.ts`, and a remap screen later needs no code changes.

## Save

One slot, held in the browser (`localStorage`). The game saves when you enter a room,
and when you quit from the pause screen. A save holds your character, your tools, your
flags, your clues, the deck, and the room. It does not hold puzzle state: a resumed room
always starts fresh, so a door can never be stuck half open.

The title screen offers continue when a save exists, and `N` starts over. A damaged or
out-of-date save is refused with a plain message on the title screen, then dropped. One
ending ends the run and clears the save.

## The three test puzzles

1. **Hold Test** — a plate holds a door open only while a body stands on it. Record yourself standing on it, then walk through.
2. **Pulse Test** — the relay fires on a press, not on contact. Hold the power console while the recording trips the relay.
3. **Airlock Test** — one lever cycles two doors. Your recording is the schedule; be in the right place at the right time.

## How the hologram works

A recording stores your pose once per simulation tick, plus every press you made on a machine.
Playback reads that data as a function of time. A hologram is not a re-simulated body that could drift;
it is a performance that is read back exactly.

Two rules keep it fair:

- A hologram presses **plates** by standing on them (contact), and uses **machines** only through recorded presses.
  Walking past a switch does nothing, so a replay cannot fire unrelated objects.
- A hologram is a projection. It passes through walls, doors, and you. It cannot trap you, and it cannot be trapped.

## Where things live

See `ARCHITECTURE.md` §4 for the full tree. The rule to remember: game rules live in `src/core/`
and never import Phaser, so all of them are testable in Node.

## Story (spoilers)

You are a courier carrying forty doses of fever serum to Ansel Station. Your pod comes
down on Vesper, on top of the old launch of the Halcyon, an Earth ship whose drive
failed forty years ago. The launch holds Sol's camera and three plates that open the
ship. The town's ridge mast caught your pod. The Halcyon's crew are not recordings:
they are the crew, held in a deep store, repeating one afternoon. One charge remains.
It can push the ship home, or keep the crew.

Two endings, both chosen at the vault on the last deck. The ending screen offers `R` for a
new run at level 1, or `ESC` to return to the title screen.

- **The Fast Way Home** (bad): redirect the energy to the drive. The store goes dark.
- **The Lantern** (true): spanner, lantern core, phrase, and three code fragments;
  then hold two memory plates with holograms for four seconds. The crew leaves in
  your pack.

The clue that would set up the optional false ending is written into Iri's dialogue,
but that ending is deliberately **not implemented**. Full narrative bible and the
foreshadowing rules: `STORY.md`.

## Progression

Three attributes — Holography, Engineering, Communication — reach rank 3. Each rank
adds a route through a puzzle, never a key to a door. Experience comes from puzzles and
quests only; credits come from the same place and buy optional tools. The alien town has
four people to talk to, and the rare spanner plus the reboot code are quest rewards, so no
build and no purchase can block the story. See `PROGRESSION.md`.

## Status

Working and verified: the tile map for all three deck themes, the title screen, the one-slot save with continue, recording, replay, sixteen solvable puzzles
across five decks, level chaining, pause, reset, the progression layer, the four-person town, the ferry pilot, two crew logs outside the ship, crew logs,
seventeen clues, the character sheet, both endings, the ending screen, quit to title, and restart, 132 unit tests,
five browser QA scripts, and the production build.
Not started: audio, the optional false ending, and a human playtest.
