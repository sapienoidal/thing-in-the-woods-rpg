# Thing in the Woods

> **Game ID:** `thing-in-the-woods` | **Rendering Style:** Isometric 2:1 (`IsometricProjection`, 64×32) | **Direct URL:** `/?game=thing-in-the-woods`

A turn-based, isometric tactical survival RPG where the player acts as an **Agent** for an ancient, manipulative subterranean Deity—balancing the needs of a survivalist village against the Deity's goal of restoring its buried infrastructure.

For platform setup, shared engine documentation, and CLI tooling, see the root [README.md](../../../README.md).

---

## 1. Core Gameplay & Narrative Mechanics

### Turn-Based Archery Combat (AP System)
- **Action Points (AP):** Every combat action spends AP (`Move`, `Aim`, `Draw`, `Release`, `End Turn`).
- **Skill-Based Tension Loop:** Lock onto an enemy (`Aim`), build bowstring tension (`Draw`), and fire (`Release`)—hit probability scales with draw tension and distance rather than player reflexes.
- **Free Exploration Mode:** When no active enemies are present (such as inside Oakhaven Village), AP automatically stays replenished for fluid exploration.

### Choice & Consequence (Motivations Matrix)
- Tracks four narrative state metrics in the HUD:
  - `DIVINE_FAVOR`
  - `VILLAGE_TRUST`
  - `FOREST_ANGER`
  - `DEITY_PATIENCE`
- Every major NPC (Deep Deity Shrine, Shrine Warden, Village Official, Blacksmith, Craftsman, Seamstress, High Priest) balances a public **Duty** against a private **Hidden Desire**, filtering dialogue choices and quest progression based on world state.

### MVP Demo Loop
1. **Opening Scene:** Begin in Oakhaven Village Square.
2. **Shrine Interaction:** Pray at the Ancient Shrine to hear the Deep Deity's calling.
3. **Warden Recruitment:** Speak with the Shrine Warden / Job Board to accept the forest hunt quest and unlock the perimeter gate.
4. **Forest Progression & Combat:** Venture south through **Forest Edge → Deep Forest → Forest Temple**, engaging Timber Wolves and Stalkers using the Archery AP system.
5. **State Change & Realm Travel:** Return to village officials to reflect quest outcomes, or step into the temple portal to enter the **Fae Wilds** realm.

---

## 2. World Composition

All game content is isolated in `src/games/thing-in-the-woods/`:

| Layer | Location | Definitions |
| :--- | :--- | :--- |
| **Realms** | [config/realms.ts](config/realms.ts), `data/realms/` | `mortal-realm` (impassable `deep-ocean` backdrop, continuous laced regions) & `fae-wilds` (mystical alternate realm connected via portals) |
| **Regions** | [config/realms.ts](config/realms.ts), `data/regions/` | `oakhaven_village` (Village Square + West Cottage with conditional `!story.oakhaven_invaded`) & `whispering_woods` (Forest Edge, Deep Forest, Forest Temple) |
| **Biomes** | [config/biomes.ts](config/biomes.ts) | `village`, `forest-edge`, `deep-forest`, `forest-temple`, `deep-ocean` |
| **Segments** | `data/segments/` | `village.segment.txt`, `sample_house.segment.txt`, `forest_edge.segment.txt`, `deep_forest.segment.txt`, `forest_temple.segment.txt` |
| **Tiles & Footprints** | [config/tiles.ts](config/tiles.ts) | Tile metadata (`walkable`, `occlusion`: `SILHOUETTE` / `KNOCKOUT`, `apCost`), multi-tile `STRUCTURE_FOOTPRINTS`, calibrated origins & target widths |

### Composite Building Cutaways
Village cottages (`h1`), blacksmith forges (`b1`), and market stalls (`m1`) use `renderMode: 'composite'` in [config/biomes.ts](config/biomes.ts). Stepping onto a doorway (`+h1`) or interior floor (`_h1`) smoothly fades the composite roof/facade sprite while keeping back walls (`|h1`) visible.

---

## 3. Assets & Rendering Pipeline

Runtime assets are isolated in `public/games/thing-in-the-woods/`:
- **Spritesheets (`public/games/thing-in-the-woods/graphics/`):**
  - `example-tiles.png` — 352×384 isometric terrain spritesheet cells.
  - `example-sprites.png` — 88×96 8-directional character spritesheet (`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`) supporting Idle, Walk, Bow Draw, and Bow Release states.
- **High-Resolution 2.5D Sprites (`public/games/thing-in-the-woods/assets/`):**
  - Environment & buildings (`timber_cottage_hd.png`, `blacksmith_forge_hd.png`, `market_stall_hd.png`, `stone_wall_hd.png`, `mossy_wall_hd.png`, `ruin_arch_hd.png`, `gnarled_tree_hd.png`, `glowing_mushroom_hd.png`, `mystic_pool_hd.png`, `campfire_hd.png`, `village_well_hd.png`, `ancient_pillar_hd.png`, `muddy_swamp_hd.png`).
  - Characters & enemies (`warden_hd.png`, `blacksmith_hd.png`, `craftsman_hd.png`, `seamstress_hd.png`, `bandit_hd.png`, `priest_hd.png`, `merchant_hd.png`, `monster_stalker_hd.png`, `timber_wolf_hd.png`).
- **Procedural Fallback Textures:** Generated in [scenes/Preloader.ts](scenes/Preloader.ts) (shrine, job board, totem, procedural masonry/flora).

---

## 4. Built-In Authoring Tools

### In-Browser Map Editor (`🗺️ Map Editor`)
Switch to **Map Editor** in the game header ([scenes/EditorScene.ts](scenes/EditorScene.ts)) to:
- Paint tiles (`Paint`, `Fill`, `Erase`), place entity markers (`PLAYER_SPAWN`, `MONSTER_SPAWN`, `SHRINE`, `TORCH`), and inspect/override tile metadata (`walkable`, `occlusion`, `apCost`).
- Toggle isometric wireframe grid lines, export/import custom map JSON, and immediately playtest edits via **Test Map**.

### Tile & Character Alignment Tool (`📐 Tile Alignment`)
Open from the header or inspector ([engine/TileAlignmentTool.ts](engine/TileAlignmentTool.ts)) to calibrate:
- Per-tile origin `(x, y)` and target display width against a live 3×3 isometric patch preview.
- Per-character height, origin, 8-direction animation playback, and per-frame spritesheet crop boxes (`DEFAULT_FRAME_CROPS`).
- Persist calibrations to `localStorage` (`RPG_TILE_ALIGNMENTS`, `RPG_CHARACTER_ALIGNMENTS`, `RPG_FRAME_CROPS`) or copy generated TypeScript config blocks directly to clipboard.

### Console / Story Debug Hooks
When active, `window.GameAPI` exposes helpers for testing conditional regions and realm transitions:
```js
window.GameAPI.setStoryFlag('oakhaven_invaded', true);
window.GameAPI.loadRealm('fae-wilds');
```

---

## 5. Previewing Segments in Terminal

```bash
# Preview Oakhaven Western Cottage in isometric diamond projection
npm run preview:map -- --game thing-in-the-woods sample_house.segment.txt

# Preview with exterior facades cut away to inspect interiors
npm run preview:map -- --cutaway --game thing-in-the-woods sample_house.segment.txt

# Inspect raw flat 2D array layout
npm run preview:map -- --2d --game thing-in-the-woods village.segment.txt
```

