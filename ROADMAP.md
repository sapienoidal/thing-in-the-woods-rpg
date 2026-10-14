# Engineering Roadmap: Parking Lot Priorities

This document tracks prioritized architectural initiatives for **Thing in the Woods RPG**.

---

## 📖 Architectural Terminology Reference

To eliminate ambiguity between the camera, authoring units, and world composition:

| Term | Scope | Description |
| :--- | :--- | :--- |
| **Viewport** | Render Window | The dynamic, visible on-screen camera frame centered on the player. Managed via frustum culling. |
| **Cell / Tile** | Coordinate $(x, y)$ | The fundamental isometric grid node ($64\times 64$px) storing ground, object, depth, and traversal data. |
| **Board Segment** (or *Board Chunk*) | Authored Module | A discrete, rectangular text-defined section of tiles (e.g., $10\times 10$, $20\times 20$). Composable and reusable. |
| **Board** (or *World Board*) | Active Grid Space | The assembled spatial matrix of one or more Board Segments placed into world space. |
| **Area / Region** | Macro Environment | A high-level game location (e.g., *Whispering Woods*, *Oakhaven Village*) with an assigned Biome, ambient audio, encounters, and dialogue triggers. |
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

## Priority 2: Declarative 2-Character Board Segment Authoring & Semantic Tile Engine

### 1. Objective
Provide a clean, human-readable text-file format for designing composable **Board Segments** using space-delimited **2-character semantic tile codes**.
- Tile codes represent **abstract gameplay properties** (passability, AP traversal cost, elemental interactions).
- The active **Biome** translates semantic tile codes into concrete tileset artwork (e.g., `~1` water in a *Mystical Forest* vs. *Desert Oasis*).
- Board Segments can be stitched together into larger scenes/areas.
- Random passable (`..`) and impassable (`XX`) codes automatically query the biome's procedural generator.

---

### 2. In-File 2-Character Code Specification

#### Space-Delimited Segment Grid:
```
XX XX .. ~1 ~2 ~1 ^2 -2 ^1 ^2 XX XX
.. XX .. .. ~1 ~1 ^1 -1 -1 ^1 ^2 XX XX
.. .. .. .. ~1 ~2 ^1 -1 -2 ^1 ^1 ^2 XX
XX .. .. ~1 ~2 ~1 ^2 ^1 -1 -2 ^2 ^2 XX
XX XX .. ~1 ~2 ~1 ~1 ^2 -2 -1 ^2 XX XX
```

#### Core Semantic Code Taxonomy:

##### A. Inspecific / Procedural Biome Tile Codes
These delegate to the active Biome's procedural generator or variety palette without requiring hardcoded tile IDs:

| Code | Classification | Passable | AP Cost | Traversal / Elemental Semantics | Biome Asset Pool |
| :---: | :--- | :---: | :---: | :--- | :--- |
| `XX` | Large Impassable | ❌ No | — | Massive physical barrier; blocks line-of-sight & projectiles (`KNOCKOUT` occlusion). | Giant ancient trees, cliff faces, monoliths |
| `xx` | Small Impassable | ❌ No | — | Ground-level obstacle; blocks movement but may allow high-angle arrows (`SILHOUETTE`). | Boulders, dense bramble, tree stumps |
| `..` | Natural Passable | ✅ Yes | 1 | Standard footing; no speed penalty or elemental status. | Ambient grass variants, moss, dirt, wild clover |
| `--` | Path Passable | ✅ Yes | 1 | Trodden ground; optimal movement / clear route. | Rough nature trail, beaten earth, packed dirt |
| `~~` | Water Passable | ✅ Yes | 2 | Shallow water/puddles; inflicts `wet` element, slows wading movement. | Shallows, fordable streams, marsh pools |
| `~x` | Water Depth Impassable | ❌ No | — | Deep water body; impassable without swim/skiff; drowning hazard. | Deep river, lake center, submerged trench |
| `~X` | Water Obstacle Impassable | ❌ No | — | Large physical obstacle embedded in water; blocks line-of-sight. | River boulders, emergent crags, sunken wreckage |

