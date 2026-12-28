import Phaser from 'phaser';
import { PorterScenarioConfig } from '../config/realms';

export type SignalColor = 'GREEN' | 'YELLOW' | 'RED';
export type TrafficViolationKind = 'none' | 'jaywalking' | 'red_light';

export interface TrafficViolationCheck {
  kind: TrafficViolationKind;
  streetName?: string;
}

export interface IntersectionRuntime {
  id: string;
  streetName: string;
  westboundRow: number;
  eastboundRow: number;
  initialPhaseOffsetSec: number;
  nsGreenDurationSec: number;
  ewGreenDurationSec: number;
  yellowDurationSec: number;
  broken: boolean;
  nsColor: SignalColor;
  ewColor: SignalColor;
  secondsToNextChange: number;
}

export interface Vehicle {
  id: string;
  axis: 'ns' | 'ew';
  dir: 1 | -1; // +1 = East or South, -1 = West or North
  laneIndex: number; // grid col (for ns) or grid row (for ew)
  x: number;
  y: number;
  baseSpeed: number;
  currentSpeed: number;
  halfW: number;
  halfH: number;
  sprite: Phaser.GameObjects.Image;
}

/**
 * Deterministic real-time traffic & signal simulation for Porter.
 * Resets cleanly to exact initial phases and vehicle positions on every Groundhog Day restart.
 */
export class TrafficSystem {
  private scene: Phaser.Scene;
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private minGridCol: number;
  private maxGridCol: number;
  private minGridRow: number;
  private maxGridRow: number;

  private intersections: IntersectionRuntime[] = [];
  private vehicles: Vehicle[] = [];
  private signalGraphics: Phaser.GameObjects.Graphics;
  private streetLabels: Phaser.GameObjects.Text[] = [];
  private elapsedSec: number = 0;
  private roadChecker?: (gx: number, gy: number) => boolean;

  constructor(
    scene: Phaser.Scene,
    scenario: PorterScenarioConfig,
    tileSize: number,
    mapCols: number,
    mapRows: number,
    roadChecker?: (gx: number, gy: number) => boolean
  ) {
    this.scene = scene;
    this.scenario = scenario;
    this.tileSize = tileSize;
    this.minGridCol = 0;
    this.maxGridCol = mapCols - 1;
    this.minGridRow = 0;
    this.maxGridRow = mapRows - 1;
    this.roadChecker = roadChecker;

    this.signalGraphics = scene.add.graphics().setDepth(1600);
    this.initIntersections();
    this.createStreetLabels();
    this.reset();
  }

  public setWorldBounds(bounds: { minX: number; maxX: number; minY: number; maxY: number }) {
    this.minGridCol = bounds.minX;
    this.maxGridCol = bounds.maxX;
    this.minGridRow = bounds.minY;
    this.maxGridRow = bounds.maxY;
  }

  public setBrokenIntersections(brokenIds: string[]) {
    const brokenSet = new Set(brokenIds);
    for (const inter of this.intersections) {
      inter.broken = brokenSet.has(inter.id);
    }
  }

  private initIntersections() {
    this.intersections = this.scenario.intersections.map(cfg => ({
      id: cfg.id,
      streetName: cfg.streetName,
      westboundRow: cfg.westboundRow,
      eastboundRow: cfg.eastboundRow,
      initialPhaseOffsetSec: cfg.initialPhaseOffsetSec,
      nsGreenDurationSec: cfg.nsGreenDurationSec,
      ewGreenDurationSec: cfg.ewGreenDurationSec,
      yellowDurationSec: cfg.yellowDurationSec,
      broken: Boolean(cfg.broken),
      nsColor: 'GREEN',
      ewColor: 'RED',
      secondsToNextChange: cfg.nsGreenDurationSec
    }));
  }

  private createStreetLabels() {
    const labelX = (this.scenario.westSidewalkCol - 2.6) * this.tileSize;
    for (const inter of this.intersections) {
      const y = (inter.westboundRow + 1) * this.tileSize;
      const label = this.scene.add
        .text(labelX, y - 34, inter.streetName.toUpperCase(), {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e2e8f0',
          backgroundColor: 'rgba(15, 23, 42, 0.78)',
          padding: { x: 5, y: 2 }
        })
        .setDepth(1700);
      this.streetLabels.push(label);
    }
  }

  public reset() {
    this.elapsedSec = 0;
    this.clearVehicles();
    this.spawnInitialVehicles();
    this.updateSignals(0);
    this.drawSignals();
  }

  private clearVehicles() {
    for (const v of this.vehicles) {
      if (v.sprite?.active) v.sprite.destroy();
    }
    this.vehicles = [];
  }

