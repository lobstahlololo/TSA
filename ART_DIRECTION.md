# ART_DIRECTION.md

> **Status: PROPOSAL for team review.**
> One reference is now in use: **`nichenaut.app`**, named by the team. It sets the space backdrop, the interface language (deep navy, one cyan hairline, square panels, wide letter spacing), and the sprite density. Only palette, panel shape, and pixel scale were taken from it; no art, layout, or code was copied. The three review frames remain **drawn shapes, not painted sprite art**: they prove palette, scale, composition, and the hologram treatment. They are not finished assets.
>
> The game currently draws itself in code with no art files at all (`ASSET_CREDITS.md`).

## 0. Review the frames first

```bash
npm run dev
```
Then open `/styleframes.html?frame=planet`, `?frame=town`, `?frame=ship`.
Screenshots: `qa/style-planet.png`, `qa/style-town.png`, `qa/style-ship.png`.

Each frame is 320×180 native, shown at 4×. That is the real pixel density of the finished game, not an illustration.

### The five tests a frame must pass

1. **Four-way read.** At a glance, in motion, tell apart: the player, the player's hologram, a crew hologram, a living character.
2. **Grayscale read.** Print the frame in black and white. The player must still be the easiest thing to find.
3. **One-second test.** Show it for one second. Name the one interactable. If the viewer guesses wrong, the frame fails.
4. **Silhouette test.** Fill every actor with black. Player and hologram should still be distinguishable by shape alone (the hologram stands with a wider base light, the player does not).
5. **Palette lock.** Every pixel is from that zone's palette. One foreign colour is a fail.

## 1. Identity in one sentence

**A warm, living alien world lit by alien light, interrupted by cold human technology that glows cyan.**
The planet is coral, violet, and teal. The town is terracotta and lamplight. The ship is graphite and one cold beam. Cyan means "human recording", and it exists nowhere else in nature on this planet.

That contrast is the whole visual thesis. If a player can tell which half of the game they are looking at from a thumbnail, the art direction works.

## 2. Resolution, density, and grid

| Item | Value | Rule |
| --- | --- | --- |
| Native resolution | 320 × 180 | The only space art is authored in |
| Display scale | 4× integer → 1280 × 720 | Never fractional. Never smooth-scaled |
| Filtering | nearest neighbour | `pixelArt: true`, antialias off |
| Map tile | 40 × 40 | Ground, road, and walls snap to this grid |
| Tile size | 16 × 16 | Props and sprites use this smaller grid |
| Room size | 20 × 11.25 tiles | Camera shows one room per puzzle |
| Player sprite | 16 × 24, drawn at 2× = 32 × 48 | Fills the 34 × 48 body box |
| Crew sprite | 16 × 24, drawn at 2× | Lavender suit, coat seam, cyan visor |
| Town person | 16 × 24, drawn at 2× | Antennae, eye lights, robe hem, own body colour |
| Small prop | 16 × 16 | |
| Large prop | 32 × 32 | Maximum 32 × 48 for set pieces |
| Door (vertical) | 16 × 48 | Frame + 6 animation frames |
| Plate | 32 × 16 | Sits flat, 2 states |
| Walk speed | 190 px/s → 3.2 px per tick | Animation must match this, not the other way around |

**No half pixels.** Grey-box coordinates do not snap today; the art pass must round every sprite position and let the camera round pixels.

The game itself draws at 1280 × 720 and uses the same grid at 2×: one sprite pixel is two screen pixels. The 320 × 180 at 4× rule applies to the review frames and to any future tile atlas.

## 3. Perspective and light

- **One perspective for all three zones:** top-down oblique at about 60°. A 16 px footprint shows 12 px of vertical face. No isometric grid, no front-facing walls in the walkable plane.
- **One key light:** upper right, always. Shadow falls lower left. Zone lights (moon, lanterns, ship lamp) may add fill, but they must not flip the shadow direction.
- **Shadows are hard.** One flat band, 1 px darker, offset down-left. No soft shadows, no blur, no ambient occlusion noise.
- **No gradients except light volumes.** Sky is 4 bands with a checkerboard dither. Lamp cones are the only place an alpha ramp is allowed.

