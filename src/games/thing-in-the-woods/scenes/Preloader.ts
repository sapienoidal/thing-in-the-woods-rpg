import Phaser from 'phaser';
import { registerSharedPropTextures } from '../../../shared/assets';

export class Preloader extends Phaser.Scene {
  constructor() {
    super('Preloader');
  }

  preload() {
    // 1. Create a modern visual loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x111827, 0.8);
    progressBox.fillRoundedRect(width / 2 - 160, height / 2 - 25, 320, 50, 8);

    const loadingText = this.make.text({
      x: width / 2,
      y: height / 2 - 50,
      text: 'Drawing Deity Infrastructure...',
      style: {
        font: '14px Outfit, sans-serif',
        color: '#a855f7'
      }
    }).setOrigin(0.5, 0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0xa855f7, 1);
      progressBar.fillRoundedRect(width / 2 - 150, height / 2 - 15, 300 * value, 30, 4);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    this.load.on('loaderror', (fileObj: any) => {
      console.error('Phaser Loader Error:', fileObj.key, fileObj.url);
      window.GameAPI.logAction(`⚠️ Loader failed for ${fileObj.key}: ${fileObj.url}`, 'system');
    });

    // 2. Load the experimental tileset image as a spritesheet (352x384 cells)
    this.load.spritesheet('tileset', 'games/thing-in-the-woods/graphics/example-tiles.png', {
      frameWidth: 352,
      frameHeight: 384
    });

    // 3. Load the 8-directional character spritesheet (88x96 cells)
    this.load.spritesheet('character_sprites', 'games/thing-in-the-woods/graphics/example-sprites.png', {
      frameWidth: 88,
      frameHeight: 96
    });

    // 4. Load High-Resolution Mockup Isometric Assets
    this.load.image('stone_wall_hd', 'games/thing-in-the-woods/assets/stone_wall_hd.png');
    this.load.image('mossy_wall_hd', 'games/thing-in-the-woods/assets/mossy_wall_hd.png');
    this.load.image('ruin_arch_hd', 'games/thing-in-the-woods/assets/ruin_arch_hd.png');
    this.load.image('gnarled_tree_hd', 'games/thing-in-the-woods/assets/gnarled_tree_hd.png');
    this.load.image('glowing_mushroom_hd', 'games/thing-in-the-woods/assets/glowing_mushroom_hd.png');
    this.load.image('ground_tile_hd', 'games/thing-in-the-woods/assets/ground_tile_hd.png');
    this.load.image('mystic_pool_hd', 'games/thing-in-the-woods/assets/mystic_pool_hd.png');
    this.load.image('ancient_pillar_hd', 'games/thing-in-the-woods/assets/ancient_pillar_hd.png');
    this.load.image('campfire_hd', 'games/thing-in-the-woods/assets/campfire_hd.png');
    this.load.image('muddy_swamp_hd', 'games/thing-in-the-woods/assets/muddy_swamp_hd.png');
    this.load.image('timber_cottage_hd', 'games/thing-in-the-woods/assets/timber_cottage_hd.png');
    this.load.image('blacksmith_forge_hd', 'games/thing-in-the-woods/assets/blacksmith_forge_hd.png');
    this.load.image('market_stall_hd', 'games/thing-in-the-woods/assets/market_stall_hd.png');
    this.load.image('village_well_hd', 'games/thing-in-the-woods/assets/village_well_hd.png');

    // 7 Concept Character HD Sprites (from IMG_1940 - IMG_1943)
    this.load.image('warden_hd', 'games/thing-in-the-woods/assets/warden_hd.png');
    this.load.image('blacksmith_hd', 'games/thing-in-the-woods/assets/blacksmith_hd.png');
    this.load.image('craftsman_hd', 'games/thing-in-the-woods/assets/craftsman_hd.png');
    this.load.image('seamstress_hd', 'games/thing-in-the-woods/assets/seamstress_hd.png');
    this.load.image('bandit_hd', 'games/thing-in-the-woods/assets/bandit_hd.png');
    this.load.image('priest_hd', 'games/thing-in-the-woods/assets/priest_hd.png');
    this.load.image('merchant_hd', 'games/thing-in-the-woods/assets/merchant_hd.png');

    // Concept Enemy HD Sprites (from IMG_1929)
    this.load.image('monster_stalker_hd', 'games/thing-in-the-woods/assets/monster_stalker_hd.png');
    this.load.image('timber_wolf_hd', 'games/thing-in-the-woods/assets/timber_wolf_hd.png');
  }

