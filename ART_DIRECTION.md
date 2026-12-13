# ART_DIRECTION.md

> **Status: PROPOSAL for team review.**
> Two gaps to state plainly. First, **no sketches or approved visual references are in this repository**, so nothing here has been checked against them. Second, the three review frames are **drawn shapes, not painted sprite art**: they prove palette, scale, composition, and the hologram treatment. They are not finished assets.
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
| Tile size | 16 × 16 | All level geometry snaps to this grid |
| Room size | 20 × 11.25 tiles | Camera shows one room per puzzle |
| Player sprite | 16 × 20 | Centre of mass on the lower third |
| Crew sprite | 16 × 24 | Taller than the player on purpose |
| Small prop | 16 × 16 | |
| Large prop | 32 × 32 | Maximum 32 × 48 for set pieces |
| Door (vertical) | 16 × 48 | Frame + 6 animation frames |
| Plate | 32 × 16 | Sits flat, 2 states |
| Walk speed | 190 px/s → 3.2 px per tick | Animation must match this, not the other way around |

**No half pixels.** Grey-box coordinates do not snap today; the art pass must round every sprite position and let the camera round pixels.

## 3. Perspective and light

- **One perspective for all three zones:** top-down oblique at about 60°. A 16 px footprint shows 12 px of vertical face. No isometric grid, no front-facing walls in the walkable plane.
- **One key light:** upper right, always. Shadow falls lower left. Zone lights (moon, lanterns, ship lamp) may add fill, but they must not flip the shadow direction.
- **Shadows are hard.** One flat band, 1 px darker, offset down-left. No soft shadows, no blur, no ambient occlusion noise.
- **No gradients except light volumes.** Sky is 4 bands with a checkerboard dither. Lamp cones are the only place an alpha ramp is allowed.

## 4. Colour palettes

Hex values live in `src/art/palette.ts` and are the single source of truth. Do not introduce a colour that is not in this table.

### 4.1 Planet surface — dawn, alive, unfamiliar

| Role | Hex | Notes |
| --- | --- | --- |
| outline | `#1A1226` | Never pure black |
| sky deep | `#2A1B4A` | Top band |
| sky mid | `#452A63` | |
| sky rose | `#8A4A6E` | |
| sky coral | `#D9786B` | Horizon band |
| moon / star | `#F2D9C4` / `#F2E4FF` | Key light lives here |
| ridge far / near | `#4E3465` / `#3B2A57` | Far is lighter |
| moss dark / mid / light | `#24564A` / `#32705C` / `#4A9775` | Three bands only |
| flora deep / mid / light | `#A34A52` / `#E8735E` / `#F2A07A` | Coral reds, never orange-red |
| spore / spore light | `#6FD3C7` / `#A8F0E4` | The planet's own "glow", teal not cyan |
| stone / stone light | `#6B5B7A` / `#8D7C9C` | Violet stone, not grey |
| sand / sand light | `#C0A47F` / `#DCC6A4` | Paths and blown dust |
| pod metal / shade | `#B9A98F` / `#7A6A56` | Human wreckage, warm metal |
| rim light | `#FFD9A8` | 1 px on the moon-facing edge |

**Rule:** no earth-green foliage. Greens are pushed toward teal. Red is pushed toward coral.

### 4.2 Alien town — dusk, inhabited, warm

| Role | Hex | Notes |
| --- | --- | --- |
| outline | `#1C1220` | |
| sky deep / mid / rose | `#35204C` / `#6B3A58` / `#9C5A55` | Dusk |
| wall / light / shadow | `#C9995A` / `#E3BC86` / `#8A6236` | Ochre plaster |
| roof / light / dark | `#B4543C` / `#D97A52` / `#7E3728` | Terracotta tile |
| tile seam | `#6A2C22` | |
| street / cobble / cobble light | `#4A3A42` / `#5E4A52` / `#6D5660` | Low contrast on purpose |
| shadow | `#2A1B30` | |
| window / window dim | `#FFC66B` / `#C98A3E` | The only warm light |
| frame | `#3A2A24` | |
| cloth / cloth light | `#2E6F6B` / `#4E9C92` | Teal accents tie the zones together |
| plant / dark | `#5A8F72` / `#3D6A56` | |
| lantern / glow | `#FFD98A` / `#FF9D4A` | |

**Rule:** cyan is forbidden here, at any alpha. This zone has no human recording technology.

### 4.3 Abandoned ship — interior, cold, industrial

