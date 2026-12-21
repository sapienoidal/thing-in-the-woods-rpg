# Grid Engine Studio

A multi-game **Phaser 3 + TypeScript + Vite** platform for defining, previewing, and hosting multiple grid-based games from a single shared, projection-agnostic engine.

Each hosted game lives in its own isolated module under `src/games/<game-id>/` (with optional runtime assets under `public/games/<game-id>/`), choosing whichever rendering projection, art style, and gameplay loop fits it best while reusing the same semantic tile grammar, biome system, text-segment parser, realm hierarchy, frustum streaming, and CLI visualization tooling.

---

## Hosted Games

| Game | ID | Rendering Style | Documentation |
| :--- | :--- | :--- | :--- |
| **Thing in the Woods** | `thing-in-the-woods` | Isometric 2:1 (64×32) | [src/games/thing-in-the-woods/README.md](src/games/thing-in-the-woods/README.md) |
| **Sunken Keep** | `sunken-keep` | Orthographic 2D Grid (48×48) | [src/games/sunken-keep/README.md](src/games/sunken-keep/README.md) |
| **Porter** | `porter` | Orthographic 2D Real-Time (48×48) | [src/games/porter/README.md](src/games/porter/README.md) |

---

## Quick Start

```bash
npm install
npm run dev
```

- Open the dev server URL (default `http://localhost:5173`) and switch between games using the top **Grid Engine Studio** bar.
- Deep-link directly into any hosted game with the `?game=<id>` query parameter:
  - `http://localhost:5173/?game=thing-in-the-woods`
  - `http://localhost:5173/?game=sunken-keep`
- Build for production (runs `tsc && vite build`):
  ```bash
  npm run build
  npm run preview
  ```

---

## Repository Layout

```text
├── index.html                        # Minimal host shell mounting #host-root
├── scripts/
│   └── preview-map.mjs               # Multi-game CLI segment visualizer (Iso & 2D)
├── public/
│   └── games/
│       └── <game-id>/                # Per-game static runtime assets (images, sheets)
└── src/
    ├── main.ts                       # Registers HOSTED_GAMES and boots GameHost
    ├── shared/                       # Subject-matter-agnostic engine & host platform
    │   ├── engine/
    │   │   ├── projections/
    │   │   │   ├── GridProjection.ts         # Projection interface & geometry types
    │   │   │   ├── IsometricProjection.ts    # 2:1 diamond isometric math
    │   │   │   └── OrthographicProjection.ts # Flat 2D rectangular grid math
    │   │   ├── GridMap.ts                    # Streaming, pooling, cutaway, pathfinding, editor
    │   │   ├── SemanticTileRegistry.ts       # Instanceable 3-char semantic code registry
    │   │   ├── BiomeManager.ts               # Instanceable BiomeRegistry & procedural fill
    │   │   ├── BoardSegmentParser.ts         # .segment.txt parser & building cluster detection
    │   │   ├── RealmManager.ts               # Realm -> Region -> Segment -> Tile hierarchy
    │   │   └── types.ts                      # Shared map, entity, and footprint interfaces
    │   ├── host/
    │   │   ├── GameRegistry.ts               # GameDefinition contract & registry
    │   │   └── GameHost.ts                   # Game switcher bar, URL sync, clean teardown
    │   └── styles/
    │       └── host.css                      # Studio switcher shell styles
    └── games/
        ├── index.ts                  # Central HOSTED_GAMES registry list
        └── <game-id>/                # Self-contained game module (manifest, config, data, scenes, ui)
```

---

## Shared Engine Architecture

All shared systems in `src/shared/engine/` are **instanceable** rather than global singletons, ensuring hosted games never collide on biome names, semantic tile overrides, realm IDs, or storage keys.

### 1. Pluggable Rendering Projections (`GridProjection`)
A game picks its rendering style by passing a `GridProjection` into `GridMap`:
- **`IsometricProjection`** — 2:1 diamond coordinate transforms, diagonal frustum culling, diamond cell/marker polygons, isometric depth sorting, and isometric 8-directional compass mapping.
- **`OrthographicProjection`** — flat 2D square/rectangular tile transforms, axis-aligned frustum culling, rectangular cell/marker polygons, row-based depth sorting, and cardinal/diagonal 8-way compass mapping.
- **Custom Projections** — implement `GridProjection` (`gridToScreen`, `screenToGrid`, `getVisibleGridBounds`, `getCellPolygon`, `getGroundDepth`, `getObjectDepth`, `getEntityDepth`, `getActionMarkerPolygon`, `calculateDirection`, `isBehindObject`) to support hex grids, skewed oblique views, or custom aspect ratios.

