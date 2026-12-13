# GAMEPLAY_SYSTEMS.md

> **Status: PROPOSED — team approval needed.**
> This is the systems spec: loops, controls, rules, and numbers. Story, names, and tone stay in `GAME_DESIGN.md` and remain team-owned.
> Numbers here are starting values for playtesting, not final balance.
> **Built narrative is in `STORY.md`.** Dialogue, clues, story beats, and the ending
> rules exist and are tested; where this proposal disagrees, `STORY.md` and
> `PROGRESSION.md` describe what the repository actually does.

## 1. Core gameplay loop

The loop is one sentence: **you are one body and you need two.**

| Layer | Duration | Beats |
| --- | --- | --- |
| Moment | 10–40 s | See a blocked affordance → press Record → do one job → stop → the ghost repeats it → you do the other job → the way opens |
| Room | 3–8 min | Two or three chained puzzles that teach one new idea, then combine it |
| Level | 20–30 min | Enter → explore → solve a chain → meet an NPC → gain an ability → repair a ship part → exit |
| Game | 3–4 h | Three levels, ability growth, the crew's recordings, the choice |

The player must never be able to finish a room by recording a single action and waiting. Every puzzle needs the ghost and the player **at the same time, in two places**. That is the identity test for puzzle design.

Fail state: there is none. A stuck player can always recall their ghosts (Q) and reset the room's puzzle objects. No damage, no death, no lost progress. This keeps the game E-rated and keeps judges from getting stuck.

## 2. Controls and interaction

| Action | Keyboard | Mouse | Notes |
| --- | --- | --- | --- |
| Move | A / D or ← → | — | No jump. Jumping adds art, animation, and puzzle ambiguity for no gain. |
| Interact | E | click object | One context verb. No verb menu. |
| Grab / drop | F | — | Only on grabbable props |
| Record start / stop | R | click camera icon | Toggle |
| Recall ghosts | Q | click HUD | Despawns all ghosts |
| Sync ghosts | Q twice | — | Restarts all ghosts at t=0, so loops align |
| Ability | 1–3 | click HUD slot | Camera modules only |
| Inventory | Tab | — | |
| Pause / options | Esc | — | |
| Begin (title screen) | E / Enter / Space | click | Starts level 1 from nothing |
| Quit to title | Q while paused | — | Saves where you stand, then returns to the title |
| Advance dialogue | Space / E | click | Choices: 1–3 or click |

All keys remappable in `SettingsSystem`. Prompts use the player's remapped key name, not a hardcoded letter.

**InteractionSystem:** every tick it gathers interactables within reach, keeps those whose `canInteract(ctx)` passes, sorts by (priority, distance), and returns one. The HUD shows that one prompt. No raycast, no physics query — a sorted list is deterministic and testable.

**Rule:** an interactable declares `requires`. If a requirement fails, the prompt changes text (for example "needs power") instead of hiding. Hiding affordances teaches nothing; a stated block teaches the puzzle.

## 3. Hologram system

### 3.1 Recording

> **As built in M1:** the recorder stores your pose once per 60 Hz tick (x, y, facing, animation) plus every press you made, with tick stamps. The earlier plan stored an intent stream; the reasons for the change are in `ARCHITECTURE.md` §5.1. The cap is **12 s** in levels 1 and 2 and **5 s** on the damaged ship in level 3, set per level by `recordingCapMs`. One recording is kept in memory.

- Press R to start. Recording starts wherever you stand.
- Recording stops on R, or automatically at the cap.
- A recording shorter than 0.35 s is thrown away, never stored.
- Starting a recording does **not** dismiss a running hologram. Copies loop while you record the next plan, which is what makes layered solutions possible. A ghost can never change what you record: it cannot push you and it does not touch your camera.
- Longest recording: 12 s in levels 1 and 2, 5 s in level 3. A save keeps the character, not the recording, so a reload starts with an empty camera. The 20 s / 30 s plan was never approved.
- Hologram slots: 1 in level 1, 2 from level 2. Deploying at cap replaces the oldest copy, so you are never blocked and never lose the stored recording.
- Max saved recordings per level: 8 (M3). Oldest is dropped, with a warning, never silently.

### 3.2 Replay

