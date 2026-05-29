# Game Design Document

## Overview

A 2D side-scrolling platformer. The player controls a character who must traverse a single level of floating platforms, collect coins, and reach a flag to complete the level. The game features double jump and dash mechanics, water ambience, and particle effects for movement feedback. There are no enemies or hazards — the challenge is purely navigational.

## Player Character

### Visuals

- The player is a sprite from the "Shape Characters" atlas (`tilemap-characters-packed.png`).
- **Idle**: frame `tile_0000.png` (a square character with eyes).
- **Walk**: cycles between `tile_0000.png` and `tile_0001.png` at 15 fps.
- **Jump**: frame `tile_0001.png` (same as second walk frame, displayed as a single still frame).
- The sprite flips horizontally to face the direction of movement.

### Spawn Position

- Player spawns at world coordinates **(30, 345)** — near the left edge of the map, on the ground layer.

### Physics & Movement

| Property | Value |
|---|---|
| Physics body | Arcade, dynamic |
| Gravity | 1200 px/s² (downward) |
| Horizontal acceleration | 260 px/s² |
| Horizontal drag (idle deceleration) | 900 px/s² |
| Max horizontal velocity | 300 px/s |
| Max vertical velocity | 700 px/s |
| World bounds collision | Yes — player cannot leave the map boundaries |

### Jump

- **Jump velocity**: -500 px/s (upward).
- **Double jump**: The player can jump up to **2 times** before needing to land. A jump counter (`jumpCount`) increments on each jump and resets when `body.blocked.down` becomes true (player touches ground or a platform surface from above).
- Both the first and second jump apply the same velocity.

### Dash

- **Dash speed**: 450 px/s (instant velocity set, not additive).
- Activated by pressing **Shift**.
- Dash direction follows the player's current facing: if the sprite is flipped (facing right), dash applies +450 px/s; if unflipped (facing left), dash applies -450 px/s.
- Dash is velocity-based (not acceleration-based), so it overrides current horizontal velocity instantly.
- No cooldown or limit on dashes.

### Movement Controls

| Input | Action |
|---|---|
| Left arrow | Accelerate left |
| Right arrow | Accelerate right |
| Up arrow | Jump (press repeatedly for double jump) |
| Shift | Dash in facing direction |
| R | Restart the level |
| D | Toggle physics debug overlay |

## Collectibles

### Coins

- **Count**: 15 coins placed throughout the level via the Tiled "Objects" object layer.
- **Visual**: Tile index 151 from the tilemap spritesheet (`tilemap_packed.png`, 18×18 px tiles).
- **Physics**: Static body — no movement, no gravity. Detected via overlap (not collision), so the player passes through them.
- **Behavior on collection**: The coin sprite is immediately destroyed. No score is tracked — coins have no mechanical effect beyond collection feedback.
- **Collection feedback**:
  - Sound: `sfx_coin.ogg` at volume 0.25.
  - Camera: white flash lasting 80ms (RGBA 255,255,255,255).

## Level Goal

### End Flag

- **Count**: 1 flag, placed via the Tiled "Flag" object layer.
- **Location**: World coordinates approximately (1414, 306) — near the right side of the map.
- **Visual**: Tile index 111 from the tilemap spritesheet (gid 112 in Tiled, which is 1-indexed).
- **Physics**: Static body. Detected via overlap.
- **Behavior on contact**: Physics pauses immediately. "LEVEL COMPLETE" text is displayed at the center of the camera viewport (white text, 32px font, black background with padding). No further input is processed.
- **Win feedback**:
  - Sound: `sfx_gem.ogg` at volume 0.35.
  - Camera: shake lasting 300ms at intensity 0.01.
- **No score is displayed. No transition to another scene.** The player must press R to restart.

## Level Structure

### Tilemap

- **File**: `platformer-level-1.tmj` (Tiled JSON export).
- **Source file**: `platformer-level-1.tmx` (Tiled project file, not used at runtime).
- **Grid**: 80 columns × 25 rows.
- **Tile size**: 18 × 18 pixels.
- **World pixel dimensions**: 1440 × 450 px.
- **Orientation**: Orthogonal.
- **Render order**: Right-down.

