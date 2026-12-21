import Phaser from 'phaser';
import { ProjectionType } from '../engine/projections/GridProjection';

// Shared Chest Texture Keys
export const SHARED_CHEST_2D_CLOSED = 'shared_chest_2d_closed';
export const SHARED_CHEST_2D_OPEN = 'shared_chest_2d_open';
export const SHARED_CHEST_ISO_CLOSED = 'shared_chest_iso_closed';
export const SHARED_CHEST_ISO_OPEN = 'shared_chest_iso_open';

// Shared Portal & Stairwell Texture Keys
export const SHARED_PORTAL_2D = 'shared_portal_2d';
export const SHARED_STAIRS_UP_2D = 'shared_stairs_up_2d';
export const SHARED_STAIRS_DOWN_2D = 'shared_stairs_down_2d';
export const SHARED_PORTAL_ISO = 'shared_portal_iso';
export const SHARED_STAIRS_UP_ISO = 'shared_stairs_up_iso';
export const SHARED_STAIRS_DOWN_ISO = 'shared_stairs_down_iso';

/**
 * Convenience helper that registers all shared interactive prop textures
 * (chests, portals, and stairwells) for the requested projection.
 */
export function registerSharedPropTextures(
  scene: Phaser.Scene,
  projection: ProjectionType | 'all' = 'all'
) {
  registerSharedChestTextures(scene, projection);
  registerSharedPortalTextures(scene, projection);
}

/**
 * Generates shared procedural closed & open chest textures tailored to the active
 * rendering projection (flat 2D orthographic or 2:1 isometric).
 */
export function registerSharedChestTextures(
  scene: Phaser.Scene,
  projection: ProjectionType | 'all' = 'all'
) {
  if (projection === 'orthographic' || projection === 'all') {
    createOrthoChestTextures(scene);
  }
  if (projection === 'isometric' || projection === 'all') {
    createIsoChestTextures(scene);
  }
}

/**
 * Generates shared procedural portal pad, stairs-up, and stairs-down textures
 * tailored to the active rendering projection (flat 2D orthographic or 2:1 isometric).
 */
export function registerSharedPortalTextures(
  scene: Phaser.Scene,
  projection: ProjectionType | 'all' = 'all'
) {
  if (projection === 'orthographic' || projection === 'all') {
    createOrthoPortalTextures(scene);
  }
  if (projection === 'isometric' || projection === 'all') {
    createIsoPortalTextures(scene);
  }
}

function makeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (g: Phaser.GameObjects.Graphics) => void
) {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

// ============================================================================
// 1. Chests (2D Orthographic & 2:1 Isometric)
// ============================================================================

function createOrthoChestTextures(scene: Phaser.Scene) {
  const s = 48;

  makeTexture(scene, SHARED_CHEST_2D_CLOSED, s, s, g => {
    g.fillStyle(0x000000, 0.38);
    g.fillRoundedRect(8, 17, 32, 22, 4);

    g.fillStyle(0x7c340b, 1);
    g.fillRoundedRect(9, 13, 30, 23, 4);

    g.fillStyle(0xa14612, 1);
    g.fillRoundedRect(10, 14, 28, 10, 3);

    g.lineStyle(1, 0x451a03, 0.85);
    g.lineBetween(10, 20, 38, 20);

    g.lineStyle(2, 0xfbbf24, 1);
    g.strokeRoundedRect(9, 13, 30, 23, 4);
    g.fillStyle(0xfbbf24, 1);
    g.fillRect(9, 23, 30, 3);
    g.fillRect(14, 13, 2, 23);
    g.fillRect(32, 13, 2, 23);

    g.fillStyle(0xfef08a, 1);
    g.fillRect(21, 21, 6, 7);
    g.fillStyle(0x78350f, 1);
    g.fillRect(23, 24, 2, 3);
  });

  makeTexture(scene, SHARED_CHEST_2D_OPEN, s, s, g => {
    g.fillStyle(0x000000, 0.38);
    g.fillRoundedRect(8, 19, 32, 21, 4);

    g.fillStyle(0x5c2407, 1);
    g.fillRoundedRect(9, 6, 30, 11, 3);
    g.fillStyle(0x78350f, 1);
    g.fillRect(11, 8, 26, 7);
    g.lineStyle(1.5, 0xd97706, 0.95);
    g.strokeRoundedRect(9, 6, 30, 11, 3);

    g.fillStyle(0xfbbf24, 1);
    g.fillRect(13, 15, 4, 3);
    g.fillRect(31, 15, 4, 3);

    g.fillStyle(0x7c340b, 1);
    g.fillRoundedRect(9, 17, 30, 20, 3);

    g.fillStyle(0x160c06, 1);
    g.fillRect(12, 19, 24, 13);
    g.fillStyle(0x27150a, 1);
    g.fillRect(13, 27, 22, 4);

    g.lineStyle(2, 0xd97706, 0.9);
    g.strokeRoundedRect(9, 17, 30, 20, 3);
    g.fillStyle(0xfbbf24, 0.9);
    g.fillRect(21, 33, 6, 4);
  });
}

function createIsoChestTextures(scene: Phaser.Scene) {
  const w = 64;
  const h = 64;

  makeTexture(scene, SHARED_CHEST_ISO_CLOSED, w, h, g => {
    g.fillStyle(0x000000, 0.42);
    g.fillEllipse(32, 50, 44, 18);

    g.fillStyle(0x6b2c0a, 1);
    g.beginPath();
    g.moveTo(14, 36);
    g.lineTo(32, 45);
    g.lineTo(32, 56);
    g.lineTo(14, 47);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x8c3c10, 1);
    g.beginPath();
    g.moveTo(32, 45);
    g.lineTo(50, 36);
    g.lineTo(50, 47);
    g.lineTo(32, 56);
    g.closePath();
    g.fillPath();

    g.fillStyle(0xb45309, 1);
    g.beginPath();
    g.moveTo(32, 24);
    g.lineTo(50, 33);
    g.lineTo(32, 42);
    g.lineTo(14, 33);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x7c340b, 1);
    g.beginPath();
    g.moveTo(14, 33);
    g.lineTo(32, 42);
    g.lineTo(32, 46);
    g.lineTo(14, 37);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x9a4212, 1);
    g.beginPath();
    g.moveTo(32, 42);
    g.lineTo(50, 33);
    g.lineTo(50, 37);
    g.lineTo(32, 46);
    g.closePath();
    g.fillPath();

    g.lineStyle(2, 0xfbbf24, 0.95);
    g.lineBetween(14, 36, 32, 45);
    g.lineBetween(32, 45, 50, 36);
    g.lineBetween(23, 29, 41, 38);
    g.lineBetween(32, 24, 50, 33);
    g.lineBetween(32, 24, 14, 33);

    g.fillStyle(0xfef08a, 1);
    g.fillRect(39, 41, 5, 6);
    g.lineStyle(1, 0x78350f, 1);
    g.strokeRect(39, 41, 5, 6);
  });

  makeTexture(scene, SHARED_CHEST_ISO_OPEN, w, h, g => {
    g.fillStyle(0x000000, 0.42);
    g.fillEllipse(32, 50, 44, 18);

    g.fillStyle(0x5c2407, 1);
    g.beginPath();
    g.moveTo(14, 36);
    g.lineTo(32, 27);
    g.lineTo(27, 14);
    g.lineTo(9, 23);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x78350f, 1);
    g.beginPath();
    g.moveTo(15, 34);
    g.lineTo(30, 26);
    g.lineTo(26, 17);
    g.lineTo(11, 24);
    g.closePath();
    g.fillPath();

    g.lineStyle(1.8, 0xd97706, 0.95);
    g.beginPath();
    g.moveTo(14, 36);
    g.lineTo(32, 27);
    g.lineTo(27, 14);
    g.lineTo(9, 23);
    g.closePath();
    g.strokePath();

    g.fillStyle(0x160c06, 1);
    g.beginPath();
    g.moveTo(32, 27);
    g.lineTo(50, 36);
    g.lineTo(32, 45);
    g.lineTo(14, 36);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x2a160b, 1);
    g.beginPath();
    g.moveTo(32, 29);
    g.lineTo(46, 36);
    g.lineTo(32, 41);
    g.lineTo(18, 36);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x6b2c0a, 1);
    g.beginPath();
    g.moveTo(14, 36);
    g.lineTo(32, 45);
    g.lineTo(32, 56);
    g.lineTo(14, 47);
    g.closePath();
    g.fillPath();

    g.fillStyle(0x8c3c10, 1);
    g.beginPath();
    g.moveTo(32, 45);
    g.lineTo(50, 36);
    g.lineTo(50, 47);
    g.lineTo(32, 56);
    g.closePath();
    g.fillPath();

    g.lineStyle(1.8, 0xd97706, 0.95);
    g.lineBetween(14, 36, 32, 45);
    g.lineBetween(32, 45, 50, 36);
    g.lineBetween(50, 36, 32, 27);

    g.fillStyle(0xfbbf24, 0.9);
    g.fillRect(39, 43, 5, 4);
  });
}

// ============================================================================
// 2. Portals & Stairwells Up / Down (2D Orthographic & 2:1 Isometric)
// ============================================================================

