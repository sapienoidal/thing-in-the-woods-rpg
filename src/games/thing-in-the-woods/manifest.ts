import Phaser from 'phaser';
import { GameDefinition, GameMountContext, MountedGameHandle } from '../../shared/host';
import { Preloader } from './scenes/Preloader';
import { GameScene } from './scenes/GameScene';
import { EditorScene } from './scenes/EditorScene';
import { getThingInTheWoodsTemplate } from './ui/template';
import { bindThingInTheWoodsUI, createDashboardAPI } from './ui/bindings';
import './ui/style.css';

export const thingInTheWoodsGame: GameDefinition = {
  id: 'thing-in-the-woods',
  name: 'Thing in the Woods',
  subtitle: 'Agent of the Deep Deity',
  description: 'Turn-based isometric tactical survival RPG with archery AP combat, building cutaways, and realm streaming.',
  projection: 'isometric',
  badge: 'Isometric 2.5D',
  accentColor: '#a855f7',

  mount({ rootEl }: GameMountContext): MountedGameHandle {
    rootEl.innerHTML = getThingInTheWoodsTemplate();

    window.GameAPI = createDashboardAPI();
    window.EditorAPI = {};

    const cleanupUI = bindThingInTheWoodsUI();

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

    const phaserGame = new Phaser.Game(config);
    window.game = phaserGame;
    window.GameAPI.logAction('System loaded. Thing in the Woods starting...', 'system');

    return {
      phaserGame,
      destroy() {
        cleanupUI();
        phaserGame.destroy(true);
      }
    };
  }
};

