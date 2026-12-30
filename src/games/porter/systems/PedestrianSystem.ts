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
  /** Optional waypoint patrol loop for wandering thugs (e.g. Midtown Subway Concourse). */
  patrolPoints?: Array<{ x: number; y: number }>;
  patrolIdx?: number;
  patrolSpeed?: number;
  sprite: Phaser.GameObjects.Image;
}

interface SubwayCommuter {
  x: number;
  y: number;
  axis: 'x' | 'y';
  minPos: number;
  maxPos: number;
  dir: 1 | -1;
  speed: number;
  sprite: Phaser.GameObjects.Image;
}

export interface StreetHazardHit {
  kind: 'dog_bite' | 'thug' | 'sous_chef';
  label: string;
}

/**
 * Neighborhood pedestrians walking dogs (friendly on Maple Ave, mean guard dogs in Port Mercer),
 * corner thugs, underground Midtown Subway commuters & wandering thug, plus Botanical Estate gala
 * guests & Underground Prep Kitchen chefs / frantic sous-chef rack.
 */
export class PedestrianSystem {
  private scene: Phaser.Scene;
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private active: boolean = true;
  private subwayMode: boolean = false;
  private kitchenMode: boolean = false;
  private lastFragileBumpMs: number = 0;
  private walkers: DogWalker[] = [];
  private commuters: SubwayCommuter[] = [];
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
      this.subwayMode = false;
      this.kitchenMode = false;
      this.clearAll();
      return;
    }
    if (this.walkers.length === 0 && this.commuters.length === 0 && this.thugs.length === 0) {
      this.reset();
    }
  }

  public setSubwayMode(enabled: boolean) {
    this.subwayMode = enabled;
    if (enabled) {
      this.kitchenMode = false;
      this.active = true;
      this.reset();
    }
  }

  public setKitchenMode(enabled: boolean) {
    this.kitchenMode = enabled;
    if (enabled) {
      this.subwayMode = false;
      this.active = true;
      this.reset();
    }
  }

  public setScenario(scenario: PorterScenarioConfig) {
    if (this.scenario.id === scenario.id) return;
    this.scenario = scenario;
    if (this.active && !this.subwayMode && !this.kitchenMode) {
      this.reset();
    } else if (!this.active) {
      this.clearAll();
    }
  }

  private clearAll() {
    for (const w of this.walkers) {
      w.ownerSprite?.destroy();
      w.dogSprite?.destroy();
    }
    this.walkers = [];
    for (const c of this.commuters) {
      c.sprite?.destroy();
    }
    this.commuters = [];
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

    // Underground Midtown Subway Concourse: commuters hurrying between stairwells + 1 wandering subway thug
    if (this.subwayMode) {
      const commuterPresets: Array<{
        axis: 'x' | 'y';
        fixedCoord: number;
        startPos: number;
        minPos: number;
        maxPos: number;
        dir: 1 | -1;
        speed: number;
        tex: string;
      }> = [
        // North concourse (NW <-> NE stairwells)
        { axis: 'x', fixedCoord: 4.3, startPos: 6.5, minPos: 4.2, maxPos: 17.5, dir: 1, speed: 54, tex: 'pt_ped_1' },
        { axis: 'x', fixedCoord: 2.8, startPos: 15.0, minPos: 4.2, maxPos: 17.5, dir: -1, speed: 48, tex: 'pt_npc_diane' },
        // South concourse (SW <-> SE stairwells)
        { axis: 'x', fixedCoord: 17.2, startPos: 7.5, minPos: 4.2, maxPos: 17.5, dir: 1, speed: 52, tex: 'pt_npc_devon' },
        { axis: 'x', fixedCoord: 18.6, startPos: 14.5, minPos: 4.2, maxPos: 17.5, dir: -1, speed: 46, tex: 'pt_ped_2' },
        // West & East connecting tunnels (N <-> S stairwells)
        { axis: 'y', fixedCoord: 4.3, startPos: 8.5, minPos: 4.5, maxPos: 16.8, dir: 1, speed: 50, tex: 'pt_npc_marcus' },
        { axis: 'y', fixedCoord: 17.3, startPos: 13.0, minPos: 4.5, maxPos: 16.8, dir: -1, speed: 50, tex: 'pt_npc_priya' }
      ];

      for (const p of commuterPresets) {
        const x = p.axis === 'x' ? p.startPos * s : p.fixedCoord * s;
        const y = p.axis === 'y' ? p.startPos * s : p.fixedCoord * s;
        const sprite = this.scene.add.image(x, y, p.tex).setOrigin(0.5, 0.5).setDepth(1400);
        this.commuters.push({
          x,
          y,
          axis: p.axis,
          minPos: p.minPos * s,
          maxPos: p.maxPos * s,
          dir: p.dir,
          speed: p.speed,
          sprite
        });
      }

      // Wandering Subway Thug patrolling around the central transfer hall & connector tunnels
      const patrolGrid = [
        { x: 8.2, y: 8.3 },
        { x: 13.4, y: 8.3 },
        { x: 13.4, y: 13.3 },
        { x: 10.9, y: 13.3 },
        { x: 10.9, y: 16.2 },
        { x: 10.9, y: 13.3 },
        { x: 8.2, y: 13.3 },
        { x: 8.2, y: 10.8 },
        { x: 10.9, y: 10.8 },
        { x: 10.9, y: 5.4 },
        { x: 10.9, y: 8.3 }
      ];
      const patrolPoints = patrolGrid.map(pt => ({ x: pt.x * s, y: pt.y * s }));
      const startPt = patrolPoints[0];
      const thugSprite = this.scene.add.image(startPt.x, startPt.y, 'pt_thug').setOrigin(0.5, 0.5).setDepth(1405);
      this.thugs.push({
        x: startPt.x,
        y: startPt.y,
        anchorX: startPt.x,
        anchorY: startPt.y,
        phase: 0,
        label: 'Subway Concourse',
        lastHitMs: 0,
        patrolPoints,
        patrolIdx: 1,
        patrolSpeed: 54,
        sprite: thugSprite
      });
      return;
    }

    // Chapter 4 Underground Catering Prep Kitchen: scurrying prep chefs + 1 frantic Sous-Chef rolling rack!
    if (this.kitchenMode) {
      const chefPresets: Array<{
        axis: 'x' | 'y';
        fixedCoord: number;
        startPos: number;
        minPos: number;
        maxPos: number;
        dir: 1 | -1;
        speed: number;
        tex: string;
      }> = [
        // North & South service hallways
        { axis: 'x', fixedCoord: 2.5, startPos: 6.5, minPos: 4.2, maxPos: 17.5, dir: 1, speed: 52, tex: 'pt_prep_chef' },
        { axis: 'x', fixedCoord: 14.5, startPos: 14.5, minPos: 4.2, maxPos: 17.5, dir: -1, speed: 50, tex: 'pt_prep_chef' },
        // West & East stair connector corridors
        { axis: 'y', fixedCoord: 3.5, startPos: 7.5, minPos: 4.2, maxPos: 13.5, dir: 1, speed: 46, tex: 'pt_prep_chef' },
        { axis: 'y', fixedCoord: 17.5, startPos: 11.5, minPos: 4.2, maxPos: 13.5, dir: -1, speed: 48, tex: 'pt_prep_chef' }
      ];

      for (const p of chefPresets) {
        const x = p.axis === 'x' ? p.startPos * s : p.fixedCoord * s;
        const y = p.axis === 'y' ? p.startPos * s : p.fixedCoord * s;
        const sprite = this.scene.add.image(x, y, p.tex).setOrigin(0.5, 0.5).setDepth(1400);
        this.commuters.push({
          x,
          y,
          axis: p.axis,
          minPos: p.minPos * s,
          maxPos: p.maxPos * s,
          dir: p.dir,
          speed: p.speed,
          sprite
        });
      }

      // Frantic Sous-Chef pushing a hot pan rack around the central cold-pantry island
      const patrolGrid = [
        { x: 8.5, y: 3.5 },
        { x: 13.5, y: 3.5 },
        { x: 13.5, y: 13.5 },
        { x: 8.5, y: 13.5 }
      ];
      const patrolPoints = patrolGrid.map(pt => ({ x: pt.x * s, y: pt.y * s }));
      const startPt = patrolPoints[0];
      const sousSprite = this.scene.add.image(startPt.x, startPt.y, 'pt_sous_chef').setOrigin(0.5, 0.5).setDepth(1405);
      this.thugs.push({
        x: startPt.x,
        y: startPt.y,
        anchorX: startPt.x,
        anchorY: startPt.y,
        phase: 0,
        label: 'Frantic Sous-Chef Rack',
        lastHitMs: 0,
        patrolPoints,
        patrolIdx: 1,
        patrolSpeed: 64,
        sprite: sousSprite
      });
      return;
    }

    // Chapter 4 Touring Circuit: Density-scaled pedestrians (calm West Park -> brisk Center Arts -> busy East Downtown!)
    if (this.scenario.chapter === 'chapter4') {
      const tourPresets: Array<{
        axis: 'x' | 'y';
        fixedCoord: number;
        startPos: number;
        minPos: number;
        maxPos: number;
        dir: 1 | -1;
        speed: number;
        tex: string;
      }> = [
        // Low-Density West Park: 1 relaxed stroller
        { axis: 'y', fixedCoord: 16.5, startPos: 20.0, minPos: 13.5, maxPos: 27.5, dir: 1, speed: 26, tex: 'pt_ped_1' },
        // Mid-Density Center Arts Row: 2 brisk pedestrians along Central Connector sidewalks
        { axis: 'y', fixedCoord: 26.5, startPos: 18.0, minPos: 13.0, maxPos: 28.0, dir: 1, speed: 36, tex: 'pt_npc_diane' },
        { axis: 'y', fixedCoord: 29.5, startPos: 24.0, minPos: 13.0, maxPos: 28.0, dir: -1, speed: 38, tex: 'pt_ped_2' },
        // High-Density East Downtown Plaza: 4 hustling office commuters (wobble fragile platters!)
        { axis: 'y', fixedCoord: 38.5, startPos: 16.0, minPos: 13.0, maxPos: 28.5, dir: 1, speed: 46, tex: 'pt_npc_marcus' },
        { axis: 'y', fixedCoord: 39.5, startPos: 26.0, minPos: 13.0, maxPos: 28.5, dir: -1, speed: 48, tex: 'pt_npc_priya' },
        { axis: 'x', fixedCoord: 12.5, startPos: 42.0, minPos: 38.5, maxPos: 47.5, dir: 1, speed: 44, tex: 'pt_npc_devon' },
        { axis: 'x', fixedCoord: 32.5, startPos: 45.0, minPos: 38.5, maxPos: 47.5, dir: -1, speed: 44, tex: 'pt_ped_1' }
      ];
      for (const g of tourPresets) {
        const x = g.axis === 'x' ? g.startPos * s : g.fixedCoord * s;
        const y = g.axis === 'y' ? g.startPos * s : g.fixedCoord * s;
        const sprite = this.scene.add.image(x, y, g.tex).setOrigin(0.5, 0.5).setDepth(1400);
        this.commuters.push({
          x,
          y,
          axis: g.axis,
          minPos: g.minPos * s,
          maxPos: g.maxPos * s,
          dir: g.dir,
          speed: g.speed,
          sprite
        });
      }
      return;
    }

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

    for (const c of this.commuters) {
      if (c.axis === 'x') {
        c.x += c.dir * c.speed * deltaSec;
        if (c.x <= c.minPos) {
          c.x = c.minPos;
          c.dir = 1;
        } else if (c.x >= c.maxPos) {
          c.x = c.maxPos;
          c.dir = -1;
        }
      } else {
        c.y += c.dir * c.speed * deltaSec;
        if (c.y <= c.minPos) {
          c.y = c.minPos;
          c.dir = 1;
        } else if (c.y >= c.maxPos) {
          c.y = c.maxPos;
          c.dir = -1;
        }
      }
      c.sprite.setPosition(c.x, c.y);
    }

    for (const t of this.thugs) {
      if (t.patrolPoints && t.patrolPoints.length >= 2) {
        const idx = t.patrolIdx ?? 1;
        const target = t.patrolPoints[idx];
        const dx = target.x - t.x;
        const dy = target.y - t.y;
        const dist = Math.hypot(dx, dy);
        const step = (t.patrolSpeed ?? 52) * deltaSec;
        if (dist <= step) {
          t.x = target.x;
          t.y = target.y;
          t.patrolIdx = (idx + 1) % t.patrolPoints.length;
        } else if (dist > 0.01) {
          t.x += (dx / dist) * step;
          t.y += (dy / dist) * step;
        }
      } else {
        const ang = timeMs * 0.0018 + t.phase;
        t.x = t.anchorX + Math.sin(ang) * 11;
        t.y = t.anchorY + Math.cos(ang * 1.6) * 8;
      }
      t.sprite.setPosition(t.x, t.y);

      // Readable crimson danger perimeter around thugs
      this.hazardGraphics.fillStyle(0xef4444, 0.13 * pulse);
      this.hazardGraphics.fillCircle(t.x, t.y, 26);
      this.hazardGraphics.lineStyle(1.8, 0xf43f5e, 0.7 * pulse);
      this.hazardGraphics.strokeCircle(t.x, t.y, 26);
    }
  }

  /**
   * Personal-space brush: briefly eases player speed if squeezing right past a pedestrian.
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
    for (const c of this.commuters) {
      if (Phaser.Math.Distance.Between(playerX, playerY, c.x, c.y) < 19) {
        return 0.76;
      }
    }
    return 1.0;
  }

  /**
   * Checks whether squeezing right into a gala guest or prep chef jostles a fragile catering tray.
   */
  public checkFragileCrowdBump(playerX: number, playerY: number, nowMs: number): boolean {
    if (!this.active || nowMs - this.lastFragileBumpMs < 2200) return false;
    for (const c of this.commuters) {
      if (Phaser.Math.Distance.Between(playerX, playerY, c.x, c.y) < 19) {
        this.lastFragileBumpMs = nowMs;
        return true;
      }
    }
    return false;
  }

  /**
   * Checks active hazards (Port Mercer mean dogs & corner thugs, Midtown Subway thug, & Prep Kitchen Sous-Chef rack).
   */
  public checkHazardCollision(playerX: number, playerY: number, nowMs: number): StreetHazardHit | null {
    if (!this.active || (!this.scenario.grittyMode && !this.subwayMode && !this.kitchenMode)) return null;

    for (const t of this.thugs) {
      if (nowMs - t.lastHitMs < 3000) continue;
      if (Phaser.Math.Distance.Between(playerX, playerY, t.x, t.y) < 26) {
        t.lastHitMs = nowMs;
        return { kind: this.kitchenMode ? 'sous_chef' : 'thug', label: t.label };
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
