/**
 * SemanticTileRegistry.ts
 *
 * Projection-agnostic registry for 3-character semantic tile codes, traversal rules,
 * and occlusion behaviors. Each hosted game can instantiate its own registry pre-populated
 * with the standard grammar and extend or override codes without affecting other games.
 *
 * Grammar: [Slot 1: Domain/Layer] + [Slot 2: Family/Material] + [Slot 3: Role/Variant]
 */

export type OcclusionMode = 'SILHOUETTE' | 'KNOCKOUT' | null;
export type ElementalImpact = 'wet' | 'muddy' | 'flammable' | 'poison' | 'sacred' | null;
export type TileLayer = 'ground' | 'object' | 'structure' | 'entity';

export interface SemanticTileDefinition {
  code: string;
  name: string;
  walkable: boolean;
  apCost: number;
  layer: TileLayer;
  occlusion: OcclusionMode;
  elementalImpact: ElementalImpact;
  isBuildingComponent?: boolean;
  buildingRole?: 'back_wall' | 'facade' | 'interior_floor' | 'doorway';
  buildingFamily?: string;
}

export class SemanticTileRegistry {
  private definitions: Map<string, SemanticTileDefinition> = new Map();

  constructor(includeStandardDefaults: boolean = true) {
    if (includeStandardDefaults) {
      this.initializeStandardDefaults();
    }
  }

  private initializeStandardDefaults() {
    const defaults: SemanticTileDefinition[] = [
      // --- 1. Procedural / Inspecific Biome Codes ---
      { code: '...', name: 'natural_ground', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
      { code: '---', name: 'path_passable', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
      { code: '~~~', name: 'water_shallow', walkable: true, apCost: 2, layer: 'ground', occlusion: null, elementalImpact: 'wet' },
      { code: '~xx', name: 'water_deep', walkable: false, apCost: 0, layer: 'ground', occlusion: null, elementalImpact: 'wet' },
      { code: '~XX', name: 'water_boulder', walkable: false, apCost: 0, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },
      { code: 'XXX', name: 'large_barrier', walkable: false, apCost: 0, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },
      { code: 'xxx', name: 'small_barrier', walkable: false, apCost: 0, layer: 'object', occlusion: 'SILHOUETTE', elementalImpact: null },

      // --- 2. Ground & Path Variants ---
      { code: '-1-', name: 'stone_path', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
      { code: '-1', name: 'stone_path', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
      { code: '-2-', name: 'cobblestone_road', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
      { code: '-2', name: 'cobblestone_road', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
      { code: '_r1', name: 'ruin_floor', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },

      // --- 3. Obstacles & Masonry ---
      { code: '#s1', name: 'stone_wall', walkable: false, apCost: 0, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },
      { code: '#s2', name: 'mossy_wall', walkable: false, apCost: 0, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },
      { code: '#p1', name: 'ancient_pillar', walkable: false, apCost: 0, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },
      { code: '#a1', name: 'ruin_arch', walkable: true, apCost: 1, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },

      // --- 4. Flora & Interactives ---
      { code: '^1', name: 'fern_cluster', walkable: true, apCost: 2, layer: 'object', occlusion: 'SILHOUETTE', elementalImpact: null },
      { code: '^2', name: 'gnarled_tree', walkable: false, apCost: 0, layer: 'object', occlusion: 'SILHOUETTE', elementalImpact: null },
      { code: '*f1', name: 'campfire', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: 'flammable' },
      { code: '*w1', name: 'village_well', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
      { code: '*s1', name: 'shrine_altar', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: 'sacred' },
      { code: '*m1', name: 'glowing_mushroom', walkable: true, apCost: 1, layer: 'object', occlusion: 'SILHOUETTE', elementalImpact: null },
      { code: '*t1', name: 'ancient_totem', walkable: false, apCost: 0, layer: 'object', occlusion: 'KNOCKOUT', elementalImpact: null },
      { code: '*c1', name: 'treasure_chest', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
      { code: '*p1', name: 'portal_pad', walkable: true, apCost: 1, layer: 'object', occlusion: null, elementalImpact: 'sacred' },
      { code: '*pu', name: 'stairs_up', walkable: true, apCost: 1, layer: 'object', occlusion: null, elementalImpact: null },
      { code: '*pd', name: 'stairs_down', walkable: true, apCost: 1, layer: 'object', occlusion: null, elementalImpact: null },
      { code: '~s1', name: 'mystic_pool', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: 'sacred' }
    ];

    for (const def of defaults) {
      this.register(def);
    }
  }

  public register(def: SemanticTileDefinition): this {
    this.definitions.set(def.code, def);
    return this;
  }

  public registerMany(defs: SemanticTileDefinition[]): this {
    for (const def of defs) {
      this.register(def);
    }
    return this;
  }

  /**
   * Resolves any 3-character tile code. If not registered explicitly, parses
   * its structural Slot 1 prefix dynamically (| back wall, # facade, _ floor, + door).
   */
  public resolve(rawCode: string): SemanticTileDefinition {
    const code = rawCode.trim();
    const existing = this.definitions.get(code);
    if (existing) {
      return existing;
    }

    const prefix = code[0];
    const family = code.slice(1);

    switch (prefix) {
      case '|':
        return {
          code,
          name: `${family}_back_wall`,
          walkable: false,
          apCost: 0,
          layer: 'structure',
          occlusion: 'KNOCKOUT',
          elementalImpact: null,
          isBuildingComponent: true,
          buildingRole: 'back_wall',
          buildingFamily: family
        };

      case '#':
        return {
          code,
          name: `${family}_facade`,
          walkable: false,
          apCost: 0,
          layer: 'structure',
          occlusion: 'KNOCKOUT',
          elementalImpact: null,
          isBuildingComponent: true,
          buildingRole: 'facade',
          buildingFamily: family
        };

      case '_':
        return {
          code,
          name: `${family}_floor`,
          walkable: true,
          apCost: 1,
          layer: 'ground',
          occlusion: null,
          elementalImpact: null,
          isBuildingComponent: true,
          buildingRole: 'interior_floor',
          buildingFamily: family
        };

      case '+':
        return {
          code,
          name: `${family}_door`,
          walkable: true,
          apCost: 1,
          layer: 'structure',
          occlusion: null,
          elementalImpact: null,
          isBuildingComponent: true,
          buildingRole: 'doorway',
          buildingFamily: family
        };

      case '@':
        return {
          code,
          name: `player_spawn_${family}`,
          walkable: true,
          apCost: 1,
          layer: 'entity',
          occlusion: null,
          elementalImpact: null
        };

      case 'E':
        return {
          code,
          name: `enemy_spawn_${family}`,
          walkable: true,
          apCost: 1,
          layer: 'entity',
          occlusion: null,
          elementalImpact: null
        };

      case 'N':
        return {
          code,
          name: `npc_spawn_${family}`,
          walkable: true,
          apCost: 1,
          layer: 'entity',
          occlusion: null,
          elementalImpact: null
        };

      default:
        return {
          code,
          name: `unknown_${code}`,
          walkable: true,
          apCost: 1,
          layer: 'ground',
          occlusion: null,
          elementalImpact: null
        };
    }
  }
}

