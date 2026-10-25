/**
 * RealmManager.ts
 * 
 * Manages the top-level Realm -> Region -> Segment -> Tile world hierarchy.
 * Handles:
 * 1. Infinite realm backdrop biomes (e.g. deep impassable ocean, void).
 * 2. Placed regions with local origins, conditional activation, and precedence ranks.
 * 3. Segment lacing with relative coordinates.
 * 4. Overlapping tile precedence resolution (specific tiles beat defaults; highest rank wins).
 * 5. Inter-realm portals and transitions.
 */

import { BiomeManager, TileVisualConfig } from './BiomeManager';
import { BoardSegmentParser, BuildingInstance, ParsedSegment } from './BoardSegmentParser';
import { MapEntityData, StructureFootprint, STRUCTURE_FOOTPRINTS } from './IsometricMap';

// Raw segment file imports bundled by Vite
import villageSegmentRaw from '../../data/segments/village.segment.txt?raw';
import forestEdgeSegmentRaw from '../../data/segments/forest_edge.segment.txt?raw';
import deepForestSegmentRaw from '../../data/segments/deep_forest.segment.txt?raw';
import forestTempleSegmentRaw from '../../data/segments/forest_temple.segment.txt?raw';
import sampleHouseSegmentRaw from '../../data/segments/sample_house.segment.txt?raw';

export interface PlacedSegmentConfig {
  id?: string;
  file: string; // Key or filename (e.g. 'village.segment.txt' or 'village')
  x: number;    // Relative origin X within region
  y: number;    // Relative origin Y within region
  biome?: string; // Optional segment biome override
  overrides?: Record<string, any>;
}

export interface RegionConnector {
  from: { x: number; y: number };
  to: { x: number; y: number };
  tile: string;
}

export interface RegionDefinition {
  id: string;
  name: string;
  biome?: string;
  defaultGround?: string;
  defaultBarrier?: string;
  segments: PlacedSegmentConfig[];
  connectors?: RegionConnector[];
}

export interface RegionPlacement {
  id: string;
  region: RegionDefinition;
  origin: { x: number; y: number }; // World coordinate offset
  precedence: number;              // Higher integer wins tie-breaks
  condition?: string;              // Story condition expression (e.g. '!story.oakhaven_invaded')
}

export interface RealmPortal {
  id: string;
  position: { x: number; y: number };
  targetRealm: string;
  targetPosition: { x: number; y: number };
  name?: string;
}

export interface RealmDefinition {
  id: string;
  name: string;
  defaultBiome: string;
  defaultTile?: string;
  portals: RealmPortal[];
  regions: RegionPlacement[];
}

export interface ResolvedCellData {
  gx: number;
  gy: number;
  groundFrame: string | number;
  groundVisual: TileVisualConfig;
  hasObject: boolean;
  objectFrame?: string | number;
  objectVisual?: TileVisualConfig;
  objectFootprint?: StructureFootprint;
  walkable: boolean;
  apCost: number;
  isBackdrop: boolean;
  regionId?: string;
  biomeId: string;
  isSpecific: boolean;
  portal?: RealmPortal;
}

interface CachedPlacedSegment {
  placement: RegionPlacement;
  segmentConfig: PlacedSegmentConfig;
  worldOrigin: { x: number; y: number };
  parsed: ParsedSegment;
}

export class RealmManager {
  private static registeredRealms: Map<string, RealmDefinition> = new Map();
  private static registeredRegions: Map<string, RegionDefinition> = new Map();
  private static segmentTexts: Map<string, string> = new Map();

  private activeRealm: RealmDefinition | null = null;
  private storyFlags: Map<string, any> = new Map();

  // Active runtime cache
  private activeRegions: RegionPlacement[] = [];
  private cachedSegments: CachedPlacedSegment[] = [];
  private worldBounds = { minX: 0, minY: 0, maxX: 15, maxY: 15, width: 15, height: 15 };

  static {
    RealmManager.initializeDefaultAssets();
    RealmManager.initializeDefaultRealms();
  }