  private spawnInitialVehicles() {
    const s = this.tileSize;
    const colors = ['pt_car_blue', 'pt_car_cream', 'pt_car_sage', 'pt_car_coral'];
    let idx = 0;

    // 1. Slow neighborhood East-West vehicles spaced cleanly across the active world corridor
    const ewMin = this.minGridCol - 4;
    const ewMax = this.maxGridCol + 5;
    const ewSpan = ewMax - ewMin;
    const ewCount = Math.max(4, Math.round(ewSpan / 8.5));
    const ewSpacing = ewSpan / ewCount;

    for (const inter of this.intersections) {
      // Westbound lane (dir = -1, moving left)
      for (let k = 0; k < ewCount; k++) {
        const startCol = ewMin + 2.0 + k * ewSpacing;
        this.spawnVehicle({
          id: `car_${idx}`,
          axis: 'ew',
          dir: -1,
          laneIndex: inter.westboundRow,
          x: startCol * s,
          y: (inter.westboundRow + 0.5) * s,
          baseSpeed: 76 + (idx % 3) * 6,
          textureKey: colors[idx % colors.length]
        });
        idx++;
      }

      // Eastbound lane (dir = +1, moving right)
      for (let k = 0; k < ewCount; k++) {
        const startCol = ewMin + 5.5 + k * ewSpacing;
        this.spawnVehicle({
          id: `car_${idx}`,
          axis: 'ew',
          dir: 1,
          laneIndex: inter.eastboundRow,
          x: startCol * s,
          y: (inter.eastboundRow + 0.5) * s,
          baseSpeed: 74 + (idx % 3) * 6,
          textureKey: colors[idx % colors.length]
        });
        idx++;
      }
    }

    // 2. Slow neighborhood North-South vehicles along Maple Ave
    const sbCol = this.scenario.southboundLaneCol;
    const nbCol = this.scenario.northboundLaneCol;

    const sbStartRows = [-2.0, 8.0, 18.0, 27.5, 37.5];
    for (const r of sbStartRows) {
      this.spawnVehicle({
        id: `car_${idx}`,
        axis: 'ns',
        dir: 1,
        laneIndex: sbCol,
        x: (sbCol + 0.5) * s,
        y: r * s,
        baseSpeed: 84,
        textureKey: colors[idx % colors.length]
      });
      idx++;
    }

    const nbStartRows = [4.0, 14.5, 24.5, 34.0, 44.5];
    for (const r of nbStartRows) {
      this.spawnVehicle({
        id: `car_${idx}`,
        axis: 'ns',
        dir: -1,
        laneIndex: nbCol,
        x: (nbCol + 0.5) * s,
        y: r * s,
        baseSpeed: 84,
        textureKey: colors[idx % colors.length]
      });
      idx++;
    }
  }

  private spawnVehicle(cfg: {
    id: string;
    axis: 'ns' | 'ew';
    dir: 1 | -1;
    laneIndex: number;
    x: number;
    y: number;
    baseSpeed: number;
    textureKey: string;
  }) {
    const sprite = this.scene.add.image(cfg.x, cfg.y, cfg.textureKey).setOrigin(0.5, 0.5).setDepth(1450);

    // Orient car texture (drawn facing East by default)
    if (cfg.axis === 'ew') {
      sprite.setAngle(cfg.dir === 1 ? 0 : 180);
    } else {
      sprite.setAngle(cfg.dir === 1 ? 90 : -90);
    }

    const isHorizontal = cfg.axis === 'ew';
    this.vehicles.push({
      id: cfg.id,
      axis: cfg.axis,
      dir: cfg.dir,
      laneIndex: cfg.laneIndex,
      x: cfg.x,
      y: cfg.y,
      baseSpeed: cfg.baseSpeed,
      currentSpeed: cfg.baseSpeed,
      halfW: isHorizontal ? 19 : 11,
      halfH: isHorizontal ? 11 : 19,
      sprite
    });
  }

  public update(deltaSec: number) {
    this.elapsedSec += deltaSec;
    this.updateSignals(this.elapsedSec);
    this.updateVehicles(deltaSec);
    this.drawSignals();
  }

  private updateSignals(elapsed: number) {
    for (const inter of this.intersections) {
      if (inter.broken) {
        inter.nsColor = 'YELLOW';
        inter.ewColor = 'YELLOW';
        inter.secondsToNextChange = 0;
        continue;
      }

      const cycle =
        inter.nsGreenDurationSec +
        inter.yellowDurationSec +
        inter.ewGreenDurationSec +
        inter.yellowDurationSec;
      const t = (elapsed + inter.initialPhaseOffsetSec) % cycle;

      const t1 = inter.nsGreenDurationSec;
      const t2 = t1 + inter.yellowDurationSec;
      const t3 = t2 + inter.ewGreenDurationSec;

      if (t < t1) {
        inter.nsColor = 'GREEN';
        inter.ewColor = 'RED';
        inter.secondsToNextChange = t1 - t;
      } else if (t < t2) {
        inter.nsColor = 'YELLOW';
        inter.ewColor = 'RED';
        inter.secondsToNextChange = t2 - t;
      } else if (t < t3) {
        inter.nsColor = 'RED';
        inter.ewColor = 'GREEN';
        inter.secondsToNextChange = t3 - t;
      } else {
        inter.nsColor = 'RED';
        inter.ewColor = 'YELLOW';
        inter.secondsToNextChange = cycle - t;
      }
    }
  }

