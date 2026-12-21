import Phaser from 'phaser';
import { PorterScenarioConfig } from '../config/realms';

interface DogWalker {
  x: number;
  y: number;
  minY: number;
  maxY: number;
  dir: 1 | -1;
  speed: number;
  sideOffset: number; // dog walks slightly beside owner
  ownerSprite: Phaser.GameObjects.Image;
  dogSprite: Phaser.GameObjects.Image;
}

/**
 * Friendly neighborhood pedestrians walking dogs along Maple Avenue's sidewalks.
 * Adds lively neighborhood ambiance and light sidewalk weaving without harsh penalties.
 */
export class PedestrianSystem {
  private scene: Phaser.Scene;
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private walkers: DogWalker[] = [];
  private leashGraphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, scenario: PorterScenarioConfig, tileSize: number) {
    this.scene = scene;
    this.scenario = scenario;
    this.tileSize = tileSize;
    this.leashGraphics = scene.add.graphics().setDepth(1380);
    this.reset();
  }

  public reset() {
    for (const w of this.walkers) {
      w.ownerSprite?.destroy();
      w.dogSprite?.destroy();
    }
    this.walkers = [];

    const s = this.tileSize;
    const wCol = this.scenario.westSidewalkCol;
    const eCol = this.scenario.eastSidewalkCol;

    const presets: Array<{
      col: number;
      startRow: number;
      minRow: number;
      maxRow: number;
      dir: 1 | -1;
      speed: number;
      ownerTex: string;
      dogTex: string;
    }> = [
      // Sunny East Sidewalk dog walkers
      { col: eCol, startRow: 32.5, minRow: 31.4, maxRow: 37.3, dir: -1, speed: 28, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_gold' },
      { col: eCol, startRow: 25.0, minRow: 22.6, maxRow: 27.6, dir: 1, speed: 26, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_brown' },
      { col: eCol, startRow: 16.0, minRow: 13.6, maxRow: 18.6, dir: -1, speed: 30, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_white' },
      // Shaded West Sidewalk dog walkers
      { col: wCol, startRow: 34.5, minRow: 31.6, maxRow: 37.3, dir: -1, speed: 25, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_brown' },
      { col: wCol, startRow: 24.0, minRow: 22.6, maxRow: 27.6, dir: 1, speed: 27, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_gold' },
      { col: wCol, startRow: 15.5, minRow: 13.6, maxRow: 18.6, dir: -1, speed: 26, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_white' }
    ];

    for (const p of presets) {
      const x = (p.col + 0.5) * s;
      const y = p.startRow * s;
      const sideOffset = p.col === wCol ? -10 : 10;

      const ownerSprite = this.scene.add.image(x, y, p.ownerTex).setOrigin(0.5, 0.5).setDepth(1400);
      const dogSprite = this.scene.add
        .image(x + sideOffset, y + p.dir * 16, p.dogTex)
        .setOrigin(0.5, 0.5)
        .setDepth(1395);

      this.walkers.push({
        x,
        y,
        minY: p.minRow * s,
        maxY: p.maxRow * s,
        dir: p.dir,
        speed: p.speed,
        sideOffset,
        ownerSprite,
        dogSprite
      });
    }
  }

  public update(deltaSec: number, timeMs: number) {
    this.leashGraphics.clear();
    this.leashGraphics.lineStyle(1.5, 0xd6d3d1, 0.75);

    for (let i = 0; i < this.walkers.length; i++) {
      const w = this.walkers[i];
      w.y += w.dir * w.speed * deltaSec;
      if (w.y <= w.minY) {
        w.y = w.minY;
        w.dir = 1;
      } else if (w.y >= w.maxY) {
        w.y = w.maxY;
        w.dir = -1;
      }

      const wag = Math.sin(timeMs * 0.008 + i * 1.7) * 2.5;
      const dogX = w.x + w.sideOffset + wag;
      const dogY = w.y + w.dir * 16;

      w.ownerSprite.setPosition(w.x, w.y);
      w.dogSprite.setPosition(dogX, dogY);

      this.leashGraphics.lineBetween(w.x, w.y, dogX, dogY);
    }
  }

  /**
   * Friendly personal-space brush: briefly eases player speed if squeezing right past a dog walker.
   */
  public getCrowdSpeedFactor(playerX: number, playerY: number): number {
    for (const w of this.walkers) {
      const distOwner = Phaser.Math.Distance.Between(playerX, playerY, w.x, w.y);
      const distDog = Phaser.Math.Distance.Between(playerX, playerY, w.dogSprite.x, w.dogSprite.y);
      if (distOwner < 20 || distDog < 16) {
        return 0.72;
      }
    }
    return 1.0;
  }
}