  private static initializeDefaultAssets() {
    // Register known segment raw text files
    const registerSeg = (keys: string[], text: string) => {
      for (const k of keys) {
        RealmManager.segmentTexts.set(k.toLowerCase(), text);
      }
    };

    registerSeg(['village', 'village.segment.txt', 'data/segments/village.segment.txt'], villageSegmentRaw);
    registerSeg(['forest-edge', 'forest_edge', 'forest_edge.segment.txt', 'data/segments/forest_edge.segment.txt'], forestEdgeSegmentRaw);
    registerSeg(['deep-forest', 'deep_forest', 'deep_forest.segment.txt', 'data/segments/deep_forest.segment.txt'], deepForestSegmentRaw);
    registerSeg(['forest-temple', 'forest_temple', 'forest_temple.segment.txt', 'data/segments/forest_temple.segment.txt'], forestTempleSegmentRaw);
    registerSeg(['sample-house', 'sample_house', 'sample_house.segment.txt', 'data/segments/sample_house.segment.txt'], sampleHouseSegmentRaw);
  }

  private static initializeDefaultRealms() {
    // -------------------------------------------------------------
    // Region 1: Oakhaven Village Shire (15x15 Village + West Cottage)
    // -------------------------------------------------------------
    const oakhavenRegion: RegionDefinition = {
      id: 'oakhaven_village',
      name: 'Oakhaven Village Shire',
      biome: 'village',
      defaultGround: '...',
      defaultBarrier: 'XXX',
      segments: [
        {
          id: 'village_square',
          file: 'village.segment.txt',
          x: 0,
          y: 0,
          biome: 'village'
        },
        {
          id: 'west_cottage',
          file: 'sample_house.segment.txt',
          x: -9, // Placed directly west of the square
          y: 4,
          biome: 'village'
        }
      ],
      connectors: [
        // Pathway bridging the west cottage to the main village cobblestone road
        { from: { x: -1, y: 7 }, to: { x: 0, y: 7 }, tile: '-2-' }
      ]
    };
    RealmManager.registerRegion(oakhavenRegion);

    // -------------------------------------------------------------
    // Region 2: Whispering Woods Progression (Forest Edge -> Deep Forest -> Temple)
    // -------------------------------------------------------------
    const woodsRegion: RegionDefinition = {
      id: 'whispering_woods',
      name: 'Whispering Woods & Temple Sanctum',
      biome: 'forest-edge',
      defaultGround: '...',
      defaultBarrier: 'XXX',
      segments: [
        {
          id: 'forest_edge',
          file: 'forest_edge.segment.txt',
          x: 0,
          y: 0,
          biome: 'forest-edge'
        },
        {
          id: 'deep_forest',
          file: 'deep_forest.segment.txt',
          x: 0,
          y: 15,
          biome: 'deep-forest'
        },
        {
          id: 'forest_temple',
          file: 'forest_temple.segment.txt',
          x: 0,
          y: 30,
          biome: 'forest-temple'
        }
      ]
    };
    RealmManager.registerRegion(woodsRegion);

    // -------------------------------------------------------------
    // Mortal Realm Definition (Continuous World Matrix with Ocean Backdrop)
    // -------------------------------------------------------------
    const mortalRealm: RealmDefinition = {
      id: 'mortal-realm',
      name: 'The Mortal Realm',
      defaultBiome: 'deep-ocean',
      defaultTile: '~xx',
      portals: [
        {
          id: 'temple_portal_fae',
          position: { x: 17, y: 57 }, // Ancient totem in Forest Temple
          targetRealm: 'fae-wilds',
          targetPosition: { x: 7, y: 7 },
          name: 'Portal to the Fae Wilds'
        }
      ],
      regions: [
        {
          id: 'oakhaven_peaceful',
          region: oakhavenRegion,
          origin: { x: 10, y: 0 },
          precedence: 10,
          condition: '!story.oakhaven_invaded'
        },
        {
          id: 'whispering_woods_main',
          region: woodsRegion,
          origin: { x: 10, y: 15 },
          precedence: 10,
          condition: 'true'
        }
      ]
    };
    RealmManager.registerRealm(mortalRealm);

    // -------------------------------------------------------------
    // Fae Wilds Realm Definition (Mystical Alternate Realm)
    // -------------------------------------------------------------
    const faeWildsRealm: RealmDefinition = {
      id: 'fae-wilds',
      name: 'The Fae Wilds',
      defaultBiome: 'deep-forest',
      defaultTile: '...',
      portals: [
        {
          id: 'fae_return_portal',
          position: { x: 7, y: 7 },
          targetRealm: 'mortal-realm',
          targetPosition: { x: 17, y: 56 },
          name: 'Portal to Mortal Realm'
        }
      ],
      regions: [
        {
          id: 'fae_sanctum',
          region: woodsRegion,
          origin: { x: 0, y: 0 },
          precedence: 10,
          condition: 'true'
        }
      ]
    };
    RealmManager.registerRealm(faeWildsRealm);
  }

