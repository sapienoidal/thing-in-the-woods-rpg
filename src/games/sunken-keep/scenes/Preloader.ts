import Phaser from 'phaser';
import { registerSharedPropTextures } from '../../../shared/assets';

/**
 * Generates crisp 48x48 2D top-down orthographic textures procedurally
 * so the 2D grid showcase runs with zero external asset dependencies.
 */
export class SunkenKeepPreloader extends Phaser.Scene {
  constructor() {
    super('SunkenKeepPreloader');
  }

  create() {
    const s = 48;

    // 1. Grass & Moss ground tiles
    this.makeTile('sk_grass', s, g => {
      g.fillStyle(0x1f3a2c, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x274937, 1);
      g.fillRect(6, 8, 5, 3);
      g.fillRect(28, 22, 6, 3);
      g.fillRect(14, 34, 4, 3);
      g.fillStyle(0x162b20, 0.55);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('sk_moss', s, g => {
      g.fillStyle(0x1b3327, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x2f6b47, 0.7);
      g.fillCircle(14, 16, 7);
      g.fillCircle(32, 30, 8);
      g.fillStyle(0x4ade80, 0.25);
      g.fillCircle(32, 30, 3);
    });

    // 2. Stone Path & Wood Interior Floor
    this.makeTile('sk_stone_path', s, g => {
      g.fillStyle(0x334155, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x475569, 1);
      g.fillRoundedRect(3, 3, 20, 19, 3);
      g.fillRoundedRect(25, 3, 20, 19, 3);
      g.fillRoundedRect(3, 25, 28, 20, 3);
      g.fillRoundedRect(33, 25, 12, 20, 3);
      g.lineStyle(1, 0x1e293b, 0.9);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('sk_wood_floor', s, g => {
      g.fillStyle(0x4a3222, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(1, 0x2f1e13, 0.85);
      for (let y = 12; y < s; y += 12) {
        g.lineBetween(0, y, s, y);
      }
      g.lineBetween(24, 0, 24, 12);
      g.lineBetween(12, 12, 12, 24);
      g.lineBetween(34, 24, 34, 36);
      g.lineBetween(18, 36, 18, 48);
    });

    // Darker non-traversable facade wall footing (revealed under '#' when cutaway is active)
    this.makeTile('sk_wood_facade_base', s, g => {
      g.fillStyle(0x261810, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x1b110b, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.lineStyle(1.5, 0x3b2518, 0.8);
      g.strokeRect(3, 3, s - 6, s - 6);
      g.lineStyle(1, 0x120b07, 0.9);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // 3. Water Shallow & Deep
    this.makeTile('sk_water_shallow', s, g => {
      g.fillStyle(0x0c4a6e, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(2, 0x38bdf8, 0.45);
      g.lineBetween(8, 16, 22, 16);
      g.lineBetween(24, 30, 40, 30);
      g.lineBetween(10, 38, 20, 38);
    });

    this.makeTile('sk_water_deep', s, g => {
      g.fillStyle(0x082f49, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(2, 0x0ea5e9, 0.25);
      g.lineBetween(6, 14, 18, 14);
      g.lineBetween(26, 34, 42, 34);
    });

    // 4. Walls, Pillars & Modular Roofs
    this.makeTile('sk_wall', s, g => {
      g.fillStyle(0x1e293b, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x64748b, 1);
      g.fillRect(2, 2, s - 4, s - 12);
      g.fillStyle(0x94a3b8, 0.5);
      g.fillRect(2, 2, s - 4, 5);
      g.lineStyle(1.5, 0x0f172a, 0.9);
      g.strokeRect(2, 2, s - 4, s - 12);
      g.lineBetween(24, 2, 24, 20);
      g.lineBetween(12, 20, 12, 36);
      g.lineBetween(36, 20, 36, 36);
      g.lineBetween(2, 20, s - 2, 20);
    });

    this.makeTile('sk_roof', s, g => {
      g.fillStyle(0x5b21b6, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x6d28d9, 0.9);
      for (let y = 0; y < s; y += 12) {
        g.fillRect(2, y + 2, s - 4, 8);
      }
      g.lineStyle(1, 0x3b0764, 0.9);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Darker exterior roof eave / facade edge for non-traversable '#' perimeter cells
    this.makeTile('sk_roof_edge', s, g => {
      g.fillStyle(0x3b1278, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x4c1d95, 0.85);
      for (let y = 0; y < s; y += 12) {
        g.fillRect(2, y + 2, s - 4, 8);
      }
      g.lineStyle(1.5, 0x240747, 0.95);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('sk_door', s, g => {
      g.fillStyle(0x78350f, 1);
      g.fillRoundedRect(6, 12, 36, 24, 4);
      g.lineStyle(2, 0xf59e0b, 0.85);
      g.strokeRoundedRect(6, 12, 36, 24, 4);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(34, 24, 3);
    });

    this.makeTile('sk_pillar', s, g => {
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(24, 34, 30, 16);
      g.fillStyle(0x475569, 1);
      g.fillCircle(24, 22, 14);
      g.fillStyle(0x94a3b8, 1);
      g.fillCircle(24, 20, 10);
      g.fillStyle(0x38bdf8, 0.9);
      g.fillCircle(24, 20, 4);
    });

    this.makeTile('sk_pine', s, g => {
      g.fillStyle(0x000000, 0.3);
      g.fillCircle(24, 30, 16);
      g.fillStyle(0x14532d, 1);
      g.fillCircle(24, 24, 17);
      g.fillStyle(0x166534, 1);
      g.fillCircle(24, 21, 13);
      g.fillStyle(0x22c55e, 0.75);
      g.fillCircle(21, 18, 6);
    });

    // 5. Interactives (Brazier, Chest, Portal)
    this.makeTile('sk_brazier', s, g => {
      g.fillStyle(0xf97316, 0.22);
      g.fillCircle(24, 24, 20);
      g.fillStyle(0x334155, 1);
      g.fillCircle(24, 24, 11);
      g.fillStyle(0xf59e0b, 1);
      g.fillCircle(24, 23, 7);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(24, 22, 3.5);
    });

    // Shared projection-appropriate interactive prop textures (chests, portals, stairwells up/down)
    registerSharedPropTextures(this, 'orthographic');

    // 6. Crypt Realm Variants
    this.makeTile('sk_crypt_floor', s, g => {
      g.fillStyle(0x18181b, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(1, 0x27272a, 0.9);
      g.strokeRect(1, 1, s - 2, s - 2);
      g.fillStyle(0x27272a, 0.7);
      g.fillRect(6, 6, 16, 16);
      g.fillRect(26, 26, 16, 16);
    });

    this.makeTile('sk_crypt_runner', s, g => {
      g.fillStyle(0x27272a, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x581c87, 0.75);
      g.fillRect(6, 2, s - 12, s - 4);
      g.lineStyle(1.5, 0xc084fc, 0.45);
      g.strokeRect(8, 2, s - 16, s - 4);
    });

    this.makeTile('sk_crypt_wall', s, g => {
      g.fillStyle(0x09090b, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3f3f46, 1);
      g.fillRect(2, 2, s - 4, s - 10);
      g.lineStyle(1.5, 0x18181b, 1);
      g.strokeRect(2, 2, s - 4, s - 10);
      g.fillStyle(0x71717a, 0.45);
      g.fillRect(4, 4, s - 8, 5);
    });

    this.makeTile('sk_crypt_roof', s, g => {
      g.fillStyle(0x1e1b4b, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(1.5, 0x6366f1, 0.45);
      g.strokeRect(3, 3, s - 6, s - 6);
    });

    this.makeTile('sk_crypt_roof_edge', s, g => {
      g.fillStyle(0x110e2e, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(1.5, 0x4338ca, 0.4);
      g.strokeRect(3, 3, s - 6, s - 6);
    });

    this.makeTile('sk_crypt_facade_base', s, g => {
      g.fillStyle(0x141418, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x1f1f26, 1);
      g.fillRect(4, 4, s - 8, s - 8);
      g.lineStyle(1.5, 0x09090b, 0.95);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('sk_void', s, g => {
      g.fillStyle(0x09090b, 1);
      g.fillRect(0, 0, s, s);
    });

    // 7. Player Avatar (Top-Down Knight Token)
    this.makeTile('sk_hero', s, g => {
      g.fillStyle(0x000000, 0.4);
      g.fillCircle(24, 29, 14);
      g.fillStyle(0x0284c7, 1);
      g.fillCircle(24, 24, 14);
      g.lineStyle(2.5, 0xe0f2fe, 1);
      g.strokeCircle(24, 24, 14);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(24, 20, 6);
    });

    this.scene.start('SunkenKeepGameScene');
  }

  private makeTile(key: string, size: number, draw: (g: Phaser.GameObjects.Graphics) => void) {
    if (this.textures.exists(key)) return;
    const g = this.add.graphics();
    draw(g);
    g.generateTexture(key, size, size);
    g.destroy();
  }
}

