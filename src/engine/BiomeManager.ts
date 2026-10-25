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

    // -------------------------------------------------------------
    // 5. Deep Ocean Realm Backdrop Biome
    // -------------------------------------------------------------
    BiomeManager.register({
      id: 'deep-ocean',
      name: 'Impassable Deep Ocean',
      tileVisuals: {
        '...': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        '---': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        '~~~': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        '~xx': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        'XXX': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
        'xxx': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 }
      },
      buildingVisuals: {},
      proceduralFill: {
        passableGround: [{ frame: 'muddy_swamp_hd', weight: 1.0 }],
        barriers: [{ frame: 'muddy_swamp_hd', weight: 1.0 }]
      }
    });
  }

  public static register(biome: BiomeDefinition) {
    this.biomes.set(biome.id, biome);
  }

  public static getBiome(id: string): BiomeDefinition {
    return this.biomes.get(id) || this.biomes.get('village')!;
  }

  public static pseudoRandom(x: number, y: number, seed: number = 0): number {
    const dot = x * 12.9898 + y * 78.233 + seed * 37.719;
    const sinVal = Math.sin(dot) * 43758.5453123;
    return sinVal - Math.floor(sinVal);
  }

  public static getTileVisualConfig(biomeId: string, codeOrFrame: string | number): TileVisualConfig {
    const biome = BiomeManager.getBiome(biomeId);
    if (biome.tileVisuals[codeOrFrame]) {
      return biome.tileVisuals[codeOrFrame];
    }
    for (const val of Object.values(biome.tileVisuals)) {
      if (val.frame === codeOrFrame) return val;
    }
    return {
      frame: codeOrFrame,
      origin: { x: 0.5, y: 0.75 },
      targetWidth: 70
    };
  }

  public static getBackdropCell(
    gx: number,
    gy: number,
    boardWidth: number,
    boardHeight: number,
    biome: BiomeDefinition
  ): {
    groundFrame: string | number;
    groundVisual: TileVisualConfig;
    hasBarrier: boolean;
    barrierFrame?: string | number;
    barrierVisual?: TileVisualConfig;
  } {
    const dx = gx < 0 ? -gx : (gx >= boardWidth ? gx - (boardWidth - 1) : 0);
    const dy = gy < 0 ? -gy : (gy >= boardHeight ? gy - (boardHeight - 1) : 0);
    const dist = Math.max(dx, dy);

    // 1. Natural Road Extension for Central Gate Column (x = 7)
    const isPathExtension = (gx === 7 && dist <= 3);

    // 2. Select Ground Frame
    let groundFrame: string | number = biome.proceduralFill.passableGround[0]?.frame ?? 0;
    if (isPathExtension) {
      groundFrame = biome.id === 'village' ? 6 : 5; // Cobblestone road or stone path
    } else if (biome.proceduralFill.passableGround.length > 1) {
      const gRand = BiomeManager.pseudoRandom(gx, gy, 101);
      let accum = 0;
      const totalWeight = biome.proceduralFill.passableGround.reduce((acc, g) => acc + g.weight, 0);
      for (const g of biome.proceduralFill.passableGround) {
        accum += g.weight / totalWeight;
        if (gRand <= accum) {
          groundFrame = g.frame;
          break;
        }
      }
    }
    const groundVisual = BiomeManager.getTileVisualConfig(biome.id, groundFrame);

    // 3. Select Barrier
    let hasBarrier = false;
    let barrierFrame: string | number | undefined;
    let barrierVisual: TileVisualConfig | undefined;

    if (!isPathExtension && biome.proceduralFill.barriers.length > 0) {
      const barrierDensity = dist === 1 ? 0.65 : 0.85;
      const bRand = BiomeManager.pseudoRandom(gx, gy, 202);
      if (bRand < barrierDensity) {
        hasBarrier = true;
        const pickRand = BiomeManager.pseudoRandom(gx, gy, 303);
        let accum = 0;
        const totalWeight = biome.proceduralFill.barriers.reduce((acc, b) => acc + b.weight, 0);
        for (const b of biome.proceduralFill.barriers) {
          accum += b.weight / totalWeight;
          if (pickRand <= accum) {
            barrierFrame = b.frame;
            break;
          }
        }
        if (!barrierFrame) barrierFrame = biome.proceduralFill.barriers[0].frame;
        barrierVisual = BiomeManager.getTileVisualConfig(biome.id, barrierFrame);
      }
    }

    return {
      groundFrame,
      groundVisual,
      hasBarrier,
      barrierFrame,
      barrierVisual
    };
  }
}