  public static registerRegion(region: RegionDefinition) {
    this.registeredRegions.set(region.id, region);
  }

  public static registerRealm(realm: RealmDefinition) {
    this.registeredRealms.set(realm.id, realm);
  }

  public static getSegmentText(fileKey: string): string | undefined {
    return this.segmentTexts.get(fileKey.toLowerCase());
  }

  // =========================================================================
  // Instance Lifecycle & State
  // =========================================================================

  public loadRealm(realmId: string): RealmDefinition {
    const realm = RealmManager.registeredRealms.get(realmId);
    if (!realm) {
      throw new Error(`RealmManager: Realm '${realmId}' not found in registry.`);
    }

    this.activeRealm = realm;
    this.rebuildActiveWorld();
    return realm;
  }

  public getActiveRealm(): RealmDefinition | null {
    return this.activeRealm;
  }

  public getWorldBounds() {
    return this.worldBounds;
  }

  // =========================================================================
  // Story State & Condition Evaluation
  // =========================================================================

  public setStoryFlag(flag: string, value: any) {
    const normalizedKey = flag.replace(/^story\./, '');
    this.storyFlags.set(normalizedKey, value);
    this.storyFlags.set(flag, value);
    if (this.activeRealm) {
      this.rebuildActiveWorld();
    }
  }

  public getStoryFlag(flag: string): any {
    const normalizedKey = flag.replace(/^story\./, '');
    return this.storyFlags.get(normalizedKey) ?? this.storyFlags.get(flag);
  }

  public evaluateCondition(condition?: string): boolean {
    if (!condition || condition === 'true') return true;
    if (condition === 'false') return false;

    // Split on '&&'
    const subConditions = condition.split('&&').map(s => s.trim());
    for (const sub of subConditions) {
      let expr = sub;
      let negate = false;
      if (expr.startsWith('!')) {
        negate = true;
        expr = expr.substring(1).trim();
      }

      const flagKey = expr.replace(/^story\./, '');
      const flagVal = this.storyFlags.get(flagKey) ?? this.storyFlags.get(expr);
      const isTruthy = Boolean(flagVal);

      const result = negate ? !isTruthy : isTruthy;
      if (!result) return false;
    }

    return true;
  }

  // =========================================================================
  // World Rebuilding & Segment Caching
  // =========================================================================

  private rebuildActiveWorld() {
    if (!this.activeRealm) return;

    this.activeRegions = [];
    this.cachedSegments = [];

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    // Filter active regions based on story conditions
    for (const placement of this.activeRealm.regions) {
      if (this.evaluateCondition(placement.condition)) {
        this.activeRegions.push(placement);

        // Parse and cache each laced segment
        for (const segConfig of placement.region.segments) {
          const rawText = RealmManager.getSegmentText(segConfig.file);
          if (!rawText) {
            console.warn(`RealmManager: Segment text not found for '${segConfig.file}'`);
            continue;
          }

          const resolvedBiome = segConfig.biome || placement.region.biome || this.activeRealm.defaultBiome;
          const parsed = BoardSegmentParser.parse(rawText, resolvedBiome);

          const worldX = placement.origin.x + segConfig.x;
          const worldY = placement.origin.y + segConfig.y;

          this.cachedSegments.push({
            placement,
            segmentConfig: segConfig,
            worldOrigin: { x: worldX, y: worldY },
            parsed
          });

          // Expand world bounds
          minX = Math.min(minX, worldX);
          minY = Math.min(minY, worldY);
          maxX = Math.max(maxX, worldX + parsed.width - 1);
          maxY = Math.max(maxY, worldY + parsed.height - 1);
        }
      }
    }

    if (minX === Infinity) {
      minX = 0; minY = 0; maxX = 15; maxY = 15;
    }

    this.worldBounds = {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    };
  }

