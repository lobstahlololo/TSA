# STORY.md

> **Status: written and implemented for the five-deck slice.**
> This file is the narrative source of truth. The text lives in the level files
> (dialogue, signs, log recordings) and in `src/data/story.ts` (clues, endings).
> The rules that decide an ending live in `src/core/story.ts` and `src/core/sim.ts`.

## 1. Tone

Quiet science fiction. Warm, dry, a little sad. No combat, no gore, no threat of
violence. The danger already happened before the game starts: a crash, a failed
drive, a crew that ran out of time. The player arrives after the disaster, not
during it.

The camera is the only loud thing in the game.

## 2. The story the player meets

| Place | What the player learns | How |
| --- | --- | --- |
| Wake Deck | You crashed. You are a courier with a package and a message home. | Your own pod log, played back as a recording you can talk to. |
| Camera Bay | A recording can stand where you cannot. | A sign and the p112 plate. |
| Signature Hall | A plate reads a *memory signature*, not a body. A crew recording called Sol is still talking here. | p113; Sol's echo. |
| Twin Lock | The crew expected a pilot. | A one-line story beat after p114. |
| Relay Ridge | Sol built the ridge mast to listen for a courier pod. | rr1–rr3, Sol's relay log, the ridge clues. |
| Lamplighter Lane | The town keeps a lane lit because Sol asked it to. | The lamp, Mora, and a beat after p121. |
| Glass Hall | Nao reacts to a puzzle she should not know about. | p122 and Nao's glass log. |
| Archive | The crew said "kept", never "recording". The spanner and the phrase are here. | p123, Ulla, the archive beat. |
| Ferry Dock | The dock was built around the ship's old gantry. | fd1–fd3, Bryn the ferry pilot. |
| Power Routing | The ship thinks it is still in a jump. | p131, Sol's ship log. |
| Containment | The deep store is where the crew waited. The lantern core is here. | p132, Nao's log, the "one charge" line. |
| Vault | The lights are the crew. There is one charge. Choose. | p133, Iri, the vault beat, the two consoles. |

The player's goal changes on purpose:

1. **Go home.** The pod log says it. The town offers a slow ferry.
2. **Use the ship.** The ship is the fast way home. Every puzzle is in the way of that.
3. **Owe them.** Sol's relay heard the player's pod. The town carried the player in.
   The crew's leftovers are the reason the player is alive.
4. **Choose.** One charge can push a ship or keep a crew.

No cutscene. No character explains the plot in a block. Every fact above is
attached to a puzzle the player solved or a person the player chose to talk to.

The title screen is the one exception, and it only sets the table. It gives three
facts — the pod is down, an old Earth ship is in the dunes, the camera records and
plays back — and one line of rule: **a recording repeats, you do not**. It never
mentions the store, the crew, or the choice. `src/scenes/TitleScene.ts` holds that text.

## 3. The crew

| Name | Job | Voice | What they want |
| --- | --- | --- | --- |
| **Captain Iri** | captain | Short, exact, counts things. Never raises her voice. Says "we", then corrects to "I". | For someone to check the door one last time. |
| **Sol** | engineer | Fast, practical, jokes as a deflection. Talks in half-finished repairs. | To be useful after he stopped being alive. |
| **Nao** | medic | Gentle, precise, asks questions. Notices the player's habits. | Company. Someone to say "yes" to. |

Each one leaves one piece of themselves in the world:

- Iri: the procedure, the warning, the permission to choose.
- Sol: the lane lamp and the relay that caught the pod.
- Nao: the store, and the line "You came."

The town never says "ghost". The town says "lights".

## 4. The town

| Name | Role | Function in the story |
| --- | --- | --- |
| **Mora** | lamp keeper | The crew's kindness, still burning. Gives the ferry and the first Sol story. |
| **Odd** | wire runner | The relay that saved the player. Young, fast, says the quiet part loudly. |
| **Ulla** | archive keeper | The archivist's eye. She noticed the crew never used the word "recording". |
| **Vex** | scrap trader | The transactional voice. Sells passage, sells the truth cheap, is sentimental anyway. |

## 5. The truth

Forty years ago the Earth ship *wayfarer*-class freighter lost its drive over this
world. The air was going. The crew used an experimental deep store to hold
themselves — not messages, not copies of messages, but the crew, paused in one
afternoon. They expected a rescue. The rescue never came. The town grew up around
the ship, and the crew's lights kept walking the corridors.

The loop is the tell. A recording wears out. A person in a loop notices, slowly.

## 6. Foreshadowing, by design

The twist is stated once, in the Vault. Before that, the game only shows
inconsistencies:

1. Sol's echo knows what the player will do with the scanner before the player does.
2. Nao's beat after p122 answers a puzzle the player just solved, in first person plural.
3. Iri says "this is the last of me that still speaks" and "before it loops again".
4. Odd has watched the lights do the same afternoon for years; recordings would wear out.
5. Ulla's archive: the crew never said "recording". They said "kept".
6. Sol's first log opens mid-sentence, as if the player walked in on a life.
7. The plates read "memory signatures" from level 1, and a signature is a person.
8. Vex says Iri has been waiting for a pilot "since before your pod was a spark".

The rule for future writing: a crew recording may know one thing it should not,
and must never explain why. Show the seam, do not describe it.

## 7. Clues

