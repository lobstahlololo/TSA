# AGENTS.md — Project Instructions

Persistent instructions for any AI assistant (and any human) working in this repository.
Read this file first, at the start of every session.

## 1. Project identity

Deep-space puzzle RPG for the 2027 TSA Video Game Design competition.
Browser game, E for Everyone content.

Core loop (from the team brief, treated as canon):
1. Player crash-lands on an alien planet.
2. Player finds an abandoned Earth spaceship.
3. Player gets a camera that records their actions and replays them as interactive holograms.
4. Player explores an alien town, solves puzzles, grows character abilities.
5. Player tries to repair the abandoned ship.
6. Twist: the previous crew's holograms hold the crew's real consciousnesses.
7. Final choice: escape alone, or find a way to save the holograms.

The hologram mechanic is the central system. Puzzles come before combat.

## 2. Hard rules

1. Inspect files before you change them. Never guess at existing code.
2. Plan a complex feature before you write it. Get approval for new systems.
3. One milestone at a time. Do not start the next milestone early.
4. Do not rewrite a working system without a written reason in `AI_USAGE_LOG.md`.
5. Do not change the creative direction. Story, names, tone, and endings are team decisions.
6. No optional features while an essential system is unfinished.
7. No placeholder art, text, or logic passed off as finished work. If a thing is a stub, label it `TODO(stub)` in the code and list it in `DEVELOPMENT_PLAN.md`.
8. Never say a feature works or a test passes unless you ran it and saw the result.
9. Run the build and the tests that cover your change before you report done.
10. Keep working behaviour working. Check for regressions in systems you touched.
11. Track every AI contribution, asset, and licence. See `AI_USAGE_LOG.md` and `ASSET_CREDITS.md`.
12. Humans own creative calls, review, and final approval. AI output is a draft until a human accepts it.

## 3. Documentation that must stay current

| File | Owner | Update when |
| --- | --- | --- |
| `GAME_DESIGN.md` | Team | Any approved design change |
| `ARCHITECTURE.md` | Team + AI | Any new module, system, or data format |
| `GAMEPLAY_SYSTEMS.md` | Team + AI | Any change to controls, rules, numbers, or cut list |
| `ART_DIRECTION.md` | Team | Any visual or audio decision |
| `DEVELOPMENT_PLAN.md` | Team + AI | Milestone start, finish, or scope change |
| `TEST_PLAN.md` | Team + AI | Any new test category or check |
| `AI_USAGE_LOG.md` | AI, reviewed by team | Every AI session that changes the repo |
| `ASSET_CREDITS.md` | Team | Every asset added |

## 4. Technical baseline

- Phaser 3 + TypeScript + Vite. No game framework swap without team approval.
- No runtime server, no paid API, no accounts, no external database. The build must run from static files.
- Dependencies: add only when the existing stack cannot do the job. Write the reason in `AI_USAGE_LOG.md`.
- Target: modern desktop Chrome and Firefox, 1280x720 logical resolution, keyboard plus mouse. Gamepad and touch are a stretch goal, not a baseline.

## 5. Code conventions

- `camelCase` for variables and functions, `PascalCase` for classes, types, and scenes.
- File per system, named for the system: `HologramRecorder.ts`, `GhostActor.ts`, `DialogueRunner.ts`.
- Data-driven content: levels, dialogue, items, and puzzle rules live in typed data files under `src/data/`, not in scene code.
- No scene reaches into another scene's internals. Go through the event bus or a system API.
- Pure logic (stats, inventory, rules, save serialise) stays free of Phaser imports so it can be unit tested.
- Every file that holds game rules has a short comment block that says what it owns and what it does not.

## 6. Verification standard

A change is done when:
1. `npm run build` passes.
2. The tests covering the change pass.
3. A human or the agent has looked at the change in a real browser (screenshot or play) when it is visible.
4. The docs above are updated.

Commands:

```bash
npm test        # 110 unit tests, no browser
npm run build   # type check + production build
npm run dev     # dev server on :5173
npm run qa      # real Chrome playthrough of level 1, needs the dev server running
npm run qa:levels # loads all three levels in Chrome
npm run qa:story  # both endings and the clue sheet in Chrome
npm run qa:save   # save, reload, continue, and a damaged file in Chrome
node scripts/qa-styleframes.mjs   # art review frames → qa/style-*.png
node scripts/qa-build.mjs   # production build smoke test, needs `npm run preview`
```

Art review: open `/styleframes.html?frame=planet|town|ship` on the dev server.

Report only what you saw. If you did not run it, say so.

## 7. Approval gates

Ask the team before you:
- start a new milestone,
- add a dependency,
- change a data format that saved games or level files use,
- change story, characters, level layout, or endings,
- delete or restructure working code.

## 8. Code-shape rules that must not erode

1. `src/core/` has no Phaser import. Gameplay rules must run in Node.
2. No scene imports another scene. Use the event bus or a service.
3. Gameplay questions are answered from `WorldState`, never from a Phaser object.
4. A new puzzle is data, not code. If it needs a new primitive, that is a review.
5. One `AudioSystem` owns sound. Scenes do not call `this.sound` directly.
6. Guard tests in `TEST_PLAN.md` §2.1 must exist and must be shown to fail once.

## 9. TSA compliance

`AI_USAGE_LOG.md` exists for the TSA submission. Log each AI session: date, tool, what it produced, what a human reviewed.
Do not cite TSA rule numbers or limits unless the rule text is in this repository. The rule document is not yet attached.