### 2. Core Tilemap Engine (`GridMap`)
- **Frustum Streaming & Zero-GC Sprite Pooling:** Dynamically activates only cells inside the camera viewport plus margin, recycling sprites back into pools when scrolled out of range.
- **Infinite Procedural Backdrop:** Any cell outside authored region bounds falls back to the active Realm's backdrop biome using deterministic coordinate-seeded PRNG.
- **Building Cutaway Controller:** Supports both `'composite'` facades (single multi-tile exterior art) and `'modular'` facades (per-cell roof/facade tiles), smoothly fading facades when the player steps onto doorway (`+`) or interior (`_`) cells.
- **BFS Pathfinding & Occlusion:** Built-in 4-neighbor BFS pathfinding (`findPath`) and metadata-driven `SILHOUETTE` / `KNOCKOUT` occlusion updates (`updateOcclusions`).
- **Map Editor Support:** Live tile painting, entity placement, JSON export/import, and projection-aware wireframe alignment guides (`renderAlignmentGuide`).

### 3. World Composition Hierarchy (`RealmManager`)
Worlds are composed cleanly from four layers:
1. **Realm** — top-level container with a default infinite backdrop biome, optional `playerSpawn` world coordinate, optional `chests` definitions (attaching named loot, lock conditions, and story flags—or placing chests on top of any terrain tile), placed Regions, and inter-realm `portals`.
2. **Region** — conditionally active macro zone (`condition`, e.g., `!story.flag_name`) with a `precedence` rank for tie-breaking overlapping tiles.
3. **Board Segment (`.segment.txt`)** — human-readable rectangular text grid laced at relative `(x, y)` coordinates inside a Region.
4. **Biome (`BiomeRegistry`)** — visual stylesheet translating semantic tile codes into concrete texture keys, spritesheet frames, origins, runtime visual `states` (e.g., `closed` / `open`), building configs, and weighted procedural backdrop pools.
5. **Shared Interactives & Assets (`ChestController`, `SharedPropTextures`)** — projection-independent interactive behaviors paired with optional shared 2D & isometric procedural textures that persist visual state across frustum culling and realm travel.

---

## Authoring Content with `.segment.txt`

Board segments use space-delimited **3-character semantic tile codes** that separate gameplay properties from artwork:

```text
# Optional header directives
PROJECTION: orthographic   # or 'isometric' (used by CLI visualizer)
BIOME: my-biome            # default biome for this segment
DEFAULT ...: ground_tile   # optional per-segment visual override

# Space-delimited 3-character tile grid
#s1 #s1 #s1 --- #s1 #s1 #s1
#s1 ... ... @01 ... *c1 #s1
#s1 |b1 |b1 |b1 ... ... #s1
#s1 |b1 _b1 #b1 ... *p1 #s1
#s1 #b1 +b1 #b1 ... ... #s1
#s1 #s1 #s1 #s1 #s1 #s1 #s1
```

### Standard Semantic Grammar

`[Slot 1: Domain/Layer]` + `[Slot 2: Family/Material]` + `[Slot 3: Role/Variant]`

| Prefix / Code | Meaning | Walkable | Notes |
| :---: | :--- | :---: | :--- |
| `...` | Natural ground | Yes | Delegates to active Biome ground visuals |
| `---`, `-1`, `-2` | Road / path | Yes | Paved or beaten trail variants |
| `~~~` | Shallow water | Yes | Higher AP cost (`2`), `wet` impact |
| `~xx`, `~XX` | Deep water / water boulder | No | Impassable liquid or water obstacle |
| `XXX`, `xxx` | Large / small barrier | No | `KNOCKOUT` / `SILHOUETTE` occlusion |
| `#s1`, `#s2`, `#p1`, `#a1` | Masonry / pillars / arch | Arch only | Standalone architectural props |
| `^1`, `^2` | Foliage / trees | `^1` only | Vegetation props |
| `*f1`, `*w1`, `*s1`, `*m1`, `*t1`, `*c1`, `*p1`, `*pu`, `*pd` | Interactives & portals | Varies | Campfire, well, shrine, mushroom, totem, chest, portal pad, stairs up (`*pu`), stairs down (`*pd`) |
| `\|<fam>` | Building back wall | No | Remains visible during interior cutaway |
| `#<fam>` | Building facade / roof | No | Fades out on cutaway |
| `_<fam>` | Building interior floor | Yes | Triggers cutaway when entered |
| `+<fam>` | Building doorway | Yes | Threshold triggering cutaway |
| `@..`, `E..`, `N..` | Entity spawns | Yes | Extracted as `PLAYER_SPAWN`, `MONSTER_SPAWN`, `NPC` |

