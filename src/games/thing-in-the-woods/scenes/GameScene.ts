import Phaser from 'phaser';
import { ChestController, getPortalTransitionVerb, GridMap, RealmPortal } from '../../../shared/engine';
import { createThingInTheWoodsMap } from '../config/mapFactory';
import { Character } from '../engine/Character';
import { TurnManager } from '../engine/TurnManager';
import { DialogueSystem } from '../engine/DialogueSystem';

export class GameScene extends Phaser.Scene {
  private map!: GridMap;
  private player!: Character;
  private warden!: Character;
  private official!: Character;
  private monsters: Character[] = [];
  
  // Interactive objects (we represent these with images)
  private shrineSprite!: Phaser.GameObjects.Image;
  private boardSprite!: Phaser.GameObjects.Image;
  
  // Coordinates for interactives
  private shrinePos = { x: 1, y: 4 };
  private officialPos = { x: 2, y: 5 };
  private wardenPos = { x: 4, y: 5 };
  private boardPos = { x: 5, y: 5 };
  private gatePos = { x: 4, y: 8 };

  // Systems
  private turnManager!: TurnManager;
  private dialogueSystem!: DialogueSystem;
  private chests!: ChestController;
  
  // State
  private gateLocked: boolean = true;
  private isAimingMode: boolean = false;
  private targetIndicator!: Phaser.GameObjects.Graphics;
  
  // Pathfinding state
  private isWalkingPath: boolean = false;
  private pathQueue: Phaser.Math.Vector2[] = [];
  private pendingInteraction: { x: number, y: number } | null = null;
  private pendingTravelGate: { x: number, y: number, direction?: 'south' | 'north' } | null = null;

  // Graphics overlays
  private hoverGraphics!: Phaser.GameObjects.Graphics;
  private actionMarkerGraphics!: Phaser.GameObjects.Graphics;
  private hoverText!: Phaser.GameObjects.Text;

  // Keyboard controls
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  private customMapData?: any;

  private villageNPCs: Character[] = [];
  private cameraFollowOffset = { x: 0, y: 20 };

  constructor() {
    super('GameScene');
  }

  public init(data?: { customMapData?: any }) {
    if (data && data.customMapData) {
      this.customMapData = data.customMapData;
    }
  }

  public getMap(): GridMap {
    return this.map;
  }

