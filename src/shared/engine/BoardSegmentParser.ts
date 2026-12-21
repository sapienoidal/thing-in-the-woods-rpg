/**
 * BoardSegmentParser.ts
 *
 * Projection-agnostic parser for 3-character space-delimited .segment.txt files.
 * Identifies isolated building clusters, resolves biome visual skins, and extracts
 * entities and traversal metadata using the game's BiomeRegistry & SemanticTileRegistry.
 */

import { SemanticTileRegistry, SemanticTileDefinition } from './SemanticTileRegistry';
import { BiomeRegistry, BiomeDefinition, TileVisualConfig } from './BiomeManager';
import { MapEntityData } from './types';

export interface BuildingInstance {
  id: string;
  family: string;
  bounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
  cells: Array<{ x: number; y: number; code: string; role: 'back_wall' | 'facade' | 'interior_floor' | 'doorway' }>;
  doorPositions: Array<{ x: number; y: number }>;
  interiorPositions: Array<{ x: number; y: number }>;
  isCutawayActive: boolean;
}

export interface ParsedSegment {
  width: number;
  height: number;
  rawGrid: string[][];
  groundGrid: (string | number)[][];
  objectGrid: (string | number | null)[][];
  buildings: BuildingInstance[];
  entities: MapEntityData[];
  biomeId: string;
  traversalGrid: { walkable: boolean; apCost: number }[][];
  segmentOverrides?: Record<string, TileVisualConfig>;
  declaredBiome?: string;
  declaredProjection?: 'isometric' | 'orthographic';
}

export interface SegmentParseOptions {
  biomes: BiomeRegistry;
  semantics: SemanticTileRegistry;
  defaultBiomeId: string;
  externalOverrides?: Record<string, TileVisualConfig>;
}

