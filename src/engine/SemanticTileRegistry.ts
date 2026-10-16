/**
 * SemanticTileRegistry.ts
 * 
 * Defines the 3-character semantic tile codes, gameplay mechanics, traversal rules,
 * and occlusion behaviors for Thing in the Woods RPG.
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
  private static definitions: Map<string, SemanticTileDefinition> = new Map();

  static {
    SemanticTileRegistry.initializeDefaults();
  }

  private static initializeDefaults() {
    // --- 1. Procedural / Inspecific Biome Codes ---
    SemanticTileRegistry.register({
      code: '...',
      name: 'natural_ground',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '---',
      name: 'path_passable',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '~~~',
      name: 'water_shallow',
      walkable: true,
      apCost: 2,
      layer: 'ground',
      occlusion: null,
      elementalImpact: 'wet'
    });

    SemanticTileRegistry.register({
      code: '~xx',
      name: 'water_deep',
      walkable: false,
      apCost: 0,
      layer: 'ground',
      occlusion: null,
      elementalImpact: 'wet'
    });

    SemanticTileRegistry.register({
      code: '~XX',
      name: 'water_boulder',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: 'XXX',
      name: 'large_barrier',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: 'xxx',
      name: 'small_barrier',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'SILHOUETTE',
      elementalImpact: null
    });

    // --- 2. Ground & Path Variants ---
    SemanticTileRegistry.register({
      code: '-1-',
      name: 'stone_path',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });
    SemanticTileRegistry.register({
      code: '-1',
      name: 'stone_path',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '-2-',
      name: 'cobblestone_road',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });
    SemanticTileRegistry.register({
      code: '-2',
      name: 'cobblestone_road',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '_r1',
      name: 'ruin_floor',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: null
    });

    // --- 3. Obstacles & Masonry ---
    SemanticTileRegistry.register({
      code: '#s1',
      name: 'stone_wall',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '#s2',
      name: 'mossy_wall',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '#p1',
      name: 'ancient_pillar',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '#a1',
      name: 'ruin_arch',
      walkable: true, // Walkable through the opening
      apCost: 1,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    // --- 4. Flora & Interactives ---
    SemanticTileRegistry.register({
      code: '^1',
      name: 'fern_cluster',
      walkable: true,
      apCost: 2,
      layer: 'object',
      occlusion: 'SILHOUETTE',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '^2',
      name: 'gnarled_tree',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'SILHOUETTE',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '*f1',
      name: 'campfire',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: null,
      elementalImpact: 'flammable'
    });

    SemanticTileRegistry.register({
      code: '*w1',
      name: 'village_well',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: null,
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '*s1',
      name: 'shrine_altar',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: null,
      elementalImpact: 'sacred'
    });

    SemanticTileRegistry.register({
      code: '*m1',
      name: 'glowing_mushroom',
      walkable: true,
      apCost: 1,
      layer: 'object',
      occlusion: 'SILHOUETTE',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '*t1',
      name: 'ancient_totem',
      walkable: false,
      apCost: 0,
      layer: 'object',
      occlusion: 'KNOCKOUT',
      elementalImpact: null
    });

    SemanticTileRegistry.register({
      code: '~s1',
      name: 'mystic_pool',
      walkable: true,
      apCost: 1,
      layer: 'ground',
      occlusion: null,
      elementalImpact: 'sacred'
    });
  }

  public static register(def: SemanticTileDefinition) {
    this.definitions.set(def.code, def);
  }

  /**
   * Resolves any 3-character tile code. If not registered explicitly, parses
   * its structural Slot 1 prefix dynamically (| back wall, # facade, _ floor, + door).
   */
  public static resolve(rawCode: string): SemanticTileDefinition {
    const code = rawCode.trim();
    if (this.definitions.has(code)) {
      return this.definitions.get(code)!;
    }

    const prefix = code[0];
    const family = code.slice(1);

    switch (prefix) {
      case '|': // Interior back wall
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

      case '#': // Exterior front facade / roof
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

      case '_': // Interior floor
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

      case '+': // Doorway threshold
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

      case '@': // Player spawn
        return {
          code,
          name: `player_spawn_${family}`,
          walkable: true,
          apCost: 1,
          layer: 'entity',
          occlusion: null,
          elementalImpact: null
        };

      case 'E': // Enemy spawn
        return {
          code,
          name: `enemy_spawn_${family}`,
          walkable: true,
          apCost: 1,
          layer: 'entity',
          occlusion: null,
          elementalImpact: null
        };

      case 'N': // NPC spawn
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
        // Fallback default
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
