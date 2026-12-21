import Phaser from 'phaser';
import { BiomeRegistry } from './BiomeManager';
import { BoardSegmentParser, BuildingInstance, ParsedSegment } from './BoardSegmentParser';
import { GridProjection, ScreenPoint, UNIT_FOOTPRINT } from './projections/GridProjection';
import { RealmManager, RealmPortal } from './RealmManager';
import { SemanticTileRegistry } from './SemanticTileRegistry';
import { ActiveTileCell, MapData, MapEntityData, StructureFootprint, TileMetadata } from './types';

export interface GridMapConfig {
  scene: Phaser.Scene;
  projection: GridProjection;
  gridWidth: number;
  gridHeight: number;
  biomes: BiomeRegistry;
  semantics: SemanticTileRegistry;
  realmManager: RealmManager;
  tilesetKey?: string;
  /** Source frame width for numeric spritesheet frames (e.g. 352 for iso spritesheet, 48 for 2D grid). */
  spritesheetFrameWidth?: number;
  /** Optional crop height applied to numeric spritesheet frames. */
  spritesheetCropHeight?: number;
  /** How single-image textures scale: 'width' (proportional by targetWidth) or 'tile-fit' (fit projection tileWidth/tileHeight). */
  spriteScaleMode?: 'width' | 'tile-fit';
  tileMetadata?: Record<number, TileMetadata>;
  tileFrameMapping?: Record<number, number | string>;
  defaultTileOrigins?: Record<number, { x: number; y: number }>;
  defaultTileWidths?: Record<number, number>;
  structureFootprints?: Record<number, StructureFootprint>;
  objectTileIds?: number[];
  regionSegmentMap?: Record<string, string>;
  defaultRegionId?: string;
  initialRealmId?: string | null;
  alignmentStorageKey?: string;
  frustumMarginX?: number;
  frustumMarginY?: number;
}

/**
 * Projection-agnostic Phaser tilemap engine.
 * Supports Isometric 2.5D and Orthographic 2D grids via an injected GridProjection,
 * sharing frustum streaming, zero-GC sprite pooling, building cutaway (composite & modular),
 * BFS pathfinding, occlusion updates, and editor tooling across all hosted games.
 */
export class GridMap {
  private scene: Phaser.Scene;
  private projection: GridProjection;
  private biomes: BiomeRegistry;
  private semantics: SemanticTileRegistry;
  private realmManager: RealmManager;

  private gridWidth: number;
  private gridHeight: number;
  private tilesetKey: string;
  private spritesheetFrameWidth: number;
  private spritesheetCropHeight?: number;
  private spriteScaleMode: 'width' | 'tile-fit';

  // 2-Layer Map Architecture: Ground Terrain + Overlay Objects/Structures
  private mapGrid: number[][] = [];
  private groundGrid: number[][] = [];
  private objectGrid: number[][] = [];

  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private objectSprites: (Phaser.GameObjects.Image | null)[][] = [];

  private baseTileMetadata: Record<number, TileMetadata>;
  private customMetadataMap: Record<number, TileMetadata>;
  private tileFrameMapping: Record<number, number | string>;
  private defaultTileOrigins: Record<number, { x: number; y: number }>;
  private defaultTileWidths: Record<number, number>;
  private tileOriginMapping: Record<number, { x: number; y: number }>;
  private tileTargetWidthMapping: Record<number, number>;
  private structureFootprints: Record<number, StructureFootprint>;
  private objectTileIds: Set<number>;
  private regionSegmentMap: Record<string, string>;
  private alignmentStorageKey?: string;

  private entities: MapEntityData[] = [];

  // Building Cutaway State (supports both composite single-sprite and modular per-cell facades)
  private activeBuildings: BuildingInstance[] = [];
  private buildingSprites: Map<string, Phaser.GameObjects.Image[]> = new Map();
  private cellObjectFrames: Map<string, string | number> = new Map();
  private parsedSegment?: ParsedSegment;

  // Frustum Streaming & Sprite Pooling State
  private isStreamingEnabled: boolean = true;
  private activeTiles: Map<string, ActiveTileCell> = new Map();
  private groundPool: Phaser.GameObjects.Image[] = [];
  private objectPool: Phaser.GameObjects.Image[] = [];
  private lastCamScrollX: number = -999999;
  private lastCamScrollY: number = -999999;
  private frustumMarginX: number;
  private frustumMarginY: number;

  private currentRegionId: string;
  private currentRealmId: string | null = null;
  private localCellStates: Map<string, string> = new Map();

  private guideGraphics?: Phaser.GameObjects.Graphics;
  private activeGuideTileId: number | null = null;