### Layers

| Layer | Type | Purpose |
|---|---|---|
| `Ground-n-Platforms` | Tile layer | All solid terrain and water tiles |
| `Objects` | Object group | Coin placements (objects named "coin", gid 152) |
| `Flag` | Object group | End goal placement (object named "end", gid 112) |

### Collision

Collision is driven by a custom boolean property `collides` set on individual tiles in Tiled. The following tile IDs have `collides: true`:

| Tile IDs (0-indexed) | Visual description (inferred from positions) |
|---|---|
| 0–3 | Grass/dirt top row (left edge, middle, middle, right edge) |
| 20–23 | Stone/brick top row |
| 34 | Solid dirt block |
| 40–43 | Stone variant row |
| 47–50 | Platform tiles (left edge, middle, middle, right edge) — thinner platforms |
| 60–63 | Another ground/platform variant |
| 80–83 | Deeper underground row |
| 100–103 | Deep stone row |
| 120–123 | Lowest row stone |
| 140–143 | Deepest row |

Tiles without `collides: true` do not block the player — the player falls through them.

### Water Tiles

Three tile IDs have a custom boolean property `water: true`: **33, 53, 73**. These tiles are non-collidable and spawn a particle emitter at their position (see Water Ambience below).

### Level Layout (summary)

- The level runs left to right.
- The ground floor is at the bottom (rows 22–24), composed of stone/dirt tiles with sections of water (tiles 33/53/73 appear in the ground row creating water gaps).
- Platforms are scattered at various heights, requiring jumps to traverse.
- The player starts at the far left and must reach the flag at the far right.
- There are no moving platforms, breakable blocks, or one-way platforms.

## Visual Effects

### Walking Particles

- **Sprite frames**: `smoke_03.png` and `smoke_09.png` from the `kenny-particles` multi-atlas.
- **Behavior**: A continuous emitter follows the player's feet, emitting while the player is moving on the ground. Stops when the player is idle or airborne.
- **Placement offset**: Follows the player sprite with an offset of approximately ±(displayWidth/2 - 10) horizontally (trailing foot) and (displayHeight/2 - 5) vertically (foot level). The horizontal offset sign flips with direction.
- **Particle parameters**:
  - Scale: start 0.02, end 0.08 (grows over lifetime)
  - Lifespan: 250ms
  - Alpha: start 0.7, end 0 (fades out)
  - Quantity: 1 per emission
  - Frequency: 120ms between emissions
  - Horizontal speed: ±25 px/s (direction matches walk direction, opposite sign)

### Jump Particles

- **Sprite frame**: `star_06.png` from the `kenny-particles` multi-atlas.
- **Behavior**: A one-shot burst of 6 particles emitted at the player's position (offset +10px down from center) on each jump (first and second).
- **Particle parameters**:
  - Speed: random between 20–80 px/s in all directions
  - Scale: start 0.04, end 0
  - Lifespan: 250ms
  - The emitter is destroyed 300ms after creation.

### Water Ambience

- **Sprite frame**: `bubble_01.png` from the `kenny-particles` multi-atlas.
- **Behavior**: For each tile with the `water` property, a persistent emitter is placed at the tile's top center (pixelX + width/2, pixelY). Bubbles rise upward slowly.
- **Particle parameters**:
  - Speed Y: -20 to -50 px/s (upward)
  - Speed X: -5 to 5 px/s (slight horizontal drift)
  - Scale: start 0.03, end 0
  - Alpha: start 0.5, end 0
  - Lifespan: 2000ms
  - Quantity: 1 per emission
  - Frequency: 500ms between emissions

### Camera Effects

| Event | Effect | Duration | Intensity |
|---|---|---|---|
| Jump | Camera shake | 80ms | 0.002 |
| Dash | Camera shake | 120ms | 0.003 |
| Level complete | Camera shake | 300ms | 0.01 |
| Coin collected | Camera flash (white) | 80ms | Full white (RGBA 255,255,255,255) |

## Audio

### Sound Effects Used

