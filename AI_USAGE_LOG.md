# AI_USAGE_LOG.md

Required for the TSA submission. One entry per AI session that changes this repository.

**Rule:** the team reviews every entry. An entry with no human reviewer is unfinished.

## Entry format

```
### YYYY-MM-DD — <tool or model> — <short title>
Asked:        what the team requested
Produced:     what the AI wrote, file by file
Human review: who checked it, and what they changed or rejected
Kept:         yes / partly / no — what survived
Notes:        risks, mistakes found, things the AI claimed that did not hold
```

## Entries

### 2026-12-12 — Buffy (Freebuff) — Kickoff: docs and plan, no game code
**Asked:** Read the attached design document, act as senior dev/designer/architect/artist/QA, create project instructions and the seven required docs, identify technical risks, propose an incremental plan for approval. Do not build the game yet.

**Produced:**
- `AGENTS.md` — persistent project rules, conventions, verification standard, approval gates.
- `GAME_DESIGN.md` — canon from the kickoff brief only, plus open questions.
- `ARCHITECTURE.md` — proposed stack, folder layout, intent-log data format, hologram rules.
- `DEVELOPMENT_PLAN.md` — 12-item risk register, 8 slices, definition of done.
- `TEST_PLAN.md` — test levels, replay determinism tests, manual checklists.
- `ART_DIRECTION.md` — approved constraints only, plus the four-way readability problem.
- `ASSET_CREDITS.md` — register format and licence rules.
- `AI_USAGE_LOG.md` — this file.

**Not produced:** game code, assets, or the design document itself.

**Flag raised:** the full game design document was **not attached**. The repository was empty. All design content beyond the kickoff brief is marked TBD and must not be invented by AI.

**Human review:** _pending — team to confirm the plan and fill the open questions._

**Kept:** _pending._

**Notes:** No tests exist yet, so nothing about gameplay is claimed as working. Claims in later entries must be backed by a command that ran.

### 2026-12-12 — Buffy (Freebuff) — Session 2: systems architecture and milestone plan
**Asked:** Read the GDD and instructions. Act as systems architect. Define the loop, controls, hologram recording/replay, puzzle objects, stats, dialogue/quests, inventory/currency/equipment, state/checkpoints, transitions, flags/endings, art and audio pipelines, and browser requirements. Give a file structure, roadmap, and test strategy. Reusable puzzle components, logic split from presentation, milestone acceptance criteria. Do not implement the game.

**Produced:**
- `ARCHITECTURE.md` — rewritten. Four-layer dependency rule with an enforcing test, communication channels, full file tree, five key contracts (Intent, ActorBody, SignalGraph, DialogueNode, SaveFileV1), performance and compatibility budgets, asset pipelines.
- `GAMEPLAY_SYSTEMS.md` — new. Loop layers, control table, hologram rules, puzzle primitive table, four stats, dialogue and quest model, inventory, cut list.
- `DEVELOPMENT_PLAN.md` — rewritten. M0–M8 with dependencies, deliverables, risks, acceptance criteria. Risk register R1–R12. Eight simplification proposals. TSA effort map.
- `TEST_PLAN.md` — rewritten. Boundary, replay, ghost interaction, signal graph, progression, dialogue/ending, and save tests.
- `AGENTS.md` — added the code-shape rules section.

**Not produced:** code, assets, story content.

**Flag raised:** the design document is still not in the repository. Story, characters, and level content remain unspecified by any authority other than the kickoff brief.

**Decisions proposed by AI, needing a human vote:** no currency; camera modules replace equipment slots; no jumping; quests derived from flags; 4 stats with a level cap of 6; 1 ghost by default, 2 with an upgrade; no ghost-ghost collision.

**Human review:** _pending._

**Kept:** _pending._

**Notes:** no test has run, because no code exists. Nothing in these documents is verified behaviour.

### 2026-12-12 to 2026-12-13 — Buffy (Freebuff) — Session 3: M0 and M1 implementation

**Asked:** Build the foundational playable prototype: movement, interaction, recording and replay, three test puzzles, automated tests, and verify in a browser. Do not build the town, economy, story, or decoration.

**Produced (source):**
- `src/core/` — `geometry`, `constants`, `stepper`, `recording`, `level` (types + validator), `world` (state factory), `sim` (all rules). No Phaser imports.
- `src/systems/` — `inputSource`, `session`.
- `src/scenes/` — `BootScene`, `LevelScene`, `UIScene`, `PauseScene`.
- `src/data/` — `keymap`, `levels/test-deck` (three rooms, four doors, two plates, three machines, one gate, two latches).
- `test/` — 45 unit tests across six files, including three layer-boundary guards.
- `scripts/qa-playthrough.mjs` — 37-check real-browser playthrough with screenshots.
- `scripts/qa-build.mjs` — production build smoke test.
- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `README.md`, `.gitignore`.

**Also produced (docs):** `ARCHITECTURE.md` and `TEST_PLAN.md` rewritten to match what was built; `DEVELOPMENT_PLAN.md` M0/M1 marked done with evidence; `AGENTS.md` commands added; `GAMEPLAY_SYSTEMS.md` §3.1 corrected; `ASSET_CREDITS.md` library table filled.

**Bugs the AI wrote and then had to fix:**
1. **Dropped key presses.** The first input layer used Phaser's `JustDown`. Phaser clears that flag on key up, so any tap that started and ended inside one frame was lost. The browser QA run showed about one press in three failing. Fixed by latching presses from Phaser's `keydown` event. Two unit-level redesigns were needed; the cause was confirmed by reading Phaser's `Key.onUp` source, not by guessing.
2. **Two stepper tests asserted wrong arithmetic** (100 ms of 4 ms frames is 5 whole steps, not 6). The tests were corrected to the true behaviour and the tolerance was documented. The code was not bent to fit a test.

**AI claims that were checked, not trusted:** the layer-boundary guards were deliberately broken (a Phaser import in `core/constants.ts`, a scene importing a scene) and both failed before being reverted.

**Verification actually run:** `tsc --noEmit` clean; 45 unit tests pass; `vite build` produces a 1.5 MB bundle (348 KB gzip); the browser playthrough solves all three puzzles with real keys, pauses, resets, and reports zero console errors; the production build renders in Chrome with a 1280x720 canvas and no errors. Screenshots are in `qa/`.

**Not done, stated plainly:** no save system, no second level (so "changing levels" is covered by one unit test only), no human playtest, no art or audio, no accessibility settings.

**Human review:** _pending — team to play `npm run dev` and confirm the feel._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 4: art direction and review frames

