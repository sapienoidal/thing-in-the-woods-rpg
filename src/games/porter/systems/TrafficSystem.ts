import Phaser from 'phaser';
import { PorterScenarioConfig, PorterZoneId } from '../config/realms';

export type SignalColor = 'GREEN' | 'YELLOW' | 'RED';
export type TrafficViolationKind = 'none' | 'jaywalking' | 'red_light';

export interface TrafficViolationCheck {
  kind: TrafficViolationKind;
  streetName?: string;
}

export interface IntersectionRuntime {
  id: string;
  streetName: string;
  westboundRows: number[];
  eastboundRows: number[];
  minRow: number;
  maxRow: number;
  speedMultiplier: number;
  requiredZone?: PorterZoneId;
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
  /** Transient high-speed boulevard flyer that shoots through post-throng green windows and despawns off-screen. */
  isFlyer?: boolean;
  /** Chapter 2 rogue driver ignoring a RED signal and blasting through the intersection. */
  isRedLightRunner?: boolean;
  runnerEvaluatedInterId?: string;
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
  private active: boolean = true;

  private intersections: IntersectionRuntime[] = [];
  private unlockedZones: Set<PorterZoneId> = new Set();
  private vehicles: Vehicle[] = [];
  private signalGraphics: Phaser.GameObjects.Graphics;
  private streetLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private elapsedSec: number = 0;
  private flyerSeq: number = 0;
  private ewGreenElapsedByInter: Map<string, number> = new Map();
  private flyerCooldownByInter: Map<string, number> = new Map();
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

  public setActive(active: boolean) {
    this.active = active;
    if (!active) {
      this.clearVehicles();
      this.signalGraphics.clear();
      for (const lbl of this.streetLabels.values()) {
        lbl.setVisible(false);
      }
      return;
    }
    for (const inter of this.intersections) {
      const lbl = this.streetLabels.get(inter.id);
      if (lbl) lbl.setVisible(this.isIntersectionActive(inter));
    }
    if (this.vehicles.length === 0) {
      this.reset();
    }
  }

  public setScenario(scenario: PorterScenarioConfig) {
    if (this.scenario.id === scenario.id) return;
    for (const lbl of this.streetLabels.values()) {
      lbl.destroy();
    }
    this.streetLabels.clear();
    this.scenario = scenario;
    this.initIntersections();
    this.createStreetLabels();
    if (this.active) {
      this.reset();
    }
  }

  public setUnlockedZones(zones: PorterZoneId[]) {
    this.unlockedZones = new Set(zones);
    for (const inter of this.intersections) {
      const lbl = this.streetLabels.get(inter.id);
      if (lbl) lbl.setVisible(this.active && this.isIntersectionActive(inter));
    }
  }

  private isIntersectionActive(inter: IntersectionRuntime): boolean {
    return !inter.requiredZone || this.unlockedZones.has(inter.requiredZone);
  }

  public setBrokenIntersections(brokenIds: string[]) {
    const brokenSet = new Set(brokenIds);
    for (const inter of this.intersections) {
      inter.broken = brokenSet.has(inter.id);
    }
  }

  private initIntersections() {
    this.intersections = this.scenario.intersections.map(cfg => {
      const allRows = [...cfg.westboundRows, ...cfg.eastboundRows];
      return {
        id: cfg.id,
        streetName: cfg.streetName,
        westboundRows: [...cfg.westboundRows],
        eastboundRows: [...cfg.eastboundRows],
        minRow: Math.min(...allRows),
        maxRow: Math.max(...allRows),
        speedMultiplier: cfg.speedMultiplier ?? 1,
        requiredZone: cfg.requiredZone,
        initialPhaseOffsetSec: cfg.initialPhaseOffsetSec,
        nsGreenDurationSec: cfg.nsGreenDurationSec,
        ewGreenDurationSec: cfg.ewGreenDurationSec,
        yellowDurationSec: cfg.yellowDurationSec,
        broken: Boolean(cfg.broken),
        nsColor: 'GREEN',
        ewColor: 'RED',
        secondsToNextChange: cfg.nsGreenDurationSec
      };
    });
  }

