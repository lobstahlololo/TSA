# TEST_PLAN.md

> **Status: M1, the sixteen puzzles, the progression layer, the story with both endings, the title screen, and the save system implemented.**
> 131 unit tests and 163 browser checks exist and pass. Numbers below are from runs in this repository, not estimates.

## 1. Test levels

| Level | Tool | Count | Covers |
| --- | --- | --- | --- |
| Type check | `tsc --noEmit` | — | Types, data shapes, level wiring |
| Unit | `vitest run` (Node, no browser) | 131 | Geometry, stepper, recording sampling, sprite grid guards, level validation and the deck chain, all sim rules, solvability of all sixteen puzzles, every rank effect, five full-story builds across all five decks, both endings and every ending condition, the save file and its refusals |
| Production build | `vite build` | — | Bundle builds from static files |
| Browser playthrough | `node scripts/qa-playthrough.mjs` | 41 checks | Real keys, real rendering, the four Crash Site puzzles, the level change to Relay Ridge, pause, reset, console errors |
| Browser level load | `node scripts/qa-levels.mjs` | 33 checks | Each of the five decks loads, runs, spawns, has the right camera slots, and frames its world without errors |
| Browser progression | `node scripts/qa-rpg.mjs` | 22 checks | The town renders with four NPCs, dialogue opens, replies, and closes, the character sheet opens, spends a point, and hands control back |
| Browser story | `node scripts/qa-story.mjs` | 39 checks | The title screen draws and starts a run, the true and bad endings fire and draw, the restart works, quit to title works, the clue sheet and code count show, a story beat reaches the HUD |
| Browser save | `node scripts/qa-save.mjs` | 28 checks | A room entry writes the slot, a reload offers continue, the deck and character come back, a new run replaces the slot, an ending clears it, and a damaged file is refused then dropped |

No test exists just to raise a number. Each one below protects a specific failure.

## 2. Unit tests (132)

| File | Tests | Protects against |
| --- | --- | --- |
| `test/geometry.test.ts` | 4 | Tunnelling through walls, corner slips, wrong reach measurement |
| `test/stepper.test.ts` | 4 | Low frame rate changing game speed; a slow frame causing a spiral; drift when frames are split differently |
| `test/recording.test.ts` | 7 | Sampling drift, loop-point errors, one-shot clamping, empty recordings |
| `test/actors.test.ts` | 7 | A sprite grid with a short row or an unknown pixel role; a walk frame that drifts above the waist |
| `test/level.test.ts` | 8 | A level with dead wiring, duplicate ids, a spawn inside a wall; a broken deck chain |
| `test/sim.test.ts` | 21 | Recording rules, hologram rules, reset, level reload, determinism, the legacy test deck |
| `test/puzzles.test.ts` | 31 | Every designed puzzle: one intended solution, plus the shortcut that must fail |
| `test/progression.test.ts` | 16 | XP and points, every rank effect against the real sim, the shop, dialogue locks, a reset paying twice |
| `test/builds.test.ts` | 6 | The story staying completable with five builds, to the true ending, and the town paying enough without grinding |
| `test/story.test.ts` | 15 | Clue grants and branch tracking, dialogue length limits, beat timing, ending conditions, the two-press bad ending, the true ending and its stall, ending text variants |
| `test/save.test.ts` | 10 | A save losing or inventing character data, a wrong version, a missing deck, a damaged file, and a save that cannot reach the true ending after a load |
| `test/boundary.test.ts` | 3 | Game rules leaking into Phaser code or scenes |

The tests worth reading:

1. **`replays the same performance on every loop and every run`** — records a route, deploys, and compares 300 sampled ghost positions across two independent runs. This is the determinism guarantee.
2. **`only fires the machine that was recorded, not a neighbour`** — a recording that presses the relay must never advance the airlock cycle.
3. **`does not let a hologram fire a switch it merely walked past`** — proves contact and press are separate rules.
4. **`never traps the player: the emergency release latches the inner door`** — the worst case for a soft-lock.
5. **`resets ... and keeps the stored recording`** — a reset must not cost the player their setup work.
6. **`p113 Signature Hall needs a hologram, not a body`** — proves the plate filter is the puzzle, not scenery.
7. **`p123 Archive: A then B then C opens it, and C early does not`** — proves order is enforced, not just the set of presses.
8. **`p121: pressing it yourself cannot reach the gate in time`** — proves the timer window is real and that the copy is required.
9. **`rank 3 repairs the bypass trunk and skips the whole three-feed plan`** — proves an attribute changes the route, not a number.
10. **`reaches the reboot with no ranks spent`** — the anti-lockout guarantee, walked end to end on the real levels, all the way to the true ending.
11. **`one press only arms it`** and **`the second press ends the story`** — the bad ending is a choice, not a slip of the thumb.
12. **`needs the memory plates held for the whole reboot`** — the final puzzle is real: the code alone does not save the crew.
13. **`adds a line when the run discovered the matching clue`** — a clue changes the ending's text, never its availability.
14. **`stores a copy, so later play cannot rewrite a saved file`** — the save is a snapshot, not a live reference.
15. **`cleans bad numbers and false flags instead of trusting them`** — stored text is untrusted input.
16. **`keeps a full run able to reach the true ending after a load`** — the save cannot quietly cost a player the ending.

## 3. Browser playthrough (`npm run qa`)

Drives Chrome with real key events and asserts against live game state. Screenshots land in `qa/`.

Checks include: the level loads, the hatch lever, a copy holding a plate, a hologram-only plate refusing the player, the twin lock, the exit, the automatic change to deck 2 (Relay Ridge) with one camera slot, pause freezing the tick count, resume, reset clearing copies while keeping the recording, and zero console or page errors.

Why this exists: the unit tests stepped the sim directly. The playthrough found two things the unit tests could not — the dropped-key bug (see `ARCHITECTURE.md` §5.4) and a missing favicon request that logged a console error.

## 4. Not covered yet

- No human playtest of the progression curve. Whether four points feel like a choice is a design judgement, not a test.
- No test forces storage to refuse a write (private mode, full store). The code is guarded, and a refused write is reported as `false`, but that path is unexercised.
- No save test covers resuming mid-room: the design resumes each room at its entrance, so nothing is lost, but a player does lose their exact position.
- No accessibility test; nothing to test yet.
- No performance measurement on low-end hardware. The frame budget is claimed, not measured.
- Decks 2 to 5 are still not walked end to end with real keys. `qa-levels` loads each deck and `qa-story` moves the player to the vault and to the ending consoles; the routes through the new decks and the ship are proven by unit tests and five full-story builds, not by a browser walk.
- The sixteen puzzles are proven solvable by scripted input. That is not the same as a human finding them fair; a playtest is still needed.
- No test for the optional false ending, because it is deliberately not implemented (`STORY.md` §8.3).
- No test that the writing lands. Whether the twist is earned is a human read, not an assertion.

## 5. Evidence rules

- No claim that a test passed unless the command ran and the output was seen.
- No claim that a screen looks right without a screenshot or a human viewing it.
- When a test fails, fix the cause. Two stepper tests failed on the first run; the arithmetic in the tests was wrong, and the expectations were corrected to the real, documented behaviour rather than the code being bent to fit the test.
