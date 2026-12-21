import {
  CompassDirection,
  Footprint,
  GridBounds,
  GridPoint,
  GridProjection,
  ScreenPoint,
  UNIT_FOOTPRINT
} from './GridProjection';

export interface IsometricProjectionOptions {
  tileWidth?: number;
  tileHeight?: number;
  originX?: number;
  originY?: number;
}

/**
 * Standard 2:1 Diamond Isometric projection.
 */
export class IsometricProjection implements GridProjection {
  public readonly type = 'isometric' as const;
  public tileWidth: number;
  public tileHeight: number;
  public originX: number;
  public originY: number;

  constructor(options: IsometricProjectionOptions = {}) {
    this.tileWidth = options.tileWidth ?? 64;
    this.tileHeight = options.tileHeight ?? 32;
    this.originX = options.originX ?? 400;
    this.originY = options.originY ?? 80;
  }

  public gridToScreen(gx: number, gy: number): ScreenPoint {
    return {
      x: this.originX + (gx - gy) * (this.tileWidth / 2),
      y: this.originY + (gx + gy) * (this.tileHeight / 2)
    };
  }

  public screenToGrid(worldX: number, worldY: number): GridPoint {
    const adjX = worldX - this.originX;
    const adjY = worldY - this.originY;

    const x = Math.floor((adjX / (this.tileWidth / 2) + adjY / (this.tileHeight / 2)) / 2);
    const y = Math.floor((adjY / (this.tileHeight / 2) - adjX / (this.tileWidth / 2)) / 2);

    return { x, y };
  }

  public getVisibleGridBounds(
    minScreenX: number,
    maxScreenX: number,
    minScreenY: number,
    maxScreenY: number
  ): GridBounds {
    const uMin = (minScreenX - this.originX) / (this.tileWidth / 2);
    const uMax = (maxScreenX - this.originX) / (this.tileWidth / 2);
    const vMin = (minScreenY - this.originY) / (this.tileHeight / 2);
    const vMax = (maxScreenY - this.originY) / (this.tileHeight / 2);

    return {
      minGx: Math.floor((uMin + vMin) / 2) - 1,
      maxGx: Math.ceil((uMax + vMax) / 2) + 1,
      minGy: Math.floor((vMin - uMax) / 2) - 1,
      maxGy: Math.ceil((vMax - uMin) / 2) + 1
    };
  }

  public getCellPolygon(gx: number, gy: number, footprint: Footprint = UNIT_FOOTPRINT): ScreenPoint[] {
    const halfW = this.tileWidth / 2;
    const halfH = this.tileHeight / 2;

    if (footprint.width === 1 && footprint.height === 1) {
      const center = this.gridToScreen(gx, gy);
      return [
        { x: center.x, y: center.y - halfH },
        { x: center.x + halfW, y: center.y },
        { x: center.x, y: center.y + halfH },
        { x: center.x - halfW, y: center.y }
      ];
    }

    const topPos = this.gridToScreen(gx, gy);
    const rightPos = this.gridToScreen(gx + footprint.width - 1, gy);
    const bottomPos = this.gridToScreen(gx + footprint.width - 1, gy + footprint.height - 1);
    const leftPos = this.gridToScreen(gx, gy + footprint.height - 1);

    return [
      { x: topPos.x, y: topPos.y - halfH },
      { x: rightPos.x + halfW, y: rightPos.y },
      { x: bottomPos.x, y: bottomPos.y + halfH },
      { x: leftPos.x - halfW, y: leftPos.y }
    ];
  }

  public getGroundDepth(gx: number, gy: number): number {
    return gx + gy;
  }

  public getObjectDepth(gx: number, gy: number, footprint: Footprint = UNIT_FOOTPRINT): number {
    return 1000 + (gx + footprint.width - 1 + gy + footprint.height - 1) * 10 + 2;
  }

  public getEntityDepth(gx: number, gy: number): number {
    return 1000 + (gx + gy) * 10 + 5;
  }

  public getActionMarkerPolygon(screenX: number, screenY: number, isTravel: boolean): ScreenPoint[] {
    const badgeW = isTravel ? 20 : 16;
    const badgeH = isTravel ? 14 : 12;
    return [
      { x: screenX, y: screenY - badgeH },
      { x: screenX + badgeW, y: screenY },
      { x: screenX, y: screenY + badgeH },
      { x: screenX - badgeW, y: screenY }
    ];
  }

  public calculateDirection(dx: number, dy: number, fallback: CompassDirection): CompassDirection {
    if (dx > 0 && dy === 0) return 'se';
    if (dx < 0 && dy === 0) return 'nw';
    if (dx === 0 && dy > 0) return 'sw';
    if (dx === 0 && dy < 0) return 'ne';
    if (dx > 0 && dy > 0) return 's';
    if (dx < 0 && dy < 0) return 'n';
    if (dx > 0 && dy < 0) return 'e';
    if (dx < 0 && dy > 0) return 'w';
    return fallback;
  }

  public isBehindObject(
    actorX: number,
    actorY: number,
    objX: number,
    objY: number,
    footprint: Footprint = UNIT_FOOTPRINT
  ): boolean {
    return (
      actorX <= objX + footprint.width - 1 &&
      actorY <= objY + footprint.height - 1 &&
      actorX + actorY >= objX + objY - 2
    );
  }
}

