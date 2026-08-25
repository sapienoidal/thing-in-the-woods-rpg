import Phaser from 'phaser';
import { IsometricMap } from './IsometricMap';

export class Character {
  public name: string;
  public hp: number;
  public maxHp: number;
  public ap: number;
  public maxAp: number;
  public isoX: number;
  public isoY: number;
  public sprite: Phaser.GameObjects.Sprite;
  public isPlayer: boolean;

  // Archery AP States
  public isAiming: boolean = false;
  public drawTension: number = 0; // 0 to 100
  public aimTarget: Character | null = null;
  
  // Direction state (defaults to Southeast 'se' as per GDD)
  public currentDir: string = 'se';

  private scene: Phaser.Scene;
  private map: IsometricMap;

  // Suffix mapping array for frame lookup
  private directions = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

  constructor(
    scene: Phaser.Scene,
    map: IsometricMap,
    x: number,
    y: number,
    name: string,
    maxHp: number,
    maxAp: number,
    textureKey: string,
    isPlayer: boolean = false
  ) {
    this.scene = scene;
    this.map = map;
    this.isoX = x;
    this.isoY = y;
    this.name = name;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.maxAp = maxAp;
    this.ap = maxAp;
    this.isPlayer = isPlayer;

    const screenPos = this.map.gridToScreen(this.isoX, this.isoY);

    // Differentiate textures:
    // If it's a character key, we resolve it to the character_sprites sheet.
    // We then apply a color tint to distinguish between Player, Warden, Official, and Monsters.
    if (textureKey.endsWith('_hd')) {
      this.sprite = this.scene.add.sprite(screenPos.x, screenPos.y, textureKey);
      this.sprite.setScale(56 / this.sprite.height);
      this.sprite.setOrigin(0.5, 0.88);
    } else if (['player', 'monster', 'warden', 'official'].includes(textureKey)) {
      // Start with SE idle frame (global frame index 67 -> row 4, column 3)
      let initialFrame = 67; 
      
      if (textureKey === 'monster') {
        initialFrame = 68; // South idle (global frame index 68 -> row 4, column 4)
        this.currentDir = 's';
      }

      this.sprite = this.scene.add.sprite(screenPos.x, screenPos.y, 'character_sprites', initialFrame);
      this.sprite.setScale(0.65); // Scale characters to fit tiles nicely
      
      // Apply distinct color filters
      if (textureKey === 'monster') {
        this.sprite.setTint(0xef4444); // Red Crawler
      } else if (textureKey === 'warden') {
        this.sprite.setTint(0xeab308); // Gold Warden
      } else if (textureKey === 'official') {
        this.sprite.setTint(0x38bdf8); // Blue Official
      }
    } else {
      // Static environmental objects use simple image sprites
      this.sprite = this.scene.add.sprite(screenPos.x, screenPos.y, textureKey);
    }

    this.sprite.setOrigin(0.5, 0.85); // Shift Y origin down to align feet with isometric tiles
    this.updateDepth();
  }

  public setPosition(x: number, y: number) {
    this.isoX = x;
    this.isoY = y;
    const screenPos = this.map.gridToScreen(x, y);
    if (this.sprite) {
      this.sprite.setPosition(screenPos.x, screenPos.y);
      this.updateDepth();
    }
  }

  // Update depth so it sorts relative to tiles and other entities
  public updateDepth() {
    if (this.sprite && this.sprite.active) {
      this.sprite.depth = (this.isoX + this.isoY) * 10 + 5;
    }
  }

  // Helper: converts movement delta into 8-directional suffix string
  public calculateDirection(dx: number, dy: number): string {
    if (dx > 0 && dy > 0) return 'se';
    if (dx < 0 && dy > 0) return 'sw';
    if (dx < 0 && dy < 0) return 'nw';
    if (dx > 0 && dy < 0) return 'ne';
    if (dx === 0 && dy > 0) return 's';
    if (dx === 0 && dy < 0) return 'n';
    if (dx > 0 && dy === 0) return 'e';
    if (dx < 0 && dy === 0) return 'w';
    return this.currentDir;
  }

