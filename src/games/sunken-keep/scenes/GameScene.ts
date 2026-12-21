import Phaser from 'phaser';
import {
  ChestController,
  getPortalTransitionVerb,
  GridMap,
  OrthographicProjection,
  RealmPortal,
  SemanticTileRegistry
} from '../../../shared/engine';
import { createSunkenKeepBiomes } from '../config/biomes';
import { createSunkenKeepRealmManager } from '../config/realms';

export interface SunkenKeepHUDCallbacks {
  onStatusChange?: (info: {
    realmName: string;
    realmId: string;
    playerPos: { x: number; y: number };
    relicsFound: number;
    totalRelics: number;
    hoverInfo: string;
  }) => void;
  onLog?: (message: string, kind?: 'system' | 'action' | 'portal' | 'loot') => void;
}

export class SunkenKeepGameScene extends Phaser.Scene {
  private map!: GridMap;
  private chests!: ChestController;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerPos = { x: 7, y: 1 };
  private isMoving: boolean = false;
  private pathQueue: Phaser.Math.Vector2[] = [];
  private pendingChestTarget: { x: number; y: number } | null = null;

  private hoverGraphics!: Phaser.GameObjects.Graphics;
  private gridOverlayGraphics!: Phaser.GameObjects.Graphics;
  private showGridOverlay: boolean = true;

  private totalRelics: number = 7;
  private hud?: SunkenKeepHUDCallbacks;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private lastStepTime: number = 0;

  constructor() {
    super('SunkenKeepGameScene');
  }

  public setHUDCallbacks(hud: SunkenKeepHUDCallbacks) {
    this.hud = hud;
  }

