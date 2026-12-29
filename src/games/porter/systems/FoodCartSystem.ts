import Phaser from 'phaser';
import { PorterScenarioConfig } from '../config/realms';

/**
 * Margo's Traveling Street Food Cart (Chapter 2: Port Mercer).
 * Stays mobile along clean sidewalks and crosswalks—intentionally avoiding both
 * the Canal St NW corner thug and the East factory smog belt—and pauses politely
 * whenever the courier walks up or clicks to order.
 */
export class FoodCartSystem {
  private scene: Phaser.Scene;
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private active: boolean = false;

  private waypointsPx: Array<{ x: number; y: number }> = [];
  private customRoute: Array<{ x: number; y: number }> | null = null;
  private labelText: string = "🌮 MARGO'S CART";
  private targetIdx: number = 1;
  private x: number = 0;
  private y: number = 0;
  private readonly speedPxPerSec = 44;

  private sprite?: Phaser.GameObjects.Image;
  private label?: Phaser.GameObjects.Text;
  private ringGraphics: Phaser.GameObjects.Graphics;
  private onClickCallback?: () => void;

  constructor(
    scene: Phaser.Scene,
    scenario: PorterScenarioConfig,
    tileSize: number,
    onClick?: () => void
  ) {
    this.scene = scene;
    this.scenario = scenario;
    this.tileSize = tileSize;
    this.onClickCallback = onClick;
    this.ringGraphics = scene.add.graphics().setDepth(1418);
    this.rebuildRoute();
  }

  public setActive(active: boolean) {
    this.active = active && this.waypointsPx.length >= 2;
    this.sprite?.setVisible(this.active);
    this.label?.setVisible(this.active);
    if (!this.active) {
      this.ringGraphics.clear();
    }
  }

  public setScenario(scenario: PorterScenarioConfig) {
    this.customRoute = null;
    this.labelText = "🌮 MARGO'S CART";
    this.scenario = scenario;
    this.rebuildRoute();
  }

  public setCustomRoute(route: Array<{ x: number; y: number }>, labelText: string) {
    this.customRoute = route;
    this.labelText = labelText;
    this.rebuildRoute();
    this.setActive(route.length >= 2);
  }

  public reset() {
    if (this.waypointsPx.length === 0) return;
    this.x = this.waypointsPx[0].x;
    this.y = this.waypointsPx[0].y;
    this.targetIdx = this.waypointsPx.length > 1 ? 1 : 0;
    this.syncVisuals();
  }

  private rebuildRoute() {
    const route = this.customRoute ?? this.scenario.foodCartRoute ?? [];
    const s = this.tileSize;
    this.waypointsPx = route.map(pt => ({ x: (pt.x + 0.5) * s, y: (pt.y + 0.5) * s }));

    if (this.waypointsPx.length < 2) {
      this.sprite?.destroy();
      this.sprite = undefined;
      this.label?.destroy();
      this.label = undefined;
      this.ringGraphics.clear();
      this.active = false;
      return;
    }

    this.x = this.waypointsPx[0].x;
    this.y = this.waypointsPx[0].y;
    this.targetIdx = 1;

    if (!this.sprite || !this.sprite.active) {
      this.sprite = this.scene.add
        .image(this.x, this.y, 'pt_food_cart')
        .setOrigin(0.5, 0.5)
        .setDepth(1430)
        .setInteractive({ useHandCursor: true });
      this.sprite.on('pointerdown', () => this.onClickCallback?.());
    }
    if (!this.label || !this.label.active) {
      this.label = this.scene.add
        .text(this.x, this.y - 24, this.labelText, {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: 'rgba(15, 118, 110, 0.9)',
          padding: { x: 4, y: 1.5 }
        })
        .setOrigin(0.5)
        .setDepth(1440);
    } else {
      this.label.setText(this.labelText);
    }

    this.syncVisuals();
  }

  private syncVisuals() {
    this.sprite?.setPosition(this.x, this.y);
    this.label?.setPosition(this.x, this.y - 24);
  }

  public update(deltaSec: number, timeMs: number, playerX: number, playerY: number, isDialogOpen: boolean) {
    this.ringGraphics.clear();
    if (!this.active || this.waypointsPx.length < 2) return;

    const distToPlayer = Phaser.Math.Distance.Between(playerX, playerY, this.x, this.y);
    const shouldPauseForCustomer = isDialogOpen || distToPlayer < 72;

    if (!shouldPauseForCustomer) {
      const target = this.waypointsPx[this.targetIdx];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      const step = this.speedPxPerSec * deltaSec;

      if (dist <= step) {
        this.x = target.x;
        this.y = target.y;
        this.targetIdx = (this.targetIdx + 1) % this.waypointsPx.length;
      } else if (dist > 0.01) {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        if (this.sprite) {
          this.sprite.setFlipX(dx < -1);
        }
      }
    }

    const bob = shouldPauseForCustomer ? 0 : Math.sin(timeMs * 0.012) * 1.2;
    this.sprite?.setPosition(this.x, this.y + bob);
    this.label?.setPosition(this.x, this.y - 24 + bob);

    // Subtle warm beacon ring so players spot the rolling food cart easily
    const pulse = 1 + Math.sin(timeMs * 0.006) * 0.14;
    this.ringGraphics.lineStyle(2, 0x14b8a6, shouldPauseForCustomer ? 0.95 : 0.6);
    this.ringGraphics.strokeCircle(this.x, this.y, (shouldPauseForCustomer ? 25 : 21) * pulse);
    if (shouldPauseForCustomer) {
      this.ringGraphics.fillStyle(0x14b8a6, 0.14);
      this.ringGraphics.fillCircle(this.x, this.y, 20 * pulse);
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  public getGridPosition(): { x: number; y: number } {
    return { x: this.x / this.tileSize, y: this.y / this.tileSize };
  }

  public isNearPlayer(playerX: number, playerY: number, maxDistPx: number): boolean {
    if (!this.active) return false;
    return Phaser.Math.Distance.Between(playerX, playerY, this.x, this.y) <= maxDistPx;
  }
}
