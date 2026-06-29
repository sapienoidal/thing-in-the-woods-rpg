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
* **Object Metadata Structure (JSON):**
```json
{
  "object_id": "string",
  "occlusion_mode": "KNOCKOUT/SILHOUETTE/OPAQUE",
  "mask_radius_pixels": int,
  "collision_properties": {"is_walkable": bool}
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
