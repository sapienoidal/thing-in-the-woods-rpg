import { BiomeRegistry } from '../../../shared/engine';
import {
  SHARED_CHEST_ISO_CLOSED,
  SHARED_CHEST_ISO_OPEN,
  SHARED_PORTAL_ISO,
  SHARED_STAIRS_DOWN_ISO,
  SHARED_STAIRS_UP_ISO
} from '../../../shared/assets';

const SHARED_ISO_CHEST_VISUAL = {
  frame: SHARED_CHEST_ISO_CLOSED,
  origin: { x: 0.5, y: 0.78 },
  targetWidth: 54,
  states: {
    closed: SHARED_CHEST_ISO_CLOSED,
    open: SHARED_CHEST_ISO_OPEN
  }
};

const SHARED_ISO_PORTAL_VISUALS = {
  '*p1': { frame: SHARED_PORTAL_ISO, origin: { x: 0.5, y: 0.65 }, targetWidth: 64 },
  '*pu': { frame: SHARED_STAIRS_UP_ISO, origin: { x: 0.5, y: 0.78 }, targetWidth: 64 },
  '*pd': { frame: SHARED_STAIRS_DOWN_ISO, origin: { x: 0.5, y: 0.68 }, targetWidth: 64 }
};

export function createThingInTheWoodsBiomes(): BiomeRegistry {
  const registry = new BiomeRegistry({
    defaultOrigin: { x: 0.5, y: 0.75 },
    defaultTargetWidth: 70
  });

  // 1. Village Biome
  registry.register({
    id: 'village',
    name: 'Oakhaven Village',
    tileVisuals: {
      '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
      '---': { frame: 6, origin: { x: 0.4710, y: 0.6710 }, targetWidth: 70 },
      '-1':  { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '-1-': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '-2':  { frame: 6, origin: { x: 0.4710, y: 0.6710 }, targetWidth: 70 },
      '-2-': { frame: 6, origin: { x: 0.4710, y: 0.6710 }, targetWidth: 70 },
      '_r1': { frame: 5, origin: { x: 0.4860, y: 0.6645 }, targetWidth: 70 },
      '#s1': { frame: 'stone_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
      '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
      '*f1': { frame: 'campfire_hd', origin: { x: 0.5585, y: 0.6355 }, targetWidth: 42 },
      '*w1': { frame: 'village_well_hd', origin: { x: 0.5121, y: 0.8755 }, targetWidth: 72 },
      '*s1': { frame: 'mystic_pool_hd', origin: { x: 0.5265, y: 0.7105 }, targetWidth: 70 },
      '*c1': SHARED_ISO_CHEST_VISUAL,
      ...SHARED_ISO_PORTAL_VISUALS,
      'XXX': { frame: 'stone_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
      'xxx': { frame: 'ancient_pillar_hd', origin: { x: 0.5650, y: 0.9430 }, targetWidth: 68 }
    },
    buildingVisuals: {
      h1: {
        family: 'h1',
        renderMode: 'composite',
        compositeAssetKey: 'timber_cottage_hd',
        compositeWidth: 120,
        compositeOrigin: { x: 0.5205, y: 0.8830 },
        floorFrame: 6,
        backWallFrame: 'stone_wall_hd'
      },
      b1: {
        family: 'b1',
        renderMode: 'composite',
        compositeAssetKey: 'blacksmith_forge_hd',
        compositeWidth: 110,
        compositeOrigin: { x: 0.5970, y: 0.7380 },
        floorFrame: 6,
        backWallFrame: 'stone_wall_hd'
      },
      m1: {
        family: 'm1',
        renderMode: 'composite',
        compositeAssetKey: 'market_stall_hd',
        compositeWidth: 96,
        compositeOrigin: { x: 0.5485, y: 0.8400 },
        floorFrame: 6,
        backWallFrame: 'stone_wall_hd'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 0, weight: 1.0 }],
      barriers: [
        { frame: 'stone_wall_hd', weight: 0.7 },
        { frame: 'gnarled_tree_hd', weight: 0.3 }
      ]
    },
    backdropOptions: {
      pathExtensionColumn: 7,
      pathExtensionFrame: 6
    }
  });

  // 2. Forest Edge Biome
  registry.register({
    id: 'forest-edge',
    name: 'Forest Edge Boundary',
    tileVisuals: {
      '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
      '---': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '-1':  { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '~~~': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      '~xx': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
      '^1':  { frame: 2, origin: { x: 0.5560, y: 0.6920 }, targetWidth: 70 },
      '^2':  { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
      '*f1': { frame: 'campfire_hd', origin: { x: 0.5585, y: 0.6355 }, targetWidth: 42 },
      '~s1': { frame: 'mystic_pool_hd', origin: { x: 0.5265, y: 0.7105 }, targetWidth: 70 },
      '*c1': SHARED_ISO_CHEST_VISUAL,
      ...SHARED_ISO_PORTAL_VISUALS,
      'XXX': { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
      'xxx': { frame: 2, origin: { x: 0.5560, y: 0.6920 }, targetWidth: 70 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 0, weight: 0.8 }, { frame: 2, weight: 0.2 }],
      barriers: [{ frame: 'gnarled_tree_hd', weight: 1.0 }]
    },
    backdropOptions: {
      pathExtensionColumn: 7,
      pathExtensionFrame: 5
    }
  });

  // 3. Deep Forest Biome
  registry.register({
    id: 'deep-forest',
    name: 'Deep Mystic Woods',
    tileVisuals: {
      '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
      '---': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '-1':  { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
      '*m1': { frame: 'glowing_mushroom_hd', origin: { x: 0.5235, y: 0.8445 }, targetWidth: 70 },
      '*c1': SHARED_ISO_CHEST_VISUAL,
      ...SHARED_ISO_PORTAL_VISUALS,
      '^1':  { frame: 2, origin: { x: 0.5560, y: 0.6920 }, targetWidth: 70 },
      '^2':  { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
      'XXX': { frame: 'gnarled_tree_hd', origin: { x: 0.5687, y: 0.9110 }, targetWidth: 110 },
      'xxx': { frame: 1, origin: { x: 0.5560, y: 0.6955 }, targetWidth: 70 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 0, weight: 0.7 }, { frame: 2, weight: 0.3 }],
      barriers: [{ frame: 'gnarled_tree_hd', weight: 1.0 }]
    },
    backdropOptions: {
      pathExtensionColumn: 7,
      pathExtensionFrame: 5
    }
  });

  // 4. Forest Temple Biome
  registry.register({
    id: 'forest-temple',
    name: 'Ancient Forest Temple Ruins',
    tileVisuals: {
      '...': { frame: 0, origin: { x: 0.6165, y: 0.6420 }, targetWidth: 70 },
      '---': { frame: 5, origin: { x: 0.4580, y: 0.6475 }, targetWidth: 70 },
      '_r1': { frame: 5, origin: { x: 0.4860, y: 0.6645 }, targetWidth: 70 },
      '#a1': { frame: 'ruin_arch_hd', origin: { x: 0.5700, y: 0.8040 }, targetWidth: 76 },
      '#p1': { frame: 'ancient_pillar_hd', origin: { x: 0.5650, y: 0.9430 }, targetWidth: 68 },
      '#s2': { frame: 'mossy_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
      '~s1': { frame: 'mystic_pool_hd', origin: { x: 0.5265, y: 0.7105 }, targetWidth: 70 },
      '*c1': SHARED_ISO_CHEST_VISUAL,
      ...SHARED_ISO_PORTAL_VISUALS,
      '*t1': { frame: 'ancient_totem', origin: { x: 0.5000, y: 0.8750 }, targetWidth: 64 },
      'XXX': { frame: 'mossy_wall_hd', origin: { x: 0.5360, y: 0.8585 }, targetWidth: 70 },
      'xxx': { frame: 'ancient_pillar_hd', origin: { x: 0.5650, y: 0.9430 }, targetWidth: 68 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 0, weight: 0.8 }, { frame: 5, weight: 0.2 }],
      barriers: [{ frame: 'mossy_wall_hd', weight: 0.8 }, { frame: 'ancient_pillar_hd', weight: 0.2 }]
    },
    backdropOptions: {
      pathExtensionColumn: 7,
      pathExtensionFrame: 5
    }
  });

  // 5. Deep Ocean Realm Backdrop Biome
  registry.register({
    id: 'deep-ocean',
    name: 'Impassable Deep Ocean',
    impassableBackdrop: true,
    tileVisuals: {
      '...': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      '---': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      '~~~': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      '~xx': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      'XXX': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 },
      'xxx': { frame: 'muddy_swamp_hd', origin: { x: 0.5230, y: 0.5100 }, targetWidth: 70 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 'muddy_swamp_hd', weight: 1.0 }],
      barriers: [{ frame: 'muddy_swamp_hd', weight: 1.0 }]
    }
  });

  registry.setFallbackBiome('village');
  return registry;
}

