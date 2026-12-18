# ARCHITECTURE.md

> **Status: five-deck slice built and verified.**
> The title screen, recording, replay, the puzzle framework, progression, dialogue,
> story beats, and both endings work.
> Gameplay rules: `GAMEPLAY_SYSTEMS.md`. Story: `STORY.md`. Milestones: `DEVELOPMENT_PLAN.md`.

## 1. Stack

| Layer | Choice | Version | Why |
| --- | --- | --- | --- |
| Engine | Phaser 3 | 3.90 | Team mandate. Scenes, input, graphics primitives. |
| Language | TypeScript strict | 5.6 | Data passes between many systems; the compiler is the cheapest test. |
| Build | Vite | 5.4 | Static output, no server at runtime. |
| Tests | Vitest | 2.1 | Runs in Node, same config as Vite. |
| Browser QA | puppeteer-core | 26.1 | Drives the installed Chrome for a real playthrough. Dev-only. |
| Save | `localStorage` | — | One slot, version 1. Written on room entry. |

Measured production build at M1: **1.5 MB** of JS, **348 KB** gzip, one file. Well inside the 25 MB budget.

## 2. Four layers, one direction

```
data/       typed content: level files, keymap
  ↓
core/       rules and state. NO Phaser import. Runs in Node.
  ↓
systems/    glue: input source, session handle
  ↓
scenes/     presentation only: draw state, send input
```

Checks that enforce this (in `test/boundary.test.ts`, all passing):
1. `src/core` contains no `from 'phaser'`.
2. No file in `src/scenes` imports another scene.
3. Scenes do not assign `player.x`.

A guard that has never failed proves nothing. Rule 1 was shown to fail by adding a Phaser import to `core/`, and rule 2 by a temporary scene import; both failures were confirmed before the imports were removed.

## 3. Communication

| Channel | Use |
| --- | --- |
| Direct call | LevelScene → `Sim` methods (`step`, `startRecording`, `deployHologram`, `resetFloor`) |
| `session` module | Scenes share the running `Sim` without importing each other |
| Read-only state | UIScene reads `sim.state` and draws. It never writes. |

`EventBus` is planned but not needed yet: with three systems there is nothing to decouple. Adding it now would be complexity without a buyer.

**The shell (added after the story):** `TitleScene` is the only way into a run. It draws the
premise and the controls, then starts level 1 with a cleared `session`. Both exits return to
it — `ESC` on the ending screen, and `Q` on the pause screen — so the game opens and closes
at the same place. It reads `session` and the keymap only; it holds no rules.

## 4. File tree (actual)

```
index.html                  page shell, inline favicon
src/
  main.ts                   Phaser config, scene list
  vite-env.d.ts             dev debug handle type
  core/                     NO phaser imports
    geometry.ts             Rect, overlap, gap, moveWithCollision
    constants.ts            tick rate, sizes, speeds, recording caps
    stepper.ts              fixed-step accumulator with slow-frame cap
    recording.ts            Recording type, samplePose, event helpers
    level.ts                LevelData types + validateLevel
    profile.ts              XP, ranks, credits, tools, flags, requirements
    story.ts                ending ids, ending conditions, clue helpers
    save.ts                 the save shape, its version, and every check on it
    world.ts                runtime state factory and helpers
    sim.ts                  all gameplay rules, one step per tick
  systems/
    inputSource.ts          keymap → InputFrame, latched presses
    saveStore.ts            localStorage read, write, clear — all guarded
    session.ts              shared Sim handle, profile, last save tick
  scenes/
    BootScene.ts            remove loader, show the title (or level 1 with ?play=1)
    TitleScene.ts           the front door: name, premise, controls, begin
    LevelScene.ts           input routing, stepping, camera, world drawing
    UIScene.ts              HUD: recorder, hologram, prompt, notices, story line
    PauseScene.ts           pause overlay, resume and reset
    DialogueScene.ts        NPC panel and choices
    CharacterScene.ts       character sheet, clues, point spending
    EndingScene.ts          ending text, a new run, or the title screen
  data/
    keymap.ts               action → keys, control hints
    story.ts                clue catalogue and ending text
    levels/index.ts         level registry: LEVELS, FIRST_LEVEL, levelById
    levels/level-01.ts      deck 1, Crash Site (id level-01)
    levels/relay-ridge.ts   deck 2, Relay Ridge (id relay-ridge)
    levels/level-02.ts      deck 3, Alien Town (id level-02 kept for saves)
    levels/ferry-dock.ts    deck 4, Ferry Dock (id ferry-dock)
    levels/level-03.ts      deck 5, Abandoned Ship (id level-03), ends the story
test/                       131 unit tests
scripts/qa-playthrough.mjs  real-browser playthrough of level 1, 40 checks, screenshots
scripts/qa-levels.mjs       loads every deck in Chrome, 33 checks, screenshots
scripts/qa-rpg.mjs          town, dialogue, sheet, 21 checks
scripts/qa-story.mjs        title screen, both endings, restart, quit to title, clues, a beat, 39 checks
scripts/qa-save.mjs         save, reload, continue, new run, a damaged file, 27 checks
qa/                         screenshots (gitignored, regenerate with npm run qa)
```