## 4. Colour palettes

Hex values live in `src/art/palette.ts` and are the single source of truth. Do not introduce a colour that is not in this table.

**The interface reference (`nichenaut.app`) sets the shared values:** deep navy space, one cyan accent, lavender as the second accent, near-white ink, and square panels with a hairline edge. The zones keep their own hues under that system: the planet is violet and coral, the town is ochre and terracotta, the ship is graphite. No asset was copied from the reference. Palette, pixel density, and panel shape were taken from it.

### 4.1 Planet surface — dawn, alive, unfamiliar

| Role | Hex | Notes |
| --- | --- | --- |
| outline | `#141024` | Never pure black |
| sky deep | `#1E1436` | Top band |
| sky mid | `#35204F` | |
| sky rose | `#6E3A63` | |
| sky coral | `#D1706A` | Horizon band |
| moon / star | `#E9DCD6` / `#EEF1FF` | Key light lives here |
| ridge far / near | `#33265A` / `#452F63` | Far is lighter |
| moss dark / mid / light | `#1F4A44` / `#2B6355` / `#42907A` | Three bands only |
| flora deep / mid / light | `#9A4358` / `#E0705F` / `#F2A07A` | Coral reds, never orange-red |
| spore / spore light | `#6FD3C7` / `#A8F0E4` | The planet's own "glow", teal not cyan |
| stone / stone light | `#5F5276` / `#83749A` | Violet stone, not grey |
| sand / sand light | `#B59A7C` / `#D8C2A4` | Paths and blown dust |
| pod metal / shade | `#B9A98F` / `#6F6052` | Human wreckage, warm metal |
| rim light | `#FFD9A8` | 1 px on the moon-facing edge |

**Rule:** no earth-green foliage. Greens are pushed toward teal. Red is pushed toward coral.

### 4.2 Alien town — dusk, inhabited, warm

| Role | Hex | Notes |
| --- | --- | --- |
| outline | `#161020` | |
| sky deep / mid / rose | `#241638` / `#4E2A4E` / `#8C504F` | Dusk |
| wall / light / shadow | `#C9995A` / `#E3BC86` / `#8A6236` | Ochre plaster |
| roof / light / dark | `#B4543C` / `#D97A52` / `#6F3226` | Terracotta tile |
| tile seam | `#5C2620` | |
| street / cobble / cobble light | `#332C3C` / `#473A4E` / `#584758` | Low contrast on purpose |
| shadow | `#1C1226` | |
| window / window dim | `#FFC66B` / `#C98A3E` | The only warm light |
| frame | `#33241F` | |
| cloth / cloth light | `#2E6F6B` / `#4E9C92` | Teal accents tie the zones together |
| plant / dark | `#5A8F72` / `#3D6A56` | |
| lantern / glow | `#FFD98A` / `#FF9D4A` | |
| stone | `#8D7C8A` | |

**Rule:** cyan is forbidden here, at any alpha. This zone has no human recording technology.

### 4.3 Abandoned ship — interior, cold, industrial

| Role | Hex | Notes |
| --- | --- | --- |
| outline | `#05070F` | |
| wall dark / wall / light | `#0B1220` / `#131C2E` / `#1B2740` | Graphite navy, never neutral grey |
| panel edge / rivet | `#2C3D5C` / `#415C7A` | Structure reads through edges |
| grate / grate light | `#080D18` / `#121B2C` | |
| floor / light / walkway | `#0C1322` / `#151F33` / `#18243A` | |
| pipe / pipe light | `#27374F` / `#3B5170` | |
| lamp | `#C9ECFF` | One cone |
| signal | `#7FE3FF` | Screens, emitters, hologram family |
| signal dim | `#2B7B9B` | |
| emergency | `#FF8A5C` | Exactly one per room, at most |
| scuff / dust | `#4A5D76` / `#D8ECFF` | |

