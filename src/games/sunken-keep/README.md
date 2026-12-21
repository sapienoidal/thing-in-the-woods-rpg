# Sunken Keep

> **Game ID:** `sunken-keep` | **Rendering Style:** Orthographic 2D Grid (`OrthographicProjection`, 48×48) | **Direct URL:** `/?game=sunken-keep`

A top-down 2D grid exploration game built directly on the shared Grid Engine Studio core to demonstrate non-isometric rendering using the exact same semantic tile grammar, biome registry, `.segment.txt` authoring format, realm/portal system, modular roof cutaways, BFS pathfinding, and infinite frustum streaming.

For platform setup, shared engine documentation, and CLI tooling, see the root [README.md](../../../README.md).

---

## 1. Gameplay & Controls

- **Left-Click on any walkable tile:** Pathfinds to the destination using shared 4-neighbor BFS pathfinding (`GridMap.findPath`).
- **WASD / Arrow Keys:** Direct step-by-step movement on the 2D grid.
- **Enterable Structures (Modular Cutaway):** Walk through wooden doorways (`+k1` in the Courtyard, `+v1` in the Crypt) to smoothly fade the modular roof tiles (`#k1` / `#v1`) and reveal interior floors (`_k1` / `_v1`).
- **Relic Chests (`*c1` + Realm `chests`):** Click any chest (walks adjacent and searches on arrival) or bump into it with WASD/Arrows to loot relics, set story flags, and flip the chest to its open visual state (`0 / 7` tracked across all realms).
- **Inter-Realm Portals & Stairwells (`*p1`, `*pu`, `*pd`):** Step onto glowing portals (`*p1`) or stone stairwells (`*pd` descending to the Sunken Crypt, `*pu` ascending back to the Courtyard) to transition seamlessly between realms (or use the header switcher buttons).
- **2D Grid Overlay (`📐 2D Grid`):** Toggle the crisp 48×48 cell wireframe overlay on or off.

---

## 2. World Composition

All game content is isolated in `src/games/sunken-keep/`:

| Layer | Location | Definitions |
| :--- | :--- | :--- |
| **Realms** | [config/realms.ts](config/realms.ts) | `keep-realm` (Outer Keep Courtyard with procedural forest backdrop) & `crypt-realm` (Sunken Crypt Vault with impassable void/crypt wall backdrop), linked bidirectionally by portals |
| **Biomes** | [config/biomes.ts](config/biomes.ts) | `keep-courtyard` & `sunken-crypt`, both configured with `renderMode: 'modular'` buildings so per-cell roofs fade individually as a cluster |
| **Segments** | `data/segments/` | [keep_courtyard.segment.txt](data/segments/keep_courtyard.segment.txt) (15×15) & [crypt_vault.segment.txt](data/segments/crypt_vault.segment.txt) (13×12), tagged with `PROJECTION: orthographic` |

---

## 3. Rendering & Procedural Assets

- **Projection:** `OrthographicProjection({ tileWidth: 48, tileHeight: 48 })` configured with `spriteScaleMode: 'tile-fit'` inside [scenes/GameScene.ts](scenes/GameScene.ts).
- **Zero External Assets:** [scenes/Preloader.ts](scenes/Preloader.ts) procedurally generates all 48×48 top-down tile and character textures (`sk_grass`, `sk_moss`, `sk_stone_path`, `sk_wood_floor`, `sk_water_shallow`, `sk_water_deep`, `sk_wall`, `sk_roof`, `sk_door`, `sk_pillar`, `sk_pine`, `sk_brazier`, `sk_chest`, `sk_portal`, `sk_crypt_*`, and `sk_hero`) at boot time.

---

## 4. Previewing Segments in Terminal

Because both segment files declare `PROJECTION: orthographic`, `preview:map` automatically renders them as aligned 2D grids:

```bash
# Preview the Outer Keep Courtyard (15x15 2D grid)
npm run preview:map -- --game sunken-keep keep_courtyard.segment.txt

# Preview the Sunken Crypt Vault with modular roofs cut away
npm run preview:map -- --cutaway --game sunken-keep crypt_vault.segment.txt
```