  // Rotate character facing angle
  public faceTowards(targetX: number, targetY: number) {
    const dx = targetX - this.isoX;
    const dy = targetY - this.isoY;
    const dir = this.calculateDirection(dx, dy);
    this.currentDir = dir;

    // Reset frame to matching idle index in Stand Still row (index starts at 64)
    if (this.sprite && this.sprite.active && this.sprite.anims) {
      const idx = this.directions.indexOf(dir);
      if (idx !== -1) {
        try {
          this.sprite.anims.stop();
          this.sprite.setFrame(64 + idx);
        } catch (e) {}
      }
    }
  }

  // Action: Move to adjacent tile, supporting optional completion callback
  public move(targetX: number, targetY: number, apCost: number = 2, onComplete?: () => void): boolean {
    if (this.hp <= 0 || !this.sprite || !this.sprite.active) return false;

    if (this.ap < apCost) {
      if (this.isPlayer) window.GameAPI.logAction(`Insufficient AP. Need ${apCost} AP to move.`, 'system');
      return false;
    }

    if (!this.map.isWalkable(targetX, targetY)) {
      if (this.isPlayer) window.GameAPI.logAction(`Tile [${targetX}, ${targetY}] is blocked.`, 'system');
      return false;
    }

    // Orient character direction
    const dx = targetX - this.isoX;
    const dy = targetY - this.isoY;
    const dir = this.calculateDirection(dx, dy);
    this.currentDir = dir;

    // Deduct AP
    this.ap -= apCost;
    this.isoX = targetX;
    this.isoY = targetY;

    // Play directional walk animation loop safely
    if (this.sprite && this.sprite.active && this.sprite.anims) {
      try {
        this.sprite.play(`walk_${dir}`, true);
      } catch (e) {}
    }

    // Slide sprite smoothly to target screen position
    const screenPos = this.map.gridToScreen(this.isoX, this.isoY);
    this.scene.tweens.add({
      targets: this.sprite,
      x: screenPos.x,
      y: screenPos.y,
      duration: 250,
      onUpdate: () => this.updateDepth(),
      onComplete: () => {
        this.updateDepth();
        
        // Return to stand still frame
        if (this.sprite && this.sprite.active && this.sprite.anims) {
          const idx = this.directions.indexOf(this.currentDir);
          if (idx !== -1) {
            try {
              this.sprite.anims.stop();
              this.sprite.setFrame(64 + idx);
            } catch (e) {}
          }
        }

        if (this.isPlayer) {
          window.GameAPI.logAction(`Moved to [${this.isoX}, ${this.isoY}]. Remaining AP: ${this.ap}`, 'action');
        }

        if (onComplete) {
          onComplete();
        }
      }
    });

    return true;
  }

  // Archery Action: Aim
  public aim(target: Character, apCost: number = 2): boolean {
    if (this.ap < apCost) {
      window.GameAPI.logAction(`Insufficient AP to Aim. Need ${apCost} AP.`, 'system');
      return false;
    }

    this.ap -= apCost;
    this.isAiming = true;
    this.aimTarget = target;
    
    // Turn to face target
    this.faceTowards(target.isoX, target.isoY);

    window.GameAPI.logAction(`${this.name} raises bow and marks target: ${target.name}. (AP Remaining: ${this.ap})`, 'combat');
    return true;
  }

  // Archery Action: Draw (builds tension)
  public drawBow(apCost: number = 3): boolean {
    if (!this.isAiming || !this.aimTarget) {
      window.GameAPI.logAction(`Must establish an Aim target before drawing the bow string.`, 'system');
      return false;
    }

    if (this.ap < apCost) {
      window.GameAPI.logAction(`Insufficient AP to Draw. Need ${apCost} AP.`, 'system');
      return false;
    }

    this.ap -= apCost;
    this.drawTension = Math.min(100, this.drawTension + 50);

    // Play drawing tension frame (Draw/Tension starts at frame 96)
    const idx = this.directions.indexOf(this.currentDir);
    if (idx !== -1) {
      this.sprite.anims.stop();
      this.sprite.setFrame(96 + idx);
    }

    window.GameAPI.logAction(`${this.name} draws the bow string. Tension: ${this.drawTension}%. (AP Remaining: ${this.ap})`, 'combat');
    return true;
  }

