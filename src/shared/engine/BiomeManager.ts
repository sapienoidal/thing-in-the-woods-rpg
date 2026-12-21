/**
 * BiomeManager.ts
 *
 * Game-agnostic BiomeRegistry mapping 3-character semantic tile codes to concrete
 * artwork, spritesheet frames, building visual configurations, and deterministic
 * procedural backdrop fills. Each game populates its own BiomeRegistry instance.
 */

export interface BuildingVisualConfig {
  family: string;
  renderMode: 'composite' | 'modular';
  compositeAssetKey?: string;
  compositeWidth?: number;
  compositeOrigin?: { x: number; y: number };
  floorFrame?: string | number;
  /** Ground/footing tile rendered beneath non-walkable '#' facade cells (revealed during cutaway). */
  facadeFloorFrame?: string | number;
  backWallFrame?: string | number;
  /** Exterior facade tile rendered over '#' facade cells (fades on cutaway). */
  facadeFrame?: string | number;
  /** Optional roof tile rendered over '_' interior cells in modular mode (defaults to facadeFrame). */
  roofFrame?: string | number;
  doorFrame?: string | number;
}

export interface TileVisualConfig {
  frame: string | number;
  origin?: { x: number; y: number };
  targetWidth?: number;
  /** Optional visual overrides keyed by runtime cell state (e.g., { closed: '...', open: '...' }). */
  states?: Record<string, string | number | TileVisualConfig>;
}

export interface BackdropOptions {
  /** Optional column index where a natural road extends out of the board. */
  pathExtensionColumn?: number;
  /** Optional frame used for the extended road. */
  pathExtensionFrame?: string | number;
  /** Density near board edge (dist === 1) vs outer wilderness (dist > 1). */
  nearBarrierDensity?: number;
  farBarrierDensity?: number;
}

export interface BiomeDefinition {
  id: string;
  name: string;
  /** Whether procedural backdrop tiles of this biome are impassable even without a barrier object. */
  impassableBackdrop?: boolean;
  tileVisuals: Record<string, TileVisualConfig>;
  buildingVisuals: Record<string, BuildingVisualConfig>;
  proceduralFill: {
    passableGround: Array<{ frame: string | number; weight: number }>;
    barriers: Array<{ frame: string | number; weight: number }>;
  };
  backdropOptions?: BackdropOptions;
}

export class BiomeRegistry {
  private biomes: Map<string, BiomeDefinition> = new Map();
  private fallbackBiomeId: string | null = null;
  private defaultOrigin: { x: number; y: number };
  private defaultTargetWidth: number;

  constructor(options?: { defaultOrigin?: { x: number; y: number }; defaultTargetWidth?: number }) {
    this.defaultOrigin = options?.defaultOrigin ?? { x: 0.5, y: 0.75 };
    this.defaultTargetWidth = options?.defaultTargetWidth ?? 70;
  }

  public register(biome: BiomeDefinition): this {
    this.biomes.set(biome.id, biome);
    if (!this.fallbackBiomeId) {
      this.fallbackBiomeId = biome.id;
    }
    return this;
  }

  public registerMany(biomes: BiomeDefinition[]): this {
    for (const biome of biomes) {
      this.register(biome);
    }
    return this;
  }

  public setFallbackBiome(id: string): this {
    this.fallbackBiomeId = id;
    return this;
  }

  public getBiome(id: string): BiomeDefinition {
    const found = this.biomes.get(id);
    if (found) return found;
    if (this.fallbackBiomeId && this.biomes.has(this.fallbackBiomeId)) {
      return this.biomes.get(this.fallbackBiomeId)!;
    }
    const first = this.biomes.values().next().value;
    if (first) return first;
    return {
      id: 'default',
      name: 'Default Biome',
      tileVisuals: {},
      buildingVisuals: {},
      proceduralFill: { passableGround: [{ frame: 0, weight: 1 }], barriers: [] }
    };
  }

  public getAllBiomes(): BiomeDefinition[] {
    return Array.from(this.biomes.values());
  }

