/**
 * GridProjection.ts
 *
 * Rendering-projection contract shared across all hosted games.
 * Allows the same semantic tile, biome, segment, realm, streaming, pathfinding,
 * cutaway, and editor systems to render in Isometric 2.5D or Orthographic 2D grids.
 */

export type ProjectionType = 'isometric' | 'orthographic';
export type CompassDirection = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface GridPoint {
  x: number;
  y: number;
}

export interface GridBounds {
  minGx: number;
  maxGx: number;
  minGy: number;
  maxGy: number;
}

export interface Footprint {
  width: number;
  height: number;
  anchorOffsetX: number;
  anchorOffsetY: number;
}

export const UNIT_FOOTPRINT: Footprint = {
  width: 1,
  height: 1,
  anchorOffsetX: 0,
  anchorOffsetY: 0
};

export interface GridProjection {
  readonly type: ProjectionType;
  tileWidth: number;
  tileHeight: number;
  originX: number;
  originY: number;

  /** Convert continuous or discrete grid coordinates to world/screen pixel coordinates. */
  gridToScreen(gx: number, gy: number): ScreenPoint;

  /** Convert world/screen pixel coordinates to discrete grid cell coordinates. */
  screenToGrid(worldX: number, worldY: number): GridPoint;

  /** Compute candidate grid bounds overlapping the given screen/world viewport rectangle. */
  getVisibleGridBounds(
    minScreenX: number,
    maxScreenX: number,
    minScreenY: number,
    maxScreenY: number
  ): GridBounds;

  /** Return polygon vertices (in screen/world pixels) outlining a cell or multi-tile footprint. */
  getCellPolygon(gx: number, gy: number, footprint?: Footprint): ScreenPoint[];

  /** Depth value for base ground layer at (gx, gy). */
  getGroundDepth(gx: number, gy: number): number;

  /** Depth value for overlay objects/structures at (gx, gy). */
  getObjectDepth(gx: number, gy: number, footprint?: Footprint): number;

  /** Depth value for dynamic entities/characters at (gx, gy). */
  getEntityDepth(gx: number, gy: number): number;

  /** Polygon vertices for an interactive/travel badge centered at a screen coordinate. */
  getActionMarkerPolygon(screenX: number, screenY: number, isTravel: boolean): ScreenPoint[];

  /** Convert grid movement delta (dx, dy) into an 8-directional compass string. */
  calculateDirection(dx: number, dy: number, fallback: CompassDirection): CompassDirection;

  /** Determine whether an actor at (actorX, actorY) is visually occluded behind an object at (objX, objY). */
  isBehindObject(
    actorX: number,
    actorY: number,
    objX: number,
    objY: number,
    footprint?: Footprint
  ): boolean;
}

