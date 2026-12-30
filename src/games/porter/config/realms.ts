import {
  BiomeRegistry,
  RealmDefinition,
  RealmManager,
  RegionDefinition,
  SemanticTileRegistry
} from '../../../shared/engine';

import mapleAvenueRaw from '../data/segments/maple_avenue.segment.txt?raw';
import eastElmAnnexRaw from '../data/segments/east_elm_annex.segment.txt?raw';
import westBirchAnnexRaw from '../data/segments/west_birch_annex.segment.txt?raw';
import northGrandTowerRaw from '../data/segments/north_grand_tower.segment.txt?raw';
import streetStubRaw from '../data/segments/street_stub_6x4.segment.txt?raw';
import grandBlvdStubRaw from '../data/segments/grand_blvd_stub_6x6.segment.txt?raw';
import portMercerRaw from '../data/segments/port_mercer.segment.txt?raw';
import tobyFloor2Raw from '../data/segments/toby_floor2.segment.txt?raw';
import tobyFloor3Raw from '../data/segments/toby_floor3.segment.txt?raw';
import pmSewerMazeRaw from '../data/segments/pm_sewer_maze.segment.txt?raw';
import metroMidtownRaw from '../data/segments/metro_midtown.segment.txt?raw';
import midtownSubwayRaw from '../data/segments/midtown_subway.segment.txt?raw';
import botanicalEstateRaw from '../data/segments/botanical_estate.segment.txt?raw';
import estatePrepKitchenRaw from '../data/segments/estate_prep_kitchen.segment.txt?raw';

export type DeliveryRatingTier = 'excellent' | 'good' | 'fair' | 'poor' | 'abysmal';
export type PorterChapterId = 'chapter1' | 'chapter2' | 'chapter3' | 'chapter4';
export type PorterZoneId = 'zone_east_elm' | 'zone_west_birch' | 'zone_north_grand';
export type PorterLocationId =
  | 'cedar_bus_depot'
  | 'maple_dispatch'
  | 'shady_pines'
  | 'elm_bakery'
  | 'birch_florist'
  | 'cedar_diner'
  | 'metro_101'
  | 'metro_102'
  | 'metro_201'
  | 'metro_202'
  | 'metro_203'
  | 'pm_bus_terminal'
  | 'pm_pet_liquor'
  | 'pm_pawn_shop'
  | 'pm_toby_walkup'
  | 'pm_junkyard'
  | 'pm_factory'
  | 'mt_rail_terminal'
  | 'mt_espresso_deli'
  | 'mt_skyline_hub'
  | 'mt_galleria'
  | 'mt_pinnacle_401'
  | 'mt_pinnacle_402'
  | 'mt_pinnacle_403'
  | 'mt_vanguard_501'
  | 'mt_vanguard_502'
  | 'mt_vanguard_503'
  | 'es_shuttle_gate'
  | 'es_toby_truck'
  | 'es_wedding_pavilion'
  | 'es_jazz_gazebo'
  | 'es_conservatory_west'
  | 'es_conservatory_east';

export const CHAPTER1_BUS_TICKET_COST = 100;
export const CHAPTER2_RAIL_PASS_COST = 150;
export const CHAPTER2_MIN_PET_FEEDINGS = 3;
export const CHAPTER3_ESTATE_PASS_COST = 200;
export const CHAPTER4_REPUTATION_GOAL = 100;
export const CHAPTER1_INITIAL_BANK = 1;
export const CHAPTER1_INITIAL_HEALTH = 50;
export const BUS_DEPOT_POSTER_POS = { x: 19, y: 25 };
export const TOBY_TERRARIUM_POS = { x: 7, y: 2 };
export const TOBY_PET_FEED_BONUS = 12;

export type PorterFoodCounterId =
  | 'cedar_diner'
  | 'elm_bakery_pastry'
  | 'pm_pet_liquor'
  | 'pm_food_cart'
  | 'mt_espresso_deli'
  | 'mt_subway_cart'
  | 'es_toby_truck';

export interface PorterDinerMenuItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  healHp: number;
  restoreStamina: number;
  /** Shown only when the player is injured and cannot afford even the cheapest paid meal. */
  brokeFallback?: boolean;
  /** Grants an Exotic Critter Chow pack for Cousin Toby's 3rd-floor pets instead of healing. */
  isPetFood?: boolean;
}

export interface PorterFoodCounterConfig {
  id: PorterFoodCounterId;
  realmId?: string;
  venueName: string;
  npcName: string;
  npcRole: string;
  npcTexture: string;
  npcPos: { x: number; y: number };
  /** Walkable spot right in front of the counter where collapsed couriers wake up. */
  recoveryPos: { x: number; y: number };
  requiredZone?: PorterZoneId;
  menu: PorterDinerMenuItem[];
  minPaidCost: number;
  allowBrokeFallback: boolean;
  /** Shown as a small efficiency hint in the counter menu header. */
  valueTag: string;
  greetings: {
    low: (hp: number) => string;
    injured: (hp: number) => string;
    full: string;
  };
}

export const DINER_MENU: PorterDinerMenuItem[] = [
  {
    id: 'coffee_toast',
    name: '☕ Coffee & Buttered Toast',
    description: 'Quick pick-me-up at the counter.',
    cost: 2.5,
    healHp: 30,
    restoreStamina: 50
  },
  {
    id: 'maple_pancakes',
    name: '🥞 Maple Stack Pancakes',
    description: 'Hot off the griddle—patches up road bruises and refills stamina.',
    cost: 5.0,
    healHp: 65,
    restoreStamina: 100
  },
  {
    id: 'courier_special',
    name: '🍔 The Courier Special',
    description: 'Burger, fries, and a cold shake—back to 100% Health & Stamina.',
    cost: 8.0,
    healHp: 100,
    restoreStamina: 100
  },
  {
    id: 'water_icepack',
    name: '🧊 Tap Water & Ice Pack',
    description: '"On the house, kid—rough shift out there?" (Available when low on cash)',
    cost: 0,
    healHp: 25,
    restoreStamina: 40,
    brokeFallback: true
  }
];

export const BAKERY_PASTRY_MENU: PorterDinerMenuItem[] = [
  {
    id: 'almond_croissant',
    name: '🥐 Almond Croissant',
    description: 'Flaky, artisanal, and pricey—a light bite in a pinch.',
    cost: 4.0,
    healHp: 25,
    restoreStamina: 40
  },
  {
    id: 'berry_tart',
    name: '🧁 Artisanal Berry Tart',
    description: 'Boutique pastry counter favorite—convenient, though pricier per HP than the Diner.',
    cost: 7.5,
    healHp: 50,
    restoreStamina: 75
  },
  {
    id: 'pastry_espresso_flight',
    name: '🍰 Pastry Box & Espresso Flight',
    description: 'Rich sweets and double shots—convenient north-side fuel at boutique prices.',
    cost: 12.0,
    healHp: 80,
    restoreStamina: 100
  }
];

export const PET_LIQUOR_MENU: PorterDinerMenuItem[] = [
  {
    id: 'exotic_critter_chow',
    name: '🦎 Exotic Critter Chow',
    description: "Live crickets, greens & reptile mix for Cousin Toby's 3rd-floor walk-up pets!",
    cost: 5.5,
    healHp: 0,
    restoreStamina: 0,
    isPetFood: true
  },
  {
    id: 'neon_energy',
    name: '⚡ Harbor Volt Energy',
    description: 'Questionably neon corner-store boost—instant full stamina & light patch-up.',
    cost: 3.0,
    healHp: 20,
    restoreStamina: 100
  },
  {
    id: 'bodega_sub',
    name: '🥪 Corner Bodega Hero',
    description: 'Foil-wrapped deli sub from behind the counter—patches up street scrapes.',
    cost: 4.5,
    healHp: 55,
    restoreStamina: 80
  },
  {
    id: 'sink_water_pm',
    name: '🧊 Back-Sink Cup & Bandage',
    description: '"Rough night in Port Mercer, kid? Take this on the house." (Available when low on cash)',
    cost: 0,
    healHp: 20,
    restoreStamina: 35,
    brokeFallback: true
  }
];

export const FOOD_CART_MENU: PorterDinerMenuItem[] = [
  {
    id: 'ginger_smog_cooler',
    name: '🍵 Ginger-Mint Smog Cooler',
    description: 'Clears factory fumes right out of your lungs—instant full stamina & light recovery.',
    cost: 2.0,
    healHp: 15,
    restoreStamina: 100
  },
  {
    id: 'street_tacos',
    name: '🌮 Street Al Pastor Tacos',
    description: 'Hot off Margo’s mobile griddle—great value for patching up street scrapes on the run.',
    cost: 3.0,
    healHp: 40,
    restoreStamina: 75
  },
  {
    id: 'steaming_bao_pair',
    name: '🥟 Steaming Pork Bao Pair',
    description: 'Hearty harbor-district street food—heavy HP restore and full stamina without hiking back to Sal’s!',
    cost: 5.0,
    healHp: 75,
    restoreStamina: 100
  },
  {
    id: 'cart_cricket_cup',
    name: '🦎 Emergency Cricket Cup',
    description: "Backup pack of Exotic Critter Chow for Toby's 3F pets (a buck pricier than Sal's, handy on the go!).",
    cost: 6.5,
    healHp: 0,
    restoreStamina: 0,
    isPetFood: true
  }
];

export const MIDTOWN_DELI_MENU: PorterDinerMenuItem[] = [
  {
    id: 'double_espresso_mt',
    name: '☕ Midtown Double Espresso',
    description: 'High-octane espresso shot—instant full stamina for sprinting across 4-lane expressways.',
    cost: 3.0,
    healHp: 20,
    restoreStamina: 100
  },
  {
    id: 'pastrami_rye_mt',
    name: '🥪 Hot Pastrami on Rye',
    description: 'Midtown deli classic—solid HP recovery after brushing with fast downtown traffic.',
    cost: 5.5,
    healHp: 60,
    restoreStamina: 90
  },
  {
    id: 'executive_power_box',
    name: '🍱 Executive Power Bento',
    description: 'Full 100% Health & Stamina restoration for marathon skyscraper tower shifts.',
    cost: 9.0,
    healHp: 100,
    restoreStamina: 100
  },
  {
    id: 'deli_ice_water_mt',
    name: '🧊 Sparkling Water & Ice',
    description: '"Catch your breath, courier—Midtown traffic takes no prisoners." (Available when low on cash)',
    cost: 0,
    healHp: 25,
    restoreStamina: 45,
    brokeFallback: true
  }
];

export const SUBWAY_CART_MENU: PorterDinerMenuItem[] = [
  {
    id: 'subway_pretzel',
    name: '🥨 Hot Salted Soft Pretzel',
    description: 'Warm off Vera’s concourse cart—fast stamina recharge between expressway sprints.',
    cost: 2.5,
    healHp: 25,
    restoreStamina: 85
  },
  {
    id: 'subway_cold_brew',
    name: '☕ Concourse Cold Brew',
    description: 'Chilled rocket fuel for underground shortcut runners—instant full stamina!',
    cost: 3.0,
    healHp: 20,
    restoreStamina: 100
  },
  {
    id: 'subway_dumplings',
    name: '🥟 Steaming Subway Dumplings',
    description: 'Hearty concourse favorite—great HP recovery without heading back up to street level.',
    cost: 4.5,
    healHp: 65,
    restoreStamina: 100
  }
];

export const PORTER_FOOD_COUNTERS: Record<PorterFoodCounterId, PorterFoodCounterConfig> = {
  cedar_diner: {
    id: 'cedar_diner',
    realmId: 'maple-avenue-realm',
    venueName: 'Cedar Corner Diner',
    npcName: 'Gus',
    npcRole: 'Cedar Corner Short-Order Cook',
    npcTexture: 'pt_npc_gus',
    npcPos: { x: 7, y: 25 },
    recoveryPos: { x: 7, y: 26 },
    menu: DINER_MENU,
    minPaidCost: 2.5,
    allowBrokeFallback: true,
    valueTag: 'Best Value',
    greetings: {
      low: hp =>
        `"Whoa, rough run out there! You look bruised up (${hp}% HP). Grab a stool and get a hot meal in you before heading back into traffic."`,
      injured: hp =>
        `"Welcome to Cedar Corner Diner! You're at ${hp}% Health—order something off the griddle to patch yourself back up."`,
      full: `"Welcome to Cedar Corner Diner! You're looking healthy at 100% HP—grab a coffee, or switch to Lunch Deliveries if you're up for running hot orders across 4-lane Grand Blvd to Metro Commerce Tower!"`
    }
  },
  elm_bakery_pastry: {
    id: 'elm_bakery_pastry',
    realmId: 'maple-avenue-realm',
    venueName: 'Elm Street Bakery · Pastry Counter',
    npcName: 'Benny',
    npcRole: 'Artisanal Pastry Clerk',
    npcTexture: 'pt_npc_benny',
    npcPos: { x: 23, y: 6 },
    recoveryPos: { x: 23, y: 7 },
    requiredZone: 'zone_east_elm',
    menu: BAKERY_PASTRY_MENU,
    minPaidCost: 4.0,
    allowBrokeFallback: false,
    valueTag: 'Boutique Prices',
    greetings: {
      low: hp =>
        `"Goodness, you look wiped out (${hp}% HP)! Pastries aren't cheap like Gus's Diner down on Cedar, but a quick tart will keep you on your feet."`,
      injured: hp =>
        `"Welcome to the Elm Street pastry counter! Clara handles deliveries over at the left counter—care for an artisanal snack to top up your ${hp}% Health?"`,
      full: `"Fresh out of the oven! Clara's over at the left counter for deliveries & courier jobs, or grab a pastry here whenever you need a quick boost."`
    }
  },
  pm_pet_liquor: {
    id: 'pm_pet_liquor',
    realmId: 'port-mercer-realm',
    venueName: "Sal's Pet Food & Liquor",
    npcName: 'Sal',
    npcRole: 'Corner Pet-Supply & Bodega Owner',
    npcTexture: 'pt_npc_sal',
    npcPos: { x: 7, y: 24 },
    recoveryPos: { x: 7, y: 25 },
    menu: PET_LIQUOR_MENU,
    minPaidCost: 3.0,
    allowBrokeFallback: true,
    valueTag: 'Pet Food & Snacks',
    greetings: {
      low: hp =>
        `"Oof, Port Mercer chew you up already (${hp}% HP)? Grab a bodega hero—and don't forget Exotic Critter Chow for Toby's 3rd-floor reptiles!"`,
      injured: hp =>
        `"Welcome to Sal's Pet Food & Liquor! You're at ${hp}% Health. Need Exotic Critter Chow for Toby's walk-up, a quick sub, or a Port Mercer hustle?"`,
      full: `"Welcome to Sal's! Toby's cousin, right? Pick up Exotic Critter Chow here to haul up his 3-story walk-up—or check the Hustles tab if you want cash runs across Mercer Blvd!"`
    }
  },
  pm_food_cart: {
    id: 'pm_food_cart',
    realmId: 'port-mercer-realm',
    venueName: "Margo's Rolling Taco & Bao Cart",
    npcName: 'Margo',
    npcRole: 'Mobile Street-Food Vendor',
    npcTexture: 'pt_food_cart',
    npcPos: { x: 14, y: 27 },
    recoveryPos: { x: 7, y: 25 },
    menu: FOOD_CART_MENU,
    minPaidCost: 2.0,
    allowBrokeFallback: false,
    valueTag: 'Mobile Street Cart',
    greetings: {
      low: hp =>
        `"Whoa—rough scrape out there (${hp}% HP)! Good thing you caught me between blocks. I keep rolling to dodge the corner thugs and East-side factory smog—grab some hot bao!"`,
      injured: hp =>
        `"Fresh off the rolling griddle! You're at ${hp}% Health—want tacos, bao, or a ginger smog cooler before I push on to the next clean block?"`,
      full: `"Catching me on the move! I steer clear of the factory vapor clouds and Canal St thugs—grab a smog cooler or backup Critter Chow if you're heading up to Toby's!"`
    }
  },
  mt_espresso_deli: {
    id: 'mt_espresso_deli',
    realmId: 'metro-midtown-realm',
    venueName: 'Midtown Deli & Espresso',
    npcName: 'Nadia',
    npcRole: 'Midtown Express Deli Owner',
    npcTexture: 'pt_npc_nadia',
    npcPos: { x: 24, y: 38 },
    recoveryPos: { x: 24, y: 39 },
    menu: MIDTOWN_DELI_MENU,
    minPaidCost: 3.0,
    allowBrokeFallback: true,
    valueTag: 'Midtown Fuel',
    greetings: {
      low: hp =>
        `"Whoa—4-lane Exchange Blvd clip you (${hp}% HP)? Grab a hot pastrami or power bento, and remember the Subway stairs right on the corner bypass the worst traffic!"`,
      injured: hp =>
        `"Welcome to Midtown Deli & Espresso! You're at ${hp}% Health—grab a quick bite or check our Tower Deliveries tab for big corporate tips!"`,
      full: `"Welcome to Midtown Deli! Looking sharp at 100% HP—switch to Tower Deliveries if you're ready to run rush espresso up into Pinnacle Tower!"`
    }
  },
  mt_subway_cart: {
    id: 'mt_subway_cart',
    realmId: 'midtown-subway-realm',
    venueName: "Vera's Subway Pretzel & Dumpling Cart",
    npcName: 'Vera',
    npcRole: 'Subway Concourse Cart Vendor',
    npcTexture: 'pt_food_cart',
    npcPos: { x: 5, y: 3 },
    recoveryPos: { x: 24, y: 39 },
    menu: SUBWAY_CART_MENU,
    minPaidCost: 2.5,
    allowBrokeFallback: false,
    valueTag: 'Subway Cart',
    greetings: {
      low: hp =>
        `"Whoa—did the concourse thug or 4-lane traffic get you (${hp}% HP)? Grab steaming dumplings before you head back upstairs!"`,
      injured: hp =>
        `"Fresh pretzels and dumplings on wheels! You're at ${hp}% Health—I circle the outer concourse to stay away from the prowler in the center hall!"`,
      full: `"Smart taking the subway below the expressways! Need a pretzel or cold brew before popping up to the skyscrapers?"`
    }
  },
  es_toby_truck: {
    id: 'es_toby_truck',
    realmId: 'botanical-estate-realm',
    venueName: "Toby's Mobile Catering Truck",
    npcName: 'Cousin Toby',
    npcRole: 'Chaotic Pop-Up Catering Chef',
    npcTexture: 'pt_npc_toby',
    npcPos: { x: 26, y: 32 },
    recoveryPos: { x: 26, y: 31 },
    menu: [
      {
        id: 'toby_staff_espresso',
        name: '☕ Back-of-Truck Cold Brew',
        description: 'Family discount! Quick caffeine boost between gala courses.',
        cost: 2.0,
        healHp: 28,
        restoreStamina: 70
      },
      {
        id: 'toby_slider_box',
        name: '🍔 Extra Truffle Sliders',
        description: 'Hot off Toby’s flat-top—patches up golf-cart bumps fast.',
        cost: 4.0,
        healHp: 60,
        restoreStamina: 90
      },
      {
        id: 'toby_chef_feast',
        name: '🍽️ Chef’s Tasting Plate',
        description: 'Full banquet-grade recovery so you can haul fragile tiered trays.',
        cost: 6.5,
        healHp: 100,
        restoreStamina: 100
      },
      {
        id: 'toby_family_water',
        name: '💧 Staff Cooler Water & Breadstick (Free)',
        description: 'Cousin’s privilege when your wallet is dry.',
        cost: 0,
        healHp: 25,
        restoreStamina: 40,
        brokeFallback: true
      }
    ],
    minPaidCost: 2.0,
    allowBrokeFallback: true,
    valueTag: 'Family Discount',
    greetings: {
      low: hp =>
        `"Yikes, did a runaway catering golf cart clip you (${hp}% HP)?! Grab some sliders off the grill—I triple-booked the whole Botanical Estate and I NEED your steady hands!"`,
      injured: hp =>
        `"Cousin! You saved my lease AND my reptiles—now help me save my Catering Truck's reputation! Grab a bite (${hp}% HP) or check the Catering Orders tab!"`,
      full: `"Cousin!! Welcome to Hawthorne Botanical Estate! I accidentally triple-booked the Wedding Pavilion, Jazz Gazebo, and Grand Conservatory all tonight! Check Catering Orders to haul courses and boost our Truck Rep to 100 ★—and remember the Underground Prep Kitchen stairs right outside bypass the golf carts!"`
    }
  }
};