function createOrthoPortalTextures(scene: Phaser.Scene) {
  const s = 48;

  // Arcane Portal Pad (2D Top-Down)
  makeTexture(scene, SHARED_PORTAL_2D, s, s, g => {
    g.fillStyle(0x38bdf8, 0.25);
    g.fillCircle(24, 24, 20);
    g.lineStyle(2.5, 0x38bdf8, 0.95);
    g.strokeCircle(24, 24, 15);
    g.fillStyle(0xa855f7, 0.65);
    g.fillCircle(24, 24, 10);
    g.fillStyle(0xe0f2fe, 1);
    g.fillCircle(24, 24, 4);
  });

  // Stairwell Ascending / Up (2D Top-Down)
  // Steps rise northward toward a sunlit upper landing with subtle stone rails
  makeTexture(scene, SHARED_STAIRS_UP_2D, s, s, g => {
    // Stone stairwell surround / side balustrades
    g.fillStyle(0x1e293b, 1);
    g.fillRoundedRect(3, 3, s - 6, s - 6, 3);
    g.fillStyle(0x475569, 1);
    g.fillRect(4, 4, 5, s - 8);
    g.fillRect(s - 9, 4, 5, s - 8);

    // 5 ascending stone steps (darker at bottom entry -> brightest at top landing)
    const stepColors = [0x475569, 0x64748b, 0x94a3b8, 0xcbd5e1, 0xe2e8f0];
    const stepH = 7;
    const innerX = 9;
    const innerW = s - 18;
    for (let i = 0; i < 5; i++) {
      // i=0 bottom step, i=4 top sunlit landing
      const y = 35 - i * stepH;
      g.fillStyle(stepColors[i], 1);
      g.fillRect(innerX, y, innerW, stepH - 1);
      // Dark riser edge below each step
      g.fillStyle(0x0f172a, 0.85);
      g.fillRect(innerX, y + stepH - 1, innerW, 1.5);
    }

    // Subtle sunlit glow & crisp upward chevron at top landing
    g.fillStyle(0xfef08a, 0.22);
    g.fillRect(innerX, 6, innerW, 9);
    g.lineStyle(2, 0xf59e0b, 0.95);
    g.beginPath();
    g.moveTo(19, 14);
    g.lineTo(24, 9);
    g.lineTo(29, 14);
    g.strokePath();

    // Frame outline
    g.lineStyle(1.5, 0x94a3b8, 0.85);
    g.strokeRoundedRect(3, 3, s - 6, s - 6, 3);
  });

  // Stairwell Descending / Down (2D Top-Down)
  // Steps descend northward into deep recessed shadow
  makeTexture(scene, SHARED_STAIRS_DOWN_2D, s, s, g => {
    // Stone shaft border
    g.fillStyle(0x090d16, 1);
    g.fillRoundedRect(3, 3, s - 6, s - 6, 3);

    // Side stone walls
    g.fillStyle(0x334155, 1);
    g.fillRect(4, 4, 5, s - 8);
    g.fillRect(s - 9, 4, 5, s - 8);

    // 5 descending stone steps (bright top threshold -> dark subterranean pit)
    const stepColors = [0x94a3b8, 0x64748b, 0x475569, 0x273449, 0x111827];
    const stepH = 7;
    const innerX = 9;
    const innerW = s - 18;
    for (let i = 0; i < 5; i++) {
      // i=0 top bright entry step (bottom of tile), i=4 deepest shadow step (top of tile)
      const y = 35 - i * stepH;
      g.fillStyle(stepColors[i], 1);
      g.fillRect(innerX, y, innerW, stepH - 1);
      g.fillStyle(0x020617, 0.95);
      g.fillRect(innerX, y, innerW, 1.5);
    }

    // Deep recessed darkness & subtle downward chevron indicator
    g.fillStyle(0x020617, 0.72);
    g.fillRect(innerX, 5, innerW, 10);
    g.lineStyle(2, 0x38bdf8, 0.9);
    g.beginPath();
    g.moveTo(19, 9);
    g.lineTo(24, 14);
    g.lineTo(29, 9);
    g.strokePath();

    // Outer recessed rim
    g.lineStyle(1.5, 0x475569, 0.9);
    g.strokeRoundedRect(3, 3, s - 6, s - 6, 3);
  });
}

