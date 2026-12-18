# PROGRESSION.md

> **Status: BUILT and tested.** This file replaces the "four stats" proposal in
> `GAMEPLAY_SYSTEMS.md` §5. The proposal was never approved and never coded; this
> is the version that exists in the repository and passes tests.

## 1. The promise to the player

The game is 20–30 minutes long. Progression must be short, clear, and useful in
the next room.

Three rules hold the whole system together:

1. **Rank 1 finishes the story.** Every essential puzzle is solvable with no
   points spent. A rank adds a new route, never a key to a door.
2. **Nothing can be lost.** Points are never spent. Credits buy optional tools
   only. No purchase and no build can block the main line.
3. **No grinding.** Experience and credits come from puzzle and quest events
   that fire once. There is no repeatable source of either.

## 2. The three attributes

Each attribute is a problem-solving verb, not a number. The table below is the
text the player reads in the character screen (`C`).

| Attribute | Rank 2 | Rank 3 |
| --- | --- | --- |
| **Holography** | Recording +3 s. A plate stays lit for 0.5 s after the copy steps off. | Recording +6 s total. A third camera slot. |
| **Engineering** | Clamp: tap a console and it stays on after you let go. | Repair: broken machinery works for you. |
| **Communication** | Ask about the ship. People share what they know. | Persuade. Some people hand over a tool instead of a hint. |

Rank 1 is always the baseline: base recording time and one slot, hold a console
with E, and talk to everyone with basic answers only.

### 2.1 Where each rank changes a puzzle

| Rank | Puzzle that changes | How |
| --- | --- | --- |
| Holography 2 | p122 Glass Hall, p133 Vault | The afterglow keeps a plate live across a loop gap, so two copies can be staggered instead of synchronised. |
| Holography 3 | p133 Vault, p131 Power | A third slot means three bodies at once without the timing work. |
| Engineering 2 | p131 Power Routing | Clamp a feed by hand, use one copy instead of two. |
| Engineering 3 | p131 Power Routing | Repair the bypass trunk and skip all three feeds: a second way through the same door. |
| Communication 2 | Town and ship hints | Ulla gives the A·B·C order; the Captain gives the reboot phrase. |
| Communication 3 | Vex, the Captain | Vex hands over the cipher shard for free. The Captain hands over a spare spanner. |

Every one of these is an alternative. None of them is required.

## 3. Experience and points

| Character level | Total XP | Reward |
| --- | --- | --- |
| 1 | 0 | — |
| 2 | 100 | 1 attribute point |
| 3 | 250 | 1 point |
| 4 | 450 | 1 point |
| 5 | 650 | 1 point |

A full run pays three points before the last beat, and a fourth when the ship
reboots. Topping all three attributes needs six, so the choice is real, and it
is never fatal.

XP sources (`objectives` in the level files):

| Deck | Objectives | XP |
| --- | --- | --- |
| 1 Crash Site | p111 20, p112 30, p113 40, p114 50 | 140 |
| 2 Relay Ridge | p211 30, p212 40, p213 50 | 120 |
| 3 Alien Town | p121 40, p122 60, p123 80, Mora's thanks 10 | 190 |
| 4 Ferry Dock | p411 50, p412 60, p413 70 | 180 |
| 5 Abandoned Ship | p131 60, p132 60, p133 100, reboot 100 | 320 |
| Dialogue quests | Ulla's order 20, Vex's gift 20, the Captain 30–40, Sol's relay 20, Bryn 15 | up to 125 |

A player reaches character level 2 inside the Crash Site, so the first choice
arrives early and the effect is felt in the same level. Decks 2 and 4 were added
on 2026-12-17; they pay XP only, no credits, so the town stays the one place to
shop.

An objective fires on a **signal** (`mem_latch122`) or on a **story flag**
(`flag:topic:mora:thanks`). Signals are recomputed every step, so an objective
can never be missed. It is paid once and stored in the profile, so a reset, a
replay, or a level change cannot pay twice.

## 4. The alien town

Four townspeople, each with one job. They stand in the existing three rooms.
Talking is optional: no door needs a conversation.

| Name | Role | Gives |
| --- | --- | --- |
| **Mora** | lamp keeper | A timing hint at Communication 2. Pays 25 credits and 10 XP when the lamp gate is open. |
| **Odd** | wire runner | A vault hint at Communication 2. Gives a signal amplifier at Communication 3. |
| **Ulla** | archive keeper | The A·B·C order at Communication 2. Pays a 50 credit archive bounty. Reads the cipher shard for the reboot phrase. |
| **Vex** | scrap trader | Sells the signal amplifier (80 cr) and the cipher shard (40 cr). Gives the shard free at Communication 3. |