  // =========================================================================
  // Coordinate Resolution & Precedence Cascade
  // =========================================================================

  /**
   * Resolves the ground, object, and traversal properties for world coordinate (gx, gy)
   * according to the cascading precedence rules:
   * 1. Specific authored tiles beat default tiles.
   * 2. Between equal specificity, highest region precedence rank wins.
   * 3. Outside active regions, fall back to the Realm default biome.
   */
  public resolveCellAt(gx: number, gy: number): ResolvedCellData {
    if (!this.activeRealm) {
      return this.resolveFallbackCell(gx, gy, 'village');
    }

    interface CandidateTile {
      placement: RegionPlacement;
      segment: CachedPlacedSegment;
      localX: number;
      localY: number;
      token: string;
      groundFrame: string | number;
      objectFrame: string | number | null;
      isSpecific: boolean;
      walkable: boolean;
      apCost: number;
      biomeId: string;
    }

    const candidates: CandidateTile[] = [];

    // Check all segments covering (gx, gy)
    for (const cached of this.cachedSegments) {
      const { worldOrigin, parsed, placement } = cached;
      const lx = gx - worldOrigin.x;
      const ly = gy - worldOrigin.y;

      if (lx >= 0 && lx < parsed.width && ly >= 0 && ly < parsed.height) {
        const token = parsed.rawGrid[ly]?.[lx] ?? '...';
        const ground = parsed.groundGrid[ly]?.[lx] ?? 0;
        const object = parsed.objectGrid[ly]?.[lx] ?? null;
        const trav = parsed.traversalGrid[ly]?.[lx] ?? { walkable: true, apCost: 1 };

        // Determine if this is an authored/specific tile vs generic default
        const isDefaultGround = (token === '...' || token === '');
        const isDefaultBarrier = (token === 'XXX' && !object);
        const isSpecific = !isDefaultGround && !isDefaultBarrier;

        candidates.push({
          placement,
          segment: cached,
          localX: lx,
          localY: ly,
          token,
          groundFrame: ground,
          objectFrame: object,
          isSpecific,
          walkable: trav.walkable,
          apCost: trav.apCost,
          biomeId: parsed.biomeId
        });
      }
    }

    // 1. Separate specific vs default candidates
    const specificCandidates = candidates.filter(c => c.isSpecific);
    let chosen: CandidateTile | null = null;

    if (specificCandidates.length > 0) {
      // Pick highest precedence specific tile
      specificCandidates.sort((a, b) => b.placement.precedence - a.placement.precedence);
      chosen = specificCandidates[0];
    } else if (candidates.length > 0) {
      // Pick highest precedence default tile
      candidates.sort((a, b) => b.placement.precedence - a.placement.precedence);
      chosen = candidates[0];
    }

    // If an active region covers this cell
    if (chosen) {
      const groundVisual = BiomeManager.getTileVisualConfig(chosen.biomeId, chosen.groundFrame);

      let objectVisual: TileVisualConfig | undefined;
      let objectFootprint: StructureFootprint | undefined;
      const hasObject = chosen.objectFrame !== null && chosen.objectFrame !== undefined;

      if (hasObject && chosen.objectFrame !== null) {
        objectVisual = BiomeManager.getTileVisualConfig(chosen.biomeId, chosen.objectFrame);
        if (typeof chosen.objectFrame === 'number') {
          objectFootprint = STRUCTURE_FOOTPRINTS[chosen.objectFrame];
        }
      }

      const portal = this.getPortalAt(gx, gy);

      return {
        gx,
        gy,
        groundFrame: chosen.groundFrame,
        groundVisual,
        hasObject,
        objectFrame: chosen.objectFrame ?? undefined,
        objectVisual,
        objectFootprint,
        walkable: chosen.walkable,
        apCost: chosen.apCost,
        isBackdrop: false,
        regionId: chosen.placement.region.id,
        biomeId: chosen.biomeId,
        isSpecific: chosen.isSpecific,
        portal
      };
    }

    // Outside active regions: Fall back to Realm's default backdrop biome
    const realmBiome = BiomeManager.getBiome(this.activeRealm.defaultBiome);
    const backdrop = BiomeManager.getBackdropCell(
      gx,
      gy,
      this.worldBounds.width,
      this.worldBounds.height,
      realmBiome
    );

    const portal = this.getPortalAt(gx, gy);

    return {
      gx,
      gy,
      groundFrame: backdrop.groundFrame,
      groundVisual: backdrop.groundVisual,
      hasObject: backdrop.hasBarrier,
      objectFrame: backdrop.barrierFrame,
      objectVisual: backdrop.barrierVisual,
      objectFootprint: { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 },
      walkable: !backdrop.hasBarrier && this.activeRealm.defaultBiome !== 'deep-ocean',
      apCost: 1,
      isBackdrop: true,
      biomeId: realmBiome.id,
      isSpecific: false,
      portal
    };
  }