  create() {
    // 1. Initialize Isometric GridMap via shared engine factory
    this.map = createThingInTheWoodsMap(this, 15, 15);
    this.map.enableStreaming(true);
    if (this.customMapData) {
      this.map.loadMapData(this.customMapData);
      
      // Override spawn positions if entities exist in custom map
      const entities = this.map.getEntities();
      const pSpawn = entities.find(e => e.type === 'PLAYER_SPAWN');
      if (pSpawn) {
        // Player spawn override
      }
      const sSpawn = entities.find(e => e.type === 'SHRINE');
      if (sSpawn) {
        this.shrinePos = { x: sSpawn.x, y: sSpawn.y };
      }
    } else {
      this.map.renderMap();
    }

    // 2. Initialize Dialogue System & Shared Chest Controller
    this.dialogueSystem = new DialogueSystem();
    this.chests = new ChestController(this.map, {
      onOpen: result => {
        const itemsText =
          result.loot.length > 0
            ? result.loot
                .map(i => `${i.name}${i.quantity && i.quantity > 1 ? ` ×${i.quantity}` : ''}${i.storyCritical ? ' [Story Item]' : ''}`)
                .join(', ')
            : 'nothing of value';
        window.GameAPI.logAction(`📦 Searched ${result.chestName} — recovered: ${itemsText}.`, 'action');
        if (result.loot.some(i => i.storyCritical)) {
          this.dialogueSystem.modifyStat('favor', 5);
        }
      },
      onAlreadyOpen: result => {
        window.GameAPI.logAction(`📦 ${result.chestName} is already open and empty.`, 'system');
      },
      onLocked: result => {
        window.GameAPI.logAction(`🔒 ${result.chestName} is locked.`, 'system');
      }
    });

    // 3. Initialize Characters with HD Concept Sprites
    const isRealmMode = Boolean(this.map.getCurrentRealmId());
    const villageOffset = isRealmMode ? { x: 10, y: 0 } : { x: 0, y: 0 };
    const resolvedSpawn = this.map.getPlayerSpawn();
    const playerStartX = resolvedSpawn?.x ?? (villageOffset.x + 7);
    const playerStartY = resolvedSpawn?.y ?? (villageOffset.y + 7);

    // Player starts in the Village Square
    this.player = new Character(this, this.map, playerStartX, playerStartY, "Agent", 100, 10, 'player', true);
    
    // Village NPC Characters from Concept Art (IMG_1940 - IMG_1943)
    this.warden = new Character(this, this.map, villageOffset.x + 6, villageOffset.y + 4, "Warden Captain", 80, 6, 'warden_hd');
    this.official = new Character(this, this.map, villageOffset.x + 8, villageOffset.y + 6, "Factor Merchant", 60, 6, 'merchant_hd');

    // Additional Village Specialists
    this.villageNPCs.push(new Character(this, this.map, villageOffset.x + 2, villageOffset.y + 3, "Blacksmith Master", 90, 6, 'blacksmith_hd'));
    this.villageNPCs.push(new Character(this, this.map, villageOffset.x + 10, villageOffset.y + 4, "Artisan Craftsman", 70, 6, 'craftsman_hd'));
    this.villageNPCs.push(new Character(this, this.map, villageOffset.x + 4, villageOffset.y + 10, "Village Seamstress", 60, 6, 'seamstress_hd'));
    this.villageNPCs.push(new Character(this, this.map, villageOffset.x + 7, villageOffset.y + 2, "Deity Priest", 75, 6, 'priest_hd'));

    // Shrine structure image
    this.shrinePos = { x: villageOffset.x + 1, y: villageOffset.y + 4 };
    const shrineScreen = this.map.gridToScreen(this.shrinePos.x, this.shrinePos.y);
    this.shrineSprite = this.add.image(shrineScreen.x, shrineScreen.y, 'shrine');
    this.shrineSprite.setOrigin(0.5, 0.75);
    this.shrineSprite.depth = 1000 + (this.shrinePos.x + this.shrinePos.y) * 10 + 2;

    // Job Board image
    this.boardPos = { x: villageOffset.x + 5, y: villageOffset.y + 5 };
    const boardScreen = this.map.gridToScreen(this.boardPos.x, this.boardPos.y);
    this.boardSprite = this.add.image(boardScreen.x, boardScreen.y, 'board');
    this.boardSprite.setOrigin(0.5, 0.75);
    this.boardSprite.depth = 1000 + (this.boardPos.x + this.boardPos.y) * 10 + 2;

    // 4. Initialize Monsters (Only spawn in dangerous areas outside the safe village)
    this.monsters = [];
    if (this.map.getCurrentRegionId() !== 'village') {
      const crawler = new Character(this, this.map, 10, 11, "Ruin Crawler", 45, 8, 'monster_stalker_hd');
      this.monsters.push(crawler);
    }

    // 5. Initialize Turn Manager
    this.turnManager = new TurnManager(this.player, this.monsters);
    this.turnManager.registerOnTurnChange((state) => this.handleTurnChange(state));

    // 6. Setup Target UI Indicator & Action Markers Layer
    this.targetIndicator = this.add.graphics();
    this.targetIndicator.depth = 2500;

    this.actionMarkerGraphics = this.add.graphics();
    this.actionMarkerGraphics.setDepth(2400);

    // 7. Bind HTML Action UI Buttons
    this.bindHUDButtons();

    // 8. Setup Input Controls
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey('W'),
      A: this.input.keyboard!.addKey('A'),
      S: this.input.keyboard!.addKey('S'),
      D: this.input.keyboard!.addKey('D')
    };

