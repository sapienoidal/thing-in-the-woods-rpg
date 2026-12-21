import Phaser from 'phaser';
import { GameScene } from '../scenes/GameScene';
import { EditorScene } from '../scenes/EditorScene';
import { TileAlignmentTool } from '../engine/TileAlignmentTool';

export interface DashboardAPI {
  updateFavor: (val: number) => void;
  updateTrust: (val: number) => void;
  updateAnger: (val: number) => void;
  updatePatience: (val: number) => void;
  logAction: (message: string, type?: 'system' | 'combat' | 'deity' | 'action') => void;
  setDialogue: (
    speaker: string,
    speakerClass: string,
    text: string,
    choices?: Array<{ text: string; callback: () => void }>
  ) => void;
  clearDialogue: () => void;
  setStoryFlag?: (flag: string, value: any) => void;
  getStoryFlag?: (flag: string) => any;
  loadRealm?: (realmId: string) => void;
}

export interface EditorAPI {
  scene?: EditorScene;
  setTool?: (tool: any) => void;
  setTileId?: (tileId: number) => void;
  setEntityType?: (type: any) => void;
  toggleGrid?: (visible?: boolean) => void;
  clearMap?: () => void;
  exportMapJSON?: () => void;
  importMapJSON?: (jsonStr: string) => void;
  updateTileMetadata?: (tileId: number, partial: any) => void;
  testMapInGame?: () => void;
  onSceneReady?: (scene: EditorScene) => void;
  onInspectorUpdate?: (data: any) => void;
  onModeChange?: (mode: 'play' | 'editor') => void;
}

declare global {
  interface Window {
    GameAPI: DashboardAPI;
    EditorAPI: EditorAPI;
    game: Phaser.Game;
    tileAlignmentTool?: TileAlignmentTool;
  }
}

export function createDashboardAPI(): DashboardAPI {
  const getBar = (id: string) => document.getElementById(id) as HTMLElement | null;
  const getVal = (id: string) => document.getElementById(id) as HTMLElement | null;
  const actionLog = document.getElementById('action-log') as HTMLElement | null;
  const dialogueBox = document.getElementById('dialogue-box') as HTMLElement | null;
  const dialogueChoices = document.getElementById('dialogue-choices') as HTMLElement | null;

  const updateStat = (barId: string, valId: string, value: number) => {
    const clamped = Math.max(0, Math.min(100, value));
    const bar = getBar(barId);
    const textVal = getVal(valId);
    if (bar) bar.style.width = `${clamped}%`;
    if (textVal) textVal.innerText = clamped.toString();
  };

  return {
    updateFavor: val => updateStat('bar-favor', 'val-favor', val),
    updateTrust: val => updateStat('bar-trust', 'val-trust', val),
    updateAnger: val => updateStat('bar-anger', 'val-anger', val),
    updatePatience: val => updateStat('bar-patience', 'val-patience', val),

    logAction: (message, type = 'action') => {
      if (!actionLog) return;
      const entry = document.createElement('div');
      entry.className = `log-entry ${type}-log`;
      entry.innerText = `[${new Date().toLocaleTimeString()}] ${message}`;
      actionLog.appendChild(entry);
      actionLog.scrollTop = actionLog.scrollHeight;
    },

    setDialogue: (speaker, speakerClass, text, choices = []) => {
      if (!dialogueBox || !dialogueChoices) return;

      dialogueBox.innerHTML = `
        <div class="dialogue-speaker ${speakerClass}">${speaker}</div>
        <div class="dialogue-text">"${text}"</div>
      `;

      dialogueChoices.innerHTML = '';
      choices.forEach(choice => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.innerText = choice.text;
        btn.onclick = () => choice.callback();
        dialogueChoices.appendChild(btn);
      });
    },

    clearDialogue: () => {
      if (!dialogueBox || !dialogueChoices) return;
      dialogueBox.innerHTML =
        '<p class="dialogue-placeholder">Approach the shrine or speak to village folk to begin...</p>';
      dialogueChoices.innerHTML = '';
    },

    setStoryFlag: (flag: string, value: any) => {
      const scene = window.game?.scene.getScene('GameScene') as GameScene | undefined;
      if (scene && scene.getMap()) {
        scene.getMap().getRealmManager().setStoryFlag(flag, value);
        scene.getMap().renderMap();
        scene.getMap().updateFrustum(scene.cameras.main, undefined, undefined, true);
        window.GameAPI.logAction(`📜 Story Flag Updated: '${flag}' = ${value}`, 'system');
      }
    },

    getStoryFlag: (flag: string) => {
      const scene = window.game?.scene.getScene('GameScene') as GameScene | undefined;
      return scene?.getMap()?.getRealmManager().getStoryFlag(flag);
    },

    loadRealm: (realmId: string) => {
      const scene = window.game?.scene.getScene('GameScene') as GameScene | undefined;
      if (scene && scene.getMap()) {
        scene.getMap().loadRealm(realmId);
        scene.cameras.main.centerOn(scene.cameras.main.midPoint.x, scene.cameras.main.midPoint.y);
        scene.getMap().updateFrustum(scene.cameras.main, undefined, undefined, true);
        window.GameAPI.logAction(`🌍 Realm loaded: ${realmId.toUpperCase()}`, 'system');
      }
    }
  };
}

