import Phaser from 'phaser';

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
    this.load.spritesheet('tileset', 'graphics/example-tiles.png', {
      frameWidth: 352,
      frameHeight: 384
    });

    // 3. Load the 8-directional character spritesheet (88x96 cells)
    this.load.spritesheet('character_sprites', 'graphics/example-sprites.png', {
      frameWidth: 88,
      frameHeight: 96
    });
  }

  create() {
    // Generate programmatically colored assets for static interactives
    this.createCharacterTexture('shrine', 0x3b82f6, 0x93c5fd);  // Blue / light blue for interactive Shrine
    this.createCharacterTexture('board', 0x14532d, 0x4ade80);   // Dark green / light green for Job Board

    // Register 8-directional walking animations matching row frames in example-sprites
    const walkAnimations = [
      { key: 'walk_n', start: 0, end: 7 },
      { key: 'walk_s', start: 8, end: 15 },
      { key: 'walk_ne', start: 16, end: 23 },
      { key: 'walk_se', start: 24, end: 31 },
      { key: 'walk_e', start: 32, end: 39 },
      { key: 'walk_sw', start: 40, end: 47 },
      { key: 'walk_nw', start: 48, end: 55 },
      { key: 'walk_w', start: 56, end: 63 }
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

  /**
   * Generates a stylized isometric capsule texture representing a character/entity
   */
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
}
