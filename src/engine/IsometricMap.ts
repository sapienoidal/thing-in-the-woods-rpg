import Phaser from 'phaser';
import villageSegmentRaw from '../data/segments/village.segment.txt?raw';
import forestEdgeSegmentRaw from '../data/segments/forest_edge.segment.txt?raw';
import deepForestSegmentRaw from '../data/segments/deep_forest.segment.txt?raw';
import forestTempleSegmentRaw from '../data/segments/forest_temple.segment.txt?raw';
import { BoardSegmentParser, BuildingInstance, ParsedSegment } from './BoardSegmentParser';
import { BiomeManager } from './BiomeManager';
import { RealmManager, RealmPortal } from './RealmManager';
export interface TileMetadata {
  id: number;
  name: string;
  walkable: boolean;
  occlusion: 'SILHOUETTE' | 'KNOCKOUT' | null;
  apCost?: number;
  elevation?: number;
}

export interface MapEntityData {
  id: string;
  type: 'PLAYER_SPAWN' | 'MONSTER_SPAWN' | 'SHRINE' | 'CHEST' | 'TORCH';
  x: number;
  y: number;
  name?: string;
  properties?: Record<string, any>;
}

export interface MapData {
  name: string;
  gridWidth: number;
  gridHeight: number;
  tileWidth: number;
  tileHeight: number;
  mapGrid: number[][];
  customMetadata?: Record<number, TileMetadata>;
  entities: MapEntityData[];
}

export interface StructureFootprint {
  width: number;       // Grid width (X spans)
  height: number;      // Grid height (Y spans)
  anchorOffsetX: number; // Anchor coordinate offset
  anchorOffsetY: number;
}