| Role | Hex | Notes |
| --- | --- | --- |
| outline | `#080C12` | |
| wall dark / wall / light | `#151D28` / `#1F2836` / `#2A3646` | Graphite blue, never neutral grey |
| panel edge / rivet | `#3D4F63` / `#50647A` | Structure reads through edges |
| grate / grate light | `#101821` / `#1C2734` | |
| floor / light / walkway | `#161F2A` / `#222D3A` / `#27333F` | |
| pipe / pipe light | `#33445A` / `#47607D` | |
| lamp | `#C9ECFF` | One cone |
| signal | `#4BE0FF` | Screens, emitters, hologram family |
| signal dim | `#1D8AA8` | |
| emergency | `#FF8A5C` | Exactly one per room, at most |
| scuff / dust | `#5C6F80` / `#D8ECFF` | |

**Rule:** the ship is the only cold zone, and the only place cyan is native.

### 4.4 Hologram (shared, all zones)

| Role | Hex |
| --- | --- |
| core (visor, glint) | `#D6F8FF` |
| body | `#8CEAFF` |
| mid | `#4BE0FF` |
| rim | `#24C8F0` |
| deep | `#1686B4` |
| glitch slice | `#BFF4FF` |

### 4.5 Actors

| Role | Player | Crew |
| --- | --- | --- |
| outline | `#1B1420` | `#141018` |
| highlight | `#F7E6C8` | `#D9CEDD` |
| suit | `#E0B184` | `#B9AEC4` |
| mid | `#C08050` | `#8E8299` |
| dark | `#7A4A2A` | `#5C5268` |
| visor | `#1F3B4A` | `#2A3A4A` |
| glint | `#6FE3FF` | `#9FE8FF` |
| badge | `#FF8A5C` | `#6FD3C7` |

**Why the player is cream and orange:** it is the only warm, high-value silhouette in all three zones. In the violet planet it separates by hue, in the ochre town by value, and in the graphite ship by both. That is deliberate, and it must survive the art pass.

### 4.6 Interface

`#E7F4FA` ink · `#8FB0C2` dim · `#4A657A` faint · `#4BE0FF` accent · `#FFC66B` warn · `#FF6B78` record only · `#060C12` panel.

## 5. Character design

- **Player.** 16 × 20, helmet and backpack silhouette, cream suit, dark teal visor with a 2 px glint. Three value steps on the suit. Read at 4× from across a room.
- **Crew (holograms only).** 16 × 24, long coat, taller helmet, desaturated lavender suit. They never appear solid, so their suit palette is chosen to sit inside the hologram treatment.
- **NPCs (to design).** 16 × 24, four frames of idle. Silhouettes must differ from the player by outline shape first, colour second.
- **Rule:** no character is more than 5 colours plus outline. Faces are not drawn. Pose and visor carry emotion.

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

## 9. Interface styling

- **No cards, no dashboards, no rounded panels.** Interface is thin lines and bracketed corners on the native pixel grid.
- Text: 5 × 7 bitmap font, 1 px letter spacing, no antialiasing. A 7 × 9 font for the text-size option.
- HUD anchors: recorder bottom-left, hologram bottom-right, prompt floats above the player, notices top-centre, pause centred.
- Two accent colours on screen at most. Record red is used for nothing else.
- Interaction prompt is a short label with a key cap, never a dialog box.
- Every HUD element sits outside the 24 px band around the player.
- Subtitles: 3 lines maximum, bottom-centre, `#E7F4FA` on 70% `#060C12`.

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

- No external art, audio, or font assets exist yet. The three review frames were **authored as code by an AI assistant** (`StyleFrameScene.ts`, `actors.ts`, `palette.ts`) and logged in `AI_USAGE_LOG.md`.
- No image-generation model was used. The brief asks for art that does not look AI-generated; a generator cannot hold a 16 px grid or a locked palette, so painting and code-drawn review frames are the right tool. If the team decides to use generated concept art, it must be logged in `AI_USAGE_LOG.md` and listed in `ASSET_CREDITS.md` as a source, never as final art.
- **Team sketches and references are still missing.** Send them and this document gets checked against them, one palette and one silhouette at a time.

## 14. Decisions needed from the team

1. Approve or reject the palette sets, zone by zone.
2. Approve the player and crew silhouettes, or supply sketches.
3. Choose the pixel density: 320 × 180 at 4× (proposed) or a larger canvas such as 480 × 270 at 3×.
4. Confirm the light rule: upper right, one key light, hard shadows.
5. Say who draws the P0 set, and whether it is hand-drawn, commissioned, or code-drawn.
