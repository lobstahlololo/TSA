# PUZZLE_DESIGN.md

> **Status: all sixteen puzzles built and verified.**
> Sixteen puzzles across five decks, all playable. `test/puzzles.test.ts` holds a positive and a negative test for each essential rule; `scripts/qa-playthrough.mjs` plays deck 1 in a real browser and checks the level change.
> Numbers in brackets are the implemented object ids in the level data. Decks 2 (Relay Ridge) and 4 (Ferry Dock) were added on 2026-12-17 at the team's request; the original deck ids (`p111`…`p133`) did not change, so their numbers still read level 1 / town / ship.

## Design rules

1. **A puzzle is a sentence, not a lock.** One idea per room. If the player cannot say what the room wants in one line, the room is badly built.
2. **Two places at once.** Every hologram puzzle must need the ghost and the player doing different things at the same time. A puzzle that needs only the ghost is a fetch quest.
3. **Teach, then combine.** A new rule appears in a room where nothing else is happening, then returns in a room where it is not the only thing.
4. **No build gate on the critical path.** Ability rewards make puzzles easier or faster. They never gate the main line.
5. **No passwords, no pixel hunts.** Every required object is visible from the room's entry point, or revealed by a sign the player can read.
6. **Reset is always safe.** T resets the room, keeps the last recording, and returns the player to the room entry. No puzzle can trap the player permanently.

### The five verbs

`move` · `interact` (press or hold) · `record` · `deploy` · `dismiss`

Everything in the game is built from these five plus three object behaviours: a plate reacts to presence, a switch reacts to a press, a console holds while pressed.

---

# Level 1 — The Crash Site

**Purpose:** teach the whole game. The player learns movement, interaction, the camera, and the idea that a copy is not the original.
**Camera slots:** 1. **Recording cap:** 12 s.
**Rooms:** Wake Deck → Camera Bay → Signature Hall → Twin Lock.

## 1.1 Wake Deck — "Stuck Hatch" `[p111]`

| Field | Detail |
| --- | --- |
| **Purpose** | Teach movement and interaction. Give the player a reason to want the camera. |
| **Layout** | A sealed pod interior, 20 × 11 tiles. One hatch on the right wall, one lever beside it. The crashed ship is visible through a window on the far wall (background only). |
| **Initial conditions** | Player spawns at the left. Hatch is shut. Lever is unpowered but usable. |
| **Mechanics** | move, interact (press). |
| **Intended solution** | Walk to the lever, press E. The pulse latches the hatch open. Walk through. |
| **Alternatives** | None. This room is a corridor, not a puzzle. |
| **Teaches** | E interacts. A press is momentary. A latch holds. |
| **Difficulty** | 1 of 5. |
| **Time** | 20 s. |
| **Hints** | (1) The prompt appears when you are close. (2) The lever has a light. (3) Hold E on the lever. |
| **Softlocks** | None. The lever is always reachable. |
| **Acceptance** | Walk right, press E near the lever, hatch opens permanently, player crosses. No recording needed. |

## 1.2 Camera Bay — "Two Hands" `[p112]`

| Field | Detail |
| --- | --- |
| **Purpose** | First hologram. The mechanic must land within one minute of picking up the camera. |
| **Layout** | A wide bay. A plate on the floor at mid-left, a heavy bulkhead door at the right. The camera sits on a pedestal the player walks over (story pickup, sign only in this prototype). |
| **Initial conditions** | Door shut. Plate unpressed. One camera slot available. |
| **Mechanics** | record, deploy, plate contact. |
| **Intended solution** | Stand on the plate, press R, walk nowhere for two seconds, press R again, press Q. The ghost stands on the plate. Walk to the door while the ghost holds it. |
| **Alternatives** | Record a longer route that ends on the plate: also works. |
| **Teaches** | Your body is one body. A recording is a second body that keeps doing what you did. |
| **Difficulty** | 2 of 5. |
| **Time** | 90 s. |
| **Hints** | (1) The plate needs weight and you are in one place. (2) Record yourself standing on it. (3) R records, R stops, Q replays. |
| **Softlocks** | None. The player can always re-record. |
| **Acceptance** | Record 2 s on the plate, deploy, walk to the door: it opens on the ghost's hold and the player crosses. Without a hologram the door never opens. |

