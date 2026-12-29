import Phaser from 'phaser';
import { PorterScenarioConfig } from '../config/realms';

interface VaporPuff {
  ventX: number;
  ventY: number;
  driftX: number;
  driftY: number;
  baseRadius: number;
  phase: number;
  speed: number;
  /** Current world coordinates & effective radius updated every frame. */
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

/**
 * Real-time drifting industrial smog vapor clouds emitted by East Port Mercer factory smokestacks.
 * Clouds billow and pulse across adjacent factory sidewalks/streets, draining courier stamina on contact.
 */
export class SmogCloudSystem {
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private active: boolean = false;
  private graphics: Phaser.GameObjects.Graphics;
  private puffs: VaporPuff[] = [];
  private elapsedSec: number = 0;

  constructor(scene: Phaser.Scene, scenario: PorterScenarioConfig, tileSize: number) {
    this.scenario = scenario;
    this.tileSize = tileSize;
    this.graphics = scene.add.graphics().setDepth(1560);
    this.rebuildPuffs();
  }

  public setActive(active: boolean) {
    this.active = active;
    if (!active) {
      this.graphics.clear();
    }
  }

  public setScenario(scenario: PorterScenarioConfig) {
    if (this.scenario.id === scenario.id) return;
    this.scenario = scenario;
    this.rebuildPuffs();
  }

  public reset() {
    this.elapsedSec = 0;
    this.rebuildPuffs();
  }

  private rebuildPuffs() {
    this.puffs = [];
    this.graphics.clear();
    const vents = this.scenario.smogVents ?? [];
    const s = this.tileSize;

    vents.forEach((vent, vIdx) => {
      const vx = (vent.x + 0.5) * s;
      const vy = (vent.y + 0.5) * s;
      // 3 staggered vapor puffs per smokestack so plumes pulse smoothly with brief breathers
      for (let i = 0; i < 3; i++) {
        this.puffs.push({
          ventX: vx,
          ventY: vy,
          driftX: vent.driftX * s,
          driftY: vent.driftY * s,
          baseRadius: vent.radiusPx,
          phase: (vIdx * 0.27 + i * 0.33) % 1,
          speed: 0.16 + (vIdx % 2) * 0.025,
          x: vx,
          y: vy,
          radius: vent.radiusPx * 0.5,
          alpha: 0
        });
      }
    });
  }

  public update(deltaSec: number) {
    this.graphics.clear();
    if (!this.active || this.puffs.length === 0) return;

    this.elapsedSec += deltaSec;

    for (const p of this.puffs) {
      const t = (this.elapsedSec * p.speed + p.phase) % 1;
      const sway = Math.sin(this.elapsedSec * 1.6 + p.phase * Math.PI * 2) * 14;
      p.x = p.ventX + p.driftX * t + sway * (0.35 + t * 0.65);
      p.y = p.ventY + p.driftY * t;
      p.radius = p.baseRadius * (0.48 + 0.68 * t);

      // Fade in smoothly from the smokestack, peak across the sidewalk/road, then dissipate
      const env = t < 0.2 ? t / 0.2 : t > 0.72 ? (1 - t) / 0.28 : 1;
      p.alpha = Phaser.Math.Clamp(env, 0, 1);

      if (p.alpha <= 0.03) continue;

      // Outer hazy olive-slate plume
      this.graphics.fillStyle(0x657a55, 0.22 * p.alpha);
      this.graphics.fillCircle(p.x, p.y, p.radius);

      // Denser toxic core
      this.graphics.fillStyle(0x84cc16, 0.15 * p.alpha);
      this.graphics.fillCircle(p.x - p.radius * 0.16, p.y - p.radius * 0.1, p.radius * 0.66);

      // Subtle warning rim so players clearly read the vapor edge
      this.graphics.lineStyle(1.4, 0xa3e635, 0.26 * p.alpha);
      this.graphics.strokeCircle(p.x, p.y, p.radius * 0.92);
    }
  }

  /**
   * Returns 0..1 smog cloud density at the player's pixel coordinates.
   */
  public getSmogIntensityAt(px: number, py: number): number {
    if (!this.active || this.puffs.length === 0) return 0;
    let peak = 0;
    for (const p of this.puffs) {
      if (p.alpha < 0.18) continue;
      const dist = Phaser.Math.Distance.Between(px, py, p.x, p.y);
      if (dist < p.radius * 0.95) {
        const proximity = 1 - dist / (p.radius * 0.95);
        const val = Phaser.Math.Clamp(proximity * 1.45 * p.alpha, 0, 1);
        if (val > peak) peak = val;
      }
    }
    return peak;
  }
}
