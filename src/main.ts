import Phaser from 'phaser';
import { Preloader } from './scenes/Preloader';
import { GameScene } from './scenes/GameScene';
import { EditorScene } from './scenes/EditorScene';

// Define a type for our global game state API to update the HTML dashboard
export interface DashboardAPI {
  updateFavor: (val: number) => void;
  updateTrust: (val: number) => void;
  updateAnger: (val: number) => void;
  updatePatience: (val: number) => void;
  logAction: (message: string, type?: 'system' | 'combat' | 'deity' | 'action') => void;
  setDialogue: (speaker: string, speakerClass: string, text: string, choices?: Array<{ text: string, callback: () => void }>) => void;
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

// Implement the DOM binding API
const createDashboardAPI = (): DashboardAPI => {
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
    updateFavor: (val) => updateStat('bar-favor', 'val-favor', val),
    updateTrust: (val) => updateStat('bar-trust', 'val-trust', val),
    updateAnger: (val) => updateStat('bar-anger', 'val-anger', val),
    updatePatience: (val) => updateStat('bar-patience', 'val-patience', val),
    
    logAction: (message, type = 'action') => {
      if (!actionLog) return;
      const entry = document.createElement('div');
      entry.className = `log-entry ${type}-log`;
      entry.innerText = `[${new Date().toLocaleTimeString()}] ${message}`;
      actionLog.appendChild(entry);
      // Auto-scroll to bottom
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
        btn.onclick = () => {
          choice.callback();
        };
        dialogueChoices.appendChild(btn);
      });
    },

    clearDialogue: () => {
      if (!dialogueBox || !dialogueChoices) return;
      dialogueBox.innerHTML = '<p class="dialogue-placeholder">Approach the shrine or speak to village folk to begin...</p>';
      dialogueChoices.innerHTML = '';
    },

    setStoryFlag: (flag: string, value: any) => {
      const scene = window.game?.scene.getScene('GameScene') as GameScene;
      if (scene && scene.getMap()) {
        scene.getMap().getRealmManager().setStoryFlag(flag, value);
        scene.getMap().renderMap();
        scene.getMap().updateFrustum(scene.cameras.main, undefined, undefined, true);
        window.GameAPI.logAction(`📜 Story Flag Updated: '${flag}' = ${value}`, 'system');
      }
    },

    getStoryFlag: (flag: string) => {
      const scene = window.game?.scene.getScene('GameScene') as GameScene;
      return scene?.getMap()?.getRealmManager().getStoryFlag(flag);
    },

    loadRealm: (realmId: string) => {
      const scene = window.game?.scene.getScene('GameScene') as GameScene;
      if (scene && scene.getMap()) {
        scene.getMap().loadRealm(realmId);
        scene.cameras.main.centerOn(scene.cameras.main.midPoint.x, scene.cameras.main.midPoint.y);
        scene.getMap().updateFrustum(scene.cameras.main, undefined, undefined, true);
        window.GameAPI.logAction(`🌍 Realm loaded: ${realmId.toUpperCase()}`, 'system');
      }
    }
  };
};

import { TileAlignmentTool } from './engine/TileAlignmentTool';

// Expose the API globally
declare global {
  interface Window {
    GameAPI: DashboardAPI;
    EditorAPI: EditorAPI;
    game: Phaser.Game;
    tileAlignmentTool?: TileAlignmentTool;
  }
}
window.GameAPI = createDashboardAPI();
window.EditorAPI = window.EditorAPI || {};

// Phaser Config
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  width: 800,
  height: 550,
  parent: 'game-container',
  backgroundColor: '#050608',
  scene: [Preloader, GameScene, EditorScene],
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

// Start the game
export const game = new Phaser.Game(config);
window.game = game;
window.GameAPI.logAction('System loaded. Game starting...', 'system');

// Initialize Tile Alignment Tool
document.addEventListener('DOMContentLoaded', () => {
  window.tileAlignmentTool = new TileAlignmentTool();
});
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  if (!window.tileAlignmentTool) {
    window.tileAlignmentTool = new TileAlignmentTool();
  }
}


