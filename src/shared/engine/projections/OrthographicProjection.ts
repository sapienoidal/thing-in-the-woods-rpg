import {
  CompassDirection,
  Footprint,
  GridBounds,
  GridPoint,
  GridProjection,
  ScreenPoint,
  UNIT_FOOTPRINT
} from './GridProjection';

export interface OrthographicProjectionOptions {
  tileWidth?: number;
  tileHeight?: number;
  originX?: number;
  originY?: number;
}

/**
 * Standard 2D Orthographic (top-down / flat rectangular grid) projection.
 * Maps grid cell (gx, gy) to its center pixel coordinate so sprites with centered
 * or bottom-centered origins align naturally.
 */
export class OrthographicProjection implements GridProjection {
  public readonly type = 'orthographic' as const;
  public tileWidth: number;
  public tileHeight: number;
  public originX: number;
  public originY: number;

  constructor(options: OrthographicProjectionOptions = {}) {
    this.tileWidth = options.tileWidth ?? 48;
    this.tileHeight = options.tileHeight ?? 48;
    this.originX = options.originX ?? 0;
    this.originY = options.originY ?? 0;
  }

  public gridToScreen(gx: number, gy: number): ScreenPoint {
    return {
      x: this.originX + (gx + 0.5) * this.tileWidth,
      y: this.originY + (gy + 0.5) * this.tileHeight
    };
  }

  public screenToGrid(worldX: number, worldY: number): GridPoint {
    return {
      x: Math.floor((worldX - this.originX) / this.tileWidth),
      y: Math.floor((worldY - this.originY) / this.tileHeight)
    };
  }

  public getVisibleGridBounds(
    minScreenX: number,
    maxScreenX: number,
    minScreenY: number,
    maxScreenY: number
  ): GridBounds {
    return {
      minGx: Math.floor((minScreenX - this.originX) / this.tileWidth) - 1,
      maxGx: Math.ceil((maxScreenX - this.originX) / this.tileWidth) + 1,
      minGy: Math.floor((minScreenY - this.originY) / this.tileHeight) - 1,
      maxGy: Math.ceil((maxScreenY - this.originY) / this.tileHeight) + 1
    };
  }

  public getCellPolygon(gx: number, gy: number, footprint: Footprint = UNIT_FOOTPRINT): ScreenPoint[] {
    const left = this.originX + gx * this.tileWidth;
    const top = this.originY + gy * this.tileHeight;
    const right = left + footprint.width * this.tileWidth;
    const bottom = top + footprint.height * this.tileHeight;

    return [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom }
    ];
  }

  public getGroundDepth(_gx: number, gy: number): number {
    return gy;
  }

  public getObjectDepth(_gx: number, gy: number, footprint: Footprint = UNIT_FOOTPRINT): number {
    return 1000 + (gy + footprint.height - 1) * 10 + 2;
  }

  public getEntityDepth(_gx: number, gy: number): number {
    return 1000 + gy * 10 + 5;
  }

  public getActionMarkerPolygon(screenX: number, screenY: number, isTravel: boolean): ScreenPoint[] {
    const half = isTravel ? 16 : 13;
    return [
      { x: screenX - half, y: screenY - half },
      { x: screenX + half, y: screenY - half },
      { x: screenX + half, y: screenY + half },
      { x: screenX - half, y: screenY + half }
    ];
  }

  public calculateDirection(dx: number, dy: number, fallback: CompassDirection): CompassDirection {
    if (dx > 0 && dy === 0) return 'e';
    if (dx < 0 && dy === 0) return 'w';
    if (dx === 0 && dy > 0) return 's';
    if (dx === 0 && dy < 0) return 'n';
    if (dx > 0 && dy > 0) return 'se';
    if (dx < 0 && dy < 0) return 'nw';
    if (dx > 0 && dy < 0) return 'ne';
    if (dx < 0 && dy > 0) return 'sw';
    return fallback;
  }

  public isBehindObject(
    actorX: number,
    actorY: number,
    objX: number,
    objY: number,
    footprint: Footprint = UNIT_FOOTPRINT
  ): boolean {
    // In 2D top-down/3/4 perspective, an actor immediately north of a tall tile may be occluded
    return (
      actorX >= objX &&
      actorX < objX + footprint.width &&
      actorY === objY - 1
    );
  }
}