On the ship, **Captain Iri** is a recording. At Communication 2 she explains the
reboot procedure. At Communication 3 she hands over a spare spanner.

Dialogue is a list of topics per NPC: a label, a reply, an optional requirement,
and an optional grant. A locked option is shown, never hidden, and says why it is
locked (`Needs Communication 2`). That is the same rule as every other blocked
affordance in the game.

## 5. Economy

- **Credits come from objectives only:** 40 + 40 + 50 in the town, plus 25 from
  Mora and 50 from Ulla. A town run pays 130 before dialogue, 205 with it.
- **Credits buy optional tools:** signal amplifier 80, cipher shard 40. Both are
  120 in total, under what the town pays. A player can afford the shop without
  repeating anything.
- **Nothing essential costs credits.** The reboot needs no money.
- **No other sink exists,** so no purchase can empty the wallet in a way that
  matters.

## 6. The rare tool and the hidden reboot

- The **resonance spanner** is a rare tool. It is the archive's reward: clearing
  p123 grants the spanner, the `reboot-code` flag, and code fragment 2 in the
  same objective, so every player who finishes the town carries them.
- The **lantern core** is the portable store. It is the p132 reward in the ship's
  containment deck, so it arrives on the main path too.
- The **three code fragments** are the reboot phrase, split in three places:
  p113 (Crash Site), p123 (Archive), p132 (Containment). Each is an objective
  flag, so no conversation is needed and none can be missed.
- The **reboot console** (`reb133`) needs the spanner, the lantern core, the
  phrase, and all three fragments. Each missing piece is named in the prompt.
  The one exception is a partial code, which reads `needs the rest of the code
  (2/3)`, because a player holding pieces should know that pieces are the point.
- Starting the reboot is not finishing it. The two vault memory plates must stay
  lit for four seconds. The plates are the same ones the vault puzzle used, so
  the ending is solved with the mechanic the game taught. The HUD shows
  `REBOOT 2.1 / 4.0 s`. A dark plate resets the count and says so.
- The **bad ending** is the second console in the vault (`reb134`). It always
  works, states its cost, and needs two presses.
- The ship's exit only opens after the true ending; walking into it early says
  `The ship is dark. Find the reboot console`.
- Two fallbacks exist, so a player who somehow arrives without the spanner is
  never stuck: the Captain at Communication 3, and Ulla reading the cipher shard.

## 7. The interface

- **HUD strip** (bottom left, always visible): character level, unspent points,
  credits, the code count (`CODE 2/3`), the three ranks, and an XP bar.
  Progression is never hidden in a menu.
- **Character sheet** (`C`): level, XP to the next level, credits, three rows with
  rank pips, `now:` and `next:` text, tools, the code count, the current deck's
  quest list, and the clues found so far. Keys 1–3 raise an attribute. A refusal
  states the reason.
- **Notices** (top centre, 3 s): every award prints `+40 XP  +40 cr`, and a level
  up prints `Level up — 1 attribute point (press C)`.
- **Dialogue panel**: name, role, reply, numbered choices, and the locked reason.

## 8. Anti-lockout proof

| Risk | Why it cannot happen |
| --- | --- |
| A rank is required to pass | No level, gate, plate, or machine reads an attribute rank. |
| Spending blocks progress | The reboot needs no credits; tools are optional. |
| A quest reward is missed | The spanner and code are objective rewards, paid automatically. |
| A reset or replay loses a reward | Objectives are paid once and stored in the profile. |
| A bad build is unplayable | `test/builds.test.ts` walks the whole story with five builds, to the true ending. |
| The true ending needs a rank | The reboot reads tools and flags only; the plates are held by copies at rank 1. |
| A missed clue blocks an ending | Clues change ending text only. They are never a condition. |
| An ending is reached by accident | The bad ending arms on the first press and commits on the second. |

The builds tested end to end: no points spent, Holography 3, Engineering 3,
Communication 3, and a balanced 2/2/2. All five reach the reboot.

## 9. Verification

```bash
npm run typecheck                 # clean
npm test                          # 131 tests, 22 of them progression-related
npm run qa                        # 41 browser checks, deck 1 playthrough
npm run qa:levels                 # 33 browser checks, all five decks load
npm run qa:rpg                    # 22 browser checks, town, dialogue, sheet
npm run qa:story                  # 39 browser checks, both endings and the clues
```

`test/progression.test.ts` proves each rank effect against the real sim.
`test/builds.test.ts` proves the story stays completable for every build, and
`test/story.test.ts` proves both endings and every ending condition.

Not covered: no human playtest. Whether the ranks feel like choices is a
playtest question, not a test question.
