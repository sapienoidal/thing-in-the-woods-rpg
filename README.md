# GDD: "Thing in the Woods" (MVP Demo)

## 1. Concept Overview

A turn-based, isometric tactical survival game. The player acts as an "Agent" for an ancient, manipulative Deity, balancing the needs of a survivalist village against the Deity's goal of restoring its subterranean infrastructure.

## 2. Technical Stack

* **Engine/Framework:** WebGL-based (Phaser 3 or PixiJS).
* **Rendering:** Isometric tile-based system.
* **Depth Management:** Z-sorting with an X-ray/silhouette shader for occluded characters (based on object `occlusion_mode` metadata).

## 3. Core Mechanics

* **Combat:** Turn-based archery.
* **AP System:** Aim, Draw (tension), Release, Move.
* **Skill-based:** Effectiveness scales with character stats, not player reflexes.


* **Database (Choice & Consequence):**
* Track `DIVINE_FAVOR`, `VILLAGE_TRUST`, `FOREST_ANGER`, and `DEITY_PATIENCE`.
* Every major action impacts these variables and shifts the narrative state.



## 4. MVP Scope (The Demo)

The MVP should demonstrate the following flow:

1. **Opening Scene:** Player starts at the edge of the village (locked out).
2. **Shrine Interaction:** Player prays, hears the Deity’s voice (the prompt to become a hunter).
3. **Warden Recruitment:** Player accepts a quest at the job board.
4. **Combat Loop:** Transition to a forest tile-set. A single turn-based combat encounter with a monster using the Archery AP system.
5. **State Change:** Returning to the village triggers an update in the "Village Official" text (e.g., the Warden acknowledging the player’s first kill).

## 5. Asset Requirements & Metadata

* **Isometric Tilesets:** Terrain variations (Meadow, Overgrown Ruin, Forest Floor).
  * **Experimental Tileset Image:** [example-tiles.png](graphics/example-tiles.png)
* **Texture Atlas & Metadata Mapping (JSON Schema):**
  To turn the concept image into a functional Proof of Concept, we treat it as a **Texture Atlas** and define its metadata. Since we are using a grid-based isometric system, we map the tiles into a structured index. For the MVP, the image is broken down into a **64x64 pixel grid** and mapped to the IDs required for Tiled or a similar engine to parse:

  ```json
  {
    "tileset_name": "forest_biome_mvp",
    "tile_size": 64,
    "tiles": [
      { "id": 0, "name": "grass_flat", "walkable": true, "occlusion": null },
      { "id": 1, "name": "root_base", "walkable": true, "occlusion": null },
      { "id": 2, "name": "fern_cluster", "walkable": true, "occlusion": "SILHOUETTE" },
      { "id": 3, "name": "stone_path", "walkable": true, "occlusion": null },
      { "id": 4, "name": "ruin_floor", "walkable": true, "occlusion": null },
      { "id": 5, "name": "ancient_pillar", "walkable": false, "occlusion": "KNOCKOUT" },
      { "id": 6, "name": "ruin_arch", "walkable": false, "occlusion": "KNOCKOUT" },
      { "id": 7, "name": "glowing_mushroom", "walkable": true, "occlusion": "SILHOUETTE" }
    ]
  }
  ```

* **Workflow with Tiled (No Manual Pixel Definitions):**
  1. **Slicing the Atlas:** Import that tileset image into [Tiled](https://www.mapeditor.org/).
  2. **Defining Properties:** Within Tiled, select the "Ruin Arch" tile (ID 6). Open the "Tile Properties" panel and add a custom property:
     * `walkable` (bool) = `false`
     * `occlusion_mode` (string) = `KNOCKOUT`
  3. **Painting the Scene:** Simply paint your forest and ruin tiles onto the grid.
  4. **Exporting to JSON:** Save as a `.json` file.

* **Engine Integration & Shader Logic (Why this is essential for the POC):**
  When the engine loads this file, it automatically populates the collision layer and rendering shader settings based on those properties.
  * **Walkable check:** The movement algorithm checks `mapGrid[y][x].walkable` before allowing the player to move to a tile.
  * **Shader trigger:** The rendering loop checks `mapGrid[y][x].occlusion`. If it detects "KNOCKOUT," it automatically activates the stencil mask shader as the player sprite passes through that tile's Z-index.

  This setup allows focusing purely on the **game logic** (like turn-based archery mechanics) rather than hardcoding the coordinates for every single tree or ruin block.

* **Object Metadata Structure (JSON):**
  ```json
  {
    "object_id": "string",
    "occlusion_mode": "KNOCKOUT/SILHOUETTE/OPAQUE",
    "mask_radius_pixels": "int",
    "collision_properties": {"is_walkable": "bool"}
  }
  ```

* **Character Spritesheets & Animations (8-Directional Standard):**
  * **Experimental Spritesheet Image:** `graphics/example-sprites.png`
  * **8-Directional Standard:** To look natural in our WebGL isometric engine, character sprites support 8 angles: North (N), Northeast (NE), East (E), Southeast (SE), South (S), Southwest (SW), West (W), and Northwest (NW).
  * **State Triggers (CharacterState):**
    Character state changes are mapped directly to animation sequences:
    * `IsIdle` (bool): Active when standing still.
    * `IsMoving` (bool): Active during walking (plays directional looping cycle).
    * `IsAiming` (bool): Active when bow is raised and target is locked.
    * `IsDrawing` (bool): Active during bow tensioning (increases damage modifier).
    * `IsFiring` (bool): Active on release of the bow string.
    * `IsDead` (bool): Active when HP reaches 0 (plays defeat animation).
  * **Character Metadata Structure (JSON Schema):**
    Instructs the engine which row, frames, speed, and loop settings to play from the sheet:
    ```json
    {
      "character_type": "village_hunter",
      "base_actions": {
        "walk_cycle_se": { "row": 3, "frames": 6, "speed_fps": 12, "loop": true },
        "archery_draw_se": { "row": 10, "frames": 2, "speed_fps": 8, "loop": false },
        "archery_release_se": { "row": 10, "frames": 2, "speed_fps": 24, "start_frame": 2 }
      }
    }
    ```



## 6. Narrative Logic

* **Motivations Matrix:** Every NPC must reference their "Duty" (public) and "Hidden Desire" (private) in dialogue.
* **Situational Filters:** NPC responses are dynamically filtered based on the current `FOREST_ANGER` level or `RELATIONSHIP` state.

## 7. Instructions for Execution (Prompts for the AI)

1. **Initialize Engine:** Set up a Phaser project with a basic isometric grid.
2. **Define Entities:** Implement the `Character` class (with stats for AP and Archery) and the `EnvironmentObject` class (with the metadata-driven occlusion logic).
3. **Build Turn-Manager:** Logic for the player's AP-based turn (Aim/Draw/Release) followed by monster AI.
4. **Implement Dialogue System:** Create a simple dialogue parser that uses the "Motivations Matrix" to generate NPC responses based on the situation.

---

### Pro-Tip for your Dev-Agent:

When you feed this to your dev-agent, preface it with:

> *"I need an MVP web-based demo using the Phaser framework. Please focus on building the tile-based isometric engine, the turn-based AP archery system, and the metadata-driven occlusion shader first. Do not worry about long-term persistence or complex networking yet."*

**Is there a specific "first piece" of this MVP you want to start with, or does this structure cover the documentation you need to kick off the development?**