**Rule:** the ship is the only cold zone, and the only place cyan is native.

### 4.4 Hologram (shared, all zones)

| Role | Hex |
| --- | --- |
| core (visor, glint) | `#E6FBFF` |
| body | `#A8F0FF` |
| mid | `#7FE3FF` |
| rim | `#4CC9F0` |
| deep | `#1E7FA8` |
| afterimage | `#7FE3FF` |
| glitch slice | `#CFF7FF` |

### 4.5 Actors

Each sprite is a 16 x 24 grid of roles: `#` outline, `L` highlight, `W` suit, `G` shade, `D` deep shade and boots, `V` visor rim, `T` visor light, `g` glint, `C` badge or eye light.

| Role | Player | Crew |
| --- | --- | --- |
| outline `#` | `#080A14` | `#080A14` |
| highlight `L` | `#F4F7FF` | `#F2EEFF` |
| suit `W` | `#CCD4EA` | `#C4BCED` |
| shade `G` | `#8F9CBB` | `#8E87BD` |
| deep shade / boots `D` | `#55607D` | `#5B5588` |
| visor rim `V` | `#081422` | `#0B1024` |
| visor light `T` | `#45D9FF` | `#9FE8FF` |
| glint `g` | `#FFFFFF` | `#FFFFFF` |
| badge `C` | `#9E9EFF` | `#8FF2C8` |

**Town people** take their own body colour from the level file. The shade, deep shade, and highlight are derived from it by a fixed multiplier, so one sprite stays consistent in any colour. Eye light is `#FFD166`.

**Why the player is near-white:** it is the brightest silhouette in the whole game. Holograms are cyan, so a player reads as solid at a glance without a health bar or a marker.

### 4.6 Interface

Deep space panels with one cyan edge and lit pixels for anything you can press.
It stays in the same world as the story, and it reads over the bright map.

| Role | Hex | Notes |
| --- | --- | --- |
| paper | `#0E1A2E` | Card fill: deep navy |
| paper alt | `#122139` | Pressed or nested surface |
| paper light | `#9FE8FF` | The faint inner line, and the sheen on a button |
| track | `#1B2B47` | Empty part of a bar |
| edge | `#4CC9F0` | The one cyan: card border, headings |
| edge soft | `#2B6D86` | Quiet borders |
| ink | `#E9F4FF` | Body text |
| ink soft | `#9FB6D8` | Secondary text |
| heading | `#7FE3FF` | Headings and key caps |
| on bright | `#06121F` | Text on the bright button |
| sky | `#16233C` | Chips and tags |
| sunny | `#8EF0FF` | The primary button and the title glow |
| coral | `#FF9FB8` | The other ending |
| mint | `#7FF0C0` / deep `#8FF2C8` | Progress and success |
| lilac | `#B9A6FF` | A distant world's ring |
| grass | `#8EF0A8` | Hologram progress |
| danger | `#FF6B78` | Recording only |
| shadow | `#02040A` | Card shadow, at 22 % |

### 4.7 Deep space

| Role | Hex | Notes |
| --- | --- | --- |
| void / void deep | `#05060F` / `#03040A` | Behind the deck and on the title |
| star | `#EEF1FF` | 1 px, a few 2 px, a few lavender |
| planet | `#141C34` | The pixel planet on the title and the ending |
| land / land light | `#234A4A` / `#356A5C` | Sparse blocks, never confetti |
| cloud | `#9FB6D6` | Few, at 30 % alpha |
| atmosphere | `#7FE3FF` | One bright line on the lit edge |
| lights | `#FFC46B` | City lights, night side only |

## 5. Character design

Sprites are authored as string grids in `src/art/actors.ts`: 16 characters wide, 24 rows tall, one character per pixel. A role letter picks a colour, so a sprite can be recoloured without redrawing it.

