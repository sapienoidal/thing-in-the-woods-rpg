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
  isMean: boolean;
  lastBiteMs: number;
  ownerSprite: Phaser.GameObjects.Image;
  dogSprite: Phaser.GameObjects.Image;
}

interface CornerThug {
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  phase: number;
  label: string;
  lastHitMs: number;
  sprite: Phaser.GameObjects.Image;
}

export interface StreetHazardHit {
  kind: 'dog_bite' | 'thug';
  label: string;
}

/**
 * Neighborhood pedestrians walking dogs (friendly on Maple Ave, mean guard dogs in Port Mercer)
 * plus corner thugs hanging around street intersections in Chapter 2.
 */
export class PedestrianSystem {
  private scene: Phaser.Scene;
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private active: boolean = true;
  private walkers: DogWalker[] = [];
  private thugs: CornerThug[] = [];
  private leashGraphics: Phaser.GameObjects.Graphics;
  private hazardGraphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, scenario: PorterScenarioConfig, tileSize: number) {
    this.scene = scene;
    this.scenario = scenario;
    this.tileSize = tileSize;
    this.leashGraphics = scene.add.graphics().setDepth(1380);
    this.hazardGraphics = scene.add.graphics().setDepth(1375);
    this.reset();
  }

  public setActive(active: boolean) {
    this.active = active;
    if (!active) {
      this.clearAll();
      return;
    }
    if (this.walkers.length === 0 && this.thugs.length === 0) {
      this.reset();
    }
  }

  public setScenario(scenario: PorterScenarioConfig) {
    if (this.scenario.id === scenario.id) return;
    this.scenario = scenario;
    if (this.active) {
      this.reset();
    } else {
      this.clearAll();
    }
  }

  private clearAll() {
    for (const w of this.walkers) {
      w.ownerSprite?.destroy();
      w.dogSprite?.destroy();
    }
    this.walkers = [];
    for (const t of this.thugs) {
      t.sprite?.destroy();
    }
    this.thugs = [];
    this.leashGraphics.clear();
    this.hazardGraphics.clear();
  }

  public reset() {
    this.clearAll();
    if (!this.active) return;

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
      isMean: boolean;
    }> = this.scenario.grittyMode
      ? [
          // Port Mercer: 2 staggered aggressive guard dogs (cut in half from 4)
          { col: eCol, startRow: 24.5, minRow: 21.8, maxRow: 26.8, dir: -1, speed: 34, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_mean', isMean: true },
          { col: wCol, startRow: 14.8, minRow: 12.8, maxRow: 17.4, dir: -1, speed: 35, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_mean', isMean: true }
        ]
      : this.scenario.chapter === 'chapter3'
      ? [
          // Metro Midtown: brisk rush-hour commuters & city pups on wide sidewalks
          { col: eCol, startRow: 23.0, minRow: 19.2, maxRow: 28.4, dir: -1, speed: 40, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_white', isMean: false },
          { col: wCol, startRow: 24.5, minRow: 19.2, maxRow: 28.4, dir: 1, speed: 38, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_gold', isMean: false },
          { col: eCol, startRow: 37.5, minRow: 35.0, maxRow: 41.0, dir: -1, speed: 36, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_brown', isMean: false },
          { col: wCol, startRow: 38.0, minRow: 35.0, maxRow: 41.0, dir: 1, speed: 36, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_white', isMean: false }
        ]
      : [
          // Maple Avenue: friendly neighborhood dog walkers
          { col: eCol, startRow: 32.5, minRow: 31.4, maxRow: 37.3, dir: -1, speed: 28, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_gold', isMean: false },
          { col: eCol, startRow: 25.0, minRow: 22.6, maxRow: 27.6, dir: 1, speed: 26, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_brown', isMean: false },
          { col: eCol, startRow: 16.0, minRow: 13.6, maxRow: 18.6, dir: -1, speed: 30, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_white', isMean: false },
          { col: wCol, startRow: 34.5, minRow: 31.6, maxRow: 37.3, dir: -1, speed: 25, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_brown', isMean: false },
          { col: wCol, startRow: 24.0, minRow: 22.6, maxRow: 27.6, dir: 1, speed: 27, ownerTex: 'pt_ped_1', dogTex: 'pt_dog_gold', isMean: false },
          { col: wCol, startRow: 15.5, minRow: 13.6, maxRow: 18.6, dir: -1, speed: 26, ownerTex: 'pt_ped_2', dogTex: 'pt_dog_white', isMean: false }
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
        isMean: p.isMean,
        lastBiteMs: 0,
        ownerSprite,
        dogSprite
      });
    }

    // Spawn corner thugs in gritty neighborhoods (Chapter 2)
    if (this.scenario.grittyMode && this.scenario.thugCorners) {
      this.scenario.thugCorners.forEach((tc, idx) => {
        const ax = (tc.x + 0.5) * s;
        const ay = (tc.y + 0.5) * s;
        const sprite = this.scene.add.image(ax, ay, 'pt_thug').setOrigin(0.5, 0.5).setDepth(1405);
        this.thugs.push({
          x: ax,
          y: ay,
          anchorX: ax,
          anchorY: ay,
          phase: idx * 2.1,
          label: tc.label,
          lastHitMs: 0,
          sprite
        });
      });
    }
  }

  public update(deltaSec: number, timeMs: number) {
    this.leashGraphics.clear();
    this.hazardGraphics.clear();
    if (!this.active) return;

    const pulse = 0.72 + Math.sin(timeMs * 0.007) * 0.22;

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

      const wag = Math.sin(timeMs * (w.isMean ? 0.015 : 0.008) + i * 1.7) * (w.isMean ? 4.2 : 2.5);
      const dogX = w.x + w.sideOffset + wag;
      const dogY = w.y + w.dir * 16;

      w.ownerSprite.setPosition(w.x, w.y);
      w.dogSprite.setPosition(dogX, dogY);

      this.leashGraphics.lineStyle(1.5, w.isMean ? 0xf87171 : 0xd6d3d1, w.isMean ? 0.88 : 0.75);
      this.leashGraphics.lineBetween(w.x, w.y, dogX, dogY);

      if (w.isMean) {
        this.hazardGraphics.lineStyle(1.6, 0xf97316, 0.55 * pulse);
        this.hazardGraphics.strokeCircle(dogX, dogY, 15);
      }
    }

    for (const t of this.thugs) {
      const ang = timeMs * 0.0018 + t.phase;
      t.x = t.anchorX + Math.sin(ang) * 11;
      t.y = t.anchorY + Math.cos(ang * 1.6) * 8;
      t.sprite.setPosition(t.x, t.y);

      // Readable crimson danger perimeter around corner thugs
      this.hazardGraphics.fillStyle(0xef4444, 0.13 * pulse);
      this.hazardGraphics.fillCircle(t.x, t.y, 26);
      this.hazardGraphics.lineStyle(1.8, 0xf43f5e, 0.7 * pulse);
      this.hazardGraphics.strokeCircle(t.x, t.y, 26);
    }
  }

  /**
   * Personal-space brush: briefly eases player speed if squeezing right past a dog walker.
   */
  public getCrowdSpeedFactor(playerX: number, playerY: number): number {
    if (!this.active) return 1.0;
    for (const w of this.walkers) {
      const distOwner = Phaser.Math.Distance.Between(playerX, playerY, w.x, w.y);
      const distDog = Phaser.Math.Distance.Between(playerX, playerY, w.dogSprite.x, w.dogSprite.y);
      if (distOwner < 20 || distDog < 16) {
        return 0.72;
      }
    }
    return 1.0;
  }

  /**
   * Checks active Port Mercer street hazards (mean guard dogs and corner thugs).
   */
  public checkHazardCollision(playerX: number, playerY: number, nowMs: number): StreetHazardHit | null {
    if (!this.active || !this.scenario.grittyMode) return null;

    for (const t of this.thugs) {
      if (nowMs - t.lastHitMs < 3000) continue;
      if (Phaser.Math.Distance.Between(playerX, playerY, t.x, t.y) < 26) {
        t.lastHitMs = nowMs;
        return { kind: 'thug', label: t.label };
      }
    }

    for (const w of this.walkers) {
      if (!w.isMean || nowMs - w.lastBiteMs < 2200) continue;
      if (Phaser.Math.Distance.Between(playerX, playerY, w.dogSprite.x, w.dogSprite.y) < 20) {
        w.lastBiteMs = nowMs;
        return { kind: 'dog_bite', label: 'Mean Guard Dog' };
      }
    }

    return null;
  }
}
