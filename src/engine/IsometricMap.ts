import Phaser from 'phaser';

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
  17: { id: 17, name: "mystic_pool", walkable: true, occlusion: null, apCost: 1, elevation: 0 }
};

export class IsometricMap {
  private scene: Phaser.Scene;
  private gridWidth: number;
  private gridHeight: number;
  private tileWidth: number = 64;
  private tileHeight: number = 32; // Standard 2:1 isometric ratio
  private mapGrid: number[][];
  private tileSprites: Phaser.GameObjects.Image[][];
  private customMetadataMap: Record<number, TileMetadata> = JSON.parse(JSON.stringify(TILE_METADATA));
  private entities: MapEntityData[] = [];
  
  // Offset to center the map on screen
  private originX: number;
  private originY: number;

  constructor(scene: Phaser.Scene, gridWidth: number, gridHeight: number) {
    this.scene = scene;
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;
    this.originX = scene.cameras.main.width / 2;
    this.originY = 80; // Align towards the top so isometric projects downwards

    this.mapGrid = [];
    this.tileSprites = [];
    this.generateDefaultMap();
  }

  // Generates a nice default village + forest layout for the GDD MVP
  private generateDefaultMap() {
    for (let y = 0; y < this.gridHeight; y++) {
      this.mapGrid[y] = [];
      for (let x = 0; x < this.gridWidth; x++) {
        // Default to grass_flat (0)
        let tileId = 0;

        // Path (4) connecting village to forest
        if (x === 4 && y < 10) {
          tileId = 4;
        } else if (y === 5 && x <= 6) {
          tileId = 4;
        }

        // Ruined Temple Area (8, 9, 10, 11) in the forest (bottom-right)
        if (x >= 9 && x <= 12 && y >= 9 && y <= 12) {
          tileId = 11; // Ruin Floor
          
          // Outer pillars
          if ((x === 9 || x === 12) && (y === 9 || y === 12)) {
            tileId = 9; // Ancient Pillar
          }
          // Ruined archway at the entrance of the temple
          if (x === 10 && y === 9) {
            tileId = 10; // Ruin Arch
          }
        }

        // Add some random details
        if (tileId === 0) {
          const rand = Math.random();
          if (rand < 0.06) {
            tileId = 2; // Fern cluster
          } else if (rand < 0.10) {
            tileId = 13; // Glowing mushroom (mystical vibes)
          } else if (rand < 0.13) {
            tileId = 1; // Root base
          } else if (rand < 0.16) {
            tileId = 14; // Gnarled tree
          }
        }

        this.mapGrid[y][x] = tileId;
      }
    }
  }

  // Mapping of GDD tile IDs to actual frame indices in spritesheet or procedural keys
  private tileFrameMapping: Record<number, number | string> = {
    0: 0,               // grass_flat
    1: 1,               // root_base (original high-res tree root base tile from spritesheet)
    2: 2,               // fern_cluster
    3: 3,               // overgrown_ruin
    4: 5,               // stone_path
    5: 6,               // cobblestone_road
    6: 7,               // muddy_swamp
    7: 'stone_wall',    // procedural 2.5D stone wall
    8: 'mossy_wall',    // procedural 2.5D mossy wall
    9: 'ancient_pillar', // procedural 2.5D pillar
    10: 'ruin_arch',    // procedural 2.5D rune arch
    11: 5,              // ruin_floor (engraved stone pavement tile)
    12: 'broken_wall',                // procedural 2.5D broken wall
    13: 'glowing_mushroom_procedural', // procedural bioluminescent glowing mushroom clump
    14: 'gnarled_tree',               // procedural 2.5D tree
    15: 'campfire',     // procedural 2.5D campfire
    16: 'ancient_totem', // procedural 2.5D totem
    17: 1               // mystic_pool (Teal Swirling Water Spring)
  };