- **Player.** 16 × 24. Round helmet, bright cyan visor three pixels tall with a 2 px glint, near-white suit with shoulder shade, a lavender chest badge and belt buckle, knee boots, and a life pack behind the shoulder in the side view. Light from the upper right: the right column is the highlight, the left column is shade.
- **Walk frames.** The player has a second 16 × 24 grid per view (`frontStep`, `eastStep`): the torso is identical and the leading leg reaches one pixel wider. The torso bobs one pixel on that frame, so the feet stay on the deck. Holograms replay the same two frames the player recorded. `test/actors.test.ts` checks every grid is 16 × 24 and uses only legend pixels.
- **Crew (holograms only).** 16 × 24, same grid, a lavender coat with a deep centre seam and one mint badge on the belt, so they read as crew and never as the player.
- **Town people.** 16 × 24. Two antennae with lit knobs, two eye lights, a dark mantle over a robe that widens to the hem, and a deep trim band at the bottom. The body colour comes from the level file, so each person has their own colour and one silhouette.
- **Rule:** every edge is a 1 px dark outline, so a sprite reads on any floor. No character is more than 5 colours plus outline. Faces are not drawn. Pose and visor carry emotion.

## 6. Animation specification

| Clip | Frames | Rate | Notes |
| --- | --- | --- | --- |
| idle | 2 | 3 fps | 1 px breath on the torso, not the whole body |
| walk | 4 | 8 fps | Contact, pass, contact, pass. 1 px vertical bob |
| interact | 3 | 10 fps | Non-looping, once per press |
| door open | 6 | 12.5 fps | Non-looping, reverse to close |
| plate press | 2 | 8 fps | |
| hologram spawn | 4 | 12.5 fps | Vertical wipe, no particles |
| level fade | — | 300 ms | Solid colour, not a dissolve |

- Sheets are horizontal strips with 1 px padding, no bleeding between frames.
- Simulation runs at 60 Hz; animation is sampled from sim time so a replayed hologram shows exactly what was recorded, with no extra animation work.
- Sprite animation must contain no sub-pixel movement. Positions are rounded before drawing.

## 7. Hologram visual language

The rule is: **luminous, transparent, and clearly not solid.** Nothing more.

| Layer | Treatment |
| --- | --- |
| Afterimage | The pose drawn once, offset 3 px, alpha 0.14 |
| Body | Three alpha bands: 0.26 outer, 0.42 centre, 0.5 visor |
| Rim | 1 px `#24C8F0` at 0.6–0.85 on silhouette blocks only |
| Core | 1 px bright edge where the volume is dense |
| Scanlines | Every third row, alpha 0.12, never animated faster than 6 fps |
| Distortion | One horizontal slice shifted 2 px, 2 frames, about every 0.8 s |
| Base light | Small elliptical pool at 0.12 |
| Despawn | 4-frame vertical wipe |
| Audio | One signature tone, rising, 180 ms |

**Banned:** bloom, blur, additive white glow, particle bursts, chromatic aberration, full-screen scanline filters, "digital rain", or anything that makes the UI harder to read.

## 8. Environment design principles

1. **Three values per surface.** Light, mid, dark. If a surface needs a fourth, it is too detailed.
2. **Silhouette first.** Ground, wall, and doorway must be identifiable from the outline alone.
3. **One landmark per room.** An outcrop, a lantern, a lamp beam. Players navigate by landmarks, not by coordinates.
4. **Interactables are the brightest small thing.** 1 px accent edge plus a 2 px slow pulse. Decoration never uses an accent at full value.
5. **Tell the story in objects, not text.** The crashed pod, the crew's meal tray still on the table, the airlock handprint. One prop per room carries information.
6. **Clutter is measured.** Maximum 12 decorative props per screen, and none within 24 px of an interactable.
7. **Depth by value, not blur.** Distant layers are lighter and lower contrast. No depth-of-field.
8. **Room reads in one look.** A puzzle must be understandable from a single 320 × 180 view.

### 8.1 The tile map

The level is drawn as a tile map at 40 × 40 per tile, so it lines up with the 40 px walls in the level files.

Every level is a spacecraft deck. The story happens inside the wreck: the deck under your feet is steel on all five decks, and only the light changes.