| Asset File | In-Game Key | Trigger | Volume |
|---|---|---|---|
| `Sounds/sfx_jump.ogg` | `jumpSound` | Each jump (first and double) | 0.20 |
| `Sounds/sfx_coin.ogg` | `coinSound` | Coin collection | 0.25 |
| `Sounds/sfx_gem.ogg` | `winSound` | Level complete (flag contact) | 0.35 |

### Available but Unused

The following audio files exist in `assets/Sounds/` but are not referenced in the game:

- `sfx_bump.ogg`
- `sfx_disappear.ogg`
- `sfx_hurt.ogg`
- `sfx_jump-high.ogg`
- `sfx_magic.ogg`
- `sfx_select.ogg`
- `sfx_throw.ogg`

## Camera

| Property | Value |
|---|---|
| Zoom | 1.8× |
| Follow target | Player sprite |
| Follow lerp | 0.12 (horizontal and vertical) |
| Deadzone | 120 × 60 pixels |
| Bounds | Full map (0, 0) to (mapWidth, mapHeight) in pixels |

The camera zooms in at 1.8×, meaning the player sees approximately 800×500 pixels of the 1440×450 world at any time. The deadzone creates a region in the center of the screen where the camera does not move; the camera only scrolls when the player moves outside this zone.

## Rendering

- **Renderer**: Canvas (not WebGL).
- **Pixel art mode**: Enabled (`pixelArt: true`) — prevents blurring when sprites are scaled up.
- **Game canvas size**: 1440 × 900 pixels.
- **Canvas parent element**: `#phaser-game` in the DOM.

## Game Flow

1. **Load scene**: All assets are preloaded (tilemap, spritesheets, particle atlas, audio). Character animations (walk, idle, jump) are defined. Scene immediately transitions to the Platformer scene.
2. **Platformer scene**: Player spawns. Gameplay loop runs — player moves, jumps, dashes, collects coins, avoids falling. No time limit. No lives system. No enemies.
3. **Level complete**: On flag contact, physics freezes and "LEVEL COMPLETE" is displayed. The game does not advance further. The player may press R to restart the level from the beginning.

There is no title screen, menu, or level select. There is no game-over state (the only consequence of falling into water is that the player lands on solid ground beneath, since water tiles are non-collidable).

## Assets Inventory

### Images

| File | Format | Used As | Dimensions |
|---|---|---|---|
| `tilemap_packed.png` | Sprite sheet / tileset | Tilemap tileset image + object spritesheet | 360 × 162 |
| `tilemap-characters-packed.png` | Texture atlas | Player character sprites | (atlas) |
| `kenny-particles-0.png` | Multi-atlas page | Particle sprites (circles, dirt, fire, flame) | (atlas) |
| `kenny-particles-1.png` | Multi-atlas page | Particle sprites (flare, light, magic, muzzle, scorch) | (atlas) |
| `kenny-particles-2.png` | Multi-atlas page | Particle sprites (scorch, scratch, slash, smoke) | (atlas) |
| `kenny-particles-3.png` | Multi-atlas page | Particle sprites (spark, star) | (atlas) |
| `kenny-particles-4.png` | Multi-atlas page | Particle sprites (symbol, trace, twirl, window) | (atlas) |

### Data Files

| File | Purpose |
|---|---|
| `platformer-level-1.tmj` | Tiled level data (JSON), loaded at runtime |
| `platformer-level-1.tmx` | Tiled project source (XML), not loaded at runtime |
| `tilemap-characters-packed.json` | Atlas definition for character sprites |
| `kenny-particles.json` | Multi-atlas definition for particle sprites (references pages 0–4) |

### Audio Files

All in `assets/Sounds/`, all `.ogg` format. See the Audio section above for usage.

### Tileset Details

- **Name**: `kenny_tilemap_packed`
- **Image**: `tilemap_packed.png` (360 × 162 px)
- **Grid**: 20 columns × 9 rows = 180 tiles
- **Tile size**: 18 × 18 px
- **No margin or spacing** between tiles
- **Total tiles with `collides: true`**: 37 tile IDs
- **Total tiles with `water: true`**: 3 tile IDs (33, 53, 73)