## 1.3 Signature Hall — "Not You" `[p113]`

| Field | Detail |
| --- | --- |
| **Purpose** | The first twist of the mechanic: a plate that only reacts to a hologram. |
| **Layout** | A tall hall. A plate fenced by two posts carrying a blue scanner bar. Door at the right. Scorch marks on the wall: the old crew tried this. |
| **Initial conditions** | Plate reads "no signature" while the player stands on it. |
| **Mechanics** | Same as 1.2, but the plate accepts only a hologram. |
| **Intended solution** | Record standing on the plate, deploy, and do NOT stand on it yourself. The ghost's memory signature opens the door. |
| **Alternatives** | None needed; this room is the teaching room for the rule. |
| **Teaches** | A copy carries the right signature and the wrong weight. The machine knows the difference. Thematically: the crew's copies will count as them. |
| **Difficulty** | 2 of 5. |
| **Time** | 60 s. |
| **Hints** | (1) The plate says NO SIGNATURE while you stand on it. (2) The ghost has a signature. (3) Record on the plate, deploy, step off. |
| **Softlocks** | The player cannot become stuck: the entrance stays open and T resets. |
| **Acceptance** | Player alone never opens the door. Player + recording does. Test asserts both. |

## 1.4 Twin Lock — "Both At Once" `[p114]`

| Field | Detail |
| --- | --- |
| **Purpose** | The first puzzle that needs two bodies in two places at the same moment. |
| **Layout** | Long room. A physical plate on the left, a scanner plate on the right, a door at the centre-right. Both feed one AND gate. |
| **Initial conditions** | Both plates unpressed. One hologram slot. |
| **Mechanics** | Two plate types, AND gate, timing. |
| **Intended solution** | Record yourself walking from the physical plate to the scanner plate, then deploy: at second 0 the ghost is on the physical plate, at second ~2 it is on the scanner. The player stands on the physical plate in the meantime? No — the ghost covers both at different times, so the player stands on the physical plate when the ghost reaches the scanner. Simplest correct line: stand on the physical plate, deploy the recording that ends on the scanner. Both are pressed at that moment. |
| **Alternatives** | Record the scanner and stand on the physical plate. Both orders work: the room tests simultaneity, not a specific route. |
| **Teaches** | Two signals must overlap in time. A recording is a schedule, not a switch. |
| **Difficulty** | 3 of 5. |
| **Time** | 2 min. |
| **Hints** | (1) One body cannot press two plates. (2) The door watches both plates at the same time. (3) Let the ghost take the far plate, and stand on the near one yourself. |
| **Softlocks** | If the player stands on the wrong plate the door shuts. Always recoverable by moving. |
| **Acceptance** | Door open only while both plates are pressed during the same tick. Player crosses. Test asserts the door is shut with the player on one plate and no hologram. |

---

# Level 2 — The Relay Ridge

**Purpose:** a short bridge deck between the pod and the town. It teaches two ideas the town and the ship use: a held console is a signal, and two different signals must be true in the same tick.
**Camera slots:** 1. **Recording cap:** 12 s.
**Story frame:** Sol built the ridge mast to listen for a courier pod. The town thinks it is a weather lamp. The mast heard your pod come down; opening the relay room sends your call home.

## 2.1 Aerial Deck — "Hold the Winch" `[p211]`

| Field | Detail |
| --- | --- |
| **Purpose** | Teach the held console with the camera, alone in a room. |
| **Layout** | One winch console at x 360, the ridge hatch in the divider at 1240. |
| **Intended solution** | Record holding E on the winch for about a second, stop, deploy. The copy holds the console; walk through the hatch. |
| **Teaches** | A console is a hold, not a press. A recording can hold it for you. |
| **Difficulty** | 2 of 5. **Time** | 45 s. |
| **Hints** | (1) The hatch reads the winch directly. (2) Holding E keeps it on. (3) Let the copy hold it. |
| **Acceptance** | A recorded hold opens the hatch. A single tap opens nothing. |

## 2.2 Mast Deck — "Handshake" `[p212]`

