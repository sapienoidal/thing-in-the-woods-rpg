import {
  BiomeRegistry,
  RealmDefinition,
  RealmManager,
  RegionDefinition,
  SemanticTileRegistry
} from '../../../shared/engine';

import mapleAvenueRaw from '../data/segments/maple_avenue.segment.txt?raw';

export type DeliveryRatingTier = 'excellent' | 'good' | 'fair' | 'poor' | 'abysmal';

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
  originNpc: {
    name: string;
    role: string;
    pos: { x: number; y: number };
    greeting: string;
    packageName: string;
    packageNote: string;
  };
  destinationNpc: {
    name: string;
    role: string;
    pos: { x: number; y: number };
    waitingNote: string;
    deliveryResponses: Record<DeliveryRatingTier, string[]>;
  };
  /** Columns that are cast in shade vs direct sun on sidewalks. */
  shadedCols: number[];
  sunnyCols: number[];
  /** Cross-streets to traverse heading north (y ranges). */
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

export const MAPLE_AVENUE_SCENARIO: PorterScenarioConfig = {
  id: 'maple-avenue-morning',
  realmId: 'maple-avenue-realm',
  title: 'Scenario 1: Maple Avenue Morning',
  subtitle: 'Sunny Lobby → Shady Pines Studio (3 Cross-Streets)',
  mapCols: 26,
  mapRows: 44,
  westSidewalkCol: 11,
  southboundLaneCol: 12,
  northboundLaneCol: 13,
  eastSidewalkCol: 14,
  defaultWeather: 'hot',
  parTimeSec: 28,
  basePay: 8,
  maxTip: 12,
  originNpc: {
    name: 'Mina',
    role: 'Maple Dispatch Clerk',
    pos: { x: 17, y: 34 },
    greeting:
      "Morning! Got an urgent tube of botanical prints for Arthur at Shady Pines Studio—three blocks north on the shaded side of Maple Ave. It's already heating up out there, so try to cross over at a red light instead of doubling back!",
    packageName: 'Botanical Print Tube (Fragile)',
    packageNote: 'Keep out of traffic—near-misses dent the tube!'
  },
  destinationNpc: {
    name: 'Arthur',
    role: 'Shady Pines Studio Curator',
    pos: { x: 8, y: 6 },
    waitingNote: 'Waiting inside Shady Pines Studio (NW corner, past Elm St).',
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
        "The tube looks like it lost an argument with a bumper, and I nearly gave up waiting.",
        "I'll sign for it reluctantly, but Dispatch is going to hear about how rough this arrival was."
      ],
      abysmal: [
        'Good heavens, what happened out there?! This tube is battered and half the morning is gone!',
        "Abysmal. Between the delay and the damage, I'm lucky there's anything salvageable left inside.",
        "I've seen pigeons deliver mail faster and gentler than that. Let's hope tomorrow goes better."
      ]
    }
  },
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

  const mapleRegion: RegionDefinition = {
    id: 'maple_avenue_region',
    name: 'Maple Avenue',
    biome: 'maple-avenue',
    segments: [{ id: 'maple_main', file: 'maple_avenue.segment.txt', x: 0, y: 0, biome: 'maple-avenue' }]
  };
  manager.registerRegion(mapleRegion);

  const mapleRealm: RealmDefinition = {
    id: 'maple-avenue-realm',
    name: 'Maple Avenue Neighborhood',
    defaultBiome: 'maple-avenue',
    // Player begins right inside the origination building lobby!
    playerSpawn: { x: 17, y: 36 },
    portals: [],
    regions: [
      { id: 'maple_corridor', region: mapleRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };
  manager.registerRealm(mapleRealm);

  return manager;
}