- A ghost plays its Intent log at a fixed 60 Hz logical tick.
- On spawn, the ghost starts at t=0. Ghosts loop while active.
- At the end of the log, the ghost snaps to the recorded end state, then restarts. The snap prevents drift from accumulating into a puzzle failure.
- Ghost speed is capped at the player's max speed. A ghost can never tunnel through a wall.
- A ghost cannot record and cannot be recorded.

### 3.3 Rules that keep puzzles fair

| Rule | Reason |
| --- | --- |
| 1 ghost active by default, 2 with the Echo module | Readability. Two ghosts plus the player is the most a player can track. |
| Ghosts collide with walls, props, and the player | They must be able to hold a door or block a beam |
| Ghosts do not collide with each other | Ghost-ghost wedging is unreadable and causes deadlocks |
| Ghosts cannot pick up an item the player holds | Blocks duplication exploits |
| A ghost that presses a plate holds it only while standing on it | Keeps the signal graph honest |
| Ghosts despawn on room exit, checkpoint load, and recall | No stale state across rooms |
| Ghosts are visually distinct: tint, edge glow, scanline overlay, plus a sound | Must be readable for colour-blind players |

### 3.4 The two puzzle objects that make the mechanic special

1. **Ghost slot** — a socket that only accepts a hologram (it reads a memory signature). A real body in it does nothing.
2. **Body slot** — the opposite: accepts only the living player, rejecting holograms.

Placing these in one room forces the player to split their attention. They are cheap to build and they carry the theme: the copy is not the original, and sometimes the machine knows.

## 4. Puzzle object architecture

Reusable primitives. Each is a thin Phaser view plus a `WorldState` record plus a signal output.

| Primitive | Signal | Purpose |
| --- | --- | --- |
| PressurePlate | on while weight ≥ min | The basic "hold this" |
| Lever | latched toggle | State that survives a ghost leaving |
| Door | opens while driven signal is on | Output |
| Relay (AND / OR / NOT) | logic | Composes plates without new code |
| Timer | on for N ms after a rising edge | Teaches timing |
| PushableBlock | none (mass + cover) | Second body, heavy |
| PowerSocket | powers a circuit branch | Gates a room |
| MemoryTerminal | opens a dialogue with a crew ghost | Story hook inside a puzzle |
| MovingPlatform | moves while driven | Spatial puzzles |
| FieldWall | blocks passage while on | Harmless hazard, E-rated |
| WardLock | needs a stat or ability | Progress gate |

**How a new puzzle is built:** place primitives in the level editor data, wire them in the signal graph, set a win condition. No new TypeScript. If a puzzle needs a new primitive, that is a design review, not a quick patch.

**Win condition** is data: `{ when: 'signal:gate3', then: 'unlock:exit-a' }`. `PuzzleRules` evaluates it against `WorldState` only.

## 5. Attributes and progression — see `PROGRESSION.md`

> **Superseded.** The four-stat proposal below was never approved and never built.
> The shipped system is three attributes (Holography, Engineering, Communication)
> with three ranks each, documented and tested in `PROGRESSION.md`.
>
> The shape it kept: a rank must change **what the player can do**, XP comes only
> from unique content, and one point is granted per character level.

The paragraph below is kept only as a record of the rejected proposal.

| Stat | Affects | Puzzle use |
| --- | --- | --- |
| **Poise** | Carry weight, push speed, hold resistance | Move a heavier block, hold a heavy door open |
| **Signal** | Recording length, ghost count, ghost stability | Longer recordings, a second ghost |
| **Insight** | Reveal hidden interactables, read alien glyphs | See a hidden panel, decode a lock hint |
| **Empathy** | Crew dialogue access, deeper responses | Unlock the crew's side of the story, which the good ending needs |

- XP comes only from unique content: first solve of a puzzle, first discovery, key conversation. No repeatable XP, so no grinding. **(Kept.)**
- Level cap: 6. **(Rejected: the cap is 5, so a 20–30 minute game pays 3–4 points.)**
- Abilities unlock at story points, not from XP. **(Rejected: the tool and the reboot code are quest rewards, and the attributes come from XP.)**
- XP curve: 0, 100, 250, 500, 850, 1300. **(Rejected: the curve is 0, 100, 250, 450, 650.)**

## 6. Dialogue and quests — see `PROGRESSION.md` §4