    // Click on map listener
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) return;
      console.log(`🎮 [GameScene] pointerdown: screen(${Math.round(pointer.x)}, ${Math.round(pointer.y)}) world(${Math.round(pointer.worldX)}, ${Math.round(pointer.worldY)}) active:${this.sys.settings.active}`);
      const gridPos = this.map.screenToGrid(pointer.worldX, pointer.worldY);
      this.handleMapClick(gridPos.x, gridPos.y);
    });

    this.hoverGraphics = this.add.graphics();
    this.hoverGraphics.setDepth(9999);

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.updateHoverHighlight(pointer);
    });

    // Camera follow player with smooth lerping & lookahead offset
    this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
    this.cameras.main.setFollowOffset(this.cameraFollowOffset.x, this.cameraFollowOffset.y);
    this.map.updateFrustum(this.cameras.main, this.player.isoX, this.player.isoY, true);

    window.GameAPI.logAction("Agent deployed. Village is a safe sanctuary. Objective: Explore the forest.", "deity");
    this.renderActionMarkers();
    this.updateHUDState();
  }

  update() {
    // 1. Camera Lookahead Controls (Keyboard offset)
    let targetOffsetX = 0;
    let targetOffsetY = 20;

    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      targetOffsetX = 180;
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      targetOffsetX = -180;
    }

    if (this.cursors.up.isDown || this.wasd.W.isDown) {
      targetOffsetY = 140;
    } else if (this.cursors.down.isDown || this.wasd.S.isDown) {
      targetOffsetY = -100;
    }

    this.cameraFollowOffset.x = Phaser.Math.Linear(this.cameraFollowOffset.x, targetOffsetX, 0.08);
    this.cameraFollowOffset.y = Phaser.Math.Linear(this.cameraFollowOffset.y, targetOffsetY, 0.08);
    this.cameras.main.setFollowOffset(this.cameraFollowOffset.x, this.cameraFollowOffset.y);

    // 2. Stream visible frustum & backdrop
    this.map.updateFrustum(this.cameras.main, this.player.isoX, this.player.isoY);

    // 3. Depth sort and update occlusion shaders
    this.map.updateOcclusions(
      this.player.isoX, 
      this.player.isoY
    );

    // Dynamic player depth sorting & health bar rendering
    this.player.updateDepth();
    this.warden.updateDepth();
    this.official.updateDepth();
    this.monsters.forEach(m => {
      m.updateDepth();
      m.renderHealthBar();
    });

    // 3. Render targeting line if aiming
    this.drawTargetIndicator();
  }

  private updateHoverHighlight(pointer: Phaser.Input.Pointer) {
    if (!this.sys.settings.active || !this.sys.settings.visible || !this.scene.isActive()) {
      if (this.hoverText && this.hoverText.scene) this.hoverText.setVisible(false);
      if (this.hoverGraphics && this.hoverGraphics.scene) this.hoverGraphics.clear();
      return;
    }

    if (!this.hoverGraphics || !this.hoverGraphics.scene) return;
    this.hoverGraphics.clear();

    const gridPos = this.map.screenToGrid(pointer.worldX, pointer.worldY);
    if (!this.map.isValidGridPos(gridPos.x, gridPos.y)) {
      if (this.hoverText && this.hoverText.scene) this.hoverText.setVisible(false);
      return;
    }

    const tile = this.map.getTile(gridPos.x, gridPos.y);
    const tileName = tile ? tile.name : 'Unknown';
    const screenPos = this.map.gridToScreen(gridPos.x, gridPos.y);
    const th = this.map.getProjection().tileHeight / 2;

    // Draw projected hover cell outline
    this.hoverGraphics.lineStyle(2, 0x10b981, 0.9);
    this.hoverGraphics.fillStyle(0x10b981, 0.2);
    GridMap.strokeAndFillPolygon(
      this.hoverGraphics,
      this.map.getProjection().getCellPolygon(gridPos.x, gridPos.y),
      true,
      true
    );

    if (!this.hoverText || !this.hoverText.scene) {
      this.hoverText = this.add.text(0, 0, '', {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '11px',
        color: '#10b981',
        backgroundColor: '#052e16',
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5, 1.7).setDepth(10001);
    }

    try {
      this.hoverText.setPosition(screenPos.x, screenPos.y - th);
      this.hoverText.setText(`[${gridPos.x}, ${gridPos.y}] ${tileName}`);
      this.hoverText.setVisible(true);
    } catch (e) {
      // Gracefully catch canvas drawImage issues during scene transitions
    }
  }

  // Handle map pointer clicks
  private handleMapClick(gridX: number, gridY: number) {
    if (!this.sys.settings.active || !this.sys.settings.visible) return;
    if (this.turnManager.getCurrentState() !== 'PLAYER') return;
  if (this.player.hp <= 0) return;
  if (this.isWalkingPath) return; // Ignore input while walking automatically

  if (!this.map.isValidGridPos(gridX, gridY)) {
    window.GameAPI.logAction(`⚠️ Clicked outside map grid [${gridX}, ${gridY}]`, 'system');
    return;
  }

  const tile = this.map.getTile(gridX, gridY);
  window.GameAPI.logAction(`🎯 Target clicked: Tile [${gridX}, ${gridY}] (${tile ? tile.name : 'Unknown'})`, 'action');

    // Check distance to clicked tile
    const dist = Phaser.Math.Distance.Between(this.player.isoX, this.player.isoY, gridX, gridY);

    // If player is in AIM target selection mode
    if (this.isAimingMode) {
      const monster = this.monsters.find(m => m.isoX === gridX && m.isoY === gridY && m.hp > 0);
      if (monster) {
        this.player.aim(monster, 2);
        this.isAimingMode = false;
        this.updateHUDState();
      } else {
        window.GameAPI.logAction("Invalid target. Select a red Ruin Crawler.", "system");
      }
      return;
    }

    // Check if clicked tile is an interactive NPC/dialogue object
    const npcPositions = [
      { x: this.shrinePos.x, y: this.shrinePos.y },
      { x: this.wardenPos.x, y: this.wardenPos.y },
      { x: this.boardPos.x, y: this.boardPos.y },
      { x: this.officialPos.x, y: this.officialPos.y },
      { x: 2, y: 3 },  // Blacksmith
      { x: 10, y: 4 }, // Craftsman
      { x: 4, y: 10 }, // Seamstress
      { x: 7, y: 2 }   // Priest
    ];
    const isNpcInteractive = npcPositions.some(p => p.x === gridX && p.y === gridY);
    const isChestInteractive = this.chests.isChestAt(gridX, gridY);
    const isInteractive = isNpcInteractive || isChestInteractive;

    // Check if clicked tile is near a Travel Gateway location (South Gate at bottom y >= 13 or North Gate at top y <= 1)
    const isSouthGate = (gridX >= 5 && gridX <= 9 && gridY >= 13);
    const isNorthGate = (gridX >= 5 && gridX <= 9 && gridY <= 1);
    const isTravelGate = isSouthGate || isNorthGate;

    if (isTravelGate) {
      const gateDir = isSouthGate ? 'south' : 'north';
      const targetY = isSouthGate ? 13 : 1;
      const targetX = 7;
      window.GameAPI.logAction(`🚶 Navigating to ${gateDir.toUpperCase()} travel gateway...`, "action");

      if (this.player.isoX === targetX && this.player.isoY === targetY) {
        this.switchRegionFromGate(gateDir);
        return;
      }

      const path = this.map.findPath(
        this.player.isoX,
        this.player.isoY,
        targetX,
        targetY,
        false,
        this.gatePos.y
      );

      if (path && path.length > 0) {
        this.pathQueue = path;
        this.isWalkingPath = true;
        this.pendingTravelGate = { x: targetX, y: targetY, direction: gateDir };
        this.executeNextPathStep();
        return;
      } else {
        // Fallback: switch region directly if path is obstructed
        this.switchRegionFromGate(gateDir);
        return;
      }
    }

    if (isInteractive) {
      if (dist <= 1.5) {
        this.triggerInteraction(gridX, gridY);
        return;
      } else {
        // Pathfind to closest adjacent walkable tile
        const adjacentTile = isChestInteractive
          ? this.chests.findWalkableAdjacent(this.player.isoX, this.player.isoY, gridX, gridY)
          : this.findWalkableAdjacent(gridX, gridY);
        if (adjacentTile) {
          const path = this.map.findPath(
            this.player.isoX,
            this.player.isoY,
            adjacentTile.x,
            adjacentTile.y,
            false,
            this.gatePos.y
          );
          if (path) {
            this.pathQueue = path;
            this.isWalkingPath = true;
            this.pendingInteraction = { x: gridX, y: gridY };
            this.executeNextPathStep();
            return;
          }
        }
        window.GameAPI.logAction(
          isChestInteractive ? "No clear path to reach that chest." : "No clear path to reach that character.",
          "system"
        );
        return;
      }
    }

    // Handle standard tile movement (pathfinding over arbitrary distance)
    if (gridX !== this.player.isoX || gridY !== this.player.isoY) {
      if (!this.map.isWalkable(gridX, gridY)) {
        window.GameAPI.logAction("That tile is blocked.", "system");
        return;
      }

      const path = this.map.findPath(
        this.player.isoX,
        this.player.isoY,
        gridX,
        gridY,
        false,
        this.gatePos.y
      );

      if (!path) {
        window.GameAPI.logAction("No clear path to target.", "system");
        return;
      }

      if (path.length === 0) return;

      this.pathQueue = path;
      this.isWalkingPath = true;
      this.executeNextPathStep();
    }
  }

  // Execute next step in the queued path
  private executeNextPathStep() {
    if (this.pathQueue.length === 0) {
      this.isWalkingPath = false;
      this.updateHUDState();

      // Trigger Inter-Realm Portal transition if we arrived at a Portal
      const portal = this.map.getPortalAt(this.player.isoX, this.player.isoY);
      if (portal) {
        this.travelThroughPortal(portal);
        return;
      }

      // Trigger area transition if we arrived at a travel gate
      if (this.pendingTravelGate) {
        const dir = (this.pendingTravelGate as any).direction || 'south';
        this.pendingTravelGate = null;
        this.switchRegionFromGate(dir);
        return;
      }

      // Trigger dialogue/interaction if we were walking to an NPC/object
      if (this.pendingInteraction) {
        const { x, y } = this.pendingInteraction;
        this.pendingInteraction = null;
        const dist = Phaser.Math.Distance.Between(this.player.isoX, this.player.isoY, x, y);
        if (dist <= 1.5) {
          this.triggerInteraction(x, y);
        }
      }
      return;
    }

    const hasMonsters = this.hasActiveMonsters();

    if (hasMonsters && this.player.ap < 2) {
      window.GameAPI.logAction("Out of Action Points (AP). Stance halted.", "system");
      this.pathQueue = [];
      this.isWalkingPath = false;
      this.updateHUDState();
      return;
    }

    // Free Exploration Mode: Keep AP full when no active enemies exist
    if (!hasMonsters) {
      this.player.replenishAP();
    }

    const nextStep = this.pathQueue.shift()!;
    const cost = hasMonsters ? 2 : 0;
    const moved = this.player.move(nextStep.x, nextStep.y, cost, () => {
      this.executeNextPathStep();
    });

    if (moved) {
      this.updateHUDState();
      this.checkAreaGateway();
    } else {
      this.pathQueue = [];
      this.isWalkingPath = false;
      this.updateHUDState();
    }
  }

  private checkAreaGateway() {
    const curRegion = this.map.getCurrentRegionId();
    const px = this.player.isoX;
    const py = this.player.isoY;

    let targetRegion: 'village' | 'forest-edge' | 'deep-forest' | 'forest-temple' | null = null;
    let spawnX = 7;
    let spawnY = 1;

    // Moving South / Down
    if (py >= 14 || (px === 7 && py === 14)) {
      if (curRegion === 'village') {
        targetRegion = 'forest-edge';
        spawnY = 1;
      } else if (curRegion === 'forest-edge') {
        targetRegion = 'deep-forest';
        spawnY = 1;
      } else if (curRegion === 'deep-forest') {
        targetRegion = 'forest-temple';
        spawnY = 1;
      }
    }
    // Moving North / Up
    else if (py <= 0 || (px === 7 && py === 0)) {
      if (curRegion === 'forest-temple') {
        targetRegion = 'deep-forest';
        spawnY = 13;
      } else if (curRegion === 'deep-forest') {
        targetRegion = 'forest-edge';
        spawnY = 13;
      } else if (curRegion === 'forest-edge') {
        targetRegion = 'village';
        spawnY = 13;
      }
    }

    if (targetRegion) {
      this.switchRegion(targetRegion, spawnX, spawnY);
    }
  }

  public switchRegionFromGate(direction: 'south' | 'north') {
    const curRegion = this.map.getCurrentRegionId();
    let targetRegion: 'village' | 'forest-edge' | 'deep-forest' | 'forest-temple' | null = null;
    let spawnY = 1;

    if (direction === 'south') {
      if (curRegion === 'village') targetRegion = 'forest-edge';
      else if (curRegion === 'forest-edge') targetRegion = 'deep-forest';
      else if (curRegion === 'deep-forest') targetRegion = 'forest-temple';
      spawnY = 1;
    } else if (direction === 'north') {
      if (curRegion === 'forest-temple') targetRegion = 'deep-forest';
      else if (curRegion === 'deep-forest') targetRegion = 'forest-edge';
      else if (curRegion === 'forest-edge') targetRegion = 'village';
      spawnY = 13;
    }

    if (targetRegion) {
      this.switchRegion(targetRegion, 7, spawnY);
    } else {
      window.GameAPI.logAction("You have reached the edge of the known map.", "system");
    }
  }

  public travelThroughPortal(portal: RealmPortal) {
    const verb = getPortalTransitionVerb(portal.variant);
    window.GameAPI.logAction(`🌀 ${verb} ${portal.name || portal.targetRealm}...`, 'system');
    this.pathQueue = [];
    this.isWalkingPath = false;

    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.map.loadRealm(portal.targetRealm);
      this.player.setPosition(portal.targetPosition.x, portal.targetPosition.y);
      this.cameras.main.centerOn(this.player.sprite.x, this.player.sprite.y);
      this.map.updateFrustum(this.cameras.main, portal.targetPosition.x, portal.targetPosition.y, true);
      this.cameras.main.fadeIn(250, 0, 0, 0);
      window.GameAPI.logAction(`✨ Arrived in Realm: ${portal.targetRealm.toUpperCase()}`, 'system');
    });
  }

  public switchRegion(regionId: 'village' | 'forest-edge' | 'deep-forest' | 'forest-temple', spawnX: number = 7, spawnY: number = 7) {
    window.GameAPI.logAction(`🏞️ Entering area: ${regionId.toUpperCase()}...`, 'system');
    window.GameAPI.clearDialogue();
    this.pathQueue = [];
    this.isWalkingPath = false;

    // In Mortal Realm mode, region areas are contiguous on the same world map!
    if (this.map.getCurrentRealmId() === 'mortal-realm') {
      const regionCoords: Record<string, { x: number; y: number }> = {
        'village': { x: 17, y: 7 },
        'forest-edge': { x: 17, y: 22 },
        'deep-forest': { x: 17, y: 37 },
        'forest-temple': { x: 17, y: 52 }
      };
      const coords = regionCoords[regionId] || { x: 17, y: 7 };
      spawnX = coords.x;
      spawnY = coords.y;

      this.player.setPosition(spawnX, spawnY);
      this.cameras.main.centerOn(this.player.sprite.x, this.player.sprite.y);
      this.map.updateFrustum(this.cameras.main, spawnX, spawnY, true);

      // Clean up previous monsters' sprites
      this.monsters.forEach(m => {
        if (m.sprite && m.sprite.active) m.sprite.destroy();
      });
      this.monsters = [];
      if (regionId === 'forest-edge') {
        const wolf1 = new Character(this, this.map, 15, 23, "Timber Wolf", 35, 6, 'timber_wolf_hd');
        const wolf2 = new Character(this, this.map, 19, 23, "Feral Wolf", 35, 6, 'timber_wolf_hd');
        this.monsters.push(wolf1, wolf2);
      } else if (regionId === 'deep-forest') {
        const stalker = new Character(this, this.map, 17, 38, "Forest Stalker", 75, 8, 'monster_stalker_hd');
        const wolf = new Character(this, this.map, 20, 40, "Shadow Wolf", 40, 6, 'timber_wolf_hd');
        this.monsters.push(stalker, wolf);
      } else if (regionId === 'forest-temple') {
        const bossStalker = new Character(this, this.map, 17, 50, "Temple Stalker", 100, 8, 'monster_stalker_hd');
        const wolf1 = new Character(this, this.map, 14, 53, "Temple Wolf Alpha", 45, 6, 'timber_wolf_hd');
        const wolf2 = new Character(this, this.map, 20, 53, "Temple Wolf Beta", 45, 6, 'timber_wolf_hd');
        this.monsters.push(bossStalker, wolf1, wolf2);
      }

      if (this.turnManager) {
        this.turnManager = new TurnManager(this.player, this.monsters);
        this.turnManager.registerOnTurnChange((state) => this.handleTurnChange(state));
      }

      // Update active region UI buttons
      document.querySelectorAll('.region-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-region') === regionId);
      });

      this.renderActionMarkers();
      return;
    }

    this.map.loadRegion(regionId);
    this.player.setPosition(spawnX, spawnY);

    // Toggle village NPCs & props visibility
    const isVillage = (regionId === 'village');
    if (this.warden?.sprite?.active) this.warden.sprite.setVisible(isVillage);
    if (this.official?.sprite?.active) this.official.sprite.setVisible(isVillage);
    this.villageNPCs.forEach(npc => {
      if (npc?.sprite?.active) npc.sprite.setVisible(isVillage);
    });
    if (this.shrineSprite?.active) this.shrineSprite.setVisible(isVillage);
    if (this.boardSprite?.active) this.boardSprite.setVisible(isVillage);

    // Center camera and update streaming frustum immediately
    this.cameras.main.centerOn(this.player.sprite.x, this.player.sprite.y);
    this.map.updateFrustum(this.cameras.main, spawnX, spawnY, true);

    // Clean up previous monsters' sprites
    this.monsters.forEach(m => {
      if (m.sprite && m.sprite.active) {
        m.sprite.destroy();
      }
    });
    this.monsters = [];
    if (regionId === 'forest-edge') {
      const wolf1 = new Character(this, this.map, 5, 8, "Timber Wolf", 35, 6, 'timber_wolf_hd');
      const wolf2 = new Character(this, this.map, 9, 8, "Feral Wolf", 35, 6, 'timber_wolf_hd');
      this.monsters.push(wolf1, wolf2);
    } else if (regionId === 'deep-forest') {
      const stalker = new Character(this, this.map, 7, 8, "Forest Stalker", 75, 8, 'monster_stalker_hd');
      const wolf = new Character(this, this.map, 10, 10, "Shadow Wolf", 40, 6, 'timber_wolf_hd');
      this.monsters.push(stalker, wolf);
    } else if (regionId === 'forest-temple') {
      const bossStalker = new Character(this, this.map, 7, 5, "Temple Stalker", 100, 8, 'monster_stalker_hd');
      const wolf1 = new Character(this, this.map, 4, 8, "Temple Wolf Alpha", 45, 6, 'timber_wolf_hd');
      const wolf2 = new Character(this, this.map, 10, 8, "Temple Wolf Beta", 45, 6, 'timber_wolf_hd');
      this.monsters.push(bossStalker, wolf1, wolf2);
    }

    if (this.turnManager) {
      this.turnManager = new TurnManager(this.player, this.monsters);
      this.turnManager.registerOnTurnChange((state) => this.handleTurnChange(state));
    }

    // Update active region UI buttons
    document.querySelectorAll('.region-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-region') === regionId);
    });

    this.renderActionMarkers();
  }

  // Render rounded isometric action badge markers (matching concept art UI) for dialogue and travel locations
  private renderActionMarkers() {
    if (!this.actionMarkerGraphics) return;
    this.actionMarkerGraphics.clear();

    const curRegion = this.map.getCurrentRegionId();
    const markers: Array<{ x: number; y: number; color: number; type: 'dialogue' | 'travel' }> = [];

    if (curRegion === 'village') {
      // Dialogue Action Triggers in Village
      markers.push({ x: this.shrinePos.x, y: this.shrinePos.y, color: 0x06b6d4, type: 'dialogue' });
      markers.push({ x: this.wardenPos.x, y: this.wardenPos.y, color: 0xeab308, type: 'dialogue' });
      markers.push({ x: this.officialPos.x, y: this.officialPos.y, color: 0x38bdf8, type: 'dialogue' });
      markers.push({ x: 2, y: 3, color: 0xf97316, type: 'dialogue' });  // Blacksmith
      markers.push({ x: 10, y: 4, color: 0x10b981, type: 'dialogue' }); // Craftsman
      markers.push({ x: 4, y: 10, color: 0xa855f7, type: 'dialogue' }); // Seamstress
      markers.push({ x: 7, y: 2, color: 0x3b82f6, type: 'dialogue' });  // Priest

      // Travel Location (South Gate to Forest Edge)
      markers.push({ x: 7, y: 14, color: 0xf59e0b, type: 'travel' });
    } else {
      // Travel Locations (North Gate 7,0 and South Gate 7,14)
      markers.push({ x: 7, y: 0, color: 0xf59e0b, type: 'travel' });
      markers.push({ x: 7, y: 14, color: 0xf59e0b, type: 'travel' });
    }

    markers.forEach(m => {
      const screenPos = this.map.gridToScreen(m.x, m.y);
      const isTravel = m.type === 'travel';

      this.actionMarkerGraphics.lineStyle(2, m.color, 0.9);
      this.actionMarkerGraphics.fillStyle(m.color, 0.35);

      const badgePoly = this.map.getProjection().getActionMarkerPolygon(screenPos.x, screenPos.y, isTravel);
      GridMap.strokeAndFillPolygon(this.actionMarkerGraphics, badgePoly, true, true);

      // Inner glowing dot
      this.actionMarkerGraphics.fillStyle(0xffffff, 0.95);
      this.actionMarkerGraphics.fillCircle(screenPos.x, screenPos.y, isTravel ? 4 : 3);
    });
  }

  // Find a walkable adjacent tile to interact from
  private findWalkableAdjacent(tx: number, ty: number): { x: number, y: number } | null {
    const neighbors = [
      { x: tx, y: ty - 1 },
      { x: tx + 1, y: ty },
      { x: tx, y: ty + 1 },
      { x: tx - 1, y: ty }
    ];
    for (const n of neighbors) {
      if (this.map.isWalkable(n.x, n.y)) {
        return n;
      }
    }
    return null;
  }

  // Helper to trigger interaction overlay dialogues or shared chest searches
  private triggerInteraction(gridX: number, gridY: number) {
    if (this.chests.isChestAt(gridX, gridY)) {
      this.player.faceTowards(gridX, gridY);
      this.chests.searchAt(gridX, gridY);
      return;
    }

    if (gridX === this.shrinePos.x && gridY === this.shrinePos.y) {
      this.player.faceTowards(this.shrinePos.x, this.shrinePos.y);
      this.dialogueSystem.startShrineConversation(() => this.updateQuestGate());
    } else if (gridX === this.wardenPos.x && gridY === this.wardenPos.y) {
      this.player.faceTowards(this.wardenPos.x, this.wardenPos.y);
      this.warden.faceTowards(this.player.isoX, this.player.isoY);
      this.dialogueSystem.startWardenConversation(() => this.updateQuestGate());
    } else if (gridX === this.boardPos.x && gridY === this.boardPos.y) {
      this.player.faceTowards(this.boardPos.x, this.boardPos.y);
      this.dialogueSystem.startWardenConversation(() => this.updateQuestGate());
    } else if (gridX === this.officialPos.x && gridY === this.officialPos.y) {
      this.player.faceTowards(this.officialPos.x, this.officialPos.y);
      this.official.faceTowards(this.player.isoX, this.player.isoY);
      this.dialogueSystem.startOfficialConversation();
    } else if (gridX === 2 && gridY === 3) {
      this.player.faceTowards(2, 3);
      this.dialogueSystem.startBlacksmithConversation();
    } else if (gridX === 10 && gridY === 4) {
      this.player.faceTowards(10, 4);
      this.dialogueSystem.startCraftsmanConversation();
    } else if (gridX === 4 && gridY === 10) {
      this.player.faceTowards(4, 10);
      this.dialogueSystem.startSeamstressConversation();
    } else if (gridX === 7 && gridY === 2) {
      this.player.faceTowards(7, 2);
      this.dialogueSystem.startPriestConversation();
    }
  }

  // Update forest boundary gate lock state based on dialog decisions
  private updateQuestGate() {
    if (this.dialogueSystem.wardenQuestAccepted && this.gateLocked) {
      this.gateLocked = false;
      window.GameAPI.logAction("🚪 The Forest Gate is UNLOCKED. You can now pass into the overgrown ruins.", "deity");
    }
    
    // Check if monster died and player needs to report
    const activeMonsters = this.monsters.filter(m => m.hp > 0);
    if (activeMonsters.length === 0 && this.dialogueSystem.wardenQuestAccepted && !this.dialogueSystem.wardenQuestCompleted) {
      this.dialogueSystem.wardenKillsCount = 1;
    }
  }

  // Bind HTML buttons to Game Scene methods
  private bindHUDButtons() {
    const btnAim = document.getElementById('btn-aim');
    const btnDraw = document.getElementById('btn-draw');
    const btnRelease = document.getElementById('btn-release');
    const btnEndTurn = document.getElementById('btn-end-turn');

    if (btnAim) {
      btnAim.onclick = () => {
        if (this.turnManager.getCurrentState() !== 'PLAYER') return;
        this.isAimingMode = true;
        window.GameAPI.logAction("Aiming mode active. Select a target on the map.", "system");
        this.updateHUDState();
      };
    }

    if (btnDraw) {
      btnDraw.onclick = () => {
        if (this.turnManager.getCurrentState() !== 'PLAYER') return;
        const drew = this.player.drawBow(3);
        if (drew) this.updateHUDState();
      };
    }

    if (btnRelease) {
      btnRelease.onclick = () => {
        if (this.turnManager.getCurrentState() !== 'PLAYER') return;
        
        const released = this.player.releaseArrow(3);
        if (released) {
          // If the crawler died, trigger updates
          this.time.delayedCall(500, () => {
            this.turnManager.clearDeadMonsters();
            this.updateQuestGate();
            this.updateHUDState();
          });
        }
      };
    }

    if (btnEndTurn) {
      btnEndTurn.onclick = () => {
        if (this.turnManager.getCurrentState() !== 'PLAYER') return;
        this.turnManager.endPlayerTurn();
      };
    }
  }

  // Check if any active monsters remain in the current area
  private hasActiveMonsters(): boolean {
    return this.monsters.some(m => m.hp > 0 && m.sprite && m.sprite.active);
  }

  // Update states, disable buttons based on AP/Turns
  private updateHUDState() {
    const hasMonsters = this.hasActiveMonsters();

    // In free exploration mode (no active enemies), keep AP full
    if (!hasMonsters) {
      this.player.replenishAP();
    }

    const isPlayerTurn = (this.turnManager.getCurrentState() === 'PLAYER' || !hasMonsters) && this.player.hp > 0 && !this.isWalkingPath;
    
    // Sync AP display in overlay
    const apCurrent = document.getElementById('ap-current');
    const apMax = document.getElementById('ap-max');
    if (apCurrent) apCurrent.innerText = this.player.ap.toString();
    if (apMax) apMax.innerText = this.player.maxAp.toString();

    // Sync Tension display
    const tensionWrapper = document.getElementById('tension-wrapper');
    const tensionCurrent = document.getElementById('tension-current');
    if (tensionWrapper && tensionCurrent) {
      if (this.player.isAiming) {
        tensionWrapper.style.display = 'block';
        tensionCurrent.innerText = this.player.drawTension.toString();
      } else {
        tensionWrapper.style.display = 'none';
      }
    }

    // Enable/Disable buttons
    const btnAim = document.getElementById('btn-aim') as HTMLButtonElement | null;
    const btnDraw = document.getElementById('btn-draw') as HTMLButtonElement | null;
    const btnRelease = document.getElementById('btn-release') as HTMLButtonElement | null;
    const btnEndTurn = document.getElementById('btn-end-turn') as HTMLButtonElement | null;

    if (btnAim) {
      btnAim.disabled = !isPlayerTurn || this.player.ap < 2 || this.player.isAiming || this.isAimingMode;
    }
    if (btnDraw) {
      btnDraw.disabled = !isPlayerTurn || this.player.ap < 3 || !this.player.isAiming;
    }
    if (btnRelease) {
      btnRelease.disabled = !isPlayerTurn || this.player.ap < 3 || !this.player.isAiming || this.player.drawTension === 0;
    }
    if (btnEndTurn) {
      if (!hasMonsters) {
        btnEndTurn.style.display = 'none';
      } else {
        btnEndTurn.style.display = 'inline-block';
        btnEndTurn.disabled = !isPlayerTurn;
      }
    }
  }

  private handleTurnChange(_state: string) {
    this.isAimingMode = false;
    this.updateHUDState();
  }

  // Draw visual pointer/line to archery target
  private drawTargetIndicator() {
    this.targetIndicator.clear();
    
    if (this.player.isAiming && this.player.aimTarget && this.player.aimTarget.hp > 0) {
      const pScreen = this.map.gridToScreen(this.player.isoX, this.player.isoY);
      const tScreen = this.map.gridToScreen(this.player.aimTarget.isoX, this.player.aimTarget.isoY);

      // Draw dashed red indicator line
      this.targetIndicator.lineStyle(2, 0xef4444, 0.6);
      this.targetIndicator.beginPath();
      this.targetIndicator.moveTo(pScreen.x, pScreen.y - 12);
      this.targetIndicator.lineTo(tScreen.x, tScreen.y - 12);
      this.targetIndicator.strokePath();

      // Draw red circle overlay on target
      this.targetIndicator.lineStyle(1.5, 0xef4444, 0.9);
      this.targetIndicator.strokeCircle(tScreen.x, tScreen.y - 12, 16);
      
      // Aim info text above player
      this.targetIndicator.fillStyle(0xef4444, 0.9);
    }
  }
}
