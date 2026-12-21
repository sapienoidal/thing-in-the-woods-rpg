import { GridMap } from '../../../shared/engine';
import { TILE_METADATA } from '../config/tiles';
import { Character } from './Character';

export type AlignmentMode = 'tiles' | 'characters';

export interface FrameCropData {
  boxShiftX: number;
  boxShiftY: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  nudgeX: number;
  nudgeY: number;
}

export class TileAlignmentTool {
  public static readonly ACTION_FRAMES: Record<string, { name: string; frames: number[] }> = {
    'idle':    { name: 'Idle (8 Dirs)', frames: [64, 65, 66, 67, 68, 69, 70, 71] },
    'walk_se': { name: 'Walk SE', frames: [24, 25, 26, 27, 28, 29, 30, 31] },
    'walk_sw': { name: 'Walk SW', frames: [56, 57, 58, 59, 60, 61, 62, 63] },
    'walk_s':  { name: 'Walk S', frames: [8, 9, 10, 11, 12, 13, 14, 15] },
    'walk_ne': { name: 'Walk NE', frames: [16, 17, 18, 19, 20, 21, 22, 23] },
    'walk_nw': { name: 'Walk NW', frames: [48, 49, 50, 51, 52, 53, 54, 55] },
    'walk_n':  { name: 'Walk N', frames: [0, 1, 2, 3, 4, 5, 6, 7] },
    'walk_e':  { name: 'Walk E', frames: [32, 33, 34, 35, 36, 37, 38, 39] },
    'walk_w':  { name: 'Walk W', frames: [40, 41, 42, 43, 44, 45, 46, 47] },
    'bow_aim': { name: 'Bow Aim & Shoot', frames: [96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111] },
    'manual':  { name: 'Manual Frame', frames: [] }
  };

  private activeMode: AlignmentMode = 'tiles';
  private activeTileId: number = 5; // Default to cobblestone_road
  private activeCharKey: string = 'player'; // Default to player
  private activeCharFrame: number = 67; // Default to SE Idle
  private activeCharAction: string = 'idle';
  private frameCrops: Record<number, FrameCropData> = {};
  private isAnimationPlaying: boolean = false;
  private animIntervalId: any = null;
  private isGuideActive: boolean = true;
  private isOpen: boolean = false;
  private previewZoom: number = 1.5;
  private previewEnv: 'grass' | 'cobble' | 'ruin' | 'wall_row' | 'solo' = 'grass';
  private keydownHandler?: (e: KeyboardEvent) => void;

  constructor() {
    this.loadSavedFrameCrops();
    this.initUI();
    this.bindEvents();
  }