export const STRUCTURE_FOOTPRINTS: Record<number, StructureFootprint> = {
  18: { width: 2, height: 2, anchorOffsetX: 0.5, anchorOffsetY: 0.5 }, // timber_cottage (2x2)
  19: { width: 2, height: 2, anchorOffsetX: 0.5, anchorOffsetY: 0.5 }, // blacksmith_forge (2x2)
  20: { width: 2, height: 1, anchorOffsetX: 0.5, anchorOffsetY: 0.0 }, // market_stall (2x1)
  21: { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // village_well (1x1)
  17: { width: 2, height: 2, anchorOffsetX: 0.5, anchorOffsetY: 0.5 }, // mystic_pool (2x2)
  10: { width: 2, height: 1, anchorOffsetX: 0.5, anchorOffsetY: 0.0 }, // ruin_arch (2x1)
  9:  { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // ancient_pillar (1x1)
  14: { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // gnarled_tree (1x1)
  7:  { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // stone_wall (1x1)
  8:  { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // mossy_wall (1x1)
};

export const TILE_METADATA: Record<number, TileMetadata> = {
  0: { id: 0, name: "grass_flat", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  1: { id: 1, name: "root_base", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  2: { id: 2, name: "fern_cluster", walkable: true, occlusion: "SILHOUETTE", apCost: 2, elevation: 0 },
  3: { id: 3, name: "overgrown_ruin", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  4: { id: 4, name: "stone_path", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  5: { id: 5, name: "cobblestone_road", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  6: { id: 6, name: "muddy_swamp", walkable: true, occlusion: null, apCost: 2, elevation: 0 },
  7: { id: 7, name: "stone_wall", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 2 },
  8: { id: 8, name: "mossy_wall", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 2 },
  9: { id: 9, name: "ancient_pillar", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 2 },
  10: { id: 10, name: "ruin_arch", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 2 },
  11: { id: 11, name: "ruin_floor", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  12: { id: 12, name: "broken_wall", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 1 },
  13: { id: 13, name: "glowing_mushroom", walkable: true, occlusion: "SILHOUETTE", apCost: 1, elevation: 0 },
  14: { id: 14, name: "gnarled_tree", walkable: false, occlusion: "SILHOUETTE", apCost: 0, elevation: 3 },
  15: { id: 15, name: "campfire", walkable: false, occlusion: null, apCost: 0, elevation: 1 },
  16: { id: 16, name: "ancient_totem", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 2 },
  17: { id: 17, name: "mystic_pool", walkable: true, occlusion: null, apCost: 1, elevation: 0 },
  18: { id: 18, name: "timber_cottage", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 3 },
  19: { id: 19, name: "blacksmith_forge", walkable: false, occlusion: "KNOCKOUT", apCost: 0, elevation: 2 },
  20: { id: 20, name: "market_stall", walkable: false, occlusion: "SILHOUETTE", apCost: 0, elevation: 1 },
  21: { id: 21, name: "village_well", walkable: false, occlusion: null, apCost: 0, elevation: 1 }
};

export interface ActiveTileCell {
  gx: number;
  gy: number;
  groundSprite: Phaser.GameObjects.Image;
  objectSprite: Phaser.GameObjects.Image | null;
  isBackdrop: boolean;
}

export class IsometricMap {
  private scene: Phaser.Scene;
  private gridWidth: number;
  private gridHeight: number;
  private tileWidth: number = 64;
  private tileHeight: number = 32; // Standard 2:1 isometric ratio

  // 2-Layer Map Architecture: Ground Terrain + Overlay Objects/Structures
  private mapGrid: number[][];       // Backward-compatible single grid array
  private groundGrid: number[][];    // Layer 0: Ground Terrain (grass, stone_path, ruin_floor, etc.)
  private objectGrid: number[][];    // Layer 1: Objects & Structures (arches, trees, walls, mushrooms, etc.)

  private tileSprites: Phaser.GameObjects.Image[][]; // Ground tile sprites
  private objectSprites: (Phaser.GameObjects.Image | null)[][]; // Overlay object sprites

  private customMetadataMap: Record<number, TileMetadata> = JSON.parse(JSON.stringify(TILE_METADATA));
  private entities: MapEntityData[] = [];

  // 3-Character Board & Building Cutaway State
  private activeBuildings: BuildingInstance[] = [];
  private buildingSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private cellObjectFrames: Map<string, string | number> = new Map();
  private parsedSegment?: ParsedSegment;

  // Frustum Streaming & Sprite Pooling State
  private isStreamingEnabled: boolean = true;
  private activeTiles: Map<string, ActiveTileCell> = new Map();
  private groundPool: Phaser.GameObjects.Image[] = [];
  private objectPool: Phaser.GameObjects.Image[] = [];
  private lastCamScrollX: number = -999999;
  private lastCamScrollY: number = -999999;
  private frustumMarginX: number = 220;
  private frustumMarginY: number = 260;

  private currentRegionId: 'village' | 'forest-edge' | 'deep-forest' | 'forest-temple' = 'village';
  private currentRealmId: string | null = null;
  private realmManager: RealmManager = new RealmManager();
  private originX: number;
  private originY: number;

  constructor(scene: Phaser.Scene, gridWidth: number, gridHeight: number) {
    this.scene = scene;
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
    this.originX = scene.cameras.main.width / 2;
    this.originY = 80; // Align towards the top so isometric projects downwards

    this.mapGrid = [];
    this.groundGrid = [];
    this.objectGrid = [];
    this.tileSprites = [];
    this.objectSprites = [];
    this.loadSavedAlignments();
    this.loadRealm('mortal-realm');
  }

  // Helper: check if a tile ID is an overlay object/structure
  public isObjectTile(tileId: number): boolean {
    return [1, 2, 3, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].includes(tileId);
  }

  // Deterministic coordinate-seeded pseudo-random generator
  public pseudoRandom(x: number, y: number): number {
    const dot = x * 12.9898 + y * 78.233;
    const sinVal = Math.sin(dot) * 43758.5453123;
    return sinVal - Math.floor(sinVal);
  }

  public getCurrentRegionId(): 'village' | 'forest-edge' | 'deep-forest' | 'forest-temple' {
    return this.currentRegionId;
  }

  public getCurrentRealmId(): string | null {
    return this.currentRealmId;
  }

  public getRealmManager(): RealmManager {
    return this.realmManager;
  }

  public getPortalAt(gx: number, gy: number): RealmPortal | undefined {
    return this.realmManager.getPortalAt(gx, gy);
  }

  /**
   * Loads a parent Realm containing laced regions, conditional story variations,
   * precedence tie-breaking, and infinite realm backdrop biomes.
   */
  public loadRealm(realmId: string = 'mortal-realm') {
    this.currentRealmId = realmId;
    this.entities = [];
    this.destroySprites();

    this.realmManager.loadRealm(realmId);
    const bounds = this.realmManager.getWorldBounds();
    this.gridWidth = Math.max(bounds.maxX + 1, 35);
    this.gridHeight = Math.max(bounds.maxY + 1, 60);
    this.activeBuildings = this.realmManager.getAllBuildings();
    this.entities = this.realmManager.getAllEntities();

    this.renderMap();
  }

  // Loads a specific world region preset (village -> forest-edge -> deep-forest -> forest-temple)
  public loadRegion(regionId: 'village' | 'forest-edge' | 'deep-forest' | 'forest-temple') {
    this.currentRealmId = null;
    this.currentRegionId = regionId;
    this.entities = [];

    // Clear existing sprites if initialized
    this.destroySprites();

    const segmentMap: Record<string, string> = {
      'village': villageSegmentRaw,
      'forest-edge': forestEdgeSegmentRaw,
      'deep-forest': deepForestSegmentRaw,
      'forest-temple': forestTempleSegmentRaw,
    };

    const rawText = segmentMap[regionId];
    if (rawText) {
      const parsed = BoardSegmentParser.parse(rawText, regionId);
      this.parsedSegment = parsed;
      this.gridWidth = parsed.width;
      this.gridHeight = parsed.height;
      this.activeBuildings = parsed.buildings;
      this.entities = parsed.entities;

      this.groundGrid = [];
      this.objectGrid = [];
      this.mapGrid = [];

      for (let y = 0; y < this.gridHeight; y++) {
        this.groundGrid[y] = [];
        this.objectGrid[y] = [];
        this.mapGrid[y] = [];
        for (let x = 0; x < this.gridWidth; x++) {
          const g = parsed.groundGrid[y]?.[x] ?? 0;
          const o = parsed.objectGrid[y]?.[x] ?? 0;

          let groundId = 0;
          if (typeof g === 'number') {
            groundId = g;
          } else if (typeof g === 'string') {
            this.cellObjectFrames.set(`g_${x}_${y}`, g);
          }

          let objectId = 0;
          if (typeof o === 'number') {
            objectId = o;
          } else if (typeof o === 'string') {
            this.cellObjectFrames.set(`o_${x}_${y}`, o);
            objectId = 999;
          }

          this.groundGrid[y][x] = groundId;
          this.objectGrid[y][x] = objectId;
          this.mapGrid[y][x] = objectId > 0 ? objectId : groundId;
        }
      }
    }

    this.renderMap();
  }

  // Mapping of GDD tile IDs to actual frame indices in spritesheet or procedural keys
  private tileFrameMapping: Record<number, number | string> = {
    0: 0,                    // grass_flat
    1: 1,                    // root_base
    2: 2,                    // fern_cluster
    3: 3,                    // overgrown_ruin
    4: 5,                    // stone_path
    5: 6,                    // cobblestone_road
    6: 'muddy_swamp_hd',        // High-resolution 2.5D Muddy Swamp
    7: 'stone_wall_hd',         // High-resolution 2.5D stone wall
    8: 'mossy_wall_hd',         // High-resolution 2.5D mossy wall
    9: 'ancient_pillar_hd',     // High-resolution 2.5D pillar
    10: 'ruin_arch_hd',         // High-resolution 2.5D rune archway
    11: 5,                      // ruin_floor
    12: 'stone_wall_hd',        // broken_wall -> stone wall HD
    13: 'glowing_mushroom_hd',  // High-resolution 2.5D bioluminescent mushroom clump
    14: 'gnarled_tree_hd',      // High-resolution 2.5D gnarled tree
    15: 'campfire_hd',          // High-resolution 2.5D campfire
    16: 'ancient_totem',        // procedural 2.5D totem
    17: 'mystic_pool_hd',       // High-resolution 2.5D Mystic Pool
    18: 'timber_cottage_hd',    // High-resolution 2.5D Timber Cottage
    19: 'blacksmith_forge_hd',  // High-resolution 2.5D Blacksmith Forge
    20: 'market_stall_hd',      // High-resolution 2.5D Market Stall
    21: 'village_well_hd'       // High-resolution 2.5D Village Well
  };

  // Calibrated Tile Origins:
  public static readonly DEFAULT_TILE_ORIGINS: Record<number, { x: number; y: number }> = {
    0: { x: 0.6165, y: 0.6420 }, // grass_flat
    1: { x: 0.5560, y: 0.6955 }, // root_base
    2: { x: 0.5560, y: 0.6920 }, // fern_cluster
    3: { x: 0.5255, y: 0.6990 }, // overgrown_ruin
    4: { x: 0.4580, y: 0.6475 }, // stone_path
    5: { x: 0.4710, y: 0.6710 }, // cobblestone_road
    6: { x: 0.5230, y: 0.5100 }, // muddy_swamp
    7: { x: 0.5360, y: 0.8585 }, // stone_wall
    8: { x: 0.5360, y: 0.8585 }, // mossy_wall
    9: { x: 0.5650, y: 0.9430 }, // ancient_pillar
    10: { x: 0.5700, y: 0.8040 }, // ruin_arch
    11: { x: 0.4860, y: 0.6645 }, // ruin_floor
    12: { x: 0.5420, y: 0.8550 }, // broken_wall
    13: { x: 0.5235, y: 0.8445 }, // glowing_mushroom
    14: { x: 0.5687, y: 0.9110 }, // gnarled_tree
    15: { x: 0.5585, y: 0.6355 }, // campfire
    16: { x: 0.5000, y: 0.8750 }, // ancient_totem
    17: { x: 0.5265, y: 0.7105 }, // mystic_pool
    18: { x: 0.5205, y: 0.8830 }, // timber_cottage
    19: { x: 0.5970, y: 0.7380 }, // blacksmith_forge
    20: { x: 0.5485, y: 0.8400 }, // market_stall
    21: { x: 0.5121, y: 0.8755 }, // village_well
  };

  // Calibrated Tile Target Widths:
  public static readonly DEFAULT_TILE_WIDTHS: Record<number, number> = {
    0: 70, // grass_flat
    1: 70, // root_base
    2: 70, // fern_cluster
    3: 70, // overgrown_ruin
    4: 70, // stone_path
    5: 70, // cobblestone_road
    6: 70, // muddy_swamp
    7: 70, // stone_wall
    8: 70, // mossy_wall
    9: 70, // ancient_pillar
    10: 70, // ruin_arch
    11: 70, // ruin_floor
    12: 70, // broken_wall
    13: 70, // glowing_mushroom
    14: 110, // gnarled_tree
    15: 42, // campfire
    16: 64, // ancient_totem
    17: 70, // mystic_pool
    18: 120, // timber_cottage
    19: 110, // blacksmith_forge
    20: 96, // market_stall
    21: 72, // village_well
  };


  private tileOriginMapping: Record<number, { x: number; y: number }> = { ...IsometricMap.DEFAULT_TILE_ORIGINS };
  private tileTargetWidthMapping: Record<number, number> = { ...IsometricMap.DEFAULT_TILE_WIDTHS };
  private guideGraphics?: Phaser.GameObjects.Graphics;
  private activeGuideTileId: number | null = null;

  private loadSavedAlignments() {
    try {
      const saved = localStorage.getItem('RPG_TILE_ALIGNMENTS');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.origins) {
          Object.entries(parsed.origins).forEach(([id, val]) => {
            const numId = Number(id);
            if (val && typeof val === 'object' && 'x' in (val as any) && 'y' in (val as any)) {
              this.tileOriginMapping[numId] = { x: (val as any).x, y: (val as any).y };
            }
          });
        }
        if (parsed.widths) {
          Object.entries(parsed.widths).forEach(([id, val]) => {
            const numId = Number(id);
            if (typeof val === 'number') {
              this.tileTargetWidthMapping[numId] = val;
            }
          });
        }
      }
    } catch (e) {
      console.warn('Failed to load tile alignments from storage:', e);
    }
  }

  public getTileOrigin(tileId: number): { x: number; y: number } {
    return this.tileOriginMapping[tileId] || { x: 0.5, y: 0.401 };
  }

  public setTileOrigin(tileId: number, origin: { x: number; y: number }, saveToStorage: boolean = true) {
    this.tileOriginMapping[tileId] = { x: origin.x, y: origin.y };

    // Dynamically update all active sprites of this tileId in real-time
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if (this.groundGrid[y] && this.groundGrid[y][x] === tileId && this.tileSprites[y] && this.tileSprites[y][x]) {
          this.tileSprites[y][x].setOrigin(origin.x, origin.y);
        }
        if (this.objectGrid[y] && this.objectGrid[y][x] === tileId && this.objectSprites[y] && this.objectSprites[y][x]) {
          this.objectSprites[y][x]!.setOrigin(origin.x, origin.y);
        }
      }
    }

    if (this.activeGuideTileId === tileId) {
      this.renderAlignmentGuide(tileId);
    }

    if (saveToStorage) {
      this.saveAlignmentsToStorage();
    }
  }

  public getTileTargetWidth(tileId: number): number {
    return this.tileTargetWidthMapping[tileId] || 64;
  }

  public setTileTargetWidth(tileId: number, width: number, saveToStorage: boolean = true) {
    this.tileTargetWidthMapping[tileId] = width;

    // Dynamically update sprite scales in real-time
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if (this.groundGrid[y] && this.groundGrid[y][x] === tileId && this.tileSprites[y] && this.tileSprites[y][x]) {
          const sprite = this.tileSprites[y][x];
          const frameVal = this.tileFrameMapping[tileId];
          if (typeof frameVal === 'string' && frameVal.endsWith('_hd')) {
            sprite.setScale(width / sprite.width);
          } else {
            sprite.setScale(width / 352);
          }
        }
        if (this.objectGrid[y] && this.objectGrid[y][x] === tileId && this.objectSprites[y] && this.objectSprites[y][x]) {
          const sprite = this.objectSprites[y][x]!;
          const frameVal = this.tileFrameMapping[tileId];
          if (typeof frameVal === 'string' && frameVal.endsWith('_hd')) {
            sprite.setScale(width / sprite.width);
          } else {
            sprite.setScale(width / 352);
          }
        }
      }
    }

    if (saveToStorage) {
      this.saveAlignmentsToStorage();
    }
  }

  public resetTileOrigin(tileId: number) {
    const def = IsometricMap.DEFAULT_TILE_ORIGINS[tileId] || { x: 0.5, y: 0.401 };
    const defW = IsometricMap.DEFAULT_TILE_WIDTHS[tileId] || 64;
    this.setTileOrigin(tileId, def, false);
    this.setTileTargetWidth(tileId, defW, true);
  }

  public resetAllTileOrigins() {
    this.tileOriginMapping = { ...IsometricMap.DEFAULT_TILE_ORIGINS };
    this.tileTargetWidthMapping = { ...IsometricMap.DEFAULT_TILE_WIDTHS };
    this.saveAlignmentsToStorage();
    this.renderMap();
  }

  public saveAlignmentsToStorage() {
    try {
      localStorage.setItem('RPG_TILE_ALIGNMENTS', JSON.stringify({
        origins: this.tileOriginMapping,
        widths: this.tileTargetWidthMapping
      }));
    } catch (e) {
      console.warn('Failed to save tile alignments:', e);
    }
  }

  public getStructureFootprint(tileId: number): StructureFootprint {
    return STRUCTURE_FOOTPRINTS[tileId] || { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 };
  }

  public renderAlignmentGuide(tileId: number | null) {
    this.activeGuideTileId = tileId;
    if (!this.guideGraphics) {
      this.guideGraphics = this.scene.add.graphics();
      this.guideGraphics.setDepth(10005);
    }
    this.guideGraphics.clear();

    if (tileId === null || tileId === undefined) return;

    const tw = this.tileWidth;
    const th = this.tileHeight;

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const isMatch = (this.groundGrid[y] && this.groundGrid[y][x] === tileId) ||
          (this.objectGrid[y] && this.objectGrid[y][x] === tileId);
        if (isMatch) {
          const isObj = (this.objectGrid[y] && this.objectGrid[y][x] === tileId);
          const fp = isObj ? this.getStructureFootprint(tileId) : { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 };
          const anchorPos = this.gridToScreen(x + fp.anchorOffsetX, y + fp.anchorOffsetY);

          // Draw full multi-tile foundation diamond
          const topPos = this.gridToScreen(x, y);
          const rightPos = this.gridToScreen(x + fp.width, y);
          const bottomPos = this.gridToScreen(x + fp.width, y + fp.height);
          const leftPos = this.gridToScreen(x, y + fp.height);

          this.guideGraphics.lineStyle(2.5, 0x00f3ff, 0.9);
          this.guideGraphics.fillStyle(0x00f3ff, 0.14);

          this.guideGraphics.beginPath();
          this.guideGraphics.moveTo(topPos.x, topPos.y - th / 2);
          this.guideGraphics.lineTo(rightPos.x + tw / 2, rightPos.y);
          this.guideGraphics.lineTo(bottomPos.x, bottomPos.y + th / 2);
          this.guideGraphics.lineTo(leftPos.x - tw / 2, leftPos.y);
          this.guideGraphics.closePath();
          this.guideGraphics.fillPath();
          this.guideGraphics.strokePath();

          // Subdivide interior tile grid lines for multi-tile structures
          if (fp.width > 1 || fp.height > 1) {
            this.guideGraphics.lineStyle(1, 0x00f3ff, 0.4);
            for (let subY = 0; subY < fp.height; subY++) {
              for (let subX = 0; subX < fp.width; subX++) {
                const subPos = this.gridToScreen(x + subX, y + subY);
                this.guideGraphics.beginPath();
                this.guideGraphics.moveTo(subPos.x, subPos.y - th / 2);
                this.guideGraphics.lineTo(subPos.x + tw / 2, subPos.y);
                this.guideGraphics.lineTo(subPos.x, subPos.y + th / 2);
                this.guideGraphics.lineTo(subPos.x - tw / 2, subPos.y);
                this.guideGraphics.closePath();
                this.guideGraphics.strokePath();
              }
            }
          }

          // Center crosshair at the anchor coordinate
          this.guideGraphics.lineStyle(1.5, 0xff0055, 0.9);
          this.guideGraphics.strokeLineShape(new Phaser.Geom.Line(anchorPos.x - 8, anchorPos.y, anchorPos.x + 8, anchorPos.y));
          this.guideGraphics.strokeLineShape(new Phaser.Geom.Line(anchorPos.x, anchorPos.y - 6, anchorPos.x, anchorPos.y + 6));
        }
      }
    }
  }

  public getTileFrameValue(tileId: number): string | number {
    return this.tileFrameMapping[tileId] ?? 0;
  }

  public getObjectTargetWidth(frameVal: string, tileId?: number): number {
    if (tileId !== undefined && this.tileTargetWidthMapping[tileId]) {
      return this.tileTargetWidthMapping[tileId];
    }
    switch (frameVal) {
      case 'timber_cottage_hd': return 120;
      case 'blacksmith_forge_hd': return 110;
      case 'gnarled_tree_hd': return 110;
      case 'market_stall_hd': return 96;
      case 'mystic_pool_hd': return 82;
      case 'ruin_arch_hd': return 76;
      case 'village_well_hd': return 72;
      case 'ancient_pillar_hd': return 68;
      default: return 64;
    }
  }

  public enableStreaming(enabled: boolean = true) {
    this.isStreamingEnabled = enabled;
  }

  public isStreaming(): boolean {
    return this.isStreamingEnabled;
  }

  private acquireSprite(
    pool: Phaser.GameObjects.Image[],
    textureKey: string,
    frame?: string | number
  ): Phaser.GameObjects.Image {
    let sprite = pool.pop();
    if (!sprite || !sprite.scene) {
      if (typeof frame === 'number') {
        sprite = this.scene.add.image(0, 0, textureKey, frame);
      } else if (typeof frame === 'string') {
        sprite = this.scene.add.image(0, 0, frame);
      } else {
        sprite = this.scene.add.image(0, 0, textureKey);
      }
    } else {
      if (typeof frame === 'number') {
        sprite.setTexture(textureKey, frame);
      } else if (typeof frame === 'string') {
        sprite.setTexture(frame);
      } else {
        sprite.setTexture(textureKey);
      }
      sprite.clearTint();
      sprite.clearAlpha();
      sprite.setAlpha(1);
      sprite.setVisible(true);
    }
    return sprite;
  }

  private configureTileSprite(
    sprite: Phaser.GameObjects.Image,
    frameVal: string | number,
    screenPos: Phaser.Math.Vector2,
    origin: { x: number; y: number },
    targetWidth: number,
    depth: number
  ) {
    sprite.setPosition(screenPos.x, screenPos.y);
    sprite.setOrigin(origin.x, origin.y);
    sprite.depth = depth;

    if (typeof frameVal === 'string') {
      sprite.setCrop(); // Reset any crop
      const w = sprite.width > 0 ? sprite.width : 64;
      if (frameVal.endsWith('_hd')) {
        sprite.setScale(targetWidth / w);
      } else {
        sprite.setScale(1);
      }
    } else {
      sprite.setScale(targetWidth / 352);
      sprite.setCrop(0, 0, 352, 245);
    }
  }

  public getCellVisualData(gx: number, gy: number): {
    groundFrame: string | number;
    groundOrigin: { x: number; y: number };
    groundWidth: number;
    hasObject: boolean;
    objectFrame?: string | number;
    objectOrigin?: { x: number; y: number };
    objectWidth?: number;
    objectFootprint?: { width: number; height: number; anchorOffsetX: number; anchorOffsetY: number };
    isBackdrop: boolean;
  } {
    // 1. Delegate to active Realm if in Realm mode
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      const cell = this.realmManager.resolveCellAt(gx, gy);
      return {
        groundFrame: cell.groundFrame,
        groundOrigin: cell.groundVisual.origin ?? { x: 0.6165, y: 0.6420 },
        groundWidth: cell.groundVisual.targetWidth ?? 70,
        hasObject: cell.hasObject,
        objectFrame: cell.objectFrame,
        objectOrigin: cell.objectVisual?.origin ?? { x: 0.5360, y: 0.8585 },
        objectWidth: cell.objectVisual?.targetWidth ?? 70,
        objectFootprint: cell.objectFootprint ?? { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 },
        isBackdrop: cell.isBackdrop
      };
    }

    const isInsideBoard = gx >= 0 && gx < this.gridWidth && gy >= 0 && gy < this.gridHeight;
    const biome = BiomeManager.getBiome(this.currentRegionId);

    if (isInsideBoard) {
      const groundId = this.groundGrid[gy]?.[gx] ?? 0;
      const objectId = this.objectGrid[gy]?.[gx] ?? 0;

      const customGround = this.cellObjectFrames.get(`g_${gx}_${gy}`);
      const groundFrame = customGround ?? (this.tileFrameMapping[groundId] ?? 0);
      const groundOrigin = this.getTileOrigin(groundId);
      const groundWidth = this.getTileTargetWidth(groundId);

      let hasObject = false;
      let objectFrame: string | number | undefined;
      let objectOrigin: { x: number; y: number } | undefined;
      let objectWidth: number | undefined;
      let objectFootprint: { width: number; height: number; anchorOffsetX: number; anchorOffsetY: number } | undefined;

      if (objectId > 0) {
        hasObject = true;
        const customObj = this.cellObjectFrames.get(`o_${gx}_${gy}`);
        objectFrame = customObj ?? (this.tileFrameMapping[objectId] ?? 0);
        objectOrigin = this.getTileOrigin(objectId);
        objectWidth = this.getTileTargetWidth(objectId);
        objectFootprint = this.getStructureFootprint(objectId);
      }

      return {
        groundFrame,
        groundOrigin,
        groundWidth,
        hasObject,
        objectFrame,
        objectOrigin,
        objectWidth,
        objectFootprint,
        isBackdrop: false
      };
    } else {
      const backdrop = BiomeManager.getBackdropCell(gx, gy, this.gridWidth, this.gridHeight, biome);
      return {
        groundFrame: backdrop.groundFrame,
        groundOrigin: backdrop.groundVisual.origin ?? { x: 0.6165, y: 0.6420 },
        groundWidth: backdrop.groundVisual.targetWidth ?? 70,
        hasObject: backdrop.hasBarrier,
        objectFrame: backdrop.barrierFrame,
        objectOrigin: backdrop.barrierVisual?.origin ?? { x: 0.5360, y: 0.8585 },
        objectWidth: backdrop.barrierVisual?.targetWidth ?? 70,
        objectFootprint: { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 },
        isBackdrop: true
      };
    }
  }

  public updateFrustum(
    camera: Phaser.Cameras.Scene2D.Camera,
    _playerIsoX?: number,
    _playerIsoY?: number,
    force: boolean = false
  ) {
    if (!this.isStreamingEnabled) return;

    const camX = camera.scrollX;
    const camY = camera.scrollY;
    if (!force && Math.hypot(camX - this.lastCamScrollX, camY - this.lastCamScrollY) < 6) {
      return;
    }
    this.lastCamScrollX = camX;
    this.lastCamScrollY = camY;

    // Viewport bounds in world space computed directly from camera scroll and dimensions
    const viewW = (camera.width || 800) / (camera.zoom || 1);
    const viewH = (camera.height || 550) / (camera.zoom || 1);
    const minScreenX = camera.scrollX - this.frustumMarginX;
    const maxScreenX = camera.scrollX + viewW + this.frustumMarginX;
    const minScreenY = camera.scrollY - this.frustumMarginY;
    const maxScreenY = camera.scrollY + viewH + this.frustumMarginY;

    // Inverse isometric projection to find candidate grid bounding box
    const uMin = (minScreenX - this.originX) / (this.tileWidth / 2);
    const uMax = (maxScreenX - this.originX) / (this.tileWidth / 2);
    const vMin = (minScreenY - this.originY) / (this.tileHeight / 2);
    const vMax = (maxScreenY - this.originY) / (this.tileHeight / 2);

    const minGx = Math.floor((uMin + vMin) / 2) - 1;
    const maxGx = Math.ceil((uMax + vMax) / 2) + 1;
    const minGy = Math.floor((vMin - uMax) / 2) - 1;
    const maxGy = Math.ceil((vMax - uMin) / 2) + 1;

    const visibleKeys = new Set<string>();

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const screenPos = this.gridToScreen(gx, gy);
        if (screenPos.x >= minScreenX && screenPos.x <= maxScreenX &&
            screenPos.y >= minScreenY && screenPos.y <= maxScreenY) {
          const key = `${gx},${gy}`;
          visibleKeys.add(key);

          if (!this.activeTiles.has(key)) {
            const data = this.getCellVisualData(gx, gy);

            // 1. Ground Sprite
            const groundSprite = this.acquireSprite(
              this.groundPool,
              typeof data.groundFrame === 'number' ? 'tileset' : data.groundFrame,
              data.groundFrame
            );
            (groundSprite as any).isoX = gx;
            (groundSprite as any).isoY = gy;
            (groundSprite as any).isIso = true;
            this.configureTileSprite(
              groundSprite,
              data.groundFrame,
              screenPos,
              data.groundOrigin,
              data.groundWidth,
              gx + gy
            );

            // 2. Object / Barrier Sprite
            let objSprite: Phaser.GameObjects.Image | null = null;
            if (data.hasObject && data.objectFrame !== undefined) {
              const fp = data.objectFootprint ?? { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 };
              const anchorPos = this.gridToScreen(gx + fp.anchorOffsetX, gy + fp.anchorOffsetY);
              objSprite = this.acquireSprite(
                this.objectPool,
                typeof data.objectFrame === 'number' ? 'tileset' : data.objectFrame,
                data.objectFrame
              );
              (objSprite as any).isoX = gx;
              (objSprite as any).isoY = gy;
              (objSprite as any).isIso = true;
              const objDepth = 1000 + (gx + fp.width - 1 + gy + fp.height - 1) * 10 + 2;
              this.configureTileSprite(
                objSprite,
                data.objectFrame,
                anchorPos,
                data.objectOrigin ?? { x: 0.5, y: 0.8 },
                data.objectWidth ?? 70,
                objDepth
              );
            }

            this.activeTiles.set(key, {
              gx,
              gy,
              groundSprite,
              objectSprite: objSprite,
              isBackdrop: data.isBackdrop
            });
          }
        }
      }
    }

    // Despawn and recycle any tiles that left the frustum
    for (const [key, cell] of this.activeTiles.entries()) {
      if (!visibleKeys.has(key)) {
        this.recycleTileCell(cell);
        this.activeTiles.delete(key);
      }
    }
  }

  private recycleTileCell(cell: ActiveTileCell) {
    if (cell.groundSprite) {
      cell.groundSprite.setVisible(false);
      this.groundPool.push(cell.groundSprite);
    }
    if (cell.objectSprite) {
      cell.objectSprite.setVisible(false);
      cell.objectSprite.clearTint();
      cell.objectSprite.clearAlpha();
      this.objectPool.push(cell.objectSprite);
    }
  }

  public renderMap() {
    this.destroySprites();

    if (this.isStreamingEnabled || this.currentRealmId) {
      this.renderBuildingFacades();
      if (this.scene && this.scene.cameras && this.scene.cameras.main) {
        this.updateFrustum(this.scene.cameras.main, undefined, undefined, true);
      }
      return;
    }

    for (let y = 0; y < this.gridHeight; y++) {
      this.tileSprites[y] = [];
      this.objectSprites[y] = [];

      for (let x = 0; x < this.gridWidth; x++) {
        const groundId = this.groundGrid[y]?.[x] ?? 0;
        const objectId = this.objectGrid[y]?.[x] ?? 0;
        const screenPos = this.gridToScreen(x, y);

        // 1. Layer 0: Ground Terrain Sprite
        const customGround = this.cellObjectFrames.get(`g_${x}_${y}`);
        const groundFrameVal = customGround || (this.tileFrameMapping[groundId] ?? 0);
        const groundOrigin = this.getTileOrigin(groundId);
        const groundWidth = this.getTileTargetWidth(groundId);
        let groundSprite: Phaser.GameObjects.Image;

        if (typeof groundFrameVal === 'string') {
          groundSprite = this.scene.add.image(screenPos.x, screenPos.y, groundFrameVal);
          if (groundFrameVal.endsWith('_hd')) {
            groundSprite.setScale(groundWidth / groundSprite.width);
          }
          groundSprite.setOrigin(groundOrigin.x, groundOrigin.y);
        } else {
          groundSprite = this.scene.add.image(screenPos.x, screenPos.y, 'tileset', groundFrameVal);
          groundSprite.setScale(groundWidth / 352);
          groundSprite.setOrigin(groundOrigin.x, groundOrigin.y);
          groundSprite.setCrop(0, 0, 352, 245);
        }

        (groundSprite as any).isoX = x;
        (groundSprite as any).isoY = y;
        (groundSprite as any).isIso = true;
        (groundSprite as any).tileId = groundId;
        // Ground terrain is strictly base layer (depth 0..100) so it never covers standing characters or obstacles
        groundSprite.depth = (x + y);
        this.tileSprites[y][x] = groundSprite;

        // 2. Layer 1: Overlay Object / Structure Sprite (if present)
        if (objectId > 0) {
          const customObj = this.cellObjectFrames.get(`o_${x}_${y}`);
          const objFrameVal = customObj || (this.tileFrameMapping[objectId] ?? 0);
          const objOrigin = this.getTileOrigin(objectId);
          const objWidth = this.getTileTargetWidth(objectId);
          const footprint = this.getStructureFootprint(objectId);
          let objSprite: Phaser.GameObjects.Image;

          // Anchor visual position based on footprint offset
          const anchorPos = this.gridToScreen(x + footprint.anchorOffsetX, y + footprint.anchorOffsetY);

          if (typeof objFrameVal === 'string') {
            objSprite = this.scene.add.image(anchorPos.x, anchorPos.y, objFrameVal);
            if (objFrameVal.endsWith('_hd')) {
              objSprite.setScale(objWidth / objSprite.width);
            }
            objSprite.setOrigin(objOrigin.x, objOrigin.y);
          } else {
            objSprite = this.scene.add.image(anchorPos.x, anchorPos.y, 'tileset', objFrameVal);
            objSprite.setScale(objWidth / 352);
            objSprite.setOrigin(objOrigin.x, objOrigin.y);
            objSprite.setCrop(0, 0, 352, 245);
          }

          (objSprite as any).isoX = x;
          (objSprite as any).isoY = y;
          (objSprite as any).isIso = true;
          (objSprite as any).tileId = objectId;
          // Multi-tile front-most corner depth sorting in entity/object layer (1000+)
          objSprite.depth = 1000 + (x + footprint.width - 1 + y + footprint.height - 1) * 10 + 2;
          this.objectSprites[y][x] = objSprite;
        } else {
          this.objectSprites[y][x] = null;
        }
      }
    }

    // 3. Render Building Composite Facades
    this.renderBuildingFacades();
  }

  /**
   * Renders composite building facades and anchors them to the building clusters.
   */
  private renderBuildingFacades() {
    const villageBiome = BiomeManager.getBiome('village');
    const biome = BiomeManager.getBiome(this.currentRegionId);
    for (const b of this.activeBuildings) {
      const config = villageBiome.buildingVisuals[b.family] || biome.buildingVisuals[b.family];
      if (config && config.renderMode === 'composite' && config.compositeAssetKey) {
        // Anchor to center of building bounds
        const anchorGridX = b.bounds.minX + (b.bounds.width - 1) / 2;
        const anchorGridY = b.bounds.minY + (b.bounds.height - 1) / 2;
        const screenPos = this.gridToScreen(anchorGridX, anchorGridY);

        const sprite = this.scene.add.image(screenPos.x, screenPos.y, config.compositeAssetKey);
        if (config.compositeWidth) {
          sprite.setScale(config.compositeWidth / sprite.width);
        }
        if (config.compositeOrigin) {
          sprite.setOrigin(config.compositeOrigin.x, config.compositeOrigin.y);
        } else {
          sprite.setOrigin(0.5, 0.85);
        }
        // Front-most depth for the building cluster
        sprite.depth = 1000 + (b.bounds.maxX + b.bounds.maxY) * 10 + 2;
        this.buildingSprites.set(b.id, sprite);
      }
    }
  }

  /**
   * Checks if player position triggers dynamic interior cutaway on any building.
   */
  public checkBuildingCutaway(playerX: number, playerY: number) {
    for (const b of this.activeBuildings) {
      const isInside = b.interiorPositions.some(p => p.x === playerX && p.y === playerY);
      if (isInside !== b.isCutawayActive) {
        b.isCutawayActive = isInside;
        const sprite = this.buildingSprites.get(b.id);
        if (sprite && sprite.active) {
          this.scene.tweens.add({
            targets: sprite,
            alpha: isInside ? 0.15 : 1.0,
            duration: 220,
            ease: 'Power2'
          });
        }
      }
    }
  }

  // Converts 2D grid coordinates to screen pixel coordinates
  public gridToScreen(x: number, y: number): Phaser.Math.Vector2 {
    const screenX = this.originX + (x - y) * (this.tileWidth / 2);
    const screenY = this.originY + (x + y) * (this.tileHeight / 2);
    return new Phaser.Math.Vector2(screenX, screenY);
  }

  // Converts screen pixel coordinates to 2D grid coordinates
  public screenToGrid(worldX: number, worldY: number): Phaser.Math.Vector2 {
    const adjX = worldX - this.originX;
    const adjY = worldY - this.originY;

    const x = Math.floor((adjX / (this.tileWidth / 2) + adjY / (this.tileHeight / 2)) / 2);
    const y = Math.floor((adjY / (this.tileHeight / 2) - adjX / (this.tileWidth / 2)) / 2);

    return new Phaser.Math.Vector2(x, y);
  }

  public isValidGridPos(x: number, y: number): boolean {
    return x >= 0 && x < this.gridWidth && y >= 0 && y < this.gridHeight;
  }

  public getTile(x: number, y: number): TileMetadata | null {
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) {
      return {
        id: 9999,
        name: "Wilderness",
        walkable: false,
        occlusion: "SILHOUETTE",
        apCost: 99,
        elevation: 0
      };
    }
    const objectId = this.objectGrid[y]?.[x] ?? 0;
    const groundId = this.groundGrid[y]?.[x] ?? 0;
    const activeTileId = objectId > 0 ? objectId : groundId;
    return TILE_METADATA[activeTileId] || null;
  }

  public getTileApCost(x: number, y: number): number {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      const cell = this.realmManager.resolveCellAt(x, y);
      return cell.apCost;
    }
    if (this.parsedSegment && this.parsedSegment.traversalGrid[y]?.[x]) {
      return this.parsedSegment.traversalGrid[y][x].apCost;
    }
    const tile = this.getTile(x, y);
    return tile?.apCost ?? 1;
  }

  public isWalkable(x: number, y: number): boolean {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      const cell = this.realmManager.resolveCellAt(x, y);
      return cell.walkable;
    }
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) return false;

    // 1. Prefer parsed segment traversal grid if available
    if (this.parsedSegment && this.parsedSegment.traversalGrid[y]?.[x]) {
      return this.parsedSegment.traversalGrid[y][x].walkable;
    }

    // 2. Legacy check: direct ground terrain walkability
    const groundId = this.groundGrid[y]?.[x] ?? 0;
    const groundMeta = TILE_METADATA[groundId];
    if (groundMeta && !groundMeta.walkable) return false;

    // 2. Check direct object walkability and multi-tile structure footprints
    for (let sy = 0; sy < this.gridHeight; sy++) {
      for (let sx = 0; sx < this.gridWidth; sx++) {
        const objId = this.objectGrid[sy]?.[sx] ?? 0;
        if (objId > 0) {
          const fp = this.getStructureFootprint(objId);
          if (x >= sx && x < sx + fp.width && y >= sy && y < sy + fp.height) {
            const objMeta = TILE_METADATA[objId];
            if (objMeta && !objMeta.walkable) return false;
          }
        }
      }
    }

    return true;
  }

  // Update dynamic depth and apply stencil/silhouette occlusion effects
  public updateOcclusions(playerIsoX: number, playerIsoY: number) {
    if (this.isStreamingEnabled) {
      for (const cell of this.activeTiles.values()) {
        const sprite = cell.objectSprite;
        if (!sprite || !sprite.active) continue;

        sprite.clearAlpha();
        sprite.clearTint();

        const x = cell.gx;
        const y = cell.gy;

        // Only structures within 3 tiles can occlude
        if (Math.abs(playerIsoX - x) > 3 || Math.abs(playerIsoY - y) > 3) continue;

        const meta = this.getTile(x, y);
        const occlusionType = meta?.occlusion ?? (cell.isBackdrop ? 'SILHOUETTE' : null);
        if (!occlusionType) continue;

        const isBehind = (playerIsoX <= x && playerIsoY <= y && (playerIsoX + playerIsoY >= x + y - 2));
        if (isBehind) {
          if (occlusionType === 'SILHOUETTE') {
            sprite.setAlpha(0.35);
            sprite.setTint(0x7dd3fc);
          } else if (occlusionType === 'KNOCKOUT') {
            sprite.setAlpha(0.2);
            sprite.setTint(0xc084fc);
          }
        }
      }
      return;
    }

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const sprite = this.objectSprites[y]?.[x] || this.tileSprites[y]?.[x];
        const meta = this.getTile(x, y);
        if (!meta || !sprite) continue;

        // Reset overlays/tints
        sprite.clearAlpha();
        sprite.clearTint();

        const objId = this.objectGrid[y]?.[x] ?? 0;
        const fp = objId > 0 ? this.getStructureFootprint(objId) : { width: 1, height: 1, anchorOffsetX: 0, anchorOffsetY: 0 };

        // Check if player is behind this structure's footprint
        const isBehind = (playerIsoX <= x + fp.width - 1 && playerIsoY <= y + fp.height - 1 && 
                         (playerIsoX + playerIsoY >= x + y - 2));

        // Apply SILHOUETTE occlusion
        if (meta.occlusion === 'SILHOUETTE' && isBehind) {
          sprite.setAlpha(0.35);
          sprite.setTint(0x7dd3fc);
        }

        // Apply KNOCKOUT occlusion
        if (meta.occlusion === 'KNOCKOUT' && isBehind) {
          sprite.setAlpha(0.2);
          sprite.setTint(0xc084fc);
        }
      }
    }
  }

  public getWidth() { return this.gridWidth; }
  public getHeight() { return this.gridHeight; }

  /**
   * BFS Pathfinding: finds the shortest path of coordinates to a target.
   * Returns an array of Phaser.Math.Vector2 representing steps, or null if unreachable.
   */
  public findPath(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    gateLocked: boolean,
    gatePosY: number
  ): Phaser.Math.Vector2[] | null {
    if (startX === endX && startY === endY) return [];

    // Goal tile must be walkable
    if (!this.isWalkable(endX, endY)) return null;

    const queue: { x: number; y: number; path: Phaser.Math.Vector2[] }[] = [];
    const visited = new Set<string>();

    queue.push({ x: startX, y: startY, path: [] });
    visited.add(`${startX},${startY}`);

    while (queue.length > 0) {
      const { x, y, path } = queue.shift()!;

      if (x === endX && y === endY) {
        return path;
      }

      // Check adjacent orthogonal directions (N, E, S, W)
      const neighbors = [
        { x: x, y: y - 1 },
        { x: x + 1, y: y },
        { x: x, y: y + 1 },
        { x: x - 1, y: y }
      ];

      for (const n of neighbors) {
        if (n.x < 0 || n.x >= this.gridWidth || n.y < 0 || n.y >= this.gridHeight) continue;

        const key = `${n.x},${n.y}`;
        if (visited.has(key)) continue;

        // Collision check
        if (!this.isWalkable(n.x, n.y)) continue;

        // Forest gate boundary check
        if (gateLocked && n.y >= gatePosY) continue;

        visited.add(key);
        const newPath = [...path, new Phaser.Math.Vector2(n.x, n.y)];
        queue.push({ x: n.x, y: n.y, path: newPath });
      }
    }

    return null; // Unreachable
  }

  // --- MAP EDITOR HELPER METHODS ---

  public setTileId(x: number, y: number, tileId: number): boolean {
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) return false;

    console.log(`🗺️ [IsometricMap] setTileId: [${x}, ${y}] -> tileId ${tileId}`);

    if (tileId === 0) {
      // Eraser / Clear: remove object overlay, keep ground
      this.objectGrid[y][x] = 0;
      this.mapGrid[y][x] = this.groundGrid[y][x];
    } else if (this.isObjectTile(tileId)) {
      // Place object overlay on top of existing ground
      this.objectGrid[y][x] = tileId;
      this.mapGrid[y][x] = tileId;
    } else {
      // Place ground terrain underneath existing object
      this.groundGrid[y][x] = tileId;
      if (this.objectGrid[y][x] === 0) {
        this.mapGrid[y][x] = tileId;
      }
    }

    this.updateTileSprite(x, y);
    return true;
  }

  public updateTileSprite(x: number, y: number) {
    if (!this.tileSprites[y]) return;

    const groundId = this.groundGrid[y][x] ?? 0;
    const objectId = this.objectGrid[y][x] ?? 0;
    const screenPos = this.gridToScreen(x, y);

    // Destroy old ground sprite
    if (this.tileSprites[y][x]) {
      this.tileSprites[y][x].destroy();
    }
    // Destroy old object sprite
    if (this.objectSprites[y][x]) {
      this.objectSprites[y][x]!.destroy();
      this.objectSprites[y][x] = null;
    }

    // 1. Re-render Ground Sprite
    const groundFrameVal = this.tileFrameMapping[groundId] ?? 0;
    const groundOrigin = this.getTileOrigin(groundId);
    let newGroundSprite: Phaser.GameObjects.Image;

    if (typeof groundFrameVal === 'string') {
      newGroundSprite = this.scene.add.image(screenPos.x, screenPos.y, groundFrameVal);
      if (groundFrameVal.endsWith('_hd')) {
        newGroundSprite.setScale(64 / newGroundSprite.width);
      }
      newGroundSprite.setOrigin(groundOrigin.x, groundOrigin.y);
    } else {
      newGroundSprite = this.scene.add.image(screenPos.x, screenPos.y, 'tileset', groundFrameVal);
      newGroundSprite.setScale(64 / 352);
      newGroundSprite.setOrigin(groundOrigin.x, groundOrigin.y);
      newGroundSprite.setCrop(0, 0, 352, 245);
    }

    (newGroundSprite as any).isoX = x;
    (newGroundSprite as any).isoY = y;
    (newGroundSprite as any).isIso = true;
    (newGroundSprite as any).tileId = groundId;
    newGroundSprite.depth = (x + y);
    this.tileSprites[y][x] = newGroundSprite;

    // 2. Re-render Object Sprite (if object exists)
    if (objectId > 0) {
      const objFrameVal = this.tileFrameMapping[objectId] ?? 0;
      const objOrigin = this.getTileOrigin(objectId);
      const fp = this.getStructureFootprint(objectId);
      const objWidth = this.getTileTargetWidth(objectId);
      const anchorPos = this.gridToScreen(x + fp.anchorOffsetX, y + fp.anchorOffsetY);
      let newObjSprite: Phaser.GameObjects.Image;

      if (typeof objFrameVal === 'string') {
        newObjSprite = this.scene.add.image(anchorPos.x, anchorPos.y, objFrameVal);
        if (objFrameVal.endsWith('_hd')) {
          newObjSprite.setScale(objWidth / newObjSprite.width);
        }
        newObjSprite.setOrigin(objOrigin.x, objOrigin.y);
      } else {
        newObjSprite = this.scene.add.image(anchorPos.x, anchorPos.y, 'tileset', objFrameVal);
        newObjSprite.setScale(objWidth / 352);
        newObjSprite.setOrigin(objOrigin.x, objOrigin.y);
        newObjSprite.setCrop(0, 0, 352, 245);
      }

      (newObjSprite as any).isoX = x;
      (newObjSprite as any).isoY = y;
      (newObjSprite as any).isIso = true;
      (newObjSprite as any).tileId = objectId;
      newObjSprite.depth = 1000 + (x + fp.width - 1 + y + fp.height - 1) * 10 + 2;
      this.objectSprites[y][x] = newObjSprite;
    }

    console.log(`🖼️ [IsometricMap] updateTileSprite: [${x}, ${y}] ground:${groundId} object:${objectId}`);
  }

  public getMapGrid(): number[][] {
    return this.mapGrid;
  }

  public getCustomMetadata(tileId: number): TileMetadata | null {
    return this.customMetadataMap[tileId] || null;
  }

  public updateTileMetadata(tileId: number, metadataPartial: Partial<TileMetadata>) {
    if (!this.customMetadataMap[tileId]) {
      this.customMetadataMap[tileId] = { id: tileId, name: `tile_${tileId}`, walkable: true, occlusion: null };
    }
    this.customMetadataMap[tileId] = {
      ...this.customMetadataMap[tileId],
      ...metadataPartial
    };
  }

  public getEntities(): MapEntityData[] {
    return this.entities;
  }

  public setEntities(entities: MapEntityData[]) {
    this.entities = entities;
  }

  public addEntity(entity: MapEntityData) {
    // Replace any entity at exact same location
    this.entities = this.entities.filter(e => !(e.x === entity.x && e.y === entity.y));
    this.entities.push(entity);
  }

  public removeEntity(x: number, y: number) {
    this.entities = this.entities.filter(e => !(e.x === x && e.y === y));
  }

  public clearMap(fillTileId: number = 0) {
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        this.setTileId(x, y, fillTileId);
      }
    }
    this.entities = [];
  }

  public destroySprites() {
    // 1. Clean up active streaming tiles
    for (const cell of this.activeTiles.values()) {
      if (cell.groundSprite && cell.groundSprite.active) cell.groundSprite.destroy();
      if (cell.objectSprite && cell.objectSprite.active) cell.objectSprite.destroy();
    }
    this.activeTiles.clear();

    // 2. Clean up pooled sprites
    for (const s of this.groundPool) {
      if (s && s.active) s.destroy();
    }
    this.groundPool = [];
    for (const s of this.objectPool) {
      if (s && s.active) s.destroy();
    }
    this.objectPool = [];

    // 3. Clean up legacy fixed-grid tileSprites & objectSprites
    for (let y = 0; y < this.gridHeight; y++) {
      if (this.tileSprites && this.tileSprites[y]) {
        for (let x = 0; x < this.gridWidth; x++) {
          if (this.tileSprites[y][x]) {
            this.tileSprites[y][x].destroy();
          }
        }
      }
      if (this.objectSprites && this.objectSprites[y]) {
        for (let x = 0; x < this.gridWidth; x++) {
          if (this.objectSprites[y][x]) {
            this.objectSprites[y][x]!.destroy();
          }
        }
      }
    }
    this.tileSprites = [];
    this.objectSprites = [];

    // 4. Clean up building composite sprites
    this.buildingSprites.forEach(sprite => {
      if (sprite && sprite.active) sprite.destroy();
    });
    this.buildingSprites.clear();
    this.cellObjectFrames.clear();

    this.lastCamScrollX = -999999;
    this.lastCamScrollY = -999999;
  }

  public exportMapData(name: string = "dark_woods_custom_map"): MapData {
    return {
      name,
      gridWidth: this.gridWidth,
      gridHeight: this.gridHeight,
      tileWidth: this.tileWidth,
      tileHeight: this.tileHeight,
      mapGrid: JSON.parse(JSON.stringify(this.mapGrid)),
      customMetadata: JSON.parse(JSON.stringify(this.customMetadataMap)),
      entities: JSON.parse(JSON.stringify(this.entities))
    };
  }

  public loadMapData(mapData: MapData) {
    this.destroySprites();
    this.gridWidth = mapData.gridWidth;
    this.gridHeight = mapData.gridHeight;
    this.tileWidth = mapData.tileWidth || 64;
    this.tileHeight = mapData.tileHeight || 32;
    this.mapGrid = JSON.parse(JSON.stringify(mapData.mapGrid));
    if (mapData.customMetadata) {
      this.customMetadataMap = JSON.parse(JSON.stringify(mapData.customMetadata));
    }
    if (mapData.entities) {
      this.entities = JSON.parse(JSON.stringify(mapData.entities));
    }
    this.renderMap();
  }
}