  // Per-tile exact empirical origin alignment:
  // - Ground tiles use (0.5, 0.401) matching the exact pixel center of the top diamond in 352x384 frames (Py = 154px).
  // - 2.5D structures and props use their exact bottom base anchor so they rest flat on top of the ground diamond.
  private tileOriginMapping: Record<number, { x: number; y: number }> = {
    0:  { x: 0.5, y: 0.401 },  // grass_flat (exact pixel center Py=154px)
    1:  { x: 0.5, y: 0.401 },  // root_base (original high-res tree root base)
    2:  { x: 0.5, y: 0.401 },  // fern_cluster
    3:  { x: 0.5, y: 0.401 },  // overgrown_ruin
    4:  { x: 0.5, y: 0.401 },  // stone_path
    5:  { x: 0.5, y: 0.401 },  // cobblestone_road
    6:  { x: 0.5, y: 0.401 },  // muddy_swamp
    7:  { x: 0.5, y: 0.77 },   // stone_wall (procedural 2.5D wall block base)
    8:  { x: 0.5, y: 0.77 },   // mossy_wall (procedural 2.5D wall block base)
    9:  { x: 0.5, y: 0.833 },  // ancient_pillar
    10: { x: 0.5, y: 0.875 },  // ruin_arch
    11: { x: 0.5, y: 0.401 },  // ruin_floor
    12: { x: 0.5, y: 0.77 },   // broken_wall
    13: { x: 0.5, y: 0.78 },   // glowing_mushroom (procedural bioluminescent clump)
    14: { x: 0.5, y: 0.895 },  // gnarled_tree (roots sit flat on ground diamond)
    15: { x: 0.5, y: 0.8125 }, // campfire (stone ring sits flat on ground diamond)
    16: { x: 0.5, y: 0.875 },  // ancient_totem (monolith base sits flat on ground diamond)
    17: { x: 0.5, y: 0.401 }   // mystic_pool
  };

  public getTileOrigin(tileId: number): { x: number; y: number } {
    return this.tileOriginMapping[tileId] || { x: 0.5, y: 0.401 };
  }

  public renderMap() {
    for (let y = 0; y < this.gridHeight; y++) {
      this.tileSprites[y] = [];
      for (let x = 0; x < this.gridWidth; x++) {
        const tileId = this.mapGrid[y][x];
        const screenPos = this.gridToScreen(x, y);

        const frameVal = this.tileFrameMapping[tileId] ?? 0;
        const origin = this.getTileOrigin(tileId);
        let sprite: Phaser.GameObjects.Image;

        if (typeof frameVal === 'string') {
          sprite = this.scene.add.image(screenPos.x, screenPos.y, frameVal);
          sprite.setOrigin(origin.x, origin.y);
        } else {
          sprite = this.scene.add.image(screenPos.x, screenPos.y, 'tileset', frameVal);
          sprite.setScale(64 / 352);
          sprite.setOrigin(origin.x, origin.y);
          // Crop off the extra bottom frame artifact (rows 250..384 in frame)
          sprite.setCrop(0, 0, 352, 245);
        }
        
        // Save metadata on the sprite object
        (sprite as any).isoX = x;
        (sprite as any).isoY = y;
        (sprite as any).isIso = true;
        (sprite as any).tileId = tileId;

        // Custom depth formula: tiles have slightly lower depth than entities on them
        sprite.depth = (x + y) * 10;

        this.tileSprites[y][x] = sprite;
      }
    }
  }

  // Converts 2D grid coordinates to screen pixel coordinates
  public gridToScreen(x: number, y: number): Phaser.Math.Vector2 {
    const screenX = this.originX + (x - y) * (this.tileWidth / 2);
    const screenY = this.originY + (x + y) * (this.tileHeight / 2);
    return new Phaser.Math.Vector2(screenX, screenY);
  }

  // Converts screen pixels back to 2D grid coordinates (useful for clicks)
  public screenToGrid(screenX: number, screenY: number): Phaser.Math.Vector2 {
    const dx = screenX - this.originX;
    const dy = screenY - this.originY;

    const halfW = this.tileWidth / 2;  // 32
    const halfH = this.tileHeight / 2; // 16

    // Inverse matrix of isometric projection
    const floatX = (dx / halfW + dy / halfH) / 2;
    const floatY = (dy / halfH - dx / halfW) / 2;

    const x = Math.floor(floatX + 0.5);
    const y = Math.floor(floatY + 0.5);

    return new Phaser.Math.Vector2(x, y);
  }