| Field | Detail |
| --- | --- |
| **Purpose** | Two different signals must overlap in one tick. |
| **Layout** | Feed mast console at x 1420, relay striker switch at x 2140, mast gate in the divider at 2520. |
| **Intended solution** | Record a tap on the striker, deploy. Walk to the feed mast and hold E. The copy's pulse lands while the console is held, the AND gate sets the latch, the gate stays open. |
| **Alternatives** | Hold the console first, then deploy the recording with Q. Any tap timing that overlaps a loop works. |
| **Teaches** | A pulse lasts 0.7 s. Two bodies make two signals meet. |
| **Difficulty** | 3 of 5. **Time** | 2 min. |
| **Hints** | (1) The striker fires on a press only. (2) The mast hums while held. (3) One body cannot do both in time. |
| **Acceptance** | Ghost pulse plus held console opens it. Pressing the striker and running to the console does not. |

## 2.3 Relay Room — "Key, Pad, Key" `[p213]`

| Field | Detail |
| --- | --- |
| **Purpose** | One recording can carry a sequence: a press, then a body on a pad. |
| **Layout** | Key A switch at x 2680, relay pad at x 2900, key B switch at x 3260, relay door at 3500. |
| **Intended solution** | Stand at key A, start recording, tap E, walk to the pad and stand still for about 1.5 s, stop, deploy. Walk to key B and press E when the copy is on the pad. Key A's latch is already set, key B's pulse lands while the pad is lit, the door latches open. |
| **Alternatives** | Any recording that presses A before standing on the pad works. A short wait on the pad still works if the press is timed well. |
| **Teaches** | Time is the resource. A recording is a route and a schedule, not just a position. |
| **Difficulty** | 4 of 5. **Time** | 4 min. |
| **Hints** | (1) Key A wakes the pad. (2) Key B needs the pad lit on the same tick. (3) The copy can press A and then stand on the pad. |
| **Softlocks** | None. Key A stays latched, and the pad can always be lit again by a new recording. |
| **Acceptance** | A ghost that presses A then rests on the pad, with a hand on key B, opens the door. Key B with no body on the pad opens nothing. |

---

# Level 3 — The Alien Town

**Purpose:** raise the ceiling. The camera gains a second slot; puzzles become social and temporal.
**Camera slots:** 2. **Recording cap:** 12 s.
**Story frame:** the town's lamplighter gives the camera a second buffer in exchange for light, setting up the town's dependence on the crashed crew's technology.

## 2.1 The Lamplighter `[p121]`

| Field | Detail |
| --- | --- |
| **Purpose** | Introduce a window that closes: a signal that stays on for two seconds after a press. |
| **Layout** | A lamp relay at x 500, the gate in the divider at 1240. 704 px apart: a 3.7 s walk, longer than the two-second window. |
| **Initial conditions** | Gate shut. Timer idle. |
| **Mechanics** | Switch (pulse), timer gate (2 s, no latch), door driven directly by the light. |
| **Intended solution** | Record the relay press (press E, then stand for about 3.5 s so the loop is longer than the window). Deploy. Walk to the gate while the light is off, then step through when it comes on. |
| **Alternatives** | Any recording longer than the 2 s window works. A shorter recording leaves the light permanently on and removes the puzzle, which is a fair lesson too. |
| **Teaches** | Some signals expire. A recording can be a clock you borrowed. |
| **Difficulty** | 3 of 5. |
| **Time** | 3 min. |
| **Hints** | (1) The gate shuts on its own. (2) You cannot press the relay and reach the gate before it shuts. (3) Let the ghost press, and wait at the gate. |
| **Softlocks** | None. The relay is always reachable and the ghost loops forever. |
| **Acceptance** | With the ghost pressing the relay, the player crosses. Alone, the player presses and arrives after the window has shut, and never crosses. Test asserts both. |

## 2.2 Two Visitors `[p122]`