| Deck | Ground | Walls | Props |
| --- | --- | --- | --- |
| Hull (crash site, relay ridge) | cold steel plates, bolts, floor grates, a lit walkway | bulkhead panels with rivets and one cyan trim | cable runs, a buckled plate, cable spills, small debris |
| Port (town, ferry dock) | warmer steel, the same walkway | bulkhead with a brighter cyan trim | lockers, crates, benches, vents |
| Core (containment, vault) | darker plates, the same walkway | bulkhead with one warm emergency trim | coolant tanks, pipe bends, hazard stripes |

Rules:

- **Ground is baked once.** Each room is drawn into a texture on load, then drawn as one image. A room is a few thousand shapes, and a `Graphics` object is rebuilt every frame, so drawing it live costs the frame rate.
- **No per-tile colour swaps.** One base colour, then soft patches, tufts and pebbles placed by a fixed hash. A checkerboard of tile colours reads as a grid, not as ground.
- **Props never change the rules.** Doors, plates, machines and exits are drawn inside the rect the level file already uses. Nothing moves, and no collision comes from art.
- **Map text gets its own surface.** A sign sits on a dark navy board with a cyan edge, every label carries a dark chip, and the room name sits on the same chip. Light ink on dark steel is the only pair used on the map.

## 9. Interface styling

The interface is the same world as the story: a ship console on deep space,
cyan edges, lit pixels for anything you can press. One shape language holds
every screen together.

- **One card shape.** Navy fill with the top-left and bottom-right corners cut at 45°, a 3 px cyan edge, a faint bright inner line, a light sheen on the top edge, faint readout lines (`scanlines()`), and a soft shadow. Cards use a cut of 14 to 20 px; chips use 8. A thin accent rail down the left edge marks a live card (recording, a hologram in use, a point to spend).
- **One pressable shape.** A lit cyan bar with two cut corners, a soft halo of nested low-alpha shapes, a top sheen, and an almost-black label. One per screen at most.
- **Key caps.** Pause rows and dialogue tags sit in a chamfered key cap or tag chip, sized to their text.
- **Screen frame.** The title screen has small L brackets with lit dots at the four corners (`hudFrame()`), so it reads as one console. Overlays do not repeat it.
- **Colour has meaning.** Cyan for structure and the main action, mint for progress, coral for the other ending, red for recording only.
- **Text is light on dark.** Body `#E9F4FF`, secondary `#9FB6D8`. No text smaller than 10 px, and 14 px for anything you must read.
- **On the map, text carries a halo.** Labels get a stroke; the room name and the level name sit on small dark chips.
- **Bars are segmented pills.** A rounded track, a rounded lit fill with a cap highlight, and a tick every 16 px.
- **HUD cards and floating plates.** The HUD draws three cut-corner cards with a live accent rail. The prompt, the notice, the story line, and the cleared banner each get a dark cut-corner plate sized to their text, so words never sit bare on the deck.
- **Overlays.** Dialogue uses a lit name plate, a role tag sized to its text, and one row plate per choice with a lit tick on every open choice. The character sheet uses one card per attribute with lit rank pips. Pause uses key caps. The ending adds a stepped planet arc below the card; gold for the true end, coral for the escape.
- **Space is drawn softly.** Nebulae are nested low-alpha circles (`glow()`), never flat discs, and a planet in the background is a soft haze, never a hard edge.
- HUD anchors: recorder top-left, hologram top-right, character bottom-left, prompt above the player, story line low centre.
- Banned: paper or sunny-meadow screens, hard-edged nebula discs, thin hairlines on their own, tiny grey labels, rounded cartoon cards, and more than three cards on screen at once.

## 10. Asset naming

```
<zone>_<category>_<name>_<variant>_<state>.<ext>
```

| Segment | Allowed values |
| --- | --- |
| zone | `planet`, `town`, `ship`, `ui`, `fx` |
| category | `char`, `prop`, `tile`, `bg`, `fx`, `ui`, `audio` |
| name | lowercase, one word where possible |
| variant | `a`, `b`, `01`, `02` |
| state | `idle`, `walk`, `off`, `on`, `open`, `closed`, `lit` |