  public isValidGridPos(x: number, y: number): boolean {
    return x >= 0 && x < this.gridWidth && y >= 0 && y < this.gridHeight;
  }

  public getTile(x: number, y: number): TileMetadata | null {
    if (x < 0 || x >= this.gridWidth || y < 0 || y >= this.gridHeight) return null;
    const tileId = this.mapGrid[y][x];
    return TILE_METADATA[tileId] || null;
  }

  public isWalkable(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    return tile ? tile.walkable : false;
  }

  // Update dynamic depth and apply stencil/silhouette occlusion effects
  public updateOcclusions(playerIsoX: number, playerIsoY: number) {
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const sprite = this.tileSprites[y][x];
        const meta = this.getTile(x, y);
        if (!meta || !sprite) continue;

        // Reset overlays/tints
        sprite.clearAlpha();
        sprite.clearTint();
        if (sprite.mask) {
          sprite.clearMask();
        }

        // Apply SILHOUETTE occlusion
        if (meta.occlusion === 'SILHOUETTE') {
          // If player is standing directly behind this tile (further down the isometric axis)
          // i.e., player has larger or equal grid coords but sits behind the visual height overlap.
          if (playerIsoX <= x && playerIsoY <= y && (playerIsoX + playerIsoY >= x + y - 2)) {
            // Fade out the tile so the player is visible
            sprite.setAlpha(0.35);
            // Apply a mystical bluish silhouette tint to denote it's a faded forest structure
            sprite.setTint(0x7dd3fc); 
          }
        }

        // Apply KNOCKOUT occlusion (stencil mask simulation)
        if (meta.occlusion === 'KNOCKOUT') {
          if (playerIsoX <= x && playerIsoY <= y && (playerIsoX + playerIsoY >= x + y - 2)) {
            // Player is occluded by this pillar or arch. 
            // We simulate a gorgeous glow-through stencil shadow / knockout: alpha = 0.2, and set a purple mystical tint.
            sprite.setAlpha(0.2);
            sprite.setTint(0xc084fc);
            
            // Log that shader triggered
            if (Math.random() < 0.005) {
              window.GameAPI.logAction(`Occlusion shader: KNOCKOUT mask activated at [${x}, ${y}]`, 'deity');
            }
          }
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
    this.mapGrid[y][x] = tileId;
    this.updateTileSprite(x, y);
    return true;
  }

  public updateTileSprite(x: number, y: number) {
    if (!this.tileSprites[y] || !this.tileSprites[y][x]) return;
    
    const tileId = this.mapGrid[y][x];
    const frameVal = this.tileFrameMapping[tileId] ?? 0;
    const oldSprite = this.tileSprites[y][x];
    const screenPos = this.gridToScreen(x, y);

    // Destroy old sprite and recreate with new texture/frame if needed
    oldSprite.destroy();

    const origin = this.getTileOrigin(tileId);

    let newSprite: Phaser.GameObjects.Image;
    if (typeof frameVal === 'string') {
      newSprite = this.scene.add.image(screenPos.x, screenPos.y, frameVal);
      newSprite.setOrigin(origin.x, origin.y);
    } else {
      newSprite = this.scene.add.image(screenPos.x, screenPos.y, 'tileset', frameVal);
      newSprite.setScale(64 / 352);
      newSprite.setOrigin(origin.x, origin.y);
      newSprite.setCrop(0, 0, 352, 245);
    }

    (newSprite as any).isoX = x;
    (newSprite as any).isoY = y;
    (newSprite as any).isIso = true;
    (newSprite as any).tileId = tileId;
    newSprite.depth = (x + y) * 10;

    this.tileSprites[y][x] = newSprite;
    console.log(`🖼️ [IsometricMap] updateTileSprite: [${x}, ${y}] sprite updated to tileId ${tileId}`);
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
    for (let y = 0; y < this.gridHeight; y++) {
      if (this.tileSprites[y]) {
        for (let x = 0; x < this.gridWidth; x++) {
          if (this.tileSprites[y][x]) {
            this.tileSprites[y][x].destroy();
          }
        }
      }
    }
    this.tileSprites = [];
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

