import { SemanticTileRegistry } from '../../../shared/engine';

/**
 * Creates a Porter-scoped SemanticTileRegistry extending the shared 3-char grammar
 * with urban street, sidewalk, crosswalk, signal, and park codes.
 */
export function createPorterSemantics(): SemanticTileRegistry {
  const registry = new SemanticTileRegistry(true);

  registry.registerMany([
    // Sidewalks & Parks
    { code: '---', name: 'sidewalk', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '-cr', name: 'cracked_sidewalk', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '...', name: 'park_lawn', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '#w2', name: 'tenement_wall', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '^1', name: 'street_tree', walkable: false, apCost: 0, layer: 'object', occlusion: 'SILHOUETTE', elementalImpact: null },
    { code: '^t1', name: 'maple_tree', walkable: false, apCost: 0, layer: 'object', occlusion: 'SILHOUETTE', elementalImpact: null },
    { code: '*b1', name: 'park_bench', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '*fl', name: 'flower_bed', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },

    // Roadways & Crosswalks (walkable for Frogger-style crossing/jaywalking)
    { code: '=rd', name: 'asphalt_road', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '=in', name: 'intersection', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '=cw', name: 'crosswalk_ns', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '=ce', name: 'crosswalk_ew', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '=bz', name: 'delivery_zone_limit', walkable: false, apCost: 0, layer: 'ground', occlusion: null, elementalImpact: null },

    // Traffic Signals & Street Furniture
    { code: '*tl', name: 'traffic_signal', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '*tb', name: 'broken_signal', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '#cn', name: 'construction_cone', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },

    // Chapter 2 Industrial, Junkyard & Underground Sewer Props
    { code: '#jk', name: 'junk_pile', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '#fn', name: 'chain_link_fence', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '#sm', name: 'factory_smokestack', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '~sw', name: 'sewer_water', walkable: false, apCost: 0, layer: 'ground', occlusion: null, elementalImpact: null },

    // Chapter 4 Botanical Estate Props & Vendor Parking
    { code: '#hg', name: 'boxwood_hedge', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '#ft', name: 'marble_fountain', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null },
    { code: '-pk', name: 'vendor_parking', walkable: true, apCost: 1, layer: 'ground', occlusion: null, elementalImpact: null },
    { code: '#tk', name: 'food_truck_body', walkable: false, apCost: 0, layer: 'object', occlusion: null, elementalImpact: null }
  ]);

  return registry;
}