export interface PorterZoneConfig {
  id: PorterZoneId;
  name: string;
  description: string;
  /** Playable bounding box highlighted on the minimap when previewing a job that unlocks this zone. */
  highlightRect: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface PorterLocationConfig {
  id: PorterLocationId;
  /** Realm where this building lives (defaults to 'maple-avenue-realm'). */
  realmId?: string;
  /** True for buildings without a lobby NPC sprite (e.g., stairwell walk-up entrance). */
  isLandmarkOnly?: boolean;
  buildingName: string;
  shortLabel: string;
  npcName: string;
  npcRole: string;
  npcTexture: string;
  npcPos: { x: number; y: number };
  /** Walkable spot inside the lobby where the player stands when starting a job from here. */
  spawnPos: { x: number; y: number };
  /** Grid footprint of the building for minimap landmark rendering. */
  buildingRect: { minX: number; minY: number; maxX: number; maxY: number };
  /** Optional shared building identifier for multi-suite offices (deduplicates minimap footprint). */
  buildingGroup?: string;
  /** Optional suite/room number inside a multi-room office building (e.g. '101', '202'). */
  suiteNumber?: string;
  /** Optional main exterior entrance cell (used for outdoor guidance before stepping inside a large building). */
  entrancePos?: { x: number; y: number };
  markerColor: string;
  requiredZone?: PorterZoneId;
  deliveryResponses: Record<DeliveryRatingTier, string[]>;
}

export interface PorterJobLead {
  jobId: string;
  pitch: string;
}

export interface PorterJobConfig {
  id: string;
  chapter?: PorterChapterId;
  title: string;
  subtitle: string;
  originLocationId: PorterLocationId;
  destinationLocationId: PorterLocationId;
  requiredZones: PorterZoneId[];
  defaultWeather: 'hot' | 'mild' | 'cold';
  parTimeSec: number;
  basePay: number;
  maxTip: number;
  packageName: string;
  packageNote: string;
  pickupGreeting: string;
  hazardTags: string[];
  brokenIntersections?: string[];
  /** True for delicate tiered cakes / champagne towers in Ch. 4: bumps & crowds deal extra condition damage. */
  fragileCargo?: boolean;
  /** True for one-time story deliveries (e.g. Toby's lease renewal) that retire once completed. */
  oneTime?: boolean;
  /** Optional outbound parcel offered right at the destination building upon delivery. */
  outboundJob?: PorterJobLead;
  /** Optional tips / rumors shared by the destination NPC about other open courier jobs. */
  jobTips?: PorterJobLead[];
}

export interface PorterScenarioConfig {
  id: string;
  chapter?: PorterChapterId;
  realmId: string;
  title: string;
  subtitle: string;
  mapCols: number;
  mapRows: number;
  westSidewalkCol: number;
  southboundLaneCol: number;
  northboundLaneCol: number;
  eastSidewalkCol: number;
  /** Optional multi-lane N/S avenue overrides (e.g. 4-lane Midtown Express Ave). */
  southboundCols?: number[];
  northboundCols?: number[];
  avenueSpeedMultiplier?: number;
  defaultWeather: 'hot' | 'mild' | 'cold';
  parTimeSec: number;
  basePay: number;
  maxTip: number;
  /** Columns that are cast in shade vs direct sun on sidewalks. */
  shadedCols: number[];
  sunnyCols: number[];
  /** Gritty Chapter 2 street modifiers: meaner dogs, corner thugs, red-light runners, factory smog & mobile cart. */
  grittyMode?: boolean;
  /** Chapter 4 Botanical Estate modifiers: unsignalized golf carts & catering shuttles, gala crowds, no city traffic tickets. */
  estateMode?: boolean;
  redLightRunnerChance?: number;
  thugCorners?: Array<{ x: number; y: number; label: string }>;
  smogVents?: Array<{ x: number; y: number; driftX: number; driftY: number; radiusPx: number; label: string }>;
  foodCartRoute?: Array<{ x: number; y: number }>;
  /** Cross-streets to traverse heading north/south. */
  intersections: Array<{
    id: string;
    streetName: string;
    centerY: number;
    westboundRows: number[];
    eastboundRows: number[];
    initialPhaseOffsetSec: number;
    nsGreenDurationSec: number;
    ewGreenDurationSec: number;
    yellowDurationSec: number;
    speedMultiplier?: number;
    requiredZone?: PorterZoneId;
    broken?: boolean;
  }>;
}

export const PORTER_ZONES: Record<PorterZoneId, PorterZoneConfig> = {
  zone_east_elm: {
    id: 'zone_east_elm',
    name: 'East Elm Street',
    description: 'Clears the East Elm barricade, opening the sunny approach to Elm Street Bakery.',
    highlightRect: { minX: 16, minY: 5, maxX: 25, maxY: 13 }
  },
  zone_west_birch: {
    id: 'zone_west_birch',
    name: 'West Birch Street',
    description: 'Clears the West Birch barricade, opening the leafy stretch to Birch Street Florist.',
    highlightRect: { minX: 0, minY: 14, maxX: 9, maxY: 22 }
  },
  zone_north_grand: {
    id: 'zone_north_grand',
    name: 'Grand Blvd & Metro Tower',
    description:
      'Clears the North Maple barricade, opening the fast 4-lane Grand Blvd crossing and Metro Commerce Tower office suites.',
    highlightRect: { minX: 10, minY: -19, maxX: 26, maxY: 4 }
  }
};

export const PORTER_LOCATIONS: Record<PorterLocationId, PorterLocationConfig> = {
  cedar_bus_depot: {
    id: 'cedar_bus_depot',
    buildingName: 'Cedar Street Bus Depot',
    shortLabel: 'Bus Depot',
    npcName: 'Wanda',
    npcRole: 'Port Mercer Express Ticket Clerk',
    npcTexture: 'pt_npc_wanda',
    npcPos: { x: 18, y: 24 },
    spawnPos: { x: 18, y: 26 },
    buildingRect: { minX: 16, minY: 23, maxX: 20, maxY: 27 },
    markerColor: '#a855f7',
    deliveryResponses: {
      excellent: ['Right on schedule for the express coach!'],
      good: ['Nice hustle getting over to Cedar Depot!'],
      fair: ['Made it before boarding!'],
      poor: ['Cutting it close on that bus schedule!'],
      abysmal: ['The coach nearly left without you!']
    }
  },
  maple_dispatch: {
    id: 'maple_dispatch',
    buildingName: 'Maple Dispatch',
    shortLabel: 'Dispatch',
    npcName: 'Mina',
    npcRole: 'Maple Dispatch Clerk',
    npcTexture: 'pt_npc_mina',
    npcPos: { x: 17, y: 34 },
    spawnPos: { x: 17, y: 36 },
    buildingRect: { minX: 15, minY: 33, maxX: 19, maxY: 37 },
    markerColor: '#f59e0b',
    deliveryResponses: {
      excellent: [
        'Back on the board ahead of the clock and spotless! That is textbook Dispatch hustle.',
        'Crisp, clean, and lightning fast—you just set the pace for the whole neighborhood!',
        'Immaculate run! Logging this straight to the top of the dispatch board.'
      ],
      good: [
        'Solid return trip! Right on pace and everything made it back intact.',
        'Nice work out there—steady route and clean handoff.',
        'Good hustle! A couple seconds shaved off and that is gold-standard.'
      ],
      fair: [
        'Made it back in one piece, though the clock crept up on us a bit.',
        'Passable run—Maple Avenue traffic can eat minutes fast if a light catches you.',
        'Not bad, not great. We can definitely tighten that route on the next loop.'
      ],
      poor: [
        'Oof, rough trip back—late on the clock and the parcel took a beating.',
        'That one got away from us. Watch the signals and give those bumpers more space.',
        'I will log it, barely—let us see if we can clean up the return route.'
      ],
      abysmal: [
        'Yikes! Half the shift vanished and the parcel looks like it went three rounds with a sedan!',
        'Abysmal run—between the delay and the damage, Dispatch is barely breaking even.',
        'Let us pretend that loop never happened and take another crack at it.'
      ]
    }
  },
  shady_pines: {
    id: 'shady_pines',
    buildingName: 'Shady Pines Studio',
    shortLabel: 'Studio',
    npcName: 'Arthur',
    npcRole: 'Shady Pines Studio Curator',
    npcTexture: 'pt_npc_arthur',
    npcPos: { x: 8, y: 6 },
    spawnPos: { x: 8, y: 7 },
    buildingRect: { minX: 6, minY: 5, maxX: 10, maxY: 9 },
    markerColor: '#38bdf8',
    deliveryResponses: {
      excellent: [
        'Immaculate timing and not a single crease on the tube! You move through Maple Avenue like you own the morning.',
        'Ahead of schedule and in museum-grade condition—truly top-shelf courier work!',
        "Splendid! Crisp, punctual, and spotless. I'll be requesting you by name from Maple Dispatch."
      ],
      good: [
        'Nicely done! The botanical prints look great and arrived right when I needed them.',
        'Solid run—quick enough to keep my framing schedule on track, and the tube held up nicely.',
        "Good work out there. A little polish on the route and that would've been flawless."
      ],
      fair: [
        "Well, they made it here in one piece—mostly. A bit rougher or slower than I'd hoped, though.",
        'Passable delivery. I can still exhibit these prints, even if I had to keep checking my watch.',
        "Not bad, not great. Maple Avenue can be finicky, so I'll call this one acceptable."
      ],
      poor: [
        'Oof... this took far too long and the prints are looking noticeably worse for wear.',
        'The tube looks like it lost an argument with a bumper, and I nearly gave up waiting.',
        "I'll sign for it reluctantly, but Dispatch is going to hear about how rough this arrival was."
      ],
      abysmal: [
        'Good heavens, what happened out there?! This tube is battered and half the morning is gone!',
        "Abysmal. Between the delay and the damage, I'm lucky there's anything salvageable left inside.",
        "I've seen pigeons deliver mail faster and gentler than that. Let's hope tomorrow goes better."
      ]
    }
  },
  elm_bakery: {
    id: 'elm_bakery',
    buildingName: 'Elm Street Bakery',
    shortLabel: 'Bakery',
    npcName: 'Clara',
    npcRole: 'Elm Street Dispatch & Delivery Counter',
    npcTexture: 'pt_npc_clara',
    npcPos: { x: 21, y: 6 },
    spawnPos: { x: 21, y: 7 },
    buildingRect: { minX: 20, minY: 5, maxX: 24, maxY: 9 },
    markerColor: '#fb923c',
    requiredZone: 'zone_east_elm',
    deliveryResponses: {
      excellent: [
        'Fresh out of the oven timing! Not a smudge on the frame—have a croissant on the house!',
        'Right on the dot and spotless! Elm Street feels smaller with you running routes.',
        'Perfection! Fast, careful, and right in time for the morning display.'
      ],
      good: [
        'Lovely work! Arrived right when we needed it and looking sharp.',
        'Good hustle down East Elm—just a hair shy of record pace.',
        'Nice delivery! Glad the city finally cleared those Elm Street cones.'
      ],
      fair: [
        'Made it through the door in decent shape, though the morning rush beat us a little.',
        'Acceptable run—we can still put this up before the lunch crowd.',
        'Not bad, just a bit slower or bumpier than ideal.'
      ],
      poor: [
        'Oh dear... that took quite a while and the corners are pretty scuffed.',
        'A rough trip down Elm—looks like traffic gave you a hard time.',
        'I will take it, though I was hoping for a much smoother arrival.'
      ],
      abysmal: [
        'Goodness! The morning bake is practically cold and the box looks flattened!',
        'Abysmal timing and condition—that was a disaster out on Elm Street.',
        'Oof, rough morning. Better luck on the next run around the block!'
      ]
    }
  },
  birch_florist: {
    id: 'birch_florist',
    buildingName: 'Birch Street Florist',
    shortLabel: 'Florist',
    npcName: 'Leo',
    npcRole: 'Birch Street Botanist',
    npcTexture: 'pt_npc_leo',
    npcPos: { x: 3, y: 16 },
    spawnPos: { x: 3, y: 17 },
    buildingRect: { minX: 1, minY: 14, maxX: 5, maxY: 18 },
    markerColor: '#ec4899',
    requiredZone: 'zone_west_birch',
    deliveryResponses: {
      excellent: [
        'Not a petal bruised and you threaded that broken Birch light like a pro!',
        'Remarkable speed and gentle hands—these arrived greenhouse-fresh!',
        'Brilliant delivery! Navigating West Birch in this weather is no small feat.'
      ],
      good: [
        'Great job! Everything arrived fresh and well within reason.',
        'Solid crossing at Birch Street—clean timing and steady hands.',
        'Nicely done! A touch quicker and you will own this route.'
      ],
      fair: [
        'They survived the trip, though the cold and delay took a slight toll.',
        'Fair delivery—we can spruce these up before opening.',
        'Passable run! That Birch intersection is tricky when the signal blinks out.'
      ],
      poor: [
        'Yikes... quite late and everything inside got jostled around.',
        'Rough crossing out there—the cold snap and traffic really slowed this down.',
        'Barely salvageable. Give those Birch Street bumpers a wider berth next time!'
      ],
      abysmal: [
        'Oh no—wilted, battered, and ages overdue! What happened on Birch Street?!',
        'Abysmal delivery. I think the flowers had a calmer life in a hailstorm.',
        'That was brutal. Warm up, catch your breath, and try that crossing again.'
      ]
    }
  },
  cedar_diner: {
    id: 'cedar_diner',
    buildingName: 'Cedar Corner Diner',
    shortLabel: 'Diner',
    npcName: 'Gus',
    npcRole: 'Cedar Corner Short-Order Cook',
    npcTexture: 'pt_npc_gus',
    npcPos: { x: 7, y: 25 },
    spawnPos: { x: 7, y: 26 },
    buildingRect: { minX: 5, minY: 23, maxX: 9, maxY: 27 },
    markerColor: '#ef4444',
    deliveryResponses: {
      excellent: ['Hot diggity, right on time!'],
      good: ['Nice run, kid!'],
      fair: ['Made it in one piece!'],
      poor: ['Rough shift out there, huh?'],
      abysmal: ['Grab a booth and catch your breath!']
    }
  },
  metro_101: {
    id: 'metro_101',
    buildingName: 'Metro Tower · Suite 101',
    shortLabel: 'Metro Tower',
    buildingGroup: 'metro_tower',
    suiteNumber: '101',
    entrancePos: { x: 20, y: -8 },
    npcName: 'Diane',
    npcRole: 'Suite 101 · Accounting Lead',
    npcTexture: 'pt_npc_diane',
    npcPos: { x: 16, y: -11 },
    spawnPos: { x: 17, y: -11 },
    buildingRect: { minX: 15, minY: -19, maxX: 26, maxY: -8 },
    markerColor: '#3b82f6',
    requiredZone: 'zone_north_grand',
    deliveryResponses: {
      excellent: [
        'Piping hot right to Suite 101 and you beat Grand Blvd traffic! Best lunch courier in the district.',
        'Still crispy! Navigating four express lanes and the lobby maze that fast deserves a serious tip.',
        'Spot-on room number and ahead of the clock—Gus definitely picked the right runner!'
      ],
      good: [
        'Awesome, Suite 101 right on cue! Still warm and everything stayed upright.',
        'Nice hustle across Grand Blvd—just what I needed between spreadsheets.',
        'Good delivery! Shave a couple seconds off the crossing and that is perfection.'
      ],
      fair: [
        'Made it to Suite 101 in decent shape—lukewarm, though I know Grand Blvd traffic is brutal.',
        'Passable lunch run! The lobby hallways can slow you down until you memorize the suite numbers.',
        'Not bad—still edible, even if the fries cooled off a bit.'
      ],
      poor: [
        'Oof, cold fries and a squashed container—Grand Blvd gave you a rough time, huh?',
        'Pretty late to Suite 101 and the bag looks like it took a tumble.',
        'I will still eat it, barely, though Gus is going to hear about the bumpy ride.'
      ],
      abysmal: [
        'Yikes! My patty melt is cold, flattened, and lunch hour is practically over!',
        'Abysmal delivery—looks like Grand Blvd traffic won this round.',
        'Rough crossing out there. Catch your breath at Gus’s counter and try again!'
      ]
    }
  },
  metro_102: {
    id: 'metro_102',
    buildingName: 'Metro Tower · Suite 102',
    shortLabel: 'Metro Tower',
    buildingGroup: 'metro_tower',
    suiteNumber: '102',
    entrancePos: { x: 20, y: -8 },
    npcName: 'Devon',
    npcRole: 'Suite 102 · Product Design Lab',
    npcTexture: 'pt_npc_devon',
    npcPos: { x: 25, y: -11 },
    spawnPos: { x: 24, y: -11 },
    buildingRect: { minX: 15, minY: -19, maxX: 26, maxY: -8 },
    markerColor: '#3b82f6',
    requiredZone: 'zone_north_grand',
    deliveryResponses: {
      excellent: ['Spotless delivery right to Suite 102!'],
      good: ['Nice work finding Suite 102!'],
      fair: ['Made it to Suite 102!'],
      poor: ['Rough crossing across Grand Blvd!'],
      abysmal: ['That lunch saw some things on Grand Blvd!']
    }
  },
  metro_201: {
    id: 'metro_201',
    buildingName: 'Metro Tower · Suite 201',
    shortLabel: 'Metro Tower',
    buildingGroup: 'metro_tower',
    suiteNumber: '201',
    entrancePos: { x: 20, y: -8 },
    npcName: 'Priya',
    npcRole: 'Suite 201 · Legal & Contracts',
    npcTexture: 'pt_npc_priya',
    npcPos: { x: 16, y: -17 },
    spawnPos: { x: 17, y: -17 },
    buildingRect: { minX: 15, minY: -19, maxX: 26, maxY: -8 },
    markerColor: '#3b82f6',
    requiredZone: 'zone_north_grand',
    deliveryResponses: {
      excellent: ['Punctual and spotless right to Suite 201!'],
      good: ['Great hustle down the north corridor!'],
      fair: ['Arrived in Suite 201—acceptable timing.'],
      poor: ['Quite overdue and a bit battered.'],
      abysmal: ['This parcel has suffered damages in transit!']
    }
  },
  metro_202: {
    id: 'metro_202',
    buildingName: 'Metro Tower · Suite 202',
    shortLabel: 'Metro Tower',
    buildingGroup: 'metro_tower',
    suiteNumber: '202',
    entrancePos: { x: 20, y: -8 },
    npcName: 'Marcus',
    npcRole: 'Suite 202 · Executive Boardroom',
    npcTexture: 'pt_npc_marcus',
    npcPos: { x: 20, y: -17 },
    spawnPos: { x: 21, y: -17 },
    buildingRect: { minX: 15, minY: -19, maxX: 26, maxY: -8 },
    markerColor: '#3b82f6',
    requiredZone: 'zone_north_grand',
    deliveryResponses: {
      excellent: [
        'Executive precision! Straight through the double doors into Suite 202 ahead of the board meeting!',
        'Immaculate platter and blistering pace across Grand Blvd—you earned every cent of that tip.',
        'Not a single toothpick out of place! Best courier service Metro Tower has ever seen.'
      ],
      good: [
        'Solid arrival in Suite 202—just in time for the noon briefing and looking crisp.',
        'Nice work threading Grand Blvd and finding the boardroom quickly.',
        'Good run! A few seconds quicker on the approach and that is top-tier.'
      ],
      fair: [
        'Made it to the boardroom in one piece, though the directors were starting to check their watches.',
        'Passable lunch delivery—Grand Blvd and the north corridor can chew up the clock fast.',
        'Decent effort, just a bit slower or bumpier than the boardroom likes.'
      ],
      poor: [
        'Oof... late for the briefing and the club sandwiches look thoroughly scrambled.',
        'Rough crossing out on Grand Blvd—the platter definitely took a hit.',
        'We will salvage what we can, though the board is not thrilled with the delay.'
      ],
      abysmal: [
        'Good grief! The board meeting already adjourned and the platter looks like it fought a commuter bus!',
        'Abysmal arrival in Suite 202—cold, crushed, and way behind schedule.',
        'Definitely rewind that run before Gus sees the feedback!'
      ]
    }
  },
  metro_203: {
    id: 'metro_203',
    buildingName: 'Metro Tower · Suite 203',
    shortLabel: 'Metro Tower',
    buildingGroup: 'metro_tower',
    suiteNumber: '203',
    entrancePos: { x: 20, y: -8 },
    npcName: 'Sam',
    npcRole: 'Suite 203 · IT & Server Ops',
    npcTexture: 'pt_npc_sam',
    npcPos: { x: 25, y: -17 },
    spawnPos: { x: 24, y: -17 },
    buildingRect: { minX: 15, minY: -19, maxX: 26, maxY: -8 },
    markerColor: '#3b82f6',
    requiredZone: 'zone_north_grand',
    deliveryResponses: {
      excellent: [
        'NO WAY! You Frogger-crossed a broken 4-lane Grand Blvd in freezing air and still got espresso here steaming hot?! Legend!',
        'Absolute mastery! Fastest Suite 203 crunch-time rescue on record—and zero spills!',
        'Server room is saved! Blazing speed across four express lanes and straight into Suite 203.'
      ],
      good: [
        'Clutch delivery to Suite 203! Still piping hot after dodging that broken Grand Blvd signal.',
        'Seriously impressive navigating four fast lanes and the far corner office that cleanly.',
        'Solid save! A couple ticks faster and that is hall-of-fame courier work.'
      ],
      fair: [
        'Made it to Suite 203 in one piece—that broken 4-lane signal is no joke in this cold.',
        'Passable rescue! The chili needs a quick nuke, but the espresso still kicks.',
        'Not bad for a blinking Grand Blvd crossing—stay on the sunny sidewalk to beat the chill!'
      ],
      poor: [
        'Oof, spilled half the espresso and the chili is lukewarm—rough gauntlet out on Grand Blvd!',
        'Way behind schedule reaching Suite 203, and the bag looks pretty beat up.',
        'Barely made it before our deployment window—give those express lanes more breathing room.'
      ],
      abysmal: [
        'Total outage! Cold chili, crushed cups, and half the afternoon vanished out on Grand Blvd!',
        'Abysmal run—those four express lanes chewed up the order completely.',
        'Warm up at Cedar Corner Diner and take another swing at that crossing!'
      ]
    }
  },
  pm_bus_terminal: {
    id: 'pm_bus_terminal',
    realmId: 'port-mercer-realm',
    buildingName: 'Port Mercer Bus Terminal',
    shortLabel: 'Bus Term.',
    npcName: 'Hector',
    npcRole: 'Port Mercer Coach Attendant',
    npcTexture: 'pt_npc_hector',
    npcPos: { x: 18, y: 23 },
    spawnPos: { x: 18, y: 25 },
    buildingRect: { minX: 16, minY: 22, maxX: 20, maxY: 26 },
    markerColor: '#a855f7',
    deliveryResponses: {
      excellent: ['Smooth arrival at Port Mercer Terminal!'],
      good: ['Right on time!'],
      fair: ['Made it in one piece!'],
      poor: ['Rough blocks out there, huh?'],
      abysmal: ['Port Mercer streets show no mercy!']
    }
  },
  pm_pet_liquor: {
    id: 'pm_pet_liquor',
    realmId: 'port-mercer-realm',
    buildingName: "Sal's Pet Food & Liquor",
    shortLabel: 'Pet & Liq.',
    npcName: 'Sal',
    npcRole: 'Corner Pet-Supply & Bodega Owner',
    npcTexture: 'pt_npc_sal',
    npcPos: { x: 7, y: 24 },
    spawnPos: { x: 7, y: 25 },
    buildingRect: { minX: 5, minY: 22, maxX: 9, maxY: 26 },
    markerColor: '#22c55e',
    deliveryResponses: {
      excellent: [
        'Clean, quick, and you dodged every thug and red-light runner on Mercer Blvd! Solid work!',
        'Spotless handoff! You handle Port Mercer streets like a local.'
      ],
      good: [
        'Nice hustle back to Foundry St! Everything arrived in one piece.',
        'Solid run—a touch faster around those cracked slabs and you are golden.'
      ],
      fair: [
        'Made it back alive! Mercer Blvd can chew up the clock fast.',
        'Passable delivery—watch those corner lurkers next time.'
      ],
      poor: [
        'Oof, looks like a dog or a corner thug got a piece of you on the way down.',
        'Late and scuffed—rough block out there today.'
      ],
      abysmal: [
        'Yikes! That box looks like it went ten rounds on Canal St!',
        'Abysmal trip—grab a bodega sub and patch yourself up!'
      ]
    }
  },
  pm_pawn_shop: {
    id: 'pm_pawn_shop',
    realmId: 'port-mercer-realm',
    buildingName: "Manny's Pawn & Repair",
    shortLabel: 'Pawn Shop',
    npcName: 'Manny',
    npcRole: 'Dock St. Pawn & Electronics Broker',
    npcTexture: 'pt_npc_manny',
    npcPos: { x: 18, y: 5 },
    spawnPos: { x: 18, y: 7 },
    buildingRect: { minX: 16, minY: 4, maxX: 20, maxY: 8 },
    markerColor: '#f97316',
    deliveryResponses: {
      excellent: [
        'Blazing pace up Mercer Blvd and not a scratch on the case! Best runner Sal has sent all year.',
        'You threaded the red-light runners AND the corner thugs without breaking stride—top shelf!'
      ],
      good: [
        'Solid delivery up to Dock St! Still on schedule and intact.',
        'Nice work dodging those mean dogs and cracked sidewalks.'
      ],
      fair: [
        'Made it up to Dock St in decent shape, even if the streets slowed you down.',
        'Acceptable drop—Port Mercer is no Maple Avenue.'
      ],
      poor: [
        'Rough shape and way behind schedule—Mercer Blvd gave you a beating.',
        'Oof, watch those corners and red lights on the next run.'
      ],
      abysmal: [
        'What happened out there?! Half the hardware is rattling loose!',
        'Abysmal run—Patch up at Sal’s before taking another hustle.'
      ]
    }
  },
  pm_toby_walkup: {
    id: 'pm_toby_walkup',
    realmId: 'port-mercer-realm',
    isLandmarkOnly: true,
    buildingName: "Toby's 3-Story Walk-Up",
    shortLabel: "Toby's Apt",
    npcName: 'Stairwell',
    npcRole: 'Rundown 3-Story Tenement (Walk-Up to 3F)',
    npcTexture: 'pt_npc_hector',
    npcPos: { x: 7, y: 5 },
    spawnPos: { x: 9, y: 6 },
    buildingRect: { minX: 6, minY: 4, maxX: 10, maxY: 8 },
    markerColor: '#eab308',
    deliveryResponses: {
      excellent: ['Made it up to Toby’s walk-up!'],
      good: ['Made it up to Toby’s walk-up!'],
      fair: ['Made it up to Toby’s walk-up!'],
      poor: ['Made it up to Toby’s walk-up!'],
      abysmal: ['Made it up to Toby’s walk-up!']
    }
  },
  pm_junkyard: {
    id: 'pm_junkyard',
    realmId: 'port-mercer-realm',
    buildingName: "Rusty's Salvage & Junkyard",
    shortLabel: 'Junkyard',
    npcName: 'Rusty',
    npcRole: 'West-End Salvage & Scrap Yard Boss',
    npcTexture: 'pt_npc_rusty',
    npcPos: { x: -3, y: 15 },
    spawnPos: { x: -3, y: 16 },
    buildingRect: { minX: -5, minY: 13, maxX: -1, maxY: 17 },
    markerColor: '#ea580c',
    deliveryResponses: {
      excellent: [
        'All the way across Port Mercer from the smog belt without a scratch! Best runner on Canal St!',
        'Lightning fast through the scrap lots—spotless handoff!'
      ],
      good: [
        'Solid haul over to the West Junkyards! Still on pace and intact.',
        'Nice work dodging those Mercer Blvd red-light runners.'
      ],
      fair: [
        'Made it to the yard in decent shape—those cracked lots eat up time fast.',
        'Acceptable drop—watch for factory smog on the East side!'
      ],
      poor: [
        'Oof, pretty beat up and overdue—tough hike across town.',
        'Looks like traffic or a thug slowed you down out there.'
      ],
      abysmal: [
        'Yikes! That crate belongs in my scrap pile now!',
        'Abysmal trip—flag down Margo’s taco cart before taking another haul!'
      ]
    }
  },
  pm_factory: {
    id: 'pm_factory',
    realmId: 'port-mercer-realm',
    buildingName: 'Harbor Foundry & Smelter',
    shortLabel: 'Foundry',
    npcName: 'Vince',
    npcRole: 'East-End Smelter Shift Foreman',
    npcTexture: 'pt_npc_vince',
    npcPos: { x: 28, y: 15 },
    spawnPos: { x: 28, y: 16 },
    buildingRect: { minX: 26, minY: 13, maxX: 30, maxY: 17 },
    markerColor: '#84cc16',
    deliveryResponses: {
      excellent: [
        'Straight through the smelter smog clouds ahead of shift change! Legendary lungs on you!',
        'Spotless cross-town dash from the West Junkyards—top-tier courier hustle!'
      ],
      good: [
        'Good run into the East Factory Belt! Timed those vapor clouds cleanly.',
        'Solid handoff at Harbor Foundry—just a touch off record pace.'
      ],
      fair: [
        'Made it through the smog in one piece, even if the vents slowed you down.',
        'Passable run—grab a Ginger Smog Cooler from Margo’s rolling cart next time!'
      ],
      poor: [
        'Whew, those vapor clouds really chewed up your stamina and clock, huh?',
        'Late arrival at the foundry and the crate took a few knocks.'
      ],
      abysmal: [
        'Shift already turned over and half the gaskets are bent! Brutal crossing!',
        'Abysmal haul—rest up out of the smog before trying that East-West run again.'
      ]
    }
  },
  mt_rail_terminal: {
    id: 'mt_rail_terminal',
    realmId: 'metro-midtown-realm',
    buildingName: 'Grand Central Rail Terminal',
    shortLabel: 'Rail Term.',
    npcName: 'Elena',
    npcRole: 'Midtown Express Stationmaster',
    npcTexture: 'pt_npc_elena',
    npcPos: { x: 8, y: 38 },
    spawnPos: { x: 8, y: 39 },
    buildingRect: { minX: 5, minY: 36, maxX: 12, maxY: 41 },
    markerColor: '#3b82f6',
    deliveryResponses: {
      excellent: ['Right on schedule at Grand Central!'],
      good: ['Smooth Midtown arrival!'],
      fair: ['Made it past Exchange Blvd!'],
      poor: ['Rough expressway traffic today!'],
      abysmal: ['Those 4-lane flyers do not slow down!']
    }
  },
  mt_espresso_deli: {
    id: 'mt_espresso_deli',
    realmId: 'metro-midtown-realm',
    buildingName: 'Midtown Deli & Espresso',
    shortLabel: 'Midtown Deli',
    npcName: 'Nadia',
    npcRole: 'Midtown Express Deli Owner',
    npcTexture: 'pt_npc_nadia',
    npcPos: { x: 24, y: 38 },
    spawnPos: { x: 24, y: 39 },
    buildingRect: { minX: 21, minY: 36, maxX: 28, maxY: 41 },
    markerColor: '#e11d48',
    deliveryResponses: {
      excellent: ['Piping hot arrival at Midtown Deli!'],
      good: ['Solid downtown hustle!'],
      fair: ['Made it across Exchange Blvd!'],
      poor: ['Rough crossing out there!'],
      abysmal: ['Grab an espresso and catch your breath!']
    }
  },
  mt_skyline_hub: {
    id: 'mt_skyline_hub',
    realmId: 'metro-midtown-realm',
    buildingName: 'Skyline Press Hub',
    shortLabel: 'Skyline Press',
    npcName: 'Maya',
    npcRole: 'Midtown Legal & Press Dispatcher',
    npcTexture: 'pt_npc_maya',
    npcPos: { x: 8, y: 23 },
    spawnPos: { x: 10, y: 23 },
    buildingRect: { minX: 5, minY: 20, maxX: 12, maxY: 27 },
    markerColor: '#0284c7',
    deliveryResponses: {
      excellent: ['Before the closing bell! Immaculate Midtown courier work!'],
      good: ['Crisp, fast, and spotless!'],
      fair: ['Made it before deadline!'],
      poor: ['Close call across Central Pkwy!'],
      abysmal: ['The press went to print without us!']
    }
  },
  mt_galleria: {
    id: 'mt_galleria',
    realmId: 'metro-midtown-realm',
    buildingName: 'Midtown Galleria Atrium',
    shortLabel: 'Galleria',
    npcName: 'Julian',
    npcRole: 'Galleria Executive Concierge',
    npcTexture: 'pt_npc_julian',
    npcPos: { x: 24, y: 23 },
    spawnPos: { x: 22, y: 23 },
    buildingRect: { minX: 21, minY: 20, maxX: 28, maxY: 27 },
    markerColor: '#9333ea',
    deliveryResponses: {
      excellent: ['Five-star Galleria arrival!'],
      good: ['Smooth crossing across Midtown Ave!'],
      fair: ['Arrived intact!'],
      poor: ['Busy afternoon on the expressway!'],
      abysmal: ['Try the subway concourse next time!']
    }
  },
  mt_pinnacle_401: {
    id: 'mt_pinnacle_401',
    realmId: 'metro-midtown-realm',
    buildingName: 'Pinnacle Tower · Suite 401',
    shortLabel: 'Pinnacle Twr',
    buildingGroup: 'pinnacle_tower',
    suiteNumber: '401',
    entrancePos: { x: 7, y: 12 },
    npcName: 'Claire',
    npcRole: 'Suite 401 · Senior Audit Partner',
    npcTexture: 'pt_npc_claire',
    npcPos: { x: 4, y: 5 },
    spawnPos: { x: 5, y: 5 },
    buildingRect: { minX: 3, minY: 3, maxX: 12, maxY: 12 },
    markerColor: '#0284c7',
    deliveryResponses: {
      excellent: ['Audit binder in Suite 401 ahead of schedule and spotless—top Midtown runner!'],
      good: ['Solid hustle across Central Pkwy and straight into Suite 401!'],
      fair: ['Made it to Pinnacle Tower—expressway traffic can eat minutes fast.'],
      poor: ['Late to Suite 401 and the binder corners are scuffed.'],
      abysmal: ['Abysmal run—those 4-lane sports cars really rattled this delivery!']
    }
  },
  mt_pinnacle_402: {
    id: 'mt_pinnacle_402',
    realmId: 'metro-midtown-realm',
    buildingName: 'Pinnacle Tower · Suite 402',
    shortLabel: 'Pinnacle Twr',
    buildingGroup: 'pinnacle_tower',
    suiteNumber: '402',
    entrancePos: { x: 7, y: 12 },
    npcName: 'Victor',
    npcRole: 'Suite 402 · Equity Research',
    npcTexture: 'pt_npc_victor',
    npcPos: { x: 7, y: 5 },
    spawnPos: { x: 8, y: 5 },
    buildingRect: { minX: 3, minY: 3, maxX: 12, maxY: 12 },
    markerColor: '#0284c7',
    deliveryResponses: {
      excellent: ['Spotless delivery to Suite 402!'],
      good: ['Nice work finding Suite 402!'],
      fair: ['Arrived in Suite 402!'],
      poor: ['Rough expressway crossing!'],
      abysmal: ['That delivery saw some things on Central Pkwy!']
    }
  },
  mt_pinnacle_403: {
    id: 'mt_pinnacle_403',
    realmId: 'metro-midtown-realm',
    buildingName: 'Pinnacle Tower · Suite 403',
    shortLabel: 'Pinnacle Twr',
    buildingGroup: 'pinnacle_tower',
    suiteNumber: '403',
    entrancePos: { x: 7, y: 12 },
    npcName: 'Sora',
    npcRole: 'Suite 403 · Architecture Studio',
    npcTexture: 'pt_npc_sora',
    npcPos: { x: 11, y: 5 },
    spawnPos: { x: 10, y: 5 },
    buildingRect: { minX: 3, minY: 3, maxX: 12, maxY: 12 },
    markerColor: '#0284c7',
    deliveryResponses: {
      excellent: ['Steaming espresso straight across TWO 4-lane expressways to Suite 403?! Incredible!'],
      good: ['Awesome timing into Suite 403—and not a drop spilled!'],
      fair: ['Made it up to Suite 403! Did you take the subway concourse or brave the flyers?'],
      poor: ['Lukewarm espresso and late to Suite 403—Midtown traffic won this round.'],
      abysmal: ['Spilled and ice cold! Use the corner subway stairs when traffic gets wild!']
    }
  },
  mt_vanguard_501: {
    id: 'mt_vanguard_501',
    realmId: 'metro-midtown-realm',
    buildingName: 'Vanguard Tower · Suite 501',
    shortLabel: 'Vanguard Twr',
    buildingGroup: 'vanguard_tower',
    suiteNumber: '501',
    entrancePos: { x: 25, y: 12 },
    npcName: 'Hollis',
    npcRole: "Suite 501 · Toby's Landlord (Apex Properties)",
    npcTexture: 'pt_npc_hollis',
    npcPos: { x: 22, y: 5 },
    spawnPos: { x: 23, y: 5 },
    buildingRect: { minX: 21, minY: 3, maxX: 30, maxY: 12 },
    markerColor: '#6366f1',
    deliveryResponses: {
      excellent: [
        "Well I'll be—Toby's signed lease renewal & back rent delivered to Suite 501 ahead of the deadline! Consider his Port Mercer walk-up officially saved—and here's a generous tip for the best courier in the city!"
      ],
      good: [
        "Right on time into Suite 501! Toby's lease is renewed and his reptiles keep their roof. Solid work navigating Midtown's 4-lane expressways!"
      ],
      fair: [
        "Made it to Suite 501 just under the wire—I'll stamp Toby's lease renewal, though Midtown traffic slowed you down."
      ],
      poor: [
        "Cutting it awfully close, courier! The packet is scuffed, but I'll accept Toby's renewal."
      ],
      abysmal: [
        "Barely legible and way overdue! Next time take the underground subway concourse to dodge those expressway racers!"
      ]
    }
  },
  mt_vanguard_502: {
    id: 'mt_vanguard_502',
    realmId: 'metro-midtown-realm',
    buildingName: 'Vanguard Tower · Suite 502',
    shortLabel: 'Vanguard Twr',
    buildingGroup: 'vanguard_tower',
    suiteNumber: '502',
    entrancePos: { x: 25, y: 12 },
    npcName: 'Tessa',
    npcRole: 'Suite 502 · Trading Floor Desk',
    npcTexture: 'pt_npc_tessa',
    npcPos: { x: 25, y: 5 },
    spawnPos: { x: 26, y: 5 },
    buildingRect: { minX: 21, minY: 3, maxX: 30, maxY: 12 },
    markerColor: '#6366f1',
    deliveryResponses: {
      excellent: ['Beat the closing bell across a broken 4-lane expressway right into Suite 502! Wall Street legend!'],
      good: ['Clutch arrival in Suite 502! Right before market close!'],
      fair: ['Made it to the Trading Desk—Midtown signals are ruthless.'],
      poor: ['Missed the opening window and the folio got creased.'],
      abysmal: ['Market already closed! Try ducking through the subway concourse!']
    }
  },
  mt_vanguard_503: {
    id: 'mt_vanguard_503',
    realmId: 'metro-midtown-realm',
    buildingName: 'Vanguard Tower · Suite 503',
    shortLabel: 'Vanguard Twr',
    buildingGroup: 'vanguard_tower',
    suiteNumber: '503',
    entrancePos: { x: 25, y: 12 },
    npcName: 'Kenji',
    npcRole: 'Suite 503 · Sky-Lounge Logistics',
    npcTexture: 'pt_npc_kenji',
    npcPos: { x: 29, y: 5 },
    spawnPos: { x: 28, y: 5 },
    buildingRect: { minX: 21, minY: 3, maxX: 30, maxY: 12 },
    markerColor: '#6366f1',
    deliveryResponses: {
      excellent: ['Spotless arrival in Suite 503!'],
      good: ['Great pace up Midtown Ave!'],
      fair: ['Delivered to Suite 503!'],
      poor: ['Tough crossing out there!'],
      abysmal: ['Midtown express traffic chewed that run up!']
    }
  },
  es_shuttle_gate: {
    id: 'es_shuttle_gate',
    realmId: 'botanical-estate-realm',
    buildingName: 'Estate Shuttle Gatehouse',
    shortLabel: 'Gatehouse',
    npcName: 'Gwen',
    npcRole: 'Hawthorne Estate Shuttle Valet',
    npcTexture: 'pt_npc_gwen',
    npcPos: { x: 7, y: 31 },
    spawnPos: { x: 7, y: 32 },
    buildingRect: { minX: 4, minY: 29, maxX: 11, maxY: 34 },
    markerColor: '#14b8a6',
    deliveryResponses: {
      excellent: ['Right on time at the Estate Gate!'],
      good: ['Smooth arrival at Hawthorne Estate!'],
      fair: ['Made it past the golf carts!'],
      poor: ['Watch out for those service shuttles!'],
      abysmal: ['Rough crossing through the courtyard!']
    }
  },
  es_toby_truck: {
    id: 'es_toby_truck',
    realmId: 'botanical-estate-realm',
    buildingName: "Toby's Catering Food Truck",
    shortLabel: "Toby's Truck",
    npcName: 'Cousin Toby',
    npcRole: 'Chaotic Pop-Up Catering Chef (Order Window)',
    npcTexture: 'pt_npc_toby',
    npcPos: { x: 26, y: 32 },
    spawnPos: { x: 26, y: 31 },
    buildingRect: { minX: 22, minY: 29, maxX: 29, maxY: 34 },
    markerColor: '#ef4444',
    deliveryResponses: {
      excellent: ['Boom!! That is 5-star catering hustle, cousin!'],
      good: ['Nice work! The food truck crowd is loving us!'],
      fair: ['Made it back in one piece!'],
      poor: ['Oof, careful with those trays!'],
      abysmal: ['Grab a slider and shake it off!']
    }
  },
  es_wedding_pavilion: {
    id: 'es_wedding_pavilion',
    realmId: 'botanical-estate-realm',
    buildingName: 'Rose Garden Wedding Pavilion',
    shortLabel: 'Wedding Pav.',
    npcName: 'Camille',
    npcRole: 'Gala & Wedding Planner',
    npcTexture: 'pt_npc_camille',
    npcPos: { x: 6, y: 19 },
    spawnPos: { x: 7, y: 19 },
    buildingRect: { minX: 4, minY: 17, maxX: 10, maxY: 22 },
    markerColor: '#f472b6',
    deliveryResponses: {
      excellent: [
        'Every buttercream rose intact AND ahead of the champagne toast! Toby’s Food Truck is getting glowing reviews from every table!'
      ],
      good: [
        'Gorgeous arrival at the Wedding Pavilion! The bride is thrilled—word of Toby’s catering is spreading fast!'
      ],
      fair: [
        'Made it just before the cutting ceremony—one tier leaned a tiny bit, though we can hide it with petals.'
      ],
      poor: [
        'Oh dear... the frosting got jostled out on the carriage drive, and the guests were checking their watches.'
      ],
      abysmal: [
        'Sacre bleu! The wedding cake looks like it rode on the roof of a golf cart! Try the Underground Prep Kitchen next run!'
      ]
    }
  },
  es_jazz_gazebo: {
    id: 'es_jazz_gazebo',
    realmId: 'botanical-estate-realm',
    buildingName: 'Moonlight Jazz Gazebo',
    shortLabel: 'Jazz Gazebo',
    npcName: 'Miles',
    npcRole: 'Quartet Bandleader & Gala Emcee',
    npcTexture: 'pt_npc_miles',
    npcPos: { x: 27, y: 19 },
    spawnPos: { x: 26, y: 19 },
    buildingRect: { minX: 23, minY: 17, maxX: 29, maxY: 22 },
    markerColor: '#6366f1',
    deliveryResponses: {
      excellent: [
        'Sizzling hot sliders right between sets! I am giving Toby’s Catering Truck a shoutout on the microphone right now!'
      ],
      good: [
        'Smooth tempo, courier! The quartet is fed and happy—big boost for Toby’s reputation tonight!'
      ],
      fair: [
        'Arrived in time for the encore—a little warm-up and these will hit the spot.'
      ],
      poor: [
        'Oof, lukewarm sliders and a bumpy trip across the lawn—those estate carts are wild tonight.'
      ],
      abysmal: [
        'Rough gig! The trays got tossed around—use the service stairs under the courtyard next time!'
      ]
    }
  },
  es_conservatory_west: {
    id: 'es_conservatory_west',
    realmId: 'botanical-estate-realm',
    buildingName: 'Palm Court Conservatory',
    shortLabel: 'Palm Court',
    npcName: 'Lady Beatrice',
    npcRole: 'Botanical Gala Patroness',
    npcTexture: 'pt_npc_beatrice',
    npcPos: { x: 8, y: 5 },
    spawnPos: { x: 8, y: 6 },
    buildingRect: { minX: 4, minY: 3, maxX: 12, maxY: 8 },
    markerColor: '#10b981',
    deliveryResponses: {
      excellent: [
        'Immaculate presentation beneath the glass dome! Consider Toby’s Mobile Catering officially endorsed by the Hawthorne Society!'
      ],
      good: [
        'Delightfully prompt and unblemished! Your cousin’s food truck is turning heads across the entire gala.'
      ],
      fair: [
        'Acceptable service into Palm Court, though a slightly smoother hand would elevate the presentation.'
      ],
      poor: [
        'Goodness, those canapés look rather rattled—did you tangle with a lawn shuttle?'
      ],
      abysmal: [
        'My word! This platter has been thoroughly scrambled! Use the Underground Prep Kitchen stairs for delicate trays!'
      ]
    }
  },
  es_conservatory_east: {
    id: 'es_conservatory_east',
    realmId: 'botanical-estate-realm',
    buildingName: 'Orchid Banquet Hall',
    shortLabel: 'Orchid Hall',
    npcName: 'Chef Henri',
    npcRole: 'Head Sommelier & Gala Critic',
    npcTexture: 'pt_npc_henri',
    npcPos: { x: 25, y: 5 },
    spawnPos: { x: 25, y: 6 },
    buildingRect: { minX: 21, minY: 3, maxX: 29, maxY: 8 },
    markerColor: '#ec4899',
    deliveryResponses: {
      excellent: [
        'Magnifique!! Not a single flute clinked and piping fresh to the Orchid Hall! Five stars for Cousin Toby’s Catering Truck!'
      ],
      good: [
        'Tres bien! Clean timing across both carriage drives—Toby’s reputation just soared with the critics!'
      ],
      fair: [
        'Passable service into Orchid Hall—solid effort, though a touch steadier on the corners.'
      ],
      poor: [
        'Mon dieu... chipped crystal and behind schedule! Watch the golf carts and kitchen sous-chef!'
      ],
      abysmal: [
        'A culinary catastrophe! Half the tower toppled on the promenade—take the Prep Kitchen stairs and keep a wide berth!'
      ]
    }
  }
};

export const PORTER_JOBS: PorterJobConfig[] = [
  {
    id: 'maple-morning',
    title: 'Maple Avenue Morning',
    subtitle: 'Maple Dispatch → Shady Pines Studio',
    originLocationId: 'maple_dispatch',
    destinationLocationId: 'shady_pines',
    requiredZones: [],
    defaultWeather: 'hot',
    parTimeSec: 28,
    basePay: 4,
    maxTip: 5.5,
    packageName: 'Botanical Print Tube (Fragile)',
    packageNote: 'Keep out of traffic—near-misses dent the tube!',
    pickupGreeting:
      "Morning! Got an urgent tube of botanical prints for Arthur at Shady Pines Studio—three blocks north on the shaded side of Maple Ave. It's already heating up out there, so try to cross over at a red light instead of doubling back!",
    hazardTags: ['☀️ Hot 88°F (Prefer Shade)', '3 Signals'],
    outboundJob: {
      jobId: 'east-elm-express',
      pitch:
        "Actually, while you're here—the city just pulled the barricades on East Elm! Rush this framed proof east to Clara at Elm Street Bakery."
    },
    jobTips: [
      {
        jobId: 'birch-cold-snap',
        pitch:
          'Tip: Leo at Birch Street Florist (west down Birch St) just called Maple Dispatch for a cold-snap rush—the Birch signal is out, so expect Frogger traffic!'
      },
      {
        jobId: 'diner-lunch-101',
        pitch:
          'Tip: Gus at Cedar Corner Diner (west down Cedar St) is hiring runners for high-tip office lunches across 4-lane Grand Blvd to Metro Commerce Tower!'
      }
    ]
  },
  {
    id: 'east-elm-express',
    title: 'East Elm Express',
    subtitle: 'Shady Pines Studio → Elm Street Bakery',
    originLocationId: 'shady_pines',
    destinationLocationId: 'elm_bakery',
    requiredZones: ['zone_east_elm'],
    defaultWeather: 'hot',
    parTimeSec: 18,
    basePay: 4.5,
    maxTip: 6,
    packageName: 'Framed Botanical Proof',
    packageNote: 'Cross Maple Ave cleanly at Elm St—East Elm barricades are cleared!',
    pickupGreeting:
      'East Elm Street is freshly open! Take this framed botanical proof east across Maple Avenue and straight down Elm Street to Clara at Elm Street Bakery.',
    hazardTags: ['☀️ Hot 88°F', '🔓 Opens East Elm'],
    outboundJob: {
      jobId: 'cross-town-rush',
      pitch:
        "Wait—before you head out, Leo at Birch Street Florist ordered a warm pastry box! West Birch just opened up—can you run it across Maple Ave and down Birch?"
    },
    jobTips: [
      {
        jobId: 'birch-cold-snap',
        pitch:
          'Tip: Mina back at Maple Dispatch also has an urgent cold-front bouquet run heading west to Birch Street Florist.'
      }
    ]
  },
  {
    id: 'birch-cold-snap',
    title: 'Birch St. Cold Snap',
    subtitle: 'Maple Dispatch → Birch Street Florist',
    originLocationId: 'maple_dispatch',
    destinationLocationId: 'birch_florist',
    requiredZones: ['zone_west_birch'],
    defaultWeather: 'cold',
    parTimeSec: 26,
    basePay: 5,
    maxTip: 7,
    packageName: 'Winter Orchid Crate',
    packageNote: 'Cold snap! Stay on the sunny East side as long as you can, and watch the broken Birch signal!',
    pickupGreeting:
      "Temperature just plunged! Rush these winter orchids north to Birch Street, then west to Leo's Florist. Stay on the sunny East side to stay warm—and heads up, the Birch St light is blinking yellow!",
    hazardTags: ['❄️ Cold 28°F (Prefer Sun)', '⚠️ Broken Birch Light', '🔓 Opens West Birch'],
    brokenIntersections: ['birch_st'],
    outboundJob: {
      jobId: 'return-to-dispatch',
      pitch:
        'Mind taking these pressed ferns back across Birch and down to Mina at Maple Dispatch? Watch that broken signal on the way back!'
    },
    jobTips: [
      {
        jobId: 'east-elm-express',
        pitch:
          'Tip: Arthur up at Shady Pines Studio mentioned he needs a framed proof rushed east down Elm Street to the bakery.'
      }
    ]
  },
  {
    id: 'cross-town-rush',
    title: 'Cross-Town Pastry Run',
    subtitle: 'Elm Street Bakery → Birch Street Florist',
    originLocationId: 'elm_bakery',
    destinationLocationId: 'birch_florist',
    requiredZones: ['zone_east_elm', 'zone_west_birch'],
    defaultWeather: 'mild',
    parTimeSec: 28,
    basePay: 6,
    maxTip: 8.5,
    packageName: 'Warm Croissant Box',
    packageNote: 'Full cross-neighborhood run—from East Elm across Maple Ave and west down Birch!',
    pickupGreeting:
      'Fresh croissants for Leo over at Birch Street Florist! Head west down Elm, cross Maple Avenue cleanly, and thread the blinking Birch Street intersection before they cool off.',
    hazardTags: ['🌤️ Mild 68°F', '⚠️ Broken Birch Light', '🗺️ Full Cross-Town'],
    brokenIntersections: ['birch_st'],
    outboundJob: {
      jobId: 'return-to-dispatch',
      pitch:
        'Since you made it all the way across town, could you drop my closing manifest back at Maple Dispatch for Mina?'
    },
    jobTips: [
      {
        jobId: 'maple-morning',
        pitch: 'Tip: You can always loop back to Maple Dispatch for the classic Maple Avenue Morning run.'
      }
    ]
  },
  {
    id: 'return-to-dispatch',
    title: 'Closing Manifest Return',
    subtitle: 'Birch Street Florist → Maple Dispatch',
    originLocationId: 'birch_florist',
    destinationLocationId: 'maple_dispatch',
    requiredZones: ['zone_west_birch'],
    defaultWeather: 'cold',
    parTimeSec: 25,
    basePay: 5,
    maxTip: 7,
    packageName: 'Pressed Fern Manifest',
    packageNote: 'Cross back to the sunny East side at Birch St to beat the chill on your run south!',
    pickupGreeting:
      'Run this closing manifest east down Birch Street and south to Mina at Maple Dispatch. Cross onto the sunlit East sidewalk early to keep your stamina up in the cold!',
    hazardTags: ['❄️ Cold 28°F (Prefer Sun)', '⚠️ Broken Birch Light'],
    brokenIntersections: ['birch_st'],
    outboundJob: {
      jobId: 'maple-morning',
      pitch: 'Morning shift is cycling around again—ready to take another crisp run up Maple Avenue to Shady Pines?'
    },
    jobTips: [
      {
        jobId: 'cross-town-rush',
        pitch: 'Tip: Clara at Elm Street Bakery always pays top dollar for the Cross-Town Pastry Run to Birch Florist.'
      }
    ]
  },
  {
    id: 'diner-lunch-101',
    title: 'Diner Lunch: Suite 101',
    subtitle: 'Cedar Corner Diner → Metro Tower · Suite 101',
    originLocationId: 'cedar_diner',
    destinationLocationId: 'metro_101',
    requiredZones: ['zone_north_grand'],
    defaultWeather: 'hot',
    parTimeSec: 40,
    basePay: 5.5,
    maxTip: 7.5,
    packageName: 'Hot Patty Melt & Fries (Suite 101)',
    packageNote: 'Cross 4-lane Grand Blvd north of Elm St, enter Metro Commerce Tower, and find Suite 101 (Diane)!',
    pickupGreeting:
      'Order up! Rush this hot patty melt north up Maple Ave and across busy 4-lane Grand Blvd to Metro Commerce Tower—Diane is waiting inside Suite 101. Watch the express lanes!',
    hazardTags: ['☀️ Hot 88°F (Prefer Shade)', '🏎️ 4-Lane Grand Blvd', '🏢 Find Suite 101', '🔓 Opens Grand Blvd'],
    jobTips: [
      {
        jobId: 'diner-lunch-202',
        pitch:
          'Tip: Marcus in Suite 202 (Executive Boardroom) just phoned Cedar Corner Diner for a big club platter—swing back to Gus to take the order!'
      },
      {
        jobId: 'east-elm-express',
        pitch:
          'Tip: Arthur just south at Shady Pines Studio also has a framed print ready to rush east down Elm Street.'
      }
    ]
  },
  {
    id: 'diner-lunch-202',
    title: 'Boardroom Lunch: Suite 202',
    subtitle: 'Cedar Corner Diner → Metro Tower · Suite 202',
    originLocationId: 'cedar_diner',
    destinationLocationId: 'metro_202',
    requiredZones: ['zone_north_grand'],
    defaultWeather: 'mild',
    parTimeSec: 44,
    basePay: 6,
    maxTip: 8.5,
    packageName: 'Boardroom Club Platter (Suite 202)',
    packageNote: 'Cross 4-lane Grand Blvd, head straight through Metro Tower’s center hall to the north wing double doors: Suite 202!',
    pickupGreeting:
      'Big executive order for Marcus in Suite 202! Haul this club platter north across fast 4-lane Grand Blvd into Metro Commerce Tower, go past the 100-wing, and deliver straight to the center boardroom (Suite 202).',
    hazardTags: ['🌤️ Mild 68°F', '🏎️ 4-Lane Grand Blvd', '🏢 Find Suite 202'],
    jobTips: [
      {
        jobId: 'diner-lunch-203',
        pitch:
          'Tip: Sam over in Suite 203 (IT & Server Ops) just ordered a crunch-time chili & espresso rescue from Gus—heads up, the Grand Blvd signal just started blinking out!'
      }
    ]
  },
  {
    id: 'diner-lunch-203',
    title: 'Crunch-Time Lunch: Suite 203',
    subtitle: 'Cedar Corner Diner → Metro Tower · Suite 203',
    originLocationId: 'cedar_diner',
    destinationLocationId: 'metro_203',
    requiredZones: ['zone_north_grand'],
    defaultWeather: 'cold',
    parTimeSec: 46,
    basePay: 6.5,
    maxTip: 9.5,
    packageName: 'Double Espresso & Chili Bowl (Suite 203)',
    packageNote: 'Cold snap + BROKEN 4-lane Grand Blvd signal! Time the express lanes carefully and find Suite 203 (NE corner office)!',
    pickupGreeting:
      'Emergency IT lunch for Sam in Suite 203! The Grand Blvd signal just went out—four lanes of fast traffic with no red lights—and it is freezing out there. Hug the sunny East sidewalk up Maple Ave and thread the gap!',
    hazardTags: ['❄️ Cold 28°F (Prefer Sun)', '⚠️ Broken 4-Lane Grand Blvd', '🏢 Find Suite 203'],
    brokenIntersections: ['grand_blvd'],
    jobTips: [
      {
        jobId: 'diner-lunch-101',
        pitch: 'Tip: Gus back at Cedar Corner Diner always has fresh lunch tickets rolling off the griddle.'
      }
    ]
  },
  {
    id: 'pm-dockside-rush',
    chapter: 'chapter2',
    title: 'Dockside Supply Run',
    subtitle: "Sal's Pet Food & Liquor → Manny's Pawn & Repair",
    originLocationId: 'pm_pet_liquor',
    destinationLocationId: 'pm_pawn_shop',
    requiredZones: [],
    defaultWeather: 'mild',
    parTimeSec: 26,
    basePay: 7,
    maxTip: 10,
    packageName: 'Sealed Tube Amp Kit',
    packageNote: 'Watch out for corner thugs, meaner dogs, cracked sidewalks, and occasional red-light runners on Mercer Blvd!',
    pickupGreeting:
      "Need this tube amp kit run north up Mercer Blvd to Manny's Pawn on Dock St. Heads up—Port Mercer ain't Maple Ave: steer clear of thugs on the corners, give mean dogs a wide berth, watch for red-light runners, and avoid cracked sidewalk slabs!",
    hazardTags: ['🐕 Mean Dogs', '👊 Corner Thugs', '🚨 Red-Light Runners', '🪨 Cracked Sidewalks'],
    outboundJob: {
      jobId: 'pm-pawn-to-junkyard',
      pitch:
        "Got a heavy carburetor crate heading WEST along Dock & Canal St to Rusty's Salvage & Junkyard—much longer horizontal haul than Maple Ave!"
    },
    jobTips: [
      {
        jobId: 'pm-foundry-return',
        pitch:
          "Or you can run Manny's wrapped receipt ledger south back to Sal's Pet Food & Liquor."
      }
    ]
  },
  {
    id: 'pm-foundry-return',
    chapter: 'chapter2',
    title: 'Foundry Back-Alley Drop',
    subtitle: "Manny's Pawn & Repair → Sal's Pet Food & Liquor",
    originLocationId: 'pm_pawn_shop',
    destinationLocationId: 'pm_pet_liquor',
    requiredZones: [],
    defaultWeather: 'cold',
    parTimeSec: 25,
    basePay: 7.5,
    maxTip: 10.5,
    packageName: 'Pawn Ledger & Cash Envelope',
    packageNote: 'Cold harbor wind! Hug the sunny East sidewalk where safe, dodge thugs & red-light runners heading south!',
    pickupGreeting:
      "Take this wrapped ledger south down Mercer Blvd back to Sal's Pet Food & Liquor. Freezing wind off the docks—cross over when it's safe and don't let the corner thug box you in!",
    hazardTags: ['❄️ Cold 28°F', '🐕 Mean Dogs', '👊 Corner Thug', '🚨 Red-Light Runners'],
    outboundJob: {
      jobId: 'pm-dockside-rush',
      pitch: "Sal's got another supply run ready to head back north to Manny's Pawn whenever you're up for it."
    },
    jobTips: [
      {
        jobId: 'pm-scrap-to-smelter',
        pitch:
          "Tip: Rusty way out WEST at the Salvage & Junkyard pays top dollar for full East–West hauls straight into the smoggy East factories!"
      }
    ]
  },
  {
    id: 'pm-pawn-to-junkyard',
    chapter: 'chapter2',
    title: 'West-End Salvage Run',
    subtitle: "Manny's Pawn & Repair → Rusty's Salvage & Junkyard",
    originLocationId: 'pm_pawn_shop',
    destinationLocationId: 'pm_junkyard',
    requiredZones: [],
    defaultWeather: 'mild',
    parTimeSec: 28,
    basePay: 8,
    maxTip: 11,
    packageName: 'Rebuilt Carburetor Crate',
    packageNote: 'Head WEST past Toby’s Walk-Up into the Rustbelt Junkyards—watch for cracked slabs & red-light runners!',
    pickupGreeting:
      "Haul this rebuilt carburetor WEST across Mercer Blvd and down into the junkyards for Rusty. Keep an eye out for Margo's rolling food cart if you need a quick bite along Dock St!",
    hazardTags: ['↔️ East-West Run', '🪨 Junkyard Lots', '🚨 Red-Light Runners'],
    outboundJob: {
      jobId: 'pm-scrap-to-smelter',
      pitch:
        "Perfect timing! I need these salvaged copper coils hauled all the way EAST across Port Mercer into the smoggy factory belt for Vince at Harbor Foundry!"
    }
  },
  {
    id: 'pm-scrap-to-smelter',
    chapter: 'chapter2',
    title: 'Junkyard-to-Smelter Cross-Town',
    subtitle: "Rusty's Salvage Yard → Harbor Foundry & Smelter",
    originLocationId: 'pm_junkyard',
    destinationLocationId: 'pm_factory',
    requiredZones: [],
    defaultWeather: 'hot',
    parTimeSec: 38,
    basePay: 10,
    maxTip: 14,
    packageName: 'Salvaged Copper Coil Bundle',
    packageNote: 'Full West→East Port Mercer run! Time your dash through the East-side factory smog clouds—they drain stamina fast!',
    pickupGreeting:
      "Biggest payout in the district! Run these copper coils all the way EAST from the junkyards, across Mercer Blvd, and straight past the smokestacks to Vince at Harbor Foundry. Don't linger inside the green smog clouds—they'll drain your lungs dry!",
    hazardTags: ['↔️ Full West→East', '🌫️ Factory Smog', '🚨 Red-Light Runners', '🪨 Cracked Slabs'],
    outboundJob: {
      jobId: 'pm-foundry-to-junkyard',
      pitch:
        "While you're catching your breath indoors, rush these fresh-cast smelter gaskets all the way back WEST to Rusty's Salvage Yard!"
    }
  },
  {
    id: 'pm-foundry-to-junkyard',
    chapter: 'chapter2',
    title: 'Smog-Belt Return Express',
    subtitle: "Harbor Foundry & Smelter → Rusty's Salvage Yard",
    originLocationId: 'pm_factory',
    destinationLocationId: 'pm_junkyard',
    requiredZones: [],
    defaultWeather: 'cold',
    parTimeSec: 37,
    basePay: 10.5,
    maxTip: 14.5,
    packageName: 'Hot-Cast Smelter Gaskets',
    packageNote: 'Dash cleanly out of the East smog clouds, cross Mercer Blvd, and navigate West into the Junkyards!',
    pickupGreeting:
      "Get these freshly cast gaskets out of the factory smog and all the way WEST to Rusty's Salvage & Junkyard! Catch Margo's rolling food cart on the clean blocks if you need a Ginger Smog Cooler!",
    hazardTags: ['↔️ Full East→West', '🌫️ Factory Smog', '❄️ Cold Wind', '🌮 Mobile Cart'],
    outboundJob: {
      jobId: 'pm-scrap-to-smelter',
      pitch: "Got another heavy copper coil haul ready to go back EAST to Harbor Foundry whenever you're ready!"
    }
  },
  // === CHAPTER 3: METRO MIDTOWN CORPORATE EXPRESS RUNS ===
  {
    id: 'mt-toby-lease-501',
    chapter: 'chapter3',
    oneTime: true,
    title: "Toby's Lease Renewal: Suite 501",
    subtitle: 'Grand Central Terminal → Vanguard Tower · Suite 501',
    originLocationId: 'mt_rail_terminal',
    destinationLocationId: 'mt_vanguard_501',
    requiredZones: [],
    defaultWeather: 'hot',
    parTimeSec: 42,
    basePay: 14,
    maxTip: 20,
    packageName: "Toby's Signed Lease & Rent Packet",
    packageNote: 'Cross 4-lane Exchange Blvd, 4-lane Midtown Ave & 4-lane Central Pkwy (or duck into the corner Subway Concourse!) to deliver to Hollis in Suite 501!',
    pickupGreeting:
      "Welcome to Metro Midtown! Here's Cousin Toby's notarized lease renewal for Hollis in Vanguard Corporate Tower (Suite 501, NE skyscraper). Midtown's 4-lane expressways are packed with fast sports-car flyers—use the Subway stairs on the plaza corners if you want a traffic-free underground shortcut!",
    hazardTags: ['🏎️ Triple 4-Lane Expressways', '🚇 Subway Shortcuts', '🏢 Vanguard Suite 501'],
    outboundJob: {
      jobId: 'mt-galleria-pinnacle-401',
      pitch: "While you're downtown, Julian over at Midtown Galleria needs an urgent audit binder run across to Pinnacle Tower (Suite 401)."
    },
    jobTips: [
      {
        jobId: 'mt-deli-pinnacle-403',
        pitch: 'Tip: Nadia at Midtown Deli & Espresso (SE Plaza) pays huge tips for rush espresso runs to Pinnacle Tower (Suite 403)!'
      },
      {
        jobId: 'mt-skyline-trading-502',
        pitch: 'Tip: Maya at Skyline Press Hub (Mid-West Tower) needs a closing-bell legal brief rushed to Vanguard Trading Floor (Suite 502)!'
      }
    ]
  },
  {
    id: 'mt-deli-pinnacle-403',
    chapter: 'chapter3',
    title: 'Executive Espresso: Suite 403',
    subtitle: 'Midtown Deli & Espresso → Pinnacle Tower · Suite 403',
    originLocationId: 'mt_espresso_deli',
    destinationLocationId: 'mt_pinnacle_403',
    requiredZones: [],
    defaultWeather: 'mild',
    parTimeSec: 40,
    basePay: 13,
    maxTip: 19,
    packageName: 'Artisanal Espresso Tray (Suite 403)',
    packageNote: 'Diagonal Midtown haul across 4-lane expressways—or dive down SE Subway stairs and pop up at NW Pinnacle Plaza!',
    pickupGreeting:
      "Rush espresso flight for Sora in Pinnacle Financial Tower, Suite 403 (NW skyscraper)! Watch out for high-speed flyers on Exchange Blvd & Central Pkwy—or cut underneath them via the Subway Concourse!",
    hazardTags: ['🏎️ 4-Lane Flyers', '🚇 Subway Shortcut', '🏢 Pinnacle Suite 403'],
    jobTips: [
      {
        jobId: 'mt-skyline-trading-502',
        pitch: 'Tip: Maya at Skyline Press Hub just south across Central Pkwy has a high-pay trading brief heading to Vanguard Tower!'
      }
    ]
  },
  {
    id: 'mt-skyline-trading-502',
    chapter: 'chapter3',
    title: 'Closing Bell Brief: Suite 502',
    subtitle: 'Skyline Press Hub → Vanguard Tower · Suite 502',
    originLocationId: 'mt_skyline_hub',
    destinationLocationId: 'mt_vanguard_502',
    requiredZones: [],
    defaultWeather: 'cold',
    parTimeSec: 34,
    basePay: 15,
    maxTip: 22,
    packageName: 'Sealed Closing-Bell Brief (Suite 502)',
    packageNote: 'BROKEN Central Pkwy 4-lane signal + freezing wind! Time the fast lanes or duck underground!',
    pickupGreeting:
      "Market closes in minutes! Rush this sealed legal brief across 4-lane Midtown Ave and 4-lane Central Pkwy to Tessa in Vanguard Tower, Suite 502—heads up, the Central Pkwy signal just went dark!",
    hazardTags: ['❄️ Cold 28°F', '⚠️ Broken 4-Lane Central Pkwy', '🏢 Vanguard Suite 502'],
    brokenIntersections: ['central_pkwy'],
    jobTips: [
      {
        jobId: 'mt-galleria-pinnacle-401',
        pitch: 'Tip: Julian across the avenue at Midtown Galleria needs an audit run over to Pinnacle Tower (Suite 401).'
      }
    ]
  },
  {
    id: 'mt-galleria-pinnacle-401',
    chapter: 'chapter3',
    title: 'Cross-Avenue Audit: Suite 401',
    subtitle: 'Midtown Galleria → Pinnacle Tower · Suite 401',
    originLocationId: 'mt_galleria',
    destinationLocationId: 'mt_pinnacle_401',
    requiredZones: [],
    defaultWeather: 'hot',
    parTimeSec: 34,
    basePay: 14,
    maxTip: 20,
    packageName: 'Quarterly Audit Folio (Suite 401)',
    packageNote: 'Cross 4-lane Midtown Ave & 4-lane Central Pkwy to reach Claire in Pinnacle Tower, Suite 401!',
    pickupGreeting:
      "Take this quarterly audit folio west across 4-lane Midtown Express Ave and north across Central Pkwy into Pinnacle Financial Tower—Claire is waiting inside Suite 401!",
    hazardTags: ['☀️ Hot 88°F', '🏎️ 4-Lane Expressways', '🏢 Pinnacle Suite 401'],
    jobTips: [
      {
        jobId: 'mt-skyline-trading-502',
        pitch: 'Tip: Maya right across Midtown Ave at Skyline Press Hub has the biggest payout in downtown!'
      }
    ]
  },
  // Chapter 4: Hawthorne Botanical Estate & Park Gala (Toby's Mobile Catering Food Truck)
  {
    id: 'es-jazz-sliders',
    chapter: 'chapter4',
    title: 'Jazz Band Hot Sliders',
    subtitle: "Toby's Catering Truck → Moonlight Jazz Gazebo",
    originLocationId: 'es_toby_truck',
    destinationLocationId: 'es_jazz_gazebo',
    requiredZones: [],
    defaultWeather: 'hot',
    parTimeSec: 22,
    basePay: 14,
    maxTip: 20,
    packageName: 'Sizzling Truffle Sliders & Brass Punch',
    packageNote: 'Cross South Carriage Way (unsignalized golf carts!) straight north to Miles at the Moonlight Jazz Gazebo!',
    pickupGreeting:
      "First up! Miles and the jazz quartet are starving between sets at the Moonlight Jazz Gazebo (Mid-East pavilion). Watch the unsignalized golf carts cruising South Carriage Way—no traffic lights out here, just pure timing!",
    hazardTags: ['☀️ Hot Gala Afternoon', '🛺 Unsignalized Golf Carts', '🎷 Jazz Gazebo'],
    jobTips: [
      {
        jobId: 'es-wedding-cake',
        pitch: 'Tip: Head back to Toby’s Truck for Camille’s fragile 3-Tier Wedding Cake—big Reputation boost!'
      }
    ]
  },
  {
    id: 'es-wedding-cake',
    chapter: 'chapter4',
    title: '3-Tier Rose Wedding Cake',
    subtitle: "Toby's Catering Truck → Rose Garden Wedding Pavilion",
    originLocationId: 'es_toby_truck',
    destinationLocationId: 'es_wedding_pavilion',
    requiredZones: [],
    defaultWeather: 'mild',
    parTimeSec: 28,
    basePay: 16,
    maxTip: 24,
    fragileCargo: true,
    packageName: 'Fragile 3-Tier Buttercream Wedding Cake',
    packageNote: 'FRAGILE TRAY! Bumps & crowds wobble the cake—duck down the SE Prep Kitchen stairs to skip the golf carts!',
    pickupGreeting:
      "Careful—this 3-tier buttercream wedding cake is ULTRA-FRAGILE! Any bump from a golf cart or gala crowd will wreck the frosting. Deliver it to Camille in the Rose Garden Wedding Pavilion (Mid-West), or slip under the estate via the Prep Kitchen stairs right outside!",
    hazardTags: ['🍰 Fragile Tiered Cargo', '🛺 Golf Cart Crossings', '🪜 Prep Kitchen Shortcut'],
    outboundJob: {
      jobId: 'es-gala-finale',
      pitch: 'Camille also needs the VIP Grand Gala Dessert Finale escorted north from the Wedding Pavilion to Chef Henri in Orchid Banquet Hall!'
    },
    jobTips: [
      {
        jobId: 'es-palm-canapes',
        pitch: 'Tip: Toby’s Truck has chilled Orchid Canapés waiting for Lady Beatrice in Palm Court Conservatory!'
      }
    ]
  },
  {
    id: 'es-palm-canapes',
    chapter: 'chapter4',
    title: 'Palm Court Orchid Canapés',
    subtitle: "Toby's Catering Truck → Palm Court Conservatory",
    originLocationId: 'es_toby_truck',
    destinationLocationId: 'es_conservatory_west',
    requiredZones: [],
    defaultWeather: 'hot',
    parTimeSec: 34,
    basePay: 18,
    maxTip: 26,
    fragileCargo: true,
    packageName: 'Chilled Caviar & Orchid Canapé Platter',
    packageNote: 'Cross-estate diagonal run! Take the SE Prep Kitchen stairs straight to NW Palm Court to dodge two shuttle drives!',
    pickupGreeting:
      "Lady Beatrice is hosting the Botanical Society patrons in Palm Court Conservatory (NW glass dome)! It's a long diagonal haul across both golf-cart drives—use the SE Prep Kitchen hatch right beside the truck and pop up at the NW conservatory stairs!",
    hazardTags: ['☀️ Hot Sun', '🍰 Fragile Platter', '🪜 Underground Prep Kitchen'],
    jobTips: [
      {
        jobId: 'es-orchid-champagne',
        pitch: 'Tip: Chef Henri in Orchid Banquet Hall (NE) is waiting on the Crystal Champagne Tower from Toby’s Truck!'
      }
    ]
  },
  {
    id: 'es-orchid-champagne',
    chapter: 'chapter4',
    title: 'Crystal Champagne Tower',
    subtitle: "Toby's Catering Truck → Orchid Banquet Hall",
    originLocationId: 'es_toby_truck',
    destinationLocationId: 'es_conservatory_east',
    requiredZones: [],
    defaultWeather: 'cold',
    parTimeSec: 32,
    basePay: 20,
    maxTip: 28,
    fragileCargo: true,
    packageName: 'Crystal Champagne Flute Tower',
    packageNote: 'FRAGILE CRYSTAL! Cool evening breeze + zippy shuttles on both drives—dodge the Sous-Chef if you take the Kitchen!',
    pickupGreeting:
      "Chef Henri is our toughest critic—if you land this fragile Crystal Champagne Tower in Orchid Banquet Hall (NE) spotless and on time, Toby’s Catering Truck reputation will skyrocket! Give the golf carts and kitchen sous-chef plenty of room!",
    hazardTags: ['❄️ Crisp Gala Evening', '🥂 Fragile Crystal', '🧑‍🍳 Prep Kitchen Sous-Chef'],
    jobTips: [
      {
        jobId: 'es-gala-finale',
        pitch: 'Tip: Camille over at the Rose Garden Wedding Pavilion has the Grand Gala Dessert Finale heading to Orchid Hall!'
      }
    ]
  },
  {
    id: 'es-gala-finale',
    chapter: 'chapter4',
    title: 'Grand Gala Dessert Finale',
    subtitle: 'Rose Garden Wedding Pavilion → Orchid Banquet Hall',
    originLocationId: 'es_wedding_pavilion',
    destinationLocationId: 'es_conservatory_east',
    requiredZones: [],
    defaultWeather: 'mild',
    parTimeSec: 32,
    basePay: 22,
    maxTip: 30,
    fragileCargo: true,
    packageName: 'Flambéed Baked Alaska & Petit Fours',
    packageNote: 'Showcase diagonal course from Camille to Chef Henri! Massive Reputation & tip payout for a clean arrival!',
    pickupGreeting:
      "This is the showstopper course! Escort our signature Baked Alaska & petit fours from the Wedding Pavilion northeast to Chef Henri in Orchid Banquet Hall—keep those tiers steady and Toby’s Food Truck will be the talk of the city!",
    hazardTags: ['🍰 Ultra-Fragile Finale', '🛺 Dual Shuttle Drives', '⭐ Max Truck Rep'],
    jobTips: [
      {
        jobId: 'es-orchid-champagne',
        pitch: 'Tip: Cousin Toby back at the Catering Truck always has fresh gala courses ready to boost your Rep!'
      }
    ]
  }
];

export function getPorterJob(jobId: string): PorterJobConfig {
  return PORTER_JOBS.find(j => j.id === jobId) ?? PORTER_JOBS[0];
}

export const MAPLE_AVENUE_SCENARIO: PorterScenarioConfig = {
  id: 'maple-avenue-morning',
  realmId: 'maple-avenue-realm',
  title: 'Maple Avenue Neighborhood',
  subtitle: 'Expanding Courier District',
  mapCols: 26,
  mapRows: 44,
  westSidewalkCol: 11,
  southboundLaneCol: 12,
  northboundLaneCol: 13,
  eastSidewalkCol: 14,
  defaultWeather: 'hot',
  parTimeSec: 28,
  basePay: 4,
  maxTip: 5.5,
  shadedCols: [10, 11],
  sunnyCols: [14, 15],
  intersections: [
    {
      id: 'cedar_st',
      streetName: 'Cedar St',
      centerY: 29.5,
      westboundRows: [29],
      eastboundRows: [30],
      initialPhaseOffsetSec: 5.5,
      nsGreenDurationSec: 6.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5
    },
    {
      id: 'birch_st',
      streetName: 'Birch St',
      centerY: 20.5,
      westboundRows: [20],
      eastboundRows: [21],
      initialPhaseOffsetSec: 0.5,
      nsGreenDurationSec: 6.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5
    },
    {
      id: 'elm_st',
      streetName: 'Elm St',
      centerY: 11.5,
      westboundRows: [11],
      eastboundRows: [12],
      initialPhaseOffsetSec: 9.0,
      nsGreenDurationSec: 6.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5
    },
    {
      id: 'grand_blvd',
      streetName: 'Grand Blvd',
      centerY: -3.5,
      westboundRows: [-5, -4],
      eastboundRows: [-3, -2],
      initialPhaseOffsetSec: 2.5,
      nsGreenDurationSec: 5.0,
      ewGreenDurationSec: 8.0,
      yellowDurationSec: 1.5,
      speedMultiplier: 2.15,
      requiredZone: 'zone_north_grand'
    }
  ]
};

export const PORT_MERCER_SCENARIO: PorterScenarioConfig = {
  id: 'port-mercer-chapter2',
  chapter: 'chapter2',
  realmId: 'port-mercer-realm',
  title: 'Port Mercer Harbor District',
  subtitle: "Chapter 2 — Junkyards, Walk-Up & Factory Smog Belt",
  mapCols: 50,
  mapRows: 36,
  westSidewalkCol: 11,
  southboundLaneCol: 12,
  northboundLaneCol: 13,
  eastSidewalkCol: 14,
  defaultWeather: 'mild',
  parTimeSec: 26,
  basePay: 7,
  maxTip: 10,
  shadedCols: [10, 11],
  sunnyCols: [14, 15],
  grittyMode: true,
  redLightRunnerChance: 0.24,
  thugCorners: [
    { x: 11, y: 18, label: 'Canal St NW Corner' }
  ],
  smogVents: [
    { x: 24, y: 8, driftX: -0.6, driftY: 2.2, radiusPx: 62, label: 'North Annex Stack' },
    { x: 29, y: 8, driftX: -0.4, driftY: 2.1, radiusPx: 64, label: 'East Dock Stack' },
    { x: 23, y: 17, driftX: 0.9, driftY: 2.0, radiusPx: 66, label: 'Smelter Vent' },
    { x: 25, y: 26, driftX: -0.5, driftY: 2.1, radiusPx: 62, label: 'Canning Plant Vent' },
    { x: 29, y: 26, driftX: -0.6, driftY: 2.0, radiusPx: 62, label: 'East Foundry Stack' }
  ],
  // Margo's Rolling Cart patrols clean sidewalks & crosswalks — stays out of East smog (x <= 20) & avoids Canal NW thug!
  foodCartRoute: [
    { x: -5, y: 27 },
    { x: 14, y: 27 },
    { x: 20, y: 27 },
    { x: 14, y: 27 },
    { x: 14, y: 12 },
    { x: 20, y: 12 },
    { x: 14, y: 12 },
    { x: -5, y: 12 },
    { x: 14, y: 12 },
    { x: 14, y: 27 }
  ],
  intersections: [
    {
      id: 'foundry_st',
      streetName: 'Foundry St',
      centerY: 28.5,
      westboundRows: [28],
      eastboundRows: [29],
      initialPhaseOffsetSec: 4.0,
      nsGreenDurationSec: 5.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.4,
      speedMultiplier: 1.25
    },
    {
      id: 'canal_st',
      streetName: 'Canal St',
      centerY: 19.5,
      westboundRows: [19],
      eastboundRows: [20],
      initialPhaseOffsetSec: 1.0,
      nsGreenDurationSec: 5.5,
      ewGreenDurationSec: 6.5,
      yellowDurationSec: 1.4,
      speedMultiplier: 1.35
    },
    {
      id: 'dock_st',
      streetName: 'Dock St',
      centerY: 10.5,
      westboundRows: [10],
      eastboundRows: [11],
      initialPhaseOffsetSec: 7.5,
      nsGreenDurationSec: 5.5,
      ewGreenDurationSec: 6.5,
      yellowDurationSec: 1.4,
      speedMultiplier: 1.45
    }
  ]
};

export const METRO_MIDTOWN_SCENARIO: PorterScenarioConfig = {
  id: 'metro-midtown-chapter3',
  chapter: 'chapter3',
  realmId: 'metro-midtown-realm',
  title: 'Metro Midtown Downtown',
  subtitle: 'Chapter 3 — Skyscrapers, 4-Lane Expressways & Subway Concourse',
  mapCols: 34,
  mapRows: 46,
  westSidewalkCol: 14,
  southboundLaneCol: 15,
  northboundLaneCol: 18,
  eastSidewalkCol: 19,
  southboundCols: [15, 16],
  northboundCols: [17, 18],
  avenueSpeedMultiplier: 2.05,
  defaultWeather: 'hot',
  parTimeSec: 40,
  basePay: 14,
  maxTip: 20,
  shadedCols: [13, 14],
  sunnyCols: [19, 20],
  redLightRunnerChance: 0.14,
  intersections: [
    {
      id: 'exchange_blvd',
      streetName: 'Exchange Blvd',
      centerY: 31.5,
      westboundRows: [30, 31],
      eastboundRows: [32, 33],
      initialPhaseOffsetSec: 3.0,
      nsGreenDurationSec: 5.5,
      ewGreenDurationSec: 7.5,
      yellowDurationSec: 1.5,
      speedMultiplier: 2.3
    },
    {
      id: 'central_pkwy',
      streetName: 'Central Pkwy',
      centerY: 15.5,
      westboundRows: [14, 15],
      eastboundRows: [16, 17],
      initialPhaseOffsetSec: 8.5,
      nsGreenDurationSec: 5.5,
      ewGreenDurationSec: 7.5,
      yellowDurationSec: 1.5,
      speedMultiplier: 2.2
    }
  ]
};

export const BOTANICAL_ESTATE_SCENARIO: PorterScenarioConfig = {
  id: 'botanical-estate-chapter4',
  chapter: 'chapter4',
  realmId: 'botanical-estate-realm',
  title: 'Hawthorne Botanical Estate',
  subtitle: "Chapter 4 — Toby's Triple-Booked Catering Gala",
  mapCols: 34,
  mapRows: 38,
  westSidewalkCol: 15,
  southboundLaneCol: 16,
  northboundLaneCol: 17,
  eastSidewalkCol: 18,
  avenueSpeedMultiplier: 1.35,
  defaultWeather: 'mild',
  parTimeSec: 30,
  basePay: 16,
  maxTip: 24,
  shadedCols: [14, 15],
  sunnyCols: [18, 19],
  estateMode: true,
  intersections: [
    {
      id: 'south_carriage_way',
      streetName: 'South Carriage Way',
      centerY: 26.5,
      westboundRows: [26],
      eastboundRows: [27],
      initialPhaseOffsetSec: 2.0,
      nsGreenDurationSec: 6.0,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5,
      speedMultiplier: 1.45,
      broken: true
    },
    {
      id: 'conservatory_loop',
      streetName: 'Conservatory Loop',
      centerY: 11.5,
      westboundRows: [11],
      eastboundRows: [12],
      initialPhaseOffsetSec: 6.0,
      nsGreenDurationSec: 6.0,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5,
      speedMultiplier: 1.6,
      broken: true
    }
  ]
};

export function createPorterRealmManager(
  biomes: BiomeRegistry,
  semantics: SemanticTileRegistry
): RealmManager {
  const manager = new RealmManager({ biomes, semantics });

  manager.registerSegment(['maple-avenue', 'maple_avenue.segment.txt'], mapleAvenueRaw);
  manager.registerSegment(['east-elm-annex', 'east_elm_annex.segment.txt'], eastElmAnnexRaw);
  manager.registerSegment(['west-birch-annex', 'west_birch_annex.segment.txt'], westBirchAnnexRaw);
  manager.registerSegment(['north-grand-tower', 'north_grand_tower.segment.txt'], northGrandTowerRaw);
  manager.registerSegment(['street-stub-6x4', 'street_stub_6x4.segment.txt'], streetStubRaw);
  manager.registerSegment(['grand-blvd-stub-6x6', 'grand_blvd_stub_6x6.segment.txt'], grandBlvdStubRaw);
  manager.registerSegment(['port-mercer', 'port_mercer.segment.txt'], portMercerRaw);
  manager.registerSegment(['toby-floor2', 'toby_floor2.segment.txt'], tobyFloor2Raw);
  manager.registerSegment(['toby-floor3', 'toby_floor3.segment.txt'], tobyFloor3Raw);
  manager.registerSegment(['pm-sewer-maze', 'pm_sewer_maze.segment.txt'], pmSewerMazeRaw);
  manager.registerSegment(['metro-midtown', 'metro_midtown.segment.txt'], metroMidtownRaw);
  manager.registerSegment(['midtown-subway', 'midtown_subway.segment.txt'], midtownSubwayRaw);
  manager.registerSegment(['botanical-estate', 'botanical_estate.segment.txt'], botanicalEstateRaw);
  manager.registerSegment(['estate-prep-kitchen', 'estate_prep_kitchen.segment.txt'], estatePrepKitchenRaw);

  const mapleRegion: RegionDefinition = {
    id: 'maple_avenue_region',
    name: 'Maple Avenue Core',
    biome: 'maple-avenue',
    segments: [{ id: 'maple_main', file: 'maple_avenue.segment.txt', x: 0, y: 0, biome: 'maple-avenue' }]
  };
  const eastElmRegion: RegionDefinition = {
    id: 'east_elm_region',
    name: 'East Elm Street Annex',
    biome: 'maple-avenue',
    segments: [
      { id: 'east_elm_seg', file: 'east_elm_annex.segment.txt', x: 0, y: 0, biome: 'maple-avenue' },
      // Continue Birch St (rows 19..22) and Cedar St (rows 28..31) through newly exposed East buffer cols 26..31
      { id: 'east_birch_cont', file: 'street_stub_6x4.segment.txt', x: 11, y: 15, biome: 'maple-avenue' },
      { id: 'east_cedar_cont', file: 'street_stub_6x4.segment.txt', x: 11, y: 24, biome: 'maple-avenue' }
    ]
  };
  const westBirchRegion: RegionDefinition = {
    id: 'west_birch_region',
    name: 'West Birch Street Annex',
    biome: 'maple-avenue',
    segments: [
      { id: 'west_birch_seg', file: 'west_birch_annex.segment.txt', x: 0, y: 0, biome: 'maple-avenue' },
      // Continue Elm St (rows 10..13) and Cedar St (rows 28..31) through newly exposed West buffer cols -6..-1
      { id: 'west_elm_cont', file: 'street_stub_6x4.segment.txt', x: 0, y: -4, biome: 'maple-avenue' },
      { id: 'west_cedar_cont', file: 'street_stub_6x4.segment.txt', x: 0, y: 14, biome: 'maple-avenue' }
    ]
  };
  const northGrandRegion: RegionDefinition = {
    id: 'north_grand_region',
    name: 'North Grand Blvd & Metro Commerce Tower',
    biome: 'maple-avenue',
    segments: [
      { id: 'north_grand_seg', file: 'north_grand_tower.segment.txt', x: 0, y: 0, biome: 'maple-avenue' }
    ]
  };
  const northGrandEastStubsRegion: RegionDefinition = {
    id: 'north_grand_east_stubs',
    name: 'East Buffer Street Continuations (for North Grand expansion)',
    biome: 'maple-avenue',
    segments: [
      // Continue Elm (10..13), Birch (19..22), and Cedar (28..31) through cols 26..31 when North Grand widens maxX before East Elm opens
      { id: 'ng_east_elm_cont', file: 'street_stub_6x4.segment.txt', x: 0, y: 0, biome: 'maple-avenue' },
      { id: 'ng_east_birch_cont', file: 'street_stub_6x4.segment.txt', x: 0, y: 9, biome: 'maple-avenue' },
      { id: 'ng_east_cedar_cont', file: 'street_stub_6x4.segment.txt', x: 0, y: 18, biome: 'maple-avenue' }
    ]
  };
  const westGrandStubRegion: RegionDefinition = {
    id: 'west_grand_stub_region',
    name: 'West Grand Blvd Scenic Continuation',
    biome: 'maple-avenue',
    segments: [
      { id: 'west_grand_cont', file: 'grand_blvd_stub_6x6.segment.txt', x: 0, y: 0, biome: 'maple-avenue' }
    ]
  };

  manager.registerRegion(mapleRegion);
  manager.registerRegion(eastElmRegion);
  manager.registerRegion(westBirchRegion);
  manager.registerRegion(northGrandRegion);
  manager.registerRegion(northGrandEastStubsRegion);
  manager.registerRegion(westGrandStubRegion);

  const mapleRealm: RealmDefinition = {
    id: 'maple-avenue-realm',
    name: 'Maple Avenue Neighborhood',
    defaultBiome: 'maple-avenue',
    defaultTile: '^t1',
    playerSpawn: { x: 18, y: 26 },
    chests: [
      {
        id: 'park_nook_chest',
        position: { x: 9, y: 36 },
        name: 'Park Stash Chest',
        loot: [{ id: 'cash_2', name: '$2.00 Cash', quantity: 2 }]
      },
      {
        id: 'east_elm_alley_chest',
        position: { x: 19, y: 5 },
        name: 'East Elm Alley Stash',
        condition: 'zone_east_elm',
        loot: [{ id: 'cash_3', name: '$3.00 Cash', quantity: 3 }]
      },
      {
        id: 'west_birch_garden_chest',
        position: { x: 6, y: 15 },
        name: 'Florist Garden Stash',
        condition: 'zone_west_birch',
        loot: [{ id: 'cash_3_5', name: '$3.50 Cash', quantity: 3.5 }]
      },
      {
        id: 'grand_blvd_corner_chest',
        position: { x: 10, y: -7 },
        name: 'Grand Blvd Corner Stash',
        condition: 'zone_north_grand',
        loot: [{ id: 'cash_4', name: '$4.00 Cash', quantity: 4 }]
      },
      {
        id: 'metro_plaza_chest',
        position: { x: 26, y: -7 },
        name: 'Metro Plaza Stash',
        condition: 'zone_north_grand',
        loot: [{ id: 'cash_5', name: '$5.00 Cash', quantity: 5 }]
      }
    ],
    portals: [],
    regions: [
      { id: 'maple_corridor', region: mapleRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' },
      {
        id: 'north_grand_east_cont',
        region: northGrandEastStubsRegion,
        origin: { x: 26, y: 10 },
        precedence: 15,
        condition: 'zone_north_grand',
        overrideAll: true
      },
      {
        id: 'east_elm_expansion',
        region: eastElmRegion,
        origin: { x: 15, y: 4 },
        precedence: 20,
        condition: 'zone_east_elm',
        overrideAll: true
      },
      {
        id: 'west_birch_expansion',
        region: westBirchRegion,
        origin: { x: -6, y: 14 },
        precedence: 20,
        condition: 'zone_west_birch',
        overrideAll: true
      },
      {
        id: 'north_grand_expansion',
        region: northGrandRegion,
        origin: { x: 0, y: -22 },
        precedence: 25,
        condition: 'zone_north_grand',
        overrideAll: true
      },
      {
        id: 'west_grand_continuation',
        region: westGrandStubRegion,
        origin: { x: -6, y: -6 },
        precedence: 25,
        condition: 'zone_north_grand && zone_west_birch',
        overrideAll: true
      }
    ]
  };
  manager.registerRealm(mapleRealm);

  // Chapter 2: Port Mercer Streets + Toby's 3-Story Walk-Up (2F & 3F stairwell realms)
  const portMercerRegion: RegionDefinition = {
    id: 'port_mercer_region',
    name: 'Port Mercer Harbor District',
    biome: 'port-mercer',
    segments: [{ id: 'port_mercer_main', file: 'port_mercer.segment.txt', x: 0, y: 0, biome: 'port-mercer' }]
  };
  const tobyFloor2Region: RegionDefinition = {
    id: 'toby_floor2_region',
    name: "Toby's Walk-Up — 2nd Floor",
    biome: 'toby-walkup',
    segments: [{ id: 'toby_floor2_main', file: 'toby_floor2.segment.txt', x: 0, y: 0, biome: 'toby-walkup' }]
  };
  const tobyFloor3Region: RegionDefinition = {
    id: 'toby_floor3_region',
    name: "Toby's Walk-Up — 3rd Floor Apartment",
    biome: 'toby-walkup',
    segments: [{ id: 'toby_floor3_main', file: 'toby_floor3.segment.txt', x: 0, y: 0, biome: 'toby-walkup' }]
  };

  manager.registerRegion(portMercerRegion);
  manager.registerRegion(tobyFloor2Region);
  manager.registerRegion(tobyFloor3Region);

  const portMercerRealm: RealmDefinition = {
    id: 'port-mercer-realm',
    name: 'Port Mercer Harbor District',
    defaultBiome: 'port-mercer',
    defaultTile: '^t1',
    playerSpawn: { x: 18, y: 25 },
    chests: [
      {
        id: 'pm_foundry_stash',
        position: { x: 15, y: 22 },
        name: 'Foundry Alley Stash',
        loot: [{ id: 'cash_5_pm', name: '$5.00 Cash', quantity: 5 }]
      },
      {
        id: 'pm_junkyard_stash',
        position: { x: -4, y: 5 },
        name: 'Junkyard Hidden Scrap Stash',
        loot: [{ id: 'cash_6_pm', name: '$6.00 Cash', quantity: 6 }]
      },
      {
        id: 'pm_factory_stash',
        position: { x: 31, y: 14 },
        name: 'Smelter Catwalk Stash',
        loot: [{ id: 'cash_6_5_pm', name: '$6.50 Cash', quantity: 6.5 }]
      },
      // 3 Secret Chests inside the otherwise inaccessible Sealed East Factory Compound (reached via Sewer Maze!)
      {
        id: 'pm_secret_factory_chest_1',
        position: { x: 23, y: 23 },
        name: 'Fenced Courtyard Lockbox',
        loot: [{ id: 'cash_7_sf', name: '$7.00 Cash', quantity: 7 }]
      },
      {
        id: 'pm_secret_factory_chest_2',
        position: { x: 28, y: 23 },
        name: 'Abandoned Smelter Crate',
        loot: [{ id: 'cash_8_sf', name: '$8.00 Cash', quantity: 8 }]
      },
      {
        id: 'pm_secret_factory_chest_3',
        position: { x: 28, y: 24 },
        name: "Foreman's Sealed Safebox",
        loot: [{ id: 'cash_10_sf', name: '$10.00 Cash', quantity: 10 }]
      }
    ],
    portals: [
      {
        id: 'toby_1f_to_2f',
        position: { x: 7, y: 5 },
        targetRealm: 'toby-floor2-realm',
        targetPosition: { x: 2, y: 5 },
        name: 'Stairs to 2nd Floor',
        variant: 'stairs_up'
      },
      {
        id: 'pm_sewer_entry',
        position: { x: 0, y: 15 },
        targetRealm: 'pm-sewer-maze-realm',
        targetPosition: { x: 2, y: 8 },
        name: 'Sewer Access Hatch',
        variant: 'stairs_down'
      },
      {
        id: 'pm_factory_sewer_back',
        position: { x: 23, y: 24 },
        targetRealm: 'pm-sewer-maze-realm',
        targetPosition: { x: 20, y: 8 },
        name: 'Factory Sewer Hatch',
        variant: 'stairs_down'
      }
    ],
    regions: [
      { id: 'port_mercer_core', region: portMercerRegion, origin: { x: -12, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  const tobyFloor2Realm: RealmDefinition = {
    id: 'toby-floor2-realm',
    name: "Toby's Walk-Up — 2nd Floor",
    defaultBiome: 'toby-walkup',
    defaultTile: '#w2',
    playerSpawn: { x: 2, y: 5 },
    chests: [
      {
        id: 'toby_2f_hall_stash',
        position: { x: 1, y: 1 },
        name: '2nd-Floor Hallway Stash',
        loot: [{ id: 'cash_5_toby2f', name: '$5.00 Cash', quantity: 5 }]
      }
    ],
    portals: [
      {
        id: 'toby_2f_to_1f',
        position: { x: 2, y: 6 },
        targetRealm: 'port-mercer-realm',
        targetPosition: { x: 8, y: 6 },
        name: 'Stairs to Lobby (1F)',
        variant: 'stairs_down'
      },
      {
        id: 'toby_2f_to_3f',
        position: { x: 6, y: 2 },
        targetRealm: 'toby-floor3-realm',
        targetPosition: { x: 2, y: 6 },
        name: "Stairs to Toby's Apt (3F)",
        variant: 'stairs_up'
      }
    ],
    regions: [
      { id: 'toby_2f_core', region: tobyFloor2Region, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  const tobyFloor3Realm: RealmDefinition = {
    id: 'toby-floor3-realm',
    name: "Toby's 3rd-Floor Walk-Up Apartment",
    defaultBiome: 'toby-walkup',
    defaultTile: '#w2',
    playerSpawn: { x: 2, y: 6 },
    chests: [
      {
        id: 'toby_couch_change',
        position: { x: 8, y: 6 },
        name: "Toby's Couch Cushion Stash",
        loot: [{ id: 'cash_4_toby', name: '$4.00 Cash', quantity: 4 }]
      }
    ],
    portals: [
      {
        id: 'toby_3f_to_2f',
        position: { x: 2, y: 7 },
        targetRealm: 'toby-floor2-realm',
        targetPosition: { x: 6, y: 3 },
        name: 'Stairs to 2nd Floor',
        variant: 'stairs_down'
      }
    ],
    regions: [
      { id: 'toby_3f_core', region: tobyFloor3Region, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  const pmSewerMazeRegion: RegionDefinition = {
    id: 'pm_sewer_maze_region',
    name: 'Port Mercer Sewer Tunnels',
    biome: 'port-mercer-sewer',
    segments: [{ id: 'pm_sewer_maze_main', file: 'pm_sewer_maze.segment.txt', x: 0, y: 0, biome: 'port-mercer-sewer' }]
  };
  manager.registerRegion(pmSewerMazeRegion);

  const pmSewerMazeRealm: RealmDefinition = {
    id: 'pm-sewer-maze-realm',
    name: 'Port Mercer Underground Sewer Maze',
    defaultBiome: 'port-mercer-sewer',
    defaultTile: '#w2',
    playerSpawn: { x: 2, y: 8 },
    chests: [
      {
        id: 'pm_sewer_north_chest',
        position: { x: 11, y: 1 },
        name: 'North Drainpipe Stash',
        loot: [{ id: 'cash_5_5_sew', name: '$5.50 Cash', quantity: 5.5 }]
      },
      {
        id: 'pm_sewer_sw_chest',
        position: { x: 1, y: 14 },
        name: 'Sluice Gate Stash',
        loot: [{ id: 'cash_4_5_sew', name: '$4.50 Cash', quantity: 4.5 }]
      }
    ],
    portals: [
      {
        id: 'pm_sewer_to_junkyard',
        position: { x: 1, y: 8 },
        targetRealm: 'port-mercer-realm',
        targetPosition: { x: 0, y: 16 },
        name: 'Exit to Junkyard Alley',
        variant: 'stairs_up'
      },
      {
        id: 'pm_sewer_to_factory',
        position: { x: 21, y: 8 },
        targetRealm: 'port-mercer-realm',
        targetPosition: { x: 24, y: 24 },
        name: 'Exit to Sealed East Factory',
        variant: 'stairs_up'
      }
    ],
    regions: [
      { id: 'pm_sewer_core', region: pmSewerMazeRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  manager.registerRealm(portMercerRealm);
  manager.registerRealm(tobyFloor2Realm);
  manager.registerRealm(tobyFloor3Realm);
  manager.registerRealm(pmSewerMazeRealm);

  // Chapter 3: Metro Midtown Downtown + Underground Subway Concourse
  const metroMidtownRegion: RegionDefinition = {
    id: 'metro_midtown_region',
    name: 'Metro Midtown Core',
    biome: 'metro-midtown',
    segments: [{ id: 'metro_midtown_main', file: 'metro_midtown.segment.txt', x: 0, y: 0, biome: 'metro-midtown' }]
  };
  const midtownSubwayRegion: RegionDefinition = {
    id: 'midtown_subway_region',
    name: 'Midtown Subway Concourse',
    biome: 'midtown-subway',
    segments: [{ id: 'midtown_subway_main', file: 'midtown_subway.segment.txt', x: 0, y: 0, biome: 'midtown-subway' }]
  };
  manager.registerRegion(metroMidtownRegion);
  manager.registerRegion(midtownSubwayRegion);

  const metroMidtownRealm: RealmDefinition = {
    id: 'metro-midtown-realm',
    name: 'Metro Midtown Downtown',
    defaultBiome: 'metro-midtown',
    defaultTile: '^t1',
    playerSpawn: { x: 8, y: 39 },
    chests: [
      {
        id: 'mt_nw_plaza_chest',
        position: { x: 3, y: 19 },
        name: 'Skyline Plaza Stash',
        loot: [{ id: 'cash_8_mt', name: '$8.00 Cash', quantity: 8 }]
      },
      {
        id: 'mt_ne_plaza_chest',
        position: { x: 30, y: 28 },
        name: 'Galleria Courtyard Stash',
        loot: [{ id: 'cash_9_mt', name: '$9.00 Cash', quantity: 9 }]
      }
    ],
    portals: [
      {
        id: 'mt_sub_sw_down',
        position: { x: 13, y: 37 },
        targetRealm: 'midtown-subway-realm',
        targetPosition: { x: 4, y: 18 },
        name: 'Subway Concourse (SW)',
        variant: 'stairs_down'
      },
      {
        id: 'mt_sub_se_down',
        position: { x: 20, y: 37 },
        targetRealm: 'midtown-subway-realm',
        targetPosition: { x: 17, y: 18 },
        name: 'Subway Concourse (SE)',
        variant: 'stairs_down'
      },
      {
        id: 'mt_sub_nw_down',
        position: { x: 13, y: 11 },
        targetRealm: 'midtown-subway-realm',
        targetPosition: { x: 4, y: 3 },
        name: 'Subway Concourse (NW)',
        variant: 'stairs_down'
      },
      {
        id: 'mt_sub_ne_down',
        position: { x: 20, y: 11 },
        targetRealm: 'midtown-subway-realm',
        targetPosition: { x: 17, y: 3 },
        name: 'Subway Concourse (NE)',
        variant: 'stairs_down'
      }
    ],
    regions: [
      { id: 'metro_midtown_core', region: metroMidtownRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  const midtownSubwayRealm: RealmDefinition = {
    id: 'midtown-subway-realm',
    name: 'Midtown Subway Concourse',
    defaultBiome: 'midtown-subway',
    defaultTile: '#w2',
    playerSpawn: { x: 4, y: 18 },
    chests: [
      {
        id: 'mt_subway_kiosk_chest',
        position: { x: 10, y: 10 },
        name: 'Subway Token Kiosk Stash',
        loot: [{ id: 'cash_10_sub', name: '$10.00 Cash', quantity: 10 }]
      }
    ],
    portals: [
      {
        id: 'mt_sub_sw_up',
        position: { x: 3, y: 18 },
        targetRealm: 'metro-midtown-realm',
        targetPosition: { x: 13, y: 36 },
        name: 'Exit to Grand Central (SW)',
        variant: 'stairs_up'
      },
      {
        id: 'mt_sub_se_up',
        position: { x: 18, y: 18 },
        targetRealm: 'metro-midtown-realm',
        targetPosition: { x: 20, y: 36 },
        name: 'Exit to Midtown Deli (SE)',
        variant: 'stairs_up'
      },
      {
        id: 'mt_sub_nw_up',
        position: { x: 3, y: 3 },
        targetRealm: 'metro-midtown-realm',
        targetPosition: { x: 13, y: 12 },
        name: 'Exit to Pinnacle Tower (NW)',
        variant: 'stairs_up'
      },
      {
        id: 'mt_sub_ne_up',
        position: { x: 18, y: 3 },
        targetRealm: 'metro-midtown-realm',
        targetPosition: { x: 20, y: 12 },
        name: 'Exit to Vanguard Tower (NE)',
        variant: 'stairs_up'
      }
    ],
    regions: [
      { id: 'midtown_subway_core', region: midtownSubwayRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  manager.registerRealm(metroMidtownRealm);
  manager.registerRealm(midtownSubwayRealm);

  // Chapter 4: Hawthorne Botanical Estate & Underground Prep Kitchen
  const botanicalEstateRegion: RegionDefinition = {
    id: 'botanical_estate_region',
    name: 'Hawthorne Botanical Estate Grounds',
    biome: 'botanical-estate',
    segments: [{ id: 'botanical_estate_main', file: 'botanical_estate.segment.txt', x: 0, y: 0, biome: 'botanical-estate' }]
  };
  const estatePrepKitchenRegion: RegionDefinition = {
    id: 'estate_prep_kitchen_region',
    name: 'Estate Underground Prep Kitchen',
    biome: 'estate-prep-kitchen',
    segments: [
      { id: 'estate_prep_kitchen_main', file: 'estate_prep_kitchen.segment.txt', x: 0, y: 0, biome: 'estate-prep-kitchen' }
    ]
  };
  manager.registerRegion(botanicalEstateRegion);
  manager.registerRegion(estatePrepKitchenRegion);

  const botanicalEstateRealm: RealmDefinition = {
    id: 'botanical-estate-realm',
    name: 'Hawthorne Botanical Estate & Park Gala',
    defaultBiome: 'botanical-estate',
    defaultTile: '^t1',
    playerSpawn: { x: 26, y: 31 },
    chests: [
      {
        id: 'es_west_hedge_chest',
        position: { x: 4, y: 14 },
        name: 'West Boxwood Hedge Tip Jar',
        loot: [{ id: 'cash_9_es_w', name: '$9.00 Cash', quantity: 9 }]
      },
      {
        id: 'es_east_hedge_chest',
        position: { x: 29, y: 14 },
        name: 'East Rose Hedge Gala Stash',
        loot: [{ id: 'cash_10_es_e', name: '$10.00 Cash', quantity: 10 }]
      }
    ],
    portals: [
      {
        id: 'es_kit_nw_down',
        position: { x: 13, y: 9 },
        targetRealm: 'estate-prep-kitchen-realm',
        targetPosition: { x: 3, y: 3 },
        name: 'Prep Kitchen Stairs (NW)',
        variant: 'stairs_down'
      },
      {
        id: 'es_kit_ne_down',
        position: { x: 20, y: 9 },
        targetRealm: 'estate-prep-kitchen-realm',
        targetPosition: { x: 18, y: 3 },
        name: 'Prep Kitchen Stairs (NE)',
        variant: 'stairs_down'
      },
      {
        id: 'es_kit_sw_down',
        position: { x: 13, y: 29 },
        targetRealm: 'estate-prep-kitchen-realm',
        targetPosition: { x: 3, y: 14 },
        name: 'Prep Kitchen Stairs (SW)',
        variant: 'stairs_down'
      },
      {
        id: 'es_kit_se_down',
        position: { x: 20, y: 29 },
        targetRealm: 'estate-prep-kitchen-realm',
        targetPosition: { x: 18, y: 14 },
        name: 'Prep Kitchen Stairs (SE)',
        variant: 'stairs_down'
      }
    ],
    regions: [
      { id: 'botanical_estate_core', region: botanicalEstateRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  const estatePrepKitchenRealm: RealmDefinition = {
    id: 'estate-prep-kitchen-realm',
    name: 'Estate Underground Prep Kitchen',
    defaultBiome: 'estate-prep-kitchen',
    defaultTile: '#w2',
    playerSpawn: { x: 18, y: 14 },
    chests: [
      {
        id: 'es_kitchen_pantry_chest',
        position: { x: 10, y: 9 },
        name: 'Cold Pantry Petty Cash Box',
        loot: [{ id: 'cash_12_es_kit', name: '$12.00 Cash', quantity: 12 }]
      }
    ],
    portals: [
      {
        id: 'es_kit_nw_up',
        position: { x: 2, y: 2 },
        targetRealm: 'botanical-estate-realm',
        targetPosition: { x: 13, y: 10 },
        name: 'Stairs Up to Palm Court (NW)',
        variant: 'stairs_up'
      },
      {
        id: 'es_kit_ne_up',
        position: { x: 19, y: 2 },
        targetRealm: 'botanical-estate-realm',
        targetPosition: { x: 20, y: 10 },
        name: 'Stairs Up to Orchid Hall (NE)',
        variant: 'stairs_up'
      },
      {
        id: 'es_kit_sw_up',
        position: { x: 2, y: 15 },
        targetRealm: 'botanical-estate-realm',
        targetPosition: { x: 13, y: 28 },
        name: 'Stairs Up to Gatehouse / Wedding (SW)',
        variant: 'stairs_up'
      },
      {
        id: 'es_kit_se_up',
        position: { x: 19, y: 15 },
        targetRealm: 'botanical-estate-realm',
        targetPosition: { x: 20, y: 28 },
        name: "Stairs Up to Toby's Truck (SE)",
        variant: 'stairs_up'
      }
    ],
    regions: [
      { id: 'estate_prep_kitchen_core', region: estatePrepKitchenRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };

  manager.registerRealm(botanicalEstateRealm);
  manager.registerRealm(estatePrepKitchenRealm);

  return manager;
}
