/**
 * RealmManager.ts
 *
 * Projection- and game-agnostic Realm -> Region -> Segment -> Tile world hierarchy.
 * Handles:
 * 1. Infinite realm backdrop biomes (e.g. deep impassable ocean, void, forest).
 * 2. Placed regions with local origins, conditional activation, and precedence ranks.
 * 3. Segment lacing with relative coordinates.
 * 4. Overlapping tile precedence resolution (specific tiles beat defaults; highest rank wins).
 * 5. Inter-realm portals and transitions.
 */

import { BiomeRegistry, TileVisualConfig } from './BiomeManager';
import { BoardSegmentParser, BuildingInstance, ParsedSegment } from './BoardSegmentParser';
import { SemanticTileRegistry } from './SemanticTileRegistry';
import { MapEntityData, StructureFootprint } from './types';

export interface PlacedSegmentConfig {
  id?: string;
  file: string;
  x: number;
  y: number;
  biome?: string;
  overrides?: Record<string, TileVisualConfig>;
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
  origin: { x: number; y: number };
  precedence: number;
  condition?: string;
  /**
   * When true, all cells in this region (including default ground '...') replace
   * lower-precedence regions underneath—useful for map expansions that clear old
   * barricades, trees, or buffer structures.
   */
  overrideAll?: boolean;
}

export type PortalVariant = 'portal' | 'stairs_up' | 'stairs_down';

export interface RealmPortal {
  id: string;
  position: { x: number; y: number };
  targetRealm: string;
  targetPosition: { x: number; y: number };
  name?: string;
  /** Visual & narrative metaphor for this transition (defaults to 'portal'). */
  variant?: PortalVariant;
}

export function getPortalSemanticCode(variant?: PortalVariant): string {
  switch (variant) {
    case 'stairs_up':
      return '*pu';
    case 'stairs_down':
      return '*pd';
    default:
      return '*p1';
  }
}

export function getPortalTransitionVerb(variant?: PortalVariant): string {
  switch (variant) {
    case 'stairs_up':
      return 'Ascending';
    case 'stairs_down':
      return 'Descending';
    default:
      return 'Entering';
  }
}

export interface ChestLootItem {
  id: string;
  name: string;
  quantity?: number;
  storyCritical?: boolean;
  /** Optional story flag automatically set on RealmManager when this item is looted. */
  storyFlag?: string;
  /** Value assigned to storyFlag when looted (defaults to true). */
  storyFlagValue?: any;
  metadata?: Record<string, any>;
}

export interface RealmChestConfig {
  id?: string;
  position: { x: number; y: number };
  name?: string;
  locked?: boolean;
  /** Optional story condition expression required for this chest to exist in the active realm. */
  condition?: string;
  /** Story condition expression required to unlock (evaluated via RealmManager.evaluateCondition). */
  requiredFlag?: string;
  loot?: ChestLootItem[];
  initialState?: 'closed' | 'open';
}

export interface RealmDefinition {
  id: string;
  name: string;
  defaultBiome: string;
  defaultTile?: string;
  /** Optional default player spawn coordinate in world grid space (takes precedence over in-segment '@' markers). */
  playerSpawn?: { x: number; y: number };
  /** Optional realm-level chest definitions (can enrich '*c1' tiles or spawn chests on top of any terrain tile). */
  chests?: RealmChestConfig[];
  portals: RealmPortal[];
  regions: RegionPlacement[];
}

export interface ResolvedCellData {
  gx: number;
  gy: number;
  token?: string;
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

export interface RealmManagerOptions {
  biomes: BiomeRegistry;
  semantics: SemanticTileRegistry;
  structureFootprints?: Record<number, StructureFootprint>;
}

export class RealmManager {
  private biomes: BiomeRegistry;
  private semantics: SemanticTileRegistry;
  private structureFootprints: Record<number, StructureFootprint>;

  private registeredRealms: Map<string, RealmDefinition> = new Map();
  private registeredRegions: Map<string, RegionDefinition> = new Map();
  private segmentTexts: Map<string, string> = new Map();

