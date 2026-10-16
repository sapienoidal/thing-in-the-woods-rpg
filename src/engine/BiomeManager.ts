/**
 * BiomeManager.ts
 * 
 * Manages regional Biome definitions, mapping 3-character semantic tile codes
 * to concrete artwork, spritesheet frames, and building visual configurations.
 */

export interface BuildingVisualConfig {
  family: string;
  renderMode: 'composite' | 'modular';
  compositeAssetKey?: string;
  compositeWidth?: number;
  compositeOrigin?: { x: number; y: number };
  floorFrame?: string | number;
  backWallFrame?: string | number;
  facadeFrame?: string | number;
}

export interface TileVisualConfig {
  frame: string | number;
  origin?: { x: number; y: number };
  targetWidth?: number;
}

export interface BiomeDefinition {
  id: string;
  name: string;
  tileVisuals: Record<string, TileVisualConfig>;
  buildingVisuals: Record<string, BuildingVisualConfig>;
  proceduralFill: {
    passableGround: Array<{ frame: string | number; weight: number }>;
    barriers: Array<{ frame: string | number; weight: number }>;
  };
}

export class BiomeManager {
  private static biomes: Map<string, BiomeDefinition> = new Map();

  static {
    BiomeManager.initializeDefaultBiomes();
  }

  private static initializeDefaultBiomes() {
    // -------------------------------------------------------------
    // 1. Village Biome
    // -------------------------------------------------------------
    BiomeManager.register({
      id: 'village',
      name: 'Oakhaven Village',
      tileVisuals: {
        '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 }, // grass_flat
        '---': { frame: 6, origin: { x: 0.4710, y: 0.6710 }, targetWidth: 70 }, // cobblestone_road
        '-1':  { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 }, // stone_path
        '-1-': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
        '-2':  { frame: 6, origin: { x: 0.4710, y: 0.6710 }, targetWidth: 70 }, // cobblestone_road
        '-2-': { frame: 6, origin: { x: 0.4710, y: 0.6710 }, targetWidth: 70 },
        '_r1': { frame: 5, origin: { x: 0.4860, y: 0.6645 }, targetWidth: 70 }, // ruin_floor
        '#s1': { frame: 'stone_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
        '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
        '*f1': { frame: 'campfire_hd', origin: { x: 0.5585, y: 0.6355 }, targetWidth: 42 },
        '*w1': { frame: 'village_well_hd', origin: { x: 0.5121, y: 0.8755 }, targetWidth: 72 },
        '*s1': { frame: 'mystic_pool_hd', origin: { x: 0.5265, y: 0.7105 }, targetWidth: 70 },
        'XXX': { frame: 'stone_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
        'xxx': { frame: 'ancient_pillar_hd', origin: { x: 0.5650, y: 0.9430 }, targetWidth: 68 }
      },
      buildingVisuals: {
        'h1': {
          family: 'h1',
          renderMode: 'composite',
          compositeAssetKey: 'timber_cottage_hd',
          compositeWidth: 120,
          compositeOrigin: { x: 0.5205, y: 0.8830 },
          floorFrame: 6 // cobblestone/timber floor
        },
        'b1': {
          family: 'b1',
          renderMode: 'composite',
          compositeAssetKey: 'blacksmith_forge_hd',
          compositeWidth: 110,
          compositeOrigin: { x: 0.5970, y: 0.7380 },
          floorFrame: 6
        },
        'm1': {
          family: 'm1',
          renderMode: 'composite',
          compositeAssetKey: 'market_stall_hd',
          compositeWidth: 96,
          compositeOrigin: { x: 0.5485, y: 0.8400 },
          floorFrame: 6
        }
      },
      proceduralFill: {
        passableGround: [{ frame: 0, weight: 1.0 }],
        barriers: [{ frame: 'stone_wall_hd', weight: 0.7 }, { frame: 'gnarled_tree_hd', weight: 0.3 }]
      }
    });

    // -------------------------------------------------------------
    // 2. Forest Edge Biome
    // -------------------------------------------------------------
    BiomeManager.register({
      id: 'forest-edge',
      name: 'Forest Edge Boundary',
      tileVisuals: {
        '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
        '---': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
        '-1':  { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
        '~~~': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        '~xx': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
        '^1':  { frame: 2, origin: { x: 0.5560, y: 0.6920 }, targetWidth: 70 }, // fern_cluster
        '^2':  { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
        '*f1': { frame: 'campfire_hd', origin: { x: 0.5585, y: 0.6355 }, targetWidth: 42 },
        '~s1': { frame: 'mystic_pool_hd', origin: { x: 0.5265, y: 0.7105 }, targetWidth: 70 },
        'XXX': { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
        'xxx': { frame: 2, origin: { x: 0.5560, y: 0.6920 }, targetWidth: 70 }
      },
      buildingVisuals: {},
      proceduralFill: {
        passableGround: [{ frame: 0, weight: 0.8 }, { frame: 2, weight: 0.2 }],
        barriers: [{ frame: 'gnarled_tree_hd', weight: 1.0 }]
      }
    });

    // -------------------------------------------------------------
    // 3. Deep Forest Biome
    // -------------------------------------------------------------
    BiomeManager.register({
      id: 'deep-forest',
      name: 'Deep Mystic Woods',
      tileVisuals: {
        '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
        '---': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
        '-1':  { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
        '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
        '*m1': { frame: 'glowing_mushroom_hd', origin: { x: 0.5235, y: 0.8445 }, targetWidth: 70 },
        '^1':  { frame: 2, origin: { x: 0.5560, y: 0.6920 }, targetWidth: 70 },
        '^2':  { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
        'XXX': { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
        'xxx': { frame: 1, origin: { x: 0.5560, y: 0.6955 }, targetWidth: 70 } // root_base
      },
      buildingVisuals: {},
      proceduralFill: {
        passableGround: [{ frame: 0, weight: 0.7 }, { frame: 2, weight: 0.3 }],
        barriers: [{ frame: 'gnarled_tree_hd', weight: 1.0 }]
      }
    });

    // -------------------------------------------------------------
    // 4. Forest Temple Biome
    // -------------------------------------------------------------
    BiomeManager.register({
      id: 'forest-temple',
      name: 'Ancient Forest Temple Ruins',
      tileVisuals: {
        '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
        '---': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
        '_r1': { frame: 5, origin: { x: 0.4860, y: 0.6645 }, targetWidth: 70 }, // stone floor
        '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
        '#p1': { frame: 'ancient_pillar_hd', origin: { x: 0.5650, y: 0.9430 }, targetWidth: 68 },
        '#s2': { frame: 'mossy_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
        '~s1': { frame: 'mystic_pool_hd', origin: { x: 0.5265, y: 0.7105 }, targetWidth: 70 },
        '*t1': { frame: 'ancient_totem', origin: { x: 0.5000, y: 0.8750 }, targetWidth: 64 },
        'XXX': { frame: 'mossy_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
        'xxx': { frame: 'ancient_pillar_hd', origin: { x: 0.5650, y: 0.9430 }, targetWidth: 68 }
      },
      buildingVisuals: {},
      proceduralFill: {
        passableGround: [{ frame: 0, weight: 0.8 }, { frame: 5, weight: 0.2 }],
        barriers: [{ frame: 'mossy_wall_hd', weight: 0.8 }, { frame: 'ancient_pillar_hd', weight: 0.2 }]
      }
    });
  }

  public static register(biome: BiomeDefinition) {
    this.biomes.set(biome.id, biome);
  }

  public static getBiome(id: string): BiomeDefinition {
    return this.biomes.get(id) || this.biomes.get('village')!;
  }
}
