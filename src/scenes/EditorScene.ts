import Phaser from 'phaser';
import { IsometricMap, MapData } from '../engine/IsometricMap';

export type EditorTool = 'paint' | 'fill' | 'erase' | 'entity' | 'select';
export type EntityType = 'PLAYER_SPAWN' | 'MONSTER_SPAWN' | 'SHRINE' | 'CHEST' | 'TORCH';

export class EditorScene extends Phaser.Scene {
  private map!: IsometricMap;
  private currentTool: EditorTool = 'paint';
  private currentTileId: number = 0;
  private currentEntityType: EntityType = 'PLAYER_SPAWN';

  // Graphics overlays
  private hoverGraphics!: Phaser.GameObjects.Graphics;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private entityContainer!: Phaser.GameObjects.Container;
  private entityIcons: Map<string, Phaser.GameObjects.Container> = new Map();

  private isGridVisible: boolean = true;
  private isMouseDown: boolean = false;
  private selectedGridPos: { x: number; y: number } | null = null;

  constructor() {
    super('EditorScene');
  }

  public init(data?: { mapData?: MapData }) {
    if (data && data.mapData) {
      this.registry.set('pendingMapDataData', data.mapData);
    }
  }

  public create() {
    // 0. Register API bridge for DOM Inspector UI immediately
    this.setupEditorAPIBridge();

    // 1. Create Isometric Map (15x15 default)
    this.map = new IsometricMap(this, 15, 15);
    
    // Check if initial map data was passed
    const pendingData = this.registry.get('pendingMapDataData');
    if (pendingData) {
      this.map.loadMapData(pendingData);
      this.registry.remove('pendingMapDataData');
    } else {
      this.map.renderMap();
    }

    // 2. Setup Graphics Overlays
    this.gridGraphics = this.add.graphics();
    this.hoverGraphics = this.add.graphics();
    this.entityContainer = this.add.container(0, 0);

    this.gridGraphics.setDepth(9998);
    this.hoverGraphics.setDepth(9999);
    this.entityContainer.setDepth(10000);

    // Default entity spawns if none exist
    if (this.map.getEntities().length === 0) {
      this.map.addEntity({ id: 'player_spawn_1', type: 'PLAYER_SPAWN', x: 2, y: 2, name: 'Player Start' });
      this.map.addEntity({ id: 'shrine_1', type: 'SHRINE', x: 5, y: 5, name: 'Ancient Shrine' });
      this.map.addEntity({ id: 'monster_spawn_1', type: 'MONSTER_SPAWN', x: 10, y: 10, name: 'Forest Beast' });
    }

    this.renderGridLines();
    this.renderEntityMarkers();

    // 3. Setup Camera Controls & Dragging
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) return;
      console.log(`👉 [EditorScene] pointerdown: screen(${Math.round(pointer.x)}, ${Math.round(pointer.y)}) world(${Math.round(pointer.worldX)}, ${Math.round(pointer.worldY)})`);
      this.isMouseDown = true;
      this.handlePointerAction(pointer);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.updateHoverHighlight(pointer);
      if (this.isMouseDown && (this.currentTool === 'paint' || this.currentTool === 'erase')) {
        this.handlePointerAction(pointer);
      }
    });

    this.input.on('pointerup', () => {
      this.isMouseDown = false;
    });

    // Zoom controls
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: any, _deltaX: number, deltaY: number) => {
      const zoom = this.cameras.main.zoom;
      if (deltaY > 0) {
        this.cameras.main.setZoom(Math.max(0.5, zoom - 0.1));
      } else if (deltaY < 0) {
        this.cameras.main.setZoom(Math.min(2.0, zoom + 0.1));
      }
    });

    // Camera pan with middle mouse or drag
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.middleButtonDown() || (pointer.rightButtonDown() && pointer.isDown)) {
        this.cameras.main.scrollX -= (pointer.x - pointer.prevPosition.x) / this.cameras.main.zoom;
        this.cameras.main.scrollY -= (pointer.y - pointer.prevPosition.y) / this.cameras.main.zoom;
      }
    });

    // 4. Register API bridge for DOM Inspector UI
    this.setupEditorAPIBridge();

    // Notify UI that scene is ready
    if (window.EditorAPI && window.EditorAPI.onSceneReady) {
      window.EditorAPI.onSceneReady(this);
    }

    if (window.GameAPI) {
      window.GameAPI.logAction('Isometric Map Editor initialized. Drag camera with Middle-Click or WASD.', 'system');
    }
  }

  public update() {
    // Keyboard camera navigation (WASD)
    const cam = this.cameras.main;
    const speed = 8 / cam.zoom;
    const keys = this.input.keyboard?.addKeys('W,A,S,D') as any;

    if (keys?.W?.isDown) cam.scrollY -= speed;
    if (keys?.S?.isDown) cam.scrollY += speed;
    if (keys?.A?.isDown) cam.scrollX -= speed;
    if (keys?.D?.isDown) cam.scrollX += speed;
  }

  private hoverText!: Phaser.GameObjects.Text;

  // --- MOUSE ACTION HANDLERS ---

  private handlePointerAction(pointer: Phaser.Input.Pointer) {
    if (!this.sys.settings.active || !this.sys.settings.visible) return;
    const gridPos = this.map.screenToGrid(pointer.worldX, pointer.worldY);
    console.log(`🎯 [EditorScene] handlePointerAction: gridPos[${gridPos.x}, ${gridPos.y}] | tool: '${this.currentTool}' | tileId: ${this.currentTileId}`);

    if (!this.map.isValidGridPos(gridPos.x, gridPos.y)) {
      if (window.GameAPI) {
        window.GameAPI.logAction(`⚠️ Clicked outside grid bounds [${gridPos.x}, ${gridPos.y}]`, 'system');
      }
      return;
    }

    this.selectedGridPos = { x: gridPos.x, y: gridPos.y };

    if (this.currentTool === 'paint') {
      const tileMeta = this.map.getCustomMetadata(this.currentTileId);
      const name = tileMeta ? tileMeta.name : `Tile ${this.currentTileId}`;
      this.map.setTileId(gridPos.x, gridPos.y, this.currentTileId);
      if (window.GameAPI) {
        window.GameAPI.logAction(`🖌️ [Paint] Applied '${name}' (ID: ${this.currentTileId}) at Tile [${gridPos.x}, ${gridPos.y}]`, 'action');
      }
    } else if (this.currentTool === 'fill') {
      this.floodFill(gridPos.x, gridPos.y, this.currentTileId);
      if (window.GameAPI) {
        window.GameAPI.logAction(`🪣 [Fill] Area filled starting from Tile [${gridPos.x}, ${gridPos.y}]`, 'action');
      }
    } else if (this.currentTool === 'erase') {
      this.map.setTileId(gridPos.x, gridPos.y, 0); // Ground grass default
      this.map.removeEntity(gridPos.x, gridPos.y);
      this.renderEntityMarkers();
      if (window.GameAPI) {
        window.GameAPI.logAction(`🧹 [Erase] Cleared Tile [${gridPos.x}, ${gridPos.y}]`, 'action');
      }
    } else if (this.currentTool === 'entity') {
      const entityId = `${this.currentEntityType.toLowerCase()}_${Date.now().toString().slice(-4)}`;
      this.map.addEntity({
        id: entityId,
        type: this.currentEntityType,
        x: gridPos.x,
        y: gridPos.y,
        name: `${this.currentEntityType} (${gridPos.x}, ${gridPos.y})`
      });
      this.renderEntityMarkers();
      if (window.GameAPI) {
        window.GameAPI.logAction(`📍 [Entity] Placed '${this.currentEntityType}' marker at Tile [${gridPos.x}, ${gridPos.y}]`, 'deity');
      }
    } else if (this.currentTool === 'select') {
      const tile = this.map.getTile(gridPos.x, gridPos.y);
      if (window.GameAPI) {
        window.GameAPI.logAction(`🔍 [Inspect] Selected Tile [${gridPos.x}, ${gridPos.y}] (${tile ? tile.name : 'Unknown'})`, 'action');
      }
    }

    this.notifyInspectorUpdate();
  }

  private updateHoverHighlight(pointer: Phaser.Input.Pointer) {
    this.hoverGraphics.clear();
    const gridPos = this.map.screenToGrid(pointer.worldX, pointer.worldY);

    if (!this.map.isValidGridPos(gridPos.x, gridPos.y)) {
      if (this.hoverText) this.hoverText.setVisible(false);
      return;
    }

    const tile = this.map.getTile(gridPos.x, gridPos.y);
    const tileName = tile ? tile.name : 'Unknown';
    const screenPos = this.map.gridToScreen(gridPos.x, gridPos.y);
    const tw = 64 / 2;
    const th = 32 / 2;

    // Draw isometric diamond shape over hover grid
    this.hoverGraphics.lineStyle(2.5, 0x38bdf8, 1.0);
    this.hoverGraphics.fillStyle(0x38bdf8, 0.3);

    this.hoverGraphics.beginPath();
    this.hoverGraphics.moveTo(screenPos.x, screenPos.y - th);
    this.hoverGraphics.lineTo(screenPos.x + tw, screenPos.y);
    this.hoverGraphics.lineTo(screenPos.x, screenPos.y + th);
    this.hoverGraphics.lineTo(screenPos.x - tw, screenPos.y);
    this.hoverGraphics.closePath();
    this.hoverGraphics.fillPath();
    this.hoverGraphics.strokePath();

    if (!this.hoverText) {
      this.hoverText = this.add.text(0, 0, '', {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '11px',
        color: '#38bdf8',
        backgroundColor: '#0f172a',
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5, 1.7).setDepth(10001);
    }

    this.hoverText.setPosition(screenPos.x, screenPos.y - th);
    this.hoverText.setText(`[${gridPos.x}, ${gridPos.y}] ${tileName}`);
    this.hoverText.setVisible(true);
  }

  private floodFill(startX: number, startY: number, targetTileId: number) {
    const originalTileId = this.map.getTile(startX, startY)?.id;
    if (originalTileId === undefined || originalTileId === targetTileId) return;

    const queue: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const { x, y } = queue.shift()!;
      const key = `${x},${y}`;

      if (visited.has(key)) continue;
      visited.add(key);

      const current = this.map.getTile(x, y);
      if (current && current.id === originalTileId) {
        this.map.setTileId(x, y, targetTileId);

        if (x + 1 < this.map.getWidth()) queue.push({ x: x + 1, y });
        if (x - 1 >= 0) queue.push({ x: x - 1, y });
        if (y + 1 < this.map.getHeight()) queue.push({ x, y: y + 1 });
        if (y - 1 >= 0) queue.push({ x, y: y - 1 });
      }
    }
  }

  // --- OVERLAY RENDERING ---

  public renderGridLines() {
    this.gridGraphics.clear();
    if (!this.isGridVisible) return;

    this.gridGraphics.lineStyle(1, 0x334155, 0.4);
    const tw = 64 / 2;
    const th = 32 / 2;

    for (let y = 0; y < this.map.getHeight(); y++) {
      for (let x = 0; x < this.map.getWidth(); x++) {
        const pos = this.map.gridToScreen(x, y);

        this.gridGraphics.beginPath();
        this.gridGraphics.moveTo(pos.x, pos.y - th);
        this.gridGraphics.lineTo(pos.x + tw, pos.y);
        this.gridGraphics.lineTo(pos.x, pos.y + th);
        this.gridGraphics.lineTo(pos.x - tw, pos.y);
        this.gridGraphics.closePath();
        this.gridGraphics.strokePath();
      }
    }
  }

  private renderEntityMarkers() {
    this.entityContainer.removeAll(true);
    this.entityIcons.clear();

    const entities = this.map.getEntities();
    entities.forEach(ent => {
      const pos = this.map.gridToScreen(ent.x, ent.y);
      const iconContainer = this.add.container(pos.x, pos.y);

      let color = 0x38bdf8;
      let label = 'E';

      switch (ent.type) {
        case 'PLAYER_SPAWN':
          color = 0x10b981; // Green
          label = 'P';
          break;
        case 'MONSTER_SPAWN':
          color = 0xef4444; // Red
          label = 'M';
          break;
        case 'SHRINE':
          color = 0xa855f7; // Purple
          label = 'S';
          break;
        case 'TORCH':
          color = 0xf59e0b; // Amber
          label = 'T';
          break;
        case 'CHEST':
          color = 0xeab308; // Yellow
          label = 'C';
          break;
      }

      // Circle Marker
      const circle = this.add.circle(0, -10, 14, color, 0.8);
      circle.setStrokeStyle(2, 0xffffff);

      // Text Icon
      const text = this.add.text(0, -10, label, {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '14px',
        color: '#ffffff',
        fontStyle: 'bold'
      }).setOrigin(0.5);

      iconContainer.add([circle, text]);
      iconContainer.setDepth((ent.x + ent.y) * 10 + 5);
      this.entityContainer.add(iconContainer);
      this.entityIcons.set(ent.id, iconContainer);
    });
  }

  // --- API & PUBLIC CONTROL METHODS ---

  public setTool(tool: EditorTool) {
    this.currentTool = tool;
  }

  public setTileId(tileId: number) {
    this.currentTileId = tileId;
  }

  public setEntityType(type: EntityType) {
    this.currentEntityType = type;
  }

  public toggleGrid(visible?: boolean) {
    this.isGridVisible = visible !== undefined ? visible : !this.isGridVisible;
    this.renderGridLines();
  }

  public getMap(): IsometricMap {
    return this.map;
  }

  public getSelectedGridPos() {
    return this.selectedGridPos;
  }

  public clearMap() {
    this.map.clearMap(0);
    this.renderEntityMarkers();
    this.notifyInspectorUpdate();
  }

  public exportMapData(): MapData {
    return this.map.exportMapData();
  }

  public loadMapData(mapData: MapData) {
    this.map.loadMapData(mapData);
    this.renderGridLines();
    this.renderEntityMarkers();
    this.notifyInspectorUpdate();
  }

  public exportMapJSONFile() {
    const mapData = this.exportMapData();
    const str = JSON.stringify(mapData, null, 2);
    const blob = new Blob([str], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mapData.name || 'custom_map'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (window.GameAPI) {
      window.GameAPI.logAction(`💾 Exported map JSON (${mapData.gridWidth}x${mapData.gridHeight}, ${mapData.entities.length} entities)`, 'system');
    }
  }

  public importMapJSONFile(jsonStr: string) {
    try {
      const mapData = JSON.parse(jsonStr) as MapData;
      this.loadMapData(mapData);
      if (window.GameAPI) {
        window.GameAPI.logAction(`📂 Loaded map '${mapData.name}' successfully.`, 'system');
      }
    } catch (e: any) {
      alert('Failed to parse map JSON: ' + e.message);
    }
  }

  private notifyInspectorUpdate() {
    if (window.EditorAPI && window.EditorAPI.onInspectorUpdate) {
      const pos = this.selectedGridPos || { x: 0, y: 0 };
      const tile = this.map.getTile(pos.x, pos.y);
      const entity = this.map.getEntities().find(e => e.x === pos.x && e.y === pos.y);
      window.EditorAPI.onInspectorUpdate({
        x: pos.x,
        y: pos.y,
        tile,
        entity,
        entitiesCount: this.map.getEntities().length
      });
    }
  }

  private setupEditorAPIBridge() {
    if (!window.EditorAPI) {
      window.EditorAPI = {} as any;
    }
    window.EditorAPI.scene = this;
    window.EditorAPI.setTool = (t) => this.setTool(t);
    window.EditorAPI.setTileId = (id) => this.setTileId(id);
    window.EditorAPI.setEntityType = (type) => this.setEntityType(type);
    window.EditorAPI.toggleGrid = (vis) => this.toggleGrid(vis);
    window.EditorAPI.clearMap = () => this.clearMap();
    window.EditorAPI.exportMapJSON = () => this.exportMapJSONFile();
    window.EditorAPI.importMapJSON = (jsonStr: string) => this.importMapJSONFile(jsonStr);
    window.EditorAPI.updateTileMetadata = (tileId, partial) => {
      this.map.updateTileMetadata(tileId, partial);
      this.map.renderMap();
      this.renderEntityMarkers();
    };
    window.EditorAPI.testMapInGame = () => {
      const mapData = this.exportMapData();
      this.scene.start('GameScene', { customMapData: mapData });
      if (window.EditorAPI && window.EditorAPI.onModeChange) {
        window.EditorAPI.onModeChange('play');
      }
    };
  }
}
