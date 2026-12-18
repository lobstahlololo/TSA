# GAME_DESIGN.md

> **Status: INCOMPLETE — source document missing.**
> The team brief describes the game. The full game design document was not attached and is not in this repository.
> Only sections marked **(canon)** are approved. Everything under "Open questions" needs a team decision.
> Do not treat this file as the design source of truth until the team supplies the design document.

## 1. Elevator pitch

A deep-space puzzle RPG. The player crashes on an alien planet, finds an abandoned Earth ship, and gains a camera that turns their own past actions into interactive holograms. The mechanic becomes the tool for every puzzle and, in the end, the reason the choice matters.

## 2. Pillars **(canon)**

1. **Holograms are the mechanic.** The camera is not a key. It is the verb. Every major puzzle changes how the player thinks about recording and replaying themselves.
2. **Puzzles, not combat.** Progress comes from understanding a space, not from defeating an enemy.
3. **Growth is mechanical.** Character statistics and abilities change what the player can do, not just numbers on a screen.
4. **A choice with weight.** The ending asks the player what a copy of a mind is worth.

## 3. Story beats **(canon, high level only)**

| Beat | Content |
| --- | --- |
| Opening | Crash landing on an alien planet. |
| Discovery | Abandoned Earth spaceship. |
| Power | Obtain the recording camera. |
| Middle | Alien town. Puzzles. Ability growth. |
| Goal | Repair the abandoned ship. |
| Twist | The previous crew's holograms contain their actual consciousnesses. |
| Ending A | Escape alone. |
| Ending B | Find a way to save the holograms. |

**Implemented in the slice:** the world is Vesper and the town is Lamplight; the
Earth ship is the Halcyon, whose launch lies wrecked on the crash site; the crew
are Captain Iri, Sol, and Nao; the town is Mora, Odd, Ulla, Vex, and Bryn the
ferry pilot; the endings are "The Fast Way Home" and "The Lantern". Detailed
scenes, clues, voices, and the foreshadowing rules are in `STORY.md`, which the
team should review and approve. A third "false" ending is written for but
deliberately not implemented (`STORY.md` §8.3).

Supporting systems spec (loop, controls, stats, puzzle primitives): `GAMEPLAY_SYSTEMS.md`. That file proposes mechanics but cannot define story. Anything there that touches canon needs a team vote.

## 4. Player systems **(canon goals, unapproved details)**

- Statistics: TBD. The brief requires "meaningful RPG character statistics".
- Abilities: TBD. Must gate and unlock puzzle solutions.
- Experience: TBD. Must come from puzzle and exploration progress, since combat is not a pillar.
- Dialogue: TBD. Must branch, and must carry the story.
- Inventory: TBD.

## 5. Level plan **(canon count)**

Three polished playable levels.
1. Crash site and planet surface.
2. Alien town.
3. The abandoned ship, the repair, the choice.

Content per level: **TBD by team.**

**Note added 2026-12-17:** at the team's request, two short bridge decks were
added between those three: Relay Ridge (deck 2) and Ferry Dock (deck 4). The
game now chains five decks. This is recorded here for team review; the canon
count above is unchanged until the team says otherwise.

## 6. Endings **(canon: at least two)**

- Ending A: escape alone. Built as "The Fast Way Home": the energy goes to the
  drive and the store is deactivated. Two presses, with the cost stated first.
- Ending B: save the holograms. Built as "The Lantern": the spanner, the lantern
  core, the phrase, three code fragments, and a four-second hold on two memory
  plates. The crew leaves in a portable store.
- Additional endings: an optional false ending is **not implemented** until the
  two primary endings are complete and approved. Its setup clue is in the game.

## 7. Content rating **(canon)**

E for Everyone. No gore, no profanity, no sexual content, no drug or alcohol references. Peril is implied, not shown.

## 8. Open questions for the team

1. **Design document:** attach or commit the real file. It is the primary source of truth and it is missing.
2. Hologram rules: how many can exist at once? Do they collide with the player and each other? Do they expire?
3. Do holograms speak? If yes, the twist needs setup in dialogue, and the recorder becomes a story device from the first use.
4. Fail states: does the player die, or is failure only a reset of a puzzle?
5. Camera: fixed, following, or parallax? This drives the art budget.
6. Statistics: which numbers, and what puzzle behaviour does each one change?
7. Level 3 length and shape: is the finale a puzzle, a dialogue choice, or both?
8. Target session length for the judge build.