  create() {
    // Generate programmatically colored assets for static interactives & environment objects
    this.createCharacterTexture('shrine', 0x3b82f6, 0x93c5fd);  // Blue / light blue for interactive Shrine
    this.createCharacterTexture('board', 0x14532d, 0x4ade80);   // Dark green / light green for Job Board

    this.createGnarledTreeTexture();
    this.createCampfireTexture();
    this.createTotemTexture();
    this.createRootBaseTexture();
    this.createMushroomTexture();

    this.createStoneWallTexture('stone_wall', false, false);
    this.createStoneWallTexture('mossy_wall', true, false);
    this.createStoneWallTexture('broken_wall', false, true);
    this.createPillarTexture();
    this.createRuinArchTexture();

    // Shared isometric interactive prop textures (chests, portals, stairwells up/down)
    registerSharedPropTextures(this, 'isometric');

    // Register 8-directional walking animations matching row frames in example-sprites
    const walkAnimations = [
      { key: 'walk_n', start: 0, end: 7 },
      { key: 'walk_s', start: 8, end: 15 },
      { key: 'walk_ne', start: 16, end: 23 },
      { key: 'walk_se', start: 24, end: 31 },
      { key: 'walk_e', start: 32, end: 39 },
      { key: 'walk_w', start: 40, end: 47 },
      { key: 'walk_nw', start: 48, end: 55 },
      { key: 'walk_sw', start: 56, end: 63 }
    ];

    walkAnimations.forEach(anim => {
      this.anims.create({
        key: anim.key,
        frames: this.anims.generateFrameNumbers('character_sprites', {
          start: anim.start,
          end: anim.end
        }),
        frameRate: 12,
        repeat: -1
      });
    });

    // Launch the game scene
    window.GameAPI.logAction('Assets and animations successfully cached.', 'system');
    this.scene.start('GameScene');
  }

  private createCharacterTexture(key: string, primaryColor: number, secondaryColor: number) {
    const graphics = this.add.graphics();

    // Shadow
    graphics.fillStyle(0x000000, 0.35);
    graphics.fillEllipse(16, 26, 24, 10);

    // Body capsule (isometric perspective)
    graphics.fillStyle(primaryColor, 1);
    graphics.fillRoundedRect(6, 4, 20, 20, 6);
    
    // Head / Eye glow
    graphics.fillStyle(secondaryColor, 1);
    graphics.fillCircle(16, 10, 4);

    // Dynamic border highlight
    graphics.lineStyle(1.5, secondaryColor, 0.8);
    graphics.strokeRoundedRect(6, 4, 20, 20, 6);

    graphics.generateTexture(key, 32, 32);
    graphics.destroy();
  }

  private createGnarledTreeTexture() {
    const g = this.add.graphics();

    // Base Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(32, 86, 46, 16);

    // Spreading Root Tendrils at Base
    g.lineStyle(4, 0x1c130d, 1);
    g.lineBetween(32, 80, 10, 88);
    g.lineBetween(32, 80, 54, 88);
    g.lineBetween(32, 80, 20, 92);
    g.lineBetween(32, 80, 44, 92);

    // Gnarled Trunk Body (Wood Grain Shading)
    g.fillStyle(0x2d1e16, 1);
    g.fillTriangle(32, 35, 16, 86, 48, 86);

    // Trunk Bark Lines & Texture
    g.lineStyle(2, 0x1c130d, 0.9);
    g.lineBetween(26, 45, 22, 82);
    g.lineBetween(38, 45, 42, 82);
    g.lineBetween(32, 38, 32, 84);

    // Tree Hollow Eye Socket
    g.fillStyle(0x0a0604, 1);
    g.fillEllipse(32, 54, 8, 12);
    g.lineStyle(1.5, 0x523829, 0.8);
    g.strokeEllipse(32, 54, 8, 12);

    // Twisted Branches
    g.lineStyle(6, 0x2d1e16, 1);
    g.beginPath();
    g.moveTo(32, 45);
    g.lineTo(12, 28);
    g.lineTo(6, 16);
    g.moveTo(32, 42);
    g.lineTo(52, 26);
    g.lineTo(58, 14);
    g.strokePath();

    // Bioluminescent Cyan Foliage Canopy (Layered Glow Orbs)
    g.fillStyle(0x0891b2, 0.35); // Soft Cyan Outer Glow
    g.fillCircle(12, 18, 15);
    g.fillCircle(52, 16, 16);
    g.fillCircle(32, 10, 18);

    g.fillStyle(0x06b6d4, 0.9); // Solid Cyan Foliage
    g.fillCircle(12, 18, 11);
    g.fillCircle(52, 16, 12);
    g.fillCircle(32, 10, 14);

    g.fillStyle(0x67e8f9, 0.95); // Bright Core Highlights
    g.fillCircle(10, 15, 5);
    g.fillCircle(50, 13, 6);
    g.fillCircle(30, 7, 7);

    g.generateTexture('gnarled_tree', 64, 96);
    g.destroy();
  }

