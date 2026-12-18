# DEVELOPMENT_PLAN.md

> **Status: M0, M1, M3 (slice scope), M4 (slice scope), M5–M7 are built, plus two extra decks (Relay Ridge, Ferry Dock) added at the team's request on 2026-12-17.**
> The design document is still missing, so content estimates stay open.
> Evidence is in `TEST_PLAN.md`, `STORY.md`, and `qa/` (screenshots).

## 1. The smallest slice that proves the identity

**M1 "The Camera Room".** One grey-box screen, no art, no story:
1. A plate on the floor, a door across the room, a 10 s limit on recording.
2. The player records: walk to the plate, stand on it.
3. The ghost replays and holds the plate. The player walks through the door.
4. Second beat: a crate that only a real body can lift. The ghost stands on the plate, the player carries the crate through.

That is 60–90 seconds of play. It contains every idea the game sells: record, replay, split attention, copy versus original. If this room is not fun, no amount of story will save the game — and we find that out in days, not months.

## 2. Risk register

| # | Risk | Impact | Likelihood | Mitigation | Check |
| --- | --- | --- | --- | --- | --- |
| R1 | Replay drift breaks puzzles | Kills the mechanic | Medium | Fixed tick, intent log, end-state snap, headless replay test | M1 |
| R2 | Ghost deadlocks (wedging, blocking) | Unplayable | High | No ghost-ghost collision, 1 ghost default, recall key | M1 |
| R3 | Camera becomes a key; puzzles feel the same | Fails the pillar | Medium | Every room must need two bodies at once; design review per room | M2 |
| R4 | Puzzle authoring cost explodes | Misses deadline | High | Signal graph + primitives, data-only puzzles | M2 |
| R5 | Frame spikes change replay | Unreproducible bugs | Medium | Logical tick decoupled from render, drop excess ticks | M1 |
| R6 | Scope creep | Nothing ships | High | Cut list in `GAMEPLAY_SYSTEMS.md` §11; feature freeze after M6 | Every gate |
| R7 | Content cost of three levels | Incomplete game | High | Grey-box all three first, art after level 1 plays well | M5–M7 |
| R8 | Save loss or format churn | Judges lose progress | Medium | Version field, migration, 3 slots, test fixture per version | M3 |
| R9 | Accessibility bolted on late | Weak score, real harm | Medium | Remap, subtitles, colour-safe signals built with the systems | M3, M8 |
| R10 | AI-assistance rule breach | Disqualification | Low | `AI_USAGE_LOG.md` per session, human review on every diff | Every gate |
| R11 | Build or hosting fails at judging | Zero score | Low | Static build, tested zip on a clean machine | M8 |
| R12 | No design document | Content guessed, rework | **Certain** | Blocked: team must supply it | Now |

## 3. Milestones

Each milestone ends with the verification standard in `AGENTS.md`, an `AI_USAGE_LOG.md` entry, and a team review. Nothing starts early.

### M0 — Foundations — **DONE**
- **Depends on:** approval of this plan.
- **Delivered:** Vite + Phaser 3.90 + TS strict. BootScene → LevelScene → UIScene → PauseScene. Fixed stepper. Vitest. Boundary tests. Production build.
- **Acceptance met:** `tsc --noEmit`, 44 unit tests, and `vite build` pass. Both boundary tests were broken on purpose (a Phaser import added to `core/constants.ts`, a scene importing a scene) and both failed, then were reverted. Build is 1.5 MB, 348 KB gzip.
- **Not delivered, and not needed yet:** EventBus, PreloadScene, TitleScene, GameState, SaveSystem skeleton. Building them before there is a system to decouple or save would be scaffolding, not progress.