**Asked:** Act as art director and technical artist. Define a distinctive visual identity: palettes, character specs, tile and sprite sizes, environment principles, animation, hologram effects, interface styling, naming, and a prioritised asset inventory. Produce a small set of review frames before any final art. Document AI or external assets.

**Produced:**
- `ART_DIRECTION.md` — full specification. Replaces the earlier stub.
- `src/art/palette.ts` — the four palettes (three zones, hologram) plus actor and HUD colours. Single source of truth for colour.
- `src/art/actors.ts` — player and crew sprite shapes as pixel-rect data, and the shared hologram pass (afterimage, three alpha bands, rim, core, scanlines, one slice displacement).
- `src/scenes/StyleFrameScene.ts` — three review frames drawn at 320x180 native, shown at 4x: planet at dawn, alien town at dusk, ship interior.
- `styleframes.html` + `src/styleframes.ts` — dev-only review page, not part of the game build.
- `scripts/qa-styleframes.mjs` — captures the three frames to `qa/`.

**Not produced:** any image-generation output, and no shipping art assets. Every pixel is code-authored. Reasons are in `ART_DIRECTION.md` §13.

**Flag raised:** no team sketches or approved references are in the repository, so the document could not be checked against them. This is stated at the top of `ART_DIRECTION.md`.

**Iteration record:** the first pass of the frames had a dotted dither artefact, flat green ground, an oversized crash pod, a town street that read like a brick wall, and glow pools that read as mud. All four were fixed and the frames re-captured. The frames are composition and palette proofs, not painted sprite art.

**Human review:** _pending — the team must accept or reject each palette and silhouette._

---

## Mistakes and corrections

Record AI output that turned out to be wrong here, so the same error is not repeated. An honest log is stronger evidence than a clean one.

### 2026-12-13 — Buffy (Freebuff) — Session 5: puzzle design and the ten-puzzle build

**Asked:** Act as a puzzle designer. Design 8–12 puzzles across the three levels, each with name, layout, initial conditions, mechanics, intended solution, alternatives, concept taught, difficulty, time, hints, softlocks and acceptance tests. Include a signature puzzle, keep every essential puzzle solvable without a character build, then implement them incrementally on the existing architecture and verify each one is solvable.

**Produced (docs):** `PUZZLE_DESIGN.md` — ten puzzles (p111–p114, p121–p123, p131–p133) with all twelve fields, plus design rules, the "why not switch-flicking" argument, and an implementation status table.

**Produced (source):**
- `src/core/level.ts` — `timer` and `latch` gates, plate `accepts` filter, `hologramSlots`, `recordingCapMs`, `nextLevelId`, level `number`; validator extended.
- `src/core/world.ts` — holograms are a list with a per-level cap, per-hologram machine holds, timers, `hologramHolds()`.
- `src/core/sim.ts` — multi-hologram replay, timer and latch evaluation, plate filters, recording cap per level.
- `src/data/levels/` — `common.ts` (room shell, doorway walls, door/sign helpers), `level-01/02/03.ts`, `index.ts`.
- `src/scenes/LevelScene.ts` — draws every hologram, level chaining with a fade and a scene restart, level data rebuilt on load.
- `src/scenes/UIScene.ts` — "HOLOGRAM n/cap", per-level recording cap, level caption.
- `test/puzzles.test.ts` — 18 tests: one intended solution per puzzle plus the shortcut that must fail.

**Design change made on purpose:** starting a recording no longer dismisses a running hologram. Without it, layered plans are impossible and puzzle 3.3 cannot exist. The rule is recorded in `GAMEPLAY_SYSTEMS.md` and `ARCHITECTURE.md`.

**Bugs the AI wrote and then had to fix:**
1. **Twin lock had no latch.** The door cleared the moment the player stepped off the plate, so the exit was unreachable. The solvability test caught it before the browser run.
2. **The lamplighter timer refreshed forever.** A looping ghost re-pressed the relay every second, so the light never went out and the puzzle was free. Rewritten: a 2 s window with no latch, and the relay moved far enough that one press cannot reach the gate.
3. **Browser walker only pressed right.** It could not enter doorways, because the player has to line up with the 140 px opening. It now steers in both axes.

**Verification actually run:** `tsc --noEmit` clean; 63 unit tests pass; the browser playthrough solves all four Crash Site puzzles with real keys, changes to level 2 by itself, pauses, resets, and reports zero console or page errors. Screenshots are in `qa/`.

**Not done, stated plainly:** no browser playthrough of levels 2 and 3; no NPC, attribute, quest or equipment code, so the town is still an empty street with three puzzles in it; no human playtest.

**Human review:** _pending — team to play `npm run dev` and judge whether the puzzles land as realizations or as chores._

**Kept:** _pending._

---

### 2026-12-13 — Buffy (Freebuff) — Session 6: progression, the town, and the reboot

**Asked:** Build a meaningful RPG progression system that changes how puzzles are solved: three attributes (Holography = recording length and coordination, Engineering = machinery and repair, Communication = dialogue and clues), XP from puzzles and quests, a small alien town with 3–5 NPCs, puzzle quests that pay XP, currency, tools or information, an economy that is not a grind, the rare tool for the hidden reboot procedure, no permanent lockout from spending or from a build, and tests that prove the story is completable with several builds.

**Produced:**
- `src/core/profile.ts` — new. XP curve (0/100/250/450/650), three ranks of 1–3, credits, tools, story flags, requirement checks with a stated reason. Pure data, no Phaser.
- `src/core/level.ts` — `NpcDef`, `NpcTopic`, `ObjectiveDef`, machine `broken`/`requiresTool`/`requiresFlag`, a `reboot` machine type, NPC and objective validation.
- `src/core/sim.ts` — profile carried across levels, objective payout (once, on a signal or a flag), dialogue open/choose/close with locked options, live recording cap, Engineering clamp and repair, Holography afterglow, the reboot action, and an exit that refuses to open before the reboot.
- `src/core/world.ts` — profile in the state, plate afterglow, machine clamp, dialogue state, `questLog()`.
- `src/data/levels/level-01/02/03.ts` — objectives on every puzzle, four townspeople in the town, Captain Iri on the ship, the bypass trunk, the reboot console, and a deck threshold plate so "airlock crossed" is a real signal.
- `src/scenes/DialogueScene.ts`, `src/scenes/CharacterScene.ts` — new. Dialogue panel and character sheet, both pausing the level.
- `src/scenes/LevelScene.ts`, `src/scenes/UIScene.ts` — NPC drawing, overlay routing, the `C` key, and the always-visible character strip.
- `test/progression.test.ts` (16), `test/builds.test.ts` (6), `test/puzzles.test.ts` updated for the reboot gate, `scripts/qa-rpg.mjs` (21 checks).
- `PROGRESSION.md` — new, the authoritative spec; `GAMEPLAY_SYSTEMS.md` §5–7 marked as superseded.

