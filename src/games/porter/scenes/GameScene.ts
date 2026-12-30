import Phaser from 'phaser';
import { ChestController, GridMap, OrthographicProjection } from '../../../shared/engine';
import { createPorterSemantics } from '../config/semantics';
import { createPorterBiomes } from '../config/biomes';
import {
  BUS_DEPOT_POSTER_POS,
  CHAPTER1_BUS_TICKET_COST,
  CHAPTER1_INITIAL_BANK,
  CHAPTER1_INITIAL_HEALTH,
  CHAPTER2_MIN_PET_FEEDINGS,
  CHAPTER2_RAIL_PASS_COST,
  CHAPTER3_TRUCK_DEPOSIT_COST,
  CHAPTER4_REPUTATION_GOAL,
  createPorterRealmManager,
  DeliveryRatingTier,
  FOOD_TRUCK_TOUR_SCENARIO,
  getPorterJob,
  MAPLE_AVENUE_SCENARIO,
  METRO_MIDTOWN_SCENARIO,
  PORT_MERCER_SCENARIO,
  PORTER_FOOD_COUNTERS,
  PORTER_JOBS,
  PORTER_LOCATIONS,
  PORTER_ZONES,
  PorterChapterId,
  PorterDinerMenuItem,
  PorterFoodCounterId,
  PorterJobConfig,
  PorterLocationConfig,
  PorterLocationId,
  PorterScenarioConfig,
  PorterZoneId,
  TOBY_PET_FEED_BONUS,
  TOBY_TERRARIUM_POS
} from '../config/realms';
import { SignalColor, TrafficSystem, TrafficViolationKind } from '../systems/TrafficSystem';
import { PedestrianSystem } from '../systems/PedestrianSystem';
import { SmogCloudSystem } from '../systems/SmogCloudSystem';
import { FoodCartSystem } from '../systems/FoodCartSystem';
import {
  FOOD_TRUCK_BAYS,
  FoodTruckCircuitSystem,
  FoodTruckStatusSnapshot
} from '../systems/FoodTruckCircuitSystem';
import { ExposureZone, WeatherMode, WeatherShadeSystem } from '../systems/WeatherShadeSystem';

export type DeliveryPhase = 'free_roam' | 'awaiting_pickup' | 'in_transit' | 'delivered' | 'failed';
export type { DeliveryRatingTier, PorterChapterId, PorterJobConfig, PorterLocationId, PorterZoneId };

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

export interface PorterCareerState {
  bankBalance: number;
  health: number;
  unlockedZones: PorterZoneId[];
  unlockedJobs: string[];
  openedChests?: string[];
  hasReadDispatchPoster?: boolean;
  chapter1Complete?: boolean;
  chapter2Complete?: boolean;
  chapter3Complete?: boolean;
  cateringReputation?: number;
  petFoodPacks?: number;
  petHunger?: number;
  petsFedCount?: number;
  lastChapter?: PorterChapterId;
  recordsByJob: Record<string, PorterBestRecord>;
}

export type MinimapCellKind =
  | 'lawn'
  | 'tree'
  | 'sidewalk'
  | 'cracked'
  | 'road'
  | 'crosswalk'
  | 'barricade'
  | 'building'
  | 'door'
  | 'water';

export interface MinimapTerrainSnapshot {
  currentRealmId: string;
  bounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
  cells: MinimapCellKind[][];
  shadedCols: number[];
  sunnyCols: number[];
  unlockedZones: PorterZoneId[];
}

export interface MinimapDynamicSnapshot {
  playerGrid: { x: number; y: number };
  pickupPos: { x: number; y: number };
  dropoffPos: { x: number; y: number };
  originLocationId: PorterLocationId;
  destinationLocationId: PorterLocationId;
  phase: DeliveryPhase;
  waypoints: Array<{ x: number; y: number }>;
  signals: Array<{ x: number; y: number; nsColor: SignalColor; ewColor: SignalColor; broken: boolean }>;
  availableNpcPins: Array<{
    locationId: PorterLocationId;
    x: number;
    y: number;
    label: string;
    isTrackedLead: boolean;
  }>;
  trackedLeadPos: { x: number; y: number; label: string } | null;
  foodCounterHealPins: Array<{ x: number; y: number; isPrimaryDiner: boolean }>;
  foodCartPos: { x: number; y: number } | null;
  foodTruckPos: { x: number; y: number; parked: boolean; windowGrid: { x: number; y: number } } | null;
  busTicketReadyPin: { x: number; y: number } | null;
}

export interface PorterTelemetry {
  activeChapter: PorterChapterId;
  currentRealmId: string;
  dayLoop: number;
  activeJob: PorterJobConfig;
  phase: DeliveryPhase;
  trackedLeadLabel: string | null;
  busTicketGoal: number;
  chapter1Complete: boolean;
  railPassGoal: number;
  minPetFeedings: number;
  chapter2Complete: boolean;
  estatePassGoal: number;
  chapter3Complete: boolean;
  cateringReputation: number;
  cateringRepGoal: number;
  foodTruckStatus: FoodTruckStatusSnapshot | null;
  petFoodPacks: number;
  petHunger: number;
  petsFedCount: number;
  onCrackedSidewalk: boolean;
  inSmogCloud: boolean;
  elapsedSec: number;
  health: number;
  stamina: number;
  staminaRate: number;
  inPenaltyZone: boolean;
  packageCondition: number;
  bankBalance: number;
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
  unlockedZones: PorterZoneId[];
  unlockedJobs: string[];
  recordsByJob: Record<string, PorterBestRecord>;
  minimapDynamic: MinimapDynamicSnapshot;
}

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
  bankBalanceAfter: number;
  cateringRepGain?: number;
  cateringRepAfter?: number;
}

export interface PorterJobOffer {
  kind: 'outbound' | 'tip';
  /** True when the player is physically standing next to this job's origin NPC (shows full details + Accept). */
  isLocalNpc: boolean;
  job: PorterJobConfig;
  originNpcName: string;
  originBuildingName: string;
  pitch: string;
  unlocksNewZones: PorterZoneId[];
  bestRecord: PorterBestRecord | null;
  callback: () => void;
}

export interface PorterDinerMenuOffer {
  item: PorterDinerMenuItem;
  canAfford: boolean;
  alreadyFull: boolean;
  callback: () => void;
}

export interface PorterDialoguePayload {
  speaker: string;
  role: string;
  text: string;
  deliverySummary?: PorterDeliverySummary;
  jobOffers?: PorterJobOffer[];
  dinerMenu?: PorterDinerMenuOffer[];
  dinerMenuTitle?: string;
  defaultDialogTab?: 'result' | 'next';
  secondaryTabLabel?: string;
  actions: Array<{ label: string; primary?: boolean; callback: () => void }>;
}

export interface PorterHUDCallbacks {
  onTelemetry?: (t: PorterTelemetry) => void;
  onMapChanged?: (terrain: MinimapTerrainSnapshot) => void;
  onLog?: (msg: string, kind?: 'system' | 'pickup' | 'warning' | 'success' | 'danger') => void;
  onDialogue?: (payload: PorterDialoguePayload | null) => void;
  onOpenJobBoard?: () => void;
}

const LEGACY_STORAGE_KEY = 'PORTER_SCENARIO1_BEST_V1';
const CAREER_STORAGE_KEY = 'PORTER_CAREER_V2';
const INITIAL_UNLOCKED_JOBS = [PORTER_JOBS[0].id, 'diner-lunch-101'];

/**
 * Porter Scene — Expanding Maple Avenue Neighborhood
 *
 * Hybrid Groundhog Day time-attack + in-world courier progression:
 * - Complete deliveries to unlock outbound handoffs from the destination NPC and tips for new runs.
 * - Accepting jobs in new areas dynamically expands the map by removing contradicted perimeter barriers.
 * - Replay any unlocked job deterministically to beat per-job Best/Worst records.
 */
export class PorterGameScene extends Phaser.Scene {
  private readonly tileSize = 48;
  private scenario: PorterScenarioConfig = MAPLE_AVENUE_SCENARIO;
  private activeChapter: PorterChapterId = 'chapter1';
  private currentRealmId: string = MAPLE_AVENUE_SCENARIO.realmId;

  private map!: GridMap;
  private chestController!: ChestController;
  private traffic!: TrafficSystem;
  private pedestrians!: PedestrianSystem;
  private smogClouds!: SmogCloudSystem;
  private foodCart!: FoodCartSystem;
  private foodTruckCircuit!: FoodTruckCircuitSystem;
  private weatherShade!: WeatherShadeSystem;
  private wasInSmog: boolean = false;
  private smogAlertCooldownMs: number = 0;

  private playerSprite!: Phaser.GameObjects.Image;
  private parcelBadge!: Phaser.GameObjects.Rectangle;
  private npcSprites: Map<PorterLocationId, Phaser.GameObjects.Image> = new Map();
  private foodNpcSprites: Map<PorterFoodCounterId, Phaser.GameObjects.Image> = new Map();
  private posterSprite?: Phaser.GameObjects.Image;
  private terrariumSprite?: Phaser.GameObjects.Image;
  private depotLabels: Phaser.GameObjects.Text[] = [];
  private bakeryCounterLabels: Phaser.GameObjects.Text[] = [];
  private metroTowerLabels: Phaser.GameObjects.Text[] = [];
  private metroTowerExteriorLabel?: Phaser.GameObjects.Text;
  private pmLabels: Array<{ text: Phaser.GameObjects.Text; rect?: { minX: number; minY: number; maxX: number; maxY: number } }> = [];
  private walkupLabels: Phaser.GameObjects.Text[] = [];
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

  // Career & active job state
  private career: PorterCareerState = {
    bankBalance: CHAPTER1_INITIAL_BANK,
    health: CHAPTER1_INITIAL_HEALTH,
    unlockedZones: [],
    unlockedJobs: [...INITIAL_UNLOCKED_JOBS],
    openedChests: [],
    hasReadDispatchPoster: false,
    chapter1Complete: false,
    recordsByJob: {}
  };
  private activeJob: PorterJobConfig = PORTER_JOBS[0];

  // Continuous movement & safety state
  private playerX: number = 0;
  private playerY: number = 0;
  private lastSafePos = { x: 0, y: 0 };
  private isRetreating: boolean = false;
  private invulnUntilMs: number = 0;
  private lastGridCell = { x: -1, y: -1 };
  private moveWaypoints: Array<{ x: number; y: number }> = [];
  private moveTargetCell: { gx: number; gy: number } | null = null;
  private pendingChestTarget: { gx: number; gy: number } | null = null;
  private pendingNpcTalkId: PorterLocationId | null = null;
  private pendingPosterRead: boolean = false;
  private pendingTerrariumInteract: boolean = false;
  private portalCooldownUntilMs: number = 0;
  private petHungerSaveAccum: number = 0;
  private stuckTimerSec: number = 0;

  // Delivery & Groundhog Day run state
  private dayLoop: number = 1;
  private phase: DeliveryPhase = 'free_roam';
  private elapsedSec: number = 0;
  private health: number = CHAPTER1_INITIAL_HEALTH;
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
  private exhaustionAlertAccum: number = 0;
  private wasExhausted: boolean = false;
  private isDialogueOpen: boolean = false;
  private isPaused: boolean = false;
  private lastTelemetryPushMs: number = 0;

  // Free-roam & NPC conversation state
  private trackedLeadLocationId: PorterLocationId | null = null;
  private trackedLeadJobId: string | null = null;
  private suppressAutoTalkId: string | null = null;
  private activeConversationSingleAccept: (() => void) | null = null;
  private wrongSuiteAlertCooldownMs: number = 0;

  constructor() {
    super('PorterGameScene');
  }

  public setHUDCallbacks(hud: PorterHUDCallbacks) {
    this.hud = hud;
  }

  public getActiveJob(): PorterJobConfig {
    return this.activeJob;
  }

  public getCareerState(): PorterCareerState {
    return this.career;
  }

  public getOriginLocation(job: PorterJobConfig = this.activeJob): PorterLocationConfig {
    return PORTER_LOCATIONS[job.originLocationId];
  }

  public getDestinationLocation(job: PorterJobConfig = this.activeJob): PorterLocationConfig {
    return PORTER_LOCATIONS[job.destinationLocationId];
  }

  private isStreetRealm(realmId: string = this.currentRealmId): boolean {
    return (
      realmId === 'maple-avenue-realm' ||
      realmId === 'port-mercer-realm' ||
      realmId === 'metro-midtown-realm' ||
      realmId === 'food-truck-circuit-realm'
    );
  }

  private getScenarioForChapter(chapter: PorterChapterId): PorterScenarioConfig {
    if (chapter === 'chapter4') return FOOD_TRUCK_TOUR_SCENARIO;
    if (chapter === 'chapter3') return METRO_MIDTOWN_SCENARIO;
    if (chapter === 'chapter2') return PORT_MERCER_SCENARIO;
    return MAPLE_AVENUE_SCENARIO;
  }

  private isInCurrentRealm(entity: { realmId?: string }): boolean {
    return (entity.realmId ?? 'maple-avenue-realm') === this.currentRealmId;
  }

  private isInsideRect(gx: number, gy: number, r: { minX: number; minY: number; maxX: number; maxY: number }): boolean {
    return gx >= r.minX && gx <= r.maxX && gy >= r.minY && gy <= r.maxY;
  }