  public static pseudoRandom(x: number, y: number, seed: number = 0): number {
    const dot = x * 12.9898 + y * 78.233 + seed * 37.719;
    const sinVal = Math.sin(dot) * 43758.5453123;
    return sinVal - Math.floor(sinVal);
  }

  public getTileVisualConfig(biomeId: string, codeOrFrame: string | number): TileVisualConfig {
    const biome = this.getBiome(biomeId);
    if (typeof codeOrFrame === 'string' && biome.tileVisuals[codeOrFrame]) {
      return biome.tileVisuals[codeOrFrame];
    }
    for (const val of Object.values(biome.tileVisuals)) {
      if (val.frame === codeOrFrame) return val;
    }
    return {
      frame: codeOrFrame,
      origin: { ...this.defaultOrigin },
      targetWidth: this.defaultTargetWidth
    };
  }

  /**
   * Resolves a tile's visual configuration for an optional runtime state (e.g. 'closed' | 'open').
   * Falls back to the base TileVisualConfig when no matching state override exists.
   */
  public resolveTileVisualForState(
    biomeId: string,
    codeOrFrame: string | number,
    state?: string
  ): TileVisualConfig {
    const base = this.getTileVisualConfig(biomeId, codeOrFrame);
    if (!state || !base.states || base.states[state] === undefined) {
      return base;
    }

    const override = base.states[state];
    if (typeof override === 'string' || typeof override === 'number') {
      return {
        ...base,
        frame: override
      };
    }

    return {
      ...base,
      ...override,
      origin: override.origin ?? base.origin,
      targetWidth: override.targetWidth ?? base.targetWidth
    };
  }

  public findBuildingVisual(family: string, preferredBiomeId?: string): BuildingVisualConfig | undefined {
    if (preferredBiomeId) {
      const preferred = this.getBiome(preferredBiomeId).buildingVisuals[family];
      if (preferred) return preferred;
    }
    for (const biome of this.biomes.values()) {
      if (biome.buildingVisuals[family]) {
        return biome.buildingVisuals[family];
      }
    }
    return undefined;
  }

  public getBackdropCell(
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

    const opts = biome.backdropOptions;
    const isPathExtension =
      opts?.pathExtensionColumn !== undefined &&
      gx === opts.pathExtensionColumn &&
      dist <= 3;

    // 1. Select Ground Frame
    let groundFrame: string | number = biome.proceduralFill.passableGround[0]?.frame ?? 0;
    if (isPathExtension && opts?.pathExtensionFrame !== undefined) {
      groundFrame = opts.pathExtensionFrame;
    } else if (biome.proceduralFill.passableGround.length > 1) {
      const gRand = BiomeRegistry.pseudoRandom(gx, gy, 101);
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
    const groundVisual = this.getTileVisualConfig(biome.id, groundFrame);

    // 2. Select Barrier
    let hasBarrier = false;
    let barrierFrame: string | number | undefined;
    let barrierVisual: TileVisualConfig | undefined;

    if (!isPathExtension && biome.proceduralFill.barriers.length > 0) {
      const nearDensity = opts?.nearBarrierDensity ?? 0.65;
      const farDensity = opts?.farBarrierDensity ?? 0.85;
      const barrierDensity = dist === 1 ? nearDensity : farDensity;
      const bRand = BiomeRegistry.pseudoRandom(gx, gy, 202);
      if (bRand < barrierDensity) {
        hasBarrier = true;
        const pickRand = BiomeRegistry.pseudoRandom(gx, gy, 303);
        let accum = 0;
        const totalWeight = biome.proceduralFill.barriers.reduce((acc, b) => acc + b.weight, 0);
        for (const b of biome.proceduralFill.barriers) {
          accum += b.weight / totalWeight;
          if (pickRand <= accum) {
            barrierFrame = b.frame;
            break;
          }
        }
        if (barrierFrame === undefined) barrierFrame = biome.proceduralFill.barriers[0].frame;
        barrierVisual = this.getTileVisualConfig(biome.id, barrierFrame);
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