function createIsoPortalTextures(scene: Phaser.Scene) {
  const w = 64;
  const h = 64;

  // Arcane Portal Pad (2:1 Isometric)
  makeTexture(scene, SHARED_PORTAL_ISO, w, h, g => {
    g.fillStyle(0x38bdf8, 0.25);
    g.fillEllipse(32, 40, 48, 24);
    g.lineStyle(2.5, 0x38bdf8, 0.95);
    g.strokeEllipse(32, 40, 38, 19);
    g.fillStyle(0xa855f7, 0.65);
    g.fillEllipse(32, 40, 26, 13);
    g.fillStyle(0xe0f2fe, 1);
    g.fillEllipse(32, 40, 10, 5);
  });

  // Stairwell Ascending / Up (2:1 Isometric)
  // 4 stone steps rising up-right with sunlit treads and shaded masonry side
  makeTexture(scene, SHARED_STAIRS_UP_ISO, w, h, g => {
    // Base ground shadow
    g.fillStyle(0x000000, 0.38);
    g.fillEllipse(32, 50, 48, 20);

    // Draw 4 isometric steps from back-top (highest) to front-bottom (lowest)
    const steps = 4;
    for (let i = steps - 1; i >= 0; i--) {
      const rise = (i + 1) * 6;
      const offsetX = -10 + i * 7;
      const offsetY = 44 - i * 3.5;

      // Top tread (progressively lighter higher up)
      const treadColor = i === 3 ? 0xe2e8f0 : i === 2 ? 0xcbd5e1 : i === 1 ? 0x94a3b8 : 0x64748b;
      g.fillStyle(treadColor, 1);
      g.beginPath();
      g.moveTo(offsetX + 12, offsetY - rise);
      g.lineTo(offsetX + 26, offsetY + 7 - rise);
      g.lineTo(offsetX + 18, offsetY + 11 - rise);
      g.lineTo(offsetX + 4, offsetY + 4 - rise);
      g.closePath();
      g.fillPath();

      // Front-left riser face
      g.fillStyle(0x334155, 1);
      g.beginPath();
      g.moveTo(offsetX + 4, offsetY + 4 - rise);
      g.lineTo(offsetX + 18, offsetY + 11 - rise);
      g.lineTo(offsetX + 18, offsetY + 11);
      g.lineTo(offsetX + 4, offsetY + 4);
      g.closePath();
      g.fillPath();

      // Right side masonry face
      g.fillStyle(0x475569, 1);
      g.beginPath();
      g.moveTo(offsetX + 18, offsetY + 11 - rise);
      g.lineTo(offsetX + 26, offsetY + 7 - rise);
      g.lineTo(offsetX + 26, offsetY + 7);
      g.lineTo(offsetX + 18, offsetY + 11);
      g.closePath();
      g.fillPath();

      // Crisp tread outline
      g.lineStyle(1, 0x0f172a, 0.75);
      g.lineBetween(offsetX + 4, offsetY + 4 - rise, offsetX + 18, offsetY + 11 - rise);
      g.lineBetween(offsetX + 18, offsetY + 11 - rise, offsetX + 26, offsetY + 7 - rise);
    }

    // Subtle warm upward chevron above top landing
    g.lineStyle(2, 0xfbbf24, 0.95);
    g.beginPath();
    g.moveTo(31, 16);
    g.lineTo(36, 11);
    g.lineTo(41, 16);
    g.strokePath();
  });

  // Stairwell Descending / Down (2:1 Isometric)
  // Dark recessed diamond stairwell descending into underground shadow
  makeTexture(scene, SHARED_STAIRS_DOWN_ISO, w, h, g => {
    // Stone outer diamond rim
    g.fillStyle(0x475569, 1);
    g.beginPath();
    g.moveTo(32, 24);
    g.lineTo(58, 37);
    g.lineTo(32, 50);
    g.lineTo(6, 37);
    g.closePath();
    g.fillPath();

    // Recessed dark stairwell cavity
    g.fillStyle(0x020617, 1);
    g.beginPath();
    g.moveTo(32, 27);
    g.lineTo(52, 37);
    g.lineTo(32, 47);
    g.lineTo(12, 37);
    g.closePath();
    g.fillPath();

    // 4 descending stone treads stepping down into darkness
    const stepColors = [0x94a3b8, 0x64748b, 0x334155, 0x1e293b];
    for (let i = 0; i < 4; i++) {
      const t = i * 4.5;
      g.fillStyle(stepColors[i], 1);
      g.beginPath();
      g.moveTo(32 - t, 28 + t * 0.5);
      g.lineTo(48 - t, 36 + t * 0.5);
      g.lineTo(44 - t, 38 + t * 0.5);
      g.lineTo(28 - t, 30 + t * 0.5);
      g.closePath();
      g.fillPath();
    }

    // Outer stone bevel & subtle cyan downward chevron
    g.lineStyle(1.5, 0x94a3b8, 0.85);
    g.beginPath();
    g.moveTo(32, 24);
    g.lineTo(58, 37);
    g.lineTo(32, 50);
    g.lineTo(6, 37);
    g.closePath();
    g.strokePath();

    g.lineStyle(2, 0x38bdf8, 0.9);
    g.beginPath();
    g.moveTo(27, 19);
    g.lineTo(32, 24);
    g.lineTo(37, 19);
    g.strokePath();
  });
}