| Field | Detail |
| --- | --- |
| **Purpose** | Teach the second camera slot. Two memory signatures at once. |
| **Layout** | Two scanner plates at opposite ends, one gate on the far right. A wall of glass between them: the player can walk around, but the plates are far apart. |
| **Initial conditions** | Camera reports "2 slots" for the first time. Gate needs both scanners. |
| **Mechanics** | Two holograms, two scanner plates, AND. |
| **Intended solution** | Record on plate A, deploy. Then, with that ghost holding A, walk to plate B, record there, deploy. Both scanners pressed. Cross. |
| **Alternatives** | The order is free. A single 12 s recording cannot cover both plates from one start point, so two recordings are required. |
| **Teaches** | You can stack your own past. Recording while a ghost is active is allowed and safe. |
| **Difficulty** | 3 of 5. |
| **Time** | 4 min. |
| **Hints** | (1) The HUD now shows two holograms. (2) Each scanner needs a signature. (3) Deploy one, then record the second while the first is running. |
| **Softlocks** | If a ghost is dismissed the gate shuts; the player can re-deploy at any time. |
| **Acceptance** | One recording never opens the gate. Two recordings do. Test asserts both. |

## 2.3 The Archivist `[p123]`

| Field | Detail |
| --- | --- |
| **Purpose** | Order matters. Teach that signals can depend on earlier signals. |
| **Layout** | Three small switches in a row (A, B, C) with a locked archive door. A plaque shows three raised marks in a row. |
| **Initial conditions** | All latches clear. Door shut. |
| **Mechanics** | Three pulse switches, chained latches, timing. |
| **Intended solution** | Press A yourself. The ghost's recording presses B about two seconds in. Press C after B fires. Each latch requires the previous one. |
| **Alternatives** | Record the B press later or earlier; any offset that lands after A and before C works. |
| **Teaches** | A sequence is a shared clock, not a secret code. The plaque shows the order, so no guessing. |
| **Difficulty** | 4 of 5. |
| **Time** | 5 min. |
| **Hints** | (1) The plaque reads left to right. (2) The middle switch is the one you cannot reach in time. (3) Let the ghost take the middle, and be at C when it fires. |
| **Softlocks** | A wrong order leaves the latches part-set; T resets them. Never a hard lock. |
| **Acceptance** | A → C → B fails. A → B → C opens. Test drives both orders. |

---

# Level 4 — The Ferry Dock

**Purpose:** the last deck before the ship. Two camera slots, and puzzles built from the true ending's pieces: memory plates, a timed window, and a hand on a release.
**Camera slots:** 2. **Recording cap:** 12 s.
**Story frame:** Lamplight built the dock around the Halcyon's old gantry. The crew walked down it first, to trade for seeds. Bryn, the ferry pilot, has waited forty years for a passenger from the ship.

## 4.1 Crossing Gate — "Two Memories, One Hand" `[p411]`

| Field | Detail |
| --- | --- |
| **Purpose** | Two memory plates and a press must meet in one tick. |
| **Layout** | Berth plates at x 260 and x 860 (hologram only), release switch at x 540, dock gate at 1240. |
| **Intended solution** | Record standing on plate A, deploy. Record standing on plate B, deploy. Walk to the release and press E. Both plates are lit by copies, the pulse lands, the gate latches open. |
| **Alternatives** | Any order of the two plates. The press must come last, with both copies running. |
| **Teaches** | A press is a signal too. Two copies hold the line while your one body acts. |
| **Difficulty** | 3 of 5. **Time** | 2 min. |
| **Hints** | (1) Plates read signatures only. (2) The release fires on a press. (3) Build both copies, then press. |
| **Acceptance** | Two copies without the press leave the gate shut. A body on a plate and a press leave it shut. Two copies and a press open it. |

## 4.2 Tether Deck — "The Bell's Window" `[p412]`

| Field | Detail |
| --- | --- |
| **Purpose** | A timed window that opens a second press far away. |
| **Layout** | Shore bell at x 1360, tether pin at x 2280 (920 px away, about 4.8 s by foot), tether gate at 2520. The bell opens a 2.5 s window. |
| **Intended solution** | Record a tap on the shore bell, then stand still for about 2.5 s so the loop is longer than the window. Deploy. Walk to the tether pin and press E while the window is lit. The window and the pulse latch the gate open. |
| **Alternatives** | Ring the bell yourself only if you are already standing at the pin, which you cannot be. |
| **Teaches** | A window is a clock. A copy rings the bell while you wait at the far end. |
| **Difficulty** | 3 of 5. **Time** | 3 min. |
| **Hints** | (1) The window closes by itself. (2) The pin is too far to reach from the bell in time. (3) Let the copy ring it. |
| **Acceptance** | Ghost rings, player presses the pin inside the window: opens. Ringing and running there alone: shut. |