### M1 — The Camera Room (vertical slice) — **DONE, scope expanded to three puzzles**
- **Depends on:** M0.
- **Delivered:** `Recording` (sampled poses + press events), `Sim` (movement, recording, playback, signals, doors, prompts), `FixedStepper`, `InputSource`, `LevelScene`, `UIScene`, `PauseScene`, and the three test rooms: hold plate, relay pulse plus power, airlock cycle.
- **Acceptance met:** all three puzzles solved by real key input in Chrome (`npm run qa`, 37 checks, all pass); replay is identical across runs (unit test compares 300 sampled poses); pause stops the tick count; reset clears puzzle state and keeps the recording; no console or page errors.
- **Deviation from the plan, recorded on purpose:** the two-beat room became three rooms because the acceptance criteria asked for three puzzles. The recording model changed from an intent log to sampled poses — reasons in `ARCHITECTURE.md` §5.1.
- **Not met yet:** "a person who has not seen it solves it without help". The automated run proves it is solvable, not that a human finds it obvious. That needs a real playtester at M2.

### M2 — Puzzle framework — **PARTLY BUILT**
- **Depends on:** M1.
- **Built already:** plate, door, console (hold), switch (pulse), cycle (airlock), AND/OR/NOT gates, latch, level validator, and three puzzles that needed no new gameplay code.
- **Still to build:** lever, timer node, pushable block, field wall, moving platform, ghost slot, body slot, ward lock. Two new test rooms to exercise them.
- **Acceptance:** 6 working primitives (met for 8 object types); a 3-step puzzle built with **zero** new TypeScript (met); the validator rejects a signal loop and a missing link with a named error (met: a gate that reads a later gate is rejected, covered by a test); one primitive test room per type (not met).

### M3 — Player systems — **BUILT, slice scope**
- **Built:** Stats (three attributes, ranks 1–3), XP and level-up, credits, tools, story flags, the character sheet, pause, HUD, and one-slot save/load with continue. Not built: remap, accessibility settings.
- **Depends on:** M1 (M2 partly).
- **Deliverables:** Stats, XP, level-up, ability unlock, inventory, checkpoints, save/load with migration, pause, settings (remap, text size, volume, subtitles), HUD.
- **Risks:** R8, R9.
- **Acceptance:** quit and reload restores level, flags, items, abilities — **met** (`npm run qa:save`, 27 checks); a corrupt save is refused with a message — **met**; every prompt shows the remapped key — not met; Poise visibly changes a block the player can lift — not met (the stat was rejected).

### M4 — Story systems — **BUILT, slice scope**
- **Built:** data-driven topics with requirements and grants, the dialogue panel, flags, quest list from objectives, clues, `core/story.ts` ending conditions, `EndingScene`, and the two ending machines. MemoryTerminal exists as talkable crew recordings rather than a separate terminal class.
- **Not built:** the optional false ending.
- **Depends on:** M3.
- **Risks:** ending logic errors, content churn.
- **Acceptance:** a branching conversation plays both paths and sets the right flags; quest progress is derived correctly; each ending path sets exactly one ending flag; dialogue runs with subtitles off and on.

### M5 — Level 1 production
- **Depends on:** M2, M3, M4.
- **Deliverables:** crash site, tutorial of recording, 4 puzzles, 1 NPC, first ability, ship part, full text.
- **Acceptance:** the definition of done in §4. No walkthrough, no soft-lock, 60 fps, all text final.

### M6 — Level 2 production
- **Depends on:** M5.
- **Deliverables:** alien town, second ghost module, 5 puzzles with a new idea, 2 NPCs, side dialogue.
- **Acceptance:** as M5, plus one puzzle that is only solvable with two ghosts.

### M7 — Level 3 and endings — **BUILT, slice scope**
- **Built:** the ship interior, three puzzles, three crew recordings, the vault choice, both endings, the ending screen, and the restart. Acceptance: both endings reachable and tested (`test/story.test.ts`, `npm run qa:story`); the true ending needs only main-path rewards; the bad ending needs two presses.
- **Not built:** the optional false ending, which the plan also defers.
- **Depends on:** M6.
- **Deliverables:** ship interior, repair chain, crew recordings, the choice, both endings, credits.
- **Acceptance:** both endings reachable in a single session from a checkpoint; one clean route to each; no ending leaks the other's flags.