Examples: `ship_prop_console_a_off.png`, `planet_tile_ground_02.png`, `fx_holo_scan_sheet.png`, `town_char_npc_a_idle.png`.

Atlases: `atlas_<zone>.png` with `atlas_<zone>.json`, packed at 2048² with a 2 px extrude. No spaces, no capitals, no `sprite1.png`.

## 11. Prioritised asset inventory

**P0 — required before level 1 can stop being grey box.** These are the blocks the gameplay needs.

| Asset | Frames / pieces | Depends on |
| --- | --- | --- |
| Player sheet | idle 2 + walk 4, front and side = 12 | Character sheet approved |
| Crew hologram sheet | 4 | Hologram test |
| Tileset per zone | 24 tiles each (ground 8, wall 6, trim 4, edge 6) = 72 | Palette lock |
| Pressure plate | 2 states | |
| Door + frame | 6 frames × 2 types | |
| Console / switch / cycle switch | 2 states each | |
| Emitter pedestal | 2 states | |
| Hologram overlay | procedural, no art file | |
| HUD frame, icons, bars | 1 set | UI spec |
| Bitmap fonts | 5 × 7 and 7 × 9 | |

**P1 — needed for a polished level 1 and a credible level 2.**

- 3 NPC sheets (idle + 2 gestures each)
- 20 props across three zones (crates, lanterns, pipes, flora clusters, signage)
- 3 background layers per zone (far, mid, near) at 320 × 180
- Ambient effects: dust motes, spore drift, steam, 3 sheets
- 4 dialogue portraits at 32 × 32
- Zone music and 12 SFX (footstep, plate, door, switch, hologram spawn, hologram loop, UI move, UI confirm, pickup, ambience ×3)

**P2 — finishing work, after the game is playable end to end.**

- Ending illustrations (2)
- Title screen art
- Crew memory vignettes (3 stills)
- Extra flora and damage variants

## 12. What this pipeline refuses

| Refused | Reason |
| --- | --- |
| Smooth gradients and bloom | They hide the pixel grid and read as generic |
| AI-generated art in the shipped build | It cannot hold a locked palette or a 16 px grid, and it looks like every other generated image. Logged as a source only |
| Mixed resolutions | 1× AND 4× sprites in one frame destroy the density |
| Photo textures or filtered noise | They fight the palette |
| Dashboard-style UI | Not a website; the game is the interface |
| Decorative cyan | Cyan is reserved for human technology and holograms |
| More than 20 colours per zone | Palette discipline is the identity |

## 13. Source and AI disclosure

- No external art, audio, or font assets exist yet. The review frames, the sprites, and the interface were **authored as code by an AI assistant** (`StyleFrameScene.ts`, `actors.ts`, `ui.ts`, `palette.ts`) and logged in `AI_USAGE_LOG.md`.
- **`nichenaut.app` is a style reference only.** Its screenshot was reviewed for palette, panel shape, and pixel density. No image, layout, font file, or code was copied from it, and nothing from it ships in this game.
- No image-generation model was used. The brief asks for art that does not look AI-generated; a generator cannot hold a 16 px grid or a locked palette, so painting and code-drawn review frames are the right tool. If the team decides to use generated concept art, it must be logged in `AI_USAGE_LOG.md` and listed in `ASSET_CREDITS.md` as a source, never as final art.
- **Team sketches and references are still missing.** Send them and this document gets checked against them, one palette and one silhouette at a time.

## 14. Decisions needed from the team

1. Approve or reject the palette sets, zone by zone.
2. Approve the player and crew silhouettes, or supply sketches.
3. Choose the pixel density: 320 × 180 at 4× (proposed) or a larger canvas such as 480 × 270 at 3×.
4. Confirm the light rule: upper right, one key light, hard shadows.
5. Say who draws the P0 set, and whether it is hand-drawn, commissioned, or code-drawn.