  private updateVehicles(deltaSec: number) {
    const s = this.tileSize;
    // Wrap vehicles 5 full tiles beyond the active neighborhood edges so spawn/despawn is always off-screen
    const offscreenPad = 5 * s;
    const minX = this.minGridCol * s - offscreenPad;
    const maxX = (this.maxGridCol + 1) * s + offscreenPad;
    const minY = this.minGridRow * s - offscreenPad;
    const maxY = (this.maxGridRow + 1) * s + offscreenPad;

    const westStopCol = this.scenario.westSidewalkCol - 0.65;
    const eastStopCol = this.scenario.eastSidewalkCol + 1.65;

    for (const v of this.vehicles) {
      let mustStop = false;

      // 1. Check upcoming red/yellow signal stop line
      if (v.axis === 'ew') {
        const inter = this.intersections.find(
          i => i.westboundRow === v.laneIndex || i.eastboundRow === v.laneIndex
        );
        if (inter && !inter.broken && inter.ewColor !== 'GREEN') {
          const stopX = v.dir === 1 ? westStopCol * s : eastStopCol * s;
          const distToStop = (stopX - v.x) * v.dir;
          if (distToStop >= 0 && distToStop <= 38) {
            mustStop = true;
          }
        }
      } else {
        // NS car on Maple Ave: check every intersection ahead
        for (const inter of this.intersections) {
          if (inter.broken || inter.nsColor === 'GREEN') continue;
          const stopY = v.dir === 1 ? (inter.westboundRow - 1.1) * s : (inter.eastboundRow + 2.1) * s;
          const distToStop = (stopY - v.y) * v.dir;
          if (distToStop >= 0 && distToStop <= 38) {
            mustStop = true;
            break;
          }
        }
      }

      // 2. Check safe following distance behind any vehicle in the same lane
      if (!mustStop) {
        for (const other of this.vehicles) {
          if (other === v || other.axis !== v.axis || other.dir !== v.dir || other.laneIndex !== v.laneIndex) {
            continue;
          }
          const delta = v.axis === 'ew' ? (other.x - v.x) * v.dir : (other.y - v.y) * v.dir;
          if (delta > 0 && delta < 62) {
            mustStop = true;
            break;
          }
        }
      }

      const targetSpeed = mustStop ? 0 : v.baseSpeed;
      v.currentSpeed = Phaser.Math.Linear(v.currentSpeed, targetSpeed, Math.min(1, deltaSec * 8));

      if (v.axis === 'ew') {
        v.x += v.dir * v.currentSpeed * deltaSec;
        if (v.dir === 1 && v.x > maxX) v.x = minX;
        if (v.dir === -1 && v.x < minX) v.x = maxX;
      } else {
        v.y += v.dir * v.currentSpeed * deltaSec;
        if (v.dir === 1 && v.y > maxY) v.y = minY;
        if (v.dir === -1 && v.y < minY) v.y = maxY;
      }

      v.sprite.setPosition(v.x, v.y);

      // Defensive guard: never render a vehicle over a non-road cell inside world bounds
      if (this.roadChecker) {
        const gx = Math.floor(v.x / s);
        const gy = Math.floor(v.y / s);
        const inBounds =
          gx >= this.minGridCol && gx <= this.maxGridCol && gy >= this.minGridRow && gy <= this.maxGridRow;
        v.sprite.setVisible(!inBounds || this.roadChecker(gx, gy));
      }
    }
  }