> **As built:** one flat topic list per NPC in the level file, with a requirement
> and an optional grant. Quests are objectives that fire on a signal or a flag.
> There is no dialogue graph and no separate quest file. The rest of this section
> is the earlier proposal.

- Dialogue is a graph in `src/data/dialogue/`, one file per character. Every line is a key in `strings.ts`.
- Branches can require a flag, a stat, an item, or a level. Branches can set flags.
- No timed choices. No dialogue failure states.
- **Quests are derived, not stored.** A quest is `{ id, objectives: [{ flag }], reward }`. `QuestTracker` reads flags and reports progress. One source of truth, no desync bugs.
- Quest count: 3 main per level, at most 2 optional per level. Any more than that is scope the team cannot afford.

## 7. Inventory, currency, equipment — see `PROGRESSION.md` §5

> **As built:** tools are a flat list on the profile, credits exist as the town's
> only currency, and equipment is not a separate system. The plan below voted to
> cut currency; the brief for the town requires it, so it was built small (two
> optional items, no repeatable income).

### 7.1 Inventory
- 8 slots. Items are data records with `id`, `name`, `desc`, `usableOn`.
- Items are effectively named flags with a face. Keys, fuses, a crew badge, a lens.
- `useItemOn(target)` returns a result and sets a flag. No drag-and-drop crafting.

### 7.2 Currency — **recommend cutting it**
Currency is not in the original brief. It would need a shop, prices, an economy, and sinks. Three levels cannot support one well.

**Recommendation:** no currency. Camera modules come from story progress and from exploring. If the team insists, the minimum viable version is: one currency ("salvage"), one terminal, three fixed purchases, no shop UI, no prices shown anywhere else. That is a day of work. A real economy is a week that the puzzles need more.

### 7.3 Equipment — **recommend folding into abilities**
No combat, so no weapons or armour. "Equipment" would be a second inventory with no purpose. The camera's modules **are** the equipment: Echo (second ghost), Lens (reveal), Stabiliser (longer recording). One system, one UI, less code.

## 8. Game state and checkpoints

> **As built:** one slot in `localStorage`. The shape and the checks are in `ARCHITECTURE.md` §5.7.

- The profile is plain data and is the saved part: experience, ranks, credits, tools, flags, clues.
- Puzzle state is per-room and **not** saved. It rebuilds from the level file, exactly as a floor reset does.
- Checkpoints are room entries. There is no manual save, so a judge cannot forget to save.
- On load: the saved deck and room load fresh, with no holograms and no recording; the character returns as it was.
- A damaged or old save is refused with a plain sentence on the title screen, then dropped. The game still starts.
- One ending ends the run and clears the save, so continue never lands after the story.

## 9. Level transitions

- One `LevelScene` handles all three levels, driven by a `LevelData` file.
- An exit trigger carries `{ to: levelId, entry: 'from-town' }`. Levels load whole; no streaming.
- Transition = fade out (300 ms), load, fade in. The player position is the named entry point, not a saved position.
- Returning to a solved room must not re-run one-time story beats. Those are flag-guarded.

## 10. Story flags and endings

- Flags are a typed union in `core/flags.ts`. A typo is a compile error.
- Namespaces: `story.*`, `puzzle.*`, `npc.*`, `ship.*`.
- Endings come from one pure function:

```ts
resolveEnding(state): 'escaped-alone' | 'saved-crew'
// needs: ship repaired, crew memories transferred >= required, final choice flag
```

- The good ending must be **earned and visible**: Empathy reveals the crew's side, the MemoryTerminal puzzles recover them, the ship needs one extra repair that only helps the crew. The player should understand the alternative before they choose it.
- The choice itself is a dialogue node at the end of level 3. One screen, two clear options, no hidden timer.
- Ending text and credits: `EndScene`, driven by the resolver result.

## 11. What is deliberately not built

| Cut | Why |
| --- | --- |
| Combat, enemies, health | Not in the design. Would double the schedule. |
| Jumping | Art and animation cost, plus puzzle ambiguity |
| Currency and shops | No room for an economy in three levels |
| Equipment slots | Duplicates abilities |
| Ghost-ghost collision | Unreadable, causes deadlocks |
| Custom shaders | Weak-GPU risk; tint and overlay are enough |
| Procedural levels | Hand-built puzzles are the product |
| Multiple save profiles | One autosave chain is enough for a judge |
| Settings menus beyond 6 options | Each option is a test case |
