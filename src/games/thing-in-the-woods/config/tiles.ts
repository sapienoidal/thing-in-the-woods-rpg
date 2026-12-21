import { StructureFootprint, TileMetadata } from '../../../shared/engine';

export const OBJECT_TILE_IDS: number[] = [
  1, 2, 3, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21
];

export const STRUCTURE_FOOTPRINTS: Record<number, StructureFootprint> = {
  18: { width: 2, height: 2, anchorOffsetX: 0.5, anchorOffsetY: 0.5 }, // timber_cottage (2x2)
  19: { width: 2, height: 2, anchorOffsetX: 0.5, anchorOffsetY: 0.5 }, // blacksmith_forge (2x2)
  20: { width: 2, height: 1, anchorOffsetX: 0.5, anchorOffsetY: 0.0 }, // market_stall (2x1)
  21: { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // village_well (1x1)
  17: { width: 2, height: 2, anchorOffsetX: 0.5, anchorOffsetY: 0.5 }, // mystic_pool (2x2)
  10: { width: 2, height: 1, anchorOffsetX: 0.5, anchorOffsetY: 0.0 }, // ruin_arch (2x1)
  9:  { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // ancient_pillar (1x1)
  14: { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // gnarled_tree (1x1)
  7:  { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }, // stone_wall (1x1)
  8:  { width: 1, height: 1, anchorOffsetX: 0.0, anchorOffsetY: 0.0 }  // mossy_wall (1x1)
};

export const TILE_METADATA: Record<number, TileMetadata> = {
  0:  { id: 0,  name: 'grass_flat',       walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  1:  { id: 1,  name: 'root_base',        walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  2:  { id: 2,  name: 'fern_cluster',     walkable: true,  occlusion: 'SILHOUETTE', apCost: 2, elevation: 0 },
  3:  { id: 3,  name: 'overgrown_ruin',   walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  4:  { id: 4,  name: 'stone_path',       walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  5:  { id: 5,  name: 'cobblestone_road', walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  6:  { id: 6,  name: 'muddy_swamp',      walkable: true,  occlusion: null,         apCost: 2, elevation: 0 },
  7:  { id: 7,  name: 'stone_wall',       walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 2 },
  8:  { id: 8,  name: 'mossy_wall',       walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 2 },
  9:  { id: 9,  name: 'ancient_pillar',   walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 2 },
  10: { id: 10, name: 'ruin_arch',        walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 2 },
  11: { id: 11, name: 'ruin_floor',       walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  12: { id: 12, name: 'broken_wall',      walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 1 },
  13: { id: 13, name: 'glowing_mushroom', walkable: true,  occlusion: 'SILHOUETTE', apCost: 1, elevation: 0 },
  14: { id: 14, name: 'gnarled_tree',     walkable: false, occlusion: 'SILHOUETTE', apCost: 0, elevation: 3 },
  15: { id: 15, name: 'campfire',         walkable: false, occlusion: null,         apCost: 0, elevation: 1 },
  16: { id: 16, name: 'ancient_totem',    walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 2 },
  17: { id: 17, name: 'mystic_pool',      walkable: true,  occlusion: null,         apCost: 1, elevation: 0 },
  18: { id: 18, name: 'timber_cottage',   walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 3 },
  19: { id: 19, name: 'blacksmith_forge', walkable: false, occlusion: 'KNOCKOUT',   apCost: 0, elevation: 2 },
  20: { id: 20, name: 'market_stall',     walkable: false, occlusion: 'SILHOUETTE', apCost: 0, elevation: 1 },
  21: { id: 21, name: 'village_well',     walkable: false, occlusion: null,         apCost: 0, elevation: 1 }
};

export const TILE_FRAME_MAPPING: Record<number, number | string> = {
  0: 0,
  1: 1,
  2: 2,
  3: 3,
  4: 5,
  5: 6,
  6: 'muddy_swamp_hd',
  7: 'stone_wall_hd',
  8: 'mossy_wall_hd',
  9: 'ancient_pillar_hd',
  10: 'ruin_arch_hd',
  11: 5,
  12: 'stone_wall_hd',
  13: 'glowing_mushroom_hd',
  14: 'gnarled_tree_hd',
  15: 'campfire_hd',
  16: 'ancient_totem',
  17: 'mystic_pool_hd',
  18: 'timber_cottage_hd',
  19: 'blacksmith_forge_hd',
  20: 'market_stall_hd',
  21: 'village_well_hd'
};

export const DEFAULT_TILE_ORIGINS: Record<number, { x: number; y: number }> = {
  0:  { x: 0.6165, y: 0.6420 },
  1:  { x: 0.5560, y: 0.6955 },
  2:  { x: 0.5560, y: 0.6920 },
  3:  { x: 0.5255, y: 0.6990 },
  4:  { x: 0.4580, y: 0.6475 },
  5:  { x: 0.4710, y: 0.6710 },
  6:  { x: 0.5230, y: 0.5100 },
  7:  { x: 0.5360, y: 0.8585 },
  8:  { x: 0.5360, y: 0.8585 },
  9:  { x: 0.5650, y: 0.9430 },
  10: { x: 0.5700, y: 0.8040 },
  11: { x: 0.4860, y: 0.6645 },
  12: { x: 0.5420, y: 0.8550 },
  13: { x: 0.5235, y: 0.8445 },
  14: { x: 0.5687, y: 0.9110 },
  15: { x: 0.5585, y: 0.6355 },
  16: { x: 0.5000, y: 0.8750 },
  17: { x: 0.5265, y: 0.7105 },
  18: { x: 0.5205, y: 0.8830 },
  19: { x: 0.5970, y: 0.7380 },
  20: { x: 0.5485, y: 0.8400 },
  21: { x: 0.5121, y: 0.8755 }
};

export const DEFAULT_TILE_WIDTHS: Record<number, number> = {
  0: 70, 1: 70, 2: 70, 3: 70, 4: 70, 5: 70, 6: 70,
  7: 70, 8: 70, 9: 70, 10: 70, 11: 70, 12: 70, 13: 70,
  14: 110, 15: 42, 16: 64, 17: 70, 18: 120, 19: 110, 20: 96, 21: 72
};