  private drawSignals() {
    this.signalGraphics.clear();
    const s = this.tileSize;

    const colorHex = (c: SignalColor) =>
      c === 'GREEN' ? 0x22c55e : c === 'YELLOW' ? 0xf59e0b : 0xef4444;

    const wCol = this.scenario.westSidewalkCol;
    const sbCol = this.scenario.southboundLaneCol;
    const eCol = this.scenario.eastSidewalkCol;

    for (const inter of this.intersections) {
      const blinkOn = !inter.broken || Math.floor(this.elapsedSec * 2.6) % 2 === 0;
      const nsHex = inter.broken ? (blinkOn ? 0xf59e0b : 0x451a03) : colorHex(inter.nsColor);
      const ewHex = inter.broken ? (blinkOn ? 0xf59e0b : 0x451a03) : colorHex(inter.ewColor);

      const topY = inter.westboundRow * s;
      const botY = (inter.eastboundRow + 1) * s;

      // Pedestrians walking NORTH/SOUTH follow nsColor
      this.signalGraphics.fillStyle(nsHex, 0.85);
      this.signalGraphics.fillRoundedRect(wCol * s + 6, topY - 6, s - 12, 5, 2);
      this.signalGraphics.fillRoundedRect(wCol * s + 6, botY + 1, s - 12, 5, 2);
      this.signalGraphics.fillRoundedRect(eCol * s + 6, topY - 6, s - 12, 5, 2);
      this.signalGraphics.fillRoundedRect(eCol * s + 6, botY + 1, s - 12, 5, 2);

      // Pedestrians crossing EAST/WEST across Maple Ave follow ewColor
      this.signalGraphics.fillStyle(ewHex, 0.85);
      this.signalGraphics.fillRoundedRect(sbCol * s - 5, (inter.westboundRow - 1) * s + 8, 5, s - 16, 2);
      this.signalGraphics.fillRoundedRect(eCol * s, (inter.westboundRow - 1) * s + 8, 5, s - 16, 2);
      this.signalGraphics.fillRoundedRect(sbCol * s - 5, (inter.eastboundRow + 1) * s + 8, 5, s - 16, 2);
      this.signalGraphics.fillRoundedRect(eCol * s, (inter.eastboundRow + 1) * s + 8, 5, s - 16, 2);

      // Corner signal lamp housings (NW and SE corners of intersection)
      const lampPositions = [
        { x: (wCol + 0.85) * s, y: (inter.westboundRow - 0.15) * s },
        { x: (eCol + 0.15) * s, y: (inter.eastboundRow + 1.15) * s }
      ];
      for (const pos of lampPositions) {
        this.signalGraphics.fillStyle(0x0f172a, 0.95);
        this.signalGraphics.fillCircle(pos.x, pos.y, 9);
        this.signalGraphics.lineStyle(1.5, 0x475569, 1);
        this.signalGraphics.strokeCircle(pos.x, pos.y, 9);
        // Split lamp: top half NS signal, bottom half EW signal
        this.signalGraphics.fillStyle(nsHex, 1);
        this.signalGraphics.fillCircle(pos.x, pos.y - 3, 3.2);
        this.signalGraphics.fillStyle(ewHex, 1);
        this.signalGraphics.fillCircle(pos.x, pos.y + 3, 3.2);
      }
    }
  }

  public checkCollision(playerX: number, playerY: number, playerRadius: number = 11): Vehicle | null {
    for (const v of this.vehicles) {
      // Only treat moving or encroaching cars as near-miss hazards
      const dx = Math.abs(playerX - v.x);
      const dy = Math.abs(playerY - v.y);
      if (dx < v.halfW + playerRadius - 3 && dy < v.halfH + playerRadius - 3) {
        return v;
      }
    }
    return null;
  }

  public getIntersections(): IntersectionRuntime[] {
    return this.intersections;
  }

  public getNearestIntersectionAhead(playerGridY: number): IntersectionRuntime | undefined {
    const ahead = this.intersections
      .filter(i => i.eastboundRow <= playerGridY + 1)
      .sort((a, b) => b.eastboundRow - a.eastboundRow);
    return ahead[0] ?? this.intersections[0];
  }

  /**
   * Evaluates whether standing at grid cell (gx, gy) with semantic token violates traffic rules:
   * - '=rd' or '=in': jaywalking (outside crosswalks / cutting through intersection center)
   * - '=cw' (N/S crosswalk): red_light if that cross-street's N/S pedestrian phase is RED
   * - '=ce' (E/W crosswalk): red_light if that cross-street's E/W pedestrian phase is RED
   * Green & Yellow (clearing) phases and broken intersections incur no citation.
   */
  public getViolationAt(_gx: number, gy: number, token: string): TrafficViolationCheck {
    if (token === '=rd' || token === '=in') {
      return { kind: 'jaywalking' };
    }

    if (token === '=cw') {
      const inter = this.intersections.find(
        i => gy === i.westboundRow || gy === i.eastboundRow
      );
      if (inter && !inter.broken && inter.nsColor === 'RED') {
        return { kind: 'red_light', streetName: inter.streetName };
      }
      return { kind: 'none' };
    }

    if (token === '=ce') {
      const inter = this.intersections.find(
        i => gy === i.westboundRow - 1 || gy === i.eastboundRow + 1
      );
      if (inter && !inter.broken && inter.ewColor === 'RED') {
        return { kind: 'red_light', streetName: inter.streetName };
      }
      return { kind: 'none' };
    }

    return { kind: 'none' };
  }
}