## 5. Key contracts

### 5.1 Recording — sampled poses plus press events

**This changed from the M1 proposal, on purpose.** The earlier plan stored an intent stream and re-simulated it. The implementation stores pose samples instead. Reasons:

- Positions are authoritative. If a puzzle needs the ghost exactly on a plate, sampling the real position removes a whole class of drift bugs.
- Playback is a pure function of time. There is nothing to re-simulate, so frame rate cannot affect a replay.
- Interaction events stay semantic: the ghost fires `targetId`, so it still cannot trigger a machine by walking past it.

Trade-off: recordings are bigger than intent logs (about 4 numbers per 16.7 ms). With a 12 s cap a full recording is under 60 KB in memory, and only the latest is kept. Level 3 caps recordings at 5 s. Save-file size becomes a real question at M3, not now.

```ts
interface RecordedFrame { x: number; y: number; facing: -1|1; anim: 'idle'|'walk' }
interface RecordedEvent { tick: number; kind: 'down'|'up'; targetId: string }
interface Recording { frames: RecordedFrame[]; events: RecordedEvent[]; startPos: Vec2 }
```

`samplePose(rec, timeMs, loop)` blends between neighbouring frames. Loop mode wraps time; one-shot mode clamps. Both are covered by tests.

**Two holograms (implemented):** `state.holograms` is an array and `state.hologramCap` comes from the level (`hologramSlots`). `advanceHologram`, plate contact and the draw pass all loop over it. `deployHologram` replaces the oldest copy at cap. The cap is 1 in level 1 and 2 after that.

**Rules that follow from more than one copy:** each hologram holds machines only for its own replay (released at its own loop point), and two holograms never collide with or block each other. Starting a new recording does not dismiss a running copy, so a plan can be built on top of an earlier one. Both rules are covered by `test/sim.test.ts` and `test/puzzles.test.ts`.

### 5.2 Sim — one step, one tick

```ts
sim.step({ moveX, moveY, interactDown, interactHeld })
```

Order inside a step: tick timers → move player with collision → advance hologram → handle interaction → evaluate world → capture recording frame → check exit.

`evaluate()` recomputes every signal, plate, door, and the interaction prompt from positions. Doors open when a signal is true, when a cycle drives them, or when the player is inside them (the anti-trap rule).

### 5.3 Puzzle signals

`channels: Record<string, boolean>` is rebuilt each step from plates, consoles, and switch pulses, then gates, then latches, then doors. Everything a puzzle needs is data:

```ts
plate_hold  ──channel 'hold'──▶ door_hold
sw_pulse    ──'pulse_raw'──┐
con_power   ──'power_raw'──┴─AND─▶ 'pulse_gate' ──latch──▶ door_pulse
cyc_airlock ──stage──▶ door_airlock_inner / door_airlock_outer
```

`validateLevel()` rejects duplicate ids, doors listening to signals nothing produces, gates reading unknown signals, cycles driving unknown doors, and a spawn inside a wall. A broken level fails at load with a named error.

### 5.4 Input — why presses are latched

Phaser clears a key's `_justDown` flag on key up. A tap that starts and ends inside one frame is therefore invisible to `JustDown`. This was found in the browser QA run: about one press in three was silently dropped, and the same code worked on a retry.

Fix: `InputSource` listens to Phaser's `keydown` event and stores the key codes. `justPressed(action)` consumes that latch. A press now survives regardless of when the release arrives. Repeat events are ignored so a held key cannot retrigger a toggle.

Movement still reads `isDown`, which is unaffected.

### 5.5 Level data

```ts
interface LevelData {
  id, name, size, spawn, rooms[], walls[],
  doors[], plates[], machines[], gates[], latches[], signs[], exit,
  npcs[]?, objectives[]?, beats[]?
}
```