export class BoardSegmentParser {
  /**
   * Parse a raw segment text file string and resolve it against cascading biomes and tile defaults.
   */
  public static parse(rawText: string, options: SegmentParseOptions): ParsedSegment {
    const { biomes, semantics, defaultBiomeId, externalOverrides } = options;
    const lines = rawText.split(/\r?\n/);
    const rawGrid: string[][] = [];
    const segmentOverrides: Record<string, TileVisualConfig> = { ...externalOverrides };
    let declaredBiome: string | undefined;
    let declaredProjection: 'isometric' | 'orthographic' | undefined;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // 1. Biome directive: e.g. "BIOME: village" or "# BIOME: village"
      const biomeMatch = trimmed.match(/^(?:#\s*)?BIOME:\s*([a-zA-Z0-9_-]+)/i);
      if (biomeMatch) {
        declaredBiome = biomeMatch[1].trim();
        continue;
      }

      // 2. Optional Projection directive: e.g. "PROJECTION: orthographic" or "PROJECTION: isometric"
      const projMatch = trimmed.match(/^(?:#\s*)?PROJECTION:\s*(isometric|orthographic|2d|flat)/i);
      if (projMatch) {
        const val = projMatch[1].toLowerCase();
        declaredProjection = val === 'isometric' ? 'isometric' : 'orthographic';
        continue;
      }

      // 3. Default Tile directive: e.g. "DEFAULT ...: 0" or "DEFAULT XXX: gnarled_tree_hd"
      const defaultMatch = trimmed.match(/^(?:#\s*)?DEFAULT\s*([^\s:=]+)\s*[:=]\s*(.+)$/i);
      if (defaultMatch) {
        const token = defaultMatch[1].trim();
        let valStr = defaultMatch[2].trim();
        valStr = valStr.split('#')[0].split('//')[0].trim();
        const parsedNum = Number(valStr);
        const frameVal = (!isNaN(parsedNum) && valStr !== '') ? parsedNum : valStr;

        segmentOverrides[token] = { frame: frameVal };
        continue;
      }

      // Ignore pure comments (lines starting with '//', or '#' not followed by a 2-3 char tile code like '#s1' / '#h1')
      if (trimmed.startsWith('//')) {
        continue;
      }
      if (trimmed.startsWith('#')) {
        const firstToken = trimmed.split(/\s+/)[0];
        const isSemanticToken = /^#[a-zA-Z0-9]{1,2}$/.test(firstToken);
        if (!isSemanticToken) {
          continue;
        }
      }

      const tokens = trimmed.split(/\s+/);
      if (tokens.length > 0) {
        rawGrid.push(tokens);
      }
    }

    const resolvedBiomeId = declaredBiome || defaultBiomeId;
    const biome = biomes.getBiome(resolvedBiomeId);

    if (rawGrid.length === 0) {
      throw new Error(`BoardSegmentParser: Empty grid in segment text for biome ${resolvedBiomeId}`);
    }

    const height = rawGrid.length;
    const width = Math.max(...rawGrid.map(row => row.length));

    // Pad ragged rows to uniform width
    for (let y = 0; y < height; y++) {
      while (rawGrid[y].length < width) {
        rawGrid[y].push('...');
      }
    }

    // 1. Detect Building Clusters (4-connected components of building codes)
    const buildings = this.detectBuildings(rawGrid, width, height);

    // 2. Extract Entities, Ground, and Object Layers
    const groundGrid: (string | number)[][] = [];
    const objectGrid: (string | number | null)[][] = [];
    const traversalGrid: { walkable: boolean; apCost: number }[][] = [];
    const entities: MapEntityData[] = [];

    for (let y = 0; y < height; y++) {
      groundGrid[y] = [];
      objectGrid[y] = [];
      traversalGrid[y] = [];

      for (let x = 0; x < width; x++) {
        const token = rawGrid[y][x];
        const semantic = semantics.resolve(token);

        traversalGrid[y][x] = {
          walkable: semantic.walkable,
          apCost: semantic.apCost
        };

        // Entity extraction
        if (token.startsWith('@')) {
          entities.push({
            id: `player_spawn_${x}_${y}`,
            type: 'PLAYER_SPAWN',
            x,
            y,
            name: 'Player Spawn'
          });
        } else if (token.startsWith('E')) {
          entities.push({
            id: `monster_spawn_${x}_${y}`,
            type: 'MONSTER_SPAWN',
            x,
            y,
            name: `Enemy ${token}`
          });
        } else if (token.startsWith('N')) {
          entities.push({
            id: `npc_spawn_${x}_${y}`,
            type: 'NPC',
            x,
            y,
            name: `NPC ${token}`
          });
        } else if (token === '*s1') {
          entities.push({
            id: `shrine_${x}_${y}`,
            type: 'SHRINE',
            x,
            y,
            name: 'Sacred Shrine'
          });
        } else if (token === '*c1') {
          entities.push({
            id: `chest_${x}_${y}`,
            type: 'CHEST',
            x,
            y,
            name: 'Treasure Chest'
          });
        } else if (token === '*p1' || token === '*pu' || token === '*pd') {
          const variant =
            token === '*pu' ? 'stairs_up' : token === '*pd' ? 'stairs_down' : 'portal';
          const label =
            variant === 'stairs_up' ? 'Stairs Up' : variant === 'stairs_down' ? 'Stairs Down' : 'Portal';
          entities.push({
            id: `${variant}_${x}_${y}`,
            type: 'PORTAL',
            x,
            y,
            name: label,
            properties: { variant }
          });
        }

        const resolved = this.resolveCellVisuals(token, semantic, biome, segmentOverrides);
        groundGrid[y][x] = resolved.ground;
        objectGrid[y][x] = resolved.object;
      }
    }

    return {
      width,
      height,
      rawGrid,
      groundGrid,
      objectGrid,
      buildings,
      entities,
      biomeId: resolvedBiomeId,
      traversalGrid,
      segmentOverrides,
      declaredBiome,
      declaredProjection
    };
  }

  private static detectBuildings(grid: string[][], width: number, height: number): BuildingInstance[] {
    const visited = Array.from({ length: height }, () => Array(width).fill(false));
    const buildings: BuildingInstance[] = [];
    let instanceCounter = 1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const token = grid[y][x];
        const prefix = token[0];

        if (['|', '#', '_', '+'].includes(prefix) && !visited[y][x]) {
          // Ignore non-building standalone masonry/ruin codes registered explicitly like #s1, #p1, #a1, _r1
          // only treat as building cluster if there is at least one other connected component of the same family
          // or if it's not a pure single-tile masonry token.
          const family = token.slice(1);
          const clusterCells: Array<{
            x: number;
            y: number;
            code: string;
            role: 'back_wall' | 'facade' | 'interior_floor' | 'doorway';
          }> = [];

          const queue: Array<[number, number]> = [[x, y]];
          visited[y][x] = true;

          while (queue.length > 0) {
            const [currX, currY] = queue.shift()!;
            const cellToken = grid[currY][currX];
            const cellPrefix = cellToken[0];

            let role: 'back_wall' | 'facade' | 'interior_floor' | 'doorway' = 'interior_floor';
            if (cellPrefix === '|') role = 'back_wall';
            else if (cellPrefix === '#') role = 'facade';
            else if (cellPrefix === '+') role = 'doorway';

            clusterCells.push({ x: currX, y: currY, code: cellToken, role });

            const neighbors: Array<[number, number]> = [
              [currX + 1, currY],
              [currX - 1, currY],
              [currX, currY + 1],
              [currX, currY - 1]
            ];

            for (const [nx, ny] of neighbors) {
              if (nx >= 0 && nx < width && ny >= 0 && ny < height && !visited[ny][nx]) {
                const nToken = grid[ny][nx];
                if (['|', '#', '_', '+'].includes(nToken[0]) && nToken.slice(1) === family) {
                  visited[ny][nx] = true;
                  queue.push([nx, ny]);
                }
              }
            }
          }

          const hasInteriorOrDoor = clusterCells.some(
            c => c.role === 'interior_floor' || c.role === 'doorway' || c.role === 'back_wall'
          );
          if (!hasInteriorOrDoor) {
            continue;
          }

          const minX = Math.min(...clusterCells.map(c => c.x));
          const maxX = Math.max(...clusterCells.map(c => c.x));
          const minY = Math.min(...clusterCells.map(c => c.y));
          const maxY = Math.max(...clusterCells.map(c => c.y));

          buildings.push({
            id: `building_${family}_${instanceCounter++}`,
            family,
            bounds: {
              minX,
              minY,
              maxX,
              maxY,
              width: maxX - minX + 1,
              height: maxY - minY + 1
            },
            cells: clusterCells,
            doorPositions: clusterCells.filter(c => c.role === 'doorway').map(c => ({ x: c.x, y: c.y })),
            interiorPositions: clusterCells
              .filter(c => c.role === 'interior_floor' || c.role === 'doorway')
              .map(c => ({ x: c.x, y: c.y })),
            isCutawayActive: false
          });
        }
      }
    }

    return buildings;
  }

  private static resolveCellVisuals(
    token: string,
    semantic: SemanticTileDefinition,
    biome: BiomeDefinition,
    segmentOverrides?: Record<string, TileVisualConfig>
  ): { ground: string | number; object: string | number | null } {
    const defaultGroundFrame = biome.tileVisuals['...']?.frame ?? biome.proceduralFill.passableGround[0]?.frame ?? 0;

    // 1. Segment-level cascading overrides
    const override = segmentOverrides?.[token];
    if (override) {
      if (semantic.layer === 'ground') {
        return { ground: override.frame, object: null };
      }
      return { ground: defaultGroundFrame, object: override.frame };
    }

    // 2. Building components
    if (semantic.isBuildingComponent) {
      const buildingConfig = biome.buildingVisuals[semantic.buildingFamily || ''];
      const floorFrame = buildingConfig?.floorFrame ?? defaultGroundFrame;

      if (semantic.buildingRole === 'interior_floor') {
        return { ground: floorFrame, object: null };
      }
      if (semantic.buildingRole === 'doorway') {
        return { ground: floorFrame, object: buildingConfig?.doorFrame ?? null };
      }
      if (semantic.buildingRole === 'back_wall') {
        const backWall = buildingConfig?.backWallFrame ?? biome.tileVisuals['#s1']?.frame ?? null;
        return { ground: floorFrame, object: backWall };
      }
      if (semantic.buildingRole === 'facade') {
        // Facade overlay & cutaway fading is managed by GridMap's BuildingController;
        // underneath, use facadeFloorFrame (if configured) to visually distinguish non-walkable walls from interior floor.
        return { ground: buildingConfig?.facadeFloorFrame ?? floorFrame, object: null };
      }
    }

    // 3. Direct biome visual entry
    const visual = biome.tileVisuals[token];
    if (visual) {
      if (semantic.layer === 'ground') {
        return { ground: visual.frame, object: null };
      }
      return { ground: defaultGroundFrame, object: visual.frame };
    }

    // 4. Default layer fallback
    return { ground: defaultGroundFrame, object: null };
  }
}
