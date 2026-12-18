# STORY.md

> **Status: written and implemented for the five-deck slice.**
> This file is the narrative source of truth. The text lives in the level files
> (dialogue, signs, log recordings) and in `src/data/story.ts` (clues, endings).
> The rules that decide an ending live in `src/core/story.ts` and `src/core/sim.ts`.

## 1. Tone

Quiet science fiction. Warm, dry, a little sad. No combat, no gore, no threat of
violence. The danger already happened before the game starts: a drive failed, a
crew ran out of air, a rescue never came. The player arrives forty years late.

The camera is the only loud thing in the game.

## 2. The facts (concrete canon)

| Fact | Detail |
| --- | --- |
| **The world** | Vesper: a small settled ridge world with two moons and a sound of cold water between the ridge and the dunes. |
| **The town** | Lamplight, on the ridge below the mast. Farmers and lamp keepers who came for the good soil and the beacon. They keep the lane lit because Sol asked them to. |
| **The ship** | The **Halcyon**, an Earth survey ship (wayfarer-class). Her drive failed at Vesper forty years ago. She sits half-buried in the dunes across the sound. |
| **The crew** | Three: Captain Iri, engineer Sol, medic Nao. The air was going. They held themselves in the **deep store**, an experimental system that holds a person inside one remembered afternoon. They expected a rescue. It never came. |
| **The launch** | The Halcyon's only launch. Sol rigged it with a recording camera and three plates that read memory signatures, so whoever came could open the ship. It came down empty on the ridge forty years ago. Its beacon died. |
| **Your pod** | The courier gig **Kestrel**, off-lane after a beacon failure. Sol's ridge mast heard it. It came down on top of the launch wreck and broke it open. |
| **Your cargo** | One sealed box, forty doses of fever serum for Ansel Station. The box is intact. |
| **The charge** | The Halcyon's last cell. It can push the drive, or keep the deep store. Not both. |
| **The lantern** | The portable store in Containment. A box with a battery and a door, just big enough to carry three held people. |

### 2.1 The story the player meets, deck by deck

| Deck | Place | Goal | What the player learns | How |
| --- | --- | --- | --- | --- |
| 1 | Crash Site (the broken launch) | Get out of the pod and the wreck. Find the way to the ridge. | Your pod hit an old launch. A camera marked SOL opens plates that read memory signatures. A crew recording called Sol is still talking here. | Pod log; Sol's echo; the signs; beats b113 and b114. |
| 2 | The Relay Ridge | Climb to Sol's mast and send your call home. | Sol built the mast to listen for a courier pod. It heard yours. Odd hears the mast from the town. | rr1–rr3; Sol's station log; `ridge-log`; beats brr2 and brr3. |
| 3 | Lamplight (the town) | Cross town, earn passage to the ferry. | Lamplight keeps the lane lit because Sol asked. Mora runs the dusk ferry, Bryn pilots it. The archive holds the spanner and the reboot phrase. The lights in the ship repeat one afternoon. | p121–p123; Mora, Odd, Ulla, Vex; beats b121–b123. |
| 4 | The Ferry Dock | Open the old gantry and cross the sound to the Halcyon. | The dock was built around the Halcyon's gantry. The crew walked down it first, to trade for seeds. The gantry answers only to memory signatures. | fd1–fd3; Bryn; `gangway`; beats bfd1 and bfd3. |
| 5 | The Halcyon | Open the blast door, reach the deep store, open the vault. | The ship thinks she is still in a jump. The deep store in Containment holds the crew. One charge is left. The lights are the crew. Choose. | p131–p133; Sol and Nao's logs; Captain Iri; the vault beat; the two consoles. |

The player's goal changes on purpose:

1. **Go home.** The pod log says it. The box is due at Ansel Station. The town offers a slow ferry.
2. **Use the ship.** The Halcyon is the fast way home. Every puzzle is in the way of that.
3. **Owe them.** Sol's mast caught your pod. The launch gave you the camera. The town kept you alive. The crew's leftovers are the reason you are still flying.
4. **Choose.** One charge can push the Halcyon home, or carry the crew out.