  private resolveFallbackCell(gx: number, gy: number, biomeId: string): ResolvedCellData {
    const visual = BiomeManager.getTileVisualConfig(biomeId, 0);
    return {
      gx,
      gy,
      groundFrame: visual.frame,
      groundVisual: visual,
      hasObject: false,
      walkable: true,
      apCost: 1,
      isBackdrop: true,
      biomeId,
      isSpecific: false
    };
  }

  // =========================================================================
  // Aggregated Buildings, Entities & Portals
  // =========================================================================

  public getAllBuildings(): BuildingInstance[] {
    const aggregated: BuildingInstance[] = [];

    for (const cached of this.cachedSegments) {
      const { worldOrigin, parsed } = cached;

      for (const b of parsed.buildings) {
        aggregated.push({
          id: `${b.id}_w_${worldOrigin.x}_${worldOrigin.y}`,
          family: b.family,
          bounds: {
            minX: b.bounds.minX + worldOrigin.x,
            minY: b.bounds.minY + worldOrigin.y,
            maxX: b.bounds.maxX + worldOrigin.x,
            maxY: b.bounds.maxY + worldOrigin.y,
            width: b.bounds.width,
            height: b.bounds.height
          },
          cells: b.cells.map(c => ({
            x: c.x + worldOrigin.x,
            y: c.y + worldOrigin.y,
            code: c.code,
            role: c.role
          })),
          doorPositions: b.doorPositions.map(d => ({
            x: d.x + worldOrigin.x,
            y: d.y + worldOrigin.y
          })),
          interiorPositions: b.interiorPositions.map(i => ({
            x: i.x + worldOrigin.x,
            y: i.y + worldOrigin.y
          })),
          isCutawayActive: false
        });
      }
    }

    return aggregated;
  }

  public getAllEntities(): MapEntityData[] {
    const aggregated: MapEntityData[] = [];

    for (const cached of this.cachedSegments) {
      const { worldOrigin, parsed } = cached;

      for (const e of parsed.entities) {
        aggregated.push({
          ...e,
          id: `${e.id}_w_${worldOrigin.x}_${worldOrigin.y}`,
          x: e.x + worldOrigin.x,
          y: e.y + worldOrigin.y
        });
      }
    }

    return aggregated;
  }

  public getPortalAt(gx: number, gy: number): RealmPortal | undefined {
    if (!this.activeRealm) return undefined;
    return this.activeRealm.portals.find(p => p.position.x === gx && p.position.y === gy);
  }
}