  private activeRealm: RealmDefinition | null = null;
  private storyFlags: Map<string, any> = new Map();
  private cellStates: Map<string, string> = new Map();

  private activeRegions: RegionPlacement[] = [];
  private cachedSegments: CachedPlacedSegment[] = [];
  private worldBounds = { minX: 0, minY: 0, maxX: 15, maxY: 15, width: 15, height: 15 };

  constructor(options: RealmManagerOptions) {
    this.biomes = options.biomes;
    this.semantics = options.semantics;
    this.structureFootprints = options.structureFootprints ?? {};
  }

  public registerSegment(keys: string | string[], rawText: string): this {
    const keyList = Array.isArray(keys) ? keys : [keys];
    for (const k of keyList) {
      this.segmentTexts.set(k.toLowerCase(), rawText);
    }
    return this;
  }

  public registerRegion(region: RegionDefinition): this {
    this.registeredRegions.set(region.id, region);
    return this;
  }

  public registerRealm(realm: RealmDefinition): this {
    this.registeredRealms.set(realm.id, realm);
    return this;
  }

  public getSegmentText(fileKey: string): string | undefined {
    return this.segmentTexts.get(fileKey.toLowerCase());
  }

  public getRegion(id: string): RegionDefinition | undefined {
    return this.registeredRegions.get(id);
  }

  public getRealm(id: string): RealmDefinition | undefined {
    return this.registeredRealms.get(id);
  }

  public getAllRealms(): RealmDefinition[] {
    return Array.from(this.registeredRealms.values());
  }

  public getActiveRegions(): RegionPlacement[] {
    return this.activeRegions;
  }

  // =========================================================================
  // Instance Lifecycle & State
  // =========================================================================