  private createCampfireTexture() {
    const g = this.add.graphics();

    // Base Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(32, 52, 38, 14);

    // Stone Ring Base (Dark Slate Cobbles)
    g.fillStyle(0x334155, 1);
    g.fillCircle(18, 52, 6);
    g.fillCircle(46, 52, 6);
    g.fillCircle(32, 57, 6);
    g.fillCircle(32, 45, 6);
    g.fillCircle(23, 47, 5);
    g.fillCircle(41, 47, 5);

    // Crossed Fireplace Logs
    g.lineStyle(4, 0x451a03, 1);
    g.lineBetween(20, 54, 44, 46);
    g.lineBetween(20, 46, 44, 54);

    // Ember Bed & Fire Glow
    g.fillStyle(0xd97706, 0.35); // Outer Warm Aura
    g.fillCircle(32, 36, 20);

    g.fillStyle(0xf59e0b, 0.95); // Flame Body
    g.fillTriangle(32, 20, 18, 50, 46, 50);

    g.fillStyle(0xfef08a, 1); // Flame Core Highlight
    g.fillTriangle(32, 28, 24, 48, 40, 48);

    g.generateTexture('campfire', 64, 64);
    g.destroy();
  }

  private createTotemTexture() {
    const g = this.add.graphics();

    // Base Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(32, 70, 36, 14);

    // Stone Monolith Body
    g.fillStyle(0x1e293b, 1);
    g.fillRoundedRect(18, 14, 28, 56, 6);

    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(20, 16, 24, 52, 4);

    g.lineStyle(1.5, 0x64748b, 0.8);
    g.strokeRoundedRect(18, 14, 28, 56, 6);

    // Carved Rune Inscriptions (Glowing Blue/Cyan)
    g.fillStyle(0x0284c7, 0.4); // Outer Glow
    g.fillCircle(32, 26, 8);
    g.fillRect(24, 36, 16, 5);
    g.fillRect(24, 46, 16, 5);

    g.fillStyle(0x38bdf8, 1); // Bright Rune Markings
    g.fillCircle(32, 26, 5);
    g.fillRect(26, 37, 12, 3);
    g.fillRect(26, 47, 12, 3);
    g.fillTriangle(32, 54, 26, 62, 38, 62);

    g.generateTexture('ancient_totem', 64, 80);
    g.destroy();
  }