  constructor(config: GridMapConfig) {
    this.scene = config.scene;
    this.projection = config.projection;
    this.biomes = config.biomes;
    this.semantics = config.semantics;
    this.realmManager = config.realmManager;

    this.gridWidth = config.gridWidth;
    this.gridHeight = config.gridHeight;
    this.tilesetKey = config.tilesetKey ?? 'tileset';
    this.spritesheetFrameWidth = config.spritesheetFrameWidth ?? config.projection.tileWidth;
    this.spritesheetCropHeight = config.spritesheetCropHeight;
    this.spriteScaleMode = config.spriteScaleMode ?? 'width';

    this.baseTileMetadata = config.tileMetadata ? JSON.parse(JSON.stringify(config.tileMetadata)) : {};
    this.customMetadataMap = JSON.parse(JSON.stringify(this.baseTileMetadata));
    this.tileFrameMapping = { ...(config.tileFrameMapping ?? {}) };
    this.defaultTileOrigins = { ...(config.defaultTileOrigins ?? {}) };
    this.defaultTileWidths = { ...(config.defaultTileWidths ?? {}) };
    this.tileOriginMapping = { ...this.defaultTileOrigins };
    this.tileTargetWidthMapping = { ...this.defaultTileWidths };
    this.structureFootprints = { ...(config.structureFootprints ?? {}) };
    this.objectTileIds = new Set(config.objectTileIds ?? []);
    this.regionSegmentMap = { ...(config.regionSegmentMap ?? {}) };
    this.alignmentStorageKey = config.alignmentStorageKey;
    this.frustumMarginX = config.frustumMarginX ?? 220;
    this.frustumMarginY = config.frustumMarginY ?? 260;
    this.currentRegionId = config.defaultRegionId ?? Object.keys(this.regionSegmentMap)[0] ?? 'default';

    this.loadSavedAlignments();

    if (config.initialRealmId) {
      this.loadRealm(config.initialRealmId);
    } else if (this.regionSegmentMap[this.currentRegionId]) {
      this.loadRegion(this.currentRegionId);
    }
  }

  public getProjection(): GridProjection {
    return this.projection;
  }

  public getBiomeRegistry(): BiomeRegistry {
    return this.biomes;
  }

  public getSemanticRegistry(): SemanticTileRegistry {
    return this.semantics;
  }

  public getRealmManager(): RealmManager {
    return this.realmManager;
  }

  public isObjectTile(tileId: number): boolean {
    return this.objectTileIds.has(tileId);
  }

  public getCurrentRegionId(): string {
    return this.currentRegionId;
  }

  public getCurrentRealmId(): string | null {
    return this.currentRealmId;
  }

  public getPortalAt(gx: number, gy: number): RealmPortal | undefined {
    return this.realmManager.getPortalAt(gx, gy);
  }

