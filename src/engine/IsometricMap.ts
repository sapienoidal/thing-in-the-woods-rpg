import Phaser from 'phaser';

export interface TileMetadata {
  id: number;
  name: string;
  walkable: boolean;
  occlusion: 'SILHOUETTE' | 'KNOCKOUT' | null;
}

export const TILE_METADATA: Record<number, TileMetadata> = {
  0: { id: 0, name: "grass_flat", walkable: true, occlusion: null },
  1: { id: 1, name: "root_base", walkable: true, occlusion: null },
  2: { id: 2, name: "fern_cluster", walkable: true, occlusion: "SILHOUETTE" },
  3: { id: 3, name: "stone_path", walkable: true, occlusion: null },
  4: { id: 4, name: "ruin_floor", walkable: true, occlusion: null },
  5: { id: 5, name: "ancient_pillar", walkable: false, occlusion: "KNOCKOUT" },
  6: { id: 6, name: "ruin_arch", walkable: false, occlusion: "KNOCKOUT" },
  7: { id: 7, name: "glowing_mushroom", walkable: true, occlusion: "SILHOUETTE" }
};

export class IsometricMap {
  private scene: Phaser.Scene;
  private gridWidth: number;
  private gridHeight: number;
  private tileWidth: number = 64;
  private tileHeight: number = 32; // Standard 2:1 isometric ratio
  private mapGrid: number[][];
  private tileSprites: Phaser.GameObjects.Image[][];
  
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

        // Path (3) connecting village to forest
        if (x === 4 && y < 10) {
          tileId = 3;
        } else if (y === 5 && x <= 6) {
          tileId = 3;
        }

        // Ruined Temple Area (4, 5, 6) in the forest (bottom-right)
        if (x >= 9 && x <= 12 && y >= 9 && y <= 12) {
          tileId = 4; // Ruin Floor
          
          // Outer pillars
          if ((x === 9 || x === 12) && (y === 9 || y === 12)) {
            tileId = 5; // Ancient Pillar
          }
          // Ruined archway at the entrance of the temple
          if (x === 10 && y === 9) {
            tileId = 6; // Ruin Arch
          }
        }

        // Add some random details
        if (tileId === 0) {
          const rand = Math.random();
          if (rand < 0.08) {
            tileId = 2; // Fern cluster
          } else if (rand < 0.12) {
            tileId = 7; // Glowing mushroom (mystical vibes)
          } else if (rand < 0.14) {
            tileId = 1; // Root base
          }
        }

        this.mapGrid[y][x] = tileId;
      }
    }
  }

  // Mapping of GDD tile IDs to actual frame indices in the 352x384 spritesheet
  private tileFrameMapping: Record<number, number> = {
    0: 0,  // grass_flat
    1: 1,  // root_base
    2: 2,  // fern_cluster
    3: 5,  // stone_path (stone tile)
    4: 21, // ruin_floor (corner flooring)
    5: 19, // ancient_pillar (broken pillar)
    6: 20, // ruin_arch (ruined archway)
    7: 26  // glowing_mushroom (glow mushrooms)
  };

  public renderMap() {
    for (let y = 0; y < this.gridHeight; y++) {
      this.tileSprites[y] = [];
      for (let x = 0; x < this.gridWidth; x++) {
        const tileId = this.mapGrid[y][x];
        const screenPos = this.gridToScreen(x, y);

        // Map GDD tile ID to the correct spritesheet frame
        const frameIdx = this.tileFrameMapping[tileId] ?? 0;

        const sprite = this.scene.add.image(screenPos.x, screenPos.y, 'tileset', frameIdx);
        
        // Scale high-res tile (352 width) to match our 64-pixel isometric width
        sprite.setScale(64 / 352);
        sprite.setOrigin(0.5, 0.77); // Centered anchor matching isometric layout
        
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

    // Inverse matrix of isometric projection
    const x = Math.round((dx / (this.tileWidth / 2) + dy / (this.tileHeight / 2)) / 2);
    const y = Math.round((dy / (this.tileHeight / 2) - dx / (this.tileWidth / 2)) / 2);

    return new Phaser.Math.Vector2(
      Math.max(0, Math.min(this.gridWidth - 1, x)),
      Math.max(0, Math.min(this.gridHeight - 1, y))
    );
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
}
