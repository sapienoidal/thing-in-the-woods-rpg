# Engineering Roadmap: Parking Lot Priorities

This document tracks prioritized architectural initiatives for **Thing in the Woods RPG**.

---

## 📖 Architectural Terminology Reference

To eliminate ambiguity between the camera, authoring units, and world composition:

| Term | Scope | Description |
| :--- | :--- | :--- |
| **Realm** | Global World Level | The highest spatial container (e.g. *Mortal Realm*, *Fae Wilds*) with an infinite backdrop biome. Traveled via portals; only one Realm renders at a time. |
| **Viewport** | Render Window | The dynamic, visible on-screen camera frame centered on the player. Managed via frustum culling. |
| **Cell / Tile** | Coordinate $(x, y)$ | The fundamental isometric grid node ($64\times 64$px) storing ground, object, depth, and traversal data. |
| **Board Segment** (or *Board Chunk*) | Authored Module | A discrete, rectangular text-defined section of tiles (e.g., $10\times 10$, $20\times 20$). Composable and reusable with cascading defaults. |
| **Board** (or *World Board*) | Active Grid Space | The assembled spatial matrix of one or more Board Segments laced into world space with precedence tie-breaking. |
| **Area / Region** | Macro Zone | A conditionally active zone within a Realm (e.g., *Whispering Woods*, *Oakhaven Village*) carving out habitable areas with an assigned Biome and precedence rank. |
| **Biome** | Visual & Traversal Theme | A stylesheet/palette mapping semantic tile codes (`~1`, `^2`) to concrete tileset textures, barrier objects, and PRNG distributions. |

---

## Priority 1: Infinite Player-Centered Viewport & Biome Tile Streaming

### 1. Objective
Ensure the game board seamlessly scrolls centered on the player in real-time, eliminating fixed-grid borders and visible screen edges. As the player traverses the world:
- Out-of-range tiles and object sprites are culled and recycled.
- Newly in-range tiles are dynamically streamed and rendered.
- The entire screen beyond the navigable area is filled with deterministic, pseudo-random environmental backdrop tiles appropriate to the region's assigned Biome.

```
       [ Infinite Pseudo-Random Biome Backdrop (Non-Navigable) ]
  ┌──────────────────────────────────────────────────────────────────┐
  │                                                                  │
  │          ┌──────────────────────────────────────┐                │
  │          │   Navigable Board (Authored Area)    │                │
  │          │                                      │                │
  │          │              [@ Player]              │                │
  │          │       [View Frustum: R_render]       │                │
  │          │                                      │                │
  │          └──────────────────────────────────────┘                │
  │                                                                  │
  └──────────────────────────────────────────────────────────────────┘
```

---

### 2. Architecture & Design Principles

#### A. Sliding Frustum & Tile Lifecycle (Ring / Chunk Buffer)
- **Grid Coordinates ($gx, gy$):** Continuous isometric coordinates centered on the player's current tile $(P_x, P_y)$.
- **Render Distance ($R_{render}$):** Defines the visible radius in tiles (e.g., 12 tiles in isometric space to cover screen diagonals).
- **Despawn Margin ($R_{cull} = R_{render} + 2$):** Hysteresis buffer to prevent thrashing (rapid creation/destruction when pacing back and forth on a border).
- **Object Pooling:** Maintain an active sprite pool for ground tiles and overlay objects. Recycled sprites are repositioned and retextured rather than destroyed and reallocated, eliminating Garbage Collection spikes.

#### B. Deterministic Biome Procedural Fill
- Each world region has an assigned **Biome Definition** with weighted tile distributions.
- Environmental backdrop tiles outside authored data are generated deterministically using coordinate-seeded PRNG:
  ```typescript
  // Tile selection is pure and stateless for any coordinate
  const tileIndex = getBiomeTileAt(worldX, worldY, biomeDefinition, layer);
  ```
- Guaranteed consistency: Moving away and returning reproduces the exact same background vegetation and terrain without saving infinite coordinates to memory or disk.

#### C. Depth & Occlusion Management
- Seamless sorting with the existing isometric depth formula:
  $$\text{depth} = (gx + gy) \times 32 + \text{layerOffset} + \text{elevationOffset}$$
- Culling correctly cleans up registered occlusion masks (SILHOUETTE / KNOCKOUT) when tiles leave the active frustum.