  private createStreetLabels() {
    const labelX = (this.scenario.westSidewalkCol - 2.6) * this.tileSize;
    for (const inter of this.intersections) {
      const midY = ((inter.minRow + inter.maxRow + 1) / 2) * this.tileSize;
      const isEstate = Boolean(this.scenario.estateMode);
      const isExpress = !isEstate && inter.speedMultiplier > 1.3;
      const text = isEstate
        ? `${inter.streetName.toUpperCase()} · GOLF CARTS`
        : isExpress
          ? `${inter.streetName.toUpperCase()} · 4-LANE`
          : inter.streetName.toUpperCase();
      const label = this.scene.add
        .text(labelX, midY - 34, text, {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: isEstate ? '#a7f3d0' : isExpress ? '#fde047' : '#e2e8f0',
          backgroundColor: isEstate
            ? 'rgba(6, 78, 59, 0.86)'
            : isExpress
              ? 'rgba(127, 29, 29, 0.86)'
              : 'rgba(15, 23, 42, 0.78)',
          padding: { x: 5, y: 2 }
        })
        .setDepth(1700)
        .setVisible(this.isIntersectionActive(inter));
      this.streetLabels.set(inter.id, label);
    }
  }

  public reset() {
    this.elapsedSec = 0;
    this.flyerSeq = 0;
    this.ewGreenElapsedByInter.clear();
    this.flyerCooldownByInter.clear();
    this.clearVehicles();
    if (!this.active) {
      this.signalGraphics.clear();
      return;
    }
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
    const colors = this.scenario.estateMode
      ? ['pt_golf_cart', 'pt_golf_cart_cream', 'pt_estate_shuttle', 'pt_golf_cart']
      : ['pt_car_blue', 'pt_car_cream', 'pt_car_sage', 'pt_car_coral'];
    let idx = 0;

    // 1. East-West vehicles across all active cross-streets (supports multi-lane express boulevards!)
    const ewMin = this.minGridCol - 4;
    const ewMax = this.maxGridCol + 5;
    const ewSpan = ewMax - ewMin;

    for (const inter of this.intersections) {
      if (!this.isIntersectionActive(inter)) continue;

      const isMultiLane = inter.westboundRows.length + inter.eastboundRows.length >= 4;
      const laneSpacingTarget = isMultiLane ? 6.6 : 8.5;
      const ewCount = Math.max(4, Math.round(ewSpan / laneSpacingTarget));
      const ewSpacing = ewSpan / ewCount;

      // Westbound lanes (dir = -1, moving left)
      inter.westboundRows.forEach((row, laneIdx) => {
        // Inner express lane (higher index in westboundRows) travels slightly faster than outer curb lane
        const expressBoost = laneIdx > 0 ? 1.15 : 1.0;
        const lanePhaseShift = laneIdx * 3.1;
        for (let k = 0; k < ewCount; k++) {
          const startCol = ewMin + 2.0 + lanePhaseShift + k * ewSpacing;
          const wrappedCol = ewMin + (((startCol - ewMin) % ewSpan) + ewSpan) % ewSpan;
          this.spawnVehicle({
            id: `car_${idx}`,
            axis: 'ew',
            dir: -1,
            laneIndex: row,
            x: wrappedCol * s,
            y: (row + 0.5) * s,
            baseSpeed: Math.round((76 + (idx % 3) * 6) * inter.speedMultiplier * expressBoost),
            textureKey: colors[idx % colors.length]
          });
          idx++;
        }
      });

      // Eastbound lanes (dir = +1, moving right)
      inter.eastboundRows.forEach((row, laneIdx) => {
        // Inner express lane (laneIdx === 0 on eastbound side, closest to center divider) travels slightly faster
        const expressBoost = inter.eastboundRows.length > 1 && laneIdx === 0 ? 1.15 : 1.0;
        const lanePhaseShift = laneIdx * 3.4;
        for (let k = 0; k < ewCount; k++) {
          const startCol = ewMin + 5.5 + lanePhaseShift + k * ewSpacing;
          const wrappedCol = ewMin + (((startCol - ewMin) % ewSpan) + ewSpan) % ewSpan;
          this.spawnVehicle({
            id: `car_${idx}`,
            axis: 'ew',
            dir: 1,
            laneIndex: row,
            x: wrappedCol * s,
            y: (row + 0.5) * s,
            baseSpeed: Math.round((74 + (idx % 3) * 6) * inter.speedMultiplier * expressBoost),
            textureKey: colors[idx % colors.length]
          });
          idx++;
        }
      });
    }

    // 2. North-South vehicles along the main avenue (supports both 2-lane and 4-lane express avenues!)
    const sbCols = this.scenario.southboundCols ?? [this.scenario.southboundLaneCol];
    const nbCols = this.scenario.northboundCols ?? [this.scenario.northboundLaneCol];
    const aveMult = this.scenario.avenueSpeedMultiplier ?? 1.0;
    const nsMin = this.minGridRow - 2.5;
    const nsMax = this.maxGridRow + 2.5;
    const nsSpan = nsMax - nsMin;
    const isFourLaneAve = sbCols.length + nbCols.length >= 4;
    const nsCount = Math.max(5, Math.round(nsSpan / (isFourLaneAve ? 7.6 : 9.8)));
    const nsSpacing = nsSpan / nsCount;

    sbCols.forEach((sbCol, laneIdx) => {
      const expressBoost = laneIdx > 0 ? 1.16 : 1.0;
      const phaseShift = laneIdx * 3.2;
      for (let k = 0; k < nsCount; k++) {
        const r = nsMin + 0.5 + phaseShift + k * nsSpacing;
        const wrappedR = nsMin + (((r - nsMin) % nsSpan) + nsSpan) % nsSpan;
        this.spawnVehicle({
          id: `car_${idx}`,
          axis: 'ns',
          dir: 1,
          laneIndex: sbCol,
          x: (sbCol + 0.5) * s,
          y: wrappedR * s,
          baseSpeed: Math.round((84 + (idx % 3) * 6) * aveMult * expressBoost),
          textureKey: colors[idx % colors.length]
        });
        idx++;
      }
    });

    nbCols.forEach((nbCol, laneIdx) => {
      const expressBoost = nbCols.length > 1 && laneIdx === 0 ? 1.16 : 1.0;
      const phaseShift = laneIdx * 3.4;
      for (let k = 0; k < nsCount; k++) {
        const r = nsMin + 5.0 + phaseShift + k * nsSpacing;
        const wrappedR = nsMin + (((r - nsMin) % nsSpan) + nsSpan) % nsSpan;
        this.spawnVehicle({
          id: `car_${idx}`,
          axis: 'ns',
          dir: -1,
          laneIndex: nbCol,
          x: (nbCol + 0.5) * s,
          y: wrappedR * s,
          baseSpeed: Math.round((84 + (idx % 3) * 6) * aveMult * expressBoost),
          textureKey: colors[idx % colors.length]
        });
        idx++;
      }
    });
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
    isFlyer?: boolean;
  }) {
    const sprite = this.scene.add
      .image(cfg.x, cfg.y, cfg.textureKey)
      .setOrigin(0.5, 0.5)
      .setDepth(cfg.isFlyer ? 1455 : 1450);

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
      halfW: isHorizontal ? (cfg.isFlyer ? 20 : 19) : 11,
      halfH: isHorizontal ? (cfg.isFlyer ? 10 : 11) : 19,
      isFlyer: cfg.isFlyer,
      sprite
    });
  }

  public update(deltaSec: number) {
    if (!this.active) return;
    this.elapsedSec += deltaSec;
    this.updateSignals(this.elapsedSec);
    this.updateBoulevardFlyers(deltaSec);
    this.updateVehicles(deltaSec);
    this.drawSignals();
  }

  /**
   * Spawns unpredictable high-speed sports-car flyers on active 4-lane boulevards (Grand Blvd)
   * during green windows after the piled-up throng has cleared—punishing reckless red-light Frogger dashes.
   */
  private updateBoulevardFlyers(deltaSec: number) {
    const s = this.tileSize;
    const offscreenPad = 4 * s;
    const spawnLeftX = this.minGridCol * s - offscreenPad;
    const spawnRightX = (this.maxGridCol + 1) * s + offscreenPad;
    const westStopX = (this.scenario.westSidewalkCol - 0.65) * s;
    const eastStopX = (this.scenario.eastSidewalkCol + 1.65) * s;

    for (const inter of this.intersections) {
      if (!this.isIntersectionActive(inter)) continue;
      const isFourLane = inter.westboundRows.length + inter.eastboundRows.length >= 4;
      if (!isFourLane) continue;

      if (!inter.broken && inter.ewColor !== 'GREEN') {
        if ((this.ewGreenElapsedByInter.get(inter.id) ?? 0) > 0 || !this.flyerCooldownByInter.has(inter.id)) {
          this.flyerCooldownByInter.set(inter.id, Math.random() * 0.65);
        }
        this.ewGreenElapsedByInter.set(inter.id, 0);
        continue;
      }

      const greenElapsed = (this.ewGreenElapsedByInter.get(inter.id) ?? 0) + deltaSec;
      this.ewGreenElapsedByInter.set(inter.id, greenElapsed);

      // Wait until the piled-up throng has started clearing the intersection before sending flyers
      if (!inter.broken && (greenElapsed < 1.1 || inter.secondsToNextChange < 0.7)) {
        continue;
      }

      const nextCd = (this.flyerCooldownByInter.get(inter.id) ?? 0.4) - deltaSec;
      if (nextCd > 0) {
        this.flyerCooldownByInter.set(inter.id, nextCd);
        continue;
      }

      // Schedule next randomized flyer check
      const cdMin = inter.broken ? 2.4 : 0.95;
      const cdSpan = inter.broken ? 2.2 : 1.15;
      this.flyerCooldownByInter.set(inter.id, cdMin + Math.random() * cdSpan);

      // Keep flyer timing genuinely unpredictable
      if (Math.random() > (inter.broken ? 0.65 : 0.8)) continue;

      // Cap simultaneous active flyers on this boulevard so they stay punchy and readable
      const activeFlyers = this.vehicles.filter(
        v => v.isFlyer && (inter.westboundRows.includes(v.laneIndex) || inter.eastboundRows.includes(v.laneIndex))
      ).length;
      if (activeFlyers >= 2) continue;

      // Build shuffled list of all 4 lanes
      const candidates: Array<{ row: number; dir: 1 | -1 }> = [
        ...inter.westboundRows.map(row => ({ row, dir: -1 as const })),
        ...inter.eastboundRows.map(row => ({ row, dir: 1 as const }))
      ];
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }

      for (const cand of candidates) {
        const spawnX = cand.dir === 1 ? spawnLeftX : spawnRightX;
        const stopX = cand.dir === 1 ? westStopX : eastStopX;
        const distToStop = Math.abs(stopX - spawnX);

        // Verify the throng in this lane has cleared the approach so the flyer rips through at full speed
        let laneClear = true;
        for (const other of this.vehicles) {
          if (other.axis !== 'ew' || other.laneIndex !== cand.row || other.dir !== cand.dir) continue;
          const distAhead = (other.x - spawnX) * cand.dir;
          if (distAhead < -80) continue;
          // Reject if any car is stopped/crawling on the approach or close enough to slow the flyer before the intersection
          if (distAhead < distToStop * 0.6 || (distAhead < distToStop + 48 && other.currentSpeed < 95)) {
            laneClear = false;
            break;
          }
        }
        if (!laneClear) continue;

        const flyerSpeed = Math.round(385 + Math.random() * 70); // 385–455 px/s — fastest cars in the game
        const textureKey = Math.random() < 0.55 ? 'pt_car_speedster_red' : 'pt_car_speedster_yellow';
        this.flyerSeq += 1;
        this.spawnVehicle({
          id: `flyer_${this.flyerSeq}`,
          axis: 'ew',
          dir: cand.dir,
          laneIndex: cand.row,
          x: spawnX,
          y: (cand.row + 0.5) * s,
          baseSpeed: flyerSpeed,
          textureKey,
          isFlyer: true
        });
        break;
      }
    }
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

    const expiredFlyers: Vehicle[] = [];
    const runnerChance = this.scenario.redLightRunnerChance ?? 0;

    for (const v of this.vehicles) {
      let mustStop = false;
      const isFlyer = Boolean(v.isFlyer);
      const isFast = v.baseSpeed > 120;
      const stopLookahead = isFlyer ? 96 : isFast ? 56 : 38;
      const followGap = isFlyer ? 88 : isFast ? 74 : 62;

      const hasCarBlockingAhead = (gapPx: number): boolean => {
        for (const other of this.vehicles) {
          if (other === v || other.axis !== v.axis || other.dir !== v.dir || other.laneIndex !== v.laneIndex) {
            continue;
          }
          const delta = v.axis === 'ew' ? (other.x - v.x) * v.dir : (other.y - v.y) * v.dir;
          if (delta > 0 && delta < gapPx) {
            return true;
          }
        }
        return false;
      };

      const isMovingAtCruise = v.currentSpeed >= v.baseSpeed * 0.65;

      // 1. Check upcoming red/yellow signal stop line (high-speed flyers blast through yellow and only stop for full RED)
      if (v.axis === 'ew') {
        const inter = this.intersections.find(
          i =>
            this.isIntersectionActive(i) &&
            (i.westboundRows.includes(v.laneIndex) || i.eastboundRows.includes(v.laneIndex))
        );
        const signalBlocks = isFlyer ? inter?.ewColor === 'RED' : inter?.ewColor !== 'GREEN';
        if (inter && !inter.broken && signalBlocks) {
          const stopX = v.dir === 1 ? westStopCol * s : eastStopCol * s;
          const distToStop = (stopX - v.x) * v.dir;
          const minStopDist = isFlyer ? 24 : 0;
          if (distToStop >= minStopDist && distToStop <= stopLookahead) {
            if (!isFlyer && runnerChance > 0) {
              if (v.runnerEvaluatedInterId !== inter.id) {
                v.runnerEvaluatedInterId = inter.id;
                // Only cars already moving at cruising speed with a clear lane ahead can blow through a yellow/red light
                if (isMovingAtCruise && !hasCarBlockingAhead(followGap + 36) && Math.random() < runnerChance) {
                  v.isRedLightRunner = true;
                  v.sprite.setTint(0xfca5a5);
                }
              }
              if (!v.isRedLightRunner) {
                mustStop = true;
              }
            } else {
              mustStop = true;
            }
          }
        }
        // Clear runner evaluation once well past the intersection
        if (v.runnerEvaluatedInterId) {
          const clearX =
            v.dir === 1 ? (this.scenario.eastSidewalkCol + 2.5) * s : (this.scenario.westSidewalkCol - 1.5) * s;
          if ((v.dir === 1 && v.x > clearX) || (v.dir === -1 && v.x < clearX)) {
            v.isRedLightRunner = false;
            v.runnerEvaluatedInterId = undefined;
            v.sprite.clearTint();
          }
        }
      } else {
        // NS car on main avenue: check every active intersection ahead
        for (const inter of this.intersections) {
          if (!this.isIntersectionActive(inter) || inter.broken || inter.nsColor === 'GREEN') continue;
          const stopY = v.dir === 1 ? (inter.minRow - 1.1) * s : (inter.maxRow + 2.1) * s;
          const distToStop = (stopY - v.y) * v.dir;
          if (distToStop >= 0 && distToStop <= stopLookahead) {
            if (runnerChance > 0) {
              if (v.runnerEvaluatedInterId !== inter.id) {
                v.runnerEvaluatedInterId = inter.id;
                // Only cars already moving at cruising speed with a clear lane ahead can blow through a yellow/red light
                if (isMovingAtCruise && !hasCarBlockingAhead(followGap + 36) && Math.random() < runnerChance) {
                  v.isRedLightRunner = true;
                  v.sprite.setTint(0xfca5a5);
                }
              }
              if (v.isRedLightRunner) {
                continue;
              }
            }
            mustStop = true;
            break;
          }
        }
        if (v.runnerEvaluatedInterId) {
          const evalInter = this.intersections.find(i => i.id === v.runnerEvaluatedInterId);
          if (evalInter) {
            const clearY = v.dir === 1 ? (evalInter.maxRow + 2.8) * s : (evalInter.minRow - 1.8) * s;
            if ((v.dir === 1 && v.y > clearY) || (v.dir === -1 && v.y < clearY)) {
              v.isRedLightRunner = false;
              v.runnerEvaluatedInterId = undefined;
              v.sprite.clearTint();
            }
          }
        }
      }

      // 2. Check safe following distance behind any vehicle in the same lane
      if (!mustStop && hasCarBlockingAhead(followGap)) {
        mustStop = true;
        // If blocked by stopped traffic ahead, abort any red-light run so the car never floors it from a dead stop
        if (v.isRedLightRunner) {
          v.isRedLightRunner = false;
          v.sprite.clearTint();
        }
      }

      const targetSpeed = mustStop ? 0 : v.isRedLightRunner ? v.baseSpeed * 1.32 : v.baseSpeed;
      const accelRate = isFlyer ? 14 : isFast ? 10 : 8;
      v.currentSpeed = Phaser.Math.Linear(v.currentSpeed, targetSpeed, Math.min(1, deltaSec * accelRate));

      if (v.axis === 'ew') {
        v.x += v.dir * v.currentSpeed * deltaSec;
        if (isFlyer) {
          if ((v.dir === 1 && v.x > maxX) || (v.dir === -1 && v.x < minX)) {
            expiredFlyers.push(v);
            continue;
          }
        } else {
          if (v.dir === 1 && v.x > maxX) {
            v.x = minX;
            v.isRedLightRunner = false;
            v.runnerEvaluatedInterId = undefined;
            v.sprite.clearTint();
          }
          if (v.dir === -1 && v.x < minX) {
            v.x = maxX;
            v.isRedLightRunner = false;
            v.runnerEvaluatedInterId = undefined;
            v.sprite.clearTint();
          }
        }
      } else {
        v.y += v.dir * v.currentSpeed * deltaSec;
        if (v.dir === 1 && v.y > maxY) {
          v.y = minY;
          v.isRedLightRunner = false;
          v.runnerEvaluatedInterId = undefined;
          v.sprite.clearTint();
        }
        if (v.dir === -1 && v.y < minY) {
          v.y = maxY;
          v.isRedLightRunner = false;
          v.runnerEvaluatedInterId = undefined;
          v.sprite.clearTint();
        }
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

    if (expiredFlyers.length > 0) {
      const expiredSet = new Set(expiredFlyers);
      for (const f of expiredFlyers) {
        if (f.sprite?.active) f.sprite.destroy();
      }
      this.vehicles = this.vehicles.filter(v => !expiredSet.has(v));
    }
  }

  private drawSignals() {
    this.signalGraphics.clear();
    const s = this.tileSize;

    const colorHex = (c: SignalColor) =>
      c === 'GREEN' ? 0x22c55e : c === 'YELLOW' ? 0xf59e0b : 0xef4444;

    const wCol = this.scenario.westSidewalkCol;
    const sbCols = this.scenario.southboundCols ?? [this.scenario.southboundLaneCol];
    const nbCols = this.scenario.northboundCols ?? [this.scenario.northboundLaneCol];
    const sbCol = sbCols[0];
    const eCol = this.scenario.eastSidewalkCol;

    // Vertical double-yellow median along 4-lane N/S express avenues (Metro Midtown!)
    if (sbCols.length >= 2 && nbCols.length >= 2) {
      const medianX = (sbCols[sbCols.length - 1] + 1) * s;
      this.signalGraphics.lineStyle(2, 0xfacc15, 0.85);
      const activeInters = this.intersections
        .filter(i => this.isIntersectionActive(i))
        .sort((a, b) => a.minRow - b.minRow);
      let cursorY = this.minGridRow * s;
      for (const inter of activeInters) {
        const segEndY = (inter.minRow - 1) * s;
        if (segEndY > cursorY) {
          this.signalGraphics.lineBetween(medianX - 2, cursorY, medianX - 2, segEndY);
          this.signalGraphics.lineBetween(medianX + 2, cursorY, medianX + 2, segEndY);
        }
        cursorY = (inter.maxRow + 2) * s;
      }
      const bottomY = (this.maxGridRow + 1) * s;
      if (bottomY > cursorY) {
        this.signalGraphics.lineBetween(medianX - 2, cursorY, medianX - 2, bottomY);
        this.signalGraphics.lineBetween(medianX + 2, cursorY, medianX + 2, bottomY);
      }
    }

    for (const inter of this.intersections) {
      if (!this.isIntersectionActive(inter)) continue;

      const blinkOn = !inter.broken || Math.floor(this.elapsedSec * 2.6) % 2 === 0;
      const nsHex = inter.broken ? (blinkOn ? 0xf59e0b : 0x451a03) : colorHex(inter.nsColor);
      const ewHex = inter.broken ? (blinkOn ? 0xf59e0b : 0x451a03) : colorHex(inter.ewColor);

      const topY = inter.minRow * s;
      const botY = (inter.maxRow + 1) * s;

      // Private Botanical Estate carriage crossings are unsignalized: render subtle golden yield bands instead of city traffic lights
      if (this.scenario.estateMode) {
        this.signalGraphics.fillStyle(0xfbbf24, 0.45);
        this.signalGraphics.fillRoundedRect(wCol * s + 8, topY - 4, s - 16, 3, 1.5);
        this.signalGraphics.fillRoundedRect(wCol * s + 8, botY + 1, s - 16, 3, 1.5);
        this.signalGraphics.fillRoundedRect(eCol * s + 8, topY - 4, s - 16, 3, 1.5);
        this.signalGraphics.fillRoundedRect(eCol * s + 8, botY + 1, s - 16, 3, 1.5);
        continue;
      }

      // Double yellow center median line on 4-lane boulevards so fast express lanes read clearly
      if (inter.westboundRows.length >= 2 && inter.eastboundRows.length >= 2) {
        const medianY = (inter.westboundRows[inter.westboundRows.length - 1] + 1) * s;
        this.signalGraphics.lineStyle(2, 0xfacc15, 0.85);
        this.signalGraphics.lineBetween(this.minGridCol * s, medianY - 2, (wCol - 1) * s, medianY - 2);
        this.signalGraphics.lineBetween(this.minGridCol * s, medianY + 2, (wCol - 1) * s, medianY + 2);
        this.signalGraphics.lineBetween((eCol + 2) * s, medianY - 2, (this.maxGridCol + 1) * s, medianY - 2);
        this.signalGraphics.lineBetween((eCol + 2) * s, medianY + 2, (this.maxGridCol + 1) * s, medianY + 2);
      }

      // Pedestrians walking NORTH/SOUTH follow nsColor
      this.signalGraphics.fillStyle(nsHex, 0.85);
      this.signalGraphics.fillRoundedRect(wCol * s + 6, topY - 6, s - 12, 5, 2);
      this.signalGraphics.fillRoundedRect(wCol * s + 6, botY + 1, s - 12, 5, 2);
      this.signalGraphics.fillRoundedRect(eCol * s + 6, topY - 6, s - 12, 5, 2);
      this.signalGraphics.fillRoundedRect(eCol * s + 6, botY + 1, s - 12, 5, 2);

      // Pedestrians crossing EAST/WEST across Maple Ave follow ewColor
      this.signalGraphics.fillStyle(ewHex, 0.85);
      this.signalGraphics.fillRoundedRect(sbCol * s - 5, (inter.minRow - 1) * s + 8, 5, s - 16, 2);
      this.signalGraphics.fillRoundedRect(eCol * s, (inter.minRow - 1) * s + 8, 5, s - 16, 2);
      this.signalGraphics.fillRoundedRect(sbCol * s - 5, (inter.maxRow + 1) * s + 8, 5, s - 16, 2);
      this.signalGraphics.fillRoundedRect(eCol * s, (inter.maxRow + 1) * s + 8, 5, s - 16, 2);

      // Corner signal lamp housings (NW and SE corners of intersection)
      const lampPositions = [
        { x: (wCol + 0.85) * s, y: (inter.minRow - 0.15) * s },
        { x: (eCol + 0.15) * s, y: (inter.maxRow + 1.15) * s }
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

    // Crisp speed-streak motion lines trailing behind high-speed Grand Blvd flyers & pulsing warning rings on red-light runners
    const runnerPulse = 0.55 + Math.sin(this.elapsedSec * 14) * 0.35;
    for (const v of this.vehicles) {
      if (!v.sprite.visible) continue;
      if (v.isRedLightRunner) {
        this.signalGraphics.lineStyle(2.2, 0xf43f5e, runnerPulse);
        this.signalGraphics.strokeRoundedRect(v.x - v.halfW - 3, v.y - v.halfH - 3, (v.halfW + 3) * 2, (v.halfH + 3) * 2, 6);
      }
      if (!v.isFlyer || v.currentSpeed < 260) continue;
      const tailX = v.x - v.dir * 23;
      const streakLen = 20 + Math.min(28, (v.currentSpeed - 260) * 0.14);
      this.signalGraphics.lineStyle(1.6, 0xfef08a, 0.55);
      this.signalGraphics.lineBetween(tailX, v.y - 5, tailX - v.dir * streakLen, v.y - 5);
      this.signalGraphics.lineBetween(tailX, v.y + 5, tailX - v.dir * streakLen, v.y + 5);
      this.signalGraphics.lineStyle(1.2, 0xffffff, 0.42);
      this.signalGraphics.lineBetween(tailX - v.dir * 4, v.y, tailX - v.dir * (streakLen + 10), v.y);
    }
  }

  public checkCollision(playerX: number, playerY: number, playerRadius: number = 11): Vehicle | null {
    if (!this.active) return null;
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
    if (!this.active) return [];
    return this.intersections.filter(i => this.isIntersectionActive(i));
  }

  public getNearestIntersectionAhead(playerGridY: number): IntersectionRuntime | undefined {
    const active = this.getIntersections();
    const ahead = active
      .filter(i => i.maxRow <= playerGridY + 1)
      .sort((a, b) => b.maxRow - a.maxRow);
    return ahead[0] ?? active[0];
  }

  /**
   * Evaluates whether standing at grid cell (gx, gy) with semantic token violates traffic rules:
   * - '=rd' or '=in': jaywalking (outside crosswalks / cutting through intersection center)
   * - '=cw' (N/S crosswalk): red_light if that cross-street's N/S pedestrian phase is RED
   * - '=ce' (E/W crosswalk): red_light if that cross-street's E/W pedestrian phase is RED
   * Green & Yellow (clearing) phases and broken intersections incur no citation.
   */
  public getViolationAt(_gx: number, gy: number, token: string): TrafficViolationCheck {
    if (!this.active || this.scenario.estateMode) return { kind: 'none' };
    if (token === '=rd' || token === '=in') {
      return { kind: 'jaywalking' };
    }

    if (token === '=cw') {
      const inter = this.intersections.find(
        i => this.isIntersectionActive(i) && (i.westboundRows.includes(gy) || i.eastboundRows.includes(gy))
      );
      if (inter && !inter.broken && inter.nsColor === 'RED') {
        return { kind: 'red_light', streetName: inter.streetName };
      }
      return { kind: 'none' };
    }

    if (token === '=ce') {
      const inter = this.intersections.find(
        i => this.isIntersectionActive(i) && (gy === i.minRow - 1 || gy === i.maxRow + 1)
      );
      if (inter && !inter.broken && inter.ewColor === 'RED') {
        return { kind: 'red_light', streetName: inter.streetName };
      }
      return { kind: 'none' };
    }

    return { kind: 'none' };
  }
}
