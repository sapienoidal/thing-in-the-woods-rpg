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
import streetStubRaw from '../data/segments/street_stub_6x4.segment.txt?raw';

export type DeliveryRatingTier = 'excellent' | 'good' | 'fair' | 'poor' | 'abysmal';
export type PorterZoneId = 'zone_east_elm' | 'zone_west_birch';
export type PorterLocationId = 'maple_dispatch' | 'shady_pines' | 'elm_bakery' | 'birch_florist' | 'cedar_diner';

export type PorterFoodCounterId = 'cedar_diner' | 'elm_bakery_pastry';

export interface PorterDinerMenuItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  healHp: number;
  restoreStamina: number;
  /** Shown only when the player is injured and cannot afford even the cheapest paid meal. */
  brokeFallback?: boolean;
}

export interface PorterFoodCounterConfig {
  id: PorterFoodCounterId;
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

export const PORTER_FOOD_COUNTERS: Record<PorterFoodCounterId, PorterFoodCounterConfig> = {
  cedar_diner: {
    id: 'cedar_diner',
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
      full: `"Welcome to Cedar Corner Diner! You're looking healthy at 100% HP—feel free to grab a coffee or swing back anytime Maple Ave traffic clips you."`
    }
  },
  elm_bakery_pastry: {
    id: 'elm_bakery_pastry',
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
  /** Optional outbound parcel offered right at the destination building upon delivery. */
  outboundJob?: PorterJobLead;
  /** Optional tips / rumors shared by the destination NPC about other open courier jobs. */
  jobTips?: PorterJobLead[];
}

export interface PorterScenarioConfig {
  id: string;
  realmId: string;
  title: string;
  subtitle: string;
  mapCols: number;
  mapRows: number;
  westSidewalkCol: number;
  southboundLaneCol: number;
  northboundLaneCol: number;
  eastSidewalkCol: number;
  defaultWeather: 'hot' | 'mild' | 'cold';
  parTimeSec: number;
  basePay: number;
  maxTip: number;
  /** Columns that are cast in shade vs direct sun on sidewalks. */
  shadedCols: number[];
  sunnyCols: number[];
  /** Cross-streets to traverse heading north/south. */
  intersections: Array<{
    id: string;
    streetName: string;
    centerY: number;
    westboundRow: number;
    eastboundRow: number;
    initialPhaseOffsetSec: number;
    nsGreenDurationSec: number;
    ewGreenDurationSec: number;
    yellowDurationSec: number;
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
  }
};

export const PORTER_LOCATIONS: Record<PorterLocationId, PorterLocationConfig> = {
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
    maxTip: 12,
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
    maxTip: 14,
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
    maxTip: 15,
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
    maxTip: 18,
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
    maxTip: 15,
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
  maxTip: 12,
  shadedCols: [10, 11],
  sunnyCols: [14, 15],
  intersections: [
    {
      id: 'cedar_st',
      streetName: 'Cedar St',
      centerY: 29.5,
      westboundRow: 29,
      eastboundRow: 30,
      initialPhaseOffsetSec: 5.5,
      nsGreenDurationSec: 6.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5
    },
    {
      id: 'birch_st',
      streetName: 'Birch St',
      centerY: 20.5,
      westboundRow: 20,
      eastboundRow: 21,
      initialPhaseOffsetSec: 0.5,
      nsGreenDurationSec: 6.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5
    },
    {
      id: 'elm_st',
      streetName: 'Elm St',
      centerY: 11.5,
      westboundRow: 11,
      eastboundRow: 12,
      initialPhaseOffsetSec: 9.0,
      nsGreenDurationSec: 6.5,
      ewGreenDurationSec: 6.0,
      yellowDurationSec: 1.5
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
  manager.registerSegment(['street-stub-6x4', 'street_stub_6x4.segment.txt'], streetStubRaw);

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

  manager.registerRegion(mapleRegion);
  manager.registerRegion(eastElmRegion);
  manager.registerRegion(westBirchRegion);

  const mapleRealm: RealmDefinition = {
    id: 'maple-avenue-realm',
    name: 'Maple Avenue Neighborhood',
    defaultBiome: 'maple-avenue',
    defaultTile: '^t1',
    playerSpawn: { x: 17, y: 36 },
    portals: [],
    regions: [
      { id: 'maple_corridor', region: mapleRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' },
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
      }
    ]
  };
  manager.registerRealm(mapleRealm);

  return manager;
}
