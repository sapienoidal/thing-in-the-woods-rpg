import Phaser from 'phaser';
import { GameDefinition, GameMountContext, MountedGameHandle } from '../../shared/host';
import { SunkenKeepPreloader } from './scenes/Preloader';
import { SunkenKeepGameScene } from './scenes/GameScene';
import { getSunkenKeepTemplate } from './ui/template';
import './ui/style.css';

export const sunkenKeepGame: GameDefinition = {
  id: 'sunken-keep',
  name: 'Sunken Keep',
  subtitle: '2D Orthographic Top-Down Explorer',
  description: 'A 2D orthographic grid showcase built on the shared semantic tile, biome, realm, cutaway, and streaming engine.',
  projection: 'orthographic',
  badge: '2D Grid',
  accentColor: '#38bdf8',

  mount({ rootEl }: GameMountContext): MountedGameHandle {
    rootEl.innerHTML = getSunkenKeepTemplate();

    const realmNameEl = rootEl.querySelector('#sk-realm-name') as HTMLElement | null;
    const playerPosEl = rootEl.querySelector('#sk-player-pos') as HTMLElement | null;
    const relicsEl = rootEl.querySelector('#sk-relics') as HTMLElement | null;
    const hoverEl = rootEl.querySelector('#sk-hover') as HTMLElement | null;
    const logEl = rootEl.querySelector('#sk-log') as HTMLElement | null;
    const realmButtons = rootEl.querySelectorAll<HTMLButtonElement>('[data-sk-realm]');
    const gridToggleBtn = rootEl.querySelector('#sk-toggle-grid') as HTMLButtonElement | null;

    const appendLog = (message: string, kind: 'system' | 'action' | 'portal' | 'loot' = 'system') => {
      if (!logEl) return;
      const entry = document.createElement('div');
      entry.className = `sk-log-entry ${kind}`;
      entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
      logEl.appendChild(entry);
      logEl.scrollTop = logEl.scrollHeight;
    };

    const gameScene = new SunkenKeepGameScene();
    gameScene.setHUDCallbacks({
      onStatusChange: info => {
        if (realmNameEl) realmNameEl.textContent = info.realmName;
        if (playerPosEl) playerPosEl.textContent = `[${info.playerPos.x}, ${info.playerPos.y}]`;
        if (relicsEl) relicsEl.textContent = `${info.relicsFound} / ${info.totalRelics}`;
        if (hoverEl) hoverEl.textContent = info.hoverInfo;
        realmButtons.forEach(btn => {
          btn.classList.toggle('active', btn.dataset.skRealm === info.realmId);
        });
      },
      onLog: appendLog
    });

    const phaserGame = new Phaser.Game({
      type: Phaser.WEBGL,
      width: 800,
      height: 550,
      parent: 'sk-game-container',
      backgroundColor: '#05080f',
      scene: [SunkenKeepPreloader, gameScene],
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      }
    });

    realmButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetRealm = btn.dataset.skRealm;
        if (targetRealm) {
          gameScene.switchRealm(targetRealm);
        }
      });
    });

    gridToggleBtn?.addEventListener('click', () => {
      const visible = gameScene.toggleGridOverlay();
      gridToggleBtn.textContent = `📐 2D Grid: ${visible ? 'ON' : 'OFF'}`;
    });

    return {
      phaserGame,
      destroy() {
        phaserGame.destroy(true);
      }
    };
  }
};

