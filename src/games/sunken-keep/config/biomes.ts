import { BiomeRegistry } from '../../../shared/engine';
import {
  SHARED_CHEST_2D_CLOSED,
  SHARED_CHEST_2D_OPEN,
  SHARED_PORTAL_2D,
  SHARED_STAIRS_DOWN_2D,
  SHARED_STAIRS_UP_2D
} from '../../../shared/assets';

const SHARED_2D_CHEST_VISUAL = {
  frame: SHARED_CHEST_2D_CLOSED,
  origin: { x: 0.5, y: 0.5 },
  targetWidth: 48,
  states: {
    closed: SHARED_CHEST_2D_CLOSED,
    open: SHARED_CHEST_2D_OPEN
  }
};

const SHARED_2D_PORTAL_VISUALS = {
  '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
  '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
  '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
};

export function createSunkenKeepBiomes(): BiomeRegistry {
  const registry = new BiomeRegistry({
    defaultOrigin: { x: 0.5, y: 0.5 },
    defaultTargetWidth: 48
  });

  // 1. Keep Courtyard Biome (2D Orthographic Top-Down)
  registry.register({
    id: 'keep-courtyard',
    name: 'Sunken Keep Courtyard',
    tileVisuals: {
      '...': { frame: 'sk_grass', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '---': { frame: 'sk_stone_path', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '~~~': { frame: 'sk_water_shallow', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '~xx': { frame: 'sk_water_deep', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#s1': { frame: 'sk_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#p1': { frame: 'sk_pillar', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*f1': { frame: 'sk_brazier', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': SHARED_2D_CHEST_VISUAL,
      ...SHARED_2D_PORTAL_VISUALS,
      'XXX': { frame: 'sk_pine', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'xxx': { frame: 'sk_pillar', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {
      k1: {
        family: 'k1',
        renderMode: 'modular',
        floorFrame: 'sk_wood_floor',
        facadeFloorFrame: 'sk_wood_facade_base',
        backWallFrame: 'sk_wall',
        roofFrame: 'sk_roof',
        facadeFrame: 'sk_roof_edge',
        doorFrame: 'sk_door'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 'sk_grass', weight: 0.85 }, { frame: 'sk_moss', weight: 0.15 }],
      barriers: [{ frame: 'sk_pine', weight: 1.0 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.45,
      farBarrierDensity: 0.72
    }
  });

  // 2. Sunken Crypt Biome (2D Orthographic Top-Down)
  registry.register({
    id: 'sunken-crypt',
    name: 'Sunken Crypt Vault',
    impassableBackdrop: true,
    tileVisuals: {
      '...': { frame: 'sk_crypt_floor', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '---': { frame: 'sk_crypt_runner', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '~~~': { frame: 'sk_water_shallow', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '~xx': { frame: 'sk_water_deep', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#s1': { frame: 'sk_crypt_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#p1': { frame: 'sk_pillar', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*f1': { frame: 'sk_brazier', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': SHARED_2D_CHEST_VISUAL,
      ...SHARED_2D_PORTAL_VISUALS,
      'XXX': { frame: 'sk_crypt_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {
      v1: {
        family: 'v1',
        renderMode: 'modular',
        floorFrame: 'sk_crypt_runner',
        facadeFloorFrame: 'sk_crypt_facade_base',
        backWallFrame: 'sk_crypt_wall',
        roofFrame: 'sk_crypt_roof',
        facadeFrame: 'sk_crypt_roof_edge',
        doorFrame: 'sk_door'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 'sk_void', weight: 1.0 }],
      barriers: [{ frame: 'sk_crypt_wall', weight: 0.5 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.3,
      farBarrierDensity: 0.55
    }
  });

  registry.setFallbackBiome('keep-courtyard');
  return registry;
}