  private loadSavedFrameCrops() {
    this.frameCrops = { ...(Character.DEFAULT_FRAME_CROPS as any) };
    try {
      const saved = localStorage.getItem('RPG_FRAME_CROPS');
      if (saved) {
        this.frameCrops = { ...this.frameCrops, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load saved frame crops', e);
    }
  }

  private saveFrameCrops() {
    try {
      localStorage.setItem('RPG_FRAME_CROPS', JSON.stringify(this.frameCrops));
    } catch (e) {}
  }

  public getFrameCrop(frameIndex: number): FrameCropData {
    return this.frameCrops[frameIndex] || { boxShiftX: 0, boxShiftY: 0, top: 0, bottom: 0, left: 0, right: 0, nudgeX: 0, nudgeY: 0 };
  }

  private getActiveMap(): GridMap | null {
    if (!window.game) return null;
    const sceneManager = window.game.scene;
    const gameScene = sceneManager.getScene('GameScene') as any;
    const editorScene = sceneManager.getScene('EditorScene') as any;

    if (editorScene && editorScene.scene.isActive() && typeof editorScene.getMap === 'function') {
      return editorScene.getMap();
    }
    if (gameScene && gameScene.scene.isActive() && typeof gameScene.getMap === 'function') {
      return gameScene.getMap();
    }
    return null;
  }

  public open() {
    const dialog = document.getElementById('tile-alignment-dialog') as HTMLDialogElement | null;
    const panel = document.getElementById('tile-alignment-panel') as HTMLElement | null;
    if (panel) panel.style.display = 'flex';
    if (dialog) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
    this.isOpen = true;
    this.syncFromActiveTarget();
    this.drawLivePreview();
  }

  public close() {
    this.stopAnimationPlayback();
    const dialog = document.getElementById('tile-alignment-dialog') as HTMLDialogElement | null;
    const panel = document.getElementById('tile-alignment-panel') as HTMLElement | null;
    if (panel) panel.style.display = 'none';
    if (dialog) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
    this.isOpen = false;
    const map = this.getActiveMap();
    if (map) {
      map.renderAlignmentGuide(null);
    }
  }

  public toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  public setMode(mode: AlignmentMode) {
    this.activeMode = mode;
    const tabTiles = document.getElementById('align-tab-tiles');
    const tabChars = document.getElementById('align-tab-chars');
    const tileSelectRow = document.getElementById('align-tile-select-row');
    const charSelectRow = document.getElementById('align-char-select-row');
    const charAnimRow = document.getElementById('align-char-anim-row');
    const charCropSection = document.getElementById('align-char-crop-section');
    const footprintPill = document.getElementById('align-pill-footprint');
    const labelSize = document.getElementById('align-label-control-size');

    if (mode === 'tiles') {
      this.stopAnimationPlayback();
      tabTiles?.classList.add('active');
      tabChars?.classList.remove('active');
      if (tileSelectRow) tileSelectRow.style.display = 'flex';
      if (charSelectRow) charSelectRow.style.display = 'none';
      if (charAnimRow) charAnimRow.style.display = 'none';
      if (charCropSection) charCropSection.style.display = 'none';
      if (footprintPill) footprintPill.style.display = 'flex';
      if (labelSize) labelSize.textContent = 'Target Width (Size in px):';
    } else {
      tabChars?.classList.add('active');
      tabTiles?.classList.remove('active');
      if (tileSelectRow) tileSelectRow.style.display = 'none';
      if (charSelectRow) charSelectRow.style.display = 'flex';
      if (charAnimRow) charAnimRow.style.display = 'flex';
      if (charCropSection) charCropSection.style.display = 'block';
      if (footprintPill) footprintPill.style.display = 'none';
      if (labelSize) labelSize.textContent = 'Character Height (Size in px):';
    }

    this.syncFromActiveTarget();
    this.syncFrameCropUI();
    this.drawLivePreview();
  }

  public syncFrameCropUI() {
    const crop = this.getFrameCrop(this.activeCharFrame);
    const label = document.getElementById('align-crop-frame-label');
    if (label) label.textContent = this.activeCharFrame.toString();

    const inShiftY = document.getElementById('align-box-shift-y') as HTMLInputElement | null;
    const inShiftX = document.getElementById('align-box-shift-x') as HTMLInputElement | null;
    const inTop = document.getElementById('align-crop-top') as HTMLInputElement | null;
    const inBot = document.getElementById('align-crop-bottom') as HTMLInputElement | null;
    const inLeft = document.getElementById('align-crop-left') as HTMLInputElement | null;
    const inRight = document.getElementById('align-crop-right') as HTMLInputElement | null;
    const inNudgeX = document.getElementById('align-nudge-px-x') as HTMLInputElement | null;
    const inNudgeY = document.getElementById('align-nudge-px-y') as HTMLInputElement | null;

    if (inShiftY) inShiftY.value = (crop.boxShiftY || 0).toString();
    if (inShiftX) inShiftX.value = (crop.boxShiftX || 0).toString();
    if (inTop) inTop.value = (crop.top || 0).toString();
    if (inBot) inBot.value = (crop.bottom || 0).toString();
    if (inLeft) inLeft.value = (crop.left || 0).toString();
    if (inRight) inRight.value = (crop.right || 0).toString();
    if (inNudgeX) inNudgeX.value = (crop.nudgeX || 0).toString();
    if (inNudgeY) inNudgeY.value = (crop.nudgeY || 0).toString();
  }

  public toggleAnimationPlayback() {
    if (this.isAnimationPlaying) {
      this.stopAnimationPlayback();
    } else {
      this.startAnimationPlayback();
    }
  }

  public startAnimationPlayback() {
    this.isAnimationPlaying = true;
    const playBtn = document.getElementById('align-play-anim-btn');
    if (playBtn) {
      playBtn.textContent = '⏸ Pause';
      playBtn.classList.add('playing');
    }

    const actionInfo = TileAlignmentTool.ACTION_FRAMES[this.activeCharAction] || TileAlignmentTool.ACTION_FRAMES['idle'];
    const frames = actionInfo.frames.length > 0 ? actionInfo.frames : [this.activeCharFrame];
    let frameIdx = 0;

    clearInterval(this.animIntervalId);
    this.animIntervalId = setInterval(() => {
      if (!this.isOpen || this.activeMode !== 'characters') {
        this.stopAnimationPlayback();
        return;
      }
      this.activeCharFrame = frames[frameIdx % frames.length];
      frameIdx++;
      
      const frameInput = document.getElementById('align-char-frame-num') as HTMLInputElement | null;
      if (frameInput) frameInput.value = this.activeCharFrame.toString();
      
      const infoFrame = document.getElementById('align-info-frame');
      if (infoFrame) infoFrame.textContent = `Frame ${this.activeCharFrame}`;

      this.syncFrameCropUI();
      this.drawLivePreview();
    }, 125);
  }

  public stopAnimationPlayback() {
    this.isAnimationPlaying = false;
    clearInterval(this.animIntervalId);
    this.animIntervalId = null;
    const playBtn = document.getElementById('align-play-anim-btn');
    if (playBtn) {
      playBtn.textContent = '▶ Play Loop';
      playBtn.classList.remove('playing');
    }
  }

  public setCharFrame(frameNum: number) {
    this.activeCharFrame = Math.max(0, Math.min(127, frameNum));
    const frameInput = document.getElementById('align-char-frame-num') as HTMLInputElement | null;
    if (frameInput) frameInput.value = this.activeCharFrame.toString();

    const infoFrame = document.getElementById('align-info-frame');
    if (infoFrame) infoFrame.textContent = `Frame ${this.activeCharFrame}`;

    this.syncFrameCropUI();
    this.drawLivePreview();
  }

  public setCharAction(actionKey: string) {
    this.activeCharAction = actionKey;
    const actionInfo = TileAlignmentTool.ACTION_FRAMES[actionKey];
    if (actionInfo && actionInfo.frames.length > 0) {
      this.setCharFrame(actionInfo.frames[0]);
    }
    if (this.isAnimationPlaying) {
      this.startAnimationPlayback();
    }
  }

  public selectTile(tileId: number) {
    this.activeTileId = tileId;
    const select = document.getElementById('align-tile-select') as HTMLSelectElement | null;
    if (select) select.value = tileId.toString();
    this.syncFromActiveTarget();
    this.drawLivePreview();
  }

  public selectCharacter(charKey: string) {
    this.activeCharKey = charKey;
    const select = document.getElementById('align-char-select') as HTMLSelectElement | null;
    if (select) select.value = charKey;
    this.syncFromActiveTarget();
    this.drawLivePreview();
  }

  private initUI() {
    const select = document.getElementById('align-tile-select') as HTMLSelectElement | null;
    if (select) {
      select.innerHTML = '';
      Object.entries(TILE_METADATA).forEach(([idStr, meta]) => {
        const id = Number(idStr);
        const opt = document.createElement('option');
        opt.value = id.toString();
        const isObj = [1, 2, 3, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].includes(id);
        const fp = [18, 19, 17].includes(id) ? ' (2x2)' : ([20, 10].includes(id) ? ' (2x1)' : '');
        opt.textContent = `[${id}] ${meta.name} ${fp} (${isObj ? 'Object' : 'Ground'})`;
        select.appendChild(opt);
      });
      select.value = this.activeTileId.toString();
    }

    const charSelect = document.getElementById('align-char-select') as HTMLSelectElement | null;
    if (charSelect) {
      charSelect.value = this.activeCharKey;
    }
  }

  private syncFromActiveTarget() {
    const map = this.getActiveMap();
    if (!map) return;

    const inputOx = document.getElementById('align-origin-x') as HTMLInputElement | null;
    const sliderOx = document.getElementById('align-origin-x-slider') as HTMLInputElement | null;
    const inputOy = document.getElementById('align-origin-y') as HTMLInputElement | null;
    const sliderOy = document.getElementById('align-origin-y-slider') as HTMLInputElement | null;
    const inputWidth = document.getElementById('align-width') as HTMLInputElement | null;
    const sliderWidth = document.getElementById('align-width-slider') as HTMLInputElement | null;

    const infoName = document.getElementById('align-info-name') as HTMLElement | null;
    const infoFrame = document.getElementById('align-info-frame') as HTMLElement | null;
    const infoOrigin = document.getElementById('align-info-origin') as HTMLElement | null;
    const infoWidth = document.getElementById('align-info-width') as HTMLElement | null;
    const infoFootprint = document.getElementById('align-info-footprint') as HTMLElement | null;

    if (this.activeMode === 'tiles') {
      const origin = map.getTileOrigin(this.activeTileId);
      const targetWidth = map.getTileTargetWidth(this.activeTileId);
      const frameVal = map.getTileFrameValue(this.activeTileId);
      const meta = TILE_METADATA[this.activeTileId] || { name: 'Unknown', walkable: true };
      const fp = map.getStructureFootprint(this.activeTileId);

      if (inputOx) inputOx.value = origin.x.toFixed(4);
      if (sliderOx) sliderOx.value = origin.x.toString();
      if (inputOy) inputOy.value = origin.y.toFixed(4);
      if (sliderOy) sliderOy.value = origin.y.toString();
      if (inputWidth) inputWidth.value = targetWidth.toString();
      if (sliderWidth) sliderWidth.value = targetWidth.toString();

      if (infoName) infoName.textContent = meta.name;
      if (infoFrame) infoFrame.textContent = typeof frameVal === 'string' ? frameVal : `Frame ${frameVal}`;
      if (infoOrigin) infoOrigin.textContent = `{ x: ${origin.x.toFixed(4)}, y: ${origin.y.toFixed(4)} }`;
      if (infoWidth) infoWidth.textContent = `${targetWidth}px`;
      if (infoFootprint) infoFootprint.textContent = `${fp.width}x${fp.height} Tiles`;

      if (this.isGuideActive) {
        map.renderAlignmentGuide(this.activeTileId);
      } else {
        map.renderAlignmentGuide(null);
      }
    } else {
      const charConfig = Character.getCharacterConfig(this.activeCharKey);

      if (inputOx) inputOx.value = charConfig.origin.x.toFixed(4);
      if (sliderOx) sliderOx.value = charConfig.origin.x.toString();
      if (inputOy) inputOy.value = charConfig.origin.y.toFixed(4);
      if (sliderOy) sliderOy.value = charConfig.origin.y.toString();
      if (inputWidth) inputWidth.value = charConfig.targetHeight.toString();
      if (sliderWidth) sliderWidth.value = charConfig.targetHeight.toString();

      if (infoName) infoName.textContent = charConfig.name;
      if (infoFrame) infoFrame.textContent = charConfig.isHd ? `${charConfig.key}.png` : 'Spritesheet (88x96)';
      if (infoOrigin) infoOrigin.textContent = `{ x: ${charConfig.origin.x.toFixed(4)}, y: ${charConfig.origin.y.toFixed(4)} }`;
      if (infoWidth) infoWidth.textContent = `${charConfig.targetHeight}px height`;

      map.renderAlignmentGuide(null);
    }

    this.drawLivePreview();
  }

  private applyCurrentValues() {
    const map = this.getActiveMap();
    if (!map) return;

    const inputOx = document.getElementById('align-origin-x') as HTMLInputElement | null;
    const inputOy = document.getElementById('align-origin-y') as HTMLInputElement | null;
    const inputWidth = document.getElementById('align-width') as HTMLInputElement | null;

    const ox = inputOx ? parseFloat(inputOx.value) : 0.5;
    const oy = inputOy ? parseFloat(inputOy.value) : 0.401;
    const sizeVal = inputWidth ? parseInt(inputWidth.value, 10) : 64;

    if (this.activeMode === 'tiles') {
      if (!isNaN(ox) && !isNaN(oy)) {
        map.setTileOrigin(this.activeTileId, { x: ox, y: oy });
      }
      if (!isNaN(sizeVal) && sizeVal > 0) {
        map.setTileTargetWidth(this.activeTileId, sizeVal);
      }
    } else {
      if (!isNaN(ox) && !isNaN(oy) && !isNaN(sizeVal)) {
        Character.setCharacterConfig(this.activeCharKey, { x: ox, y: oy }, sizeVal);
      }
    }

    const infoOrigin = document.getElementById('align-info-origin') as HTMLElement | null;
    const infoWidth = document.getElementById('align-info-width') as HTMLElement | null;
    if (infoOrigin) infoOrigin.textContent = `{ x: ${ox.toFixed(4)}, y: ${oy.toFixed(4)} }`;
    if (infoWidth) infoWidth.textContent = `${sizeVal}px`;

    this.drawLivePreview();
  }

  private nudgeOrigin(dx: number, dy: number) {
    const map = this.getActiveMap();
    if (!map) return;

    let curX = 0.5;
    let curY = 0.5;

    if (this.activeMode === 'tiles') {
      const orig = map.getTileOrigin(this.activeTileId);
      curX = orig.x;
      curY = orig.y;
    } else {
      const cfg = Character.getCharacterConfig(this.activeCharKey);
      curX = cfg.origin.x;
      curY = cfg.origin.y;
    }

    const newOx = Math.max(0, Math.min(1, curX + dx));
    const newOy = Math.max(0, Math.min(1, curY + dy));

    const inputOx = document.getElementById('align-origin-x') as HTMLInputElement | null;
    const sliderOx = document.getElementById('align-origin-x-slider') as HTMLInputElement | null;
    const inputOy = document.getElementById('align-origin-y') as HTMLInputElement | null;
    const sliderOy = document.getElementById('align-origin-y-slider') as HTMLInputElement | null;

    if (inputOx) inputOx.value = newOx.toFixed(4);
    if (sliderOx) sliderOx.value = newOx.toString();
    if (inputOy) inputOy.value = newOy.toFixed(4);
    if (sliderOy) sliderOy.value = newOy.toString();

    if (this.activeMode === 'tiles') {
      map.setTileOrigin(this.activeTileId, { x: newOx, y: newOy });
    } else {
      const cfg = Character.getCharacterConfig(this.activeCharKey);
      Character.setCharacterConfig(this.activeCharKey, { x: newOx, y: newOy }, cfg.targetHeight);
    }
    this.syncFromActiveTarget();
  }

  private nudgeWidth(delta: number) {
    const map = this.getActiveMap();
    if (!map) return;

    let curSize = 64;
    if (this.activeMode === 'tiles') {
      curSize = map.getTileTargetWidth(this.activeTileId);
    } else {
      curSize = Character.getCharacterConfig(this.activeCharKey).targetHeight;
    }

    const newSize = Math.max(16, Math.min(300, curSize + delta));

    const inputWidth = document.getElementById('align-width') as HTMLInputElement | null;
    const sliderWidth = document.getElementById('align-width-slider') as HTMLInputElement | null;

    if (inputWidth) inputWidth.value = newSize.toString();
    if (sliderWidth) sliderWidth.value = newSize.toString();

    if (this.activeMode === 'tiles') {
      map.setTileTargetWidth(this.activeTileId, newSize);
    } else {
      const cfg = Character.getCharacterConfig(this.activeCharKey);
      Character.setCharacterConfig(this.activeCharKey, cfg.origin, newSize);
    }
    this.syncFromActiveTarget();
  }

  // --- 2.5D ISOMETRIC LIVE PREVIEW CANVAS RENDERING ---

  private drawLivePreview() {
    const canvas = document.getElementById('align-preview-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = this.getActiveMap();
    if (!map || !window.game) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const baseTileW = 64 * this.previewZoom;
    const baseTileH = 32 * this.previewZoom;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2 + 10;

    const gridToScreen = (gx: number, gy: number) => {
      const ox = centerX + (gx - gy) * (baseTileW / 2);
      const oy = centerY + (gx + gy - 2) * (baseTileH / 2);
      return { x: ox, y: oy };
    };

    const gridPositions = [
      { gx: 0, gy: 0 }, { gx: 1, gy: 0 }, { gx: 2, gy: 0 },
      { gx: 0, gy: 1 }, { gx: 1, gy: 1 }, { gx: 2, gy: 1 },
      { gx: 0, gy: 2 }, { gx: 1, gy: 2 }, { gx: 2, gy: 2 }
    ];

    let neighborGroundId = 0;
    if (this.previewEnv === 'cobble') neighborGroundId = 5;
    else if (this.previewEnv === 'ruin') neighborGroundId = 11;
    else if (this.previewEnv === 'wall_row') neighborGroundId = 0;

    // Helper: draw single tile sprite
    const drawTileSprite = (tileId: number, screenPos: { x: number; y: number }, isTarget: boolean = false) => {
      const frameVal = map.getTileFrameValue(tileId);
      const origin = map.getTileOrigin(tileId);
      const targetWidth = map.getTileTargetWidth(tileId) * this.previewZoom;

      if (typeof frameVal === 'string') {
        const tex = window.game.textures.get(frameVal);
        if (tex && tex.key) {
          const img = tex.getSourceImage() as (HTMLImageElement | HTMLCanvasElement);
          if (img && img.width > 0) {
            const destW = targetWidth;
            const destH = (img.height / img.width) * destW;
            const drawX = screenPos.x - destW * origin.x;
            const drawY = screenPos.y - destH * origin.y;
            ctx.drawImage(img, 0, 0, img.width, img.height, drawX, drawY, destW, destH);
          }
        }
      } else {
        const tex = window.game.textures.get('tileset');
        if (tex && tex.key) {
          const img = tex.getSourceImage() as (HTMLImageElement | HTMLCanvasElement);
          const frameObj = tex.get(frameVal);
          if (img && frameObj) {
            const cutX = frameObj.cutX;
            const cutY = frameObj.cutY;
            const cutW = 352;
            const cutH = 245;
            const destW = targetWidth;
            const destH = (cutH / cutW) * destW;
            const drawX = screenPos.x - destW * origin.x;
            const drawY = screenPos.y - destH * origin.y;
            ctx.drawImage(img, cutX, cutY, cutW, cutH, drawX, drawY, destW, destH);
          }
        }
      }

      // Draw wireframe for target tile or all tiles
      if (this.isGuideActive) {
        ctx.save();
        if (isTarget) {
          ctx.strokeStyle = '#00f3ff';
          ctx.lineWidth = 2.5;
          ctx.shadowColor = '#00f3ff';
          ctx.shadowBlur = 8;
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.lineWidth = 1;
        }

        ctx.beginPath();
        ctx.moveTo(screenPos.x, screenPos.y - baseTileH / 2);
        ctx.lineTo(screenPos.x + baseTileW / 2, screenPos.y);
        ctx.lineTo(screenPos.x, screenPos.y + baseTileH / 2);
        ctx.lineTo(screenPos.x - baseTileW / 2, screenPos.y);
        ctx.closePath();
        ctx.stroke();

        if (isTarget) {
          ctx.strokeStyle = '#ff0055';
          ctx.lineWidth = 1.5;
          ctx.shadowColor = '#ff0055';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(screenPos.x - 8, screenPos.y);
          ctx.lineTo(screenPos.x + 8, screenPos.y);
          ctx.moveTo(screenPos.x, screenPos.y - 6);
          ctx.lineTo(screenPos.x, screenPos.y + 6);
          ctx.stroke();

          ctx.fillStyle = '#00f3ff';
          const dots = [
            { x: screenPos.x, y: screenPos.y - baseTileH / 2 },
            { x: screenPos.x + baseTileW / 2, y: screenPos.y },
            { x: screenPos.x, y: screenPos.y + baseTileH / 2 },
            { x: screenPos.x - baseTileW / 2, y: screenPos.y }
          ];
          dots.forEach(d => {
            ctx.beginPath();
            ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.restore();
      }
    };

    // Helper: draw character sprite at center tile
    const drawCharacterSprite = (screenPos: { x: number; y: number }) => {
      const cfg = Character.getCharacterConfig(this.activeCharKey);
      const destH = cfg.targetHeight * this.previewZoom;

      if (cfg.isHd) {
        const tex = window.game.textures.get(cfg.key);
        if (tex && tex.key) {
          const img = tex.getSourceImage() as (HTMLImageElement | HTMLCanvasElement);
          if (img && img.width > 0) {
            const destW = (img.width / img.height) * destH;
            const drawX = screenPos.x - destW * cfg.origin.x;
            const drawY = screenPos.y - destH * cfg.origin.y;

            // Ground shadow ellipse
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.ellipse(screenPos.x, screenPos.y, 14 * this.previewZoom, 7 * this.previewZoom, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.drawImage(img, 0, 0, img.width, img.height, drawX, drawY, destW, destH);
          }
        }
      } else {
        const tex = window.game.textures.get('character_sprites');
        if (tex && tex.key) {
          const img = tex.getSourceImage() as (HTMLImageElement | HTMLCanvasElement);
          const frameIndex = this.activeCharFrame;
          const frameObj = tex.get(frameIndex);
          if (img && frameObj) {
            const crop = this.getFrameCrop(frameIndex);
            // Fixed 1:1 un-distorted pixel scale:
            const scale = (cfg.targetHeight / 96) * this.previewZoom;

            // Shift extraction window on raw source texture
            const cutX = Math.max(0, frameObj.cutX + (crop.boxShiftX || 0) + crop.left);
            const cutY = Math.max(0, frameObj.cutY + (crop.boxShiftY || 0) + crop.top);
            const cutW = Math.max(1, frameObj.cutWidth - crop.left - crop.right);
            const cutH = Math.max(1, frameObj.cutHeight - crop.top - crop.bottom);

            // Render at exact 1:1 scale of remaining cropped pixels (no stretching)
            const destW = cutW * scale;
            const destH = cutH * scale;

            // Base cell origin anchoring:
            const fullCellW = 88 * scale;
            const fullCellH = 96 * scale;
            const cellAnchorX = screenPos.x - fullCellW * cfg.origin.x + (crop.nudgeX || 0) * this.previewZoom;
            const cellAnchorY = screenPos.y - fullCellH * cfg.origin.y + (crop.nudgeY || 0) * this.previewZoom;

            const drawX = cellAnchorX + crop.left * scale;
            const drawY = cellAnchorY + crop.top * scale;

            // Ground shadow ellipse
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.ellipse(screenPos.x, screenPos.y, 14 * this.previewZoom, 7 * this.previewZoom, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.drawImage(img, cutX, cutY, cutW, cutH, drawX, drawY, destW, destH);
          }
        }
      }

      // Footprint Anchor Crosshair
      if (this.isGuideActive) {
        ctx.save();
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff0055';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(screenPos.x - 8, screenPos.y);
        ctx.lineTo(screenPos.x + 8, screenPos.y);
        ctx.moveTo(screenPos.x, screenPos.y - 6);
        ctx.lineTo(screenPos.x, screenPos.y + 6);
        ctx.stroke();

        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(screenPos.x, screenPos.y - baseTileH / 2);
        ctx.lineTo(screenPos.x + baseTileW / 2, screenPos.y);
        ctx.lineTo(screenPos.x, screenPos.y + baseTileH / 2);
        ctx.lineTo(screenPos.x - baseTileW / 2, screenPos.y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
    };

    const sortedPositions = [...gridPositions].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));

    sortedPositions.forEach(({ gx, gy }) => {
      const pos = gridToScreen(gx, gy);
      const isCenter = (gx === 1 && gy === 1);

      if (this.activeMode === 'characters') {
        // Render ground base
        drawTileSprite(neighborGroundId, pos, isCenter);
        if (isCenter) {
          drawCharacterSprite(pos);
        }
      } else {
        if (isCenter) {
          const isObject = map.isObjectTile(this.activeTileId);
          if (isObject) {
            drawTileSprite(neighborGroundId, pos, false);
            drawTileSprite(this.activeTileId, pos, true);
          } else {
            drawTileSprite(this.activeTileId, pos, true);
          }
        } else {
          if (this.previewEnv !== 'solo') {
            if (this.previewEnv === 'wall_row' && (gx === 1 || gy === 1)) {
              drawTileSprite(0, pos, false);
              drawTileSprite(7, pos, false);
            } else {
              drawTileSprite(neighborGroundId, pos, false);
            }
          }
        }
      }
    });
  }

  private bindEvents() {
    // Mode Switcher Tabs
    const tabTiles = document.getElementById('align-tab-tiles');
    const tabChars = document.getElementById('align-tab-chars');
    if (tabTiles) {
      tabTiles.onclick = (e) => { e.preventDefault(); this.setMode('tiles'); };
      tabTiles.addEventListener('click', (e) => { e.preventDefault(); this.setMode('tiles'); });
    }
    if (tabChars) {
      tabChars.onclick = (e) => { e.preventDefault(); this.setMode('characters'); };
      tabChars.addEventListener('click', (e) => { e.preventDefault(); this.setMode('characters'); });
    }

    // Open/Close triggers
    const navBtn = document.getElementById('nav-btn-alignment');
    if (navBtn) {
      navBtn.onclick = () => this.toggle();
    }

    const closeBtn = document.getElementById('align-close-btn');
    if (closeBtn) {
      closeBtn.onclick = () => this.close();
    }

    // Tile Select
    const select = document.getElementById('align-tile-select') as HTMLSelectElement | null;
    if (select) {
      select.onchange = () => {
        this.selectTile(parseInt(select.value, 10));
      };
    }

    const charSelect = document.getElementById('align-char-select') as HTMLSelectElement | null;
    if (charSelect) {
      charSelect.onchange = () => {
        this.selectCharacter(charSelect.value);
      };
    }

    // Previous / Next Tile buttons
    const prevTileBtn = document.getElementById('align-prev-tile-btn');
    const nextTileBtn = document.getElementById('align-next-tile-btn');
    if (prevTileBtn) {
      prevTileBtn.onclick = () => {
        const total = Object.keys(TILE_METADATA).length;
        const newId = (this.activeTileId - 1 + total) % total;
        this.selectTile(newId);
      };
    }
    if (nextTileBtn) {
      nextTileBtn.onclick = () => {
        const total = Object.keys(TILE_METADATA).length;
        const newId = (this.activeTileId + 1) % total;
        this.selectTile(newId);
      };
    }

    // Previous / Next Character buttons
    const prevCharBtn = document.getElementById('align-prev-char-btn');
    const nextCharBtn = document.getElementById('align-next-char-btn');
    const charKeys = Object.keys(Character.DEFAULT_CHARACTER_CONFIGS);
    if (prevCharBtn) {
      prevCharBtn.onclick = () => {
        const idx = charKeys.indexOf(this.activeCharKey);
        const newIdx = (idx - 1 + charKeys.length) % charKeys.length;
        this.selectCharacter(charKeys[newIdx]);
      };
    }
    if (nextCharBtn) {
      nextCharBtn.onclick = () => {
        const idx = charKeys.indexOf(this.activeCharKey);
        const newIdx = (idx + 1) % charKeys.length;
        this.selectCharacter(charKeys[newIdx]);
      };
    }

    // Character Animation Action Select
    const animSelect = document.getElementById('align-char-anim-select') as HTMLSelectElement | null;
    if (animSelect) {
      animSelect.onchange = () => {
        this.setCharAction(animSelect.value);
      };
    }

    // Character Frame Stepper Input & Buttons
    const frameInput = document.getElementById('align-char-frame-num') as HTMLInputElement | null;
    if (frameInput) {
      frameInput.oninput = () => {
        const val = parseInt(frameInput.value, 10);
        if (!isNaN(val)) this.setCharFrame(val);
      };
    }

    const prevFrameBtn = document.getElementById('align-prev-frame-btn');
    const nextFrameBtn = document.getElementById('align-next-frame-btn');
    if (prevFrameBtn) {
      prevFrameBtn.onclick = () => {
        this.setCharFrame((this.activeCharFrame - 1 + 128) % 128);
      };
    }
    if (nextFrameBtn) {
      nextFrameBtn.onclick = () => {
        this.setCharFrame((this.activeCharFrame + 1) % 128);
      };
    }

    // Play / Pause Animation Loop Button
    const playAnimBtn = document.getElementById('align-play-anim-btn');
    if (playAnimBtn) {
      playAnimBtn.onclick = () => {
        this.toggleAnimationPlayback();
      };
    }

    // Frame Crop & Bounding Box Inputs
    const updateActiveCrop = () => {
      const inShiftY = document.getElementById('align-box-shift-y') as HTMLInputElement | null;
      const inShiftX = document.getElementById('align-box-shift-x') as HTMLInputElement | null;
      const inTop = document.getElementById('align-crop-top') as HTMLInputElement | null;
      const inBot = document.getElementById('align-crop-bottom') as HTMLInputElement | null;
      const inLeft = document.getElementById('align-crop-left') as HTMLInputElement | null;
      const inRight = document.getElementById('align-crop-right') as HTMLInputElement | null;
      const inNudgeX = document.getElementById('align-nudge-px-x') as HTMLInputElement | null;
      const inNudgeY = document.getElementById('align-nudge-px-y') as HTMLInputElement | null;

      this.frameCrops[this.activeCharFrame] = {
        boxShiftY: inShiftY ? parseInt(inShiftY.value, 10) || 0 : 0,
        boxShiftX: inShiftX ? parseInt(inShiftX.value, 10) || 0 : 0,
        top: inTop ? parseInt(inTop.value, 10) || 0 : 0,
        bottom: inBot ? parseInt(inBot.value, 10) || 0 : 0,
        left: inLeft ? parseInt(inLeft.value, 10) || 0 : 0,
        right: inRight ? parseInt(inRight.value, 10) || 0 : 0,
        nudgeX: inNudgeX ? parseInt(inNudgeX.value, 10) || 0 : 0,
        nudgeY: inNudgeY ? parseInt(inNudgeY.value, 10) || 0 : 0
      };
      this.saveFrameCrops();
      this.drawLivePreview();
    };

    ['align-box-shift-y', 'align-box-shift-x', 'align-crop-top', 'align-crop-bottom', 'align-crop-left', 'align-crop-right', 'align-nudge-px-x', 'align-nudge-px-y'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.oninput = updateActiveCrop;
      }
    });

    const applyActionBtn = document.getElementById('align-crop-apply-action-btn');
    if (applyActionBtn) {
      applyActionBtn.onclick = () => {
        const crop = this.getFrameCrop(this.activeCharFrame);
        const actionInfo = TileAlignmentTool.ACTION_FRAMES[this.activeCharAction] || TileAlignmentTool.ACTION_FRAMES['idle'];
        actionInfo.frames.forEach(f => {
          this.frameCrops[f] = { ...crop };
        });
        this.saveFrameCrops();
        this.showToast(`✂️ Applied crop to all ${actionInfo.frames.length} frames of ${actionInfo.name}`);
        this.drawLivePreview();
      };
    }

    const resetCropBtn = document.getElementById('align-crop-reset-btn');
    if (resetCropBtn) {
      resetCropBtn.onclick = () => {
        delete this.frameCrops[this.activeCharFrame];
        this.saveFrameCrops();
        this.syncFrameCropUI();
        this.showToast(`🔄 Reset crop for Frame ${this.activeCharFrame}`);
        this.drawLivePreview();
      };
    }

    // Environment mode selector for preview
    const envSelect = document.getElementById('align-preview-env') as HTMLSelectElement | null;
    if (envSelect) {
      envSelect.onchange = () => {
        this.previewEnv = envSelect.value as any;
        this.drawLivePreview();
      };
    }

    // Zoom buttons
    const zoomBtns = document.querySelectorAll('.zoom-btn');
    zoomBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        zoomBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.previewZoom = parseFloat(btn.getAttribute('data-zoom') || '1.5');
        this.drawLivePreview();
      });
    });

    // Origin X Controls
    const sliderOx = document.getElementById('align-origin-x-slider') as HTMLInputElement | null;
    const inputOx = document.getElementById('align-origin-x') as HTMLInputElement | null;
    if (sliderOx && inputOx) {
      sliderOx.oninput = () => {
        inputOx.value = parseFloat(sliderOx.value).toFixed(4);
        this.applyCurrentValues();
      };
      inputOx.oninput = () => {
        sliderOx.value = inputOx.value;
        this.applyCurrentValues();
      };
    }

    // Origin Y Controls
    const sliderOy = document.getElementById('align-origin-y-slider') as HTMLInputElement | null;
    const inputOy = document.getElementById('align-origin-y') as HTMLInputElement | null;
    if (sliderOy && inputOy) {
      sliderOy.oninput = () => {
        inputOy.value = parseFloat(sliderOy.value).toFixed(4);
        this.applyCurrentValues();
      };
      inputOy.oninput = () => {
        sliderOy.value = inputOy.value;
        this.applyCurrentValues();
      };
    }

    // Size Controls (Width / Height)
    const sliderWidth = document.getElementById('align-width-slider') as HTMLInputElement | null;
    const inputWidth = document.getElementById('align-width') as HTMLInputElement | null;
    if (sliderWidth && inputWidth) {
      sliderWidth.oninput = () => {
        inputWidth.value = sliderWidth.value;
        this.applyCurrentValues();
      };
      inputWidth.oninput = () => {
        sliderWidth.value = inputWidth.value;
        this.applyCurrentValues();
      };
    }

    // Nudge Buttons
    const btnUp = document.getElementById('align-nudge-up');
    const btnDown = document.getElementById('align-nudge-down');
    const btnLeft = document.getElementById('align-nudge-left');
    const btnRight = document.getElementById('align-nudge-right');

    const btnUpLarge = document.getElementById('align-nudge-up-large');
    const btnDownLarge = document.getElementById('align-nudge-down-large');
    const btnLeftLarge = document.getElementById('align-nudge-left-large');
    const btnRightLarge = document.getElementById('align-nudge-right-large');

    if (btnUp) btnUp.onclick = () => this.nudgeOrigin(0, 0.001);
    if (btnDown) btnDown.onclick = () => this.nudgeOrigin(0, -0.001);
    if (btnLeft) btnLeft.onclick = () => this.nudgeOrigin(0.001, 0);
    if (btnRight) btnRight.onclick = () => this.nudgeOrigin(-0.001, 0);

    if (btnUpLarge) btnUpLarge.onclick = () => this.nudgeOrigin(0, 0.005);
    if (btnDownLarge) btnDownLarge.onclick = () => this.nudgeOrigin(0, -0.005);
    if (btnLeftLarge) btnLeftLarge.onclick = () => this.nudgeOrigin(0.005, 0);
    if (btnRightLarge) btnRightLarge.onclick = () => this.nudgeOrigin(-0.005, 0);

    const btnWidthPlus = document.getElementById('align-width-plus');
    const btnWidthMinus = document.getElementById('align-width-minus');
    if (btnWidthPlus) btnWidthPlus.onclick = () => this.nudgeWidth(2);
    if (btnWidthMinus) btnWidthMinus.onclick = () => this.nudgeWidth(-2);

    // Guide Toggle
    const guideToggle = document.getElementById('align-guide-toggle') as HTMLInputElement | null;
    if (guideToggle) {
      guideToggle.checked = this.isGuideActive;
      guideToggle.onchange = () => {
        this.isGuideActive = guideToggle.checked;
        const map = this.getActiveMap();
        if (map && this.activeMode === 'tiles') {
          if (this.isGuideActive) map.renderAlignmentGuide(this.activeTileId);
          else map.renderAlignmentGuide(null);
        }
        this.drawLivePreview();
      };
    }

    // Reset Buttons
    const btnResetTile = document.getElementById('align-reset-tile-btn');
    if (btnResetTile) {
      btnResetTile.onclick = () => {
        if (this.activeMode === 'tiles') {
          const map = this.getActiveMap();
          if (map) {
            map.resetTileOrigin(this.activeTileId);
            this.syncFromActiveTarget();
            this.showToast(`Reset tile [${this.activeTileId}] to defaults.`);
          }
        } else {
          Character.resetCharacterConfig(this.activeCharKey);
          this.syncFromActiveTarget();
          this.showToast(`Reset character '${this.activeCharKey}' to defaults.`);
        }
      };
    }

    const btnResetAll = document.getElementById('align-reset-all-btn');
    if (btnResetAll) {
      btnResetAll.onclick = () => {
        if (this.activeMode === 'tiles') {
          if (confirm('Reset ALL tiles to default alignment configurations?')) {
            const map = this.getActiveMap();
            if (map) {
              map.resetAllTileOrigins();
              this.syncFromActiveTarget();
              this.showToast('Reset all tiles to defaults.');
            }
          }
        } else {
          if (confirm('Reset ALL characters to default alignment configurations?')) {
            Character.resetAllCharacterConfigs();
            this.syncFromActiveTarget();
            this.showToast('Reset all characters to defaults.');
          }
        }
      };
    }

    // Copy TypeScript Code Button
    const btnCopyCode = document.getElementById('align-copy-code-btn');
    if (btnCopyCode) {
      btnCopyCode.onclick = () => {
        this.copyConfigCode();
      };
    }

    // Save Button
    const btnSave = document.getElementById('align-save-btn');
    if (btnSave) {
      btnSave.onclick = () => {
        if (this.activeMode === 'tiles') {
          const map = this.getActiveMap();
          if (map) {
            map.saveAlignmentsToStorage();
            this.showToast('💾 Tile alignment configuration saved to LocalStorage!');
          }
        } else {
          try {
            localStorage.setItem('RPG_CHARACTER_ALIGNMENTS', JSON.stringify(Character.getAllCharacterConfigs()));
            this.showToast('💾 Character alignment configuration saved to LocalStorage!');
          } catch (e) {
            console.warn(e);
          }
        }
      };
    }

    // Keyboard Shortcuts listener
    this.keydownHandler = (e: KeyboardEvent) => {
      if (!this.isOpen) return;
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'SELECT')) {
        return;
      }

      const step = e.shiftKey ? 0.005 : 0.001;

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          this.nudgeOrigin(0, step);
          break;
        case 'ArrowDown':
          e.preventDefault();
          this.nudgeOrigin(0, -step);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.nudgeOrigin(step, 0);
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.nudgeOrigin(-step, 0);
          break;
        case '[':
          e.preventDefault();
          if (this.activeMode === 'tiles') {
            this.selectTile((this.activeTileId - 1 + Object.keys(TILE_METADATA).length) % Object.keys(TILE_METADATA).length);
          } else {
            const keys = Object.keys(Character.DEFAULT_CHARACTER_CONFIGS);
            const idx = keys.indexOf(this.activeCharKey);
            this.selectCharacter(keys[(idx - 1 + keys.length) % keys.length]);
          }
          break;
        case ']':
          e.preventDefault();
          if (this.activeMode === 'tiles') {
            this.selectTile((this.activeTileId + 1) % Object.keys(TILE_METADATA).length);
          } else {
            const keys = Object.keys(Character.DEFAULT_CHARACTER_CONFIGS);
            const idx = keys.indexOf(this.activeCharKey);
            this.selectCharacter(keys[(idx + 1) % keys.length]);
          }
          break;
        case 'g':
        case 'G':
          e.preventDefault();
          if (guideToggle) {
            guideToggle.checked = !guideToggle.checked;
            guideToggle.dispatchEvent(new Event('change'));
          }
          break;
        case 'Escape':
          e.preventDefault();
          this.close();
          break;
      }
    };
    window.addEventListener('keydown', this.keydownHandler);
  }

  public destroy() {
    this.stopAnimationPlayback();
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = undefined;
    }
    this.isOpen = false;
  }

  private copyConfigCode() {
    const map = this.getActiveMap();
    if (!map) return;

    if (this.activeMode === 'tiles') {
      let code = `  // Calibrated Tile Origins:\n  public static readonly DEFAULT_TILE_ORIGINS: Record<number, { x: number; y: number }> = {\n`;
      for (let id = 0; id <= 21; id++) {
        const orig = map.getTileOrigin(id);
        const name = TILE_METADATA[id]?.name || `tile_${id}`;
        code += `    ${id.toString().padStart(2, ' ')}: { x: ${orig.x.toFixed(4)}, y: ${orig.y.toFixed(4)} }, // ${name}\n`;
      }
      code += `  };\n\n`;

      code += `  // Calibrated Tile Target Widths:\n  public static readonly DEFAULT_TILE_WIDTHS: Record<number, number> = {\n`;
      for (let id = 0; id <= 21; id++) {
        const w = map.getTileTargetWidth(id);
        const name = TILE_METADATA[id]?.name || `tile_${id}`;
        code += `    ${id.toString().padStart(2, ' ')}: ${w}, // ${name}\n`;
      }
      code += `  };\n`;

      navigator.clipboard.writeText(code).then(() => {
        this.showToast('📋 Calibrated Tile TypeScript config copied to clipboard!');
      }).catch(() => {
        console.log(code);
        this.showToast('📋 Config printed to browser console!');
      });
    } else {
      const all = Character.getAllCharacterConfigs();
      let code = `  public static readonly DEFAULT_CHARACTER_CONFIGS: Record<string, CharacterConfig> = {\n`;
      Object.entries(all).forEach(([key, cfg]) => {
        code += `    '${key}': { key: '${key}', name: '${cfg.name}', origin: { x: ${cfg.origin.x.toFixed(4)}, y: ${cfg.origin.y.toFixed(4)} }, targetHeight: ${cfg.targetHeight}, isHd: ${cfg.isHd} },\n`;
      });
      code += `  };\n`;

      if (Object.keys(this.frameCrops).length > 0) {
        code += `\n  // Custom Frame Extraction & Crop Configs:\n`;
        code += `  public static readonly DEFAULT_FRAME_CROPS: Record<number, FrameCropData> = {\n`;
        Object.entries(this.frameCrops).forEach(([fStr, crop]) => {
          code += `    ${fStr.padStart(3, ' ')}: ${JSON.stringify(crop)},\n`;
        });
        code += `  };\n`;
      }

      navigator.clipboard.writeText(code).then(() => {
        this.showToast('📋 Calibrated Character TypeScript config copied to clipboard!');
      }).catch(() => {
        console.log(code);
        this.showToast('📋 Config printed to browser console!');
      });
    }
  }

  private showToast(msg: string) {
    window.GameAPI.logAction(`📐 [Alignment Tool] ${msg}`, 'system');
    const toast = document.createElement('div');
    toast.className = 'alignment-toast';
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 400);
    }, 2200);
  }
}