  /**
   * Verifies there is no solid wall, fence, or suite divider between the player and a target world point.
   */
  private hasClearLineToPoint(targetX: number, targetY: number, targetGrid?: { x: number; y: number }): boolean {
    const dist = Math.hypot(targetX - this.playerX, targetY - this.playerY);
    const steps = Math.max(2, Math.ceil(dist / 12));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const g = this.map.screenToGrid(
        this.playerX + (targetX - this.playerX) * t,
        this.playerY + (targetY - this.playerY) * t
      );
      if (targetGrid && g.x === targetGrid.x && g.y === targetGrid.y) continue;
      if (!this.map.isWalkable(g.x, g.y)) {
        return false;
      }
    }
    return true;
  }

  private getCounterBuildingRect(counterId: PorterFoodCounterId) {
    if (counterId === 'cedar_diner') return PORTER_LOCATIONS.cedar_diner.buildingRect;
    if (counterId === 'elm_bakery_pastry') return PORTER_LOCATIONS.elm_bakery.buildingRect;
    if (counterId === 'pm_pet_liquor') return PORTER_LOCATIONS.pm_pet_liquor.buildingRect;
    if (counterId === 'mt_espresso_deli') return PORTER_LOCATIONS.mt_espresso_deli.buildingRect;
    if (counterId === 'es_toby_truck') return PORTER_LOCATIONS.es_toby_truck.buildingRect;
    return undefined;
  }

  /**
   * Strict reachability check for indoor NPCs, counters, posters, and delivery handoffs:
   * requires same realm, pixel proximity, being inside the building footprint, and unobstructed line of sight.
   */
  private canInteractWithTarget(
    targetGridPos: { x: number; y: number },
    realmId: string | undefined,
    maxDistPx: number,
    buildingRect?: { minX: number; minY: number; maxX: number; maxY: number }
  ): boolean {
    if ((realmId ?? 'maple-avenue-realm') !== this.currentRealmId) return false;
    const pos = this.map.gridToScreen(targetGridPos.x, targetGridPos.y);
    if (Phaser.Math.Distance.Between(this.playerX, this.playerY, pos.x, pos.y) > maxDistPx) return false;
    if (buildingRect) {
      const pg = this.map.screenToGrid(this.playerX, this.playerY);
      if (!this.isInsideRect(pg.x, pg.y, buildingRect)) return false;
    }
    return this.hasClearLineToPoint(pos.x, pos.y, targetGridPos);
  }

  /**
   * Travels by express bus / rail between Chapter 1 (Maple Ave), Chapter 2 (Port Mercer),
   * and Chapter 3 (Metro Midtown). Free & unlimited once each chapter's pass is unlocked.
   */
  public travelToChapter(chapter: PorterChapterId) {
    if (chapter === 'chapter2' && !this.career.chapter1Complete) {
      this.hud?.onLog?.(
        `🚌 You need the $${CHAPTER1_BUS_TICKET_COST} Port Mercer Express pass from Wanda at Cedar Bus Depot first!`,
        'warning'
      );
      return;
    }
    if (chapter === 'chapter3' && !this.career.chapter2Complete) {
      this.hud?.onLog?.(
        `🚇 Feed Toby's pets ${CHAPTER2_MIN_PET_FEEDINGS}× and buy the $${CHAPTER2_RAIL_PASS_COST} Metro Rail Pass from Hector in Port Mercer first!`,
        'warning'
      );
      return;
    }
    if (chapter === 'chapter4' && !this.career.chapter3Complete) {
      this.hud?.onLog?.(
        `🏦 Deposit $${CHAPTER3_TRUCK_DEPOSIT_COST} with Nora at Midtown First National Bank (inside Midtown Galleria, Ch. 3) to refurbish Toby's Food Truck first!`,
        'warning'
      );
      return;
    }

    this.activeChapter = chapter;
    this.scenario = this.getScenarioForChapter(chapter);
    this.career.lastChapter = chapter;

    if (chapter === 'chapter2') {
      for (const pmJobId of [
        'pm-dockside-rush',
        'pm-foundry-return',
        'pm-pawn-to-junkyard',
        'pm-scrap-to-smelter',
        'pm-foundry-to-junkyard'
      ]) {
        if (!this.career.unlockedJobs.includes(pmJobId)) {
          this.career.unlockedJobs.push(pmJobId);
        }
      }
      if (typeof this.career.petHunger !== 'number') {
        this.career.petHunger = 35;
      }
      if (typeof this.career.petFoodPacks !== 'number') {
        this.career.petFoodPacks = 0;
      }
    } else if (chapter === 'chapter3') {
      for (const mtJobId of [
        'mt-toby-lease-501',
        'mt-deli-pinnacle-403',
        'mt-skyline-trading-502',
        'mt-galleria-pinnacle-401'
      ]) {
        if (!this.career.unlockedJobs.includes(mtJobId)) {
          this.career.unlockedJobs.push(mtJobId);
        }
      }
    } else if (chapter === 'chapter4') {
      for (const ftJobId of [
        'ft-deliv-park',
        'ft-deliv-loft',
        'ft-deliv-apex',
        'ft-deliv-exchange',
        'ft-fetch-produce',
        'ft-fetch-spices',
        'ft-fetch-cold'
      ]) {
        if (!this.career.unlockedJobs.includes(ftJobId)) {
          this.career.unlockedJobs.push(ftJobId);
        }
      }
      if (typeof this.career.cateringReputation !== 'number') {
        this.career.cateringReputation = 0;
      }
    }
    this.saveCareerState();

    this.phase = 'free_roam';
    this.isDialogueOpen = false;
    this.activeConversationSingleAccept = null;
    this.trackedLeadLocationId = null;
    this.trackedLeadJobId = null;
    this.suppressAutoTalkId =
      chapter === 'chapter4'
        ? 'es_toby_truck'
        : chapter === 'chapter3'
        ? 'mt_rail_terminal'
        : chapter === 'chapter2'
        ? 'pm_bus_terminal'
        : 'cedar_bus_depot';
    this.elapsedSec = 0;
    this.stamina = 100;
    this.packageCondition = 100;
    this.avenueCrossings = 0;
    this.nearMisses = 0;
    this.trafficFines = 0;
    this.violationSeconds = 0;
    this.violationTickAccum = 0;
    this.activeViolation = 'none';
    this.isRetreating = false;
    this.invulnUntilMs = 0;
    this.parcelBadge.setVisible(false);

    const spawnPos =
      chapter === 'chapter4'
        ? FOOD_TRUCK_BAYS[0].windowGrid
        : chapter === 'chapter3'
        ? PORTER_LOCATIONS.mt_rail_terminal.spawnPos
        : chapter === 'chapter2'
        ? PORTER_LOCATIONS.pm_bus_terminal.spawnPos
        : PORTER_LOCATIONS.cedar_bus_depot.spawnPos;

    this.traffic.setBrokenIntersections([]);
    this.weatherShade.setWeather(this.scenario.defaultWeather);
    this.loadPorterRealm(this.scenario.realmId, spawnPos);
    this.hud?.onDialogue?.(null);

    if (chapter === 'chapter4') {
      const rep = Math.round(this.career.cateringReputation ?? 0);
      this.spawnFloatingAlert(this.playerX, this.playerY - 24, "🚚 On the Road with Toby!", '#34d399');
      this.hud?.onLog?.(
        `🚚 Chapter 4 — Toby's Food Truck Tour! Toby's refurbished truck tours clockwise across Low-Density Parkside, Mid-Density Arts Row, and High-Density Downtown Plaza. Run customer orders from his serving window AND supply fetch quests back to his live truck to reach ${CHAPTER4_REPUTATION_GOAL} ★ Reputation (currently ${rep}/${CHAPTER4_REPUTATION_GOAL})!`,
        'success'
      );
    } else if (chapter === 'chapter3') {
      this.spawnFloatingAlert(this.playerX, this.playerY - 24, '🚇 Arrived in Metro Midtown!', '#60a5fa');
      this.hud?.onLog?.(
        `🚇 Chapter 3 — Metro Midtown Downtown! Talk to Elena right here in Grand Central Terminal to pick up Cousin Toby's lease renewal for Vanguard Tower (Suite 501). Watch the 4-lane expressways & sports-car flyers—or duck into the corner Subway stairs!`,
        'success'
      );
    } else if (chapter === 'chapter2') {
      this.spawnFloatingAlert(this.playerX, this.playerY - 24, '🚌 Arrived in Port Mercer!', '#c084fc');
      this.hud?.onLog?.(
        `🚌 Chapter 2 — Port Mercer Harbor District! Keep Toby's 3F pets fed (${this.career.petsFedCount ?? 0}/${CHAPTER2_MIN_PET_FEEDINGS} feedings) and save $${CHAPTER2_RAIL_PASS_COST} for the Metro Midtown Rail Pass!`,
        'success'
      );
    } else {
      this.spawnFloatingAlert(this.playerX, this.playerY - 24, '🚌 Back on Maple Ave!', '#fbbf24');
      this.hud?.onLog?.(`🚌 Returned to Cedar Street Bus Depot (Chapter 1 — Maple Avenue).`, 'system');
    }
    this.pushTelemetry(true);
  }

  /**
   * Loads any Porter realm (Maple Ave, Port Mercer streets, or Toby's 2F/3F walk-up floors),
   * syncs street systems, NPCs, labels, chests, camera, and minimap cleanly.
   */
  private loadPorterRealm(realmId: string, spawnGrid: { x: number; y: number }) {
    this.currentRealmId = realmId;
    this.map.loadRealm(realmId);
    this.portalCooldownUntilMs = this.time.now + 750;
    this.clearNavigationPath();

    const street = this.isStreetRealm(realmId);
    const isSubway = realmId === 'midtown-subway-realm';
    const isTourCircuit = realmId === 'food-truck-circuit-realm';
    this.traffic.setScenario(this.scenario);
    this.traffic.setActive(street);
    this.pedestrians.setScenario(this.scenario);
    if (isSubway) {
      this.pedestrians.setSubwayMode(true);
    } else {
      this.pedestrians.setSubwayMode(false);
      this.pedestrians.setKitchenMode(false);
      this.pedestrians.setActive(street);
    }
    this.smogClouds.setScenario(this.scenario);
    this.smogClouds.setActive(street);
    if (isSubway) {
      this.foodCart.setCustomRoute(
        [
          { x: 5, y: 3 },
          { x: 16, y: 3 },
          { x: 16, y: 18 },
          { x: 5, y: 18 }
        ],
        "🥨 VERA'S CART"
      );
    } else {
      this.foodCart.setScenario(this.scenario);
      this.foodCart.setActive(street);
    }
    this.foodTruckCircuit.setActive(isTourCircuit);
    if (isTourCircuit) {
      this.foodTruckCircuit.reset(0);
    }
    this.weatherShade.setScenario(this.scenario);
    this.weatherShade.setEnabled(street);
    this.wasInSmog = false;

    this.syncWorldBoundsAndNpcs();

    const screen = this.map.gridToScreen(spawnGrid.x, spawnGrid.y);
    this.playerX = screen.x;
    this.playerY = screen.y;
    this.lastSafePos = { x: screen.x, y: screen.y };
    this.lastGridCell = { x: spawnGrid.x, y: spawnGrid.y };
    this.lastAvenueSide = spawnGrid.x <= this.scenario.westSidewalkCol ? 'west' : 'east';

    this.tweens.killTweensOf(this.playerSprite);
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.parcelBadge.setPosition(this.playerX + 10, this.playerY + 4);

    this.cameras.main.centerOn(this.playerX, this.playerY);
    this.map.updateFrustum(this.cameras.main, spawnGrid.x, spawnGrid.y, true);
    this.map.checkBuildingCutaway(spawnGrid.x, spawnGrid.y);

    if (street) {
      this.traffic.reset();
      this.pedestrians.reset();
      this.smogClouds.reset();
      this.foodCart.reset();
    }
  }

  create() {
    this.career = this.loadCareerState();
    this.health = this.career.health;

    const semantics = createPorterSemantics();
    const biomes = createPorterBiomes();
    const realmManager = createPorterRealmManager(biomes, semantics);

    // Apply any already-unlocked universe expansion zones before initial realm load
    for (const zoneId of this.career.unlockedZones) {
      realmManager.setStoryFlag(zoneId, true);
    }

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
      frustumMarginX: 220,
      frustumMarginY: 220
    });
    this.map.enableStreaming(true);

    // Shared chest interaction controller (park stash chests, etc.)
    this.chestController = new ChestController(this.map, {
      onOpen: result => {
        const cashFound = result.loot.reduce((sum, item) => sum + (item.quantity ?? 1), 0);
        if (cashFound > 0) {
          this.career.bankBalance = Math.round((this.career.bankBalance + cashFound) * 100) / 100;
        }
        const chestId = result.entity?.id ?? `${result.gx},${result.gy}`;
        if (!this.career.openedChests) this.career.openedChests = [];
        if (!this.career.openedChests.includes(chestId)) {
          this.career.openedChests.push(chestId);
        }
        this.saveCareerState();

        const pos = this.map.gridToScreen(result.gx, result.gy);
        this.spawnFloatingAlert(
          pos.x,
          pos.y - 22,
          cashFound > 0 ? `💰 +$${cashFound.toFixed(2)}!` : `🧰 Opened!`,
          '#fde047'
        );
        this.hud?.onLog?.(
          cashFound > 0
            ? `🧰 Opened ${result.chestName ?? 'Chest'} — found $${cashFound.toFixed(2)}! Added to your Bank Balance.`
            : `🧰 Opened ${result.chestName ?? 'Chest'}.`,
          'pickup'
        );
        this.pushTelemetry(true);
      },
      onAlreadyOpen: result => {
        const pos = this.map.gridToScreen(result.gx, result.gy);
        this.spawnFloatingAlert(pos.x, pos.y - 20, 'Empty', '#94a3b8');
        this.hud?.onLog?.(`🧰 ${result.chestName ?? 'Chest'} is already open and empty.`, 'system');
      }
    });

    // Real-time neighborhood systems
    this.weatherShade = new WeatherShadeSystem(this, this.scenario, this.tileSize, this.scenario.mapRows);
    this.traffic = new TrafficSystem(
      this,
      this.scenario,
      this.tileSize,
      this.scenario.mapCols,
      this.scenario.mapRows,
      (gx, gy) => {
        const tok = this.map.getRealmManager().resolveCellAt(gx, gy).token ?? '';
        return tok === '=rd' || tok === '=in' || tok === '=cw' || tok === '=ce' || tok === '=bz';
      }
    );
    this.pedestrians = new PedestrianSystem(this, this.scenario, this.tileSize);
    this.smogClouds = new SmogCloudSystem(this, this.scenario, this.tileSize);
    this.foodCart = new FoodCartSystem(this, this.scenario, this.tileSize, () => this.handleFoodCartClick());
    this.foodTruckCircuit = new FoodTruckCircuitSystem(
      this,
      this.tileSize,
      () => this.handleFoodTruckClick(),
      (bay, state) => {
        if (state === 'driving') {
          this.hud?.onLog?.(`🚚 Toby's Food Truck pulled out — rolling clockwise to ${bay.name} (${bay.densityLabel})!`, 'system');
        } else {
          this.hud?.onLog?.(`🅿️ Toby's Food Truck parked at ${bay.name} (${bay.densityLabel}) — order window is open!`, 'pickup');
        }
        this.pushTelemetry(true);
      }
    );

    this.beaconGraphics = this.add.graphics().setDepth(1650);

    // Spawn player sprite + carried parcel badge inside Cedar Street Bus Depot
    const startLoc = PORTER_LOCATIONS.cedar_bus_depot;
    const spawnScreen = this.map.gridToScreen(startLoc.spawnPos.x, startLoc.spawnPos.y);
    this.playerSprite = this.add.image(spawnScreen.x, spawnScreen.y, 'pt_courier').setOrigin(0.5, 0.5).setDepth(1500);
    this.parcelBadge = this.add
      .rectangle(spawnScreen.x + 10, spawnScreen.y + 4, 10, 8, 0xd97706)
      .setStrokeStyle(1.5, 0xfef3c7)
      .setDepth(1505)
      .setVisible(false);

    this.syncWorldBoundsAndNpcs();
    this.cameras.main.startFollow(this.playerSprite, true, 0.14, 0.14);
    this.applyResponsiveCameraZoom(this.scale.width, this.scale.height);
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      this.applyResponsiveCameraZoom(gameSize.width, gameSize.height);
    });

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

    this.keys.E.on('down', () => {
      if (this.isPaused) return;
      this.tryInteractWithNPC();
    });
    this.keys.SPACE.on('down', () => {
      if (this.isPaused) return;
      if (this.isDialogueOpen && this.activeConversationSingleAccept) {
        const fn = this.activeConversationSingleAccept;
        this.activeConversationSingleAccept = null;
        fn();
      } else if (this.phase === 'awaiting_pickup' && this.isDialogueOpen) {
        this.acceptPickup();
      } else {
        this.tryInteractWithNPC();
      }
    });
    this.keys.R.on('down', () => {
      if (this.isPaused) return;
      this.restartDay(true);
    });

    // Click / Tap-to-move (BFS pathfinding around solid obstacles, without avoiding streets/traffic)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) return;
      this.setNavigationTarget(pointer, true);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || pointer.rightButtonDown()) return;
      this.setNavigationTarget(pointer, false);
    });

    // Resume last saved chapter if unlocked, otherwise start at Cedar Street Bus Depot
    if (this.career.chapter3Complete && this.career.lastChapter === 'chapter4') {
      this.travelToChapter('chapter4');
    } else if (this.career.chapter2Complete && this.career.lastChapter === 'chapter3') {
      this.travelToChapter('chapter3');
    } else if (this.career.chapter1Complete && this.career.lastChapter === 'chapter2') {
      this.travelToChapter('chapter2');
    } else {
      this.startAtBusDepot();
    }
  }

  /**
   * Places the courier inside Cedar Street Bus Depot in Free Roam so they can talk to Wanda
   * about the $100 Port Mercer bus ticket and inspect the Maple Dispatch hiring poster.
   */
  public startAtBusDepot() {
    const depot = PORTER_LOCATIONS.cedar_bus_depot;
    this.phase = 'free_roam';
    this.isDialogueOpen = false;
    this.activeConversationSingleAccept = null;
    this.elapsedSec = 0;
    this.stamina = 100;
    this.packageCondition = 100;
    this.avenueCrossings = 0;
    this.nearMisses = 0;
    this.trafficFines = 0;
    this.violationSeconds = 0;
    this.violationTickAccum = 0;
    this.activeViolation = 'none';
    this.isRetreating = false;
    this.invulnUntilMs = 0;
    this.clearNavigationPath();
    this.parcelBadge.setVisible(false);

    this.traffic.setBrokenIntersections([]);
    this.weatherShade.setWeather('hot');

    const screen = this.map.gridToScreen(depot.spawnPos.x, depot.spawnPos.y);
    this.playerX = screen.x;
    this.playerY = screen.y;
    this.lastSafePos = { x: screen.x, y: screen.y };
    this.lastGridCell = { x: depot.spawnPos.x, y: depot.spawnPos.y };
    this.lastAvenueSide = 'east';

    this.tweens.killTweensOf(this.playerSprite);
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.parcelBadge.setPosition(this.playerX + 10, this.playerY + 4);

    this.cameras.main.centerOn(this.playerX, this.playerY);
    this.map.updateFrustum(this.cameras.main, depot.spawnPos.x, depot.spawnPos.y, true);
    this.map.checkBuildingCutaway(depot.spawnPos.x, depot.spawnPos.y);

    this.traffic.reset();
    this.pedestrians.reset();

    const hpNow = Math.round(this.health);
    const bankStr = `$${this.career.bankBalance.toFixed(2)}`;
    this.hud?.onDialogue?.(null);
    this.hud?.onLog?.(
      this.career.chapter1Complete
        ? `🚌 Welcome back to Cedar Bus Depot! Your Port Mercer Express ticket is punched—explore Maple Ave or chase personal records anytime.`
        : `🚌 Chapter 1 — Stranded at Cedar Bus Depot (${bankStr} · ${hpNow}% HP)! Cousin Toby's phone died before sending the $${CHAPTER1_BUS_TICKET_COST} bus fare to Port Mercer. Tap Wanda at the ticket window or read the Maple Dispatch jobs poster on the wall!`,
      'system'
    );
    this.pushTelemetry(true);
  }

  private syncOpenedChests() {
    const opened = new Set(this.career.openedChests ?? []);
    const rm = this.map.getRealmManager();
    for (const chest of rm.getAllChestConfigs()) {
      const key = chest.id ?? `${chest.position.x},${chest.position.y}`;
      this.map.setCellState(chest.position.x, chest.position.y, opened.has(key) ? 'open' : 'closed', true);
    }
  }

  private syncWorldBoundsAndNpcs() {
    const bounds = this.map.getRealmManager().getWorldBounds();
    this.cameras.main.setBounds(
      bounds.minX * this.tileSize,
      bounds.minY * this.tileSize,
      bounds.width * this.tileSize,
      bounds.height * this.tileSize
    );
    this.traffic.setWorldBounds(bounds);
    this.traffic.setUnlockedZones(this.career.unlockedZones);
    this.weatherShade.setVerticalBounds(bounds.minY, bounds.maxY);

    // Ensure every unlocked location's NPC sprite in the CURRENT realm exists (remove others cleanly)
    for (const loc of Object.values(PORTER_LOCATIONS)) {
      const visibleHere =
        this.isInCurrentRealm(loc) &&
        !loc.isLandmarkOnly &&
        (!loc.requiredZone || this.career.unlockedZones.includes(loc.requiredZone));
      const existing = this.npcSprites.get(loc.id);
      if (visibleHere && !existing) {
        const pos = this.map.gridToScreen(loc.npcPos.x, loc.npcPos.y);
        // Position Cousin Toby inside the north serving window of his parked catering truck
        const offsetY = loc.id === 'es_toby_truck' ? -14 : 0;
        const sprite = this.add
          .image(pos.x, pos.y + offsetY, loc.npcTexture)
          .setOrigin(0.5, 0.5)
          .setDepth(1420)
          .setInteractive({ useHandCursor: true });
        sprite.on('pointerdown', () => this.handleNpcSpriteClick(loc.id));
        this.npcSprites.set(loc.id, sprite);
      } else if (!visibleHere && existing) {
        existing.destroy();
        this.npcSprites.delete(loc.id);
      }
    }

    // Spawn secondary food counter NPCs (e.g., Benny at Elm Street Bakery's pastry counter) in current realm
    for (const counter of Object.values(PORTER_FOOD_COUNTERS)) {
      if (
        counter.id === 'cedar_diner' ||
        counter.id === 'pm_pet_liquor' ||
        counter.id === 'pm_food_cart' ||
        counter.id === 'mt_espresso_deli' ||
        counter.id === 'mt_subway_cart' ||
        counter.id === 'es_toby_truck'
      ) {
        continue;
      }
      const visibleHere =
        this.isInCurrentRealm(counter) &&
        (!counter.requiredZone || this.career.unlockedZones.includes(counter.requiredZone));
      const existing = this.foodNpcSprites.get(counter.id);
      if (visibleHere && !existing) {
        const pos = this.map.gridToScreen(counter.npcPos.x, counter.npcPos.y);
        const sprite = this.add
          .image(pos.x, pos.y, counter.npcTexture)
          .setOrigin(0.5, 0.5)
          .setDepth(1420)
          .setInteractive({ useHandCursor: true });
        sprite.on('pointerdown', () => this.handleFoodCounterClick(counter.id));
        this.foodNpcSprites.set(counter.id, sprite);
      } else if (!visibleHere && existing) {
        existing.destroy();
        this.foodNpcSprites.delete(counter.id);
      }
    }

    const isMaple = this.currentRealmId === 'maple-avenue-realm';

    // Interactive Maple Dispatch Hiring Poster + indoor tags inside Cedar Street Bus Depot (Maple Ave only)
    if (isMaple) {
      if (!this.posterSprite || !this.posterSprite.active) {
        const pPos = this.map.gridToScreen(BUS_DEPOT_POSTER_POS.x, BUS_DEPOT_POSTER_POS.y);
        this.posterSprite = this.add
          .image(pPos.x, pPos.y, 'pt_poster_jobs')
          .setOrigin(0.5, 0.5)
          .setDepth(1420)
          .setInteractive({ useHandCursor: true });
        this.posterSprite.on('pointerdown', () => this.handlePosterClick());
      }
    } else if (this.posterSprite) {
      this.posterSprite.destroy();
      this.posterSprite = undefined;
    }

    for (const lbl of this.depotLabels) {
      lbl.destroy();
    }
    this.depotLabels = [];
    if (isMaple) {
      const wandaPos = this.map.gridToScreen(
        PORTER_LOCATIONS.cedar_bus_depot.npcPos.x,
        PORTER_LOCATIONS.cedar_bus_depot.npcPos.y
      );
      const posterPos = this.map.gridToScreen(BUS_DEPOT_POSTER_POS.x, BUS_DEPOT_POSTER_POS.y);
      const makeDepotTag = (x: number, y: number, text: string, color: string) =>
        this.add
          .text(x, y - 21, text, {
            fontFamily: 'Outfit, sans-serif',
            fontSize: '9px',
            fontStyle: 'bold',
            color,
            backgroundColor: 'rgba(15, 23, 42, 0.86)',
            padding: { x: 4, y: 1 }
          })
          .setOrigin(0.5)
          .setDepth(1435)
          .setVisible(false);

      this.depotLabels.push(
        makeDepotTag(wandaPos.x, wandaPos.y, 'TICKETS $100', '#d8b4fe'),
        makeDepotTag(posterPos.x, posterPos.y, 'JOBS AD', '#fde047')
      );
    }

    // Crisp indoor counter tags inside Elm Street Bakery (Maple Ave only)
    for (const lbl of this.bakeryCounterLabels) {
      lbl.destroy();
    }
    this.bakeryCounterLabels = [];
    if (isMaple && this.career.unlockedZones.includes('zone_east_elm')) {
      const claraPos = this.map.gridToScreen(
        PORTER_LOCATIONS.elm_bakery.npcPos.x,
        PORTER_LOCATIONS.elm_bakery.npcPos.y
      );
      const bennyPos = this.map.gridToScreen(
        PORTER_FOOD_COUNTERS.elm_bakery_pastry.npcPos.x,
        PORTER_FOOD_COUNTERS.elm_bakery_pastry.npcPos.y
      );
      const makeTag = (x: number, y: number, text: string, color: string) =>
        this.add
          .text(x, y - 20, text, {
            fontFamily: 'Outfit, sans-serif',
            fontSize: '9px',
            fontStyle: 'bold',
            color,
            backgroundColor: 'rgba(15, 23, 42, 0.82)',
            padding: { x: 4, y: 1 }
          })
          .setOrigin(0.5)
          .setDepth(1435)
          .setVisible(false);

      this.bakeryCounterLabels.push(
        makeTag(claraPos.x, claraPos.y, 'JOBS', '#fcd34d'),
        makeTag(bennyPos.x, bennyPos.y, 'PASTRIES', '#fda4af')
      );
    }

    // Metro Commerce Tower indoor suite plaques + exterior entrance sign (Maple Ave only)
    for (const lbl of this.metroTowerLabels) {
      lbl.destroy();
    }
    this.metroTowerLabels = [];
    if (this.metroTowerExteriorLabel) {
      this.metroTowerExteriorLabel.destroy();
      this.metroTowerExteriorLabel = undefined;
    }

    if (isMaple && this.career.unlockedZones.includes('zone_north_grand')) {
      const makePlaque = (gx: number, gy: number, text: string, color: string, offsetY = 0) => {
        const pos = this.map.gridToScreen(gx, gy);
        return this.add
          .text(pos.x, pos.y + offsetY, text, {
            fontFamily: 'Outfit, sans-serif',
            fontSize: '9px',
            fontStyle: 'bold',
            color,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            padding: { x: 4, y: 1.5 }
          })
          .setOrigin(0.5)
          .setDepth(1438)
          .setVisible(false);
      };

      const s202Door = this.map.gridToScreen(20, -16);
      const lobbyDir = this.map.gridToScreen(20, -10);
      this.metroTowerLabels.push(
        makePlaque(17, -13, 'SUITE 101', '#93c5fd', -14),
        makePlaque(24, -13, 'SUITE 102', '#93c5fd', -14),
        makePlaque(17, -16, 'SUITE 201', '#93c5fd', -14),
        this.add
          .text(s202Door.x + this.tileSize / 2, s202Door.y - 14, 'SUITE 202', {
            fontFamily: 'Outfit, sans-serif',
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#93c5fd',
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            padding: { x: 4, y: 1.5 }
          })
          .setOrigin(0.5)
          .setDepth(1438)
          .setVisible(false),
        makePlaque(24, -16, 'SUITE 203', '#93c5fd', -14),
        this.add
          .text(lobbyDir.x + this.tileSize / 2, lobbyDir.y + 4, 'LOBBY · 101–102 / 201–203 ↑', {
            fontFamily: 'Outfit, sans-serif',
            fontSize: '8.5px',
            fontStyle: 'bold',
            color: '#cbd5e1',
            backgroundColor: 'rgba(15, 23, 42, 0.86)',
            padding: { x: 5, y: 1.5 }
          })
          .setOrigin(0.5)
          .setDepth(1438)
          .setVisible(false)
      );

      const extPos = this.map.gridToScreen(20, -8);
      this.metroTowerExteriorLabel = this.add
        .text(extPos.x + this.tileSize / 2, extPos.y - 26, 'METRO COMMERCE TOWER', {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#e0f2fe',
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          padding: { x: 6, y: 2 }
        })
        .setOrigin(0.5)
        .setDepth(1700);
    }

    // Port Mercer & Toby's 3-Story Walk-Up labels + 3F Exotic Pet Terrarium
    for (const item of this.pmLabels) {
      item.text.destroy();
    }
    this.pmLabels = [];
    for (const lbl of this.walkupLabels) {
      lbl.destroy();
    }
    this.walkupLabels = [];
    if (this.terrariumSprite) {
      this.terrariumSprite.destroy();
      this.terrariumSprite = undefined;
    }

    const makePmLabel = (gx: number, gy: number, label: string, color: string, offsetY = -20, depth = 1438) => {
      const p = this.map.gridToScreen(gx, gy);
      return this.add
        .text(p.x, p.y + offsetY, label, {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '9px',
          fontStyle: 'bold',
          color,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          padding: { x: 5, y: 1.5 }
        })
        .setOrigin(0.5)
        .setDepth(depth);
    };

    if (this.currentRealmId === 'port-mercer-realm') {
      const salTag = makePmLabel(7, 24, 'PET FOOD & HUSTLES', '#86efac', -21).setVisible(false);
      const hectorTag = makePmLabel(18, 23, 'EXPRESS BUS', '#d8b4fe', -21).setVisible(false);
      const mannyTag = makePmLabel(18, 5, 'PAWN & JOBS', '#fdba74', -21).setVisible(false);
      const rustyTag = makePmLabel(-3, 15, 'RUSTY · SALVAGE', '#fdba74', -21).setVisible(false);
      const vinceTag = makePmLabel(28, 15, 'VINCE · SMELTER', '#bef264', -21).setVisible(false);
      const stairsTag = makePmLabel(7, 5, '⬆️ STAIRS TO 2F', '#fde047', -21).setVisible(false);
      const tobyExt = makePmLabel(8, 3, "TOBY'S 3F WALK-UP", '#fef08a', -4, 1700);
      const salExt = makePmLabel(7, 21, "SAL'S PET FOOD & LIQUOR", '#86efac', -4, 1700);
      const pawnExt = makePmLabel(18, 3, "MANNY'S PAWN", '#fdba74', -4, 1700);
      const busExt = makePmLabel(18, 21, 'PORT MERCER BUS TERM.', '#d8b4fe', -4, 1700);
      const junkExt = makePmLabel(-3, 12, "RUSTY'S JUNKYARD (WEST)", '#fb923c', -16, 1700);
      const facExt = makePmLabel(28, 12, 'HARBOR FOUNDRY · SMOG BELT', '#a3e635', -16, 1700);
      const sewerExt = makePmLabel(0, 15, '🕳️ SEWER HATCH', '#6ee7b7', -20, 1700);
      const sealedExt = makePmLabel(26, 21, '🔒 SEALED FACTORY (NO GATE)', '#fcd34d', -6, 1700);
      const factoryHatchExt = makePmLabel(23, 24, '🕳️ SEWER ↓', '#6ee7b7', -20, 1700);

      this.pmLabels.push(
        { text: salTag, rect: PORTER_LOCATIONS.pm_pet_liquor.buildingRect },
        { text: hectorTag, rect: PORTER_LOCATIONS.pm_bus_terminal.buildingRect },
        { text: mannyTag, rect: PORTER_LOCATIONS.pm_pawn_shop.buildingRect },
        { text: rustyTag, rect: PORTER_LOCATIONS.pm_junkyard.buildingRect },
        { text: vinceTag, rect: PORTER_LOCATIONS.pm_factory.buildingRect },
        { text: stairsTag, rect: PORTER_LOCATIONS.pm_toby_walkup.buildingRect },
        { text: tobyExt },
        { text: salExt },
        { text: pawnExt },
        { text: busExt },
        { text: junkExt },
        { text: facExt },
        { text: sewerExt },
        { text: sealedExt },
        { text: factoryHatchExt }
      );
    } else if (this.currentRealmId === 'pm-sewer-maze-realm') {
      this.walkupLabels.push(
        makePmLabel(11, 0, '🕳️ PORT MERCER SEWER TUNNEL MAZE', '#6ee7b7', 4, 1700),
        makePmLabel(1, 8, '⬆️ JUNKYARD HATCH', '#fde047', -22, 1700),
        makePmLabel(21, 8, '⬆️ SEALED EAST FACTORY', '#fcd34d', -22, 1700)
      );
    } else if (this.currentRealmId === 'toby-floor2-realm') {
      this.walkupLabels.push(
        makePmLabel(4, 1, "TOBY'S WALK-UP · 2ND FLOOR HALLWAY", '#fde047', -4, 1700),
        makePmLabel(2, 6, '⬇️ 1F LOBBY', '#93c5fd', -20, 1700),
        makePmLabel(6, 2, "⬆️ 3F TOBY'S APT", '#86efac', -20, 1700)
      );
    } else if (this.currentRealmId === 'toby-floor3-realm') {
      const tPos = this.map.gridToScreen(TOBY_TERRARIUM_POS.x, TOBY_TERRARIUM_POS.y);
      this.terrariumSprite = this.add
        .image(tPos.x, tPos.y, 'pt_terrarium')
        .setOrigin(0.5, 0.5)
        .setDepth(1425)
        .setInteractive({ useHandCursor: true });
      this.terrariumSprite.on('pointerdown', () => this.handleTerrariumClick());

      this.walkupLabels.push(
        makePmLabel(5, 1, "TOBY'S 3RD-FLOOR APARTMENT", '#fde047', -4, 1700),
        makePmLabel(TOBY_TERRARIUM_POS.x, TOBY_TERRARIUM_POS.y, '🦎 EXOTIC PETS', '#86efac', -24, 1700),
        makePmLabel(2, 7, '⬇️ 2F STAIRS', '#93c5fd', -20, 1700)
      );
    } else if (this.currentRealmId === 'metro-midtown-realm') {
      const p401 = makePmLabel(4, 7, 'SUITE 401', '#93c5fd', -14).setVisible(false);
      const p402 = makePmLabel(7, 7, 'SUITE 402', '#93c5fd', -14).setVisible(false);
      const p403 = makePmLabel(11, 7, 'SUITE 403', '#93c5fd', -14).setVisible(false);
      const v501 = makePmLabel(22, 7, 'SUITE 501 · LANDLORD', '#fde047', -14).setVisible(false);
      const v502 = makePmLabel(25, 7, 'SUITE 502', '#a5b4fc', -14).setVisible(false);
      const v503 = makePmLabel(29, 7, 'SUITE 503', '#a5b4fc', -14).setVisible(false);
      const railTag = makePmLabel(8, 38, 'ELENA · RAIL & LEASE', '#93c5fd', -21).setVisible(false);
      const deliTag = makePmLabel(24, 38, 'DELI & TOWER RUNS', '#fda4af', -21).setVisible(false);
      const bankTag = makePmLabel(26, 25, '🏦 FIRST NATIONAL BANK', '#6ee7b7', -21).setVisible(false);

      this.pmLabels.push(
        { text: p401, rect: PORTER_LOCATIONS.mt_pinnacle_401.buildingRect },
        { text: p402, rect: PORTER_LOCATIONS.mt_pinnacle_401.buildingRect },
        { text: p403, rect: PORTER_LOCATIONS.mt_pinnacle_401.buildingRect },
        { text: v501, rect: PORTER_LOCATIONS.mt_vanguard_501.buildingRect },
        { text: v502, rect: PORTER_LOCATIONS.mt_vanguard_501.buildingRect },
        { text: v503, rect: PORTER_LOCATIONS.mt_vanguard_501.buildingRect },
        { text: railTag, rect: PORTER_LOCATIONS.mt_rail_terminal.buildingRect },
        { text: deliTag, rect: PORTER_LOCATIONS.mt_espresso_deli.buildingRect },
        { text: bankTag, rect: PORTER_LOCATIONS.mt_first_bank.buildingRect },
        { text: makePmLabel(7, 12, 'PINNACLE TOWER (401–403)', '#7dd3fc', -20, 1700) },
        { text: makePmLabel(25, 12, 'VANGUARD TOWER (501–503)', '#a5b4fc', -20, 1700) },
        { text: makePmLabel(8, 19, 'SKYLINE PRESS HUB', '#bae6fd', -4, 1700) },
        { text: makePmLabel(24, 19, 'GALLERIA & 🏦 FIRST BANK', '#6ee7b7', -4, 1700) },
        { text: makePmLabel(8, 35, 'GRAND CENTRAL RAIL', '#93c5fd', -4, 1700) },
        { text: makePmLabel(24, 35, 'MIDTOWN DELI & ESPRESSO', '#fda4af', -4, 1700) },
        { text: makePmLabel(13, 11, '🚇 SUBWAY ↓', '#fde047', -20, 1700) },
        { text: makePmLabel(20, 11, '🚇 SUBWAY ↓', '#fde047', -20, 1700) },
        { text: makePmLabel(13, 37, '🚇 SUBWAY ↓', '#fde047', -20, 1700) },
        { text: makePmLabel(20, 37, '🚇 SUBWAY ↓', '#fde047', -20, 1700) }
      );
    } else if (this.currentRealmId === 'midtown-subway-realm') {
      this.walkupLabels.push(
        makePmLabel(10, 7, '🚇 MIDTOWN SUBWAY CONCOURSE (TRAFFIC-FREE)', '#fde047', -6, 1700),
        makePmLabel(3, 3, '⬆️ NW · PINNACLE TOWER', '#7dd3fc', -20, 1700),
        makePmLabel(18, 3, '⬆️ NE · VANGUARD TOWER', '#a5b4fc', -20, 1700),
        makePmLabel(3, 18, '⬆️ SW · GRAND CENTRAL', '#93c5fd', -20, 1700),
        makePmLabel(18, 18, '⬆️ SE · MIDTOWN DELI', '#fda4af', -20, 1700)
      );
    } else if (this.currentRealmId === 'food-truck-circuit-realm') {
      const farmTag = makePmLabel(12, 5, '🥬 HANNAH · PRODUCE SUPPLIER', '#86efac', -21).setVisible(false);
      const parkTag = makePmLabel(11, 19, 'CAMILLE · PARK PAVILION', '#f9a8d4', -21).setVisible(false);
      const spiceTag = makePmLabel(33, 5, '🥖 MARCO · SPICE & BAKERY', '#fde68a', -21).setVisible(false);
      const loftTag = makePmLabel(21, 25, 'MILES · CANAL LOFT STUDIOS', '#a5b4fc', -21).setVisible(false);
      const garageTag = makePmLabel(33, 35, 'GWEN · ROADSIDE GARAGE', '#5eead4', -21).setVisible(false);
      const wholeTag = makePmLabel(43, 5, '🥩 VINCE · WHOLESALE COLD', '#bef264', -21).setVisible(false);
      const apexTag = makePmLabel(43, 16, 'CHEF HENRI · APEX TOWER', '#7dd3fc', -21).setVisible(false);
      const exchTag = makePmLabel(43, 36, 'TESSA · EXCHANGE PLAZA', '#f9a8d4', -21).setVisible(false);

      this.pmLabels.push(
        { text: farmTag, rect: PORTER_LOCATIONS.ft_farmstand.buildingRect },
        { text: parkTag, rect: PORTER_LOCATIONS.ft_park_pavilion.buildingRect },
        { text: spiceTag, rect: PORTER_LOCATIONS.ft_spice_depot.buildingRect },
        { text: loftTag, rect: PORTER_LOCATIONS.ft_arts_loft.buildingRect },
        { text: garageTag, rect: PORTER_LOCATIONS.ft_tour_garage.buildingRect },
        { text: wholeTag, rect: PORTER_LOCATIONS.ft_wholesale.buildingRect },
        { text: apexTag, rect: PORTER_LOCATIONS.ft_apex_tower.buildingRect },
        { text: exchTag, rect: PORTER_LOCATIONS.ft_exchange_plaza.buildingRect },
        // District density banners & 3 Vendor Parking Lot signs
        { text: makePmLabel(12.5, 33, '🅿️ VENDOR PARKING · PARKSIDE (LOW)', '#e2e8f0', -6, 1700) },
        { text: makePmLabel(21.5, 13, '🅿️ VENDOR PARKING · ARTS ROW (MID)', '#e2e8f0', -6, 1700) },
        { text: makePmLabel(43.5, 22, '🅿️ VENDOR PARKING · DOWNTOWN (HIGH)', '#e2e8f0', -6, 1700) },
        // Suppliers & Customers across the 3 density zones
        { text: makePmLabel(12, 3, '🥬 GREENLEAF FARMSTAND (SUPPLY)', '#86efac', -18, 1700) },
        { text: makePmLabel(12, 16, 'PARKSIDE BANDSTAND', '#f9a8d4', -18, 1700) },
        { text: makePmLabel(33, 3, '🥖 OLD TOWN SPICE & BAKERY (SUPPLY)', '#fde68a', -18, 1700) },
        { text: makePmLabel(22, 22, 'CANAL LOFT STUDIOS', '#c4b5fd', -18, 1700) },
        { text: makePmLabel(33, 33, "🔧 TOBY'S ROADSIDE GARAGE", '#5eead4', -18, 1700) },
        { text: makePmLabel(43.5, 3, '🥩 METRO WHOLESALE (SUPPLY)', '#bef264', -18, 1700) },
        { text: makePmLabel(43.5, 13, 'APEX FINANCIAL TOWER', '#7dd3fc', -18, 1700) },
        { text: makePmLabel(43.5, 33, 'SKYLINE EXCHANGE PLAZA', '#f9a8d4', -18, 1700) }
      );
    }

    this.syncOpenedChests();
    this.hud?.onMapChanged?.(this.buildMinimapTerrain());
  }

  private clearNavigationPath(keepPending: boolean = false) {
    this.moveWaypoints = [];
    this.moveTargetCell = null;
    this.stuckTimerSec = 0;
    if (!keepPending) {
      this.pendingChestTarget = null;
      this.pendingNpcTalkId = null;
      this.pendingPosterRead = false;
      this.pendingTerrariumInteract = false;
    }
  }

  private resolveClickableTile(worldX: number, worldY: number): { gx: number; gy: number } | null {
    const bounds = this.map.getRealmManager().getWorldBounds();
    const rawGrid = this.map.screenToGrid(worldX, worldY);
    const gx = Phaser.Math.Clamp(rawGrid.x, bounds.minX, bounds.maxX);
    const gy = Phaser.Math.Clamp(rawGrid.y, bounds.minY, bounds.maxY);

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
        if (nx < bounds.minX || nx > bounds.maxX || ny < bounds.minY || ny > bounds.maxY) continue;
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
    if (this.isPaused || this.isDialogueOpen || this.isRetreating || this.phase === 'delivered' || this.phase === 'failed') {
      return;
    }

    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const startGrid = this.map.screenToGrid(this.playerX, this.playerY);
    const clickedGrid = this.map.screenToGrid(worldPt.x, worldPt.y);

    // Clicking/tapping directly on a chest searches it if adjacent, or pathfinds to the nearest adjacent tile
    if (this.chestController.isChestAt(clickedGrid.x, clickedGrid.y)) {
      if (!allowTapSelfToStop) return;
      if (this.chestController.isAdjacent(startGrid.x, startGrid.y, clickedGrid.x, clickedGrid.y, true)) {
        this.clearNavigationPath();
        this.chestController.searchAt(clickedGrid.x, clickedGrid.y);
        return;
      }
      const adj = this.chestController.findWalkableAdjacent(startGrid.x, startGrid.y, clickedGrid.x, clickedGrid.y);
      if (!adj) return;
      const gridPath = this.map.findPath(startGrid.x, startGrid.y, adj.x, adj.y);
      if (!gridPath) return;
      const adjScreen = this.map.gridToScreen(adj.x, adj.y);
      const rawPoints: Array<{ x: number; y: number }> = [
        { x: this.playerX, y: this.playerY },
        ...gridPath.map(p => this.map.gridToScreen(p.x, p.y))
      ];
      if (rawPoints.length === 1) {
        rawPoints.push({ x: adjScreen.x, y: adjScreen.y });
      }
      this.moveWaypoints = this.smoothWaypoints(rawPoints);
      this.moveTargetCell = { gx: adj.x, gy: adj.y };
      this.pendingChestTarget = { gx: clickedGrid.x, gy: clickedGrid.y };
      this.pendingNpcTalkId = null;
      this.stuckTimerSec = 0;
      return;
    }

    // Clicking anywhere on Toby's live touring food truck routes to its active serving window (or next bay if driving!)
    const clickedTobyTruck =
      this.foodTruckCircuit?.isActive() && this.foodTruckCircuit.isPointOnTruck(worldPt.x, worldPt.y);
    const liveWin = clickedTobyTruck ? this.foodTruckCircuit.getActiveWindowGrid() : null;
    const dest = liveWin ? { gx: liveWin.x, gy: liveWin.y } : this.resolveClickableTile(worldPt.x, worldPt.y);
    if (!dest) return;
    if (clickedTobyTruck && allowTapSelfToStop) {
      this.pendingNpcTalkId = 'es_toby_truck';
    }

    const targetScreen = this.map.gridToScreen(dest.gx, dest.gy);

    // Tapping the tile you are currently standing on stops movement (handy for resting / waiting at lights on mobile)
    if (
      allowTapSelfToStop &&
      Phaser.Math.Distance.Between(this.playerX, this.playerY, targetScreen.x, targetScreen.y) < 16
    ) {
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

    // Clear pending chest target on normal movement (preserve pendingNpcTalkId/poster/terrarium if this click targeted them)
    this.pendingChestTarget = null;
    if (
      this.pendingPosterRead &&
      (Math.abs(clickedGrid.x - BUS_DEPOT_POSTER_POS.x) > 1 || Math.abs(clickedGrid.y - BUS_DEPOT_POSTER_POS.y) > 1)
    ) {
      this.pendingPosterRead = false;
    }
    if (
      this.pendingTerrariumInteract &&
      (Math.abs(clickedGrid.x - TOBY_TERRARIUM_POS.x) > 1 || Math.abs(clickedGrid.y - TOBY_TERRARIUM_POS.y) > 1)
    ) {
      this.pendingTerrariumInteract = false;
    }
    if (this.pendingNpcTalkId) {
      const npcLoc = PORTER_LOCATIONS[this.pendingNpcTalkId];
      if (Math.abs(clickedGrid.x - npcLoc.npcPos.x) > 1 || Math.abs(clickedGrid.y - npcLoc.npcPos.y) > 1) {
        this.pendingNpcTalkId = null;
      }
    }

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

  /**
   * Pauses or resumes real-time traffic, pedestrians, delivery timer, stamina, and movement
   * (used when the mobile HUD/Map drawer or Past Runs overlay is open).
   */
  public setPaused(paused: boolean) {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    if (paused) {
      this.tweens.pauseAll();
    } else {
      this.tweens.resumeAll();
    }
    this.pushTelemetry(true);
  }

  public getIsPaused(): boolean {
    return this.isPaused;
  }

  private applyResponsiveCameraZoom(width: number, height: number) {
    if (!this.cameras?.main) return;
    const minDim = Math.min(width, height);
    // Zoom out slightly on narrow mobile screens so players have clear sightlines for fast Grand Blvd traffic
    const zoom = width < 520 ? 0.78 : minDim < 620 ? 0.88 : 1.0;
    this.cameras.main.setZoom(zoom);
  }

  /**
   * Clears the saved Best/Worst record for the currently active job.
   */
  public clearBestRecord() {
    delete this.career.recordsByJob[this.activeJob.id];
    this.saveCareerState();
    this.hud?.onLog?.(`Cleared personal records for "${this.activeJob.title}".`, 'system');
    this.pushTelemetry(true);
  }

  /**
   * Resets all job records and re-locks expanded neighborhood zones back to Day 1.
   */
  public resetCareer() {
    const realmManager = this.map.getRealmManager();
    for (const zoneId of Object.keys(PORTER_ZONES) as PorterZoneId[]) {
      realmManager.setStoryFlag(zoneId, false);
    }
    this.career = {
      bankBalance: CHAPTER1_INITIAL_BANK,
      health: CHAPTER1_INITIAL_HEALTH,
      unlockedZones: [],
      unlockedJobs: [...INITIAL_UNLOCKED_JOBS],
      openedChests: [],
      hasReadDispatchPoster: false,
      chapter1Complete: false,
      chapter2Complete: false,
      chapter3Complete: false,
      cateringReputation: 0,
      petFoodPacks: 0,
      petHunger: 35,
      petsFedCount: 0,
      lastChapter: 'chapter1',
      recordsByJob: {}
    };
    this.activeChapter = 'chapter1';
    this.scenario = MAPLE_AVENUE_SCENARIO;
    this.currentRealmId = MAPLE_AVENUE_SCENARIO.realmId;
    this.health = CHAPTER1_INITIAL_HEALTH;
    this.saveCareerState();
    this.traffic.setScenario(this.scenario);
    this.traffic.setActive(true);
    this.pedestrians.setScenario(this.scenario);
    this.pedestrians.setActive(true);
    this.smogClouds.setScenario(this.scenario);
    this.smogClouds.setActive(false);
    this.foodCart.setScenario(this.scenario);
    this.foodCart.setActive(false);
    this.foodTruckCircuit.setActive(false);
    this.weatherShade.setScenario(this.scenario);
    this.weatherShade.setEnabled(true);
    this.map.loadRealm(this.scenario.realmId);
    this.syncWorldBoundsAndNpcs();
    this.hud?.onLog?.('Career reset — back at Cedar Street Bus Depot with $1.00 and 50% Health.', 'system');
    this.trackedLeadLocationId = null;
    this.trackedLeadJobId = null;
    this.suppressAutoTalkId = null;
    this.startAtBusDepot();
  }

  private ensureZonesUnlocked(zones: PorterZoneId[]) {
    const newlyUnlocked: PorterZoneId[] = [];
    const realmManager = this.map.getRealmManager();
    for (const zoneId of zones) {
      if (!this.career.unlockedZones.includes(zoneId)) {
        this.career.unlockedZones.push(zoneId);
        newlyUnlocked.push(zoneId);
      }
      realmManager.setStoryFlag(zoneId, true);
    }

    if (newlyUnlocked.length > 0) {
      this.saveCareerState();
      this.map.loadRealm(this.scenario.realmId);
      this.syncWorldBoundsAndNpcs();
      if (this.phase === 'free_roam') {
        this.traffic.reset();
      }
      for (const z of newlyUnlocked) {
        this.hud?.onLog?.(
          `🚧 Barricades cleared! ${PORTER_ZONES[z].name} is now open on your neighborhood map.`,
          'pickup'
        );
      }
    }
  }

  public isOneTimeJobCompleted(job: PorterJobConfig): boolean {
    return Boolean(job.oneTime && (this.career.recordsByJob[job.id]?.runsCompleted ?? 0) > 0);
  }

  /**
   * Returns all unlocked jobs dispatched personally by the NPC at `locationId`.
   */
  public getJobsOfferedByNpc(locationId: PorterLocationId): PorterJobConfig[] {
    const jobs = PORTER_JOBS.filter(
      j =>
        j.originLocationId === locationId &&
        this.career.unlockedJobs.includes(j.id) &&
        !this.isOneTimeJobCompleted(j)
    );
    // If the player walked here following a tracked tip, sort that job first
    if (this.trackedLeadJobId) {
      jobs.sort((a, b) => (a.id === this.trackedLeadJobId ? -1 : b.id === this.trackedLeadJobId ? 1 : 0));
    }
    return jobs;
  }

  /**
   * Enters free-roam mode right where the player is standing so they can walk around
   * the unlocked neighborhood and talk to NPCs in person for job details.
   */
  public enterFreeRoam(opts: { trackLocationId?: PorterLocationId; trackJobId?: string } = {}) {
    this.phase = 'free_roam';
    this.isDialogueOpen = false;
    this.activeConversationSingleAccept = null;
    this.parcelBadge.setVisible(false);
    this.elapsedSec = 0;
    this.packageCondition = 100;
    this.avenueCrossings = 0;
    this.trafficFines = 0;
    this.violationSeconds = 0;
    this.violationTickAccum = 0;
    this.activeViolation = 'none';
    this.clearNavigationPath();

    // Suppress immediate auto-reopen for whichever NPC or counter the player is standing beside right now
    const nearestNpc = this.findNearestUnlockedNpc(60);
    const nearestCounter = this.findNearestUnlockedFoodCounter(60);
    this.suppressAutoTalkId = nearestNpc ? nearestNpc.id : nearestCounter ? nearestCounter.id : null;

    if (opts.trackLocationId) {
      const targetLoc = PORTER_LOCATIONS[opts.trackLocationId];
      if (targetLoc.requiredZone) {
        this.ensureZonesUnlocked([targetLoc.requiredZone]);
      }
      this.trackedLeadLocationId = opts.trackLocationId;
      this.trackedLeadJobId = opts.trackJobId ?? null;
      this.hud?.onLog?.(
        `🧭 Free Roam: Head to ${targetLoc.buildingName} and talk to ${targetLoc.npcName} for job details.`,
        'system'
      );
    } else {
      this.hud?.onLog?.(
        '🚶 Free Roam: Walk up to any NPC with a gold beacon to hear their available jobs.',
        'system'
      );
    }

    this.hud?.onDialogue?.(null);
    this.pushTelemetry(true);
  }

  /**
   * Follows a tip pointing to another NPC elsewhere in the neighborhood:
   * unlocks that lead and drops the player into Free Roam with a minimap waypoint
   * so they navigate there and speak with that NPC in person.
   */
  public followTipToNpc(jobId: string) {
    const job = getPorterJob(jobId);
    if (!this.career.unlockedJobs.includes(job.id)) {
      this.career.unlockedJobs.push(job.id);
      this.saveCareerState();
    }

    const jobChapter: PorterChapterId = job.chapter ?? 'chapter1';
    if (jobChapter !== this.activeChapter) {
      this.travelToChapter(jobChapter);
    } else if (!this.isStreetRealm()) {
      const returnSpawn = this.currentRealmId.startsWith('toby-floor')
        ? PORTER_LOCATIONS.pm_toby_walkup.spawnPos
        : this.activeChapter === 'chapter4'
          ? this.foodTruckCircuit.getActiveWindowGrid()
          : this.activeChapter === 'chapter3'
          ? PORTER_LOCATIONS.mt_rail_terminal.spawnPos
          : this.activeChapter === 'chapter2'
            ? PORTER_LOCATIONS.pm_bus_terminal.spawnPos
            : PORTER_LOCATIONS.cedar_bus_depot.spawnPos;
      this.loadPorterRealm(this.scenario.realmId, returnSpawn);
    }

    const originLoc = PORTER_LOCATIONS[job.originLocationId];
    // If the player is already standing right next to that NPC inside their room, just talk to them directly!
    if (this.canInteractWithTarget(originLoc.npcPos, originLoc.realmId, 76, originLoc.buildingRect)) {
      this.trackedLeadLocationId = originLoc.id;
      this.trackedLeadJobId = job.id;
      this.openNpcConversation(originLoc.id);
      return;
    }

    this.enterFreeRoam({
      trackLocationId: job.originLocationId,
      trackJobId: job.id
    });
  }

  /**
   * Switches to / replays a job (used for Groundhog Day replays or starting an accepted local NPC job).
   */
  public startJob(
    jobId: string,
    opts: {
      keepPosition?: boolean;
      autoAccept?: boolean;
      resetLoopCount?: boolean;
      preserveHealth?: boolean;
      deferDialogue?: boolean;
    } = {}
  ) {
    const job = getPorterJob(jobId);
    if (this.isOneTimeJobCompleted(job)) {
      this.hud?.onLog?.(`✓ "${job.title}" is a one-time story delivery and has already been completed!`, 'system');
      this.enterFreeRoam();
      return;
    }
    const jobChapter: PorterChapterId = job.chapter ?? 'chapter1';
    const targetScenario = this.getScenarioForChapter(jobChapter);
    let keepPos = opts.keepPosition;

    if (jobChapter !== this.activeChapter || this.currentRealmId !== targetScenario.realmId) {
      this.activeChapter = jobChapter;
      this.scenario = targetScenario;
      this.career.lastChapter = jobChapter;
      this.currentRealmId = targetScenario.realmId;
      this.map.loadRealm(targetScenario.realmId);
      this.traffic.setScenario(this.scenario);
      this.traffic.setActive(true);
      this.pedestrians.setScenario(this.scenario);
      this.pedestrians.setActive(true);
      this.smogClouds.setScenario(this.scenario);
      this.smogClouds.setActive(true);
      this.foodCart.setScenario(this.scenario);
      this.foodCart.setActive(true);
      this.weatherShade.setScenario(this.scenario);
      this.weatherShade.setEnabled(true);
      this.syncWorldBoundsAndNpcs();
      keepPos = false;
    }

    const isSwitchingJob = job.id !== this.activeJob.id;
    this.activeJob = job;
    this.trackedLeadLocationId = null;
    this.trackedLeadJobId = null;
    this.activeConversationSingleAccept = null;

    if (!this.career.unlockedJobs.includes(job.id)) {
      this.career.unlockedJobs.push(job.id);
    }

    this.ensureZonesUnlocked(job.requiredZones);
    this.saveCareerState();

    // Configure per-job weather & intersection signals
    this.traffic.setBrokenIntersections(job.brokenIntersections ?? []);
    this.weatherShade.setWeather(job.defaultWeather);

    if (opts.resetLoopCount || isSwitchingJob) {
      this.dayLoop = 1;
    }

    this.restartDay(false, {
      keepPosition: keepPos,
      autoAccept: opts.autoAccept,
      preserveHealth: opts.preserveHealth,
      deferDialogue: opts.deferDialogue
    });
  }

  /**
   * Resets the currently active job deterministically (Groundhog Day loop).
   */
  public restartDay(
    incrementLoop: boolean = true,
    opts: {
      keepPosition?: boolean;
      autoAccept?: boolean;
      preserveHealth?: boolean;
      deferDialogue?: boolean;
    } = {}
  ) {
    if (incrementLoop && (this.phase === 'free_roam' || this.isOneTimeJobCompleted(this.activeJob))) {
      if (this.activeChapter === 'chapter4') {
        this.travelToChapter('chapter4');
      } else if (this.activeChapter === 'chapter3') {
        this.travelToChapter('chapter3');
      } else if (this.activeChapter === 'chapter2') {
        this.travelToChapter('chapter2');
      } else {
        this.startAtBusDepot();
      }
      return;
    }

    if (incrementLoop) {
      this.dayLoop += 1;
    }

    const originLoc = this.getOriginLocation();
    const destLoc = this.getDestinationLocation();

    this.phase = 'awaiting_pickup';
    this.elapsedSec = 0;
    this.stamina = 100;
    this.packageCondition = 100;
    this.avenueCrossings = 0;
    this.nearMisses = 0;
    this.trafficFines = 0;
    this.violationSeconds = 0;
    this.violationTickAccum = 0;
    this.activeViolation = 'none';
    this.isRetreating = false;
    this.invulnUntilMs = 0;
    this.clearNavigationPath();
    this.parcelBadge.setVisible(false);

    let spawnGrid = originLoc.id === 'es_toby_truck' ? this.foodTruckCircuit.getActiveWindowGrid() : originLoc.spawnPos;
    if (opts.keepPosition) {
      const curGrid = this.map.screenToGrid(this.playerX, this.playerY);
      if (this.map.isWalkable(curGrid.x, curGrid.y)) {
        spawnGrid = curGrid;
      }
    }

    const screen = this.map.gridToScreen(spawnGrid.x, spawnGrid.y);
    this.playerX = screen.x;
    this.playerY = screen.y;
    this.lastSafePos = { x: screen.x, y: screen.y };
    this.lastGridCell = { x: spawnGrid.x, y: spawnGrid.y };
    this.lastAvenueSide = spawnGrid.x <= this.scenario.westSidewalkCol ? 'west' : 'east';

    this.tweens.killTweensOf(this.playerSprite);
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.parcelBadge.setPosition(this.playerX + 10, this.playerY + 4);

    this.cameras.main.centerOn(this.playerX, this.playerY);
    this.map.updateFrustum(this.cameras.main, spawnGrid.x, spawnGrid.y, true);
    this.map.checkBuildingCutaway(spawnGrid.x, spawnGrid.y);

    // Deterministic reset of traffic lights, cars, dog walkers, smog & mobile cart
    this.traffic.reset();
    this.pedestrians.reset();
    this.smogClouds.reset();
    this.foodCart.reset();

    if (opts.autoAccept) {
      this.acceptPickup();
    } else if (opts.deferDialogue) {
      this.isDialogueOpen = false;
      this.activeConversationSingleAccept = null;
      this.hud?.onDialogue?.(null);
      this.hud?.onLog?.(
        `☀️ ${this.activeJob.title} (Loop #${this.dayLoop}) — Click/tap ${originLoc.npcName} (or press Space/E) inside ${originLoc.buildingName} to start, or explore first!`,
        'system'
      );
      this.pushTelemetry(true);
    } else {
      this.hud?.onLog?.(
        `☀️ ${this.activeJob.title} (Loop #${this.dayLoop}) — Talk to ${originLoc.npcName} inside ${originLoc.buildingName} to head for ${destLoc.buildingName}.`,
        'system'
      );
      this.openPickupDialogue();
      this.pushTelemetry(true);
    }
  }

  private openPickupDialogue() {
    this.openNpcConversation(this.activeJob.originLocationId, this.activeJob.id);
  }

  /**
   * Opens an in-person NPC conversation showing full details ONLY for jobs that this
   * specific NPC personally dispatches (since the player is standing right next to them).
   */
  public openNpcConversation(locationId: PorterLocationId, highlightJobId?: string) {
    if (locationId === 'cedar_diner') {
      this.openFoodCounterDialog('cedar_diner', highlightJobId ? 'next' : undefined);
      return;
    }
    if (locationId === 'pm_pet_liquor') {
      this.openFoodCounterDialog('pm_pet_liquor', highlightJobId ? 'next' : undefined);
      return;
    }
    if (locationId === 'mt_espresso_deli') {
      this.openFoodCounterDialog('mt_espresso_deli', highlightJobId ? 'next' : undefined);
      return;
    }
    if (locationId === 'cedar_bus_depot') {
      this.openBusDepotDialog();
      return;
    }
    if (locationId === 'pm_bus_terminal') {
      this.openPortMercerTerminalDialog();
      return;
    }
    if (locationId === 'mt_rail_terminal') {
      this.openMidtownTerminalDialog();
      return;
    }

    const loc = PORTER_LOCATIONS[locationId];
    const offeredJobs = this.getJobsOfferedByNpc(locationId);

    if (highlightJobId) {
      offeredJobs.sort((a, b) => (a.id === highlightJobId ? -1 : b.id === highlightJobId ? 1 : 0));
    }

    if (this.trackedLeadLocationId === locationId) {
      this.trackedLeadLocationId = null;
      this.trackedLeadJobId = null;
    }

    this.isDialogueOpen = true;
    this.clearNavigationPath();

    const jobOffers: PorterJobOffer[] = offeredJobs.map(job => {
      const unlocksNewZones = job.requiredZones.filter(z => !this.career.unlockedZones.includes(z));
      return {
        kind: 'outbound',
        isLocalNpc: true,
        job,
        originNpcName: loc.npcName,
        originBuildingName: loc.buildingName,
        pitch: `${job.pickupGreeting} (${job.packageNote})`,
        unlocksNewZones,
        bestRecord: this.career.recordsByJob[job.id] ?? null,
        callback: () => {
          this.activeConversationSingleAccept = null;
          if (this.phase === 'awaiting_pickup' && job.id === this.activeJob.id) {
            this.acceptPickup();
          } else {
            this.startJob(job.id, {
              keepPosition: true,
              autoAccept: true,
              resetLoopCount: job.id !== this.activeJob.id
            });
          }
        }
      };
    });

    this.activeConversationSingleAccept = jobOffers.length === 1 ? jobOffers[0].callback : null;

    const greetingText =
      jobOffers.length === 0
        ? `"Good to see you! I don't have any parcels heading out right now—check with the other shops around Maple Avenue."`
        : jobOffers.length === 1
        ? `"${jobOffers[0].job.pickupGreeting}"`
        : `"Good timing! I've got ${jobOffers.length} parcels ready to go from ${loc.buildingName}. Hover one to check the route on your map, and let me know which one you're taking!"`;

    const actions: Array<{ label: string; primary?: boolean; callback: () => void }> = [
      {
        label: '🚶 Step Away (Free Roam)',
        callback: () => this.enterFreeRoam()
      }
    ];
    if (jobOffers.length === 1) {
      actions.push({
        label: `📦 Accept "${jobOffers[0].job.title}" & Start Clock (Space)`,
        primary: true,
        callback: () => jobOffers[0].callback()
      });
    }

    this.hud?.onDialogue?.({
      speaker: loc.npcName,
      role: `${loc.npcRole} · ${loc.buildingName}`,
      text: greetingText,
      jobOffers,
      actions
    });

    this.pushTelemetry(true);
  }

  /**
   * Opens Wanda's ticket counter dialog at Cedar Street Bus Depot:
   * frames the Chapter 1 objective ($100 bus fare to apartment-sit for Cousin Toby in Port Mercer)
   * and sells the ticket once the player has earned $100.
   */
  public openBusDepotDialog() {
    const depot = PORTER_LOCATIONS.cedar_bus_depot;
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const bank = this.career.bankBalance;
    const goal = CHAPTER1_BUS_TICKET_COST;
    const remaining = Math.max(0, Math.round((goal - bank) * 100) / 100);
    const canAfford = bank + 0.0001 >= goal;

    if (this.career.chapter1Complete) {
      this.hud?.onDialogue?.({
        speaker: depot.npcName,
        role: `${depot.npcRole} · ${depot.buildingName}`,
        text: `"Your Port Mercer Express pass covers unlimited free round-trips between Maple Ave and Port Mercer! Hop on at Bay 1 or use your Bus Ticket button anytime—no extra fare."`,
        actions: [
          {
            label: '🚶 Stay on Maple Ave',
            callback: () => {
              this.isDialogueOpen = false;
              this.suppressAutoTalkId = 'cedar_bus_depot';
              this.hud?.onDialogue?.(null);
              this.pushTelemetry(true);
            }
          },
          {
            label: '🚌 Ride Free to Port Mercer (Ch. 2)',
            primary: true,
            callback: () => this.travelToChapter('chapter2')
          }
        ]
      });
      this.pushTelemetry(true);
      return;
    }

    if (canAfford) {
      this.hud?.onDialogue?.({
        speaker: depot.npcName,
        role: `🚌 Commuter Pass Ready! · ${depot.buildingName}`,
        text: `"Well look at you—$${bank.toFixed(2)} in the bank! That covers the $${goal.toFixed(2)} Port Mercer Express unlimited commuter pass with cash to spare—once you buy it, you can ride freely between Maple Ave and Port Mercer anytime. Ready to punch your pass?"`,
        actions: [
          {
            label: '🚶 Not Yet (Keep Running)',
            callback: () => {
              this.isDialogueOpen = false;
              this.suppressAutoTalkId = 'cedar_bus_depot';
              this.hud?.onDialogue?.(null);
              this.pushTelemetry(true);
            }
          },
          {
            label: `🚌 Buy Unlimited Bus Pass (-$${goal.toFixed(2)})`,
            primary: true,
            callback: () => this.purchaseBusTicket()
          }
        ]
      });
      this.pushTelemetry(true);
      return;
    }

    const hpHint =
      this.health < 75
        ? ' Also, you look beat—once you scrape together a few bucks, grab a bite at Cedar Corner Diner just west across Maple Ave.'
        : '';

    this.hud?.onDialogue?.({
      speaker: depot.npcName,
      role: `Bus Pass Goal: $${bank.toFixed(2)} / $${goal.toFixed(2)}`,
      text: `"Port Mercer Express commuter pass is $${goal.toFixed(2)} flat—steep upfront, I know, but it buys unlimited free rides back and forth between Maple Ave and Port Mercer! No IOUs even if your chaotic cousin Toby swore he'd wire the fare before his phone died. You've got $${bank.toFixed(2)} on hand ($${remaining.toFixed(2)} to go). Check the yellow Maple Dispatch hiring poster right there on the wall—Mina pays same-day cash for foot couriers.${hpHint}"`,
      actions: [
        {
          label: '📋 Read Maple Dispatch Poster',
          primary: true,
          callback: () => this.openHiringPosterDialog()
        },
        {
          label: '🚶 Step Away',
          callback: () => {
            this.isDialogueOpen = false;
            this.suppressAutoTalkId = 'cedar_bus_depot';
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        }
      ]
    });
    this.pushTelemetry(true);
  }

  private purchaseBusTicket() {
    if (this.career.bankBalance + 0.0001 < CHAPTER1_BUS_TICKET_COST) return;
    this.career.bankBalance = Math.round((this.career.bankBalance - CHAPTER1_BUS_TICKET_COST) * 100) / 100;
    this.career.chapter1Complete = true;
    this.saveCareerState();

    const depot = PORTER_LOCATIONS.cedar_bus_depot;
    const pos = this.map.gridToScreen(depot.npcPos.x, depot.npcPos.y);
    this.spawnFloatingAlert(pos.x, pos.y - 24, '🚌 TICKET PURCHASED!', '#c084fc');
    this.hud?.onLog?.(
      `🚌 Chapter 1 Complete! Purchased the $${CHAPTER1_BUS_TICKET_COST.toFixed(2)} Port Mercer Express ticket! Remaining Bank: $${this.career.bankBalance.toFixed(2)}.`,
      'success'
    );

    this.hud?.onDialogue?.({
      speaker: 'Chapter 1 Complete — Port Mercer Bound!',
      role: `🚌 Express Ticket Punched · Bank: $${this.career.bankBalance.toFixed(2)}`,
      text: `You hand Wanda $${CHAPTER1_BUS_TICKET_COST.toFixed(2)} and slip the Port Mercer Express ticket into your jacket! Chapter 2 is ready to board: Cousin Toby's rundown 3-story walk-up, Sal's Corner Pet Food & Liquor, meaner dogs, corner thugs, red-light runners, and cracked sidewalks. You can travel back and forth anytime using the Bus Ticket button!`,
      actions: [
        {
          label: '🚶 Stay on Maple Ave',
          callback: () => {
            this.isDialogueOpen = false;
            this.suppressAutoTalkId = 'cedar_bus_depot';
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        },
        {
          label: '🚌 Use Bus Ticket → Port Mercer (Ch. 2)',
          primary: true,
          callback: () => this.travelToChapter('chapter2')
        }
      ]
    });
    this.pushTelemetry(true);
  }

  /**
   * Hector's Port Mercer Bus & Rail Terminal dialog:
   * tracks the Chapter 2 objective (feed Toby's pets 3x + $250 Metro Midtown Rail Pass),
   * sells the unlimited rail pass, and lets you ride free between unlocked chapters.
   */
  public openPortMercerTerminalDialog() {
    const term = PORTER_LOCATIONS.pm_bus_terminal;
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const bank = this.career.bankBalance;
    const packs = this.career.petFoodPacks ?? 0;
    const hunger = Math.round(this.career.petHunger ?? 35);
    const fedCount = this.career.petsFedCount ?? 0;
    const hasFedEnough = fedCount >= CHAPTER2_MIN_PET_FEEDINGS;
    const canAffordRail = bank + 0.0001 >= CHAPTER2_RAIL_PASS_COST;
    const remaining = Math.max(0, Math.round((CHAPTER2_RAIL_PASS_COST - bank) * 100) / 100);

    if (this.career.chapter2Complete) {
      this.hud?.onDialogue?.({
        speaker: term.npcName,
        role: `${term.npcRole} · ${term.buildingName}`,
        text: `"Your Metro Rail Pass & Bus Pass both cover unlimited free rides! Hop straight into Metro Midtown (big skyscrapers & 4-lane expressways) or head back to Maple Ave anytime—or keep running East–West Port Mercer hauls!"`,
        actions: [
          {
            label: '🚌 Ride Free to Maple Ave (Ch. 1)',
            callback: () => this.travelToChapter('chapter1')
          },
          {
            label: '🚇 Ride Free to Metro Midtown (Ch. 3)',
            primary: true,
            callback: () => this.travelToChapter('chapter3')
          },
          {
            label: '🚶 Stay in Port Mercer',
            callback: () => {
              this.isDialogueOpen = false;
              this.suppressAutoTalkId = 'pm_bus_terminal';
              this.hud?.onDialogue?.(null);
              this.pushTelemetry(true);
            }
          }
        ]
      });
      this.pushTelemetry(true);
      return;
    }

    if (hasFedEnough && canAffordRail) {
      this.hud?.onDialogue?.({
        speaker: term.npcName,
        role: `🚇 Metro Rail Pass Ready! · ${term.buildingName}`,
        text: `"You kept Toby's exotic pets fed (${fedCount} feedings!) AND saved $${bank.toFixed(2)}! That covers the $${CHAPTER2_RAIL_PASS_COST.toFixed(2)} unlimited Metro Midtown Rail Pass—head downtown to deliver Toby's signed lease renewal straight to his landlord in Vanguard Tower and unlock unlimited rides across all 3 districts!"`,
        actions: [
          {
            label: '🚌 Ride Free to Maple Ave (Ch. 1)',
            callback: () => this.travelToChapter('chapter1')
          },
          {
            label: `🚇 Buy Metro Midtown Rail Pass (-$${CHAPTER2_RAIL_PASS_COST.toFixed(2)})`,
            primary: true,
            callback: () => this.purchaseRailPass()
          }
        ]
      });
      this.pushTelemetry(true);
      return;
    }

    const goalStatus = !hasFedEnough
      ? `Feed Toby's 3F pets ${CHAPTER2_MIN_PET_FEEDINGS - fedCount} more time(s) (${fedCount}/${CHAPTER2_MIN_PET_FEEDINGS}) & save $${remaining.toFixed(2)} more for the $${CHAPTER2_RAIL_PASS_COST} Metro Midtown Rail Pass.`
      : `Toby's pets are settled (${fedCount}/${CHAPTER2_MIN_PET_FEEDINGS} feedings ✓)! Just $${remaining.toFixed(2)} more for the $${CHAPTER2_RAIL_PASS_COST} unlimited Metro Midtown Rail Pass.`;

    this.hud?.onDialogue?.({
      speaker: term.npcName,
      role: `Ch. 2 Goal: Pets ${fedCount}/${CHAPTER2_MIN_PET_FEEDINGS} · $${bank.toFixed(2)} / $${CHAPTER2_RAIL_PASS_COST}`,
      text: `"Welcome to Port Mercer! ${goalStatus} Your Bus Pass lets you ride back to Maple Ave free anytime. Toby's 3F walk-up is NW on Dock St (${hunger}% fed, carrying ${packs} chow), Sal's Pet Food & Liquor is across Foundry St, Rusty's Junkyard is West, and Vince's smoggy Harbor Foundry is East—watch for Margo's rolling food cart on clean streets!"`,
      actions: [
        {
          label: '🚌 Ride Free to Maple Ave (Ch. 1)',
          callback: () => this.travelToChapter('chapter1')
        },
        {
          label: "🧭 Track Sal's Pet Food & Liquor",
          callback: () => {
            this.isDialogueOpen = false;
            this.hud?.onDialogue?.(null);
            this.enterFreeRoam({
              trackLocationId: 'pm_pet_liquor',
              trackJobId: 'pm-dockside-rush'
            });
          }
        },
        {
          label: '🚶 Explore Port Mercer',
          primary: true,
          callback: () => {
            this.isDialogueOpen = false;
            this.suppressAutoTalkId = 'pm_bus_terminal';
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        }
      ]
    });
    this.pushTelemetry(true);
  }

  private purchaseRailPass() {
    if (
      this.career.bankBalance + 0.0001 < CHAPTER2_RAIL_PASS_COST ||
      (this.career.petsFedCount ?? 0) < CHAPTER2_MIN_PET_FEEDINGS
    ) {
      return;
    }
    this.career.bankBalance = Math.round((this.career.bankBalance - CHAPTER2_RAIL_PASS_COST) * 100) / 100;
    this.career.chapter2Complete = true;
    this.saveCareerState();

    const term = PORTER_LOCATIONS.pm_bus_terminal;
    const pos = this.map.gridToScreen(term.npcPos.x, term.npcPos.y);
    this.spawnFloatingAlert(pos.x, pos.y - 24, '🚇 METRO RAIL PASS UNLOCKED!', '#60a5fa');
    this.hud?.onLog?.(
      `🚇 Chapter 2 Complete! Purchased the $${CHAPTER2_RAIL_PASS_COST.toFixed(2)} unlimited Metro Midtown Rail Pass! Remaining Bank: $${this.career.bankBalance.toFixed(2)}.`,
      'success'
    );

    this.hud?.onDialogue?.({
      speaker: 'Chapter 2 Complete — Metro Midtown Unlocked!',
      role: `🚇 Unlimited Rail Pass · Bank: $${this.career.bankBalance.toFixed(2)}`,
      text: `You punch your Metro Midtown Express Rail Pass! Chapter 3 awaits: towering glass skyscrapers (Pinnacle Tower & Vanguard Corporate Tower), triple 4-lane expressways packed with fast sports-car flyers, underground Subway Concourse shortcuts, and Toby's landlord waiting in Suite 501. Travel freely between Maple Ave, Port Mercer, and Metro Midtown anytime!`,
      actions: [
        {
          label: '🚶 Stay in Port Mercer',
          callback: () => {
            this.isDialogueOpen = false;
            this.suppressAutoTalkId = 'pm_bus_terminal';
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        },
        {
          label: '🚇 Board Express Rail → Metro Midtown (Ch. 3)',
          primary: true,
          callback: () => this.travelToChapter('chapter3')
        }
      ]
    });
    this.pushTelemetry(true);
  }

  /**
   * Elena's Grand Central Rail Terminal dialog in Chapter 3 (Metro Midtown):
   * offers Toby's one-time Lease Renewal mission + free express travel across all unlocked chapters.
   */
  public openMidtownTerminalDialog() {
    const loc = PORTER_LOCATIONS.mt_rail_terminal;
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const offeredJobs = this.getJobsOfferedByNpc('mt_rail_terminal');
    const jobOffers: PorterJobOffer[] = offeredJobs.map(job => ({
      kind: 'outbound',
      isLocalNpc: true,
      job,
      originNpcName: loc.npcName,
      originBuildingName: loc.buildingName,
      pitch: `${job.pickupGreeting} (${job.packageNote})`,
      unlocksNewZones: [],
      bestRecord: this.career.recordsByJob[job.id] ?? null,
      callback: () => {
        this.activeConversationSingleAccept = null;
        this.startJob(job.id, {
          keepPosition: true,
          autoAccept: true,
          resetLoopCount: job.id !== this.activeJob.id
        });
      }
    }));

    const actions: Array<{ label: string; primary?: boolean; callback: () => void }> = [];
    let text: string;

    if (this.career.chapter3Complete) {
      text =
        `"Welcome back to Grand Central! Cousin Toby's refurbished food truck is up and running on the touring circuit—hop straight onto the road with him (Ch. 4) or ride back to Port Mercer & Maple Ave anytime!"`;
      actions.push({
        label: "🚚 Toby's Food Truck Tour (Ch. 4)",
        primary: true,
        callback: () => this.travelToChapter('chapter4')
      });
    } else {
      const remainingCash = Math.max(0, CHAPTER3_TRUCK_DEPOSIT_COST - this.career.bankBalance);
      text =
        remainingCash <= 0
          ? `"Great news—you've saved $${this.career.bankBalance.toFixed(2)}! Head over to Nora at Midtown First National Bank (inside Midtown Galleria, Mid-East) to deposit $${CHAPTER3_TRUCK_DEPOSIT_COST} into Toby's Food Truck Refurbishment Fund and hit the road together!"`
          : `"Welcome to Metro Midtown! Midtown's 4-lane expressways pay big—once you've saved $${CHAPTER3_TRUCK_DEPOSIT_COST} ($${remainingCash.toFixed(2)} to go), visit Nora at Midtown First National Bank (inside Midtown Galleria, Mid-East) to deposit the refurbishment fund for Cousin Toby's touring food truck! Remember the 4 corner Subway Concourse stairs bypass surface gridlock."`;
      actions.push({
        label: '🧭 Track First National Bank (Nora)',
        primary: remainingCash <= 0 && jobOffers.length === 0,
        callback: () => this.enterFreeRoam({ trackLocationId: 'mt_first_bank' })
      });
    }

    actions.push(
      {
        label: '🚌 Maple Ave (Ch. 1)',
        callback: () => this.travelToChapter('chapter1')
      },
      {
        label: '🚌 Port Mercer (Ch. 2)',
        callback: () => this.travelToChapter('chapter2')
      },
      {
        label: '🚶 Explore Midtown',
        primary: !this.career.chapter3Complete && jobOffers.length === 0 && this.career.bankBalance < CHAPTER3_TRUCK_DEPOSIT_COST,
        callback: () => {
          this.isDialogueOpen = false;
          this.suppressAutoTalkId = 'mt_rail_terminal';
          this.hud?.onDialogue?.(null);
          this.pushTelemetry(true);
        }
      }
    );

    this.hud?.onDialogue?.({
      speaker: loc.npcName,
      role: `${loc.npcRole} · ${loc.buildingName}`,
      text,
      jobOffers: jobOffers.length > 0 ? jobOffers : undefined,
      actions
    });
    this.pushTelemetry(true);
  }

  /**
   * Nora's Midtown First National Bank dialog in Chapter 3 (inside Midtown Galleria):
   * lets the courier deposit $200 into Cousin Toby's Food Truck Refurbishment Fund to unlock Chapter 4!
   */
  public openFirstBankDialog() {
    const loc = PORTER_LOCATIONS.mt_first_bank;
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const bank = this.career.bankBalance;
    const canAfford = bank + 0.0001 >= CHAPTER3_TRUCK_DEPOSIT_COST;
    const remaining = Math.max(0, CHAPTER3_TRUCK_DEPOSIT_COST - bank);

    const actions: Array<{ label: string; primary?: boolean; callback: () => void }> = [];
    let text: string;

    if (this.career.chapter3Complete) {
      text =
        `"Your $${CHAPTER3_TRUCK_DEPOSIT_COST}.00 refurbishment deposit cleared! Cousin Toby's food truck passed inspection and is rolling clockwise across the multi-density touring circuit. Ready to jump back on the road with him?"`;
      actions.push({
        label: "🚚 Go on the Road with Toby (Ch. 4)",
        primary: true,
        callback: () => this.travelToChapter('chapter4')
      });
    } else if (canAfford) {
      text =
        `"Welcome to Midtown First National Bank! Cousin Toby opened an escrow account to refurbish his old box truck into a touring catering kitchen—you have $${bank.toFixed(2)} available! Deposit $${CHAPTER3_TRUCK_DEPOSIT_COST}.00 right now to clear the refurbishment loan and hit the road together!"`;
      actions.push({
        label: `🏦 Deposit $${CHAPTER3_TRUCK_DEPOSIT_COST} → Refurbish Toby's Truck (Ch. 4)`,
        primary: true,
        callback: () => this.depositTruckRefurbFund()
      });
    } else {
      text =
        `"Welcome to Midtown First National Bank! Cousin Toby needs a $${CHAPTER3_TRUCK_DEPOSIT_COST}.00 deposit in his Truck Refurbishment Escrow to get his food truck road-ready for a multi-district city tour. You currently have $${bank.toFixed(2)}—just $${remaining.toFixed(2)} more to go!"`;
    }

    actions.push({
      label: '🚶 Back to Galleria',
      primary: !this.career.chapter3Complete && !canAfford,
      callback: () => {
        this.isDialogueOpen = false;
        this.suppressAutoTalkId = 'mt_first_bank';
        this.hud?.onDialogue?.(null);
        this.pushTelemetry(true);
      }
    });

    this.hud?.onDialogue?.({
      speaker: loc.npcName,
      role: `${loc.npcRole} · ${loc.buildingName}`,
      text,
      actions
    });
    this.pushTelemetry(true);
  }

  private depositTruckRefurbFund() {
    if (this.career.bankBalance + 0.0001 < CHAPTER3_TRUCK_DEPOSIT_COST) return;

    this.career.bankBalance = Math.round((this.career.bankBalance - CHAPTER3_TRUCK_DEPOSIT_COST) * 100) / 100;
    this.career.chapter3Complete = true;
    this.saveCareerState();

    const bankLoc = PORTER_LOCATIONS.mt_first_bank;
    const pos = this.map.gridToScreen(bankLoc.npcPos.x, bankLoc.npcPos.y);
    this.spawnFloatingAlert(pos.x, pos.y - 24, '🏦 TRUCK REFURB FUNDED!', '#34d399');
    this.hud?.onLog?.(
      `🏦 Deposited $${CHAPTER3_TRUCK_DEPOSIT_COST}.00 at Midtown First National Bank! Toby's refurbished Food Truck is road-ready — Chapter 4 unlocked!`,
      'success'
    );

    this.hud?.onDialogue?.({
      speaker: "🏦 Chapter 3 Complete — Toby's Truck Funded!",
      role: `${bankLoc.npcName} · Midtown First National Bank`,
      text:
        `"Deposit stamped and loan cleared! Cousin Toby just called from the garage—the new flat-top grill, striped serving awning, and paint job are finished! Hop on the road with Toby's Food Truck Tour anytime (and ride freely back to Chapters 1–3 whenever you like)!"`,
      actions: [
        {
          label: '🚶 Stay in Metro Midtown',
          callback: () => {
            this.isDialogueOpen = false;
            this.suppressAutoTalkId = 'mt_first_bank';
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        },
        {
          label: "🚚 Hit the Road with Toby! (Ch. 4)",
          primary: true,
          callback: () => this.travelToChapter('chapter4')
        }
      ]
    });
    this.pushTelemetry(true);
  }

  /**
   * Gwen's Roadside Garage dialog in Chapter 4 (Toby's Food Truck Touring Circuit):
   * shows live truck stop status, Reputation goal, and free express rides back to Chapters 1–3.
   */
  public openTourGarageDialog() {
    const loc = PORTER_LOCATIONS.ft_tour_garage;
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const rep = Math.round(this.career.cateringReputation ?? 0);
    const goalReached = rep >= CHAPTER4_REPUTATION_GOAL;
    const status = this.foodTruckCircuit.getStatusSnapshot();
    const truckWhere =
      status.state === 'parked'
        ? `currently parked at ${status.currentBayName} (${status.secondsRemaining}s until rolling to ${status.nextBayName})`
        : `currently driving clockwise toward ${status.nextBayName}`;

    const text = goalReached
      ? `"Incredible!! Toby's refurbished food truck hit ${CHAPTER4_REPUTATION_GOAL}/${CHAPTER4_REPUTATION_GOAL} ★ 5-Star Touring Reputation across all three city densities! Hop back to Maple Ave, Port Mercer, or Metro Midtown anytime."`
      : `"That $200 bank refurbishment made Toby's truck purr! Toby is ${truckWhere}. Walk up to his serving window for customer deliveries, OR run fresh supply fetches from Greenleaf Farmstand (NW), Old Town Spice & Bakery (N), and Metro Wholesale (NE) back to his live truck to build Truck Rep (${rep}/${CHAPTER4_REPUTATION_GOAL} ★)!"`;

    this.hud?.onDialogue?.({
      speaker: loc.npcName,
      role: `${loc.npcRole} · ${loc.buildingName}`,
      text,
      actions: [
        {
          label: '🚌 Maple Ave (Ch. 1)',
          callback: () => this.travelToChapter('chapter1')
        },
        {
          label: '🚌 Port Mercer (Ch. 2)',
          callback: () => this.travelToChapter('chapter2')
        },
        {
          label: '🚇 Metro Midtown (Ch. 3)',
          callback: () => this.travelToChapter('chapter3')
        },
        {
          label: '🚚 Back to the Circuit',
          primary: true,
          callback: () => {
            this.isDialogueOpen = false;
            this.suppressAutoTalkId = 'ft_tour_garage';
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        }
      ]
    });
    this.pushTelemetry(true);
  }

  /**
   * Interactive 3rd-floor exotic animal terrarium inside Cousin Toby's apartment.
   */
  public openTobyTerrariumDialog() {
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const packs = this.career.petFoodPacks ?? 0;
    const hunger = Math.round(this.career.petHunger ?? 35);
    const fedCount = this.career.petsFedCount ?? 0;

    const statusLine =
      hunger >= 80
        ? `Spike the Iguana and Pretzel the Python are lounging happily under their heat lamp (${hunger}% fed).`
        : hunger >= 40
        ? `Spike is tapping the glass and eyeing his empty bowl (${hunger}% fed).`
        : `Spike and Pretzel look seriously hungry (${hunger}% fed)! Better get them Exotic Critter Chow soon.`;

    const noteLine =
      packs > 0
        ? `You're carrying ${packs} pack${packs === 1 ? '' : 's'} of Exotic Critter Chow from Sal's. Feeding them earns Toby's $${TOBY_PET_FEED_BONUS.toFixed(2)} apartment-sitting stipend!`
        : `Toby's sticky note on the glass: "Thanks for apartment-sitting!! Buy Exotic Critter Chow at Sal's Corner Pet Food & Liquor down on Foundry St—leaving $${TOBY_PET_FEED_BONUS.toFixed(2)} under the lamp every time you feed 'em! — Toby"`;

    const actions: Array<{ label: string; primary?: boolean; callback: () => void }> = [
      {
        label: '✕ Step Back',
        callback: () => {
          this.isDialogueOpen = false;
          this.hud?.onDialogue?.(null);
          this.pushTelemetry(true);
        }
      }
    ];

    if (packs > 0) {
      actions.push({
        label: `🦎 Feed Exotic Pets (-1 Chow · +$${TOBY_PET_FEED_BONUS.toFixed(2)})`,
        primary: true,
        callback: () => this.feedTobyPets()
      });
    }

    this.hud?.onDialogue?.({
      speaker: "Toby's Exotic Terrarium (3F)",
      role: `🦎 Fed: ${hunger}% · Chow Packs: ${packs} · Feedings: ${fedCount}`,
      text: `${statusLine} ${noteLine}`,
      actions
    });
    this.pushTelemetry(true);
  }

  private feedTobyPets() {
    const packs = this.career.petFoodPacks ?? 0;
    if (packs <= 0) return;

    this.career.petFoodPacks = packs - 1;
    this.career.petHunger = 100;
    this.career.petsFedCount = (this.career.petsFedCount ?? 0) + 1;
    this.career.bankBalance = Math.round((this.career.bankBalance + TOBY_PET_FEED_BONUS) * 100) / 100;
    this.saveCareerState();

    const pos = this.map.gridToScreen(TOBY_TERRARIUM_POS.x, TOBY_TERRARIUM_POS.y);
    this.spawnFloatingAlert(pos.x, pos.y - 24, `🦎 Fed! +$${TOBY_PET_FEED_BONUS.toFixed(2)}`, '#4ade80');
    this.hud?.onLog?.(
      `🦎 Fed Spike & Pretzel! Toby's apartment-sitting stipend (+$${TOBY_PET_FEED_BONUS.toFixed(2)}) added to Bank. Remaining Chow: ${this.career.petFoodPacks}.`,
      'success'
    );

    this.isDialogueOpen = false;
    this.hud?.onDialogue?.(null);
    this.pushTelemetry(true);
  }

  private handleTerrariumClick() {
    if (this.isPaused || this.isDialogueOpen || this.isRetreating) return;
    if (this.canInteractWithTarget(TOBY_TERRARIUM_POS, 'toby-floor3-realm', 116)) {
      this.openTobyTerrariumDialog();
      return;
    }
    this.pendingTerrariumInteract = true;
  }

  public openHiringPosterDialog() {
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();
    if (!this.career.hasReadDispatchPoster) {
      this.career.hasReadDispatchPoster = true;
      this.saveCareerState();
    }

    this.hud?.onDialogue?.({
      speaker: 'MAPLE DISPATCH — NOW HIRING!',
      role: '📌 Cedar Bus Depot Bulletin Board',
      text: `"FOOT COURIERS WANTED — SAME-DAY CASH & TIPS! Quick on your feet? Report to Mina inside Maple Dispatch (head out the depot door, turn left onto Maple Ave, and head one block south on the sunny east sidewalk). Earn cash per drop—just obey the lights and watch out for traffic!"`,
      actions: [
        {
          label: '✕ Close',
          callback: () => {
            this.isDialogueOpen = false;
            this.hud?.onDialogue?.(null);
            this.pushTelemetry(true);
          }
        },
        {
          label: '🧭 Track Maple Dispatch (Mina)',
          primary: true,
          callback: () => {
            this.isDialogueOpen = false;
            this.hud?.onDialogue?.(null);
            this.enterFreeRoam({
              trackLocationId: 'maple_dispatch',
              trackJobId: PORTER_JOBS[0].id
            });
          }
        }
      ]
    });
    this.pushTelemetry(true);
  }

  private handlePosterClick() {
    if (this.isPaused || this.isDialogueOpen || this.isRetreating) return;
    if (
      this.canInteractWithTarget(
        BUS_DEPOT_POSTER_POS,
        'maple-avenue-realm',
        116,
        PORTER_LOCATIONS.cedar_bus_depot.buildingRect
      )
    ) {
      this.openHiringPosterDialog();
      return;
    }
    this.pendingPosterRead = true;
  }

  /**
   * Opens a food counter dialog (Cedar Corner Diner or Elm Street Bakery Pastry Counter)
   * where the player buys food from their universal bank balance to heal HP & stamina.
   * At Cedar Corner Diner, Gus also dispatches hot lunch delivery jobs to Metro Commerce Tower!
   */
  public openFoodCounterDialog(counterId: PorterFoodCounterId, preferredTab?: 'result' | 'next') {
    const counter = PORTER_FOOD_COUNTERS[counterId];
    this.isDialogueOpen = true;
    this.activeConversationSingleAccept = null;
    this.clearNavigationPath();

    const bank = this.career.bankBalance;
    const isInjured = this.health < 100;
    const isBroke = bank < counter.minPaidCost;

    const menuItems = counter.menu.filter(
      item => !item.brokeFallback || (counter.allowBrokeFallback && isBroke && isInjured)
    );
    const dinerMenu: PorterDinerMenuOffer[] = menuItems.map(item => {
      const canAfford = item.cost <= 0 || bank + 0.0001 >= item.cost;
      const alreadyFull = !item.isPetFood && this.health >= 100 && this.stamina >= 99;
      return {
        item,
        canAfford,
        alreadyFull,
        callback: () => this.purchaseFoodItem(counterId, item)
      };
    });

    // At Cedar Corner Diner, Sal's Pet Food & Liquor, Midtown Deli, & Toby's Catering Truck, offer local jobs too!
    let jobOffers: PorterJobOffer[] = [];
    if (
      (counterId === 'cedar_diner' ||
        counterId === 'pm_pet_liquor' ||
        counterId === 'mt_espresso_deli' ||
        counterId === 'es_toby_truck') &&
      this.phase !== 'in_transit'
    ) {
      if (this.trackedLeadLocationId === counterId) {
        this.trackedLeadLocationId = null;
        this.trackedLeadJobId = null;
      }
      const loc = PORTER_LOCATIONS[counterId];
      const offeredJobs = this.getJobsOfferedByNpc(counterId);
      jobOffers = offeredJobs.map(job => {
        const unlocksNewZones = job.requiredZones.filter(z => !this.career.unlockedZones.includes(z));
        return {
          kind: 'outbound',
          isLocalNpc: true,
          job,
          originNpcName: loc.npcName,
          originBuildingName: loc.buildingName,
          pitch: `${job.pickupGreeting} (${job.packageNote})`,
          unlocksNewZones,
          bestRecord: this.career.recordsByJob[job.id] ?? null,
          callback: () => {
            this.activeConversationSingleAccept = null;
            if (this.phase === 'awaiting_pickup' && job.id === this.activeJob.id) {
              this.acceptPickup();
            } else {
              this.startJob(job.id, {
                keepPosition: true,
                autoAccept: true,
                resetLoopCount: job.id !== this.activeJob.id
              });
            }
          }
        };
      });

      // At Toby's Touring Food Truck, also show his Supply Fetch Quests so players can head to suppliers & restock the truck!
      if (counterId === 'es_toby_truck') {
        const fetchJobs = PORTER_JOBS.filter(j => j.isSupplyFetch && this.career.unlockedJobs.includes(j.id));
        for (const fJob of fetchJobs) {
          const supLoc = PORTER_LOCATIONS[fJob.originLocationId];
          jobOffers.push({
            kind: 'tip',
            isLocalNpc: false,
            job: fJob,
            originNpcName: supLoc.npcName,
            originBuildingName: supLoc.buildingName,
            pitch: `Supply Fetch: Pick up ${fJob.packageName} from ${supLoc.npcName} at ${supLoc.buildingName} and haul it back to Toby's live truck!`,
            unlocksNewZones: [],
            bestRecord: this.career.recordsByJob[fJob.id] ?? null,
            callback: () => this.followTipToNpc(fJob.id)
          });
        }
      }
    }

    const hpInt = Math.round(this.health);
    const truckStatus = counterId === 'es_toby_truck' ? this.foodTruckCircuit.getStatusSnapshot() : null;
    const baseGreeting =
      this.health < 50
        ? counter.greetings.low(hpInt)
        : this.health < 100
        ? counter.greetings.injured(hpInt)
        : counter.greetings.full;
    const greeting = truckStatus
      ? `${baseGreeting} [Parked at ${truckStatus.currentBayName} · ${truckStatus.secondsRemaining}s until rolling to ${truckStatus.nextBayName}]`
      : baseGreeting;

    const defaultTab =
      jobOffers.length > 0
        ? preferredTab ??
          (counterId === 'pm_pet_liquor' && (this.career.petFoodPacks ?? 0) === 0
            ? 'result'
            : this.health >= 100
            ? 'next'
            : 'result')
        : undefined;

    const counterActions: Array<{ label: string; primary?: boolean; callback: () => void }> = [];
    if (counterId === 'es_toby_truck' && truckStatus && truckStatus.state === 'parked') {
      counterActions.push({
        label: `🚚 Roll to ${truckStatus.nextBayName.replace(' Vendor Lot', '')} Now`,
        callback: () => {
          this.isDialogueOpen = false;
          this.suppressAutoTalkId = 'es_toby_truck';
          this.hud?.onDialogue?.(null);
          this.foodTruckCircuit.departNow();
          this.pushTelemetry(true);
        }
      });
    }
    counterActions.push({
      label: this.phase === 'in_transit' ? '🏃 Back to Delivery' : '🚶 Back to the Street',
      primary: jobOffers.length === 0,
      callback: () => {
        this.isDialogueOpen = false;
        this.suppressAutoTalkId = counterId;
        this.hud?.onDialogue?.(null);
        this.pushTelemetry(true);
      }
    });

    this.hud?.onDialogue?.({
      speaker: counter.npcName,
      role: `${counter.npcRole} · ${counter.venueName}`,
      text: greeting,
      dinerMenu,
      dinerMenuTitle: `${counter.valueTag} Menu`,
      jobOffers: jobOffers.length > 0 ? jobOffers : undefined,
      defaultDialogTab: defaultTab,
      secondaryTabLabel:
        counterId === 'es_toby_truck'
          ? '🚚 Orders & Supply Runs'
          : counterId === 'pm_pet_liquor'
          ? '📦 Port Mercer Runs'
          : counterId === 'mt_espresso_deli'
          ? '🏢 Tower Deliveries'
          : '🥡 Lunch Deliveries',
      actions: counterActions
    });

    this.pushTelemetry(true);
  }

  private purchaseFoodItem(counterId: PorterFoodCounterId, item: PorterDinerMenuItem) {
    if (item.cost > 0 && this.career.bankBalance + 0.0001 < item.cost) {
      return;
    }

    const counter = PORTER_FOOD_COUNTERS[counterId];
    this.career.bankBalance = Math.round((this.career.bankBalance - item.cost) * 100) / 100;

    if (item.isPetFood) {
      this.career.petFoodPacks = (this.career.petFoodPacks ?? 0) + 1;
      this.saveCareerState();
      this.spawnFloatingAlert(this.playerX, this.playerY - 20, '🦎 +1 Critter Chow!', '#4ade80');
      this.hud?.onLog?.(
        `🦎 Bought ${item.name} (-$${item.cost.toFixed(2)}) at ${counter.venueName}! Carrying ${this.career.petFoodPacks} pack(s) — haul up Toby's 3-story walk-up (NW Dock St) to feed Spike & Pretzel!`,
        'pickup'
      );
      this.openFoodCounterDialog(counterId, 'result');
      return;
    }

    const prevHp = Math.round(this.health);
    this.health = Math.min(100, this.health + item.healHp);
    this.stamina = Math.min(100, this.stamina + item.restoreStamina);
    this.career.health = Math.round(this.health);
    this.saveCareerState();

    const gainedHp = Math.round(this.health) - prevHp;
    const costLabel = item.cost > 0 ? ` (-$${item.cost.toFixed(2)})` : ' (On the house)';
    this.spawnFloatingAlert(
      this.playerX,
      this.playerY - 20,
      gainedHp > 0 ? `🍽️ +${gainedHp} HP!` : '☕ Refreshed!',
      '#34d399'
    );
    this.hud?.onLog?.(
      `🍽️ Ordered ${item.name}${costLabel} at ${counter.venueName} — Health: ${Math.round(this.health)}%, Stamina: ${Math.round(this.stamina)}%.`,
      'success'
    );

    this.openFoodCounterDialog(counterId, 'result');
  }

  private handleFoodCounterClick(counterId: PorterFoodCounterId) {
    if (this.isPaused || this.isDialogueOpen || this.isRetreating) return;
    const counter = PORTER_FOOD_COUNTERS[counterId];
    if (
      this.canInteractWithTarget(counter.npcPos, counter.realmId, 92, this.getCounterBuildingRect(counterId))
    ) {
      this.openFoodCounterDialog(counterId);
    }
  }

  private getActiveFoodCartCounterId(): PorterFoodCounterId {
    return this.currentRealmId === 'midtown-subway-realm' ? 'mt_subway_cart' : 'pm_food_cart';
  }

  private handleFoodCartClick() {
    if (this.isPaused || this.isDialogueOpen || this.isRetreating || !this.foodCart.isActive()) return;
    const cartPos = this.foodCart.getPosition();
    if (
      this.foodCart.isNearPlayer(this.playerX, this.playerY, 128) &&
      this.hasClearLineToPoint(cartPos.x, cartPos.y)
    ) {
      this.openFoodCounterDialog(this.getActiveFoodCartCounterId());
    }
  }

  private handleFoodTruckClick() {
    if (this.isPaused || this.isDialogueOpen || this.isRetreating || !this.foodTruckCircuit.isActive()) return;
    if (!this.foodTruckCircuit.isParked()) {
      const nextBay = this.foodTruckCircuit.getNextBay();
      const tPos = this.foodTruckCircuit.getLiveTruckScreenPos();
      this.spawnFloatingAlert(tPos.x, tPos.y - 30, `🚚 Rolling to ${nextBay.name}!`, '#fde047');
      this.hud?.onLog?.(
        `🚚 Toby is currently driving to ${nextBay.name} (${nextBay.densityLabel}) — meet him at the serving window there!`,
        'system'
      );
      return;
    }
    if (this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, 116)) {
      if (this.phase === 'in_transit' && this.activeJob.destinationLocationId === 'es_toby_truck') {
        this.completeDelivery();
        return;
      }
      this.openFoodCounterDialog('es_toby_truck');
      return;
    }
    this.pendingNpcTalkId = 'es_toby_truck';
  }

  private findNearestUnlockedFoodCounter(maxDistPx: number, requireReachable: boolean = true) {
    let best: { id: PorterFoodCounterId; pos: { x: number; y: number }; dist: number } | null = null;
    for (const counter of Object.values(PORTER_FOOD_COUNTERS)) {
      if (counter.id === 'pm_food_cart' || counter.id === 'mt_subway_cart') continue; // Mobile carts handled via FoodCartSystem
      if (!this.isInCurrentRealm(counter)) continue;
      if (counter.requiredZone && !this.career.unlockedZones.includes(counter.requiredZone)) continue;
      if (counter.id === 'es_toby_truck') {
        const effectiveMax = maxDistPx + 18;
        if (requireReachable && !this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, effectiveMax)) {
          continue;
        }
        const livePos = this.foodTruckCircuit.getLiveTruckScreenPos();
        const dist = Phaser.Math.Distance.Between(this.playerX, this.playerY, livePos.x, livePos.y);
        if (!requireReachable || dist <= effectiveMax + 48) {
          if (!best || dist < best.dist) {
            best = { id: counter.id, pos: livePos, dist };
          }
        }
        continue;
      }
      if (
        requireReachable &&
        !this.canInteractWithTarget(counter.npcPos, counter.realmId, maxDistPx, this.getCounterBuildingRect(counter.id))
      ) {
        continue;
      }
      const pos = this.map.gridToScreen(counter.npcPos.x, counter.npcPos.y);
      const dist = Phaser.Math.Distance.Between(this.playerX, this.playerY, pos.x, pos.y);
      if (dist <= maxDistPx && (!best || dist < best.dist)) {
        best = { id: counter.id, pos, dist };
      }
    }
    return best;
  }

  private handleNpcSpriteClick(locationId: PorterLocationId) {
    if (this.isPaused || this.isDialogueOpen || this.isRetreating) return;

    const loc = PORTER_LOCATIONS[locationId];
    if (!this.isInCurrentRealm(loc)) return;
    const canTalkNow = this.canInteractWithTarget(loc.npcPos, loc.realmId, 116, loc.buildingRect);

    if (canTalkNow) {
      if (locationId === 'cedar_diner') {
        this.openFoodCounterDialog('cedar_diner');
        return;
      }

      if (locationId === 'pm_pet_liquor') {
        if (this.phase === 'in_transit' && this.activeJob.destinationLocationId === 'pm_pet_liquor') {
          this.completeDelivery();
          return;
        }
        this.openFoodCounterDialog('pm_pet_liquor');
        return;
      }

      if (locationId === 'cedar_bus_depot') {
        this.openBusDepotDialog();
        return;
      }

      if (locationId === 'pm_bus_terminal') {
        this.openPortMercerTerminalDialog();
        return;
      }

      if (locationId === 'mt_rail_terminal') {
        this.openMidtownTerminalDialog();
        return;
      }

      if (locationId === 'mt_first_bank') {
        this.openFirstBankDialog();
        return;
      }

      if (locationId === 'ft_tour_garage') {
        this.openTourGarageDialog();
        return;
      }

      if (locationId === 'es_toby_truck') {
        this.handleFoodTruckClick();
        return;
      }

      if (locationId === 'mt_espresso_deli') {
        if (this.phase === 'in_transit' && this.activeJob.destinationLocationId === 'mt_espresso_deli') {
          this.completeDelivery();
          return;
        }
        this.openFoodCounterDialog('mt_espresso_deli');
        return;
      }

      if (this.phase === 'in_transit') {
        if (locationId === this.activeJob.destinationLocationId) {
          this.completeDelivery();
          return;
        }
        if (loc.buildingGroup) {
          this.notifyWrongSuite(loc, this.time.now, true);
          return;
        }
      }

      if (this.phase === 'free_roam' || this.phase === 'awaiting_pickup') {
        this.openNpcConversation(locationId);
        return;
      }
    }

    // Clicked an NPC from across the room/street (or outside the building): queue conversation on arrival
    if (this.phase === 'free_roam' || this.phase === 'awaiting_pickup' || this.phase === 'in_transit') {
      this.pendingNpcTalkId = locationId;
    }
  }

  private notifyWrongSuite(loc: PorterLocationConfig, nowMs: number, force: boolean = false) {
    if (!force && nowMs < this.wrongSuiteAlertCooldownMs) return;
    this.wrongSuiteAlertCooldownMs = nowMs + 2200;
    const destLoc = this.getDestinationLocation();
    const pos = this.map.gridToScreen(loc.npcPos.x, loc.npcPos.y);
    const targetHint = destLoc.suiteNumber ? `Try Suite ${destLoc.suiteNumber}!` : `Try ${destLoc.buildingName}!`;
    this.spawnFloatingAlert(pos.x, pos.y - 22, `Suite ${loc.suiteNumber}: Not mine—${targetHint}`, '#fbbf24');
    this.hud?.onLog?.(
      `🏢 ${loc.npcName} (Suite ${loc.suiteNumber}): "Wrong suite! That order is for ${destLoc.npcName} in ${destLoc.buildingName}."`,
      'warning'
    );
  }

  private findNearestUnlockedNpc(maxDistPx: number): PorterLocationConfig | null {
    let best: { loc: PorterLocationConfig; dist: number } | null = null;
    for (const loc of Object.values(PORTER_LOCATIONS)) {
      if (!this.isInCurrentRealm(loc) || loc.isLandmarkOnly) continue;
      if (loc.requiredZone && !this.career.unlockedZones.includes(loc.requiredZone)) continue;
      if (!this.canInteractWithTarget(loc.npcPos, loc.realmId, maxDistPx, loc.buildingRect)) continue;
      const pos = this.map.gridToScreen(loc.npcPos.x, loc.npcPos.y);
      const dist = Phaser.Math.Distance.Between(this.playerX, this.playerY, pos.x, pos.y);
      if (dist <= maxDistPx && (!best || dist < best.dist)) {
        best = { loc, dist };
      }
    }
    return best ? best.loc : null;
  }

  private acceptPickup() {
    if (this.phase !== 'awaiting_pickup') return;
    this.phase = 'in_transit';
    this.isDialogueOpen = false;
    this.activeConversationSingleAccept = null;
    this.parcelBadge.setVisible(true);
    this.hud?.onDialogue?.(null);

    const destLoc = this.getDestinationLocation();
    this.hud?.onLog?.(
      `📦 Picked up ${this.activeJob.packageName}! Deliver to ${destLoc.npcName} at ${destLoc.buildingName} (check the minimap beacon!).`,
      'pickup'
    );
    this.pushTelemetry(true);
  }

  update(time: number, delta: number) {
    if (this.isPaused) return;
    const deltaSec = Math.min(delta / 1000, 0.05);

    // 1. Always animate neighborhood traffic, dog walkers, factory smog & traveling food cart in real time
    this.traffic.update(deltaSec);
    this.pedestrians.update(deltaSec, time);
    this.smogClouds.update(deltaSec);
    this.foodCart.update(deltaSec, time, this.playerX, this.playerY, this.isDialogueOpen);
    if (!this.isDialogueOpen) {
      this.foodTruckCircuit.update(deltaSec);
    }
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

      // Speed scales smoothly with stamina, injury limp, cracked sidewalks, factory smog, and dog-walker space
      const curCellGrid = this.map.screenToGrid(this.playerX, this.playerY);
      const curToken = this.map.getRealmManager().resolveCellAt(curCellGrid.x, curCellGrid.y).token ?? '...';
      const crackedFactor = curToken === '-cr' ? 0.84 : 1.0;
      const curSmog = this.isStreetRealm() ? this.smogClouds.getSmogIntensityAt(this.playerX, this.playerY) : 0;
      const smogSpeedFactor = curSmog > 0.2 ? 0.86 : 1.0;
      const staminaFactor = 0.48 + 0.52 * (this.stamina / 100);
      const healthFactor = this.health < 50 ? 0.85 + 0.15 * (this.health / 50) : 1.0;
      const crowdFactor = this.pedestrians.getCrowdSpeedFactor(this.playerX, this.playerY);
      const speed = 162 * staminaFactor * healthFactor * crowdFactor * crackedFactor * smogSpeedFactor;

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
          this.clearNavigationPath(true);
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

    // 4. Grid cell tracking, stairwell portals, cutaway updates, exposure/stamina, and avenue crossing counter
    const gridPos = this.map.screenToGrid(this.playerX, this.playerY);
    if (gridPos.x !== this.lastGridCell.x || gridPos.y !== this.lastGridCell.y) {
      this.lastGridCell = { x: gridPos.x, y: gridPos.y };
      this.map.checkBuildingCutaway(gridPos.x, gridPos.y);

      // Shared stairwell portal traversal (e.g. Toby's 3-story walk-up 1F <-> 2F <-> 3F)
      if (!this.isDialogueOpen && !this.isRetreating && time >= this.portalCooldownUntilMs) {
        const portal = this.map.getRealmManager().getPortalAt(gridPos.x, gridPos.y);
        if (portal) {
          const arrow = portal.variant === 'stairs_up' ? '⬆️' : '⬇️';
          const label = portal.name ?? (portal.variant === 'stairs_up' ? 'Upstairs' : 'Downstairs');
          this.loadPorterRealm(portal.targetRealm, portal.targetPosition);
          this.spawnFloatingAlert(this.playerX, this.playerY - 22, `${arrow} ${label}`, '#fde047');
          this.hud?.onLog?.(`${arrow} Took stairs: ${label}.`, 'system');
          this.pushTelemetry(true);
          return;
        }
      }

      // Track East <-> West Avenue crossings
      if (this.phase === 'in_transit' && this.isStreetRealm()) {
        const aveName =
          this.activeChapter === 'chapter4'
            ? 'Promenade Drive'
            : this.activeChapter === 'chapter3'
            ? 'Midtown Ave'
            : this.activeChapter === 'chapter2'
            ? 'Mercer Blvd'
            : 'Maple Ave';
        if (gridPos.x <= this.scenario.westSidewalkCol && this.lastAvenueSide === 'east') {
          this.lastAvenueSide = 'west';
          this.avenueCrossings += 1;
          this.hud?.onLog?.(
            `🚶 Crossed to Shaded West Side of ${aveName} (Total crossings: ${this.avenueCrossings}).`,
            'system'
          );
        } else if (gridPos.x >= this.scenario.eastSidewalkCol && this.lastAvenueSide === 'west') {
          this.lastAvenueSide = 'east';
          this.avenueCrossings += 1;
          this.hud?.onLog?.(
            `🚶 Crossed to Sunny East Side of ${aveName} (Total crossings: ${this.avenueCrossings}).`,
            'system'
          );
        }
      }
    }

    // Stream map frustum smoothly with camera
    this.map.updateFrustum(this.cameras.main, gridPos.x, gridPos.y);

    // Determine terrain type & sun/shade exposure
    const cellData = this.map.getRealmManager().resolveCellAt(gridPos.x, gridPos.y);
    const token = cellData.token ?? '...';
    const isStreet = this.isStreetRealm();
    const isIndoors = !isStreet || token.startsWith('_') || token.startsWith('+');
    const isRoad = isStreet && (token === '=rd' || token === '=in' || token === '=cw' || token === '=ce');
    const isCrackedSidewalk = isStreet && token === '-cr';

    // Record last safe sidewalk / indoor point for near-miss rapid retreat!
    if (!isRoad && !this.isRetreating) {
      this.lastSafePos = { x: this.playerX, y: this.playerY };
    }

    // Update stamina based on movement, weather, cracked sidewalks, factory smog & shelter
    const smogIntensity = isStreet && !isIndoors ? this.smogClouds.getSmogIntensityAt(this.playerX, this.playerY) : 0;
    const inSmogCloud = smogIntensity > 0.15;
    if (inSmogCloud && !this.wasInSmog && time >= this.smogAlertCooldownMs && !this.isDialogueOpen) {
      this.smogAlertCooldownMs = time + 4500;
      this.spawnFloatingAlert(this.playerX, this.playerY - 22, '🌫️ Heavy Factory Smog! (-Stamina)', '#a3e635');
      this.hud?.onLog?.(
        '🌫️ Entered a factory smog vapor cloud! Stamina drains rapidly—dash clear or grab a Smog Cooler from Margo’s rolling cart!',
        'warning'
      );
    }
    this.wasInSmog = inSmogCloud;

    if (this.phase === 'in_transit' || this.phase === 'awaiting_pickup' || this.phase === 'free_roam') {
      const exposure = this.weatherShade.getExposureAt(gridPos.x, isIndoors, isRoad);
      const rate = this.weatherShade.getStaminaRatePerSec(exposure, isMoving, isCrackedSidewalk, smogIntensity);
      this.lastStaminaRate = rate;
      this.stamina = Phaser.Math.Clamp(this.stamina + rate * deltaSec, 0, 100);

      // Slowly tick Toby's exotic pets' hunger while active in Chapter 2 streets
      if (this.activeChapter === 'chapter2' && isStreet && !this.isDialogueOpen) {
        const curHunger = typeof this.career.petHunger === 'number' ? this.career.petHunger : 35;
        this.career.petHunger = Math.max(0, curHunger - 0.32 * deltaSec);
        this.petHungerSaveAccum += deltaSec;
        if (this.petHungerSaveAccum >= 5) {
          this.petHungerSaveAccum = 0;
          this.saveCareerState();
        }
      }

      // Pushing forward with zero stamina drains Health slightly (faster in weather penalty zones)
      if (isMoving && this.stamina <= 0.01 && !this.isRetreating && !this.isDialogueOpen && this.health > 0) {
        const inPenalty = this.weatherShade.isPenaltyZone(exposure);
        const exhaustDrainPerSec = inPenalty ? 5.5 : 3.5;
        this.health = Math.max(0, this.health - exhaustDrainPerSec * deltaSec);

        if (!this.wasExhausted) {
          this.wasExhausted = true;
          this.exhaustionAlertAccum = 1.25;
          this.hud?.onLog?.(
            '😮‍💨 Out of stamina! Keep moving and exhaustion will drain your Health—pause to breathe or eat at Cedar Corner Diner.',
            'warning'
          );
        }

        this.exhaustionAlertAccum += deltaSec;
        if (this.exhaustionAlertAccum >= 1.4) {
          this.exhaustionAlertAccum = 0;
          this.career.health = Math.round(this.health);
          this.saveCareerState();
          this.spawnFloatingAlert(this.playerX, this.playerY - 20, '😮‍💨 Exhausted! (-HP)', '#fb923c');
        }

        if (this.health <= 0) {
          this.career.health = 0;
          this.saveCareerState();
          this.triggerHealthKnockout('exhaustion');
          this.pushTelemetry(true);
          return;
        }
      } else {
        if (this.wasExhausted) {
          this.career.health = Math.round(this.health);
          this.saveCareerState();
        }
        this.wasExhausted = false;
        this.exhaustionAlertAccum = 0;
      }
    } else {
      this.lastStaminaRate = 0;
      this.wasExhausted = false;
      this.exhaustionAlertAccum = 0;
    }

    // 5. Real-time traffic rule enforcement (active in BOTH deliveries and Free Roam!)
    const canEnforceTraffic =
      (this.phase === 'in_transit' || this.phase === 'free_roam' || this.phase === 'awaiting_pickup') &&
      !this.isRetreating &&
      !this.isDialogueOpen;

    if (canEnforceTraffic) {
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
          const reasonLabel =
            violation.kind === 'jaywalking'
              ? 'Jaywalking'
              : `Red Light (${violation.streetName ?? 'Crosswalk'})`;

          if (this.phase === 'in_transit') {
            // During active delivery, accumulate fines to deduct cleanly on delivery settlement
            this.trafficFines = Math.round((this.trafficFines + fineAmount) * 100) / 100;
            this.spawnFloatingAlert(
              this.playerX,
              this.playerY - 22,
              `🚨 ${reasonLabel} -$${fineAmount.toFixed(2)}`,
              '#fb7185'
            );
            this.hud?.onLog?.(
              `🚨 Traffic Citation: ${reasonLabel} (-$${fineAmount.toFixed(2)} | Run fines: $${this.trafficFines.toFixed(2)})`,
              'warning'
            );
          } else {
            // During Free Roam, citations immediately deduct from the universal bank balance!
            this.career.bankBalance = Math.round((this.career.bankBalance - fineAmount) * 100) / 100;
            this.saveCareerState();
            const bankStr =
              this.career.bankBalance < 0
                ? `-$${Math.abs(this.career.bankBalance).toFixed(2)}`
                : `$${this.career.bankBalance.toFixed(2)}`;
            this.spawnFloatingAlert(
              this.playerX,
              this.playerY - 22,
              `🚨 ${reasonLabel} -$${fineAmount.toFixed(2)} (Bank)`,
              '#fb7185'
            );
            this.hud?.onLog?.(
              `🚨 Free-Roam Citation: ${reasonLabel} (-$${fineAmount.toFixed(2)} deducted from Bank | Balance: ${bankStr})`,
              'warning'
            );
            this.pushTelemetry(true);
          }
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

    // 6b. Pedestrian hazards: Port Mercer mean dogs & thugs, Midtown Subway thug, & Prep Kitchen frantic Sous-Chef
    const canHitPedHazard =
      ((isStreet && this.scenario.grittyMode) ||
        this.currentRealmId === 'midtown-subway-realm' ||
        this.currentRealmId === 'estate-prep-kitchen-realm') &&
      !this.isRetreating &&
      !this.isDialogueOpen &&
      time >= this.invulnUntilMs;
    if (canHitPedHazard) {
      const hitHazard = this.pedestrians.checkHazardCollision(this.playerX, this.playerY, time);
      if (hitHazard) {
        if (hitHazard.kind === 'dog_bite') {
          const dmg = 10;
          this.health = Math.max(0, this.health - dmg);
          this.career.health = Math.round(this.health);
          this.saveCareerState();
          this.cameras.main.shake(100, 0.004);
          this.spawnFloatingAlert(this.playerX, this.playerY - 20, `🐶 Dog Bite! (-${dmg} HP)`, '#fb923c');
          this.hud?.onLog?.(
            `🐶 GRRR! A mean guard dog nipped your ankle! (-${dmg} HP | Health: ${Math.round(this.health)}%)`,
            'warning'
          );
          if (this.health <= 0) {
            this.triggerHealthKnockout('traffic');
            return;
          }
          this.pushTelemetry(true);
        } else if (hitHazard.kind === 'sous_chef') {
          const dmg = 12;
          const condDmg = this.phase === 'in_transit' ? (this.activeJob.fragileCargo ? 26 : 18) : 0;
          this.health = Math.max(0, this.health - dmg);
          this.career.health = Math.round(this.health);
          if (condDmg > 0) {
            this.packageCondition = Math.max(0, this.packageCondition - condDmg);
          }
          this.saveCareerState();
          this.cameras.main.shake(130, 0.005);
          this.spawnFloatingAlert(
            this.playerX,
            this.playerY - 22,
            condDmg > 0
              ? `🧑‍🍳 HOT PANS! -${dmg} HP · -${condDmg}% Tray`
              : `🧑‍🍳 Watch the pan rack! (-${dmg} HP)`,
            '#fb923c'
          );
          this.hud?.onLog?.(
            `🧑‍🍳 "BEHIND YOU!" The frantic Sous-Chef clipped you with a rolling pan rack! (-${dmg} HP${condDmg > 0 ? ` · -${condDmg}% tray condition` : ''})`,
            'danger'
          );
          if (this.health <= 0) {
            this.triggerHealthKnockout('traffic');
            return;
          }
          if (this.phase === 'in_transit' && this.packageCondition <= 0) {
            this.failDelivery();
            return;
          }
          this.pushTelemetry(true);
        } else if (hitHazard.kind === 'thug') {
          const dmg = 15;
          const mugCash = 3;
          this.health = Math.max(0, this.health - dmg);
          this.career.health = Math.round(this.health);
          this.career.bankBalance = Math.round((this.career.bankBalance - mugCash) * 100) / 100;
          const condDmg = this.phase === 'in_transit' ? 20 : 0;
          if (condDmg > 0) {
            this.packageCondition = Math.max(0, this.packageCondition - condDmg);
          }
          this.saveCareerState();
          this.cameras.main.shake(140, 0.006);
          this.spawnFloatingAlert(
            this.playerX,
            this.playerY - 22,
            condDmg > 0
              ? `👊 Thug! -${dmg} HP · -$${mugCash} · -${condDmg}% Cond`
              : `👊 Corner Thug! (-${dmg} HP · -$${mugCash})`,
            '#f43f5e'
          );
          this.hud?.onLog?.(
            `👊 Corner thug at ${hitHazard.label} shoved you and grabbed $${mugCash.toFixed(2)}! (-${dmg} HP${condDmg > 0 ? ` · -${condDmg}% parcel` : ''})`,
            'danger'
          );
          if (this.health <= 0) {
            this.triggerHealthKnockout('traffic');
            return;
          }
          if (this.phase === 'in_transit' && this.packageCondition <= 0) {
            this.failDelivery();
            return;
          }
          this.pushTelemetry(true);
        }
      }
    }

    // 6c. Chapter 4 Fragile Catering Cargo: squeezing right into strolling pedestrians wobbles the tray!
    if (
      this.phase === 'in_transit' &&
      this.activeJob.fragileCargo &&
      !this.isRetreating &&
      !this.isDialogueOpen &&
      this.currentRealmId === 'food-truck-circuit-realm' &&
      this.pedestrians.checkFragileCrowdBump(this.playerX, this.playerY, time)
    ) {
      const wobbleDmg = 8;
      this.packageCondition = Math.max(0, this.packageCondition - wobbleDmg);
      this.cameras.main.shake(70, 0.0025);
      this.spawnFloatingAlert(this.playerX, this.playerY - 20, `🍰 Tray Wobbled! (-${wobbleDmg}% Cond)`, '#fbbf24');
      this.hud?.onLog?.(
        `🍰 Watch out! Bumping a guest jostled your fragile ${this.activeJob.packageName} (-${wobbleDmg}% condition → ${this.packageCondition}%).`,
        'warning'
      );
      if (this.packageCondition <= 0) {
        this.failDelivery();
        return;
      }
      this.pushTelemetry(true);
    }

    // Show Port Mercer indoor tags only when inside the corresponding building
    if (this.pmLabels.length > 0) {
      for (const item of this.pmLabels) {
        if (!item.rect) continue;
        const r = item.rect;
        const inside = gridPos.x >= r.minX && gridPos.x <= r.maxX && gridPos.y >= r.minY && gridPos.y <= r.maxY;
        item.text.setVisible(inside);
      }
    }

    // Show Cedar Street Bus Depot indoor tags ("TICKETS $100" / "JOBS AD") only while inside the depot
    if (this.depotLabels.length > 0) {
      const r = PORTER_LOCATIONS.cedar_bus_depot.buildingRect;
      const inDepot = gridPos.x >= r.minX && gridPos.x <= r.maxX && gridPos.y >= r.minY && gridPos.y <= r.maxY;
      for (const lbl of this.depotLabels) {
        lbl.setVisible(inDepot);
      }
    }

    // Show indoor Bakery counter labels ("JOBS" vs "PASTRIES") only while inside Elm Street Bakery
    if (this.bakeryCounterLabels.length > 0) {
      const r = PORTER_LOCATIONS.elm_bakery.buildingRect;
      const inBakery = gridPos.x >= r.minX && gridPos.x <= r.maxX && gridPos.y >= r.minY && gridPos.y <= r.maxY;
      for (const lbl of this.bakeryCounterLabels) {
        lbl.setVisible(inBakery);
      }
    }

    // Show Metro Commerce Tower suite number plaques only while inside the office building
    if (this.metroTowerLabels.length > 0) {
      const r = PORTER_LOCATIONS.metro_101.buildingRect;
      const inTower = gridPos.x >= r.minX && gridPos.x <= r.maxX && gridPos.y >= r.minY && gridPos.y <= r.maxY;
      for (const lbl of this.metroTowerLabels) {
        lbl.setVisible(inTower);
      }
      if (this.metroTowerExteriorLabel) {
        this.metroTowerExteriorLabel.setVisible(!inTower);
      }
    }

    // 7. Auto-trigger chest search on arrival, destination handoff, Food Counter, or NPC job conversation
    if (!this.isDialogueOpen) {
      if (this.pendingChestTarget) {
        if (
          this.chestController.isAdjacent(
            gridPos.x,
            gridPos.y,
            this.pendingChestTarget.gx,
            this.pendingChestTarget.gy,
            true
          )
        ) {
          const target = this.pendingChestTarget;
          this.clearNavigationPath();
          this.chestController.searchAt(target.gx, target.gy);
        }
      }

      if (this.pendingPosterRead && !this.isDialogueOpen) {
        if (
          this.canInteractWithTarget(
            BUS_DEPOT_POSTER_POS,
            'maple-avenue-realm',
            76,
            PORTER_LOCATIONS.cedar_bus_depot.buildingRect
          )
        ) {
          this.clearNavigationPath();
          this.openHiringPosterDialog();
        }
      }

      if (this.pendingTerrariumInteract && !this.isDialogueOpen && this.currentRealmId === 'toby-floor3-realm') {
        if (this.canInteractWithTarget(TOBY_TERRARIUM_POS, 'toby-floor3-realm', 76)) {
          this.clearNavigationPath();
          this.openTobyTerrariumDialog();
        }
      }

      if (this.pendingNpcTalkId && !this.isDialogueOpen) {
        if (this.pendingNpcTalkId === 'es_toby_truck') {
          if (this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, 76)) {
            this.clearNavigationPath();
            this.handleFoodTruckClick();
          }
        } else {
          const targetLoc = PORTER_LOCATIONS[this.pendingNpcTalkId];
          if (this.canInteractWithTarget(targetLoc.npcPos, targetLoc.realmId, 76, targetLoc.buildingRect)) {
            const talkId = this.pendingNpcTalkId;
            this.clearNavigationPath();
            this.handleNpcSpriteClick(talkId);
          }
        }
      }

      if (this.suppressAutoTalkId) {
        if (this.suppressAutoTalkId === 'pm_food_cart' || this.suppressAutoTalkId === 'mt_subway_cart') {
          if (!this.foodCart.isNearPlayer(this.playerX, this.playerY, 64)) {
            this.suppressAutoTalkId = null;
          }
        } else if (this.suppressAutoTalkId === 'es_toby_truck') {
          if (!this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, 74)) {
            this.suppressAutoTalkId = null;
          }
        } else {
          const supLoc = PORTER_LOCATIONS[this.suppressAutoTalkId as PorterLocationId];
          const supCounter = PORTER_FOOD_COUNTERS[this.suppressAutoTalkId as PorterFoodCounterId];
          const supGridPos = supLoc?.npcPos ?? supCounter?.npcPos;
          if (supGridPos) {
            const supPos = this.map.gridToScreen(supGridPos.x, supGridPos.y);
            if (Phaser.Math.Distance.Between(this.playerX, this.playerY, supPos.x, supPos.y) > 54) {
              this.suppressAutoTalkId = null;
            }
          } else {
            this.suppressAutoTalkId = null;
          }
        }
      }

      // Encountering a Traveling Food Cart (Margo in Port Mercer or Vera in Midtown Subway) pauses & opens menu
      const activeCartId = this.getActiveFoodCartCounterId();
      if (
        !this.isDialogueOpen &&
        this.foodCart.isActive() &&
        this.suppressAutoTalkId !== activeCartId &&
        (this.phase === 'free_roam' || this.phase === 'in_transit' || this.phase === 'awaiting_pickup') &&
        this.foodCart.isNearPlayer(this.playerX, this.playerY, 40) &&
        this.hasClearLineToPoint(this.foodCart.getPosition().x, this.foodCart.getPosition().y)
      ) {
        this.openFoodCounterDialog(activeCartId);
      }

      if (this.phase === 'in_transit') {
        const destLoc = this.getDestinationLocation();
        const reachedDest =
          destLoc.id === 'es_toby_truck'
            ? this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, 60)
            : this.canInteractWithTarget(destLoc.npcPos, destLoc.realmId, 38, destLoc.buildingRect);
        if (reachedDest) {
          this.completeDelivery();
        } else {
          const nearNpc = this.findNearestUnlockedNpc(38);
          if (nearNpc && nearNpc.buildingGroup && nearNpc.id !== destLoc.id) {
            this.notifyWrongSuite(nearNpc, time, false);
          }
          const nearCounter = this.findNearestUnlockedFoodCounter(38);
          if (nearCounter && nearCounter.id !== this.suppressAutoTalkId) {
            this.openFoodCounterDialog(nearCounter.id);
          }
        }
      } else if (this.phase === 'free_roam' || this.phase === 'awaiting_pickup') {
        const nearCounter = this.findNearestUnlockedFoodCounter(38);
        const nearNpc = this.findNearestUnlockedNpc(38);
        if (
          nearCounter &&
          nearCounter.id !== this.suppressAutoTalkId &&
          (!nearNpc ||
            nearCounter.id === 'elm_bakery_pastry' ||
            nearNpc.id === 'cedar_diner' ||
            nearNpc.id === 'pm_pet_liquor' ||
            nearNpc.id === 'mt_espresso_deli' ||
            nearCounter.id === 'es_toby_truck')
        ) {
          this.openFoodCounterDialog(nearCounter.id);
        } else if (nearNpc && nearNpc.id !== this.suppressAutoTalkId) {
          if (nearNpc.id === 'cedar_bus_depot') {
            this.openBusDepotDialog();
          } else if (nearNpc.id === 'pm_bus_terminal') {
            this.openPortMercerTerminalDialog();
          } else if (nearNpc.id === 'mt_rail_terminal') {
            this.openMidtownTerminalDialog();
          } else if (nearNpc.id === 'mt_first_bank') {
            this.openFirstBankDialog();
          } else if (nearNpc.id === 'ft_tour_garage') {
            this.openTourGarageDialog();
          } else {
            const hasJobs = this.getJobsOfferedByNpc(nearNpc.id).length > 0;
            if (hasJobs || this.trackedLeadLocationId === nearNpc.id) {
              this.openNpcConversation(nearNpc.id);
            }
          }
        }
      }
    }

    // 8. Throttled HUD telemetry & minimap dynamic push (~12 Hz)
    if (time - this.lastTelemetryPushMs >= 80) {
      this.lastTelemetryPushMs = time;
      this.pushTelemetry(false);
    }
  }

  private canOccupyPixelPos(px: number, py: number): boolean {
    const r = 11;
    if (this.foodTruckCircuit?.isBlockedAtPixel(px, py, r)) {
      return false;
    }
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

  private triggerNearMissRetreat(nowMs: number) {
    this.isRetreating = true;
    this.clearNavigationPath();
    this.invulnUntilMs = nowMs + 1100;
    this.nearMisses += 1;

    const healthDamage = 28;
    this.health = Math.max(0, this.health - healthDamage);
    this.career.health = Math.round(this.health);
    this.saveCareerState();

    const condDamage = this.phase === 'in_transit' ? (this.activeJob.fragileCargo ? 52 : 35) : 0;
    if (condDamage > 0) {
      this.packageCondition = Math.max(0, this.packageCondition - condDamage);
    }
    this.stamina = Math.max(0, this.stamina - 12);

    this.cameras.main.shake(140, 0.006);
    const vehicleShout = this.scenario.estateMode ? 'BEEP!' : 'HONK!';
    this.spawnFloatingAlert(
      this.playerX,
      this.playerY - 18,
      condDamage > 0
        ? `${vehicleShout} -${healthDamage} HP · -${condDamage}% Cond`
        : `${vehicleShout} Near Miss (-${healthDamage} HP)`,
      '#f43f5e'
    );

    const dinerHint = this.health > 0 && this.health <= 75 ? ' Eat to heal before heading back out!' : '';
    const vehicleLabel = this.scenario.estateMode ? '🛺 BEEP! Estate golf cart' : '🚗 HONK! Clipped by traffic';
    this.hud?.onLog?.(
      condDamage > 0
        ? `${vehicleLabel} near miss—scrambled back! Health ${Math.round(this.health)}%, ${this.activeJob.fragileCargo ? 'Fragile Tray' : 'Package'} ${this.packageCondition}%.${dinerHint}`
        : `${vehicleLabel}—scrambled back to the walkway! Health dropped to ${Math.round(this.health)}%.${dinerHint}`,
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

        if (this.health <= 0) {
          this.triggerHealthKnockout();
        } else if (this.phase === 'in_transit' && this.packageCondition <= 0) {
          this.failDelivery();
        }
        this.pushTelemetry(true);
      }
    });
  }

  private triggerHealthKnockout(cause: 'traffic' | 'exhaustion' = 'traffic') {
    const wasInTransit = this.phase === 'in_transit';
    this.phase = 'failed';
    this.isDialogueOpen = true;
    this.wasExhausted = false;
    this.exhaustionAlertAccum = 0;
    this.clearNavigationPath();
    this.parcelBadge.setVisible(false);

    // If knocked out inside an interior/underground realm, return to the street realm first
    const fallbackVendorId: PorterFoodCounterId =
      this.activeChapter === 'chapter4'
        ? 'es_toby_truck'
        : this.activeChapter === 'chapter3'
        ? 'mt_espresso_deli'
        : this.activeChapter === 'chapter2'
        ? 'pm_pet_liquor'
        : 'cedar_diner';
    if (!this.isStreetRealm()) {
      this.loadPorterRealm(this.scenario.realmId, PORTER_FOOD_COUNTERS[fallbackVendorId].recoveryPos);
    }

    // Transport player to the nearest unlocked food vendor in the current chapter (ignore wall/range for emergency recovery)
    const nearest = this.findNearestUnlockedFoodCounter(Number.POSITIVE_INFINITY, false);
    const vendor = PORTER_FOOD_COUNTERS[nearest?.id ?? fallbackVendorId];
    const paidItems = vendor.menu
      .filter(item => !item.brokeFallback && !item.isPetFood)
      .sort((a, b) => a.cost - b.cost);
    const cheapestItem = paidItems[0] ?? vendor.menu[0];

    // Charge cheapest menu item (+ any pending run citations) and restore ONLY that item's HP & Stamina
    const itemCost = cheapestItem.cost;
    const totalCharge = Math.round((itemCost + (wasInTransit ? this.trafficFines : 0)) * 100) / 100;
    this.career.bankBalance = Math.round((this.career.bankBalance - totalCharge) * 100) / 100;
    this.health = Math.min(100, cheapestItem.healHp);
    this.stamina = Math.min(100, cheapestItem.restoreStamina);
    this.career.health = Math.round(this.health);
    this.saveCareerState();

    // Move courier right in front of the nearest food counter (or Toby's live touring truck window!)
    const recGrid = vendor.id === 'es_toby_truck' ? this.foodTruckCircuit.getActiveWindowGrid() : vendor.recoveryPos;
    const screen = this.map.gridToScreen(recGrid.x, recGrid.y);
    this.playerX = screen.x;
    this.playerY = screen.y;
    this.lastSafePos = { ...screen };
    this.lastGridCell = { x: recGrid.x, y: recGrid.y };
    this.tweens.killTweensOf(this.playerSprite);
    this.playerSprite.setPosition(this.playerX, this.playerY);
    this.cameras.main.centerOn(this.playerX, this.playerY);
    this.map.updateFrustum(this.cameras.main, recGrid.x, recGrid.y, true);
    this.map.checkBuildingCutaway(recGrid.x, recGrid.y);

    const hpNow = Math.round(this.health);
    this.hud?.onLog?.(
      cause === 'exhaustion'
        ? `😮‍💨 Collapsed from exhaustion! Brought to ${vendor.venueName}, charged -$${itemCost.toFixed(2)} for ${cheapestItem.name} (+${hpNow} HP).`
        : `🚑 Knocked out by traffic! Brought to ${vendor.venueName}, charged -$${itemCost.toFixed(2)} for ${cheapestItem.name} (+${hpNow} HP).`,
      'danger'
    );

    const actions: Array<{ label: string; primary?: boolean; callback: () => void }> = [
      {
        label: `🍽️ Eat More at ${vendor.npcName}'s Counter`,
        primary: true,
        callback: () => {
          this.phase = 'free_roam';
          this.openFoodCounterDialog(vendor.id);
        }
      },
      {
        label: `🚶 Step Out (${hpNow}% HP · Free Roam)`,
        callback: () => this.enterFreeRoam()
      }
    ];
    if (wasInTransit) {
      actions.push({
        label: `🔁 Retry Delivery (${hpNow}% HP)`,
        callback: () => this.restartDay(true, { preserveHealth: true })
      });
    }

    const causeLead =
      cause === 'exhaustion'
        ? wasInTransit
          ? `Pushing past empty stamina left you collapsed on the sidewalk and aborted the ${this.activeJob.packageName} run.`
          : 'Pushing past empty stamina left you collapsed on the sidewalk!'
        : wasInTransit
        ? `Too many close calls with traffic left you sidelined and aborted the ${this.activeJob.packageName} run.`
        : 'Too many close calls with traffic left you too bruised to keep walking!';

    const pendingFinesNote =
      wasInTransit && this.trafficFines > 0
        ? ` (plus $${this.trafficFines.toFixed(2)} in unpaid citations)`
        : '';

    this.hud?.onDialogue?.({
      speaker: cause === 'exhaustion' ? 'Collapsed from Exhaustion' : 'Bruised & Sidelined',
      role: `Brought to ${vendor.venueName} · -$${totalCharge.toFixed(2)}`,
      text: `${causeLead} Passersby helped you over to ${vendor.venueName}, where ${vendor.npcName} served you ${cheapestItem.name} (-$${itemCost.toFixed(2)}${pendingFinesNote}) to get you back on your feet at ${hpNow}% Health. Order more food to recover full strength!`,
      actions
    });

    this.pushTelemetry(true);
  }

  private findAdjacentChest(): { gx: number; gy: number } | null {
    const g = this.map.screenToGrid(this.playerX, this.playerY);
    for (const chest of this.map.getRealmManager().getAllChestConfigs()) {
      if (this.chestController.isAdjacent(g.x, g.y, chest.position.x, chest.position.y, true)) {
        return { gx: chest.position.x, gy: chest.position.y };
      }
    }
    return null;
  }

  private tryInteractWithNPC() {
    const adjChest = this.findAdjacentChest();
    if (adjChest) {
      this.chestController.searchAt(adjChest.gx, adjChest.gy);
      return;
    }

    if (
      this.canInteractWithTarget(
        BUS_DEPOT_POSTER_POS,
        'maple-avenue-realm',
        62,
        PORTER_LOCATIONS.cedar_bus_depot.buildingRect
      )
    ) {
      this.openHiringPosterDialog();
      return;
    }

    if (this.canInteractWithTarget(TOBY_TERRARIUM_POS, 'toby-floor3-realm', 76)) {
      this.openTobyTerrariumDialog();
      return;
    }

    if (
      this.foodCart.isActive() &&
      this.foodCart.isNearPlayer(this.playerX, this.playerY, 82) &&
      this.hasClearLineToPoint(this.foodCart.getPosition().x, this.foodCart.getPosition().y)
    ) {
      this.openFoodCounterDialog(this.getActiveFoodCartCounterId());
      return;
    }

    if (this.phase === 'awaiting_pickup') {
      const originLoc = this.getOriginLocation();
      const canPickup =
        originLoc.id === 'es_toby_truck'
          ? this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, 116)
          : this.canInteractWithTarget(originLoc.npcPos, originLoc.realmId, 116, originLoc.buildingRect);
      if (canPickup) {
        this.openPickupDialogue();
        return;
      }
      const nearCounter = this.findNearestUnlockedFoodCounter(92);
      if (nearCounter) {
        this.openFoodCounterDialog(nearCounter.id);
      }
    } else if (this.phase === 'in_transit') {
      const destLoc = this.getDestinationLocation();
      const canDeliver =
        destLoc.id === 'es_toby_truck'
          ? this.foodTruckCircuit.isPlayerAtServingWindow(this.playerX, this.playerY, 76)
          : this.canInteractWithTarget(destLoc.npcPos, destLoc.realmId, 76, destLoc.buildingRect);
      if (canDeliver) {
        this.completeDelivery();
        return;
      }
      const nearNpc = this.findNearestUnlockedNpc(76);
      if (nearNpc && nearNpc.buildingGroup && nearNpc.id !== destLoc.id) {
        this.notifyWrongSuite(nearNpc, this.time.now, true);
        return;
      }
      const nearCounter = this.findNearestUnlockedFoodCounter(76);
      if (nearCounter) {
        this.openFoodCounterDialog(nearCounter.id);
      }
    } else if (this.phase === 'free_roam') {
      const nearCounter = this.findNearestUnlockedFoodCounter(76);
      const nearNpc = this.findNearestUnlockedNpc(76);
      if (nearCounter && (!nearNpc || nearCounter.dist < Phaser.Math.Distance.Between(this.playerX, this.playerY, this.map.gridToScreen(nearNpc.npcPos.x, nearNpc.npcPos.y).x, this.map.gridToScreen(nearNpc.npcPos.x, nearNpc.npcPos.y).y))) {
        this.openFoodCounterDialog(nearCounter.id);
      } else if (nearNpc) {
        this.handleNpcSpriteClick(nearNpc.id);
      }
    }
  }

  private computePaymentBreakdown(): PorterPaymentBreakdown {
    const baseFee = Math.round(this.activeJob.basePay * 100) / 100;
    const damageRatio = Phaser.Math.Clamp((100 - this.packageCondition) / 100, 0, 1);
    const conditionPenalty = Math.round(baseFee * damageRatio * 100) / 100;

    let tip = 0;
    if (this.packageCondition > 0) {
      const par = Math.max(1, this.activeJob.parTimeSec);
      const goodTip = Math.min(baseFee, this.activeJob.maxTip);
      const bonusCeiling = Math.max(goodTip, this.activeJob.maxTip);

      let timeTip: number;
      if (this.elapsedSec <= par) {
        // On-schedule delivery earns a solid tip equal to the base fee;
        // finishing meaningfully ahead of schedule with 100% condition & $0 fines climbs up to maxTip
        const fastTarget = par * 0.72;
        const earlyFactor = Phaser.Math.Clamp((par - this.elapsedSec) / Math.max(1, par - fastTarget), 0, 1);
        const qualifiesAboveAndBeyond = this.packageCondition === 100 && this.trafficFines === 0;
        timeTip = qualifiesAboveAndBeyond
          ? goodTip + (bonusCeiling - goodTip) * earlyFactor
          : goodTip;
      } else {
        // Past expected duration, tip tapers cleanly from baseFee down to $0 by 1.65x par
        const lateSpan = Math.max(8, par * 0.65);
        const lateRatio = Phaser.Math.Clamp((this.elapsedSec - par) / lateSpan, 0, 1);
        timeTip = goodTip * (1 - lateRatio);
      }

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
    const par = this.activeJob.parTimeSec;
    const overParSec = Math.max(0, this.elapsedSec - par);
    const lateRatio = par > 0 ? overParSec / par : 0;
    const earlyBonus = this.elapsedSec <= par - 3 ? 6 : 0;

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
    const destLoc = this.getDestinationLocation();

    // Update per-job Best & Worst records
    const prev = this.career.recordsByJob[this.activeJob.id] ?? null;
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
    this.career.recordsByJob[this.activeJob.id] = nextRecord;
    // Credit (or debit if fines exceeded earnings) universal bank balance
    this.career.bankBalance = Math.round((this.career.bankBalance + payment.total) * 100) / 100;

    // Chapter 4: Award Cousin Toby's Mobile Catering Truck Reputation based on delivery grade!
    let cateringRepGain: number | undefined;
    let cateringRepAfter: number | undefined;
    if (this.activeJob.chapter === 'chapter4') {
      const repByTier: Record<DeliveryRatingTier, number> = {
        excellent: 28,
        good: 20,
        fair: 12,
        poor: 6,
        abysmal: 2
      };
      const prevRep = Math.round(this.career.cateringReputation ?? 0);
      cateringRepGain = repByTier[rating.tier];
      cateringRepAfter = Math.min(CHAPTER4_REPUTATION_GOAL, prevRep + cateringRepGain);
      this.career.cateringReputation = cateringRepAfter;

      const destScreen = this.map.gridToScreen(destLoc.npcPos.x, destLoc.npcPos.y);
      this.spawnFloatingAlert(destScreen.x, destScreen.y - 26, `🚚 +${cateringRepGain} Truck Rep!`, '#34d399');
      if (prevRep < CHAPTER4_REPUTATION_GOAL && cateringRepAfter >= CHAPTER4_REPUTATION_GOAL) {
        this.hud?.onLog?.(
          `🏆 FIVE-STAR GALA CATERER!! Cousin Toby's Mobile Catering Truck hit ${CHAPTER4_REPUTATION_GOAL}/${CHAPTER4_REPUTATION_GOAL} ★ Reputation across Hawthorne Botanical Estate!`,
          'success'
        );
      } else {
        this.hud?.onLog?.(
          `🚚 Toby's Catering Truck Reputation +${cateringRepGain} ★ (${cateringRepAfter}/${CHAPTER4_REPUTATION_GOAL} ★)!`,
          'success'
        );
      }
    }

    // Build outbound parcel (offered directly by THIS NPC) & tips pointing to OTHER NPCs in free roam
    const jobOffers: PorterJobOffer[] = [];
    if (this.activeJob.outboundJob) {
      const nextJob = getPorterJob(this.activeJob.outboundJob.jobId);
      if (!this.career.unlockedJobs.includes(nextJob.id)) {
        this.career.unlockedJobs.push(nextJob.id);
      }
      const nextOriginLoc = PORTER_LOCATIONS[nextJob.originLocationId];
      const isLocalNpc = nextJob.originLocationId === destLoc.id;
      const unlocksNewZones = nextJob.requiredZones.filter(z => !this.career.unlockedZones.includes(z));
      jobOffers.push({
        kind: 'outbound',
        isLocalNpc,
        job: nextJob,
        originNpcName: nextOriginLoc.npcName,
        originBuildingName: nextOriginLoc.buildingName,
        pitch: this.activeJob.outboundJob.pitch,
        unlocksNewZones,
        bestRecord: this.career.recordsByJob[nextJob.id] ?? null,
        callback: () => {
          if (isLocalNpc) {
            this.startJob(nextJob.id, {
              keepPosition: true,
              autoAccept: true,
              resetLoopCount: true
            });
          } else {
            this.followTipToNpc(nextJob.id);
          }
        }
      });
    }

    if (this.activeJob.jobTips) {
      for (const tipLead of this.activeJob.jobTips) {
        const tipJob = getPorterJob(tipLead.jobId);
        if (!this.career.unlockedJobs.includes(tipJob.id)) {
          this.career.unlockedJobs.push(tipJob.id);
        }
        const tipOriginLoc = PORTER_LOCATIONS[tipJob.originLocationId];
        const isLocalNpc = tipJob.originLocationId === destLoc.id;
        const unlocksNewZones = tipJob.requiredZones.filter(z => !this.career.unlockedZones.includes(z));
        jobOffers.push({
          kind: 'tip',
          isLocalNpc,
          job: tipJob,
          originNpcName: tipOriginLoc.npcName,
          originBuildingName: tipOriginLoc.buildingName,
          pitch: tipLead.pitch,
          unlocksNewZones,
          bestRecord: this.career.recordsByJob[tipJob.id] ?? null,
          callback: () => {
            if (isLocalNpc) {
              this.openNpcConversation(destLoc.id, tipJob.id);
            } else {
              // Navigate there in free roam and speak with that NPC in person!
              this.followTipToNpc(tipJob.id);
            }
          }
        });
      }
    }

    this.saveCareerState();

    const bucketResponses = destLoc.deliveryResponses[rating.tier];
    const responseQuote = bucketResponses[(this.dayLoop - 1) % bucketResponses.length];

    const totalText = payment.total < 0 ? `-$${Math.abs(payment.total).toFixed(2)}` : `$${payment.total.toFixed(2)}`;
    this.hud?.onLog?.(
      `✅ Delivered "${this.activeJob.title}" (${rating.label} / ${grade}) in ${this.elapsedSec.toFixed(1)}s vs ${this.activeJob.parTimeSec.toFixed(1)}s expected | Total: ${totalText}${isNewRecord ? ' (NEW PERSONAL BEST!)' : ''}`,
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
      speaker: destLoc.npcName,
      role: `${destLoc.npcRole}${isNewRecord ? ' ★ NEW BEST' : ''}`,
      text: `"${responseQuote}"`,
      deliverySummary: {
        rating: rating.tier,
        ratingLabel: rating.label,
        grade,
        isNewRecord,
        newBests,
        expectedDurationSec: this.activeJob.parTimeSec,
        actualDurationSec: this.elapsedSec,
        packageCondition: this.packageCondition,
        avenueCrossings: this.avenueCrossings,
        violationSeconds: this.violationSeconds,
        notesToSelf,
        payment,
        bankBalanceAfter: this.career.bankBalance,
        cateringRepGain,
        cateringRepAfter
      },
      jobOffers,
      actions: this.activeJob.oneTime
        ? [
            {
              label: '🚶 Free Roam',
              primary: jobOffers.length === 0,
              callback: () => this.enterFreeRoam()
            },
            {
              label: '📋 Past Runs',
              callback: () => this.hud?.onOpenJobBoard?.()
            }
          ]
        : [
            {
              label: '🚶 Free Roam',
              callback: () => this.enterFreeRoam()
            },
            {
              label: '📋 Past Runs',
              callback: () => this.hud?.onOpenJobBoard?.()
            },
            {
              label: '🔁 Replay This Run (R)',
              primary: jobOffers.length === 0,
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

    // Settle any citations accrued during the ruined delivery against the universal bank balance
    if (this.trafficFines > 0) {
      this.career.bankBalance = Math.round((this.career.bankBalance - this.trafficFines) * 100) / 100;
      this.saveCareerState();
    }

    this.hud?.onLog?.(
      this.trafficFines > 0
        ? `💥 Delivery Failed! Too many near misses ruined the ${this.activeJob.packageName}. Pending fines (-$${this.trafficFines.toFixed(2)}) deducted from Bank.`
        : `💥 Delivery Failed! Too many near misses ruined the ${this.activeJob.packageName}.`,
      'danger'
    );

    this.hud?.onDialogue?.({
      speaker: 'Delivery Ruined',
      role: 'Package Condition 0%',
      text: `The ${this.activeJob.packageName} was crushed during your scramble back to the curb. Rewind the loop and time the crossings cleanly!`,
      actions: [
        {
          label: '🚶 Free Roam',
          callback: () => this.enterFreeRoam()
        },
        {
          label: '📋 Past Runs',
          callback: () => this.hud?.onOpenJobBoard?.()
        },
        {
          label: '🔁 Retry Run (R)',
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
      const originLoc = this.getOriginLocation();
      if (this.isInCurrentRealm(originLoc)) {
        const p = this.map.gridToScreen(originLoc.npcPos.x, originLoc.npcPos.y);
        this.beaconGraphics.lineStyle(2.5, 0xfbbf24, 0.9);
        this.beaconGraphics.strokeCircle(p.x, p.y, 18 * pulse);
      }
    } else if (this.phase === 'in_transit') {
      const destLoc = this.getDestinationLocation();
      if (this.isInCurrentRealm(destLoc)) {
        if (destLoc.buildingGroup && destLoc.entrancePos) {
          const r = destLoc.buildingRect;
          const g = this.map.screenToGrid(this.playerX, this.playerY);
          const inTower = g.x >= r.minX && g.x <= r.maxX && g.y >= r.minY && g.y <= r.maxY;
          if (!inTower) {
            const ep = this.map.gridToScreen(destLoc.entrancePos.x, destLoc.entrancePos.y);
            this.beaconGraphics.lineStyle(2.5, 0x38bdf8, 0.95);
            this.beaconGraphics.strokeCircle(ep.x + this.tileSize / 2, ep.y, 22 * pulse);
            this.beaconGraphics.fillStyle(0x38bdf8, 0.16);
            this.beaconGraphics.fillCircle(ep.x + this.tileSize / 2, ep.y, 15 * pulse);
          }
        } else {
          const p =
            destLoc.id === 'es_toby_truck'
              ? this.foodTruckCircuit.getLiveTruckScreenPos()
              : this.map.gridToScreen(destLoc.npcPos.x, destLoc.npcPos.y);
          this.beaconGraphics.lineStyle(2.5, 0x38bdf8, 0.95);
          this.beaconGraphics.strokeCircle(p.x, p.y, 20 * pulse);
          this.beaconGraphics.fillStyle(0x38bdf8, 0.16);
          this.beaconGraphics.fillCircle(p.x, p.y, 14 * pulse);
        }
      }
    } else if (this.phase === 'free_roam') {
      for (const loc of Object.values(PORTER_LOCATIONS)) {
        if (!this.isInCurrentRealm(loc) || loc.isLandmarkOnly) continue;
        if (loc.requiredZone && !this.career.unlockedZones.includes(loc.requiredZone)) continue;
        const hasJobs = this.getJobsOfferedByNpc(loc.id).length > 0;
        const isTracked = this.trackedLeadLocationId === loc.id;
        if (!hasJobs && !isTracked) continue;

        const p = this.map.gridToScreen(loc.npcPos.x, loc.npcPos.y);
        if (isTracked) {
          this.beaconGraphics.lineStyle(3, 0x34d399, 0.95);
          this.beaconGraphics.strokeCircle(p.x, p.y, 22 * pulse);
          this.beaconGraphics.fillStyle(0x34d399, 0.18);
          this.beaconGraphics.fillCircle(p.x, p.y, 15 * pulse);
        } else {
          this.beaconGraphics.lineStyle(2, 0xfbbf24, 0.8);
          this.beaconGraphics.strokeCircle(p.x, p.y, 17 * pulse);
        }
      }
    }

    // Highlight Cedar Street Bus Depot ticket counter & jobs poster when relevant (Maple Ave only)
    if (this.currentRealmId === 'maple-avenue-realm') {
      const canBuyTicket =
        !this.career.chapter1Complete && this.career.bankBalance + 0.0001 >= CHAPTER1_BUS_TICKET_COST;
      if (canBuyTicket) {
        const wp = this.map.gridToScreen(
          PORTER_LOCATIONS.cedar_bus_depot.npcPos.x,
          PORTER_LOCATIONS.cedar_bus_depot.npcPos.y
        );
        this.beaconGraphics.lineStyle(3, 0xc084fc, 0.95);
        this.beaconGraphics.strokeCircle(wp.x, wp.y, 21 * pulse);
        this.beaconGraphics.fillStyle(0xc084fc, 0.2);
        this.beaconGraphics.fillCircle(wp.x, wp.y, 14 * pulse);
      } else if (!this.career.hasReadDispatchPoster && this.phase === 'free_roam') {
        const pp = this.map.gridToScreen(BUS_DEPOT_POSTER_POS.x, BUS_DEPOT_POSTER_POS.y);
        this.beaconGraphics.lineStyle(2.4, 0xfde047, 0.92);
        this.beaconGraphics.strokeCircle(pp.x, pp.y, 17 * pulse);
        const wp = this.map.gridToScreen(
          PORTER_LOCATIONS.cedar_bus_depot.npcPos.x,
          PORTER_LOCATIONS.cedar_bus_depot.npcPos.y
        );
        this.beaconGraphics.lineStyle(2, 0xa855f7, 0.85);
        this.beaconGraphics.strokeCircle(wp.x, wp.y, 17 * pulse);
      }
    }

    // Highlight Toby's walk-up stairs, Hector's Rail Pass counter, or 3F terrarium in Chapter 2
    if (this.currentRealmId === 'port-mercer-realm') {
      const canBuyRail =
        !this.career.chapter2Complete &&
        (this.career.petsFedCount ?? 0) >= CHAPTER2_MIN_PET_FEEDINGS &&
        this.career.bankBalance + 0.0001 >= CHAPTER2_RAIL_PASS_COST;
      if (canBuyRail) {
        const hp = this.map.gridToScreen(
          PORTER_LOCATIONS.pm_bus_terminal.npcPos.x,
          PORTER_LOCATIONS.pm_bus_terminal.npcPos.y
        );
        this.beaconGraphics.lineStyle(3, 0x60a5fa, 0.95);
        this.beaconGraphics.strokeCircle(hp.x, hp.y, 21 * pulse);
        this.beaconGraphics.fillStyle(0x60a5fa, 0.2);
        this.beaconGraphics.fillCircle(hp.x, hp.y, 14 * pulse);
      }
      if (this.phase === 'free_roam') {
        const hunger = this.career.petHunger ?? 35;
        const packs = this.career.petFoodPacks ?? 0;
        if (hunger < 60 && packs > 0) {
          const sp = this.map.gridToScreen(
            PORTER_LOCATIONS.pm_toby_walkup.npcPos.x,
            PORTER_LOCATIONS.pm_toby_walkup.npcPos.y
          );
          this.beaconGraphics.lineStyle(2.6, 0x4ade80, 0.95);
          this.beaconGraphics.strokeCircle(sp.x, sp.y, 19 * pulse);
        }
      }
    } else if (this.currentRealmId === 'toby-floor3-realm') {
      const tp = this.map.gridToScreen(TOBY_TERRARIUM_POS.x, TOBY_TERRARIUM_POS.y);
      const needsFood = (this.career.petHunger ?? 35) < 85;
      if (needsFood) {
        this.beaconGraphics.lineStyle(2.8, 0x4ade80, 0.95);
        this.beaconGraphics.strokeCircle(tp.x, tp.y, 20 * pulse);
      }
    } else if (this.currentRealmId === 'metro-midtown-realm') {
      const canFundTruck =
        !this.career.chapter3Complete && this.career.bankBalance + 0.0001 >= CHAPTER3_TRUCK_DEPOSIT_COST;
      if (canFundTruck) {
        const bp = this.map.gridToScreen(
          PORTER_LOCATIONS.mt_first_bank.npcPos.x,
          PORTER_LOCATIONS.mt_first_bank.npcPos.y
        );
        this.beaconGraphics.lineStyle(3, 0x34d399, 0.95);
        this.beaconGraphics.strokeCircle(bp.x, bp.y, 21 * pulse);
        this.beaconGraphics.fillStyle(0x34d399, 0.2);
        this.beaconGraphics.fillCircle(bp.x, bp.y, 14 * pulse);
      }
    }

    // Subtle healing beacons on unlocked food counters in the current realm whenever injured
    if (this.health < 100 && (this.phase === 'free_roam' || this.phase === 'in_transit')) {
      for (const counter of Object.values(PORTER_FOOD_COUNTERS)) {
        if (!this.isInCurrentRealm(counter)) continue;
        if (counter.requiredZone && !this.career.unlockedZones.includes(counter.requiredZone)) continue;
        const cp = this.map.gridToScreen(counter.npcPos.x, counter.npcPos.y);
        const col = counter.id === 'cedar_diner' || counter.id === 'pm_pet_liquor' ? 0xef4444 : 0xf59e0b;
        this.beaconGraphics.lineStyle(2.2, col, 0.88);
        this.beaconGraphics.strokeCircle(cp.x, cp.y, 17 * pulse);
        this.beaconGraphics.fillStyle(col, 0.14);
        this.beaconGraphics.fillCircle(cp.x, cp.y, 11 * pulse);
      }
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

  public buildMinimapTerrain(): MinimapTerrainSnapshot {
    const rm = this.map.getRealmManager();
    const bounds = rm.getWorldBounds();
    const cells: MinimapCellKind[][] = [];

    for (let gy = bounds.minY; gy <= bounds.maxY; gy++) {
      const row: MinimapCellKind[] = [];
      for (let gx = bounds.minX; gx <= bounds.maxX; gx++) {
        const cell = rm.resolveCellAt(gx, gy);
        const tok = cell.token ?? '...';
        let kind: MinimapCellKind = 'lawn';
        if (tok === '#cn' || tok === '=bz') {
          kind = 'barricade';
        } else if (tok === '#hg') {
          kind = 'tree';
        } else if (tok === '#ft' || tok.startsWith('~')) {
          kind = 'water';
        } else if (tok === '=cw' || tok === '=ce') {
          kind = 'crosswalk';
        } else if (tok === '=rd' || tok === '=in' || tok === '-pk') {
          kind = 'road';
        } else if (tok === '---') {
          kind = 'sidewalk';
        } else if (tok === '-cr') {
          kind = 'cracked';
        } else if (tok.startsWith('+')) {
          kind = 'door';
        } else if (tok.startsWith('|') || tok.startsWith('#') || tok.startsWith('_')) {
          kind = 'building';
        } else if (tok.startsWith('^') || tok === 'XXX') {
          kind = 'tree';
        }
        row.push(kind);
      }
      cells.push(row);
    }

    return {
      currentRealmId: this.currentRealmId,
      bounds: { ...bounds },
      cells,
      shadedCols: [...this.scenario.shadedCols],
      sunnyCols: [...this.scenario.sunnyCols],
      unlockedZones: [...this.career.unlockedZones]
    };
  }

  private pushTelemetry(force: boolean) {
    if (!this.hud?.onTelemetry && !force) return;
    const gridPos = this.map.screenToGrid(this.playerX, this.playerY);
    const cellData = this.map.getRealmManager().resolveCellAt(gridPos.x, gridPos.y);
    const token = cellData.token ?? '...';
    const isStreet = this.isStreetRealm();
    const isIndoors = !isStreet || token.startsWith('_') || token.startsWith('+');
    const isRoad = isStreet && (token === '=rd' || token === '=in' || token === '=cw' || token === '=ce');
    const onCrackedSidewalk = isStreet && token === '-cr';
    const inSmogCloud = isStreet && !isIndoors && this.smogClouds.getSmogIntensityAt(this.playerX, this.playerY) > 0.15;
    const exposure = this.weatherShade.getExposureAt(gridPos.x, isIndoors, isRoad);

    const nextInter = this.traffic.getNearestIntersectionAhead(gridPos.y);
    const nextSignalText = !isStreet
      ? this.currentRealmId === 'midtown-subway-realm'
        ? '🚇 Subway Concourse (Traffic-Free)'
        : this.currentRealmId === 'pm-sewer-maze-realm'
        ? '🕳️ Sewer Tunnels (Underground Maze)'
        : this.currentRealmId === 'toby-floor3-realm'
        ? "Toby's Apt (3F)"
        : "Toby's Walk-Up (2F)"
      : nextInter
      ? nextInter.broken
        ? `${nextInter.streetName}: ⚠️ BROKEN (Flashing Yellow)`
        : `${nextInter.streetName}: N/S ${nextInter.nsColor} · E/W ${nextInter.ewColor} (${nextInter.secondsToNextChange.toFixed(0)}s)`
      : 'Clear';

    const payment = this.computePaymentBreakdown();
    const originLoc = this.getOriginLocation();
    const destLoc = this.getDestinationLocation();

    const availableNpcPins: MinimapDynamicSnapshot['availableNpcPins'] = [];
    for (const loc of Object.values(PORTER_LOCATIONS)) {
      if (!this.isInCurrentRealm(loc) || loc.isLandmarkOnly) continue;
      if (loc.requiredZone && !this.career.unlockedZones.includes(loc.requiredZone)) continue;
      const hasJobs = this.getJobsOfferedByNpc(loc.id).length > 0;
      const isTrackedLead = this.trackedLeadLocationId === loc.id;
      if (hasJobs || isTrackedLead) {
        availableNpcPins.push({
          locationId: loc.id,
          x: loc.npcPos.x,
          y: loc.npcPos.y,
          label: loc.shortLabel,
          isTrackedLead
        });
      }
    }

    const trackedLoc =
      this.trackedLeadLocationId && this.isInCurrentRealm(PORTER_LOCATIONS[this.trackedLeadLocationId])
        ? PORTER_LOCATIONS[this.trackedLeadLocationId]
        : null;
    const trackedLeadPos = trackedLoc
      ? { x: trackedLoc.npcPos.x, y: trackedLoc.npcPos.y, label: `${trackedLoc.npcName} (${trackedLoc.buildingName})` }
      : null;

    const liveTruckSnap = this.foodTruckCircuit.isActive() ? this.foodTruckCircuit.getStatusSnapshot() : null;
    const pickupPos =
      originLoc.id === 'es_toby_truck' && liveTruckSnap ? { ...liveTruckSnap.targetBayWindowGrid } : { ...originLoc.npcPos };
    const dropoffPos =
      destLoc.id === 'es_toby_truck' && liveTruckSnap
        ? { ...liveTruckSnap.targetBayWindowGrid }
        : destLoc.entrancePos
        ? { ...destLoc.entrancePos }
        : { ...destLoc.npcPos };

    const minimapDynamic: MinimapDynamicSnapshot = {
      playerGrid: { x: this.playerX / this.tileSize, y: this.playerY / this.tileSize },
      pickupPos,
      dropoffPos,
      originLocationId: originLoc.id,
      destinationLocationId: destLoc.id,
      phase: this.phase,
      waypoints: this.moveWaypoints.map(wp => ({ x: wp.x / this.tileSize, y: wp.y / this.tileSize })),
      signals: this.traffic.getIntersections().map(inter => ({
        x: (this.scenario.southboundLaneCol + this.scenario.northboundLaneCol + 1) / 2,
        y: (inter.minRow + inter.maxRow + 1) / 2,
        nsColor: inter.nsColor,
        ewColor: inter.ewColor,
        broken: inter.broken
      })),
      availableNpcPins,
      trackedLeadPos,
      foodCounterHealPins:
        this.health < 100
          ? Object.values(PORTER_FOOD_COUNTERS)
              .filter(
                c =>
                  c.id !== 'pm_food_cart' &&
                  c.id !== 'mt_subway_cart' &&
                  c.id !== 'es_toby_truck' &&
                  this.isInCurrentRealm(c) &&
                  (!c.requiredZone || this.career.unlockedZones.includes(c.requiredZone))
              )
              .map(c => ({
                x: c.npcPos.x,
                y: c.npcPos.y,
                isPrimaryDiner:
                  c.id === 'cedar_diner' ||
                  c.id === 'pm_pet_liquor' ||
                  c.id === 'mt_espresso_deli'
              }))
          : [],
      foodCartPos: this.foodCart.isActive() ? this.foodCart.getGridPosition() : null,
      foodTruckPos: liveTruckSnap
        ? {
            x: liveTruckSnap.truckGrid.x,
            y: liveTruckSnap.truckGrid.y,
            parked: liveTruckSnap.state === 'parked',
            windowGrid: { ...liveTruckSnap.targetBayWindowGrid }
          }
        : null,
      busTicketReadyPin:
        this.currentRealmId === 'maple-avenue-realm' &&
        !this.career.chapter1Complete &&
        this.career.bankBalance + 0.0001 >= CHAPTER1_BUS_TICKET_COST
          ? { ...PORTER_LOCATIONS.cedar_bus_depot.npcPos }
          : this.currentRealmId === 'port-mercer-realm' &&
            !this.career.chapter2Complete &&
            (this.career.petsFedCount ?? 0) >= CHAPTER2_MIN_PET_FEEDINGS &&
            this.career.bankBalance + 0.0001 >= CHAPTER2_RAIL_PASS_COST
          ? { ...PORTER_LOCATIONS.pm_bus_terminal.npcPos }
          : this.currentRealmId === 'metro-midtown-realm' &&
            !this.career.chapter3Complete &&
            this.career.bankBalance + 0.0001 >= CHAPTER3_TRUCK_DEPOSIT_COST
          ? { ...PORTER_LOCATIONS.mt_first_bank.npcPos }
          : null
    };

    this.hud?.onTelemetry?.({
      activeChapter: this.activeChapter,
      currentRealmId: this.currentRealmId,
      dayLoop: this.dayLoop,
      activeJob: this.activeJob,
      phase: this.phase,
      trackedLeadLabel: trackedLeadPos ? trackedLeadPos.label : null,
      busTicketGoal: CHAPTER1_BUS_TICKET_COST,
      chapter1Complete: Boolean(this.career.chapter1Complete),
      railPassGoal: CHAPTER2_RAIL_PASS_COST,
      minPetFeedings: CHAPTER2_MIN_PET_FEEDINGS,
      chapter2Complete: Boolean(this.career.chapter2Complete),
      estatePassGoal: CHAPTER3_TRUCK_DEPOSIT_COST,
      chapter3Complete: Boolean(this.career.chapter3Complete),
      cateringReputation: Math.round(this.career.cateringReputation ?? 0),
      cateringRepGoal: CHAPTER4_REPUTATION_GOAL,
      foodTruckStatus: liveTruckSnap,
      petFoodPacks: this.career.petFoodPacks ?? 0,
      petHunger: Math.round(this.career.petHunger ?? 35),
      petsFedCount: this.career.petsFedCount ?? 0,
      onCrackedSidewalk,
      inSmogCloud,
      elapsedSec: this.elapsedSec,
      health: Math.round(this.health),
      stamina: Math.round(this.stamina),
      staminaRate: this.lastStaminaRate,
      inPenaltyZone: inSmogCloud || onCrackedSidewalk || this.weatherShade.isPenaltyZone(exposure),
      packageCondition: this.packageCondition,
      bankBalance: this.career.bankBalance,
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
      bestRecord: this.career.recordsByJob[this.activeJob.id] ?? null,
      unlockedZones: [...this.career.unlockedZones],
      unlockedJobs: [...this.career.unlockedJobs],
      recordsByJob: { ...this.career.recordsByJob },
      minimapDynamic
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

  private loadCareerState(): PorterCareerState {
    const fallback: PorterCareerState = {
      bankBalance: CHAPTER1_INITIAL_BANK,
      health: CHAPTER1_INITIAL_HEALTH,
      unlockedZones: [],
      unlockedJobs: [...INITIAL_UNLOCKED_JOBS],
      openedChests: [],
      hasReadDispatchPoster: false,
      chapter1Complete: false,
      chapter2Complete: false,
      chapter3Complete: false,
      cateringReputation: 0,
      petFoodPacks: 0,
      petHunger: 35,
      petsFedCount: 0,
      lastChapter: 'chapter1',
      recordsByJob: {}
    };
    try {
      const raw = localStorage.getItem(CAREER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PorterCareerState>;
        const rawJobs =
          Array.isArray(parsed.unlockedJobs) && parsed.unlockedJobs.length > 0
            ? parsed.unlockedJobs
            : [...INITIAL_UNLOCKED_JOBS];
        const unlockedJobs = Array.from(new Set([...rawJobs, ...INITIAL_UNLOCKED_JOBS]));
        return {
          bankBalance:
            typeof parsed.bankBalance === 'number'
              ? Math.round(parsed.bankBalance * 100) / 100
              : CHAPTER1_INITIAL_BANK,
          health:
            typeof parsed.health === 'number'
              ? Phaser.Math.Clamp(Math.round(parsed.health), 1, 100)
              : CHAPTER1_INITIAL_HEALTH,
          unlockedZones: Array.isArray(parsed.unlockedZones) ? parsed.unlockedZones : [],
          unlockedJobs,
          openedChests: Array.isArray(parsed.openedChests) ? parsed.openedChests : [],
          hasReadDispatchPoster: Boolean(parsed.hasReadDispatchPoster),
          chapter1Complete: Boolean(parsed.chapter1Complete),
          chapter2Complete: Boolean(parsed.chapter2Complete),
          chapter3Complete: Boolean(parsed.chapter3Complete),
          cateringReputation:
            typeof parsed.cateringReputation === 'number'
              ? Phaser.Math.Clamp(Math.round(parsed.cateringReputation), 0, CHAPTER4_REPUTATION_GOAL)
              : 0,
          petFoodPacks: typeof parsed.petFoodPacks === 'number' ? Math.max(0, Math.round(parsed.petFoodPacks)) : 0,
          petHunger: typeof parsed.petHunger === 'number' ? Phaser.Math.Clamp(parsed.petHunger, 0, 100) : 35,
          petsFedCount: typeof parsed.petsFedCount === 'number' ? Math.max(0, Math.round(parsed.petsFedCount)) : 0,
          lastChapter:
            parsed.lastChapter === 'chapter4'
              ? 'chapter4'
              : parsed.lastChapter === 'chapter3'
              ? 'chapter3'
              : parsed.lastChapter === 'chapter2'
              ? 'chapter2'
              : 'chapter1',
          recordsByJob: parsed.recordsByJob ?? {}
        };
      }

      // Seamless migration from single-scenario V1 personal best record
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        const legacyRec = JSON.parse(legacy) as PorterBestRecord;
        fallback.recordsByJob[PORTER_JOBS[0].id] = legacyRec;
      }
    } catch {
      // Ignore storage errors
    }
    return fallback;
  }

  private saveCareerState() {
    try {
      localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(this.career));
    } catch {
      // Ignore storage errors
    }
  }
}