---

## Priority 2: Declarative 3-Character Board Segment Authoring & Semantic Tile Engine

### 1. Objective
Provide a clean, human-readable text-file format for designing composable **Board Segments** using space-delimited **3-character semantic tile codes**.
- Tile codes represent **abstract gameplay properties** (passability, AP traversal cost, elemental interactions, occlusion behaviors).
- The active **Biome** translates semantic tile codes into concrete tileset artwork (e.g., `~1` water in a *Mystical Forest* vs. *Desert Oasis*).
- Supports dynamic building interiors with **interior/back walls (`|`)** that stay visible and **exterior front facades (`#`)** that fade out when the player enters.
- Board Segments can be stitched together into larger scenes/areas.

---

### 2. The 3-Character Grammar Architecture

Each 3-character code follows an orthogonal, self-documenting syntax:

$$\mathbf{[Slot\ 1:\ Domain / Layer]} + \mathbf{[Slot\ 2:\ Family / Subject]} + \mathbf{[Slot\ 3:\ Role / Variant]}$$

#### Slot 1: Domain / Layer (Structural & Environmental Function)
- `|` : **Interior / back wall** (remains 100% visible inside for cutaway room view).
- `#` : **Exterior front facade / roof** (automatically hides/fades when overlapping or entering).
- `_` : **Indoor / internal floor** (revealed upon entry).
- `+` : **Doorway / entrance threshold** (walkable transition tile that triggers interior visibility).
- `-` : **Outdoor path / road surface** (paved, gravel, or dirt trail).
- `.` : **Natural ground** (grass, moss, dirt).
- `~` : **Water / liquid body** (shallow, deep, or hazardous).
- `^` : **Vegetation / foliage** (light trees, ferns, ancient timber).
- `*` : **Props & interactives** (campfires, shrines, wells, chests).
- `@` / `E` / `N` : **Entities** (`@` Player, `E` Enemy, `N` NPC).
- `X` / `x` : **Impassable biome barriers** (`X` large, `x` small).

#### Slot 2: Family / Material
- `h` : Residential house / timber cottage
- `b` : Blacksmith forge / workshop
- `t` : Temple / shrine ruins
- `m` : Market stall / civic vendor
- `s` : Stone / masonry
- `w` : Wood / timber
- `d` : Dirt / earth

#### Slot 3: Variant / Component Role
- `1`, `2`, `3` : Style or tier variant (e.g., `_h1` = House Style 1 interior floor, `_h2` = House Style 2).
- Triplicated characters for generic/inspecific procedural biome sampling (`...`, `---`, `~~~`, `XXX`, `xxx`).

---

### 3. Core Semantic Code Taxonomy

#### A. Inspecific / Procedural Biome Tile Codes
These delegate to the active Biome's procedural generator without hardcoded tile IDs:

| Code | Classification | Passable | AP Cost | Occlusion / Mechanics | Biome Asset Pool |
| :---: | :--- | :---: | :---: | :--- | :--- |
| `XXX` | Large Impassable | ❌ No | — | `KNOCKOUT` occlusion; blocks line-of-sight & archery. | Giant ancient trees, cliff faces, monoliths |
| `xxx` | Small Impassable | ❌ No | — | `SILHOUETTE` occlusion; low cover; allows arrow trajectory. | Boulders, dense bramble, tree stumps |
| `...` | Natural Passable | ✅ Yes | 1 | Standard footing; no speed penalty. | Ambient grass variants, moss, wild clover |
| `---` | Path Passable | ✅ Yes | 1 | Beaten earth; clear navigation. | Rough nature trail, packed dirt |
| `~~~` | Water Passable | ✅ Yes | 2 | Slows wading movement; inflicts `wet`. | Shallows, fordable streams, marsh pools |
| `~xx` | Deep Water | ❌ No | — | Impassable deep water body; drowning hazard. | Deep river, lake center, submerged trench |
| `~XX` | Water Obstacle | ❌ No | — | Physical obstacle in water; blocks line-of-sight. | River boulders, emergent crags |