**Bugs the AI wrote and then had to fix:**
1. **The recording cap was baked in at level load.** Upgrading Holography in the character sheet changed nothing until the next level. The browser check found it (`12s` after a rank up that should read `15s`). The cap is now read live and refreshed in `evaluate()`.
2. **One objective could never fire.** `p132` watched the emergency-release latch, which the intended route never presses, so a full run was 60 XP short. Replaced with a threshold plate the player crosses.
3. **The reboot console sat behind a locked door in two tests.** The tests were wrong, not the game; they now place the player past the door. This is recorded because a white-box setup can hide a real gate.

**Verification actually run:** `tsc --noEmit` clean; 86 unit tests pass; `qa-playthrough` 40/40; `qa-levels` 20/20; `qa-rpg` 21/21 with zero console or page errors. Screenshots viewed: `qa/rpg-town.png`, `qa/rpg-dialogue.png`, `qa/rpg-dialogue-reply.png`, `qa/rpg-character.png`, `qa/rpg-character-upgraded.png`, `qa/rpg-hud.png`. The first versions let the level text show through the character sheet and opened dialogue on a placeholder line; both were fixed and re-shot.

**Not done, stated plainly:** no human playtest, so "the ranks feel like choices" is unproven. Level 3 still has no full browser playthrough with real keys; `qa-rpg` covers the new panels, not the ship.

**Human review:** _pending — team to play the town and decide whether three ranks are the right amount of choice for 20–30 minutes._

**Kept:** _pending._

---

### 2026-12-13 — Buffy (Freebuff) — Session 7: the story, clues, and both endings

**Asked:** Act as a narrative designer for the existing game. Develop and implement the storyline without replacing its concept: crash landing, abandoned Earth ship, hologram camera, alien town, missing crew, consciousness twist, energy dilemma, hidden reboot ending. Reveal the story through play, places, NPCs and crew recordings, not exposition or cutscenes. Give the characters distinct voices. Make the crew matter before the twist, and foreshadow it with small inconsistencies. Tie revelations to puzzles. Give the player a personal reason to help. Keep E for Everyone. Build a bad ending (energy to escape, store off) and a true ending (code fragments, rare tool, advanced reboot, portable store). Do not build the optional false ending yet. Make conditions logical, not random, and implement dialogue and events as reusable data. Track branches, clues, quests and ending conditions. Test every available ending.

**Produced (docs):** `STORY.md` — new narrative bible: act beats per room, the three crew voices, the four townspeople, the fifteen clues, eight foreshadowing rules, the truth, both endings, the deferred false ending, the E-rating notes, the implementation map, and the open questions.

**Produced (source):**
- `src/core/story.ts` — new. Ending ids, `CODE_FRAGMENTS`, `TRUE_ENDING_TOOLS`, `endingChecks(profile)`, clue helpers. Pure.
- `src/data/story.ts` — new. The fifteen clues and both endings' text, with clue-triggered extra lines.
- `src/core/level.ts` — `StoryBeatDef` and `LevelData.beats`; machine `endsGame`, `confirm`, `requiresTools`, `requiresFlags`, `needsSignals`, `holdMs`; objective `flags`; topic `grants.clue`; validator rules for beats and for a reboot that has plates.
- `src/core/world.ts` — `state.ending`, `rebootMs`, `subtitle`, `subtitleQueue`, `beatsShown`, `MachineState.armed`.
- `src/core/sim.ts` — story beats with a three-second line queue; clue grants; the two-press ending machine; the reboot as a held sequence with a stall message; `finish()` writing one ending flag; objectives granting flag lists.
- `src/data/levels/level-01/02/03.ts` — the pod log, Sol's echo, Nao's glass log, Sol's ship log, Nao's containment log, Iri's seven topics, four new town topics each, nine story beats, the lantern core and three code fragments on main-path objectives, the energy-redirect console.
- `src/scenes/EndingScene.ts` — new. Ending text, clue variants, and a restart into a fresh run.
- `src/scenes/LevelScene.ts`, `UIScene.ts`, `CharacterScene.ts`, `DialogueScene.ts` — ending routing and draw, the story line, the reboot timer, the clue list, the code count, eight reply slots.
- `test/story.test.ts` — new, 14 tests. `test/puzzles.test.ts`, `test/progression.test.ts`, `test/builds.test.ts` updated for the new reboot.
- `scripts/qa-story.mjs` — new, 30 browser checks. `npm run qa:story`.

