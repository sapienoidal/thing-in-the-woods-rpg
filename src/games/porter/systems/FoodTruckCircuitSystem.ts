import Phaser from 'phaser';

export interface FoodTruckBayConfig {
  id: 'parkside' | 'arts_row' | 'downtown';
  name: string;
  shortLabel: string;
  densityLabel: string;
  lotRect: { minX: number; minY: number; maxX: number; maxY: number };
  /** Grid center of the 4x2 parked truck body (gridToScreen coords). */
  parkCenter: { x: number; y: number };
  /** Walkable tile right in front of the North Serving Window. */
  windowGrid: { x: number; y: number };
  /** Serving window cell where Cousin Toby leans out (inside north half of truck). */
  tobyGrid: { x: number; y: number };
  /** Clockwise road waypoints from this bay to the next bay. */
  routeToNext: Array<{ x: number; y: number }>;
}

export interface FoodTruckStatusSnapshot {
  active: boolean;
  state: 'parked' | 'driving';
  currentBayId: FoodTruckBayConfig['id'];
  currentBayName: string;
  nextBayName: string;
  secondsRemaining: number;
  truckGrid: { x: number; y: number };
  windowGrid: { x: number; y: number };
  targetBayWindowGrid: { x: number; y: number };
}

export const FOOD_TRUCK_BAYS: FoodTruckBayConfig[] = [
  {
    id: 'parkside',
    name: 'Parkside Vendor Lot',
    shortLabel: 'Parkside (Low-Density)',
    densityLabel: 'Low-Density Park',
    lotRect: { minX: 9, minY: 33, maxX: 16, maxY: 38 },
    parkCenter: { x: 12.5, y: 36.5 },
    windowGrid: { x: 13, y: 35 },
    tobyGrid: { x: 13, y: 36 },
    routeToNext: [
      { x: 12.5, y: 30.5 },
      { x: 6.5, y: 30.5 },
      { x: 6.5, y: 11.5 },
      { x: 21.5, y: 11.5 },
      { x: 21.5, y: 16.5 }
    ]
  },
  {
    id: 'arts_row',
    name: 'Arts Row Vendor Lot',
    shortLabel: 'Arts Row (Mid-Density)',
    densityLabel: 'Mid-Density Arts',
    lotRect: { minX: 18, minY: 13, maxX: 25, maxY: 18 },
    parkCenter: { x: 21.5, y: 16.5 },
    windowGrid: { x: 22, y: 15 },
    tobyGrid: { x: 22, y: 16 },
    routeToNext: [
      { x: 21.5, y: 11.5 },
      { x: 49.5, y: 11.5 },
      { x: 49.5, y: 25.5 },
      { x: 43.5, y: 25.5 }
    ]
  },
  {
    id: 'downtown',
    name: 'Downtown Plaza Vendor Lot',
    shortLabel: 'Downtown (High-Density)',
    densityLabel: 'High-Density Plaza',
    lotRect: { minX: 40, minY: 22, maxX: 47, maxY: 27 },
    parkCenter: { x: 43.5, y: 25.5 },
    windowGrid: { x: 44, y: 24 },
    tobyGrid: { x: 44, y: 25 },
    routeToNext: [
      { x: 49.5, y: 25.5 },
      { x: 49.5, y: 30.5 },
      { x: 12.5, y: 30.5 },
      { x: 12.5, y: 36.5 }
    ]
  }
];

const PARK_DURATION_SEC = 50;
const TRUCK_DRIVE_SPEED_PX = 135;

/**
 * Simulates Cousin Toby's refurbished catering food truck touring clockwise around
 * the multi-density Chapter 4 circuit, parking on a live schedule at each Vendor Parking Bay.
 */
export class FoodTruckCircuitSystem {
  private scene: Phaser.Scene;
  private tileSize: number;
  private onTruckClick: () => void;
  private onBayChanged?: (bay: FoodTruckBayConfig, state: 'parked' | 'driving') => void;

  private active: boolean = false;
  private bayIndex: number = 0;
  private state: 'parked' | 'driving' = 'parked';
  private parkTimerSec: number = PARK_DURATION_SEC;

  private truckX: number = 0;
  private truckY: number = 0;
  private driveWaypoints: Array<{ x: number; y: number }> = [];
  private driveWpIndex: number = 0;