Seventeen clues, all optional. A clue never gates an ending; it changes what the
ending says. Full text: `CLUES` in `src/data/story.ts`.

| Clue | Where | Hints at |
| --- | --- | --- |
| `home` | Pod log, level 1 | Why the player wants to leave |
| `ridge-log` | Sol's relay log, deck 2 | The ridge mast waited forty years for a courier pod |
| `gangway` | Bryn, deck 4 | The dock was built around the ship's old gantry |
| `sol-loop` | Sol's echo, level 1 | A recording that knows too much |
| `sol-copy` | Sol's echo, after p113 | Sol's own doubt about copies |
| `nao-glass` | Nao's glass log, level 2 | Two bodies, done before |
| `ferry` | Mora | The slow, safe way home |
| `sol-lamp` | Mora | The crew kept the town lit |
| `relay` | Odd | Sol's relay saved the player |
| `crew-loop` | Odd, Ulla | The lights repeat one afternoon |
| `no-recordings` | Ulla, after `crew-loop` | The word the crew never used |
| `waiting` | Vex, Iri | A pilot was expected |
| `sol-ship` | Sol's ship log | The ship's last afternoon |
| `nao-store` | Nao's log | The store holds the crew |
| `crew-truth` | Iri, Nao | The crew are the lights |
| `transfer-risk` | Iri, after fragment 3 | A partial transfer answers wrong |
| `one-charge` | Iri, after p132 | The energy dilemma, stated plainly |

## 8. The endings

Both endings are chosen at the vault, after the same discoveries. The conditions
are things the main path gives, so no build, purchase, or missed clue can block
either one.

### 8.1 Bad ending — "The Fast Way Home"

- Console: `reb134`, Energy Redirect. Always available in the vault.
- Two presses: the first arms it and states the cost ("cut the crew loose"), the
  second commits. No ending sits one accidental keypress away.
- The ship's single charge goes to the drive. The store goes dark. The player
  gets home.
- Text gains one line each for `crew-truth` and `nao-store`, so a player who
  understood the crew reads a heavier ending than one who did not.

### 8.2 True ending — "The Lantern"

- Console: `reb133`, Reboot. Needs the resonance spanner, the lantern core, the
  reboot phrase, and all three code fragments. Then it needs the two memory
  plates to stay lit for four seconds.
- The three fragments come from p113, p123, and p132 — unavoidable on the main
  path. The spanner and phrase come from p123. The lantern core comes from p132.
- Holding the plates uses the hologram mechanic one last time: two copies stand
  on the walls while the player works the console. A rank is never required.
- If a plate goes dark the count resets and the HUD says so. The ship never lies.
- The crew is carried out in a portable store; the ship goes dark; the town's
  ferry takes everyone home.
- Text gains one line each for `relay` and `no-recordings`.

### 8.3 Optional false ending — NOT IMPLEMENTED

The brief allows a third ending where a careless transfer produces a broken crew.
It is deliberately absent: the two primary endings are complete, tested, and
reachable. The clue that will set it up (`transfer-risk`, Iri's warning about a
partial code) is already in the game, so the writing exists before the mechanic.

Do not add it without: a distinct input (an incomplete code), a discoverable
warning the player can act on, and a test that proves the warning is readable
before the choice. No random chance, ever.

## 9. Content rating (E for Everyone)

- No weapons, no violence, no blood, no torture, no body horror.
- Death is past tense and off screen. The crew "went quiet". The bad ending says
  the voices stop; it does not describe harm.
- Fear is atmospheric: dark corridors, a stalled ship, a loop that repeats.
- Language is plain. No profanity, no innuendo, no alcohol or drugs.

## 10. Implementation map

| Piece | File |
| --- | --- |
| Ending ids and conditions | `src/core/story.ts` |
| Ending text, clue catalogue | `src/data/story.ts` |
| Clues granted by a topic | `NpcTopic.grants.clue` in the level files |
| Crew logs and town dialogue | `src/data/levels/level-01/02/03.ts`, `relay-ridge.ts`, `ferry-dock.ts` (`npcs`) |
| Foreshadowing lines | `beats` in the same level files |
| Story line display | `UIScene` (subtitle), `src/core/sim.ts` (`checkBeats`) |
| Ending screen | `src/scenes/EndingScene.ts` |
| Clue list | `CharacterScene` |
| Ending choice | `reb133` and `reb134` machines in level 3 |

A writer can add a conversation, a clue, or a one-line beat without touching
code. A new ending needs a machine, an entry in `core/story.ts`, text in
`data/story.ts`, and a test.

## 11. Tests

- `test/story.test.ts` (14): clue grants, beat timing, both endings, the stall,
  the two-press bad ending, ending text variants, validator guards.
- `test/builds.test.ts` (6): five builds reach the true ending, not just the reboot.
- `test/puzzles.test.ts`: p133 proves the vault and the reboot sequence.
- `scripts/qa-story.mjs` (30 checks): both ending screens, the restart, the clue
  sheet, the HUD beat, zero console errors.

## 12. Open questions for the team

1. Human read of the dialogue. The voices are written but not performed or read
   aloud; the pace in a real session is unmeasured.
2. Should the player's name or the package ever be explained? Currently both stay
   open on purpose.
3. The false ending: build it as designed above, or cut it from the brief.
4. Art: the crew recordings need a visual difference from ordinary townspeople
   beyond colour and scanlines.