## 4.3 Gangway — "Arm, Memory, Hand" `[p413]`

| Field | Detail |
| --- | --- |
| **Purpose** | Order, with two different helpers. |
| **Layout** | Gantry arm switch at x 2680, tether plate (hologram only) at x 2920, gangway release at x 3300, gangway door at 3500. |
| **Intended solution** | Record a tap on the gantry arm, deploy. Record standing on the tether plate, deploy. Walk to the release and press E. The arm latch is already set, the plate is held, the pulse lands, the door latches open. |
| **Alternatives** | The plate copy can go first. The arm copy must have pressed once before the release. |
| **Teaches** | Nothing new. It is the dress rehearsal for the ship's vault: two copies and one body. |
| **Difficulty** | 4 of 5. **Time** | 4 min. |
| **Hints** | (1) Wake the arm first. (2) One copy holds the plate. (3) Press the release last. |
| **Acceptance** | Arm ghost, plate ghost, and the press open it. The arm and the press without a plate copy open nothing. |

---

# Level 5 — The Abandoned Ship

**Purpose:** combine everything, and put the crew's fate inside the mechanisms.
**Camera slots:** 2. **Recording cap:** 12 s, then 5 s in the damaged section.
**Story frame:** every mechanism here belongs to the dead crew. The puzzles are their routines.

## 3.1 Power Routing `[p131]`

| Field | Detail |
| --- | --- |
| **Purpose** | Three simultaneous signals, two of them held consoles. |
| **Layout** | Two consoles on opposite walls, a floor plate in the centre, a blast door at the far end. |
| **Initial conditions** | Door shut. Both consoles off. |
| **Mechanics** | Two holograms holding consoles, body plate, three-input AND, latch. |
| **Intended solution** | Record holding console A, deploy; record holding console B, deploy; stand on the centre plate yourself. The latch opens the door permanently. |
| **Alternatives** | Any pairing of ghosts and player works. Only the count is fixed. |
| **Teaches** | The player is a component, not the driver. |
| **Difficulty** | 4 of 5. |
| **Time** | 5 min. |
| **Hints** | (1) Three lights on the door, three signals. (2) Consoles need a held press. (3) Two ghosts hold, you stand. |
| **Softlocks** | Dismissing a ghost shuts the door; the latch may already be set. No trap. |
| **Acceptance** | Door opens only with all three signals in the same tick. Test asserts two signals is not enough. |

## 3.2 Containment `[p132]`

| Field | Detail |
| --- | --- |
| **Purpose** | Corrupted recording. The cap drops to 5 s, so the old long recordings stop working. |
| **Layout** | An airlock with two doors and a cycle lever. A crew log (sign) states the order: inner, then outer. |
| **Initial conditions** | Both doors shut. Recording cap 5 s. |
| **Mechanics** | Cycle switch, two recordings allowed, short recording budget. |
| **Intended solution** | Record a short press on the cycle lever. Deploy. Enter as the inner door opens, wait, leave as the outer opens. |
| **Alternatives** | Two short recordings staged instead of one loop, if the player prefers. |
| **Teaches** | The tool has limits. A shorter recording is a coarser clock, not a failure. |
| **Difficulty** | 4 of 5. |
| **Time** | 4 min. |
| **Hints** | (1) Your recording is cut short here. (2) The lever steps through two doors. (3) Keep the lever press early in the recording. |
| **Softlocks** | The airlock has an emergency release plate that latches the inner door open. |
| **Acceptance** | Player crosses using only recordings under 5 s. A 12 s recording is refused by the cap. |

## 3.3 Three Of Us — the signature puzzle `[p133]`