export function bindThingInTheWoodsUI(): () => void {
  const playBtn = document.getElementById('nav-mode-play');
  const editorBtn = document.getElementById('nav-mode-editor');
  const playActionBar = document.getElementById('play-action-bar');
  const editorActionBar = document.getElementById('editor-action-bar');
  const playDashboard = document.getElementById('play-dashboard-content');
  const editorDashboard = document.getElementById('editor-dashboard-content');
  const hintPlay = document.getElementById('hint-play');
  const hintEditor = document.getElementById('hint-editor');

  const switchMode = (mode: 'play' | 'editor') => {
    if (mode === 'editor') {
      playBtn?.classList.remove('active');
      editorBtn?.classList.add('active');
      if (playActionBar) playActionBar.style.display = 'none';
      if (editorActionBar) editorActionBar.style.display = 'flex';
      if (playDashboard) playDashboard.style.display = 'none';
      if (editorDashboard) editorDashboard.style.display = 'block';
      if (hintPlay) hintPlay.style.display = 'none';
      if (hintEditor) hintEditor.style.display = 'block';

      if (window.game?.scene) {
        window.game.scene.stop('GameScene');
        window.game.scene.start('EditorScene');
      }
      window.GameAPI?.logAction('Switched mode to Map Editor.', 'system');
    } else {
      editorBtn?.classList.remove('active');
      playBtn?.classList.add('active');
      if (editorActionBar) editorActionBar.style.display = 'none';
      if (playActionBar) playActionBar.style.display = 'flex';
      if (editorDashboard) editorDashboard.style.display = 'none';
      if (playDashboard) playDashboard.style.display = 'block';
      if (hintEditor) hintEditor.style.display = 'none';
      if (hintPlay) hintPlay.style.display = 'block';

      if (window.game?.scene) {
        window.game.scene.stop('EditorScene');
        window.game.scene.start('GameScene');
      }
      window.GameAPI?.logAction('Switched mode to Game Play.', 'system');
    }
  };

  playBtn?.addEventListener('click', () => switchMode('play'));
  editorBtn?.addEventListener('click', () => switchMode('editor'));

  window.EditorAPI = window.EditorAPI || {};
  window.EditorAPI.onModeChange = switchMode;

  const tools = ['paint', 'fill', 'erase', 'entity', 'select'];
  tools.forEach(tool => {
    const btn = document.getElementById(`tool-${tool}`);
    btn?.addEventListener('click', () => {
      tools.forEach(t => document.getElementById(`tool-${t}`)?.classList.remove('active'));
      btn.classList.add('active');
      window.EditorAPI?.setTool?.(tool);
      const entityCard = document.getElementById('entity-selector-card');
      if (entityCard) {
        entityCard.style.display = tool === 'entity' ? 'block' : 'none';
      }
    });
  });

  const paletteBtns = document.querySelectorAll('.tile-palette-btn');
  paletteBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      paletteBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tileId = parseInt(btn.getAttribute('data-tile-id') || '0', 10);
      window.EditorAPI?.setTileId?.(tileId);

      tools.forEach(t => document.getElementById(`tool-${t}`)?.classList.remove('active'));
      document.getElementById('tool-paint')?.classList.add('active');
      window.EditorAPI?.setTool?.('paint');
      const entityCard = document.getElementById('entity-selector-card');
      if (entityCard) entityCard.style.display = 'none';
    });
  });

  const entityBtns = document.querySelectorAll('.entity-type-btn');
  entityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      entityBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.getAttribute('data-entity-type');
      window.EditorAPI?.setEntityType?.(type);

      tools.forEach(t => document.getElementById(`tool-${t}`)?.classList.remove('active'));
      document.getElementById('tool-entity')?.classList.add('active');
      window.EditorAPI?.setTool?.('entity');
      const entityCard = document.getElementById('entity-selector-card');
      if (entityCard) entityCard.style.display = 'block';
    });
  });

  document.querySelectorAll('.region-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const regionId = btn.getAttribute('data-region') as
        | 'village'
        | 'forest-edge'
        | 'deep-forest'
        | 'forest-temple'
        | null;
      if (!regionId) return;

      document.querySelectorAll('.region-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      if (window.game?.scene) {
        const gameScene = window.game.scene.getScene('GameScene') as GameScene | undefined;
        const editorScene = window.game.scene.getScene('EditorScene') as EditorScene | undefined;

        if (gameScene && gameScene.scene.isActive() && typeof gameScene.switchRegion === 'function') {
          gameScene.switchRegion(regionId);
        }
        if (editorScene && editorScene.scene.isActive() && editorScene.getMap()) {
          editorScene.getMap().loadRegion(regionId);
        }
      }
    });
  });

  let gridOn = true;
  const gridBtn = document.getElementById('btn-editor-grid');
  gridBtn?.addEventListener('click', () => {
    gridOn = !gridOn;
    gridBtn.innerText = `🌐 Grid: ${gridOn ? 'ON' : 'OFF'}`;
    window.EditorAPI?.toggleGrid?.(gridOn);
  });

  document.getElementById('btn-editor-clear')?.addEventListener('click', () => {
    if (confirm('Clear the entire map grid to grass?')) {
      window.EditorAPI?.clearMap?.();
    }
  });

  document.getElementById('btn-editor-export')?.addEventListener('click', () => {
    window.EditorAPI?.exportMapJSON?.();
  });

  document.getElementById('input-editor-import')?.addEventListener('change', e => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      const content = evt.target?.result;
      if (typeof content === 'string') {
        window.EditorAPI?.importMapJSON?.(content);
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-editor-test')?.addEventListener('click', () => {
    window.EditorAPI?.testMapInGame?.();
  });

  const walkableInput = document.getElementById('inspector-walkable') as HTMLInputElement | null;
  const occlusionSelect = document.getElementById('inspector-occlusion') as HTMLSelectElement | null;
  const apCostInput = document.getElementById('inspector-ap-cost') as HTMLInputElement | null;

  const pushMetadataUpdate = () => {
    const activeTileBtn = document.querySelector('.tile-palette-btn.active');
    const tileId = parseInt(activeTileBtn?.getAttribute('data-tile-id') || '0', 10);
    const walkable = walkableInput?.checked ?? true;
    const occlusionVal = occlusionSelect?.value ?? 'NONE';
    const occlusion = occlusionVal === 'NONE' ? null : occlusionVal;
    const apCost = parseInt(apCostInput?.value || '1', 10);
    window.EditorAPI?.updateTileMetadata?.(tileId, { walkable, occlusion, apCost });
  };

  walkableInput?.addEventListener('change', pushMetadataUpdate);
  occlusionSelect?.addEventListener('change', pushMetadataUpdate);
  apCostInput?.addEventListener('input', pushMetadataUpdate);

  window.EditorAPI.onInspectorUpdate = data => {
    const coordsEl = document.getElementById('inspector-coords');
    const nameEl = document.getElementById('inspector-tile-name');
    if (coordsEl) coordsEl.innerText = `[${data.x}, ${data.y}]`;
    if (data.tile) {
      if (nameEl) nameEl.innerText = data.tile.name;
      if (walkableInput) walkableInput.checked = data.tile.walkable;
      if (occlusionSelect) occlusionSelect.value = data.tile.occlusion || 'NONE';
      if (apCostInput) apCostInput.value = String(data.tile.apCost || 1);
    }
    const entityRow = document.getElementById('inspector-entity-row');
    const entityName = document.getElementById('inspector-entity-name');
    if (entityRow) {
      if (data.entity) {
        entityRow.style.display = 'flex';
        if (entityName) entityName.innerText = `${data.entity.type} (${data.entity.id})`;
      } else {
        entityRow.style.display = 'none';
      }
    }
  };

  document.getElementById('btn-inspect-align')?.addEventListener('click', () => {
    const activeTileBtn = document.querySelector('.tile-palette-btn.active');
    const tileId = parseInt(activeTileBtn?.getAttribute('data-tile-id') || '0', 10);
    if (window.tileAlignmentTool) {
      window.tileAlignmentTool.open();
      window.tileAlignmentTool.selectTile(tileId);
    }
  });

  const alignmentTool = new TileAlignmentTool();
  window.tileAlignmentTool = alignmentTool;

  return () => {
    alignmentTool.destroy();
    window.tileAlignmentTool = undefined;
  };
}