##### B. Specific / Authored Variant Codes
Used when an author requires a specific tier, material, or encounter feature:
- **`~1`, `~2`**: Explicit water types (e.g., `~1` calm spring, `~2` toxic run-off / boiling geyser).
- **`-1`, `-2`**: Explicit road surfaces (e.g., `-1` gravel path, `-2` paved stone highway).
- **`^1`, `^2`**: Explicit tree/vegetation tiers (e.g., `^1` light birch/fern, `^2` dense ironwood).
- **`#1`, `#2`**: Structural walls / architecture (e.g., `#1` ruined stone, `#2` timber fortification).
- **`@1`**: Player start location & initial facing.
- **`E1`, `E2`**: Enemy / Monster spawn anchors tied to encounter tables.
- **`S1`, `S2`**: Sacred / Interactive objects (shrines, altars, deity conduits).

---

### 3. Semantic Tile Definition Schema

Each 2-character code maps to gameplay mechanics, while visuals are resolved through the active Biome:

```typescript
export interface SemanticTileDefinition {
  code: string;              // e.g. "~1", "-2", "^1"
  name: string;              // e.g. "shallow_water", "paved_road"
  walkable: boolean;         // Passability
  apCost: number;            // Traversal resistance (AP move cost: 1 = normal, 2 = rough, 3 = sluggish)
  elementalImpact?: {
    element: 'wet' | 'flammable' | 'poison' | 'sacred' | 'muddy' | null;
    statusDurationTurns?: number;
    statModifiers?: { tensionDrain?: number; movementPenalty?: number };
  };
  occlusionMode?: 'SILHOUETTE' | 'KNOCKOUT' | null;
}
```

---

### 4. Biome Skinning & Resolution Architecture

```mermaid
flowchart LR
    Code[2-Char Code: '~1'] --> SemanticDef[Tile Registry: Passable, apCost=2, Element='wet']
    Code --> BiomeResolver{Active Area Biome}
    BiomeResolver -->|Temperate Forest| TileA[Sprite: Clear Forest Stream Frame #12]
    BiomeResolver -->|Mystical Grove| TileB[Sprite: Bioluminescent Pond Frame #44]
    BiomeResolver -->|Barren Heath| TileC[Sprite: Brackish Mud Puddle Frame #08]
    TileA --> Compositor[Assembled Cell for Viewport Renderer]
    TileB --> Compositor
    TileC --> Compositor
    SemanticDef --> Compositor
```

---

### 5. Multi-Segment Composition (Board Assembly)

Board Segments can be composed into larger areas using an **Area Assembly Manifest** (`.area.json` or YAML):

```yaml
id: ancient_forest_pass
biome: mystical_grove
origin: { x: 0, y: 0 }
segments:
  - file: "segments/forest_entrance.segment.txt"
    offset: { x: 0, y: 0 }
  - file: "segments/river_crossing.segment.txt"
    offset: { x: 12, y: 0 }
  - file: "segments/shrine_clearing.segment.txt"
    offset: { x: 24, y: 0 }
# Everything outside the placed segments automatically generates infinite 'XX' non-navigable backdrop
```

---

## Implementation Sequence

| Step | Milestone | Key Deliverables | Dependencies |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Semantic Code & Biome Registry** | Define `SemanticTileRegistry` (passability, AP cost, elemental tags) and `Biome` texture resolver for 2-character codes. | None |
| **Phase 2** | **Board Segment Text Parser** | Implement `BoardSegmentParser.ts` to read space-delimited 2-char grids and construct structured cell matrices. | Phase 1 |
| **Phase 3** | **Area Compositor** | Allow assembling multiple Board Segments into a unified world grid with `..` and `XX` procedural biome expansion. | Phase 2 |
| **Phase 4** | **Infinite Viewport Streamer** | Implement sliding frustum culling and sprite pooling in `IsometricMap.ts`, anchoring the viewport to the player. | Phase 1, 2 & 3 |