Games can register additional domain-specific codes via `semantics.register(...)` on their own `SemanticTileRegistry` instance.

> **Comment Rule:** Lines starting with `//` or `#` (not followed by a 2–3 character alphanumeric tile token such as `#s1` or `#h1`) are treated as comments.

---

## Content Visualization CLI (`preview:map`)

Use the built-in terminal visualizer ([scripts/preview-map.mjs](file:///Users/benthielker/Documents/Projects/games/thing-in-the-woods-rpg/scripts/preview-map.mjs)) to inspect any `.segment.txt` file without launching a browser. It automatically discovers segments across all hosted games and auto-detects `PROJECTION: orthographic` vs. isometric diamond layout.

```bash
# List all segment files across every hosted game
npm run preview:map -- --list

# Preview a segment (auto-detects Isometric vs. 2D Orthographic from file header)
npm run preview:map src/games/thing-in-the-woods/data/segments/sample_house.segment.txt
npm run preview:map src/games/sunken-keep/data/segments/keep_courtyard.segment.txt

# Resolve a segment filename within a specific game folder
npm run preview:map -- --game sunken-keep crypt_vault.segment.txt

# Preview interior cutaway (ghosts '#' exterior facades/roofs)
npm run preview:map -- --cutaway src/games/thing-in-the-woods/data/segments/sample_house.segment.txt

# Override projection explicitly (--2d / --flat or --iso)
npm run preview:map -- --2d src/games/thing-in-the-woods/data/segments/sample_house.segment.txt
npm run preview:map -- --iso src/games/sunken-keep/data/segments/keep_courtyard.segment.txt
```

### CLI Options

| Flag | Description |
| :--- | :--- |
| `--list` | List all `.segment.txt` files across `src/games/*/data/segments/` |
| `--game <id>` | Filter default selection or resolve a filename inside `src/games/<id>/data/segments/` |
| `--cutaway` | Ghost `#` facade/roof tokens to inspect `_` interiors and `\|` back walls |
| `--2d`, `--flat`, `--ortho` | Force flat 2D orthographic grid output |
| `--iso`, `--isometric` | Force 2:1 staggered diamond isometric output |
| `--color` / `--no-color` | Force or disable ANSI colorized output |

---

## Hosting a New Game

To add a new game to Grid Engine Studio:

1. **Create an isolated game directory** at `src/games/<your-game>/`:
   ```text
   src/games/<your-game>/
   ├── README.md        # Game-specific design doc, controls, and world guide
   ├── manifest.ts      # Exports a GameDefinition with mount() and destroy()
   ├── config/          # Biomes, realms, tile metadata, and map factory
   ├── data/segments/   # .segment.txt board definitions
   ├── scenes/          # Phaser scenes (Preloader, GameScene, etc.)
   └── ui/              # Scoped HTML template & CSS
   ```
2. **Place any static image/audio assets** under `public/games/<your-game>/` and load them via `games/<your-game>/...` paths in your Phaser `Preloader`.
3. **Export a `GameDefinition` in `manifest.ts`**:
   ```ts
   import Phaser from 'phaser';
   import { GameDefinition, GameMountContext, MountedGameHandle } from '../../shared/host';

   export const myGame: GameDefinition = {
     id: 'my-game',
     name: 'My Game',
     subtitle: 'Short tagline',
     description: 'Brief summary of gameplay and style.',
     projection: 'orthographic', // or 'isometric'
     badge: '2D Grid',
     accentColor: '#10b981',
     mount({ rootEl }: GameMountContext): MountedGameHandle {
       rootEl.innerHTML = `<div id="my-game-canvas"></div>`;
       const phaserGame = new Phaser.Game({ /* ... */ });
       return {
         phaserGame,
         destroy() {
           // Clean up any window listeners/timers you registered
           phaserGame.destroy(true);
         }
       };
     }
   };
   ```
4. **Register the game** in [src/games/index.ts](file:///Users/benthielker/Documents/Projects/games/thing-in-the-woods-rpg/src/games/index.ts):
   ```ts
   export const HOSTED_GAMES: GameDefinition[] = [
     thingInTheWoodsGame,
     sunkenKeepGame,
     myGame
   ];
   ```

The game immediately appears in the studio switcher bar, works via `?game=my-game`, and its `.segment.txt` files are automatically discovered by `npm run preview:map -- --list`.