  create() {
    const semantics = new SemanticTileRegistry(true);
    const biomes = createSunkenKeepBiomes();
    const realmManager = createSunkenKeepRealmManager(biomes, semantics);

    const projection = new OrthographicProjection({
      tileWidth: 48,
      tileHeight: 48,
      originX: 0,
      originY: 0
    });

    this.map = new GridMap({
      scene: this,
      projection,
      gridWidth: 15,
      gridHeight: 15,
      biomes,
      semantics,
      realmManager,
      spriteScaleMode: 'tile-fit',
      initialRealmId: 'experiment-realm',
      frustumMarginX: 160,
      frustumMarginY: 160
    });
    this.map.enableStreaming(true);

    // Initialize shared projection-agnostic chest controller
    this.chests = new ChestController(this.map, {
      onOpen: result => {
        const lootSummary =
          result.loot.length > 0
            ? result.loot
                .map(item => `${item.name}${item.storyCritical ? ' [Story Item]' : ''}`)
                .join(', ')
            : 'an ancient relic';
        this.hud?.onLog?.(
          `Opened ${result.chestName} at [${result.gx}, ${result.gy}] — found ${lootSummary}! (${result.openedCount}/${this.totalRelics})`,
          'loot'
        );
        this.emitStatus(`Opened ${result.chestName}`);
      },
      onAlreadyOpen: result => {
        this.hud?.onLog?.(`${result.chestName} at [${result.gx}, ${result.gy}] has already been searched.`, 'system');
      },
      onLocked: result => {
        this.hud?.onLog?.(`${result.chestName} at [${result.gx}, ${result.gy}] is locked.`, 'system');
      }
    });

    // Spawn player from realm.playerSpawn (or fallback '@' marker if present)
    const spawn = this.map.getPlayerSpawn();
    if (spawn) {
      this.playerPos = { x: spawn.x, y: spawn.y };
    }

    const startScreen = this.map.gridToScreen(this.playerPos.x, this.playerPos.y);
    this.playerSprite = this.add.image(startScreen.x, startScreen.y, 'sk_hero');
    this.playerSprite.setOrigin(0.5, 0.5);
    this.playerSprite.depth = this.map.getProjection().getEntityDepth(this.playerPos.x, this.playerPos.y);

    this.gridOverlayGraphics = this.add.graphics().setDepth(900);
    this.hoverGraphics = this.add.graphics().setDepth(9999);

    this.cameras.main.startFollow(this.playerSprite, true, 0.14, 0.14);
    this.cameras.main.centerOn(startScreen.x, startScreen.y);
    this.map.updateFrustum(this.cameras.main, this.playerPos.x, this.playerPos.y, true);
    this.renderGridOverlay();

    // Pointer click -> BFS pathfinding or adjacent chest interaction
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) return;
      const cell = this.map.screenToGrid(pointer.worldX, pointer.worldY);
      this.handleCellClick(cell.x, cell.y);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.updateHover(pointer);
    });

    // Keyboard step movement (WASD / Arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey('W'),
      A: this.input.keyboard!.addKey('A'),
      S: this.input.keyboard!.addKey('S'),
      D: this.input.keyboard!.addKey('D')
    };

    this.hud?.onLog?.(
      'Entered Sunken Keep (Orthographic 2D Grid). Click to pathfind, step into doorways to fade roofs, or enter the portal.',
      'system'
    );
    this.emitStatus('Hover any 2D grid cell');
  }

  update(time: number) {
    this.map.updateFrustum(this.cameras.main, this.playerPos.x, this.playerPos.y);
    this.map.updateOcclusions(this.playerPos.x, this.playerPos.y);

    // Direct 4-way keyboard stepping when not mid-tween
    if (!this.isMoving && time - this.lastStepTime > 140) {
      let dx = 0;
      let dy = 0;
      if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
      else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;
      else if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
      else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;

      if (dx !== 0 || dy !== 0) {
        this.pathQueue = [];
        this.pendingChestTarget = null;
        const nx = this.playerPos.x + dx;
        const ny = this.playerPos.y + dy;
        if (this.chests.isChestAt(nx, ny)) {
          this.lastStepTime = time;
          this.chests.searchAt(nx, ny);
        } else if (this.map.isWalkable(nx, ny)) {
          this.lastStepTime = time;
          this.stepTo(nx, ny);
        }
      }
    }
  }

  public toggleGridOverlay(visible?: boolean): boolean {
    this.showGridOverlay = visible !== undefined ? visible : !this.showGridOverlay;
    this.renderGridOverlay();
    return this.showGridOverlay;
  }

  public switchRealm(realmId: string) {
    const realm = this.map.getRealmManager().getRealm(realmId);
    if (!realm) return;

    this.pathQueue = [];
    this.isMoving = false;
    this.map.loadRealm(realmId);

    const spawn =
      this.map.getPlayerSpawn() ??
      this.map.getEntities().find(e => e.type === 'PORTAL');
    const target = spawn ? { x: spawn.x, y: spawn.y } : { x: 6, y: 2 };
    this.teleportPlayer(target.x, target.y);
    this.renderGridOverlay();
    this.hud?.onLog?.(`Switched realm to ${realm.name}.`, 'portal');
    this.emitStatus(`Arrived in ${realm.name}`);
  }

  private renderGridOverlay() {
    this.gridOverlayGraphics.clear();
    if (!this.showGridOverlay) return;

    const bounds = this.map.getRealmManager().getWorldBounds();
    const proj = this.map.getProjection();
    this.gridOverlayGraphics.lineStyle(1, 0x38bdf8, 0.16);

    for (let y = bounds.minY; y <= bounds.maxY; y++) {
      for (let x = bounds.minX; x <= bounds.maxX; x++) {
        GridMap.strokeAndFillPolygon(this.gridOverlayGraphics, proj.getCellPolygon(x, y), false, true);
      }
    }
  }

  private updateHover(pointer: Phaser.Input.Pointer) {
    this.hoverGraphics.clear();
    const cell = this.map.screenToGrid(pointer.worldX, pointer.worldY);
    const tile = this.map.getTile(cell.x, cell.y);
    const walkable = this.map.isWalkable(cell.x, cell.y);

    const color = walkable ? 0x38bdf8 : 0xf43f5e;
    this.hoverGraphics.lineStyle(2, color, 0.95);
    this.hoverGraphics.fillStyle(color, 0.16);
    GridMap.strokeAndFillPolygon(
      this.hoverGraphics,
      this.map.getProjection().getCellPolygon(cell.x, cell.y),
      true,
      true
    );

    const name = tile?.name ?? 'wilderness';
    this.emitStatus(`[${cell.x}, ${cell.y}] ${name} • ${walkable ? 'Walkable' : 'Blocked'}`);
  }

  private handleCellClick(gx: number, gy: number) {
    if (this.isMoving) return;
    this.pendingChestTarget = null;

    // Consistent click-to-interact behavior: if clicking a chest, open if adjacent or walk adjacent first
    if (this.chests.isChestAt(gx, gy)) {
      if (this.chests.isAdjacent(this.playerPos.x, this.playerPos.y, gx, gy)) {
        this.chests.searchAt(gx, gy);
        return;
      }
      const approach = this.chests.findWalkableAdjacent(this.playerPos.x, this.playerPos.y, gx, gy);
      if (approach) {
        const path = this.map.findPath(this.playerPos.x, this.playerPos.y, approach.x, approach.y);
        if (path && path.length > 0) {
          this.pendingChestTarget = { x: gx, y: gy };
          this.pathQueue = path;
          this.consumeNextPathStep();
          return;
        }
      }
      this.hud?.onLog?.(`No clear path to reach chest at [${gx}, ${gy}].`, 'system');
      return;
    }

    if (!this.map.isWalkable(gx, gy)) {
      this.hud?.onLog?.(`Tile [${gx}, ${gy}] is blocked.`, 'system');
      return;
    }

    const path = this.map.findPath(this.playerPos.x, this.playerPos.y, gx, gy);
    if (!path || path.length === 0) return;

    this.pathQueue = path;
    this.consumeNextPathStep();
  }

  private consumeNextPathStep() {
    if (this.pathQueue.length === 0) {
      if (this.pendingChestTarget) {
        const { x, y } = this.pendingChestTarget;
        this.pendingChestTarget = null;
        if (this.chests.isAdjacent(this.playerPos.x, this.playerPos.y, x, y)) {
          this.chests.searchAt(x, y);
        }
      }
      return;
    }
    const next = this.pathQueue.shift()!;
    this.stepTo(next.x, next.y, () => this.consumeNextPathStep());
  }

  private stepTo(gx: number, gy: number, onComplete?: () => void) {
    this.isMoving = true;
    this.playerPos = { x: gx, y: gy };
    const dest = this.map.gridToScreen(gx, gy);

    this.tweens.add({
      targets: this.playerSprite,
      x: dest.x,
      y: dest.y,
      duration: 140,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.isMoving = false;
        this.playerSprite.depth = this.map.getProjection().getEntityDepth(gx, gy);
        this.map.checkBuildingCutaway(gx, gy);
        this.emitStatus(`Moved to [${gx}, ${gy}]`);

        const portal = this.map.getPortalAt(gx, gy);
        if (portal) {
          this.pathQueue = [];
          this.pendingChestTarget = null;
          this.travelThroughPortal(portal);
          return;
        }

        onComplete?.();
      }
    });
  }

  private travelThroughPortal(portal: RealmPortal) {
    const verb = getPortalTransitionVerb(portal.variant);
    this.hud?.onLog?.(`${verb} ${portal.name || portal.targetRealm}...`, 'portal');
    this.cameras.main.fadeOut(180, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.map.loadRealm(portal.targetRealm);
      this.teleportPlayer(portal.targetPosition.x, portal.targetPosition.y);
      this.renderGridOverlay();
      this.cameras.main.fadeIn(180, 0, 0, 0);
      const realmName = this.map.getRealmManager().getActiveRealm()?.name ?? portal.targetRealm;
      this.hud?.onLog?.(`Arrived in ${realmName}.`, 'portal');
      this.emitStatus(`Entered ${realmName}`);
    });
  }

  private teleportPlayer(gx: number, gy: number) {
    this.playerPos = { x: gx, y: gy };
    const screen = this.map.gridToScreen(gx, gy);
    this.playerSprite.setPosition(screen.x, screen.y);
    this.playerSprite.depth = this.map.getProjection().getEntityDepth(gx, gy);
    this.cameras.main.centerOn(screen.x, screen.y);
    this.map.updateFrustum(this.cameras.main, gx, gy, true);
    this.map.checkBuildingCutaway(gx, gy);
  }

  private emitStatus(hoverInfo: string) {
    const realm = this.map.getRealmManager().getActiveRealm();
    this.hud?.onStatusChange?.({
      realmName: realm?.name ?? 'Outer Keep',
      realmId: realm?.id ?? 'keep-realm',
      playerPos: { ...this.playerPos },
      relicsFound: this.chests.getOpenedCount(),
      totalRelics: this.totalRelics,
      hoverInfo
    });
  }
}