#### B. Enterable Structure Codes (The `|`, `#`, `_`, `+` Lifecycle)
| Code | Component | Walkable | Behavior & Cutaway Rendering |
| :---: | :--- | :---: | :--- |
| `|h1` | Interior / Back Wall | ❌ No | North/West back wall. Stays **100% visible** when inside. |
| `#h1` | Exterior Facade / Roof | ❌ No | South/East front wall & roof. **Fades to 0% alpha** when player enters. |
| `_h1` | Interior Floor | ✅ Yes | Walkable indoor space. Hidden until player steps on `+h1` or `_h1`. |
| `+h1` | Doorway Threshold | ✅ Yes | Entrance transition tile. Stepping here triggers interior visibility. |

---

### 4. Flat Grid vs. Isometric Viewport Projection

Because the isometric camera is rotated $45^\circ$, an exterior wall that faces forward in the isometric view appears diagonal in a flat 2D array.

#### Flat 2D In-File Segment (`.segment.txt`):
```
... --- --- --- --- --- --- --- ...
... --- ... ... ... ... ... --- ...
... --- ... XXX |h1 #h1 ... --- ...
... --- ... |h1 _h1 #h1 ... --- ...
... --- ... |h1 +h1 ... ... --- ...
... --- ... #h1 --- ... ... --- ...
... --- ... ... --- ... ... --- ...
... --- --- --- --- --- --- --- ...
```

#### Rendered Isometric Projection (Screen Space):
When projected into screen space, the South-East wall with the doorway aligns straight and flat across the player's view:
```
> ... ... ... --- ... ... ... ...
... ... ... --- --- ... ... ...
> ... ... --- ... --- ... ... ...
... ... --- ... ... --- ... ...
> ... --- ... XXX ... --- ... ...
... --- ... |h1 |h1 ... --- ...
> --- ... |h1 _h1 #h1 ... --- ...
--- ... #h1 +h1 #h1 ... --- ...
> --- ... --- ... ... --- ... ...
... --- --- ... ... --- ... ...
> ... --- ... ... --- ... ... ...
... ... --- ... --- ... ... ...
> ... ... --- --- ... ... ... ...
... ... ... --- ... ... ... ... 
```

---

### 5. Developer Tool: Text-Based Viewport Visualizer (CLI / Dev Tool)

To prevent authoring errors and immediately preview how flat grids project into isometric space, a lightweight developer visualizer tool is planned.

#### Coordinate Transformation Math:
For each cell at $(x, y)$:
- Horizontal screen position: $u = x - y$
- Vertical isometric depth row: $v = x + y$

#### Visualizer Features:
1. **Staggered Monospace Output:** Prints alternating rows indented with `>` or spaces to represent the isometric diamond layout directly in the terminal or dev server.
2. **Cutaway Preview Toggle:** Toggle `#` facade visibility on/off (`--cutaway`) to preview interior rooms (`_h1`) and back walls (`|h1`).
3. **Color-Coded ANSI Tokens:**
   - Blue/Cyan: Interior back walls (`|`)
   - White/Bright: Exterior facades (`#`)
   - Gold/Yellow: Interior floors (`_`)
   - Green: Doorways (`+`)
   - Gray: Roads/paths (`-`)
   - Muted Green: Biome ground (`.`)
4. **Implementation:** A standalone Node/TypeScript CLI script (`npm run preview:segment <file>`) that parses and prints any `.segment.txt`.

---

## Implementation Sequence

| Step | Milestone | Key Deliverables | Status |
| :--- | :--- | :--- | :---: |
| **Phase 1** | **3-Char Semantic Registry & Biomes** | Define `SemanticTileRegistry` with `|`, `#`, `_`, `+` rules and per-biome texture maps. | ✅ Completed |
| **Phase 2** | **Text Segment Parser & CLI Visualizer** | Implement `BoardSegmentParser.ts` and the CLI text isometric visualizer tool (`npm run preview:map`). | ✅ Completed |
| **Phase 3** | **Dynamic Building Cutaway Controller** | Implement 4-connected building clustering, facade fade (`#`), and interior floor reveal (`_`) when entering `+`. | ✅ Completed |
| **Phase 4** | **Infinite Viewport Streamer & Biome Fill** | Implement sliding frustum culling, zero-GC sprite pooling, player camera follow, and deterministic biome wilderness fill. | ✅ Completed |
| **Phase 5** | **Realm & Multi-Segment World Hierarchy** | Implement `RealmManager`, cascading segment defaults, conditional story variations, precedence tie-breaking, and inter-realm portals. | ✅ Completed |