No cutscene. No character explains the plot in a block. Every fact above is
attached to a puzzle the player solved or a person the player chose to talk to.

The title screen is the one exception, and it only sets the table. It gives three
facts: the pod is down with forty doses of medicine on board, the Halcyon lies
across the sound with a crew that went quiet, and the camera records and plays
back. Then one line of rule: **a recording repeats, you do not**. It never
mentions the store, the crew, or the choice. `src/scenes/TitleScene.ts` holds that text.

## 3. The crew

| Name | Job | Voice | What they want | What they leave in the world |
| --- | --- | --- | --- | --- |
| **Captain Iri** | captain of the Halcyon | Short, exact, counts things. Never raises her voice. Says "we", then corrects to "I". | Someone to check the door one last time. | The reboot procedure, the warning, the empty cell on the dock. |
| **Sol** | engineer | Fast, practical, jokes as a deflection. Talks in half-finished repairs. | To be useful after he stopped being alive. | The lane lamp, the ridge mast, the camera, and the launch plates. |
| **Nao** | medic | Gentle, precise, asks questions. Notices the player's habits. | Company. Someone to say "yes" to. | The deep store, and the line "You came." |

The town never says "ghost". The town says "lights".

## 4. The town of Lamplight

| Name | Role | Function in the story |
| --- | --- | --- |
| **Mora** | lamp keeper | The crew's kindness, still burning. Gives the ferry and the first Sol story. |
| **Odd** | wire runner | The relay that saved the player. Young, fast, says the quiet part loudly. |
| **Ulla** | archive keeper | The archivist's eye. She noticed the crew never used the word "recording". She keeps the spanner and the reboot phrase. |
| **Vex** | scrap trader | The transactional voice. Sells the truth cheap, is sentimental anyway. |
| **Bryn** | ferry pilot | The outside witness. Ran the dusk crossing for years, never had a passenger from the ship. |

## 5. The truth

Forty years ago the Earth ship *Halcyon* lost her drive over Vesper. The air was
going. The crew used the deep store to hold themselves — not messages, not copies
of messages, but the crew, paused in one afternoon. They expected a rescue. The
rescue never came. They sent the launch down with the camera and the rescue plates
instead; it landed badly and its beacon died. Lamplight grew up below, kept the
lane lit, and never went into the ship. The crew's lights kept walking the corridors.

The loop is the tell. A recording wears out. A person in a loop notices, slowly.

## 6. Foreshadowing, by design

The twist is stated once, in the vault. Before that, the game only shows
inconsistencies:

1. Sol's echo knows what the player will do with the scanner before the player does.
2. Nao's beat after p122 answers a puzzle the player just solved, in first person plural.
3. Iri's launch log names the Halcyon and the camera, forty years before the player arrives.
4. Iri says "this is the last of me that still speaks" and "before it loops again".
5. Odd has watched the lights do the same afternoon for years; recordings would wear out.
6. Ulla's archive: the crew never said "recording". They said "kept".
7. Sol's first log opens mid-sentence, as if the player walked in on a life.
8. The plates read "memory signatures" from deck 1, and a signature is a person.
9. Vex says Iri has been waiting for a pilot "since before your pod was a spark in the sky".

The rule for future writing: a crew recording may know one thing it should not,
and must never explain why. Show the seam, do not describe it.

## 7. Clues

Seventeen clues, all optional. A clue never gates an ending; it changes what the
ending says. Full text: `CLUES` in `src/data/story.ts`.

