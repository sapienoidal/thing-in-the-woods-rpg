import Phaser from 'phaser';
import { GridMap, OrthographicProjection } from '../../../shared/engine';
import { createPorterSemantics } from '../config/semantics';
import { createPorterBiomes } from '../config/biomes';
import {
  createPorterRealmManager,
  DeliveryRatingTier,
  MAPLE_AVENUE_SCENARIO,
  PorterScenarioConfig
} from '../config/realms';
import { TrafficSystem, TrafficViolationKind } from '../systems/TrafficSystem';
import { PedestrianSystem } from '../systems/PedestrianSystem';
import { ExposureZone, WeatherMode, WeatherShadeSystem } from '../systems/WeatherShadeSystem';

export type DeliveryPhase = 'awaiting_pickup' | 'in_transit' | 'delivered' | 'failed';

export interface PorterBestRecord {
  bestTimeSec: number;
  worstTimeSec?: number;
  bestTip: number;
  worstTip?: number;
  bestPayout?: number;
  worstPayout?: number;
  bestFines?: number;
  worstFines?: number;
  bestGrade: string;
  worstGrade?: string;
  runsCompleted: number;
}

export interface PorterTelemetry {
  dayLoop: number;
  phase: DeliveryPhase;
  elapsedSec: number;
  stamina: number;
  staminaRate: number;
  inPenaltyZone: boolean;
  packageCondition: number;
  liveTip: number;
  trafficFines: number;
  activeViolation: TrafficViolationKind;
  violationSeconds: number;
  totalPayout: number;
  weather: WeatherMode;
  weatherLabel: string;
  exposure: ExposureZone;
  avenueCrossings: number;
  nearMisses: number;
  nextSignalText: string;
  playerGrid: { x: number; y: number };
  bestRecord: PorterBestRecord | null;
}

export type { DeliveryRatingTier };

export interface PorterPaymentBreakdown {
  baseFee: number;
  conditionPenalty: number;
  tip: number;
  fines: number;
  total: number;
}

export interface PorterPersonalBestFlags {
  time: boolean;
  tip: boolean;
  fines: boolean;
  payout: boolean;
  grade: boolean;
}

export interface PorterDeliverySummary {
  rating: DeliveryRatingTier;
  ratingLabel: string;
  grade: string;
  isNewRecord: boolean;
  newBests: PorterPersonalBestFlags;
  expectedDurationSec: number;
  actualDurationSec: number;
  packageCondition: number;
  avenueCrossings: number;
  violationSeconds: number;
  notesToSelf: string[];
  payment: PorterPaymentBreakdown;
}

export interface PorterDialoguePayload {
  speaker: string;
  role: string;
  text: string;
  deliverySummary?: PorterDeliverySummary;
  actions: Array<{ label: string; primary?: boolean; callback: () => void }>;
}

export interface PorterHUDCallbacks {
  onTelemetry?: (t: PorterTelemetry) => void;
  onLog?: (msg: string, kind?: 'system' | 'pickup' | 'warning' | 'success' | 'danger') => void;
  onDialogue?: (payload: PorterDialoguePayload | null) => void;
}

const STORAGE_KEY = 'PORTER_SCENARIO1_BEST_V1';

/**
 * Porter POC Scene — "Maple Avenue Morning" (Groundhog Day Time-Attack)
 *
 * Smooth continuous movement constrained to the shared 2D orthographic GridMap,
 * with real-time traffic signals & slow neighborhood vehicles, dog walkers,
 * sun-vs-shade stamina drain, near-miss sidewalk retreat penalties, and indoor NPC handoffs.
 */
export class PorterGameScene extends Phaser.Scene {
  private readonly tileSize = 48;
  private readonly scenario: PorterScenarioConfig = MAPLE_AVENUE_SCENARIO;

  private map!: GridMap;
  private traffic!: TrafficSystem;
  private pedestrians!: PedestrianSystem;
  private weatherShade!: WeatherShadeSystem;

  private playerSprite!: Phaser.GameObjects.Image;
  private parcelBadge!: Phaser.GameObjects.Rectangle;
  private originNpcSprite!: Phaser.GameObjects.Image;
  private destNpcSprite!: Phaser.GameObjects.Image;
  private beaconGraphics!: Phaser.GameObjects.Graphics;