  // Archery Action: Release (fires shot)
  public releaseArrow(apCost: number = 3): boolean {
    if (!this.isAiming || !this.aimTarget) {
      window.GameAPI.logAction(`No target locked. Cannot release.`, 'system');
      return false;
    }

    if (this.ap < apCost) {
      window.GameAPI.logAction(`Insufficient AP to Release. Need ${apCost} AP.`, 'system');
      return false;
    }

    this.ap -= apCost;

    const target = this.aimTarget;
    const tension = this.drawTension;

    // Show release pose frame (Release starts at frame 112)
    const idx = this.directions.indexOf(this.currentDir);
    if (idx !== -1) {
      this.sprite.anims.stop();
      this.sprite.setFrame(112 + idx);
    }

    // Wait a brief moment to simulate the arrow release visually
    this.scene.time.delayedCall(200, () => {
      // Calculate hit probability and damage based on draw tension and distance
      const dist = Phaser.Math.Distance.Between(this.isoX, this.isoY, target.isoX, target.isoY);
      const hitChance = Math.max(30, Math.min(95, tension - dist * 5));
      const roll = Math.random() * 100;

      // Spawn projectile visual
      this.spawnArrowVisual(target, roll <= hitChance);

      // Return player back to idle stance frame
      const idleIdx = this.directions.indexOf(this.currentDir);
      if (idleIdx !== -1) {
        this.sprite.setFrame(64 + idleIdx);
      }
    });

    // Reset combat state variables
    this.isAiming = false;
    this.drawTension = 0;
    this.aimTarget = null;

    return true;
  }

  // Projectile animation
  private spawnArrowVisual(target: Character, isHit: boolean) {
    const startPos = this.map.gridToScreen(this.isoX, this.isoY);
    const endPos = this.map.gridToScreen(target.isoX, target.isoY);

    const arrow = this.scene.add.graphics();
    arrow.lineStyle(2, 0xeab308, 1);
    arrow.fillStyle(0xeab308, 1);
    arrow.strokeLineShape(new Phaser.Geom.Line(-10, 0, 10, 0));
    arrow.depth = 1000; // Force draw on top

    arrow.x = startPos.x;
    arrow.y = startPos.y - 12; // Height offset for firing chest level

    const angle = Phaser.Math.Angle.Between(startPos.x, startPos.y, endPos.x, endPos.y);
    arrow.rotation = angle;

    this.scene.tweens.add({
      targets: arrow,
      x: endPos.x,
      y: endPos.y - 12,
      duration: 350,
      onComplete: () => {
        arrow.destroy();
        if (isHit) {
          const dmg = Math.round(15 + Math.random() * 10);
          target.takeDamage(dmg);
          window.GameAPI.logAction(`🎯 SHOT HITS! Fired arrow struck ${target.name} for ${dmg} damage.`, 'combat');
        } else {
          window.GameAPI.logAction(`💨 SHOT MISSES! The arrow sails wide of ${target.name}.`, 'combat');
        }
      }
    });
  }

  public takeDamage(amount: number) {
    this.hp = Math.max(0, this.hp - amount);
    
    // Simple flash effect
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.2,
      yoyo: true,
      duration: 75,
      repeat: 2,
      onComplete: () => {
        this.sprite.alpha = 1;
        if (this.hp <= 0) {
          this.die();
        }
      }
    });
  }

  private die() {
    window.GameAPI.logAction(`💀 ${this.name} has fallen.`, 'combat');
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 90,
      alpha: 0,
      duration: 500,
      onComplete: () => {
        this.sprite.destroy();
      }
    });
  }

  public replenishAP() {
    this.ap = this.maxAp;
  }
}