A new puzzle is new data. M1 built three puzzles with zero new gameplay classes after `sim.ts` was written.

### 5.6 Story and endings

Narrative is data, like puzzles:

- `NpcTopic` is the whole dialogue system: a label, a reply, an optional
  `Requirement`, and optional grants (`xp`, `credits`, `spend`, `tool`, `flag`,
  `clue`). A locked option is shown with its reason. A `once` topic sets
  `topic:<npc>:<id>` and disappears.
- `ObjectiveDef` pays XP, credits, tools, and flags once when a signal or a flag is
  true. The payout is stored as `objective:<id>`, so a reset or a replay cannot pay
  twice.
- `StoryBeatDef` is one or two lines with a speaker, fired once on a signal or a
  flag. `sim.ts` queues them into `state.subtitle`; `UIScene` draws the current
  line for three seconds. No pause, no cutscene.
- Clues are flags (`clue:<id>`) catalogued in `data/story.ts`. `CharacterScene`
  lists what was found; `endingText()` adds extra lines for matching clues.
- Endings are machines. `reb133` (reboot) is a sequence: the code requirements are
  checked on the press, then the `needsSignals` plates must stay lit for `holdMs`.
  `reb134` (energy redirect) has `endsGame` and `confirm`, so the first press arms
  it and the second commits. `sim.finish()` sets `state.ending`, one flag per
  ending, and the phase's completion; `LevelScene` opens `EndingScene` instead of
  changing level.
- `core/story.ts` holds the ending ids and `endingChecks(profile)`; tests and any
  future UI read the same function, so the condition cannot drift from the text.

### 5.7 Save

One slot in `localStorage` under `holo-deck-save`, version `1`.

```ts
interface SaveData { version: number; savedAt: string; levelId: string; roomId: string; profile: PlayerProfile }
```

- `core/save.ts` owns the shape and every check. `loadSave(text, knownLevel)` returns
  `empty`, `unreadable` with a reason, or `ok`. No browser call lives in `core/`.
- `systems/saveStore.ts` owns `localStorage` and nothing else. Every call is inside
  `try`, because private mode and a full store both throw. A failed write is reported as
  `false` and play continues without a save.
- **What is saved:** the profile (experience, ranks, credits, tools, flags, clues) and the
  deck and room. **What is not:** puzzle state, recordings, and the transcript. A resumed
  room rebuilds from its level file with `createState`, so no object can be restored into
  an impossible state. This is the same rule a floor reset uses.
- **When it writes:** on level entry, on every room change, and on quit from the pause
  screen. A level change writes the new deck. `EndingScene` clears the slot, because the
  story is over.
- **On load:** the title screen offers continue, names the deck, and starts `LevelScene`
  with `{ levelId, roomId }`. An unknown room falls back to the level spawn. A refused
  save shows its reason on the title screen and is dropped; the game then starts clean.
- The HUD shows `PROGRESS SAVED` for about 1.6 s after a write, from `session.savedTick`.

## 6. Determinism and performance

- All rules run at a fixed 60 Hz (`TICK_MS`). Rendering is decoupled.
- `FixedStepper` turns frame time into whole steps and caps a slow frame at 5 steps, so a stall skips time instead of spiralling. Tested.
- Playback reads time, not history, so two runs of the same recording produce byte-identical pose streams. Tested.
- Camera: one screen per room (1280×720 view, 3 rooms of 1280×720). The whole puzzle is always on screen.
- Target: 60 fps, under 150 draw calls, under 1000 objects. M1 draws the world with one `Graphics` object per frame, which is far inside budget.

## 7. Not built yet

Inventory beyond tools, asset pipeline, audio, accessibility settings, the optional false ending. Each has a milestone in `DEVELOPMENT_PLAN.md`.

A save has one slot and no timestamp choice. There is no manual save, and no restart from
mid-room: a resumed room starts at its entrance.

Known gap: decks 2 to 5 have no full real-key playthrough. `qa-story` places the player at the vault and at both ending consoles, so the endings are browser-verified, and `qa-levels` loads every deck, but the routes through the new decks and through Power Routing and Containment are proven by unit tests and full-story builds only.

Deck order lives in `data/levels/index.ts`. The `number` shown in the HUD is the deck order; the `id` is the stable save key. Decks 2 and 4 use the ids `relay-ridge` and `ferry-dock`, and the town and ship keep `level-02` and `level-03`, so existing saves stay valid.