### Extra decks — Relay Ridge (deck 2) and Ferry Dock (deck 4) — **BUILT 2026-12-17**
- **Asked:** the team asked for new levels that work.
- **Delivered:** `src/data/levels/relay-ridge.ts` and `src/data/levels/ferry-dock.ts`, wired between the crash site, town and ship; six new puzzles from existing primitives only; Sol's relay log and Bryn the ferry pilot; two new clues; three new SP register items in `test/puzzles.test.ts`; `test/builds.test.ts` now walks all five decks; `test/level.test.ts` checks every deck validates and the chain visits each once.
- **Ids kept stable:** the town keeps `level-02` (now deck 3) and the ship keeps `level-03` (now deck 5), so old saves still load.
- **Not met yet:** no real-key browser walk of the new decks (unit tests and builds only); no human playtest.

### M8 — Polish and submission
- **Depends on:** M7.
- **Partly built:** the front door. A title screen with the premise, the controls and the
  credits strip starts level 1 and takes the player back from both exits (`ESC` on the
  ending, `Q` on the pause screen). `?play=1` skips it for the QA scripts. Checked by
  `npm run qa:story`.
- **Still open:** art pass, audio pass, accessibility audit, bug bash, submission build zip,
  TSA checklist.
- **Deliverables:** art pass, audio pass, accessibility audit, bug bash, submission build zip, TSA checklist.
- **Acceptance:** build runs from a clean machine offline; accessibility checklist complete; zero known blockers; `AI_USAGE_LOG.md` and `ASSET_CREDITS.md` final.

## 4. Definition of done, per level

1. Solvable with no walkthrough by someone who has not seen it.
2. No soft-lock; recall always recovers.
3. All text in `strings.ts`, final, proofread, E-rated.
4. 60 fps on a mid-range laptop.
5. Subtitles cover dialogue and holograms.
6. Playtest notes recorded here with names and dates.
7. Every asset has an `ASSET_CREDITS.md` row.

## 5. What TSA judging rewards, and where we spend effort

| Judging lens | Where it shows | Priority |
| --- | --- | --- |
| Technical innovation | Hologram replay + signal graph, both original and hard to copy | Highest |
| Creativity and story | The twist, the two endings, the machine that knows a copy | High |
| Gameplay and fun | Level 1 first and most polished, because it is the demo | Highest |
| Polish | Consistent art, sound on every interaction, no visible bugs | High |
| Documentation and process | This doc set, the AI log, the risk register | Medium |
| Accessibility | Remap, subtitles, colour-safe signals | Medium |

Order of work: level 1 must be finished and polished before level 2 starts. A flawless first level beats three rough ones.

## 6. Simplification proposals (team must say yes or no)

| # | Proposal | Saves | Costs |
| --- | --- | --- | --- |
| S1 | No currency, no shop | ~1 week | Loses a familiar RPG touch |
| S2 | No equipment slots; camera modules are the abilities | ~4 days | Less upgrade fantasy |
| S3 | No jumping | Art + tuning time | Less physical play |
| S4 | One generic LevelScene for all levels | Duplicate scene code | None |
| S5 | Quests derived from flags, no quest state machine | Desync bugs | None |
| S6 | Recordings capped at 20 s / 8 per level | Save bloat, unreadable ghosts | Slightly less freedom |
| S7 | Level cap 6, 4 stats | Balance work | Shallower build variety |
| S8 | Two endings, no third variant | Writing and test time | None to the story |

## 7. Decisions the team must make before M0

1. **Supply the design document.** Still missing. It is the stated source of truth.
2. Approve or edit these milestones.
3. Approve the numbers in `GAMEPLAY_SYSTEMS.md` §5 (four stats, cap 6).
4. Approve the cut list and the simplification proposals.
5. Pick the camera (side view / top-down / 2.5D) — it sets the art budget.
6. Name an owner per level for implementation and review.