  private createStoneWallTexture(key: string, isMossy: boolean = false, isBroken: boolean = false) {
    const g = this.add.graphics();
    const height = isBroken ? 28 : 44; // Wall height in pixels
    const topY = 12;                   // Top diamond offset

    // Base Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillTriangle(32, topY + height + 16, 0, topY + height, 64, topY + height);

    // Left Face (Dark Shading)
    g.fillStyle(isMossy ? 0x143823 : 0x1e293b, 1);
    g.beginPath();
    g.moveTo(0, topY + 16);
    g.lineTo(32, topY + 32);
    g.lineTo(32, topY + 32 + height);
    g.lineTo(0, topY + 16 + height);
    g.closePath();
    g.fillPath();

    // Right Face (Medium Shading)
    g.fillStyle(isMossy ? 0x1f4d30 : 0x334155, 1);
    g.beginPath();
    g.moveTo(32, topY + 32);
    g.lineTo(64, topY + 16);
    g.lineTo(64, topY + 16 + height);
    g.lineTo(32, topY + 32 + height);
    g.closePath();
    g.fillPath();

    // Top Coping Surface (Light Stone Cap)
    g.fillStyle(isMossy ? 0x2d6a43 : 0x475569, 1);
    g.beginPath();
    g.moveTo(32, topY);
    g.lineTo(64, topY + 16);
    g.lineTo(32, topY + 32);
    g.lineTo(0, topY + 16);
    g.closePath();
    g.fillPath();

    // Individual Stone Brick Mortar Lines (3 Brick Courses)
    g.lineStyle(1.5, isMossy ? 0x0d2114 : 0x0f172a, 0.85);
    const courseH = height / 3;
    for (let c = 1; c < 3; c++) {
      g.lineBetween(0, topY + 16 + c * courseH, 32, topY + 32 + c * courseH);
      g.lineBetween(32, topY + 32 + c * courseH, 64, topY + 16 + c * courseH);
    }
    // Vertical Staggered Seams
    g.lineBetween(16, topY + 24, 16, topY + 24 + courseH);
    g.lineBetween(48, topY + 24, 48, topY + 24 + courseH);
    g.lineBetween(16, topY + 24 + 2 * courseH, 16, topY + 24 + height);
    g.lineBetween(48, topY + 24 + 2 * courseH, 48, topY + 24 + height);

    // Beveled Top Cap Highlight
    g.lineStyle(1.5, isMossy ? 0x52b788 : 0x64748b, 0.7);
    g.beginPath();
    g.moveTo(32, topY);
    g.lineTo(64, topY + 16);
    g.lineTo(32, topY + 32);
    g.lineTo(0, topY + 16);
    g.closePath();
    g.strokePath();

    if (isMossy) {
      // Overgrown Moss Vine Clusters
      g.fillStyle(0x4ade80, 0.9);
      g.fillCircle(14, topY + 22, 5);
      g.fillCircle(44, topY + 28, 6);
      g.fillCircle(28, topY + 38, 7);
      g.fillCircle(18, topY + 44, 4);

      g.fillStyle(0x86efac, 0.95);
      g.fillCircle(14, topY + 21, 2);
      g.fillCircle(44, topY + 27, 3);
      g.fillCircle(28, topY + 37, 3);
    }

    g.generateTexture(key, 64, topY + 32 + height + 6);
    g.destroy();
  }

  private createPillarTexture() {
    const g = this.add.graphics();
    // Base Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(32, 82, 34, 12);

    // Pillar Base Pedestal
    g.fillStyle(0x1e293b, 1);
    g.fillRect(14, 72, 36, 12);
    g.fillStyle(0x334155, 1);
    g.fillRect(16, 70, 32, 4);

    // Main Fluted Pillar Column
    g.fillStyle(0x334155, 1);
    g.fillRect(20, 18, 24, 54);
    g.fillStyle(0x475569, 1);
    g.fillRect(24, 18, 16, 54);

    // Pillar Capital Top
    g.fillStyle(0x475569, 1);
    g.fillRect(14, 12, 36, 8);
    g.fillStyle(0x64748b, 1);
    g.fillRect(16, 10, 32, 4);

    // Vertical Fluting Seams
    g.lineStyle(1.5, 0x0f172a, 0.6);
    g.lineBetween(26, 18, 26, 70);
    g.lineBetween(32, 18, 32, 70);
    g.lineBetween(38, 18, 38, 70);

    // Glowing Blue Rune Bands
    g.fillStyle(0x0284c7, 0.4); // Glow Aura
    g.fillRect(22, 28, 20, 6);
    g.fillRect(22, 44, 20, 6);
    g.fillRect(22, 58, 20, 6);

    g.fillStyle(0x38bdf8, 1); // Rune Core
    g.fillRect(24, 29, 16, 4);
    g.fillRect(24, 45, 16, 4);
    g.fillRect(24, 59, 16, 4);

    g.generateTexture('ancient_pillar', 64, 96);
    g.destroy();
  }