  private hud?: PorterHUDCallbacks;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    R: Phaser.Input.Keyboard.Key;
  };

  // Continuous movement & safety state
  private playerX: number = 0;
  private playerY: number = 0;
  private lastSafePos = { x: 0, y: 0 };
  private isRetreating: boolean = false;
  private invulnUntilMs: number = 0;
  private lastGridCell = { x: -1, y: -1 };
  private moveWaypoints: Array<{ x: number; y: number }> = [];
  private moveTargetCell: { gx: number; gy: number } | null = null;
  private stuckTimerSec: number = 0;

  // Delivery & Groundhog Day run state
  private dayLoop: number = 1;
  private phase: DeliveryPhase = 'awaiting_pickup';
  private elapsedSec: number = 0;
  private stamina: number = 100;
  private lastStaminaRate: number = 0;
  private packageCondition: number = 100;
  private avenueCrossings: number = 0;
  private lastAvenueSide: 'east' | 'west' = 'east';
  private nearMisses: number = 0;
  private trafficFines: number = 0;
  private violationSeconds: number = 0;
  private violationTickAccum: number = 0;
  private activeViolation: TrafficViolationKind = 'none';
  private isDialogueOpen: boolean = false;
  private bestRecord: PorterBestRecord | null = null;
  private lastTelemetryPushMs: number = 0;

  constructor() {
    super('PorterGameScene');
  }

  public setHUDCallbacks(hud: PorterHUDCallbacks) {
    this.hud = hud;
  }

  create() {
    this.bestRecord = this.loadBestRecord();

    const semantics = createPorterSemantics();
    const biomes = createPorterBiomes();
    const realmManager = createPorterRealmManager(biomes, semantics);

    const projection = new OrthographicProjection({
      tileWidth: this.tileSize,
      tileHeight: this.tileSize,
      originX: 0,
      originY: 0
    });

    this.map = new GridMap({
      scene: this,
      projection,
      gridWidth: this.scenario.mapCols,
      gridHeight: this.scenario.mapRows,
      biomes,
      semantics,
      realmManager,
      spriteScaleMode: 'tile-fit',
      initialRealmId: this.scenario.realmId,
      frustumMarginX: 200,
      frustumMarginY: 220
    });
    this.map.enableStreaming(true);

    // Real-time neighborhood systems
    this.weatherShade = new WeatherShadeSystem(this, this.scenario, this.tileSize, this.scenario.mapRows);
    this.traffic = new TrafficSystem(
      this,
      this.scenario,
      this.tileSize,
      this.scenario.mapCols,
      this.scenario.mapRows
    );
    this.pedestrians = new PedestrianSystem(this, this.scenario, this.tileSize);

    // Spawn indoor NPCs (Mina at Dispatch, Arthur at Shady Pines Studio)
    const minaPos = this.map.gridToScreen(this.scenario.originNpc.pos.x, this.scenario.originNpc.pos.y);
    this.originNpcSprite = this.add
      .image(minaPos.x, minaPos.y, 'pt_npc_mina')
      .setOrigin(0.5, 0.5)
      .setDepth(1420)
      .setInteractive({ useHandCursor: true });
    this.originNpcSprite.on('pointerdown', () => this.tryInteractWithNPC());

    const arthurPos = this.map.gridToScreen(this.scenario.destinationNpc.pos.x, this.scenario.destinationNpc.pos.y);
    this.destNpcSprite = this.add
      .image(arthurPos.x, arthurPos.y, 'pt_npc_arthur')
      .setOrigin(0.5, 0.5)
      .setDepth(1420)
      .setInteractive({ useHandCursor: true });
    this.destNpcSprite.on('pointerdown', () => this.tryInteractWithNPC());

    this.beaconGraphics = this.add.graphics().setDepth(1650);

    // Spawn player sprite + carried parcel badge
    const spawn = this.map.getPlayerSpawn() ?? { x: 17, y: 36 };
    const spawnScreen = this.map.gridToScreen(spawn.x, spawn.y);
    this.playerSprite = this.add.image(spawnScreen.x, spawnScreen.y, 'pt_courier').setOrigin(0.5, 0.5).setDepth(1500);
    this.parcelBadge = this.add
      .rectangle(spawnScreen.x + 10, spawnScreen.y + 4, 10, 8, 0xd97706)
      .setStrokeStyle(1.5, 0xfef3c7)
      .setDepth(1505)
      .setVisible(false);

    // Clamp camera strictly inside the authored neighborhood so off-screen traffic spawn/despawn stays hidden
    this.cameras.main.setBounds(
      0,
      0,
      this.scenario.mapCols * this.tileSize,
      this.scenario.mapRows * this.tileSize
    );
    this.cameras.main.startFollow(this.playerSprite, true, 0.14, 0.14);

    // Keyboard controls
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      W: this.input.keyboard!.addKey('W'),
      A: this.input.keyboard!.addKey('A'),
      S: this.input.keyboard!.addKey('S'),
      D: this.input.keyboard!.addKey('D'),
      E: this.input.keyboard!.addKey('E'),
      SPACE: this.input.keyboard!.addKey('SPACE'),
      R: this.input.keyboard!.addKey('R')
    };

    this.keys.E.on('down', () => this.tryInteractWithNPC());
    this.keys.SPACE.on('down', () => {
      if (this.phase === 'awaiting_pickup' && this.isDialogueOpen) {
        this.acceptPickup();
      } else {
        this.tryInteractWithNPC();
      }
    });
    this.keys.R.on('down', () => this.restartDay(true));

    // Click / Tap-to-move (BFS pathfinding around solid obstacles, without avoiding streets/traffic)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) return;
      this.setNavigationTarget(pointer, true);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || pointer.rightButtonDown()) return;
      this.setNavigationTarget(pointer, false);
    });

    // Start Day Loop #1
    this.restartDay(false);
  }

  private clearNavigationPath() {
    this.moveWaypoints = [];
    this.moveTargetCell = null;
    this.stuckTimerSec = 0;
  }

  private resolveClickableTile(worldX: number, worldY: number): { gx: number; gy: number } | null {
    const rawGrid = this.map.screenToGrid(worldX, worldY);
    const gx = Phaser.Math.Clamp(rawGrid.x, 0, this.scenario.mapCols - 1);
    const gy = Phaser.Math.Clamp(rawGrid.y, 0, this.scenario.mapRows - 1);

    if (this.map.isWalkable(gx, gy)) {
      return { gx, gy };
    }

    // Touch forgiveness: if a tap clips a wall/tree edge, snap to the nearest walkable neighbor within 1 tile
    let best: { gx: number; gy: number; dist: number } | null = null;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 0 || nx >= this.scenario.mapCols || ny < 0 || ny >= this.scenario.mapRows) continue;
        if (!this.map.isWalkable(nx, ny)) continue;
        const center = this.map.gridToScreen(nx, ny);
        const dist = Phaser.Math.Distance.Between(worldX, worldY, center.x, center.y);
        if (!best || dist < best.dist) {
          best = { gx: nx, gy: ny, dist };
        }
      }
    }
    return best ? { gx: best.gx, gy: best.gy } : null;
  }

  private hasClearWalkableLine(ax: number, ay: number, bx: number, by: number): boolean {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this.canOccupyPixelPos(ax + (bx - ax) * t, ay + (by - ay) * t)) {
        return false;
      }
    }
    return true;
  }

  private smoothWaypoints(rawPoints: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
    if (rawPoints.length <= 2) {
      return rawPoints.slice(1);
    }
    const smoothed: Array<{ x: number; y: number }> = [];
    let anchor = 0;
    while (anchor < rawPoints.length - 1) {
      let nextIdx = anchor + 1;
      for (let j = rawPoints.length - 1; j > anchor + 1; j--) {
        if (
          this.hasClearWalkableLine(
            rawPoints[anchor].x,
            rawPoints[anchor].y,
            rawPoints[j].x,
            rawPoints[j].y
          )
        ) {
          nextIdx = j;
          break;
        }
      }
      smoothed.push(rawPoints[nextIdx]);
      anchor = nextIdx;
    }
    return smoothed;
  }

  private setNavigationTarget(pointer: Phaser.Input.Pointer, allowTapSelfToStop: boolean) {
    if (this.isDialogueOpen || this.isRetreating || this.phase === 'delivered' || this.phase === 'failed') {
      return;
    }

    const dest = this.resolveClickableTile(pointer.worldX, pointer.worldY);
    if (!dest) return;

    const targetScreen = this.map.gridToScreen(dest.gx, dest.gy);

    // Tapping the tile you are currently standing on stops movement (handy for resting / waiting at lights on mobile)
    if (allowTapSelfToStop && Phaser.Math.Distance.Between(this.playerX, this.playerY, targetScreen.x, targetScreen.y) < 16) {
      this.clearNavigationPath();
      return;
    }

    // When dragging, avoid recomputing BFS while still hovering the same tile
    if (
      !allowTapSelfToStop &&
      this.moveTargetCell &&
      this.moveTargetCell.gx === dest.gx &&
      this.moveTargetCell.gy === dest.gy
    ) {
      return;
    }

    const startGrid = this.map.screenToGrid(this.playerX, this.playerY);
    // BFS treats all walkable tiles equally (including roadways, intersections, and red-light crosswalks)
    const gridPath = this.map.findPath(startGrid.x, startGrid.y, dest.gx, dest.gy);
    if (!gridPath) return;

    const rawPoints: Array<{ x: number; y: number }> = [
      { x: this.playerX, y: this.playerY },
      ...gridPath.map(p => this.map.gridToScreen(p.x, p.y))
    ];
    if (rawPoints.length === 1) {
      rawPoints.push({ x: targetScreen.x, y: targetScreen.y });
    }

    this.moveWaypoints = this.smoothWaypoints(rawPoints);
    this.moveTargetCell = { gx: dest.gx, gy: dest.gy };
    this.stuckTimerSec = 0;
  }

  public setWeather(mode: WeatherMode) {
    this.weatherShade.setWeather(mode);
    this.hud?.onLog?.(`Weather set to ${this.weatherShade.getWeatherLabel()}.`, 'system');
    this.pushTelemetry(true);
  }

  public clearBestRecord() {
    this.bestRecord = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    this.hud?.onLog?.('Personal best scores cleared.', 'system');
    this.pushTelemetry(true);
  }

  /**
   * Resets the entire Maple Avenue scenario deterministically (Groundhog Day loop).
   */
  public restartDay(incrementLoop: boolean = true) {
    if (incrementLoop) {
      this.dayLoop += 1;
    }

    this.phase = 'awaiting_pickup';
    this.elapsedSec = 0;
    this.stamina = 100;
    this.packageCondition = 100;
    this.avenueCrossings = 0;
    this.lastAvenueSide = 'east';
    this.nearMisses = 0;
    this.trafficFines = 0;
    this.violationSeconds = 0;
    this.violationTickAccum = 0;
    this.activeViolation = 'none';
    this.isRetreating = false;
    this.invulnUntilMs = 0;
    this.clearNavigationPath();
    this.parcelBadge.setVisible(false);

    const spawn = this.map.getPlayerSpawn() ?? { x: 17, y: 36 };
    const screen = this.map.gridToScreen(spawn.x, spawn.y);
    this.playerX = screen.x;
    this.playerY = screen.y;
    this.lastSafePos = { x: screen.x, y: screen.y };
    this.lastGridCell = { x: spawn.x, y: spawn.y };

    this.tweens.killTweensOf(this.playerSprite);
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.parcelBadge.setPosition(this.playerX + 10, this.playerY + 4);

    this.cameras.main.centerOn(this.playerX, this.playerY);
    this.map.updateFrustum(this.cameras.main, spawn.x, spawn.y, true);
    this.map.checkBuildingCutaway(spawn.x, spawn.y);

    // Deterministic reset of traffic lights, cars, and dog walkers
    this.traffic.reset();
    this.pedestrians.reset();

    this.hud?.onLog?.(
      `☀️ Day Loop #${this.dayLoop} — Inside Maple Dispatch Lobby. Talk to Mina to pick up the parcel.`,
      'system'
    );
    this.openPickupDialogue();
    this.pushTelemetry(true);
  }

  private openPickupDialogue() {
    this.isDialogueOpen = true;
    this.clearNavigationPath();
    const npc = this.scenario.originNpc;
    this.hud?.onDialogue?.({
      speaker: npc.name,
      role: npc.role,
      text: `${npc.greeting} [${npc.packageName} — ${npc.packageNote}]`,
      actions: [
        {
          label: '📦 Pick Up Parcel & Start Clock (Space)',
          primary: true,
          callback: () => this.acceptPickup()
        }
      ]
    });
  }

  private acceptPickup() {
    if (this.phase !== 'awaiting_pickup') return;
    this.phase = 'in_transit';
    this.isDialogueOpen = false;
    this.parcelBadge.setVisible(true);
    this.hud?.onDialogue?.(null);
    this.hud?.onLog?.(
      `📦 Picked up ${this.scenario.originNpc.packageName}! Head north 3 blocks to Shady Pines Studio (shaded West side).`,
      'pickup'
    );
    this.pushTelemetry(true);
  }

  update(time: number, delta: number) {
    const deltaSec = Math.min(delta / 1000, 0.05);

    // 1. Always animate neighborhood traffic & dog walkers in real time
    this.traffic.update(deltaSec);
    this.pedestrians.update(deltaSec, time);
    this.drawObjectiveBeacons(time);

    // 2. Tick delivery timer while parcel is in transit
    if (this.phase === 'in_transit') {
      this.elapsedSec += deltaSec;
    }

    // 3. Smooth continuous player movement (keyboard or pathfound click/tap waypoints)
    let isMoving = false;
    if (!this.isRetreating && !this.isDialogueOpen && this.phase !== 'delivered' && this.phase !== 'failed') {
      let ix = 0;
      let iy = 0;
      if (this.cursors.left.isDown || this.keys.A.isDown) ix -= 1;
      if (this.cursors.right.isDown || this.keys.D.isDown) ix += 1;
      if (this.cursors.up.isDown || this.keys.W.isDown) iy -= 1;
      if (this.cursors.down.isDown || this.keys.S.isDown) iy += 1;

      const usingKeyboard = ix !== 0 || iy !== 0;
      if (usingKeyboard) {
        this.clearNavigationPath();
      }

      // Speed scales smoothly with stamina (fatigue slows jog noticeably) + friendly dog-walker personal space
      const staminaFactor = 0.48 + 0.52 * (this.stamina / 100);
      const crowdFactor = this.pedestrians.getCrowdSpeedFactor(this.playerX, this.playerY);
      const speed = 162 * staminaFactor * crowdFactor;

      if (usingKeyboard) {
        const len = Math.hypot(ix, iy);
        const prevX = this.playerX;
        const prevY = this.playerY;
        const nextX = this.playerX + (ix / len) * speed * deltaSec;
        const nextY = this.playerY + (iy / len) * speed * deltaSec;

        if (this.canOccupyPixelPos(nextX, this.playerY)) {
          this.playerX = nextX;
        }
        if (this.canOccupyPixelPos(this.playerX, nextY)) {
          this.playerY = nextY;
        }

        isMoving = Math.hypot(this.playerX - prevX, this.playerY - prevY) > 0.1;
      } else if (this.moveWaypoints.length > 0) {
        const prevX = this.playerX;
        const prevY = this.playerY;
        let remainingStep = speed * deltaSec;

        while (remainingStep > 0 && this.moveWaypoints.length > 0) {
          const wp = this.moveWaypoints[0];
          const dx = wp.x - this.playerX;
          const dy = wp.y - this.playerY;
          const dist = Math.hypot(dx, dy);

          if (dist <= Math.max(3, remainingStep)) {
            if (this.canOccupyPixelPos(wp.x, this.playerY)) {
              this.playerX = wp.x;
            }
            if (this.canOccupyPixelPos(this.playerX, wp.y)) {
              this.playerY = wp.y;
            }
            remainingStep -= dist;
            this.moveWaypoints.shift();
          } else {
            const nextX = this.playerX + (dx / dist) * remainingStep;
            const nextY = this.playerY + (dy / dist) * remainingStep;
            if (this.canOccupyPixelPos(nextX, this.playerY)) {
              this.playerX = nextX;
            }
            if (this.canOccupyPixelPos(this.playerX, nextY)) {
              this.playerY = nextY;
            }
            remainingStep = 0;
          }
        }

        const movedDist = Math.hypot(this.playerX - prevX, this.playerY - prevY);
        isMoving = movedDist > 0.1;

        if (this.moveWaypoints.length === 0) {
          this.clearNavigationPath();
        } else if (movedDist < 0.1) {
          this.stuckTimerSec += deltaSec;
          if (this.stuckTimerSec >= 0.15) {
            this.clearNavigationPath();
          }
        } else {
          this.stuckTimerSec = 0;
        }
      }

      if (isMoving) {
        this.playerSprite.setPosition(this.playerX, this.playerY);
        this.parcelBadge.setPosition(this.playerX + 10, this.playerY + 4);
      }
    }

    // 4. Grid cell tracking, cutaway updates, exposure/stamina, and avenue crossing counter
    const gridPos = this.map.screenToGrid(this.playerX, this.playerY);
    if (gridPos.x !== this.lastGridCell.x || gridPos.y !== this.lastGridCell.y) {
      this.lastGridCell = { x: gridPos.x, y: gridPos.y };
      this.map.checkBuildingCutaway(gridPos.x, gridPos.y);

      // Track East <-> West Maple Avenue crossings
      if (this.phase === 'in_transit') {
        if (gridPos.x <= this.scenario.westSidewalkCol && this.lastAvenueSide === 'east') {
          this.lastAvenueSide = 'west';
          this.avenueCrossings += 1;
          this.hud?.onLog?.(
            `🚶 Crossed to Shaded West Side of Maple Ave (Total crossings: ${this.avenueCrossings}).`,
            'system'
          );
        } else if (gridPos.x >= this.scenario.eastSidewalkCol && this.lastAvenueSide === 'west') {
          this.lastAvenueSide = 'east';
          this.avenueCrossings += 1;
          this.hud?.onLog?.(
            `🚶 Crossed back to Sunny East Side of Maple Ave (Total crossings: ${this.avenueCrossings}).`,
            'warning'
          );
        }
      }
    }

    // Stream map frustum smoothly with camera
    this.map.updateFrustum(this.cameras.main, gridPos.x, gridPos.y);

    // Determine terrain type & sun/shade exposure
    const cellData = this.map.getRealmManager().resolveCellAt(gridPos.x, gridPos.y);
    const token = cellData.token ?? '...';
    const isIndoors = token.startsWith('_') || token.startsWith('+');
    const isRoad = token === '=rd' || token === '=in' || token === '=cw' || token === '=ce';

    // Record last safe sidewalk / indoor point for near-miss rapid retreat!
    if (!isRoad && !this.isRetreating) {
      this.lastSafePos = { x: this.playerX, y: this.playerY };
    }

    // Update stamina based on movement, weather & sun/shade penalty zones
    if (this.phase === 'in_transit' || this.phase === 'awaiting_pickup') {
      const exposure = this.weatherShade.getExposureAt(gridPos.x, isIndoors, isRoad);
      const rate = this.weatherShade.getStaminaRatePerSec(exposure, isMoving);
      this.lastStaminaRate = rate;
      this.stamina = Phaser.Math.Clamp(this.stamina + rate * deltaSec, 0, 100);
    } else {
      this.lastStaminaRate = 0;
    }

    // 5. Real-time traffic rule enforcement (jaywalking & red-light crosswalk fines)
    if (this.phase === 'in_transit' && !this.isRetreating && !this.isDialogueOpen) {
      const violation = this.traffic.getViolationAt(gridPos.x, gridPos.y, token);
      if (violation.kind !== 'none') {
        const justStarted = this.activeViolation !== violation.kind;
        this.activeViolation = violation.kind;
        this.violationSeconds += deltaSec;

        // 0.25s curb-brush grace period, then tick a fine every 1.0s while violating
        if (justStarted) {
          this.violationTickAccum = 0.75;
        }
        this.violationTickAccum += deltaSec;

        if (this.violationTickAccum >= 1.0) {
          this.violationTickAccum -= 1.0;
          const fineAmount = violation.kind === 'jaywalking' ? 0.75 : 0.5;
          this.trafficFines = Math.round((this.trafficFines + fineAmount) * 100) / 100;

          const reasonLabel =
            violation.kind === 'jaywalking'
              ? 'Jaywalking'
              : `Red Light (${violation.streetName ?? 'Crosswalk'})`;

          this.spawnFloatingAlert(
            this.playerX,
            this.playerY - 22,
            `🚨 ${reasonLabel} -$${fineAmount.toFixed(2)}`,
            '#fb7185'
          );
          this.hud?.onLog?.(
            `🚨 Traffic Citation: ${reasonLabel} (-$${fineAmount.toFixed(2)} | Total fines: $${this.trafficFines.toFixed(2)})`,
            'warning'
          );
        }
      } else {
        this.activeViolation = 'none';
        this.violationTickAccum = 0;
      }
    } else {
      this.activeViolation = 'none';
      this.violationTickAccum = 0;
    }

    // 6. Real-time vehicle near-miss check (only while on roadways/crosswalks)
    if (isRoad && !this.isRetreating && time >= this.invulnUntilMs) {
      const hitCar = this.traffic.checkCollision(this.playerX, this.playerY, 11);
      if (hitCar) {
        this.triggerNearMissRetreat(time);
      }
    }

    // 6. Auto-trigger destination handoff when stepping right up to Arthur inside Shady Pines Studio
    if (this.phase === 'in_transit' && !this.isDialogueOpen) {
      const arthurPos = this.map.gridToScreen(
        this.scenario.destinationNpc.pos.x,
        this.scenario.destinationNpc.pos.y
      );
      if (Phaser.Math.Distance.Between(this.playerX, this.playerY, arthurPos.x, arthurPos.y) < 38) {
        this.completeDelivery();
      }
    }

    // 7. Throttled HUD telemetry push (~12 Hz)
    if (time - this.lastTelemetryPushMs >= 80) {
      this.lastTelemetryPushMs = time;
      this.pushTelemetry(false);
    }
  }

  private canOccupyPixelPos(px: number, py: number): boolean {
    const r = 11;
    const corners = [
      { x: px - r, y: py - r },
      { x: px + r, y: py - r },
      { x: px - r, y: py + r },
      { x: px + r, y: py + r }
    ];
    for (const c of corners) {
      const g = this.map.screenToGrid(c.x, c.y);
      if (!this.map.isWalkable(g.x, g.y)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Near-Miss mechanic: rapid retreat back to the sidewalk the player crossed from,
   * docking package condition (which impacts tip and can ruin delivery at 0%).
   */
  private triggerNearMissRetreat(nowMs: number) {
    this.isRetreating = true;
    this.clearNavigationPath();
    this.invulnUntilMs = nowMs + 1100;
    this.nearMisses += 1;

    const damage = this.phase === 'in_transit' ? 35 : 0;
    if (damage > 0) {
      this.packageCondition = Math.max(0, this.packageCondition - damage);
    }
    this.stamina = Math.max(0, this.stamina - 12);

    this.cameras.main.shake(130, 0.005);
    this.spawnFloatingAlert(
      this.playerX,
      this.playerY - 18,
      damage > 0 ? `HONK! Near Miss (-${damage}% Cond)` : 'HONK! Watch the traffic!',
      '#f43f5e'
    );

    this.hud?.onLog?.(
      damage > 0
        ? `🚗 HONK! Near miss—scrambled back to the curb! Package condition dropped to ${this.packageCondition}%.`
        : `🚗 HONK! Scrambled back to the sidewalk!`,
      'danger'
    );

    const retreatTarget = { ...this.lastSafePos };
    this.tweens.add({
      targets: this.playerSprite,
      x: retreatTarget.x,
      y: retreatTarget.y,
      duration: 210,
      ease: 'Back.easeOut',
      onUpdate: () => {
        this.playerX = this.playerSprite.x;
        this.playerY = this.playerSprite.y;
        this.parcelBadge.setPosition(this.playerX + 10, this.playerY + 4);
      },
      onComplete: () => {
        this.playerX = retreatTarget.x;
        this.playerY = retreatTarget.y;
        this.isRetreating = false;

        if (this.phase === 'in_transit' && this.packageCondition <= 0) {
          this.failDelivery();
        }
        this.pushTelemetry(true);
      }
    });
  }

  private tryInteractWithNPC() {
    if (this.phase === 'awaiting_pickup') {
      const minaPos = this.map.gridToScreen(this.scenario.originNpc.pos.x, this.scenario.originNpc.pos.y);
      if (Phaser.Math.Distance.Between(this.playerX, this.playerY, minaPos.x, minaPos.y) < 76) {
        this.openPickupDialogue();
      }
    } else if (this.phase === 'in_transit') {
      const arthurPos = this.map.gridToScreen(
        this.scenario.destinationNpc.pos.x,
        this.scenario.destinationNpc.pos.y
      );
      if (Phaser.Math.Distance.Between(this.playerX, this.playerY, arthurPos.x, arthurPos.y) < 76) {
        this.completeDelivery();
      }
    }
  }

  private computePaymentBreakdown(): PorterPaymentBreakdown {
    const baseFee = Math.round(this.scenario.basePay * 100) / 100;
    const damageRatio = Phaser.Math.Clamp((100 - this.packageCondition) / 100, 0, 1);
    const conditionPenalty = Math.round(baseFee * damageRatio * 100) / 100;

    let tip = 0;
    if (this.packageCondition > 0) {
      // Tip decays gently past 14s down toward $0 and scales with parcel condition
      const timePenalty = Math.max(0, (this.elapsedSec - 14) * 0.32);
      const timeTip = Math.max(0, this.scenario.maxTip - timePenalty);
      tip = Math.round(timeTip * (this.packageCondition / 100) * 100) / 100;
    }

    const fines = Math.round(this.trafficFines * 100) / 100;
    const total = Math.round((baseFee - conditionPenalty + tip - fines) * 100) / 100;
    return { baseFee, conditionPenalty, tip, fines, total };
  }

  private computeDeliveryRating(payment: PorterPaymentBreakdown): {
    tier: DeliveryRatingTier;
    label: string;
    grade: string;
  } {
    const par = this.scenario.parTimeSec;
    const overParSec = Math.max(0, this.elapsedSec - par);
    const lateRatio = par > 0 ? overParSec / par : 0;
    const earlyBonus = this.elapsedSec <= par - 3 ? 6 : 0;

    // Lateness weighs heavily on the destination's grade (scaled relative to expected duration)
    const score =
      100 +
      earlyBonus -
      lateRatio * 165 -
      (100 - this.packageCondition) * 0.75 -
      payment.fines * 6;

    if (
      score >= 88 &&
      this.packageCondition === 100 &&
      this.elapsedSec <= par &&
      payment.fines === 0
    ) {
      return { tier: 'excellent', label: 'Excellent', grade: 'S' };
    }
    if (score >= 74 && lateRatio <= 0.075 && payment.total > 0) {
      return { tier: 'good', label: 'Good', grade: 'A' };
    }
    if (score >= 50 && lateRatio <= 0.28 && payment.total > 0) {
      return { tier: 'fair', label: 'Fair', grade: 'B' };
    }
    if (score >= 25 && lateRatio <= 0.5 && payment.total > 0) {
      return { tier: 'poor', label: 'Poor', grade: 'C' };
    }
    return { tier: 'abysmal', label: 'Abysmal', grade: 'F' };
  }

  private completeDelivery() {
    this.phase = 'delivered';
    this.isDialogueOpen = true;
    this.clearNavigationPath();
    this.parcelBadge.setVisible(false);

    const payment = this.computePaymentBreakdown();
    const rating = this.computeDeliveryRating(payment);
    const grade = rating.grade;

    // Update Groundhog Day Personal Best & Worst records
    const prev = this.bestRecord;
    const prevBestPayout = typeof prev?.bestPayout === 'number' ? prev.bestPayout : -Infinity;
    const hasPrevBestFines = typeof prev?.bestFines === 'number';
    const newBests: PorterPersonalBestFlags = {
      time: !prev || this.elapsedSec < prev.bestTimeSec,
      tip: !prev || payment.tip > prev.bestTip,
      fines:
        (hasPrevBestFines && payment.fines < prev!.bestFines!) ||
        (!hasPrevBestFines && payment.fines === 0),
      payout: !prev || payment.total > prevBestPayout,
      grade: !prev || this.gradeRank(grade) < this.gradeRank(prev.bestGrade)
    };
    const isNewRecord = newBests.time || newBests.tip || newBests.fines || newBests.payout || newBests.grade;
    const nextRecord: PorterBestRecord = {
      bestTimeSec: prev ? Math.min(prev.bestTimeSec, this.elapsedSec) : this.elapsedSec,
      worstTimeSec:
        prev && typeof prev.worstTimeSec === 'number' ? Math.max(prev.worstTimeSec, this.elapsedSec) : this.elapsedSec,
      bestTip: prev ? Math.max(prev.bestTip, payment.tip) : payment.tip,
      worstTip: prev && typeof prev.worstTip === 'number' ? Math.min(prev.worstTip, payment.tip) : payment.tip,
      bestPayout:
        prev && typeof prev.bestPayout === 'number' ? Math.max(prev.bestPayout, payment.total) : payment.total,
      worstPayout:
        prev && typeof prev.worstPayout === 'number' ? Math.min(prev.worstPayout, payment.total) : payment.total,
      bestFines:
        prev && typeof prev.bestFines === 'number' ? Math.min(prev.bestFines, payment.fines) : payment.fines,
      worstFines:
        prev && typeof prev.worstFines === 'number' ? Math.max(prev.worstFines, payment.fines) : payment.fines,
      bestGrade: prev ? this.pickBetterGrade(prev.bestGrade, grade) : grade,
      worstGrade: prev?.worstGrade ? this.pickWorseGrade(prev.worstGrade, grade) : grade,
      runsCompleted: (prev?.runsCompleted ?? 0) + 1
    };
    this.bestRecord = nextRecord;
    this.saveBestRecord(nextRecord);

    const bucketResponses = this.scenario.destinationNpc.deliveryResponses[rating.tier];
    const responseQuote = bucketResponses[(this.dayLoop - 1) % bucketResponses.length];

    const totalText = payment.total < 0 ? `-$${Math.abs(payment.total).toFixed(2)}` : `$${payment.total.toFixed(2)}`;
    this.hud?.onLog?.(
      `✅ Delivered (${rating.label} / ${grade}) in ${this.elapsedSec.toFixed(1)}s vs ${this.scenario.parTimeSec.toFixed(1)}s expected | Total: ${totalText}${isNewRecord ? ' (NEW PERSONAL BEST!)' : ''}`,
      rating.tier === 'abysmal' || rating.tier === 'poor' ? 'warning' : 'success'
    );

    const notesToSelf: string[] = [];
    if (this.packageCondition < 100) {
      notesToSelf.push(
        `Parcel arrived at ${this.packageCondition}% condition (−$${payment.conditionPenalty.toFixed(2)} penalty and a smaller tip)—give moving cars more room to avoid near-miss scrambles.`
      );
    }
    if (payment.fines > 0) {
      notesToSelf.push(
        `Traffic fines took $${payment.fines.toFixed(2)} out of your payout—stick to crosswalks on green or yellow lights to keep what you earn.`
      );
    }
    if (this.avenueCrossings > 1) {
      notesToSelf.push(
        `Crossed Maple Ave ${this.avenueCrossings} times—crossing once when a red light blocks your lane cuts down extra East/West travel.`
      );
    }

    this.hud?.onDialogue?.({
      speaker: this.scenario.destinationNpc.name,
      role: `${this.scenario.destinationNpc.role}${isNewRecord ? ' ★ NEW BEST' : ''}`,
      text: `"${responseQuote}"`,
      deliverySummary: {
        rating: rating.tier,
        ratingLabel: rating.label,
        grade,
        isNewRecord,
        newBests,
        expectedDurationSec: this.scenario.parTimeSec,
        actualDurationSec: this.elapsedSec,
        packageCondition: this.packageCondition,
        avenueCrossings: this.avenueCrossings,
        violationSeconds: this.violationSeconds,
        notesToSelf,
        payment
      },
      actions: [
        {
          label: '🔁 Replay Day Loop (Beat Your Score)',
          primary: true,
          callback: () => this.restartDay(true)
        }
      ]
    });

    this.pushTelemetry(true);
  }

  private failDelivery() {
    this.phase = 'failed';
    this.isDialogueOpen = true;
    this.clearNavigationPath();
    this.parcelBadge.setVisible(false);

    this.hud?.onLog?.(
      '💥 Delivery Failed! Too many near misses ruined the fragile botanical prints.',
      'danger'
    );

    this.hud?.onDialogue?.({
      speaker: 'Delivery Ruined',
      role: 'Package Condition 0%',
      text: 'The botanical print tube was crushed during your scramble back to the curb. Reset the morning loop and time the crossings cleanly!',
      actions: [
        {
          label: '🔁 Retry Groundhog Day (R)',
          primary: true,
          callback: () => this.restartDay(true)
        }
      ]
    });
  }

  private drawObjectiveBeacons(timeMs: number) {
    this.beaconGraphics.clear();
    const pulse = 1 + Math.sin(timeMs * 0.006) * 0.18;

    if (this.phase === 'awaiting_pickup') {
      const p = this.map.gridToScreen(this.scenario.originNpc.pos.x, this.scenario.originNpc.pos.y);
      this.beaconGraphics.lineStyle(2.5, 0xfbbf24, 0.9);
      this.beaconGraphics.strokeCircle(p.x, p.y, 18 * pulse);
    } else if (this.phase === 'in_transit') {
      const p = this.map.gridToScreen(
        this.scenario.destinationNpc.pos.x,
        this.scenario.destinationNpc.pos.y
      );
      this.beaconGraphics.lineStyle(2.5, 0x38bdf8, 0.95);
      this.beaconGraphics.strokeCircle(p.x, p.y, 20 * pulse);
      this.beaconGraphics.fillStyle(0x38bdf8, 0.16);
      this.beaconGraphics.fillCircle(p.x, p.y, 14 * pulse);
    }

    if (this.activeViolation !== 'none') {
      this.beaconGraphics.lineStyle(3, 0xf43f5e, 0.9);
      this.beaconGraphics.strokeCircle(this.playerX, this.playerY, 17 * pulse);
    }

    // Click/tap pathfinding polyline & destination tile marker
    if (this.moveWaypoints.length > 0) {
      const poly = [{ x: this.playerX, y: this.playerY }, ...this.moveWaypoints];
      this.beaconGraphics.lineStyle(2, 0xfbbf24, 0.5);
      const dashLen = 8;
      const gapLen = 7;

      for (let i = 0; i < poly.length - 1; i++) {
        const ax = poly[i].x;
        const ay = poly[i].y;
        const bx = poly[i + 1].x;
        const by = poly[i + 1].y;
        const dx = bx - ax;
        const dy = by - ay;
        const segDist = Math.hypot(dx, dy);
        if (segDist <= 2) continue;

        const startOffset = i === 0 ? 12 : 0;
        const endPad = i === poly.length - 2 ? 8 : 0;
        for (let d = startOffset; d < segDist - endPad; d += dashLen + gapLen) {
          const x1 = ax + (dx / segDist) * d;
          const y1 = ay + (dy / segDist) * d;
          const endD = Math.min(d + dashLen, segDist - endPad);
          const x2 = ax + (dx / segDist) * endD;
          const y2 = ay + (dy / segDist) * endD;
          this.beaconGraphics.lineBetween(x1, y1, x2, y2);
        }

        // Subtle corner pivot dot for intermediate waypoints
        if (i > 0) {
          this.beaconGraphics.fillStyle(0xfbbf24, 0.55);
          this.beaconGraphics.fillCircle(ax, ay, 3);
        }
      }

      const finalWp = this.moveWaypoints[this.moveWaypoints.length - 1];
      const half = this.tileSize / 2 - 4;
      this.beaconGraphics.lineStyle(2, 0xfbbf24, 0.78);
      this.beaconGraphics.strokeRoundedRect(finalWp.x - half, finalWp.y - half, half * 2, half * 2, 6);
      this.beaconGraphics.fillStyle(0xfbbf24, 0.16);
      this.beaconGraphics.fillRoundedRect(finalWp.x - half, finalWp.y - half, half * 2, half * 2, 6);
      this.beaconGraphics.fillStyle(0xfef3c7, 0.9);
      this.beaconGraphics.fillCircle(finalWp.x, finalWp.y, 3.5 * pulse);
    }
  }

  private spawnFloatingAlert(x: number, y: number, text: string, color: string) {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#020617',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(2000);

    this.tweens.add({
      targets: label,
      y: y - 34,
      alpha: 0,
      duration: 1050,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy()
    });
  }

  private pushTelemetry(force: boolean) {
    if (!this.hud?.onTelemetry && !force) return;
    const gridPos = this.map.screenToGrid(this.playerX, this.playerY);
    const cellData = this.map.getRealmManager().resolveCellAt(gridPos.x, gridPos.y);
    const token = cellData.token ?? '...';
    const isIndoors = token.startsWith('_') || token.startsWith('+');
    const isRoad = token === '=rd' || token === '=in' || token === '=cw' || token === '=ce';
    const exposure = this.weatherShade.getExposureAt(gridPos.x, isIndoors, isRoad);

    const nextInter = this.traffic.getNearestIntersectionAhead(gridPos.y);
    const nextSignalText = nextInter
      ? `${nextInter.streetName}: N/S ${nextInter.nsColor} · E/W ${nextInter.ewColor} (${nextInter.secondsToNextChange.toFixed(0)}s)`
      : 'Clear';

    const payment = this.computePaymentBreakdown();

    this.hud?.onTelemetry?.({
      dayLoop: this.dayLoop,
      phase: this.phase,
      elapsedSec: this.elapsedSec,
      stamina: Math.round(this.stamina),
      staminaRate: this.lastStaminaRate,
      inPenaltyZone: this.weatherShade.isPenaltyZone(exposure),
      packageCondition: this.packageCondition,
      liveTip: payment.tip,
      trafficFines: payment.fines,
      activeViolation: this.activeViolation,
      violationSeconds: this.violationSeconds,
      totalPayout: payment.total,
      weather: this.weatherShade.getWeather(),
      weatherLabel: this.weatherShade.getWeatherLabel(),
      exposure,
      avenueCrossings: this.avenueCrossings,
      nearMisses: this.nearMisses,
      nextSignalText,
      playerGrid: { x: gridPos.x, y: gridPos.y },
      bestRecord: this.bestRecord
    });
  }

  private gradeRank(grade: string): number {
    const order = ['S', 'A', 'B', 'C', 'F'];
    const idx = order.indexOf(grade);
    return idx === -1 ? order.length : idx;
  }

  private pickBetterGrade(a: string, b: string): string {
    return this.gradeRank(a) <= this.gradeRank(b) ? a : b;
  }

  private pickWorseGrade(a: string, b: string): string {
    return this.gradeRank(a) >= this.gradeRank(b) ? a : b;
  }

  private loadBestRecord(): PorterBestRecord | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PorterBestRecord) : null;
    } catch {
      return null;
    }
  }

  private saveBestRecord(record: PorterBestRecord) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage errors
    }
  }
}
