# ASSET_CREDITS.md

Every asset in the game goes here before it ships. Original work, purchased packs, and free assets all get an entry.

## Rules

1. No asset enters `src/assets/` without a row in the table below.
2. Every licence has a file in `licences/` (the licence text as downloaded), named to match the row.
3. Art or audio generated with an AI tool is a **source**, not an original. Log it, and log the tool in `AI_USAGE_LOG.md` too.
4. If the licence is unclear, the asset does not ship.
5. Credit screens are built from this table.

## Shipped game assets

**None.** The prototype draws every shape at run time with Phaser `Graphics`. There are no image, audio, or font files. Nothing needs attribution yet.

That is deliberate for M1: a grey box cannot be mistaken for finished art.

## Art review frames (not shipping assets)

| What | Where | Author | Source |
| --- | --- | --- | --- |
| Three style frames (planet, town, ship) | `src/scenes/StyleFrameScene.ts`, `src/art/*.ts` | AI-authored code (Buffy / Freebuff), reviewed by the team | Original, written for this project |
| Frame screenshots | `qa/style-*.png` | Captured from the game | Same as above |

No image-generation model was used and no third-party art was referenced. If generated concept art is ever added, it belongs in this table as a source, never as final art.

## Libraries

| Item | Version | Licence | Notes |
| --- | --- | --- | --- |
| phaser | 3.90.0 | MIT | Engine |
| vite | 5.4.21 | MIT | Build tool, dev only |
| typescript | 5.6+ | Apache-2.0 | Type checking, dev only |
| vitest | 2.1.9 | MIT | Tests, dev only |
| puppeteer-core | 26.1.0 | Apache-2.0 | QA tool, dev only, uses the installed Chrome |
| @types/node | 26.x | MIT | Types, dev only |

Only Phaser ships in the build. The rest are development tools and are not in `dist/`.

## Asset register

| # | File | Type | Author | Source URL | Licence | Attribution text | Entered | Verified by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| — | _empty_ | | | | | | | |

Fill this at the M8 art pass. Planned budget per asset type is in `ART_DIRECTION.md` §4.