  private createRuinArchTexture() {
    const g = this.add.graphics();

    // Base Shadow
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(32, 84, 50, 14);

    // Left & Right Stone Arch Pillars
    g.fillStyle(0x1e293b, 1);
    g.fillRect(8, 24, 14, 60);
    g.fillRect(42, 24, 14, 60);

    g.fillStyle(0x334155, 1);
    g.fillRect(10, 24, 10, 60);
    g.fillRect(44, 24, 10, 60);

    // Archway Curved Top Masonry
    g.fillStyle(0x334155, 1);
    g.fillRect(8, 10, 48, 18);
    g.fillStyle(0x475569, 1);
    g.fillRect(12, 8, 40, 6);

    // Archway Inner Opening Dark Shadow
    g.fillStyle(0x0a0f1d, 0.7);
    g.fillCircle(32, 34, 16);
    g.fillRect(20, 34, 24, 50);

    // Glowing Cyan Runes (ᚠ ᚱ ᚨ ᚲ Inscriptions)
    g.fillStyle(0x0891b2, 0.4); // Glow Aura
    g.fillCircle(32, 16, 6);
    g.fillCircle(14, 32, 5);
    g.fillCircle(50, 32, 5);
    g.fillCircle(14, 50, 5);
    g.fillCircle(50, 50, 5);

    g.fillStyle(0x06b6d4, 1); // Bright Cyan Runes
    g.fillCircle(32, 16, 4);
    g.fillCircle(14, 32, 3);
    g.fillCircle(50, 32, 3);
    g.fillCircle(14, 50, 3);
    g.fillCircle(50, 50, 3);

    g.generateTexture('ruin_arch', 64, 96);
    g.destroy();
  }

  private createRootBaseTexture() {
    const g = this.add.graphics();

    // Dark Earth / Shadow Base
    g.fillStyle(0x000000, 0.4);
    g.fillEllipse(32, 24, 44, 20);

    // Dark Mossy Patch
    g.fillStyle(0x1e3a1e, 0.95);
    g.fillEllipse(32, 22, 40, 18);

    // Spreading Gnarled Root Tendrils
    g.lineStyle(3.5, 0x2b1810, 1);
    g.lineBetween(32, 20, 10, 26);
    g.lineBetween(32, 20, 54, 26);
    g.lineBetween(32, 20, 16, 12);
    g.lineBetween(32, 20, 48, 12);

    // Gnarled Tree Stump Base
    g.fillStyle(0x422617, 1);
    g.fillEllipse(32, 18, 20, 12);

    // Inner Wood Rings
    g.fillStyle(0x633922, 1);
    g.fillEllipse(32, 16, 15, 9);
    g.fillStyle(0x844f31, 1);
    g.fillEllipse(32, 15, 10, 6);

    // Bark Outline
    g.lineStyle(1.5, 0x2b1810, 0.9);
    g.strokeEllipse(32, 18, 20, 12);

    g.generateTexture('root_base_procedural', 64, 48);
    g.destroy();
  }

  private createMushroomTexture() {
    const g = this.add.graphics();

    // Shadow
    g.fillStyle(0x000000, 0.4);
    g.fillEllipse(32, 44, 36, 14);

    // Outer Bioluminescent Glow Aura
    g.fillStyle(0x06b6d4, 0.25);
    g.fillCircle(32, 28, 24);
    g.fillCircle(20, 32, 14);
    g.fillCircle(44, 32, 14);

    // Mushroom Stems
    g.fillStyle(0xe0f2fe, 0.9);
    g.fillRect(30, 24, 4, 18);
    g.fillRect(18, 28, 4, 14);
    g.fillRect(42, 28, 4, 14);

    // Bioluminescent Mushroom Caps (Cyan / Blue)
    g.fillStyle(0x06b6d4, 0.95);
    g.fillCircle(32, 20, 10);
    g.fillCircle(20, 26, 7);
    g.fillCircle(44, 26, 7);

    // Bright Cap Highlights
    g.fillStyle(0x67e8f9, 1);
    g.fillCircle(30, 18, 4);
    g.fillCircle(19, 24, 3);
    g.fillCircle(43, 24, 3);

    g.generateTexture('glowing_mushroom_procedural', 64, 56);
    g.destroy();
  }
}