**Design decisions, made on purpose:**
1. **The reboot is a sequence, not a key.** The old console completed the chapter on one press, which made the "advanced reboot puzzle" a door. It now needs the tool, the lantern core, the phrase, all three fragments, and both vault memory plates held for four seconds. The plates are the ones the vault puzzle already used, so the finale is solved with the taught mechanic.
2. **The code pieces are objective flags, not dialogue.** p113, p123 and p132 are on the main path, so no build and no reading habit can miss them. A partial code is named in the prompt (`2/3`).
3. **The bad ending is always available and needs two presses.** The first press arms it and states the price, the second commits. It also has no requirement, so a player who never learned the twist can still choose it and read a different ending text.
4. **Clues never gate an ending.** They add lines (`crew-truth`, `nao-store`, `relay`, `no-recordings`), so discovery changes the ending rather than unlocking it.
5. **The false ending stays out.** Its setup clue (`transfer-risk`, Iri's warning about a partial code) is written, and `STORY.md` §8.3 defines what it would need before it is built.

**Bugs the AI wrote and then had to fix:**
1. **Objective flag lists were typed but never granted.** `ObjectiveDef.flags` existed and three objectives used it, so no player could ever collect a code fragment and the true ending was impossible. Five build tests failed at once; `checkObjectives()` now grants the list.
2. **The reboot stall message could never fire.** It only printed when progress had started and then stopped, so a player who pressed the console with dark plates got silence. It now prints on the first dark tick and repeats slowly.
3. **Level 3 had no story beats.** The data was written in the plan and left out of the file, so the reveal line at the vault never played. A search found zero `beats` in the level; it now has three.
4. **The QA script used a Phaser method that does not exist.** `scene.getScene` is not `ScenePlugin` API; the ending and clue checks failed loudly instead of passing quietly. Fixed to `scene.get` and `children.list`.
5. **A crew label was clipped by the camera edge.** Sol's echo stood too close to the room boundary; the screenshot showed `· recording · engineer` with no name. Moved 100 px right and re-shot.

**Verification actually run:** `tsc --noEmit` clean; 100 unit tests pass; `npm run build` passes at 1,547 kB / 363 kB gzip; `qa-playthrough` 40/40; `qa-levels` 20/20; `qa-rpg` 21/21; `qa-story` 30/30, zero console or page errors. Screenshots viewed: `qa/ending-preserve.png`, `qa/ending-escape.png`, `qa/story-clues.png`, `qa/story-subtitle.png`.

**Not done, stated plainly:** the optional false ending is not built. No human playtest and no read of the dialogue aloud, so the pacing and the twist's landing are unproven. Level 3's route from Power Routing to the vault is still proven by unit tests only; `qa-story` places the player at the vault and at both ending consoles, so the endings themselves were seen in the browser.

**Human review:** _pending — team to read `STORY.md`, play both endings, and approve or rewrite the crew's voices. Story, names, tone and endings are team decisions (`AGENTS.md` §7)._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 8: the front door

**Asked:** "Tie the game up all together." No further detail.

**Read as:** the systems were finished one by one, but the game had no door and no way
back. It started in the middle of level 1, and the only exit from the story was a
restart into level 1. This session joins the parts into one loop. No story, character,
level, or ending text changed.

**Produced (source):**
- `src/scenes/TitleScene.ts` — new. The name, the premise in three lines, the one rule
  ("a recording repeats. You do not."), the controls taken from `CONTROL_HINTS`, a credits
  strip, and one key (E, Enter or Space) to begin. It clears `session` first, so every run
  starts clean.
- `src/scenes/BootScene.ts` — now starts the title, not level 1. `?play=1` skips the title
  for the QA scripts.
- `src/scenes/PauseScene.ts` — `Q` quits to the title and drops the run; the panel states
  the cost before the press.
- `src/scenes/EndingScene.ts` — `ESC` returns to the title; `R` still starts a new run at
  level 1.
- `src/main.ts`, `src/vite-env.d.ts` — scene registered, dev handle typed.
- `scripts/qa-story.mjs` — 9 new checks (title text, Enter starts level 1, quit to title
  from pause). The other three QA scripts now load `?play=1`.

**Produced (docs):** `README.md`, `ARCHITECTURE.md` (§3 shell note, file tree, §7 no-save
limit), `GAMEPLAY_SYSTEMS.md` (controls), `DEVELOPMENT_PLAN.md` (M8 partly built),
`TEST_PLAN.md` (39 story checks), `STORY.md` (the title screen's three facts).

**Bugs the AI wrote and then had to fix:**
1. **The title text collided.** The first screenshot showed the tagline touching the title
   and the pulsing hint cut by the lit band. Both moved, the band grew, and the screen was
   re-shot.
2. **Three QA scripts would have timed out.** They waited for the level handle, which no
   longer exists at boot. They now start with `?play=1`; the story script walks through the
   title instead, so the new screen is covered rather than skipped.

**Verification actually run:** `tsc --noEmit` clean; 100 unit tests pass; `npm run build`
passes at 1,551 kB / 364 kB gzip; `qa-playthrough` 40/40; `qa-levels` 20/20; `qa-rpg` 21/21;
`qa-story` 39/39, zero console or page errors. Screenshot viewed: `qa/title.png` (twice,
after the layout fix).

**Not done, stated plainly:** no save. A closed tab loses the run, and the title always
starts level 1; the pause screen says so. No human playtest of the loop, so whether the
door and the return feel right is unproven.

**Human review:** _pending — team to press play, read the title text aloud, and approve or
rewrite it._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 9: the save system

**Asked:** "Add a save system." No further detail.

**Produced (source):**
- `src/core/save.ts` — new. `SaveData` (version, time, deck, room, profile), `createSave`,
  `serializeSave`, `loadSave(text, knownLevel)` with the three results `empty`, `unreadable`
  and `ok`, and `profileFromSave`. No browser call in this file; it runs in Node.
- `src/systems/saveStore.ts` — new. The only file that touches `localStorage`. Read, write
  and clear are each inside `try`, so a blocked store cannot break play.
- `src/systems/session.ts` — `savedTick`, so the HUD can confirm a save.
- `src/scenes/LevelScene.ts` — writes on level entry and on every room change, and resumes
  the saved room through `new Sim(level, roomId, profile)`.
- `src/scenes/TitleScene.ts` — reads the slot and offers `continue` (E/Enter) or `new run`
  (N), names the deck, states a refusal reason, and clears the slot on a new run.
- `src/scenes/PauseScene.ts` — saves before quitting to the title; no longer says progress
  is lost.
- `src/scenes/EndingScene.ts` — clears the slot: the story is over.
- `src/scenes/UIScene.ts` — `PROGRESS SAVED` for about 1.6 s after a write.
- `test/save.test.ts` — new, 10 tests. `scripts/qa-save.mjs` — new, 27 browser checks;
  `npm run qa:save`.

**Design decisions, made on purpose:**
1. **Save the character, not the room.** Puzzle state rebuilds from the level file, as a
   floor reset already does. A save can never restore a half-open door or a stuck relay.
2. **One slot, no manual save.** Room entry is the checkpoint and the pause screen saves on
   quit, so a judge cannot forget to save. A new run clears the slot first, and the title
   says so (`a new run clears the saved game`).
3. **Refuse, do not repair.** A wrong version, a missing deck, or broken text becomes one
   plain sentence on the title screen and the slot is dropped. Nothing is guessed at.
4. **An ending clears the slot.** Continue after the story would have no meaning.

**Bugs the AI wrote and then had to fix:**
1. **The test could not compile.** A `SaveData` was cast to `Record<string, unknown>` to
   delete a field; TypeScript refused, correctly. Fixed with a double cast in the test only.
2. **Two browser checks looked for upper-case text.** The title says `continue   level 1 ·
   THE CRASH SITE`; the checks searched for `LEVEL 1`. The game was right and the checks
   were wrong, so the checks were fixed to match the screen.

**Verification actually run:** `tsc --noEmit` clean; 110 unit tests pass; `npm run build`
passes at 1,554 kB / 365 kB gzip; `qa-playthrough` 40/40; `qa-levels` 20/20; `qa-rpg`
21/21; `qa-story` 39/39; `qa-save` 27/27, zero console or page errors. Screenshots viewed:
`qa/save-title.png` (continue line and `[N] new run`), `qa/save-hud.png` (`PROGRESS SAVED`).

**Not done, stated plainly:** no manual slots, no mid-room resume, and no test that forces
storage to refuse a write. No human playtest of a real quit-and-return session.

**Human review:** _pending — team to play, close the tab, reopen, and confirm the continue
line reads clearly._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 10: the interface and sprite pass

**Asked:** "can you make the sprites and aesthetic look like nichenaut.app". No further detail.

**Reference:** the site screenshot was captured in Chrome (`qa/ref/`) and read for palette,
panel shape, typography, and pixel density. Nothing was copied from it: no image, layout,
font file, or code. Palette values, panel ratios, and the 16 x 24 sprite grid were rebuilt
by hand in this codebase.

**Produced (source):**
- `src/art/ui.ts` — new. One text style, `panel()` (square fill, 1 px edge, inset hairline,
  corner ticks), `brightBar()` for the primary action, `starfield()`, and `planetArc()`
  with stepped bands, atmosphere line, and night-side city lights.
- `src/art/palette.ts` — retuned. `HUD` and new `SPACE` carry the reference values; the zone
  palettes keep their hues but darker outlines and cooler shadows.
- `src/art/actors.ts` — rewritten. Sprites are 16 x 24 string grids: player, player facing
  east, crew, town person. New options: `scale`, `flip`, `alpha`, `tint`. The hologram pass
  now draws the same grid in cyan with an afterimage, a bright rim, and scanlines.
- `src/scenes/LevelScene.ts` — uses the sprites at 2x; the deck is redrawn as navy plates
  with corner ticks, lit wall tops, hazard door seams, and square machines.
- `src/scenes/TitleScene.ts` — star field, pixel planet, chunky beveled title, a filled
  primary bar, and a controls plate so the text stays readable over the planet.
- `src/scenes/UIScene.ts`, `PauseScene.ts`, `DialogueScene.ts`, `CharacterScene.ts`,
  `EndingScene.ts` — square hairline panels and wide letter spacing on one shared palette.
- `ART_DIRECTION.md` §2, §4, §5, §13 — sizes, all palette tables, sprite roles, and the
  reference disclosure rewritten to match the code.

**Design decisions, made on purpose:**
1. **One panel shape everywhere.** Square, one hairline, one inset line, four corner ticks.
   Rounded cards were the strongest thing separating the old look from the reference.
2. **Sprites as data, not draw calls.** A 16 x 24 grid of role letters can be read in a diff
   and recoloured without a new drawing routine. Rows were width-checked before the build.
3. **Kept the zone hues.** The planet stays violet and coral, the town ochre. Only the
   interface, the space backdrop, and the sprites moved to the new language.
4. **Light from the upper right, one pixel of outline.** The old sprites had soft rounded
   shapes and no outline; the new ones read on any floor.

**Bugs the AI wrote and then had to fix:**
1. **Unused import.** `DialogueScene` imported `label` after switching its texts to raw
   `add.text`; `tsc` refused it, and the import was removed.
2. **The planet ate the page.** The first title layout put a bright planet under the controls
   and the footer, and the text could not be read. The planet was moved right and down, and
   the controls got their own plate.
3. **The visor read as a white band.** Two rows of dark rim around one row of cyan made a
   slit at 2x. The visor was widened to three rows and the cyan made stronger.
4. **The HUD character strip collided.** Credits and the rank line overlapped after the
   font size change; the panel was widened and the credits moved to the right edge.

**Verification actually run:** `tsc --noEmit` clean; 110 unit tests pass; `npm run build`
passes; `qa-playthrough`, `qa-levels`, `qa-rpg`, `qa-story` (39) and `qa-save` (27) all pass
with zero page or console errors. Screenshots viewed: `qa/look-title.png`,
`qa/look-level.png`, `qa/look-hologram.png`, `qa/look-town.png`, `qa/look-ship.png`,
`qa/look-dialogue.png`, and a 2x zoom on the player sprite.

**Not done, stated plainly:** no human playtest. The deck is still a flat plate with no
walls, floors, or zone art behind it, so the three zones differ by name and props, not by
ground. No audio. The style-frame page shows the updated sprites and palette but was not
re-laid out.

**Human review:** _pending — team to open the title, play one room, and say whether the
sprite reads at this size._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 11: the tile map

**Asked:** "make the map classic pokemon vibe, make the aesthetics good idc how you make it."

**Produced (source):**
- `src/art/tiles.ts` — new. A 40 x 40 tile map: three themes (meadow, town, deck),
  grass with tufts and flowers, a dirt road level with the doors, hedges and steel
  walls, trees, bushes, tall grass, rocks, street lamps, crates, fences, signboards,
  and the prop sprites for doors, plates, machines and the exit.
- `src/scenes/LevelScene.ts` — the map is built once per level by `createMap`; the
  per-frame layer now draws only props and people.
- `src/data/levels/common.ts` — signs moved down to y 132, so the HUD panel in the
  top-left corner no longer covers the board.
- `src/scenes/UIScene.ts` — small labels got dark chips; the control strip does too.
- `ART_DIRECTION.md` §2 and §8.1 — tile size, the three zone grounds, and the
  baking rule.

**Design decisions, made on purpose:**
1. **40 px tiles.** The level files already use 40 px walls and 40 px doors, so the
   grid lines up with the rules and no art has to fake geometry.
2. **Bake the ground.** The first version drew the map live and the page stopped
   loading: a few thousand shapes rebuilt every frame is not free. Each room is now
   rendered into a texture once and drawn as an image.
3. **One base colour per ground.** The first pass swapped two tile colours and the
   grass read as a chessboard. Soft patches and hashed tufts replaced it.
4. **Props stay inside the rules.** Doors, plates, consoles and the exit are drawn in
   the rect the level file already uses, so nothing about the puzzle moved.

**Bugs the AI wrote and then had to fix:**
1. **Navigation timeout.** `?play=1` never finished loading. The map was one live
   Graphics of several thousand shapes; it is baked now. The screenshot scripts also
   stopped waiting for network idle, because the dev server keeps a socket open.
2. **Trees without trunks.** The canopy covered the trunk and the outline circle made
   a green donut. The trunk is drawn first and the canopy got leaf bumps.
3. **Sign under the HUD.** The first board sat under the recorder panel. Signs moved
   down 44 px, and the panel labels got dark chips so they read on bright grass.
4. **Two colour literals were wrong.** `0x2a3burn` broke the type check, and an unused
   import stayed behind after the prop rewrite.

**Verification actually run:** `tsc --noEmit` clean; 110 unit tests pass; `npm run build`
passes at 1,569 kB / 371 kB gzip; `qa-playthrough`, `qa-levels`, `qa-rpg`, `qa-story`,
`qa-save` and `qa-styleframes` all pass with no page or console errors. Screenshots
viewed: `qa/map-1.png`, `qa/map-2.png`, `qa/map-3.png`, `qa/map-door.png`.

**Not done, stated plainly:** no human playtest, and no walking test of the whole map.
The town keeps its grass ground; houses would need walls in the level file, so the
town reads by lamps, crates and fences only. The deck's ground is a flat steel plate.

**Human review:** _pending — team to walk one room and judge the tile scale against the
astronaut sprite._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 12: the friendly interface

**Asked:** "make the UI overall like something a kid would play also."

**Produced (source):**
- `src/art/ui.ts` — rewritten. `panel()` is now a paper card (rounded, 4 px brown
  edge, bright inner line, soft shadow), `brightBar()` a sunny button, and `pill()`
  a rounded progress bar. New `cloud()` for the sky.
- `src/art/palette.ts` — new `UI` set: paper, edge, ink, heading, sky, sunny, coral,
  mint, lilac, grass, danger, shadow.
- `src/scenes/TitleScene.ts` — a bright morning sky, sun, clouds, hills and trees
  instead of the night space scene, and fat white letters with a brown outline.
- `src/scenes/UIScene.ts` — three paper cards and pill bars.
- `src/scenes/DialogueScene.ts`, `PauseScene.ts`, `CharacterScene.ts`,
  `EndingScene.ts` — paper cards, warm ink, and a sunset behind the ending.
- `ART_DIRECTION.md` §4.6, §9 — the new interface values and rules.

**Design decisions, made on purpose:**
1. **One card, one button.** A single rounded card shape and a single bright pressable
   bar carry every screen, so the game reads as one toy, not a set of tools.
2. **Warm ink on paper.** Dark sci-fi panels with cyan hairlines were the opposite of
   friendly; brown ink on cream is easy to read and easy on the eye.
3. **The title is a picture.** Sky, sun, clouds, hills and trees tell a child what kind
   of game this is before they read a word.
4. **Pills for progress.** A rounded track with a rounded fill shows progress faster
   than a thin line.

**Bugs the AI wrote and then had to fix:**
1. **Unused imports and a missing colour key.** `SPACE`, `planetArc` and `starfield`
   were left behind, and `UI.warn` did not exist; the type check caught the first, and
   the ending screen caught the second.
2. **Controls card too short.** The fourth row of hints hung off the card's bottom edge;
   the card grew and the rows got more space.
3. **The sun sat on the corner label.** It moved down and right, clear of the text.
4. **Dialogue options were unreadable.** Pale blue text stayed from the dark theme; it
   is now brown ink.

**Verification actually run:** `tsc --noEmit` clean; 110 unit tests pass; `npm run build`
passes at 1,569 kB / 371 kB gzip; `qa-playthrough`, `qa-levels`, `qa-rpg`, `qa-story`,
`qa-save` and `qa-styleframes` all pass with no page or console errors. Screenshots
viewed: `qa/ui-title.png`, `qa/ui-hud.png`, `qa/ui-dialogue.png`, `qa/ui-sheet.png`,
`qa/ui-pause.png`, `qa/ui-ending.png`.

**Not done, stated plainly:** no human playtest, and no child has seen it. The style
frames page still shows the earlier night look. The dialogue card is tall and mostly
empty with a short conversation.

**Human review:** _pending — team to sit a young player in front of the title screen and
see if they press the right button without help._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 13: back to space, brighter

**Asked:** "it should still be space themed, just be more engaging."

Session 12 had over-corrected into a sunny meadow: blue sky, green hills, cream
paper. That lost the space setting. This session keeps the shape language and puts
the space back.

**Produced (source):**
- `src/art/palette.ts` — `UI` set changed to deep space: navy cards, one cyan edge,
  near-white ink, and one lit cyan button.
- `src/art/ui.ts` — `glow()` added (nested low-alpha circles) so a nebula or a sun
  has no hard edge. `planetArc()` takes a rim colour. Text style accepts a
  background chip.
- `src/scenes/TitleScene.ts` — deep space: void, three soft nebulae, two star
  layers (one drifts), a far sun, a ringed world, a second distant world, one
  shooting star. The lit button and the cards stay.
- `src/scenes/EndingScene.ts` — space again, with a warm haze for the true ending.
- HUD, dialogue, sheet, pause, and map labels re-tinted to light ink on navy.
- `ART_DIRECTION.md` §4.6, §9 — the space interface values and rules.

**Design decisions, made on purpose:**
1. **Shape stays, colour changes.** Rounded cards and one lit button are what made
   the interface easy to read. Only the palette and the backdrop go back to space.
2. **Motion is the "engaging" part.** A drifting star layer and one shooting star
   make the title feel alive without a video or a heavy effect.
3. **Two worlds, not a horizon.** A ringed world and a far sun say "space" at a
   glance, and neither puts a hard line behind the text.
4. **Map labels get dark chips.** A light label on light grass was unreadable where
   it crossed a sign.

**Bugs the AI wrote and then had to fix:**
1. **Nebulae were hard discs.** Flat circles at 40 % alpha showed their edge. Fixed
   with `glow()`.
2. **A planet arc became speckle.** Its body was almost the same colour as the void,
   so only the land noise showed. The arc was removed from the title and ending and
   replaced with soft haze.
3. **A gold stripe across the ending.** A plain `fillRect` horizon read as a bar.
   Removed.
4. **Unused import and a missing text option.** `planetArc` stayed imported, and
   `backgroundColor` was not a typed option; `tsc` caught both.

**Verification actually run:** `tsc --noEmit` clean after each fix; 110 unit tests
pass; `npm run build` passes at 1,569 kB / 371 kB gzip; `qa-playthrough`, `qa-levels`,
`qa-rpg`, `qa-story`, `qa-save` and `qa-styleframes` all pass with no page or console
errors. Screenshots viewed: `qa/ui-title.png`, `qa/ui-hud.png`, `qa/ui-dialogue.png`,
`qa/ui-sheet.png`, `qa/ui-pause.png`, `qa/ui-ending.png`.

**Not done, stated plainly:** no human playtest. The map art is still the bright
meadow from the previous pass; only the interface changed.

**Human review:** _pending — team to say if the title screen now reads as space._

**Kept:** _pending._

### 2026-12-13 — Buffy (Freebuff) — Session 14: the map becomes a spacecraft deck

**Asked:** "Also the map should be spacecraft", then commit and push.

**Produced:**
- `src/art/tiles.ts` — rewritten. The meadow, hedge and town themes are gone. All
  three levels now use a spacecraft interior: riveted floor plates with corner
  bolts and floor grates, a lit walkway between the doors with a cyan strip and
  grating, bulkhead walls with rivets and one trim line, a cable run and vents
  along the top wall, and lamp pools on the walkway.
- Three decks, one language: `hull` (crash site: buckled plate, cable spills,
  debris), `hab` (port deck: lockers, crates, benches), `core` (containment:
  coolant tanks, pipe boxes, hazard stripes, warm emergency trim).
- `src/scenes/LevelScene.ts` — default theme is `hull`; map text is now light ink
  only, because every deck is dark. The dark/light branches were removed.
- `ART_DIRECTION.md` §8.1 — the zone table is now the three decks, and map text is
  light ink on dark steel.
- `README.md` — the look line names the spacecraft interior.

**Design decisions, made on purpose:**
1. **Steel on every level.** One material, three lights, so the levels stay one
   place: the wreck. Only the palette and a few props change.
2. **The walkway still lines up with the doors.** The lit band sits at y 300 to 440,
   the same band the doors use, so the route reads in one look.
3. **Light is soft.** Lamp pools are three nested low-alpha ellipses, not one flat
   oval with a visible edge.
4. **One accent per deck.** Cyan trim on the hull and the port deck, one warm
   emergency trim in the core, so the last level feels hotter.

**Bugs the AI wrote and then had to fix:**
1. **An unused local.** `walkBottom` was left in the scatter function; `tsc` caught it.
2. **Lamp pools read as fog patches.** The first version used one 300 px ellipse at
   4 % alpha, and its edge was visible on the deck. Replaced with three small ones.
3. **The core trim framed the screen.** Full-alpha orange on every wall top read as
   a border. Trim alpha dropped to 0.62.

**Verification actually run:** `tsc --noEmit` clean; 110 unit tests pass;
`npm run build` passes at 1,569 kB / 371 kB gzip; `qa-levels`, `qa-playthrough` and
`qa-rpg` pass with no page or console errors. Screenshots viewed: `qa/map-level-01.png`,
`qa/map-level-02.png`, `qa/map-level-03.png`.

**Not done, stated plainly:** no human playtest. The level 2 story is still the alien
town; only its floor is a deck now, so the text and the art need a team decision.

**Human review:** _pending — team to say if all three decks should be ship interior._

**Kept:** _pending._

### 2026-12-17 — Buffy (Freebuff) — Session 15: interface overhaul and new character skins

**Asked:** "overhaul the ui and skins".

**Produced:**
- `src/art/ui.ts` — rewritten draw helpers. Cards now have cut top-left and
  bottom-right corners, a top sheen, faint readout lines, corner ticks, and a
  coloured left rail for a live card. Buttons got a nested low-alpha halo and a
  sheen band. Bars are segmented pills. Chips are cut-corner tags. New helpers:
  `scanlines()`, `hudFrame()`, `keyCap()`.
- `src/art/actors.ts` — all three sprite skins redrawn on the same 16 x 24 grid.
  Player: rounded helmet, shoulder shade, chest badge, belt buckle, knee boots,
  and a life pack behind the shoulder in the side view. Crew: coat with a deep
  centre seam and a mint belt badge. Town folk: dark mantle, robe with a trim
  hem, two flat eye lights.
- `src/scenes/UIScene.ts` — live accent rails on the three HUD cards, and dark
  cut-corner plates behind the prompt, notices, the story line, and the cleared
  banner.
- `src/scenes/TitleScene.ts`, `DialogueScene.ts`, `CharacterScene.ts`,
  `PauseScene.ts`, `EndingScene.ts` — new card options, lit name plate and sized
  role tag plus choice row plates in dialogue, pip sockets and segmented XP bar
  on the sheet, key caps in pause, screen brackets on the title, and a stepped
  planet arc under the ending card.
- `ART_DIRECTION.md` §5 and §9, `README.md` look line — updated to match.

**Design decisions, made on purpose:**
1. **Overhaul the visual language, not the palette.** The deep navy, one cyan,
   and mint/coral meanings stay. Only the shapes and depth change, so every
   screen still reads as one console.
2. **Cut corners instead of round corners.** One shape across cards, chips,
   buttons, and key caps. It reads technical and still friendly.
3. **Skins means the character art.** No skin-picker system was added; the
   player, crew, and town folk sprites were redrawn, and the style frames use
   the same sprites.

**Bugs the AI wrote and then had to fix:**
1. **The dialogue role tag was too short.** "LAMP KEEPER" ran past its chip.
   The chip is now sized to the text on every render.
2. **Pause text overlapped the first key cap.** The subtitle and key rows were
   re-spaced inside the card.
3. **The ending planet read as noise.** The first arc was mostly hidden behind
   the card. It was moved down so a clean limb shows below the card.

**Verification actually run:** `tsc --noEmit` clean; 110 unit tests pass;
`npm run build` passes; `qa-story`, `qa-rpg`, `qa-levels` pass with no page or
console errors; `qa-styleframes` captures with no console errors. Screenshots
viewed: `qa/ui-title.png`, `qa/ui-hud.png`, `qa/ui-pause.png`, `qa/rpg-dialogue.png`,
`qa/rpg-character.png`, `qa/rpg-hud.png`, `qa/story-subtitle.png`,
`qa/ending-preserve.png`, `qa/ending-escape.png`, `qa/style-ship.png`.

**Not done, stated plainly:** no human playtest. The default monospace font is
still the system font; no bitmap font was added.

**Human review:** _pending — team to approve the cut-corner interface and the new sprites._

**Kept:** _pending._

### 2026-12-17 — Buffy (Freebuff) — Session 16: two new decks and player walk frames
**Asked:** commit and push the UI overhaul, then update sprites and make new levels that work.

**Produced:**
- Commit `8c3091f` pushed to `origin/main` (the Session 15 interface overhaul), before any new edits.
- `src/art/actors.ts` — second walk frame per player view (`PLAYER_FRONT_STEP`, `PLAYER_EAST_STEP`, same 16 x 24 grid, leading leg one pixel wider, torso unchanged) and an exported `ACTOR_GRIDS` table.
- `test/actors.test.ts` — new guard: every grid is 16 wide by 24 tall, uses only legend pixels, and the walk frame differs only below the waist.
- `src/data/levels/relay-ridge.ts` — new deck 2, The Relay Ridge (1 camera slot, 12 s cap, three puzzles from existing primitives only, Sol's relay log, clue `ridge-log`).
- `src/data/levels/ferry-dock.ts` — new deck 4, The Ferry Dock (2 camera slots, 12 s cap, three puzzles from existing primitives only, Bryn the ferry pilot, clue `gangway`).
- `src/data/levels/index.ts`, `level-01.ts`, `level-02.ts`, `level-03.ts` — chain now runs level-01 → relay-ridge → level-02 → ferry-dock → level-03; deck numbers 1–5. Town and ship keep their old ids, so saved games still name a known deck.
- `src/art/tiles.ts` — theme lookup maps the two new ids to the hull and port themes.
- `src/data/story.ts` — two new clues in the catalogue.
- `test/puzzles.test.ts` — positive and negative tests for all six new puzzles (deck 2 and deck 4 blocks).
- `test/builds.test.ts` — the five full-story builds now walk all five decks to the true ending.
- `test/level.test.ts` — every shipped deck must validate, and the chain must visit each deck once and end on the ship.
- `test/story.test.ts` — the clue-catalogue test now checks topics in all decks, not only the original three.
- `scripts/qa-playthrough.mjs`, `qa-levels.mjs`, `qa-save.mjs` — updated for the new chain and deck numbers (Relay Ridge follows deck 1; the title names level 3 for the town).
- `src/scenes/TitleScene.ts` — footer reads FIVE LEVELS · SIXTEEN PUZZLES.
- Docs: `README.md`, `PUZZLE_DESIGN.md` (six new puzzle specs plus status rows), `PROGRESSION.md` (XP table), `STORY.md` (decks, seventeen clues), `ART_DIRECTION.md` (walk frames, deck theme table), `ARCHITECTURE.md` (file tree, deck ids), `TEST_PLAN.md` (131 unit tests, 163 browser checks), `DEVELOPMENT_PLAN.md` (extra decks entry), `GAME_DESIGN.md` (level plan note), `AGENTS.md` (command comments).

**Design decisions, made on purpose:**
1. **Stable level ids, new deck numbers.** Renaming `level-02` and `level-03` would refuse every existing save; the new decks use descriptive ids and the HUD number follows story order.
2. **No new puzzle primitive.** Each new room is a new combination of plates, switches, consoles, AND gates, a timer gate, and latches. No rule in `core/` changed.
3. **Walk frames, not new art files.** The player gets two real stride frames per view; crew and town folk keep one grid. The hologram replays the recorded `anim`, so copies use the same frames.

**Bug the AI wrote and then had to fix:** two boot rows in each new walk grid were 15 characters wide instead of 16. The new `test/actors.test.ts` caught it in Node before any screenshot; the rows were widened to match the boot above.

**Verification actually run:** `tsc --noEmit` clean; `npm test` 131/131 pass; `npm run build` OK (1,581.20 kB / 374.25 kB gzip); all five Chrome QA scripts exit 0 (`qa-playthrough` 41 pass, `qa-levels` 33, `qa-rpg` 22, `qa-story` 39, `qa-save` 28), `qa-styleframes` OK with no console errors. Screenshots viewed: `qa/level-2.png` (Aerial Deck), `qa/level-4.png` (Crossing Gate with Bryn), `qa/style-planet.png` (updated player sprite).

**Not done, stated plainly:** decks 2 and 4 were not walked end to end with real key presses in Chrome; their puzzles are proven by unit tests and the five full-story builds, and `qa-levels` only loads each deck and checks spawn, camera, and slot count. No human playtest. The pivot to five decks goes beyond the three-level canon in `GAME_DESIGN.md` and needs a team vote.

**Human review:** _pending — team to approve the two new decks, the walk frames, and the deck renumbering._

**Kept:** _pending._
### 2026-12-17 — Buffy (Freebuff) — Session 17: concrete story and stronger dialogue
**Asked:** make dialogue better and a concrete storyline, then commit and push.

**Produced:**
- `STORY.md` — rewritten around concrete facts: the world Vesper, the town Lamplight, the Earth ship Halcyon, her lost launch on the crash site, the courier gig Kestrel and its cargo (forty doses of fever serum for Ansel Station), the deep store, the last charge, and the lantern core. Adds a deck-by-deck table (goal, what the player learns, how) and dialogue writing rules.
- `src/data/story.ts` — every clue note rewritten with names and numbers; both endings rewritten with the Halcyon, the launch, the medicine box and Bryn's ferry; one more clue line each for `ferry` on the escape ending and `waiting`/`one-charge` on the lantern ending.
- `src/data/levels/level-01.ts`, `relay-ridge.ts`, `level-02.ts`, `ferry-dock.ts`, `level-03.ts` — every greeting, reply, choice label, sign and beat rewritten for one concrete plot. The launch is now named as the wreck the pod hit, and Sol's camera is found there. Iri's launch beat names the Halcyon. Level 2 signs name Lamplight and Sol's post.
- `src/scenes/TitleScene.ts` — the premise now names Vesper, the forty doses of medicine, the Halcyon and the sound.
- `test/story.test.ts` — new guard "dialogue writing": every speaker has a greeting (260 characters or fewer), every reply fits the panel (280 characters, ends a sentence), every label fits the choice row (44 characters), every beat line fits one subtitle (120 characters).
- Docs: `README.md` (story summary, 132 tests), `TEST_PLAN.md` (test counts), `PUZZLE_DESIGN.md` (deck 2 and deck 4 story frames), `GAME_DESIGN.md` (implemented cast and places), `STORY.md`.

**Design decisions, made on purpose:**
1. **One ship, one launch, one crash.** The deck 1 rooms are the Halcyon's old launch, down forty years ago; the player's pod hit it and broke it open. That explains the camera, the crew plates and the crew voices on deck 1, and gives the player a reason to care about the crew.
2. **A job and a number.** The cargo is forty doses of fever serum for Ansel Station. The player wants to go home and to deliver the box; the choice in the vault costs one of those hopes.
3. **Writing limits in a test.** Text length limits now fail the unit tests, so a future edit cannot overflow the dialogue panel or the subtitle strip.

**Verification actually run:** `tsc --noEmit` clean; `npm test` 132/132 pass; `npm run build` OK (1,583.04 kB / 374.91 kB gzip); `qa-story` 39/39 and `qa-rpg` 22/22 in Chrome, exit 0, no console or page errors. Screenshots viewed: `qa/title.png` (new premise lines), `qa/rpg-dialogue.png` (Mora's new greeting), `qa/rpg-dialogue-reply.png` (Mora's reply), `qa/ending-preserve.png` (new lantern ending text). All fit.

**Not done, stated plainly:** not every NPC conversation was opened in the browser; the longer replies are held to the panel size by the new length test. No human read of the dialogue aloud. Decks 2 and 4 were not walked with real key presses.

**Human review:** _pending — team to read the new story in `STORY.md` and the dialogue in play, and to approve the names Vesper, Lamplight, Halcyon and Kestrel._

**Kept:** _pending._