  public loadRealm(realmId: string): RealmDefinition {
    const realm = this.registeredRealms.get(realmId);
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

    for (const placement of this.activeRealm.regions) {
      if (this.evaluateCondition(placement.condition)) {
        this.activeRegions.push(placement);

        for (const segConfig of placement.region.segments) {
          const rawText = this.getSegmentText(segConfig.file);
          if (!rawText) {
            console.warn(`RealmManager: Segment text not found for '${segConfig.file}'`);
            continue;
          }

          const resolvedBiome = segConfig.biome || placement.region.biome || this.activeRealm.defaultBiome;
          const parsed = BoardSegmentParser.parse(rawText, {
            biomes: this.biomes,
            semantics: this.semantics,
            defaultBiomeId: resolvedBiome,
            externalOverrides: segConfig.overrides
          });

          const worldX = placement.origin.x + segConfig.x;
          const worldY = placement.origin.y + segConfig.y;

          this.cachedSegments.push({
            placement,
            segmentConfig: segConfig,
            worldOrigin: { x: worldX, y: worldY },
            parsed
          });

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

  public resolveCellAt(gx: number, gy: number): ResolvedCellData {
    if (!this.activeRealm) {
      return this.resolveFallbackCell(gx, gy, this.biomes.getAllBiomes()[0]?.id ?? 'default');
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

    for (const cached of this.cachedSegments) {
      const { worldOrigin, parsed, placement } = cached;
      const lx = gx - worldOrigin.x;
      const ly = gy - worldOrigin.y;

      if (lx >= 0 && lx < parsed.width && ly >= 0 && ly < parsed.height) {
        const token = parsed.rawGrid[ly]?.[lx] ?? '...';
        const ground = parsed.groundGrid[ly]?.[lx] ?? 0;
        const object = parsed.objectGrid[ly]?.[lx] ?? null;
        const trav = parsed.traversalGrid[ly]?.[lx] ?? { walkable: true, apCost: 1 };

        const isDefaultGround = token === '...' || token === '';
        const isDefaultBarrier = token === 'XXX' && !object;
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

    candidates.sort((a, b) => b.placement.precedence - a.placement.precedence);
    let chosen: CandidateTile | null = null;

    if (candidates.length > 0 && candidates[0].placement.overrideAll) {
      chosen = candidates[0];
    } else {
      const specificCandidates = candidates.filter(c => c.isSpecific);
      if (specificCandidates.length > 0) {
        chosen = specificCandidates[0];
      } else if (candidates.length > 0) {
        chosen = candidates[0];
      }
    }

    if (chosen) {
      const groundVisual = this.biomes.getTileVisualConfig(chosen.biomeId, chosen.groundFrame);
      const realmChest = this.getChestConfigAt(gx, gy);
      const cellState = this.getCellState(gx, gy) ?? realmChest?.initialState;

      let objectFrame: string | number | undefined = chosen.objectFrame ?? undefined;
      let objectVisual: TileVisualConfig | undefined;
      let objectFootprint: StructureFootprint | undefined;
      let hasObject = chosen.objectFrame !== null && chosen.objectFrame !== undefined;
      let walkable = chosen.walkable;

      const portal = this.getPortalAt(gx, gy);

      // Support realm-level chests or portals/stairwells placed over arbitrary ground tiles
      if (!hasObject && realmChest) {
        const chestVisual = this.biomes.resolveTileVisualForState(chosen.biomeId, '*c1', cellState);
        hasObject = true;
        objectFrame = chestVisual.frame;
        objectVisual = chestVisual;
        walkable = false;
      } else if (!hasObject && portal) {
        const portalCode = getPortalSemanticCode(portal.variant);
        const biome = this.biomes.getBiome(chosen.biomeId);
        if (biome.tileVisuals[portalCode]) {
          const portalVisual = this.biomes.resolveTileVisualForState(chosen.biomeId, portalCode, cellState);
          hasObject = true;
          objectFrame = portalVisual.frame;
          objectVisual = portalVisual;
          walkable = true;
        }
      } else if (hasObject && chosen.objectFrame !== null) {
        const lookupKey =
          chosen.token && this.biomes.getBiome(chosen.biomeId).tileVisuals[chosen.token]
            ? chosen.token
            : chosen.objectFrame;
        objectVisual = this.biomes.resolveTileVisualForState(chosen.biomeId, lookupKey, cellState);
        objectFrame = objectVisual.frame;
        if (typeof chosen.objectFrame === 'number') {
          objectFootprint = this.structureFootprints[chosen.objectFrame];
        }
      }

      return {
        gx,
        gy,
        token: chosen.token,
        groundFrame: chosen.groundFrame,
        groundVisual,
        hasObject,
        objectFrame,
        objectVisual,
        objectFootprint,
        walkable,
        apCost: chosen.apCost,
        isBackdrop: false,
        regionId: chosen.placement.region.id,
        biomeId: chosen.biomeId,
        isSpecific: chosen.isSpecific,
        portal
      };
    }

    // Outside active regions: Realm default backdrop biome
    const realmBiome = this.biomes.getBiome(this.activeRealm.defaultBiome);
    const backdrop = this.biomes.getBackdropCell(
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
      walkable: !backdrop.hasBarrier && !realmBiome.impassableBackdrop,
      apCost: 1,
      isBackdrop: true,
      biomeId: realmBiome.id,
      isSpecific: false,
      portal
    };
  }

  private resolveFallbackCell(gx: number, gy: number, biomeId: string): ResolvedCellData {
    const visual = this.biomes.getTileVisualConfig(biomeId, 0);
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
      const { worldOrigin, parsed, placement } = cached;

      for (const b of parsed.buildings) {
        const worldCells = b.cells
          .map(c => ({
            x: c.x + worldOrigin.x,
            y: c.y + worldOrigin.y,
            code: c.code,
            role: c.role
          }))
          .filter(
            cell =>
              !this.cachedSegments.some(
                other =>
                  other !== cached &&
                  other.placement.overrideAll &&
                  other.placement.precedence > placement.precedence &&
                  cell.x >= other.worldOrigin.x &&
                  cell.x < other.worldOrigin.x + other.parsed.width &&
                  cell.y >= other.worldOrigin.y &&
                  cell.y < other.worldOrigin.y + other.parsed.height
              )
          );

        if (worldCells.length === 0) continue;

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
          cells: worldCells,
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

    // Merge or add realm-level chest definitions (enriching segment '*c1' entities or placing new ones)
    if (this.activeRealm?.chests) {
      for (const chest of this.activeRealm.chests) {
        if (chest.condition && !this.evaluateCondition(chest.condition)) continue;
        const existing = aggregated.find(
          e => e.type === 'CHEST' && e.x === chest.position.x && e.y === chest.position.y
        );
        const props = {
          ...(existing?.properties ?? {}),
          loot: chest.loot ?? [],
          locked: chest.locked ?? false,
          requiredFlag: chest.requiredFlag,
          initialState: chest.initialState ?? 'closed'
        };
        if (existing) {
          if (chest.id) existing.id = chest.id;
          if (chest.name) existing.name = chest.name;
          existing.properties = props;
        } else {
          aggregated.push({
            id: chest.id ?? `realm_chest_${chest.position.x}_${chest.position.y}`,
            type: 'CHEST',
            x: chest.position.x,
            y: chest.position.y,
            name: chest.name ?? 'Treasure Chest',
            properties: props
          });
        }
      }
    }

    // Merge or add realm-level portal / stairwell definitions
    if (this.activeRealm?.portals) {
      for (const portal of this.activeRealm.portals) {
        const existing = aggregated.find(
          e => e.type === 'PORTAL' && e.x === portal.position.x && e.y === portal.position.y
        );
        const variant = portal.variant ?? existing?.properties?.variant ?? 'portal';
        const defaultName =
          variant === 'stairs_up' ? 'Stairs Up' : variant === 'stairs_down' ? 'Stairs Down' : 'Portal';
        const props = {
          ...(existing?.properties ?? {}),
          variant,
          targetRealm: portal.targetRealm,
          targetPosition: portal.targetPosition
        };
        if (existing) {
          existing.id = portal.id;
          existing.name = portal.name ?? existing.name ?? defaultName;
          existing.properties = props;
        } else {
          aggregated.push({
            id: portal.id,
            type: 'PORTAL',
            x: portal.position.x,
            y: portal.position.y,
            name: portal.name ?? defaultName,
            properties: props
          });
        }
      }
    }

    return aggregated;
  }

  public getPortalAt(gx: number, gy: number): RealmPortal | undefined {
    if (!this.activeRealm) return undefined;
    return this.activeRealm.portals.find(p => p.position.x === gx && p.position.y === gy);
  }

  public getChestConfigAt(gx: number, gy: number): RealmChestConfig | undefined {
    if (!this.activeRealm?.chests) return undefined;
    return this.activeRealm.chests.find(
      c => c.position.x === gx && c.position.y === gy && (!c.condition || this.evaluateCondition(c.condition))
    );
  }

  public getAllChestConfigs(): RealmChestConfig[] {
    if (!this.activeRealm?.chests) return [];
    return this.activeRealm.chests.filter(c => !c.condition || this.evaluateCondition(c.condition));
  }

  public setCellState(gx: number, gy: number, state: string, realmId?: string) {
    const targetRealm = realmId ?? this.activeRealm?.id ?? 'default';
    this.cellStates.set(`${targetRealm}:${gx},${gy}`, state);
  }

  public getCellState(gx: number, gy: number, realmId?: string): string | undefined {
    const targetRealm = realmId ?? this.activeRealm?.id ?? 'default';
    return this.cellStates.get(`${targetRealm}:${gx},${gy}`);
  }

  /**
   * Returns the player spawn coordinate for the active realm.
   * Prefers `realm.playerSpawn` (allowing the underlying segment cell to define any terrain tile),
   * and falls back to the first `PLAYER_SPAWN` ('@') entity embedded in a segment.
   */
  public getPlayerSpawn(): { x: number; y: number } | undefined {
    if (this.activeRealm?.playerSpawn) {
      return { ...this.activeRealm.playerSpawn };
    }
    const entitySpawn = this.getAllEntities().find(e => e.type === 'PLAYER_SPAWN');
    if (entitySpawn) {
      return { x: entitySpawn.x, y: entitySpawn.y };
    }
    return undefined;
  }
}