  private lotGraphics: Phaser.GameObjects.Graphics;
  private truckSprite?: Phaser.GameObjects.Image;
  private tobySprite?: Phaser.GameObjects.Image;
  private statusTag?: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    tileSize: number,
    onTruckClick: () => void,
    onBayChanged?: (bay: FoodTruckBayConfig, state: 'parked' | 'driving') => void
  ) {
    this.scene = scene;
    this.tileSize = tileSize;
    this.onTruckClick = onTruckClick;
    this.onBayChanged = onBayChanged;
    this.lotGraphics = scene.add.graphics().setDepth(920);
  }

  private gridCenterToPx(gx: number, gy: number): { x: number; y: number } {
    return {
      x: (gx + 0.5) * this.tileSize,
      y: (gy + 0.5) * this.tileSize
    };
  }

  public isActive(): boolean {
    return this.active;
  }

  public isParked(): boolean {
    return this.active && this.state === 'parked';
  }

  public getCurrentBay(): FoodTruckBayConfig {
    return FOOD_TRUCK_BAYS[this.bayIndex];
  }

  public getNextBay(): FoodTruckBayConfig {
    return FOOD_TRUCK_BAYS[(this.bayIndex + 1) % FOOD_TRUCK_BAYS.length];
  }

  public setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (!active) {
      this.destroyVisuals();
      this.lotGraphics.clear();
      return;
    }
    this.reset(0);
  }

  public reset(startBayIndex: number = 0) {
    this.bayIndex = ((startBayIndex % FOOD_TRUCK_BAYS.length) + FOOD_TRUCK_BAYS.length) % FOOD_TRUCK_BAYS.length;
    this.state = 'parked';
    this.parkTimerSec = PARK_DURATION_SEC;
    this.driveWaypoints = [];
    this.driveWpIndex = 0;

    const bay = this.getCurrentBay();
    const pos = this.gridCenterToPx(bay.parkCenter.x, bay.parkCenter.y);
    this.truckX = pos.x;
    this.truckY = pos.y;

    this.ensureVisuals();
    this.drawVendorLots();
    this.syncSprites(0);
  }

  /**
   * Immediately departs the current bay and drives to the next Vendor Parking Bay on the circuit.
   */
  public departNow() {
    if (!this.active || this.state === 'driving') return;
    const bay = this.getCurrentBay();
    this.state = 'driving';
    this.parkTimerSec = 0;
    this.driveWaypoints = bay.routeToNext.map(pt => this.gridCenterToPx(pt.x, pt.y));
    this.driveWpIndex = 0;
    this.onBayChanged?.(this.getNextBay(), 'driving');
    this.drawVendorLots();
    this.syncSprites(0);
  }

  private destroyVisuals() {
    this.truckSprite?.destroy();
    this.truckSprite = undefined;
    this.tobySprite?.destroy();
    this.tobySprite = undefined;
    this.statusTag?.destroy();
    this.statusTag = undefined;
  }

  private ensureVisuals() {
    if (!this.truckSprite) {
      this.truckSprite = this.scene.add
        .image(this.truckX, this.truckY, 'pt_toby_food_truck')
        .setOrigin(0.5, 0.5)
        .setDepth(1395)
        .setInteractive({ useHandCursor: true });
      this.truckSprite.on('pointerdown', () => this.onTruckClick());
    }
    if (!this.tobySprite) {
      this.tobySprite = this.scene.add
        .image(this.truckX, this.truckY, 'pt_npc_toby')
        .setOrigin(0.5, 0.5)
        .setDepth(1425)
        .setInteractive({ useHandCursor: true });
      this.tobySprite.on('pointerdown', () => this.onTruckClick());
    }
    if (!this.statusTag) {
      this.statusTag = this.scene.add
        .text(this.truckX, this.truckY - 56, "🚚 TOBY'S TRUCK", {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          padding: { x: 6, y: 2 }
        })
        .setOrigin(0.5)
        .setDepth(1720);
    }
  }

  private drawVendorLots() {
    this.lotGraphics.clear();
    if (!this.active) return;

    const s = this.tileSize;
    const activeBayIdx = this.state === 'parked' ? this.bayIndex : (this.bayIndex + 1) % FOOD_TRUCK_BAYS.length;

    FOOD_TRUCK_BAYS.forEach((bay, idx) => {
      const r = bay.lotRect;
      const x0 = r.minX * s;
      const y0 = r.minY * s;
      const w = (r.maxX - r.minX + 1) * s;
      const h = (r.maxY - r.minY + 1) * s;
      const isHighlighted = idx === activeBayIdx;

      // Painted lot perimeter curb
      this.lotGraphics.lineStyle(2, isHighlighted ? 0xfbbf24 : 0xe2e8f0, isHighlighted ? 0.72 : 0.45);
      this.lotGraphics.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);

      // White vendor stall divider lines
      const truckMinX = bay.parkCenter.x - 1.5;
      const truckMaxX = bay.parkCenter.x + 2.5;
      const stallTopY = (bay.parkCenter.y - 0.5) * s;
      const stallBotY = (r.maxY + 0.85) * s;
      this.lotGraphics.lineStyle(2, 0xf8fafc, 0.52);
      this.lotGraphics.lineBetween(truckMinX * s - 8, stallTopY, truckMinX * s - 8, stallBotY);
      this.lotGraphics.lineBetween(truckMaxX * s + 8, stallTopY, truckMaxX * s + 8, stallBotY);

      // Concrete wheel stops in adjacent stalls
      this.lotGraphics.fillStyle(0xcbd5e1, 0.8);
      this.lotGraphics.fillRoundedRect((r.minX + 0.25) * s, (r.maxY + 0.4) * s, 1.3 * s, 5, 2);
      this.lotGraphics.fillRoundedRect((r.maxX - 0.55) * s, (r.maxY + 0.4) * s, 1.3 * s, 5, 2);

      // Walk-up order window mat directly north of the truck's serving window
      const matX = (bay.windowGrid.x - 0.45) * s;
      const matY = (bay.windowGrid.y + 0.12) * s;
      this.lotGraphics.fillStyle(isHighlighted ? 0xfbbf24 : 0x94a3b8, isHighlighted ? 0.18 : 0.08);
      this.lotGraphics.fillRoundedRect(matX, matY, 1.85 * s, 0.76 * s, 6);
      this.lotGraphics.lineStyle(1.5, isHighlighted ? 0xfde047 : 0x94a3b8, isHighlighted ? 0.85 : 0.45);
      this.lotGraphics.strokeRoundedRect(matX, matY, 1.85 * s, 0.76 * s, 6);
    });
  }

  public update(deltaSec: number) {
    if (!this.active) return;

    if (this.state === 'parked') {
      this.parkTimerSec -= deltaSec;
      if (this.parkTimerSec <= 0) {
        this.departNow();
        return;
      }
      this.syncSprites(0);
      return;
    }

    // Driving along clockwise road waypoints to the next Vendor Parking Bay
    const target = this.driveWaypoints[this.driveWpIndex];
    if (!target) {
      this.arriveAtNextBay();
      return;
    }

    const dx = target.x - this.truckX;
    const dy = target.y - this.truckY;
    const dist = Math.hypot(dx, dy);
    const step = TRUCK_DRIVE_SPEED_PX * deltaSec;

    let headingRad = 0;
    if (dist > 0.5) {
      // Texture cab faces WEST (negative X), so angle = atan2(-dy, -dx)
      headingRad = Math.atan2(-dy, -dx);
    }

    if (dist <= step) {
      this.truckX = target.x;
      this.truckY = target.y;
      this.driveWpIndex += 1;
      if (this.driveWpIndex >= this.driveWaypoints.length) {
        this.arriveAtNextBay();
        return;
      }
    } else if (dist > 0.01) {
      this.truckX += (dx / dist) * step;
      this.truckY += (dy / dist) * step;
    }

    this.syncSprites(headingRad);
  }

  private arriveAtNextBay() {
    this.bayIndex = (this.bayIndex + 1) % FOOD_TRUCK_BAYS.length;
    this.state = 'parked';
    this.parkTimerSec = PARK_DURATION_SEC;
    this.driveWaypoints = [];
    this.driveWpIndex = 0;
    const bay = this.getCurrentBay();
    const pos = this.gridCenterToPx(bay.parkCenter.x, bay.parkCenter.y);
    this.truckX = pos.x;
    this.truckY = pos.y;
    this.drawVendorLots();
    this.syncSprites(0);
    this.onBayChanged?.(bay, 'parked');
  }

  private syncSprites(headingRad: number) {
    if (!this.truckSprite || !this.tobySprite || !this.statusTag) return;

    this.truckSprite.setPosition(this.truckX, this.truckY - (this.state === 'parked' ? 4 : 0));
    this.truckSprite.setRotation(this.state === 'parked' ? 0 : headingRad);

    if (this.state === 'parked') {
      const bay = this.getCurrentBay();
      const nextBay = this.getNextBay();
      const tobyPos = this.gridCenterToPx(bay.tobyGrid.x, bay.tobyGrid.y);
      this.tobySprite.setVisible(true);
      this.tobySprite.setPosition(tobyPos.x, tobyPos.y - 14);

      const secLeft = Math.max(0, Math.ceil(this.parkTimerSec));
      const departingSoon = secLeft <= 10;
      this.statusTag.setPosition(this.truckX, this.truckY - 58);
      this.statusTag.setText(
        departingSoon
          ? `🔔 ROLLING TO ${nextBay.name.replace(' Vendor Lot', '').toUpperCase()} IN ${secLeft}s!`
          : `🚚 TOBY'S TRUCK · ORDER WINDOW (${secLeft}s)`
      );
      this.statusTag.setColor(departingSoon ? '#fb923c' : '#fca5a5');
    } else {
      const nextBay = this.getNextBay();
      this.tobySprite.setVisible(false);
      this.statusTag.setPosition(this.truckX, this.truckY - 52);
      this.statusTag.setText(`🚚 ROLLING → ${nextBay.name.replace(' Vendor Lot', '').toUpperCase()}`);
      this.statusTag.setColor('#fde047');
    }
  }

  /**
   * Solid obstacle footprint for the 4x2 parked truck so the player walks around the outside
   * and talks through the north serving window (empty bays remain completely walkable!).
   */
  public isBlockedAtPixel(px: number, py: number, playerRadius: number = 11): boolean {
    if (!this.active || this.state !== 'parked') return false;
    const halfW = this.tileSize * 2.0 - 4;
    const halfH = this.tileSize * 1.0 - 4;
    return (
      Math.abs(px - this.truckX) < halfW + playerRadius &&
      Math.abs(py - this.truckY) < halfH + playerRadius
    );
  }

  /**
   * Checks whether the player is standing outside the NORTH serving window of the currently parked truck.
   * Rejects standing behind or beside the truck, or while Toby is driving between bays!
   */
  public isPlayerAtServingWindow(px: number, py: number, maxDistPx: number): boolean {
    if (!this.active || this.state !== 'parked') return false;
    const bay = this.getCurrentBay();
    const tobyPos = this.gridCenterToPx(bay.tobyGrid.x, bay.tobyGrid.y);
    // Player must be on the north (serving-window) side of the truck body
    const truckNorthEdgeY = this.truckY - this.tileSize * 0.9;
    if (py > truckNorthEdgeY + 8) return false;
    return Phaser.Math.Distance.Between(px, py, tobyPos.x, tobyPos.y) <= maxDistPx;
  }

  /**
   * Returns true if the world click coordinate landed inside the currently parked truck body.
   */
  public isPointOnTruck(worldX: number, worldY: number): boolean {
    if (!this.active) return false;
    return Math.abs(worldX - this.truckX) <= this.tileSize * 2.1 && Math.abs(worldY - this.truckY) <= this.tileSize * 1.15;
  }

  public getLiveTruckScreenPos(): { x: number; y: number } {
    return { x: this.truckX, y: this.truckY };
  }

  public getLiveTruckGridPos(): { x: number; y: number } {
    return {
      x: this.truckX / this.tileSize - 0.5,
      y: this.truckY / this.tileSize - 0.5
    };
  }

  public getActiveWindowGrid(): { x: number; y: number } {
    return this.state === 'parked' ? { ...this.getCurrentBay().windowGrid } : { ...this.getNextBay().windowGrid };
  }

  public getStatusSnapshot(): FoodTruckStatusSnapshot {
    const cur = this.getCurrentBay();
    const next = this.getNextBay();
    return {
      active: this.active,
      state: this.state,
      currentBayId: cur.id,
      currentBayName: cur.name,
      nextBayName: next.name,
      secondsRemaining: this.state === 'parked' ? Math.max(0, Math.ceil(this.parkTimerSec)) : 0,
      truckGrid: this.getLiveTruckGridPos(),
      windowGrid: { ...cur.windowGrid },
      targetBayWindowGrid: this.state === 'parked' ? { ...cur.windowGrid } : { ...next.windowGrid }
    };
  }
}