| Field | Detail |
| --- | --- |
| **Purpose** | The mechanical statement of the story: it takes three of you to open the crew's door, and two of them are copies. |
| **Layout** | A vault door with three lights. Left scanner plate (memory only), right scanner plate (memory only), centre plate (physical, player only). The crew's last log is painted across the floor. |
| **Initial conditions** | All plates clear, door shut. Two camera slots. |
| **Mechanics** | Everything: record while a ghost runs, two ghost-only plates, one body plate, three-input AND, latch. |
| **Intended solution** | 1) Record standing on the left scanner, deploy. 2) Walk to the right scanner, record there, deploy — the first ghost keeps holding. 3) Stand on the centre plate. All three lights come on, the vault latches open. |
| **Alternatives** | Any order of the two scanners. The physical plate must be you. |
| **Teaches** | Nothing new. It is the exam: the recording you keep, layered on the recording you made, plus the one body you have. |
| **Difficulty** | 5 of 5. |
| **Time** | 6 min. |
| **Hints** | (1) Three lights, two of them blue. (2) Blue means a memory signature. (3) Build the two memories first, then stand in the middle. |
| **Softlocks** | Every step is repeatable; the vault latches open, so nothing is lost. |
| **Acceptance** | Two ghosts alone do not open it. Two ghosts plus the player do, permanently. Test asserts both. |

---

## Why these puzzles are not switch-flicking

Three structural reasons, checked against every room above:

1. **Every solved state costs a plan, not a press.** The player must decide what to record before touching anything. Wrong plans fail loudly and cheaply.
2. **Time is the resource.** Plates need overlap, timers expire, loops repeat. The difficulty comes from arranging *when*, not from finding a hidden object.
3. **The copy is not the original.** Rooms 1.3 and 3.3 make that mechanical, not just thematic.

## What the design deliberately avoids

| Tempting idea | Why not |
| --- | --- |
| Colour-coded levers matching coloured doors | Pure matching. No planning. |
| A puzzle that needs a specific stat | Breaks the no-build-gate rule. |
| Hidden wall switches | Pixel hunting. |
| Long backtracking to an earlier room | The player forgets the state. One screen, one puzzle. |
| Randomised layouts | Puzzles must be testable and reviewable. |
| A timer the player cannot see | Unfair. Every window has a visible light or a HUD bar. |

## Implementation status

| Puzzle | Id | Status | Verified by |
| --- | --- | --- | --- |
| 1.1 Stuck Hatch | `p111` | built | `test/puzzles.test.ts` |
| 1.2 Two Hands | `p112` | built | `test/puzzles.test.ts` |
| 1.3 Not You | `p113` | built | `test/puzzles.test.ts` |
| 1.4 Twin Lock | `p114` | built | `test/puzzles.test.ts` |
| 2.1 Hold the Winch | `p211` | built | `test/puzzles.test.ts` |
| 2.2 Handshake | `p212` | built | `test/puzzles.test.ts` |
| 2.3 Key, Pad, Key | `p213` | built | `test/puzzles.test.ts` |
| 3.1 The Lamplighter | `p121` | built | `test/puzzles.test.ts` |
| 3.2 Two Visitors | `p122` | built | `test/puzzles.test.ts` |
| 3.3 The Archivist | `p123` | built | `test/puzzles.test.ts` |
| 4.1 Two Memories, One Hand | `p411` | built | `test/puzzles.test.ts` |
| 4.2 The Bell's Window | `p412` | built | `test/puzzles.test.ts` |
| 4.3 Arm, Memory, Hand | `p413` | built | `test/puzzles.test.ts` |
| 5.1 Power Routing | `p131` | built | `test/puzzles.test.ts` |
| 5.2 Containment | `p132` | built | `test/puzzles.test.ts` |
| 5.3 Three Of Us | `p133` | built | `test/puzzles.test.ts` |

Decks 2 and 4 added no new primitive: every room there uses plates, switches, consoles, AND gates, a timer gate, and latches that already existed. `test/builds.test.ts` walks all five decks end to end.

New primitives added for the original design: a `timer` gate, an ordered `latch` gate (so sequences can be chained), plate signature filters (`accepts: 'any' | 'player' | 'hologram'`), a second camera slot, per-hologram machine holds, and a per-level recording cap.

One rule had to change for the finale. Starting a recording used to dismiss the active hologram. It no longer does: you must be able to build a plan on top of the copies you already made, and puzzle 3.3 depends on it.

The ship's cap applies to the whole level, not one room: every recording in level 3 is capped at 5 s.
