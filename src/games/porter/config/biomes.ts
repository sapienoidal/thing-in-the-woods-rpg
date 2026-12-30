import { BiomeRegistry } from '../../../shared/engine';
import {
  SHARED_CHEST_2D_CLOSED,
  SHARED_CHEST_2D_OPEN,
  SHARED_PORTAL_2D,
  SHARED_STAIRS_DOWN_2D,
  SHARED_STAIRS_UP_2D
} from '../../../shared/assets';

export function createPorterBiomes(): BiomeRegistry {
  const registry = new BiomeRegistry({
    defaultOrigin: { x: 0.5, y: 0.5 },
    defaultTargetWidth: 48
  });

  registry.register({
    id: 'maple-avenue',
    name: 'Maple Avenue Neighborhood',
    tileVisuals: {
      '...': { frame: 'pt_lawn', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '---': { frame: 'pt_sidewalk', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '-cr': { frame: 'pt_pm_sidewalk_cracked', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=rd': { frame: 'pt_asphalt', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=in': { frame: 'pt_intersection', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=cw': { frame: 'pt_crosswalk_ns', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=ce': { frame: 'pt_crosswalk_ew', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=bz': { frame: 'pt_zone_asphalt', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^1':  { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^t1': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*b1': { frame: 'pt_bench', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*fl': { frame: 'pt_flowers', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*tl': { frame: 'pt_signal_post', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*tb': { frame: 'pt_signal_post', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#cn': { frame: 'pt_cone', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#jk': { frame: 'pt_junk_pile', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#fn': { frame: 'pt_chain_fence', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#sm': { frame: 'pt_smokestack', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {
      // Origination Building: Sunlit Maple Dispatch Lobby (warm terracotta roof)
      d1: {
        family: 'd1',
        renderMode: 'modular',
        floorFrame: 'pt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_terracotta',
        facadeFrame: 'pt_roof_terracotta_edge',
        doorFrame: 'pt_glass_door'
      },
      // Destination Building: Shady Pines Studio (cool slate-teal roof)
      o1: {
        family: 'o1',
        renderMode: 'modular',
        floorFrame: 'pt_studio_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_slate',
        facadeFrame: 'pt_roof_slate_edge',
        doorFrame: 'pt_glass_door'
      },
      // Neighboring Brownstones / Shops
      h1: {
        family: 'h1',
        renderMode: 'modular',
        floorFrame: 'pt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_brownstone',
        facadeFrame: 'pt_roof_brownstone_edge',
        doorFrame: 'pt_glass_door'
      },
      // East Elm Expansion: Elm Street Bakery (warm honey-amber roof)
      b1: {
        family: 'b1',
        renderMode: 'modular',
        floorFrame: 'pt_bakery_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_bakery',
        facadeFrame: 'pt_roof_bakery_edge',
        doorFrame: 'pt_glass_door'
      },
      // West Birch Expansion: Birch Street Florist (plum-rose greenhouse roof)
      f1: {
        family: 'f1',
        renderMode: 'modular',
        floorFrame: 'pt_florist_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_florist',
        facadeFrame: 'pt_roof_florist_edge',
        doorFrame: 'pt_glass_door'
      },
      // West Cedar Street (Open from Start): Cedar Corner Diner (classic cherry-red roof & checkered floor)
      r1: {
        family: 'r1',
        renderMode: 'modular',
        floorFrame: 'pt_diner_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_diner',
        facadeFrame: 'pt_roof_diner_edge',
        doorFrame: 'pt_glass_door'
      },
      // East Cedar Street (Open from Start): Cedar Street Bus Depot (transit indigo-purple roof)
      s1: {
        family: 's1',
        renderMode: 'modular',
        floorFrame: 'pt_depot_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_depot',
        facadeFrame: 'pt_roof_depot_edge',
        doorFrame: 'pt_glass_door'
      },
      // North Grand Blvd Expansion: Metro Commerce Tower (modern steel-blue office building)
      t1: {
        family: 't1',
        renderMode: 'modular',
        floorFrame: 'pt_office_floor',
        facadeFloorFrame: 'pt_office_wall',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_office',
        facadeFrame: 'pt_roof_office_edge',
        doorFrame: 'pt_glass_door'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 'pt_lawn', weight: 1.0 }],
      barriers: [{ frame: 'pt_tree', weight: 0.7 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.35,
      farBarrierDensity: 0.65
    }
  });

  // Chapter 2: Port Mercer Harbor District (gritty streets, cracked sidewalks, rundown walk-up)
  registry.register({
    id: 'port-mercer',
    name: 'Port Mercer Harbor District',
    tileVisuals: {
      '...': { frame: 'pt_pm_lawn', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '---': { frame: 'pt_pm_sidewalk', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '-cr': { frame: 'pt_pm_sidewalk_cracked', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=rd': { frame: 'pt_pm_asphalt', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=in': { frame: 'pt_intersection', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=cw': { frame: 'pt_crosswalk_ns', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=ce': { frame: 'pt_crosswalk_ew', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=bz': { frame: 'pt_zone_asphalt', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^1':  { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^t1': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*b1': { frame: 'pt_bench', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*fl': { frame: 'pt_flowers', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#cn': { frame: 'pt_cone', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#jk': { frame: 'pt_junk_pile', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#fn': { frame: 'pt_chain_fence', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#sm': { frame: 'pt_smokestack', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {
      // Toby's Rundown 3-Story Walk-Up Lobby
      w1: {
        family: 'w1',
        renderMode: 'modular',
        floorFrame: 'pt_walkup_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_walkup',
        facadeFrame: 'pt_roof_walkup_edge',
        doorFrame: 'pt_glass_door'
      },
      // Sal's Corner Pet Food & Liquor Store
      l1: {
        family: 'l1',
        renderMode: 'modular',
        floorFrame: 'pt_liquor_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_liquor',
        facadeFrame: 'pt_roof_liquor_edge',
        doorFrame: 'pt_glass_door'
      },
      // Manny's Pawn & Repair
      p1: {
        family: 'p1',
        renderMode: 'modular',
        floorFrame: 'pt_pawn_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_pawn',
        facadeFrame: 'pt_roof_pawn_edge',
        doorFrame: 'pt_glass_door'
      },
      // Port Mercer Bus Terminal
      s1: {
        family: 's1',
        renderMode: 'modular',
        floorFrame: 'pt_depot_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_depot',
        facadeFrame: 'pt_roof_depot_edge',
        doorFrame: 'pt_glass_door'
      },
      // Rusty's Salvage & Junkyard (West Port Mercer)
      j1: {
        family: 'j1',
        renderMode: 'modular',
        floorFrame: 'pt_junkyard_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_junkyard',
        facadeFrame: 'pt_roof_junkyard_edge',
        doorFrame: 'pt_glass_door'
      },
      // Harbor Foundry & Smelter (East Port Mercer)
      f1: {
        family: 'f1',
        renderMode: 'modular',
        floorFrame: 'pt_factory_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_factory',
        facadeFrame: 'pt_roof_factory_edge',
        doorFrame: 'pt_glass_door'
      },
      // Gritty Harbor Tenements
      h1: {
        family: 'h1',
        renderMode: 'modular',
        floorFrame: 'pt_walkup_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_brownstone',
        facadeFrame: 'pt_roof_brownstone_edge',
        doorFrame: 'pt_glass_door'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 'pt_pm_lawn', weight: 1.0 }],
      barriers: [{ frame: 'pt_tree', weight: 0.7 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.4,
      farBarrierDensity: 0.7
    }
  });

  // Interior Biome for Toby's 3-Story Walk-Up (2nd & 3rd Floors)
  registry.register({
    id: 'toby-walkup',
    name: "Toby's Walk-Up Interior",
    impassableBackdrop: true,
    tileVisuals: {
      '...': { frame: 'pt_walkup_floor', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#w2': { frame: 'pt_walkup_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_walkup_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 'pt_walkup_wall', weight: 1.0 }],
      barriers: [{ frame: 'pt_walkup_wall', weight: 1.0 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.85,
      farBarrierDensity: 1.0
    }
  });

  // Chapter 2 Underground Sewer Labyrinth Biome
  registry.register({
    id: 'port-mercer-sewer',
    name: 'Port Mercer Sewer Tunnels',
    impassableBackdrop: true,
    tileVisuals: {
      '...': { frame: 'pt_sewer_floor', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#w2': { frame: 'pt_sewer_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '~sw': { frame: 'pt_sewer_water', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_sewer_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 'pt_sewer_wall', weight: 1.0 }],
      barriers: [{ frame: 'pt_sewer_wall', weight: 1.0 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.85,
      farBarrierDensity: 1.0
    }
  });

  // Chapter 3: Metro Midtown Downtown (Big Glass Skyscrapers & 4-Lane Expressways)
  registry.register({
    id: 'metro-midtown',
    name: 'Metro Midtown Downtown',
    tileVisuals: {
      '...': { frame: 'pt_lawn', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '---': { frame: 'pt_mt_plaza', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '-cr': { frame: 'pt_pm_sidewalk_cracked', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=rd': { frame: 'pt_mt_asphalt', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=in': { frame: 'pt_intersection', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=cw': { frame: 'pt_crosswalk_ns', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=ce': { frame: 'pt_crosswalk_ew', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=bz': { frame: 'pt_zone_asphalt', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^1':  { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^t1': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*b1': { frame: 'pt_bench', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*fl': { frame: 'pt_flowers', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#cn': { frame: 'pt_cone', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#w2': { frame: 'pt_mt_glass_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {
      t1: {
        family: 't1',
        renderMode: 'modular',
        floorFrame: 'pt_mt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_pinnacle',
        facadeFrame: 'pt_roof_pinnacle_edge',
        doorFrame: 'pt_glass_door'
      },
      v1: {
        family: 'v1',
        renderMode: 'modular',
        floorFrame: 'pt_mt_marble_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_vanguard',
        facadeFrame: 'pt_roof_vanguard_edge',
        doorFrame: 'pt_glass_door'
      },
      c1: {
        family: 'c1',
        renderMode: 'modular',
        floorFrame: 'pt_mt_marble_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_skyline',
        facadeFrame: 'pt_roof_skyline_edge',
        doorFrame: 'pt_glass_door'
      },
      g1: {
        family: 'g1',
        renderMode: 'modular',
        floorFrame: 'pt_mt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_galleria',
        facadeFrame: 'pt_roof_galleria_edge',
        doorFrame: 'pt_glass_door'
      },
      r1: {
        family: 'r1',
        renderMode: 'modular',
        floorFrame: 'pt_depot_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_rail',
        facadeFrame: 'pt_roof_rail_edge',
        doorFrame: 'pt_glass_door'
      },
      e1: {
        family: 'e1',
        renderMode: 'modular',
        floorFrame: 'pt_diner_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_deli',
        facadeFrame: 'pt_roof_deli_edge',
        doorFrame: 'pt_glass_door'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 'pt_lawn', weight: 1.0 }],
      barriers: [{ frame: 'pt_tree', weight: 0.7 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.4,
      farBarrierDensity: 0.7
    }
  });

  // Chapter 3 Underground Subway Concourse
  registry.register({
    id: 'midtown-subway',
    name: 'Midtown Subway Concourse',
    impassableBackdrop: true,
    tileVisuals: {
      '...': { frame: 'pt_mt_subway_floor', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#w2': { frame: 'pt_mt_subway_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_mt_subway_wall', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 'pt_mt_subway_wall', weight: 1.0 }],
      barriers: [{ frame: 'pt_mt_subway_wall', weight: 1.0 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.85,
      farBarrierDensity: 1.0
    }
  });

  // Chapter 4: Hawthorne Botanical Estate & Park Gala
  registry.register({
    id: 'botanical-estate',
    name: 'Hawthorne Botanical Estate',
    tileVisuals: {
      '...': { frame: 'pt_estate_lawn', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '---': { frame: 'pt_estate_path', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '-cr': { frame: 'pt_pm_sidewalk_cracked', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=rd': { frame: 'pt_estate_carriage', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=in': { frame: 'pt_estate_carriage', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=cw': { frame: 'pt_crosswalk_ns', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=ce': { frame: 'pt_crosswalk_ew', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '=bz': { frame: 'pt_estate_hedge', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^1':  { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '^t1': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*b1': { frame: 'pt_bench', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*fl': { frame: 'pt_flowers', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#hg': { frame: 'pt_estate_hedge', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#ft': { frame: 'pt_estate_fountain', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '-pk': { frame: 'pt_vendor_lot', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#tk': { frame: 'pt_vendor_lot', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#cn': { frame: 'pt_cone', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_tree', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {
      // Palm Court Conservatory (emerald glass conservatory)
      o1: {
        family: 'o1',
        renderMode: 'modular',
        floorFrame: 'pt_estate_marble',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_conservatory',
        facadeFrame: 'pt_roof_conservatory_edge',
        doorFrame: 'pt_glass_door'
      },
      // Orchid Banquet Hall (rose-tinted botanical glasshouse)
      f1: {
        family: 'f1',
        renderMode: 'modular',
        floorFrame: 'pt_florist_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_florist',
        facadeFrame: 'pt_roof_florist_edge',
        doorFrame: 'pt_glass_door'
      },
      // Rose Garden Wedding Pavilion (champagne-ivory canopy)
      b1: {
        family: 'b1',
        renderMode: 'modular',
        floorFrame: 'pt_bakery_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_wedding',
        facadeFrame: 'pt_roof_wedding_edge',
        doorFrame: 'pt_glass_door'
      },
      // Moonlight Jazz Gazebo (twilight-violet pavilion)
      s1: {
        family: 's1',
        renderMode: 'modular',
        floorFrame: 'pt_depot_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_depot',
        facadeFrame: 'pt_roof_depot_edge',
        doorFrame: 'pt_glass_door'
      },
      // Estate Shuttle Gatehouse (warm limestone lodge)
      d1: {
        family: 'd1',
        renderMode: 'modular',
        floorFrame: 'pt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_terracotta',
        facadeFrame: 'pt_roof_terracotta_edge',
        doorFrame: 'pt_glass_door'
      },
      // Cousin Toby's Roadside Garage (warm crimson-roofed service shop)
      r1: {
        family: 'r1',
        renderMode: 'modular',
        floorFrame: 'pt_diner_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_diner',
        facadeFrame: 'pt_roof_diner_edge',
        doorFrame: 'pt_glass_door'
      },
      // Mid-Density Brick Rowhouses & Arts Strip
      h1: {
        family: 'h1',
        renderMode: 'modular',
        floorFrame: 'pt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_brick_wall',
        roofFrame: 'pt_roof_brownstone',
        facadeFrame: 'pt_roof_brownstone_edge',
        doorFrame: 'pt_glass_door'
      },
      // High-Density Downtown Apex Financial Tower
      t1: {
        family: 't1',
        renderMode: 'modular',
        floorFrame: 'pt_mt_lobby_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_pinnacle',
        facadeFrame: 'pt_roof_pinnacle_edge',
        doorFrame: 'pt_glass_door'
      },
      // High-Density Downtown Skyline Exchange Plaza
      v1: {
        family: 'v1',
        renderMode: 'modular',
        floorFrame: 'pt_mt_marble_floor',
        facadeFloorFrame: 'pt_wall_footing',
        backWallFrame: 'pt_slate_wall',
        roofFrame: 'pt_roof_vanguard',
        facadeFrame: 'pt_roof_vanguard_edge',
        doorFrame: 'pt_glass_door'
      }
    },
    proceduralFill: {
      passableGround: [{ frame: 'pt_estate_lawn', weight: 1.0 }],
      barriers: [{ frame: 'pt_tree', weight: 0.75 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.45,
      farBarrierDensity: 0.75
    }
  });

  // Chapter 4 Underground Catering Prep Kitchen & Service Tunnels
  registry.register({
    id: 'estate-prep-kitchen',
    name: 'Estate Underground Prep Kitchen',
    impassableBackdrop: true,
    tileVisuals: {
      '...': { frame: 'pt_kitchen_floor', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '#w2': { frame: 'pt_kitchen_counter', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*c1': {
        frame: SHARED_CHEST_2D_CLOSED,
        origin: { x: 0.5, y: 0.5 },
        targetWidth: 48,
        states: {
          closed: SHARED_CHEST_2D_CLOSED,
          open: SHARED_CHEST_2D_OPEN
        }
      },
      '*p1': { frame: SHARED_PORTAL_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pu': { frame: SHARED_STAIRS_UP_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      '*pd': { frame: SHARED_STAIRS_DOWN_2D, origin: { x: 0.5, y: 0.5 }, targetWidth: 48 },
      'XXX': { frame: 'pt_kitchen_counter', origin: { x: 0.5, y: 0.5 }, targetWidth: 48 }
    },
    buildingVisuals: {},
    proceduralFill: {
      passableGround: [{ frame: 'pt_kitchen_counter', weight: 1.0 }],
      barriers: [{ frame: 'pt_kitchen_counter', weight: 1.0 }]
    },
    backdropOptions: {
      nearBarrierDensity: 0.85,
      farBarrierDensity: 1.0
    }
  });

  registry.setFallbackBiome('maple-avenue');
  return registry;
}