  public getPlayerSpawn(): { x: number; y: number } | undefined {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      return this.realmManager.getPlayerSpawn();
    }
    const entitySpawn = this.entities.find(e => e.type === 'PLAYER_SPAWN');
    return entitySpawn ? { x: entitySpawn.x, y: entitySpawn.y } : undefined;
  }

  /**
   * Sets a persistent runtime visual state (e.g. 'open' | 'closed') for cell (gx, gy)
   * and immediately refreshes its rendered sprite if visible.
   */
  public setCellState(gx: number, gy: number, state: string, refresh: boolean = true) {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      this.realmManager.setCellState(gx, gy, state, this.currentRealmId);
    } else {
      this.localCellStates.set(`${this.currentRegionId}:${gx},${gy}`, state);
    }
    if (refresh) {
      this.refreshCell(gx, gy);
    }
  }

  public getCellState(gx: number, gy: number): string | undefined {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      return this.realmManager.getCellState(gx, gy, this.currentRealmId);
    }
    return this.localCellStates.get(`${this.currentRegionId}:${gx},${gy}`);
  }

  /**
   * Re-renders a single cell in place (works in both streaming frustum mode and fixed-grid mode).
   */
  public refreshCell(gx: number, gy: number) {
    if (this.isStreamingEnabled) {
      const key = `${gx},${gy}`;
      const existing = this.activeTiles.get(key);
      if (existing) {
        this.recycleTileCell(existing);
        this.activeTiles.delete(key);
      }
      if (this.scene?.cameras?.main) {
        this.updateFrustum(this.scene.cameras.main, undefined, undefined, true);
      }
      return;
    }
    this.updateTileSprite(gx, gy);
  }

  public getStructureFootprint(tileId: number): StructureFootprint {
    return this.structureFootprints[tileId] || UNIT_FOOTPRINT;
  }

  // =========================================================================
  // Realm & Region Loading
  // =========================================================================

  public loadRealm(realmId: string) {
    this.currentRealmId = realmId;
    this.entities = [];
    this.destroySprites();

    this.realmManager.loadRealm(realmId);
    const bounds = this.realmManager.getWorldBounds();
    this.gridWidth = Math.max(bounds.maxX + 1, this.gridWidth);
    this.gridHeight = Math.max(bounds.maxY + 1, this.gridHeight);
    this.activeBuildings = this.realmManager.getAllBuildings();
    this.entities = this.realmManager.getAllEntities();

    this.renderMap();
  }

  public loadRegion(regionId: string) {
    this.currentRealmId = null;
    this.currentRegionId = regionId;
    this.entities = [];
    this.destroySprites();

    const rawText = this.regionSegmentMap[regionId] ?? this.realmManager.getSegmentText(regionId);
    if (rawText) {
      const parsed = BoardSegmentParser.parse(rawText, {
        biomes: this.biomes,
        semantics: this.semantics,
        defaultBiomeId: regionId
      });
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

  // =========================================================================
  // Tile Calibration & Alignment Helpers
  // =========================================================================

  private loadSavedAlignments() {
    if (!this.alignmentStorageKey) return;
    try {
      const saved = localStorage.getItem(this.alignmentStorageKey);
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
    return this.tileOriginMapping[tileId] || (this.projection.type === 'orthographic' ? { x: 0.5, y: 0.5 } : { x: 0.5, y: 0.401 });
  }

  public setTileOrigin(tileId: number, origin: { x: number; y: number }, saveToStorage: boolean = true) {
    this.tileOriginMapping[tileId] = { x: origin.x, y: origin.y };

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if (this.groundGrid[y]?.[x] === tileId && this.tileSprites[y]?.[x]) {
          this.tileSprites[y][x].setOrigin(origin.x, origin.y);
        }
        if (this.objectGrid[y]?.[x] === tileId && this.objectSprites[y]?.[x]) {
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
    return this.tileTargetWidthMapping[tileId] || this.projection.tileWidth;
  }

  public setTileTargetWidth(tileId: number, width: number, saveToStorage: boolean = true) {
    this.tileTargetWidthMapping[tileId] = width;

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if (this.groundGrid[y]?.[x] === tileId && this.tileSprites[y]?.[x]) {
          this.applySpriteScale(this.tileSprites[y][x], this.tileFrameMapping[tileId], width);
        }
        if (this.objectGrid[y]?.[x] === tileId && this.objectSprites[y]?.[x]) {
          this.applySpriteScale(this.objectSprites[y][x]!, this.tileFrameMapping[tileId], width);
        }
      }
    }

    if (saveToStorage) {
      this.saveAlignmentsToStorage();
    }
  }

  public resetTileOrigin(tileId: number) {
    const def = this.defaultTileOrigins[tileId] || { x: 0.5, y: 0.401 };
    const defW = this.defaultTileWidths[tileId] || this.projection.tileWidth;
    this.setTileOrigin(tileId, def, false);
    this.setTileTargetWidth(tileId, defW, true);
  }

  public resetAllTileOrigins() {
    this.tileOriginMapping = { ...this.defaultTileOrigins };
    this.tileTargetWidthMapping = { ...this.defaultTileWidths };
    this.saveAlignmentsToStorage();
    this.renderMap();
  }

  public saveAlignmentsToStorage() {
    if (!this.alignmentStorageKey) return;
    try {
      localStorage.setItem(
        this.alignmentStorageKey,
        JSON.stringify({
          origins: this.tileOriginMapping,
          widths: this.tileTargetWidthMapping
        })
      );
    } catch (e) {
      console.warn('Failed to save tile alignments:', e);
    }
  }

  public getTileFrameValue(tileId: number): string | number {
    return this.tileFrameMapping[tileId] ?? 0;
  }

  public renderAlignmentGuide(tileId: number | null) {
    this.activeGuideTileId = tileId;
    if (!this.guideGraphics) {
      this.guideGraphics = this.scene.add.graphics();
      this.guideGraphics.setDepth(10005);
    }
    this.guideGraphics.clear();

    if (tileId === null || tileId === undefined) return;

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const isMatch =
          this.groundGrid[y]?.[x] === tileId || this.objectGrid[y]?.[x] === tileId;
        if (!isMatch) continue;

        const isObj = this.objectGrid[y]?.[x] === tileId;
        const fp = isObj ? this.getStructureFootprint(tileId) : UNIT_FOOTPRINT;
        const anchorPos = this.gridToScreen(x + fp.anchorOffsetX, y + fp.anchorOffsetY);
        const poly = this.projection.getCellPolygon(x, y, fp);

        this.guideGraphics.lineStyle(2.5, 0x00f3ff, 0.9);
        this.guideGraphics.fillStyle(0x00f3ff, 0.14);
        GridMap.strokeAndFillPolygon(this.guideGraphics, poly, true, true);

        if (fp.width > 1 || fp.height > 1) {
          this.guideGraphics.lineStyle(1, 0x00f3ff, 0.4);
          for (let subY = 0; subY < fp.height; subY++) {
            for (let subX = 0; subX < fp.width; subX++) {
              const subPoly = this.projection.getCellPolygon(x + subX, y + subY, UNIT_FOOTPRINT);
              GridMap.strokeAndFillPolygon(this.guideGraphics, subPoly, false, true);
            }
          }
        }

        this.guideGraphics.lineStyle(1.5, 0xff0055, 0.9);
        this.guideGraphics.strokeLineShape(new Phaser.Geom.Line(anchorPos.x - 8, anchorPos.y, anchorPos.x + 8, anchorPos.y));
        this.guideGraphics.strokeLineShape(new Phaser.Geom.Line(anchorPos.x, anchorPos.y - 6, anchorPos.x, anchorPos.y + 6));
      }
    }
  }

  public static strokeAndFillPolygon(
    graphics: Phaser.GameObjects.Graphics,
    points: ScreenPoint[],
    fill: boolean = true,
    stroke: boolean = true
  ) {
    if (points.length === 0) return;
    graphics.beginPath();
    graphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      graphics.lineTo(points[i].x, points[i].y);
    }
    graphics.closePath();
    if (fill) graphics.fillPath();
    if (stroke) graphics.strokePath();
  }

  // =========================================================================
  // Frustum Streaming & Zero-GC Sprite Pooling
  // =========================================================================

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

  private applySpriteScale(sprite: Phaser.GameObjects.Image, frameVal: string | number | undefined, targetWidth: number) {
    if (typeof frameVal === 'string') {
      sprite.setCrop();
      const w = sprite.width > 0 ? sprite.width : this.projection.tileWidth;
      if (this.spriteScaleMode === 'tile-fit') {
        sprite.setDisplaySize(targetWidth, (targetWidth / this.projection.tileWidth) * this.projection.tileHeight);
      } else if (frameVal.endsWith('_hd')) {
        sprite.setScale(targetWidth / w);
      } else {
        sprite.setScale(targetWidth / w);
      }
    } else {
      sprite.setScale(targetWidth / this.spritesheetFrameWidth);
      if (this.spritesheetCropHeight !== undefined) {
        sprite.setCrop(0, 0, this.spritesheetFrameWidth, this.spritesheetCropHeight);
      } else {
        sprite.setCrop();
      }
    }
  }

  private configureTileSprite(
    sprite: Phaser.GameObjects.Image,
    frameVal: string | number,
    screenPos: ScreenPoint,
    origin: { x: number; y: number },
    targetWidth: number,
    depth: number
  ) {
    sprite.setPosition(screenPos.x, screenPos.y);
    sprite.setOrigin(origin.x, origin.y);
    sprite.depth = depth;
    this.applySpriteScale(sprite, frameVal, targetWidth);
  }

  public getCellVisualData(gx: number, gy: number): {
    groundFrame: string | number;
    groundOrigin: { x: number; y: number };
    groundWidth: number;
    hasObject: boolean;
    objectFrame?: string | number;
    objectOrigin?: { x: number; y: number };
    objectWidth?: number;
    objectFootprint?: StructureFootprint;
    isBackdrop: boolean;
  } {
    const defaultOrigin = this.projection.type === 'orthographic' ? { x: 0.5, y: 0.5 } : { x: 0.6165, y: 0.6420 };
    const defaultObjOrigin = this.projection.type === 'orthographic' ? { x: 0.5, y: 0.5 } : { x: 0.5360, y: 0.8585 };
    const defaultWidth = this.projection.type === 'orthographic' ? this.projection.tileWidth : 70;

    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      const cell = this.realmManager.resolveCellAt(gx, gy);
      return {
        groundFrame: cell.groundFrame,
        groundOrigin: cell.groundVisual.origin ?? defaultOrigin,
        groundWidth: cell.groundVisual.targetWidth ?? defaultWidth,
        hasObject: cell.hasObject,
        objectFrame: cell.objectFrame,
        objectOrigin: cell.objectVisual?.origin ?? defaultObjOrigin,
        objectWidth: cell.objectVisual?.targetWidth ?? defaultWidth,
        objectFootprint: cell.objectFootprint ?? UNIT_FOOTPRINT,
        isBackdrop: cell.isBackdrop
      };
    }

    const isInsideBoard = gx >= 0 && gx < this.gridWidth && gy >= 0 && gy < this.gridHeight;
    const biome = this.biomes.getBiome(this.currentRegionId);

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
      let objectFootprint: StructureFootprint | undefined;

      if (objectId > 0) {
        hasObject = true;
        const customObj = this.cellObjectFrames.get(`o_${gx}_${gy}`);
        const baseFrame = customObj ?? (this.tileFrameMapping[objectId] ?? 0);
        const state = this.getCellState(gx, gy);
        if (state) {
          const resolved = this.biomes.resolveTileVisualForState(this.currentRegionId, baseFrame, state);
          objectFrame = resolved.frame;
          objectOrigin = resolved.origin ?? this.getTileOrigin(objectId);
          objectWidth = resolved.targetWidth ?? this.getTileTargetWidth(objectId);
        } else {
          objectFrame = baseFrame;
          objectOrigin = this.getTileOrigin(objectId);
          objectWidth = this.getTileTargetWidth(objectId);
        }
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
    }

    const backdrop = this.biomes.getBackdropCell(gx, gy, this.gridWidth, this.gridHeight, biome);
    return {
      groundFrame: backdrop.groundFrame,
      groundOrigin: backdrop.groundVisual.origin ?? defaultOrigin,
      groundWidth: backdrop.groundVisual.targetWidth ?? defaultWidth,
      hasObject: backdrop.hasBarrier,
      objectFrame: backdrop.barrierFrame,
      objectOrigin: backdrop.barrierVisual?.origin ?? defaultObjOrigin,
      objectWidth: backdrop.barrierVisual?.targetWidth ?? defaultWidth,
      objectFootprint: UNIT_FOOTPRINT,
      isBackdrop: true
    };
  }

  public updateFrustum(
    camera: Phaser.Cameras.Scene2D.Camera,
    _playerX?: number,
    _playerY?: number,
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

    const viewW = (camera.width || 800) / (camera.zoom || 1);
    const viewH = (camera.height || 550) / (camera.zoom || 1);
    const minScreenX = camera.scrollX - this.frustumMarginX;
    const maxScreenX = camera.scrollX + viewW + this.frustumMarginX;
    const minScreenY = camera.scrollY - this.frustumMarginY;
    const maxScreenY = camera.scrollY + viewH + this.frustumMarginY;

    const { minGx, maxGx, minGy, maxGy } = this.projection.getVisibleGridBounds(
      minScreenX,
      maxScreenX,
      minScreenY,
      maxScreenY
    );

    const visibleKeys = new Set<string>();

    for (let gy = minGy; gy <= maxGy; gy++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const screenPos = this.projection.gridToScreen(gx, gy);
        if (
          screenPos.x >= minScreenX &&
          screenPos.x <= maxScreenX &&
          screenPos.y >= minScreenY &&
          screenPos.y <= maxScreenY
        ) {
          const key = `${gx},${gy}`;
          visibleKeys.add(key);

          if (!this.activeTiles.has(key)) {
            const data = this.getCellVisualData(gx, gy);

            const groundSprite = this.acquireSprite(
              this.groundPool,
              typeof data.groundFrame === 'number' ? this.tilesetKey : data.groundFrame,
              data.groundFrame
            );
            this.configureTileSprite(
              groundSprite,
              data.groundFrame,
              screenPos,
              data.groundOrigin,
              data.groundWidth,
              this.projection.getGroundDepth(gx, gy)
            );

            let objSprite: Phaser.GameObjects.Image | null = null;
            if (data.hasObject && data.objectFrame !== undefined) {
              const fp = data.objectFootprint ?? UNIT_FOOTPRINT;
              const anchorPos = this.projection.gridToScreen(gx + fp.anchorOffsetX, gy + fp.anchorOffsetY);
              objSprite = this.acquireSprite(
                this.objectPool,
                typeof data.objectFrame === 'number' ? this.tilesetKey : data.objectFrame,
                data.objectFrame
              );
              this.configureTileSprite(
                objSprite,
                data.objectFrame,
                anchorPos,
                data.objectOrigin ?? { x: 0.5, y: 0.5 },
                data.objectWidth ?? this.projection.tileWidth,
                this.projection.getObjectDepth(gx, gy, fp)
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
      if (this.scene?.cameras?.main) {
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
        const screenPos = this.projection.gridToScreen(x, y);

        const customGround = this.cellObjectFrames.get(`g_${x}_${y}`);
        const groundFrameVal = customGround ?? (this.tileFrameMapping[groundId] ?? 0);
        const groundOrigin = this.getTileOrigin(groundId);
        const groundWidth = this.getTileTargetWidth(groundId);

        const groundSprite =
          typeof groundFrameVal === 'string'
            ? this.scene.add.image(screenPos.x, screenPos.y, groundFrameVal)
            : this.scene.add.image(screenPos.x, screenPos.y, this.tilesetKey, groundFrameVal);

        this.configureTileSprite(
          groundSprite,
          groundFrameVal,
          screenPos,
          groundOrigin,
          groundWidth,
          this.projection.getGroundDepth(x, y)
        );
        this.tileSprites[y][x] = groundSprite;

        if (objectId > 0) {
          const customObj = this.cellObjectFrames.get(`o_${x}_${y}`);
          const objFrameVal = customObj ?? (this.tileFrameMapping[objectId] ?? 0);
          const objOrigin = this.getTileOrigin(objectId);
          const objWidth = this.getTileTargetWidth(objectId);
          const fp = this.getStructureFootprint(objectId);
          const anchorPos = this.projection.gridToScreen(x + fp.anchorOffsetX, y + fp.anchorOffsetY);

          const objSprite =
            typeof objFrameVal === 'string'
              ? this.scene.add.image(anchorPos.x, anchorPos.y, objFrameVal)
              : this.scene.add.image(anchorPos.x, anchorPos.y, this.tilesetKey, objFrameVal);

          this.configureTileSprite(
            objSprite,
            objFrameVal,
            anchorPos,
            objOrigin,
            objWidth,
            this.projection.getObjectDepth(x, y, fp)
          );
          this.objectSprites[y][x] = objSprite;
        } else {
          this.objectSprites[y][x] = null;
        }
      }
    }

    this.renderBuildingFacades();
  }

  /**
   * Renders building facades in either 'composite' mode (single sprite over cluster bounds)
   * or 'modular' mode (per-cell facade/roof sprites that fade cleanly on cutaway).
   */
  private renderBuildingFacades() {
    for (const b of this.activeBuildings) {
      const config = this.biomes.findBuildingVisual(b.family, this.currentRegionId);
      if (!config) continue;

      const sprites: Phaser.GameObjects.Image[] = [];

      if (config.renderMode === 'composite' && config.compositeAssetKey) {
        const anchorGridX = b.bounds.minX + (b.bounds.width - 1) / 2;
        const anchorGridY = b.bounds.minY + (b.bounds.height - 1) / 2;
        const screenPos = this.projection.gridToScreen(anchorGridX, anchorGridY);

        const sprite = this.scene.add.image(screenPos.x, screenPos.y, config.compositeAssetKey);
        if (config.compositeWidth && sprite.width > 0) {
          sprite.setScale(config.compositeWidth / sprite.width);
        }
        sprite.setOrigin(config.compositeOrigin?.x ?? 0.5, config.compositeOrigin?.y ?? 0.85);
        sprite.depth = this.projection.getObjectDepth(b.bounds.maxX, b.bounds.maxY, UNIT_FOOTPRINT);
        sprites.push(sprite);
      } else if (config.renderMode === 'modular' && (config.facadeFrame !== undefined || config.roofFrame !== undefined)) {
        const facadeCells = b.cells.filter(c => c.role === 'facade' || c.role === 'interior_floor');
        for (const cell of facadeCells) {
          const frame =
            cell.role === 'interior_floor'
              ? (config.roofFrame ?? config.facadeFrame)
              : config.facadeFrame;
          if (frame === undefined) continue;

          // Only render roof/facade tiles over facade & interior cells (doorways stay visible)
          const pos = this.projection.gridToScreen(cell.x, cell.y);
          const sprite =
            typeof frame === 'string'
              ? this.scene.add.image(pos.x, pos.y, frame)
              : this.scene.add.image(pos.x, pos.y, this.tilesetKey, frame);

          this.configureTileSprite(
            sprite,
            frame,
            pos,
            this.projection.type === 'orthographic' ? { x: 0.5, y: 0.5 } : { x: 0.5, y: 0.8 },
            this.projection.tileWidth,
            this.projection.getObjectDepth(cell.x, cell.y, UNIT_FOOTPRINT) + 20
          );
          sprites.push(sprite);
        }
      }

      if (sprites.length > 0) {
        this.buildingSprites.set(b.id, sprites);
      }
    }
  }

  public checkBuildingCutaway(playerX: number, playerY: number) {
    for (const b of this.activeBuildings) {
      const isInside = b.interiorPositions.some(p => p.x === playerX && p.y === playerY);
      if (isInside !== b.isCutawayActive) {
        b.isCutawayActive = isInside;
        const sprites = this.buildingSprites.get(b.id) ?? [];
        const activeSprites = sprites.filter(s => s && s.active);
        if (activeSprites.length > 0) {
          this.scene.tweens.add({
            targets: activeSprites,
            alpha: isInside ? 0.14 : 1.0,
            duration: 220,
            ease: 'Power2'
          });
        }
      }
    }
  }

  // =========================================================================
  // Coordinate Transforms & Queries
  // =========================================================================

  public gridToScreen(x: number, y: number): Phaser.Math.Vector2 {
    const pt = this.projection.gridToScreen(x, y);
    return new Phaser.Math.Vector2(pt.x, pt.y);
  }

  public screenToGrid(worldX: number, worldY: number): Phaser.Math.Vector2 {
    const pt = this.projection.screenToGrid(worldX, worldY);
    return new Phaser.Math.Vector2(pt.x, pt.y);
  }

  public isValidGridPos(x: number, y: number): boolean {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      const bounds = this.realmManager.getWorldBounds();
      return x >= bounds.minX && x <= bounds.maxX && y >= bounds.minY && y <= bounds.maxY;
    }
    return x >= 0 && x < this.gridWidth && y >= 0 && y < this.gridHeight;
  }

  public getTile(x: number, y: number): TileMetadata | null {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      const cell = this.realmManager.resolveCellAt(x, y);
      if (cell.isBackdrop) {
        return {
          id: 9999,
          name: cell.biomeId,
          walkable: cell.walkable,
          occlusion: cell.hasObject ? 'SILHOUETTE' : null,
          apCost: cell.apCost,
          elevation: 0
        };
      }
      const sem = cell.token ? this.semantics.resolve(cell.token) : null;
      return {
        id: typeof cell.objectFrame === 'number' ? cell.objectFrame : (typeof cell.groundFrame === 'number' ? cell.groundFrame : 0),
        name: sem?.name ?? String(cell.objectFrame ?? cell.groundFrame),
        walkable: cell.walkable,
        occlusion: sem?.occlusion ?? null,
        apCost: cell.apCost,
        elevation: cell.hasObject ? 1 : 0
      };
    }

    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) {
      return {
        id: 9999,
        name: 'Wilderness',
        walkable: false,
        occlusion: 'SILHOUETTE',
        apCost: 99,
        elevation: 0
      };
    }
    const objectId = this.objectGrid[y]?.[x] ?? 0;
    const groundId = this.groundGrid[y]?.[x] ?? 0;
    const activeTileId = objectId > 0 ? objectId : groundId;
    return this.customMetadataMap[activeTileId] || this.baseTileMetadata[activeTileId] || null;
  }

  public getTileApCost(x: number, y: number): number {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      return this.realmManager.resolveCellAt(x, y).apCost;
    }
    if (this.parsedSegment?.traversalGrid[y]?.[x]) {
      return this.parsedSegment.traversalGrid[y][x].apCost;
    }
    const tile = this.getTile(x, y);
    return tile?.apCost ?? 1;
  }

  public isWalkable(x: number, y: number): boolean {
    if (this.currentRealmId && this.realmManager.getActiveRealm()) {
      return this.realmManager.resolveCellAt(x, y).walkable;
    }
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) return false;

    if (this.parsedSegment?.traversalGrid[y]?.[x]) {
      return this.parsedSegment.traversalGrid[y][x].walkable;
    }

    const groundId = this.groundGrid[y]?.[x] ?? 0;
    const groundMeta = this.customMetadataMap[groundId] ?? this.baseTileMetadata[groundId];
    if (groundMeta && !groundMeta.walkable) return false;

    for (let sy = 0; sy < this.gridHeight; sy++) {
      for (let sx = 0; sx < this.gridWidth; sx++) {
        const objId = this.objectGrid[sy]?.[sx] ?? 0;
        if (objId > 0) {
          const fp = this.getStructureFootprint(objId);
          if (x >= sx && x < sx + fp.width && y >= sy && y < sy + fp.height) {
            const objMeta = this.customMetadataMap[objId] ?? this.baseTileMetadata[objId];
            if (objMeta && !objMeta.walkable) return false;
          }
        }
      }
    }

    return true;
  }

  public updateOcclusions(actorX: number, actorY: number) {
    if (this.isStreamingEnabled) {
      for (const cell of this.activeTiles.values()) {
        const sprite = cell.objectSprite;
        if (!sprite || !sprite.active) continue;

        sprite.clearAlpha();
        sprite.clearTint();

        const x = cell.gx;
        const y = cell.gy;
        if (Math.abs(actorX - x) > 3 || Math.abs(actorY - y) > 3) continue;

        const meta = this.getTile(x, y);
        const occlusionType = meta?.occlusion ?? (cell.isBackdrop ? 'SILHOUETTE' : null);
        if (!occlusionType) continue;

        if (this.projection.isBehindObject(actorX, actorY, x, y, UNIT_FOOTPRINT)) {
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

        sprite.clearAlpha();
        sprite.clearTint();

        const objId = this.objectGrid[y]?.[x] ?? 0;
        const fp = objId > 0 ? this.getStructureFootprint(objId) : UNIT_FOOTPRINT;
        const isBehind = this.projection.isBehindObject(actorX, actorY, x, y, fp);

        if (meta.occlusion === 'SILHOUETTE' && isBehind) {
          sprite.setAlpha(0.35);
          sprite.setTint(0x7dd3fc);
        }
        if (meta.occlusion === 'KNOCKOUT' && isBehind) {
          sprite.setAlpha(0.2);
          sprite.setTint(0xc084fc);
        }
      }
    }
  }

  public getWidth() {
    return this.gridWidth;
  }

  public getHeight() {
    return this.gridHeight;
  }

  /**
   * Projection-agnostic 4-neighbor BFS pathfinding.
   */
  public findPath(
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    gateLocked: boolean = false,
    gatePosY: number = Number.POSITIVE_INFINITY
  ): Phaser.Math.Vector2[] | null {
    if (startX === endX && startY === endY) return [];
    if (!this.isWalkable(endX, endY)) return null;

    const bounds = this.currentRealmId && this.realmManager.getActiveRealm()
      ? this.realmManager.getWorldBounds()
      : { minX: 0, minY: 0, maxX: this.gridWidth - 1, maxY: this.gridHeight - 1 };

    const queue: { x: number; y: number; path: Phaser.Math.Vector2[] }[] = [];
    const visited = new Set<string>();

    queue.push({ x: startX, y: startY, path: [] });
    visited.add(`${startX},${startY}`);

    while (queue.length > 0) {
      const { x, y, path } = queue.shift()!;
      if (x === endX && y === endY) {
        return path;
      }

      const neighbors = [
        { x, y: y - 1 },
        { x: x + 1, y },
        { x, y: y + 1 },
        { x: x - 1, y }
      ];

      for (const n of neighbors) {
        if (n.x < bounds.minX || n.x > bounds.maxX || n.y < bounds.minY || n.y > bounds.maxY) continue;
        const key = `${n.x},${n.y}`;
        if (visited.has(key)) continue;
        if (!this.isWalkable(n.x, n.y)) continue;
        if (gateLocked && n.y >= gatePosY) continue;

        visited.add(key);
        queue.push({ x: n.x, y: n.y, path: [...path, new Phaser.Math.Vector2(n.x, n.y)] });
      }
    }

    return null;
  }

  // =========================================================================
  // Map Editor Helpers
  // =========================================================================

  public setTileId(x: number, y: number, tileId: number): boolean {
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) return false;

    if (!this.groundGrid[y]) this.groundGrid[y] = [];
    if (!this.objectGrid[y]) this.objectGrid[y] = [];
    if (!this.mapGrid[y]) this.mapGrid[y] = [];

    if (tileId === 0) {
      this.objectGrid[y][x] = 0;
      this.mapGrid[y][x] = this.groundGrid[y][x] ?? 0;
    } else if (this.isObjectTile(tileId)) {
      this.objectGrid[y][x] = tileId;
      this.mapGrid[y][x] = tileId;
    } else {
      this.groundGrid[y][x] = tileId;
      if ((this.objectGrid[y][x] ?? 0) === 0) {
        this.mapGrid[y][x] = tileId;
      }
    }

    this.updateTileSprite(x, y);
    return true;
  }

  public updateTileSprite(x: number, y: number) {
    if (this.isStreamingEnabled) {
      const key = `${x},${y}`;
      const existing = this.activeTiles.get(key);
      if (existing) {
        this.recycleTileCell(existing);
        this.activeTiles.delete(key);
      }
      if (this.scene?.cameras?.main) {
        this.updateFrustum(this.scene.cameras.main, undefined, undefined, true);
      }
      return;
    }

    if (!this.tileSprites[y]) return;

    const groundId = this.groundGrid[y][x] ?? 0;
    const objectId = this.objectGrid[y][x] ?? 0;
    const screenPos = this.projection.gridToScreen(x, y);

    if (this.tileSprites[y][x]) this.tileSprites[y][x].destroy();
    if (this.objectSprites[y][x]) {
      this.objectSprites[y][x]!.destroy();
      this.objectSprites[y][x] = null;
    }

    const groundFrameVal = this.tileFrameMapping[groundId] ?? 0;
    const newGroundSprite =
      typeof groundFrameVal === 'string'
        ? this.scene.add.image(screenPos.x, screenPos.y, groundFrameVal)
        : this.scene.add.image(screenPos.x, screenPos.y, this.tilesetKey, groundFrameVal);

    this.configureTileSprite(
      newGroundSprite,
      groundFrameVal,
      screenPos,
      this.getTileOrigin(groundId),
      this.getTileTargetWidth(groundId),
      this.projection.getGroundDepth(x, y)
    );
    this.tileSprites[y][x] = newGroundSprite;

    if (objectId > 0) {
      const objFrameVal = this.tileFrameMapping[objectId] ?? 0;
      const fp = this.getStructureFootprint(objectId);
      const anchorPos = this.projection.gridToScreen(x + fp.anchorOffsetX, y + fp.anchorOffsetY);
      const newObjSprite =
        typeof objFrameVal === 'string'
          ? this.scene.add.image(anchorPos.x, anchorPos.y, objFrameVal)
          : this.scene.add.image(anchorPos.x, anchorPos.y, this.tilesetKey, objFrameVal);

      this.configureTileSprite(
        newObjSprite,
        objFrameVal,
        anchorPos,
        this.getTileOrigin(objectId),
        this.getTileTargetWidth(objectId),
        this.projection.getObjectDepth(x, y, fp)
      );
      this.objectSprites[y][x] = newObjSprite;
    }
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
    this.entities = this.entities.filter(e => !(e.x === entity.x && e.y === entity.y));
    this.entities.push(entity);
  }

  public removeEntity(x: number, y: number) {
    this.entities = this.entities.filter(e => !(e.x === x && e.y === y));
  }

  public clearMap(fillTileId: number = 0) {
    this.currentRealmId = null;
    this.parsedSegment = undefined;
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        this.setTileId(x, y, fillTileId);
      }
    }
    this.entities = [];
  }

  public destroySprites() {
    for (const cell of this.activeTiles.values()) {
      if (cell.groundSprite?.active) cell.groundSprite.destroy();
      if (cell.objectSprite?.active) cell.objectSprite.destroy();
    }
    this.activeTiles.clear();

    for (const s of this.groundPool) {
      if (s?.active) s.destroy();
    }
    this.groundPool = [];
    for (const s of this.objectPool) {
      if (s?.active) s.destroy();
    }
    this.objectPool = [];

    for (let y = 0; y < this.gridHeight; y++) {
      if (this.tileSprites[y]) {
        for (let x = 0; x < this.gridWidth; x++) {
          this.tileSprites[y][x]?.destroy();
        }
      }
      if (this.objectSprites[y]) {
        for (let x = 0; x < this.gridWidth; x++) {
          this.objectSprites[y][x]?.destroy();
        }
      }
    }
    this.tileSprites = [];
    this.objectSprites = [];

    this.buildingSprites.forEach(sprites => {
      for (const sprite of sprites) {
        if (sprite?.active) sprite.destroy();
      }
    });
    this.buildingSprites.clear();
    this.cellObjectFrames.clear();

    this.lastCamScrollX = -999999;
    this.lastCamScrollY = -999999;
  }

  public exportMapData(name: string = 'custom_map'): MapData {
    return {
      name,
      gridWidth: this.gridWidth,
      gridHeight: this.gridHeight,
      tileWidth: this.projection.tileWidth,
      tileHeight: this.projection.tileHeight,
      mapGrid: JSON.parse(JSON.stringify(this.mapGrid)),
      customMetadata: JSON.parse(JSON.stringify(this.customMetadataMap)),
      entities: JSON.parse(JSON.stringify(this.entities))
    };
  }

  public loadMapData(mapData: MapData) {
    this.currentRealmId = null;
    this.parsedSegment = undefined;
    this.destroySprites();
    this.gridWidth = mapData.gridWidth;
    this.gridHeight = mapData.gridHeight;
    if (mapData.tileWidth) this.projection.tileWidth = mapData.tileWidth;
    if (mapData.tileHeight) this.projection.tileHeight = mapData.tileHeight;
    this.mapGrid = JSON.parse(JSON.stringify(mapData.mapGrid));
    this.groundGrid = [];
    this.objectGrid = [];
    for (let y = 0; y < this.gridHeight; y++) {
      this.groundGrid[y] = [];
      this.objectGrid[y] = [];
      for (let x = 0; x < this.gridWidth; x++) {
        const id = this.mapGrid[y]?.[x] ?? 0;
        if (this.isObjectTile(id)) {
          this.groundGrid[y][x] = 0;
          this.objectGrid[y][x] = id;
        } else {
          this.groundGrid[y][x] = id;
          this.objectGrid[y][x] = 0;
        }
      }
    }
    if (mapData.customMetadata) {
      this.customMetadataMap = JSON.parse(JSON.stringify(mapData.customMetadata));
    }
    if (mapData.entities) {
      this.entities = JSON.parse(JSON.stringify(mapData.entities));
    }
    this.renderMap();
  }
}