| Clue | Where | Hints at |
| --- | --- | --- |
| `home` | Pod log, deck 1 | Forty doses of serum for Ansel Station; you want to go home |
| `ridge-log` | Sol's station log, deck 2 | The mast waited forty years for a courier pod; it heard yours |
| `gangway` | Bryn, deck 4 | The dock was built on the Halcyon's gantry; the crew traded for seeds |
| `sol-loop` | Sol's echo, deck 1 | A recording left for whoever found the launch, and it knows you |
| `sol-copy` | Sol's echo, after p113 | Sol's own doubt about copies |
| `nao-glass` | Nao's beat, deck 3 | Two plates, done before |
| `ferry` | Mora, deck 3 | The slow, safe way across the sound |
| `sol-lamp` | Mora, deck 3 | Lamplight kept the lane lit for Sol |
| `relay` | Odd, deck 3 | Sol's mast saved the player |
| `crew-loop` | Odd, Ulla, deck 3 | The lights repeat one afternoon |
| `no-recordings` | Ulla, after `crew-loop` | The word the crew never used |
| `waiting` | Vex, Iri | A pilot was expected |
| `sol-ship` | Sol's ship log, deck 5 | The Halcyon's last afternoon |
| `nao-store` | Nao's log, deck 5 | The deep store holds the crew |
| `crew-truth` | Iri, Nao, deck 5 | The crew are the lights |
| `transfer-risk` | Iri, after fragment 3 | A partial transfer answers wrong |
| `one-charge` | Iri, after p132 | One charge, two uses, one choice |

## 8. The endings

Both endings are chosen at the vault, after the same discoveries. The conditions
are things the main path gives, so no build, purchase, or missed clue can block
either one.

### 8.1 Bad ending — "The Fast Way Home"

- Console: `reb134`, Energy Redirect. Always available in the vault.
- Two presses: the first arms it and states the cost ("cut the crew loose"), the
  second commits. No ending sits one accidental keypress away.
- The Halcyon's single charge goes to the drive. The store goes dark. The player
  gets home to Ansel Station with the medicine, alone.
- Text gains one line each for `crew-truth`, `nao-store`, and `ferry`, so a player
  who understood the crew reads a heavier ending than one who did not.

### 8.2 True ending — "The Lantern"

- Console: `reb133`, Reboot. Needs the resonance spanner, the lantern core, the
  reboot phrase, and all three code fragments. Then it needs the two memory
  plates to stay lit for four seconds.
- The three fragments come from p113, p123, and p132 — unavoidable on the main
  path. The spanner and phrase come from p123. The lantern core comes from p132.
- Holding the plates uses the hologram mechanic one last time: two copies stand
  on the walls while the player works the console. A rank is never required.
- If a plate goes dark the count resets and the HUD says so. The ship never lies.
- The crew is carried out in the lantern core; the Halcyon goes dark; Bryn's dusk
  ferry carries four passengers, one seat and all, to the far shore. There the
  ridge mast calls home, and the answer comes slower. Nobody in the lantern minds.
- Text gains one line each for `relay`, `no-recordings`, `waiting`, and `one-charge`.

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
| Title screen premise | `src/scenes/TitleScene.ts` |

A writer can add a conversation, a clue, or a one-line beat without touching
code. A new ending needs a machine, an entry in `core/story.ts`, text in
`data/story.ts`, and a test.

Dialogue writing rules, enforced by `test/story.test.ts`:

- Every speaker has a greeting of at most 260 characters. A reply is at most 280
  characters, because the panel fits about three lines above the choices.
- A choice label is at most 44 characters, so a locked label plus its reason
  still fits the row.
- A reply ends a sentence. A story beat line is at most 120 characters, because
  it must fit one subtitle.
- Each speaker keeps one voice from §3 and §4, and gives one concrete fact from §2.

## 11. Tests

- `test/story.test.ts` (15): clue grants, dialogue length and finish, beat timing,
  both endings, the stall, the two-press bad ending, ending text variants,
  validator guards.
- `test/builds.test.ts` (6): five builds reach the true ending, not just the reboot.
- `test/puzzles.test.ts`: p133 proves the vault and the reboot sequence.
- `scripts/qa-story.mjs` (39 checks): both ending screens, the restart, the clue
  sheet, the HUD beat, zero console errors.

## 12. Open questions for the team

1. Human read of the dialogue. The voices are written but not performed or read
   aloud; the pace in a real session is unmeasured.
2. Should the player's name ever be given? Currently the player is only "the
   courier" or "the pilot"; the package is settled (fever serum for Ansel Station).
3. The false ending: build it as designed above, or cut it from the brief.
4. Art: the crew recordings need a visual difference from ordinary townspeople
   beyond colour and scanlines.
