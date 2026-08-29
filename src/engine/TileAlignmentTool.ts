import { IsometricMap, TILE_METADATA } from './IsometricMap';

export class TileAlignmentTool {
  private activeTileId: number = 5; // Default to cobblestone_road
  private isGuideActive: boolean = true;
  private isOpen: boolean = false;
  private previewZoom: number = 1.5;
  private previewEnv: 'grass' | 'cobble' | 'ruin' | 'wall_row' | 'solo' = 'grass';

  constructor() {
    this.initUI();
    this.bindEvents();
  }

  private getActiveMap(): IsometricMap | null {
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
    this.syncFromActiveTile();
    this.drawLivePreview();
  }

  public close() {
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

  public selectTile(tileId: number) {
    this.activeTileId = tileId;
    const select = document.getElementById('align-tile-select') as HTMLSelectElement | null;
    if (select) select.value = tileId.toString();
    this.syncFromActiveTile();
    this.drawLivePreview();
  }

  private initUI() {
    const select = document.getElementById('align-tile-select') as HTMLSelectElement | null;
    if (!select) return;

    select.innerHTML = '';
    Object.entries(TILE_METADATA).forEach(([idStr, meta]) => {
      const id = Number(idStr);
      const opt = document.createElement('option');
      opt.value = id.toString();
      const isObj = [1, 2, 3, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].includes(id);
      opt.textContent = `[${id}] ${meta.name} (${isObj ? 'Object' : 'Ground'})`;
      select.appendChild(opt);
    });
    select.value = this.activeTileId.toString();
  }

  private syncFromActiveTile() {
    const map = this.getActiveMap();
    if (!map) return;

    const origin = map.getTileOrigin(this.activeTileId);
    const targetWidth = map.getTileTargetWidth(this.activeTileId);
    const frameVal = map.getTileFrameValue(this.activeTileId);
    const meta = TILE_METADATA[this.activeTileId] || { name: 'Unknown', walkable: true };

    // Update form controls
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

    // Render world guide overlay on main game canvas
    if (this.isGuideActive) {
      map.renderAlignmentGuide(this.activeTileId);
    } else {
      map.renderAlignmentGuide(null);
    }

    // Render interactive preview canvas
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
    const width = inputWidth ? parseInt(inputWidth.value, 10) : 64;

    if (!isNaN(ox) && !isNaN(oy)) {
      map.setTileOrigin(this.activeTileId, { x: ox, y: oy });
    }
    if (!isNaN(width) && width > 0) {
      map.setTileTargetWidth(this.activeTileId, width);
    }

    const infoOrigin = document.getElementById('align-info-origin') as HTMLElement | null;
    const infoWidth = document.getElementById('align-info-width') as HTMLElement | null;
    if (infoOrigin) infoOrigin.textContent = `{ x: ox.toFixed(4), y: oy.toFixed(4) }`;
    if (infoWidth) infoWidth.textContent = `${width}px`;

    this.drawLivePreview();
  }

  private nudgeOrigin(dx: number, dy: number) {
    const map = this.getActiveMap();
    if (!map) return;

    const cur = map.getTileOrigin(this.activeTileId);
    const newOx = Math.max(0, Math.min(1, cur.x + dx));
    const newOy = Math.max(0, Math.min(1, cur.y + dy));

    const inputOx = document.getElementById('align-origin-x') as HTMLInputElement | null;
    const sliderOx = document.getElementById('align-origin-x-slider') as HTMLInputElement | null;
    const inputOy = document.getElementById('align-origin-y') as HTMLInputElement | null;
    const sliderOy = document.getElementById('align-origin-y-slider') as HTMLInputElement | null;

    if (inputOx) inputOx.value = newOx.toFixed(4);
    if (sliderOx) sliderOx.value = newOx.toString();
    if (inputOy) inputOy.value = newOy.toFixed(4);
    if (sliderOy) sliderOy.value = newOy.toString();

    map.setTileOrigin(this.activeTileId, { x: newOx, y: newOy });
    this.syncFromActiveTile();
  }

  private nudgeWidth(delta: number) {
    const map = this.getActiveMap();
    if (!map) return;

    const curWidth = map.getTileTargetWidth(this.activeTileId);
    const newWidth = Math.max(16, Math.min(300, curWidth + delta));

    const inputWidth = document.getElementById('align-width') as HTMLInputElement | null;
    const sliderWidth = document.getElementById('align-width-slider') as HTMLInputElement | null;

    if (inputWidth) inputWidth.value = newWidth.toString();
    if (sliderWidth) sliderWidth.value = newWidth.toString();

    map.setTileTargetWidth(this.activeTileId, newWidth);
    this.syncFromActiveTile();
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
      // (1,1) is center
      const ox = centerX + (gx - gy) * (baseTileW / 2);
      const oy = centerY + (gx + gy - 2) * (baseTileH / 2);
      return { x: ox, y: oy };
    };

    // Draw isometric grid background diamonds for 3x3 patch
    const gridPositions = [
      { gx: 0, gy: 0 }, { gx: 1, gy: 0 }, { gx: 2, gy: 0 },
      { gx: 0, gy: 1 }, { gx: 1, gy: 1 }, { gx: 2, gy: 1 },
      { gx: 0, gy: 2 }, { gx: 1, gy: 2 }, { gx: 2, gy: 2 }
    ];

    // Determine neighbor tile ID based on selected environment
    let neighborGroundId = 0; // default grass_flat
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
            const cutH = 245; // Cropped standard tile height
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
          // Center origin crosshair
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

          // 4 diamond vertex dots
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

    // Render depth-sorted layer from back to front: (gx + gy)
    const sortedPositions = [...gridPositions].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));

    sortedPositions.forEach(({ gx, gy }) => {
      const pos = gridToScreen(gx, gy);
      const isCenter = (gx === 1 && gy === 1);

      if (isCenter) {
        const isObject = map.isObjectTile(this.activeTileId);
        if (isObject) {
          // Render ground base underneath object
          drawTileSprite(neighborGroundId, pos, false);
          // Render the object tile on top
          drawTileSprite(this.activeTileId, pos, true);
        } else {
          // Render the active ground tile
          drawTileSprite(this.activeTileId, pos, true);
        }
      } else {
        if (this.previewEnv !== 'solo') {
          if (this.previewEnv === 'wall_row' && (gx === 1 || gy === 1)) {
            drawTileSprite(0, pos, false);
            drawTileSprite(7, pos, false); // Stone wall
          } else {
            drawTileSprite(neighborGroundId, pos, false);
          }
        } else {
          // In solo mode, just draw diamond guide lines
          if (this.isGuideActive) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y - baseTileH / 2);
            ctx.lineTo(pos.x + baseTileW / 2, pos.y);
            ctx.lineTo(pos.x, pos.y + baseTileH / 2);
            ctx.lineTo(pos.x - baseTileW / 2, pos.y);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    });
  }

  private bindEvents() {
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

    // Width Controls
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
        if (map) {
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
        const map = this.getActiveMap();
        if (map) {
          map.resetTileOrigin(this.activeTileId);
          this.syncFromActiveTile();
          this.showToast(`Reset tile [${this.activeTileId}] to defaults.`);
        }
      };
    }

    const btnResetAll = document.getElementById('align-reset-all-btn');
    if (btnResetAll) {
      btnResetAll.onclick = () => {
        if (confirm('Reset ALL tiles to default alignment configurations?')) {
          const map = this.getActiveMap();
          if (map) {
            map.resetAllTileOrigins();
            this.syncFromActiveTile();
            this.showToast('Reset all tiles to defaults.');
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
        const map = this.getActiveMap();
        if (map) {
          map.saveAlignmentsToStorage();
          this.showToast('💾 Tile alignment configuration saved to LocalStorage!');
        }
      };
    }

    // Keyboard Shortcuts listener
    window.addEventListener('keydown', (e: KeyboardEvent) => {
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
          this.selectTile((this.activeTileId - 1 + Object.keys(TILE_METADATA).length) % Object.keys(TILE_METADATA).length);
          break;
        case ']':
          e.preventDefault();
          this.selectTile((this.activeTileId + 1) % Object.keys(TILE_METADATA).length);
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
    });
  }

  private copyConfigCode() {
    const map = this.getActiveMap();
    if (!map) return;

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
      this.showToast('📋 Calibrated TypeScript config copied to clipboard!');
    }).catch(() => {
      console.log(code);
      this.showToast('📋 Config printed to browser console!');
    });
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
