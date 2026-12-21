import {
  BiomeRegistry,
  RealmDefinition,
  RealmManager,
  RegionDefinition,
  SemanticTileRegistry
} from '../../../shared/engine';
import { STRUCTURE_FOOTPRINTS } from './tiles';

import villageSegmentRaw from '../data/segments/village.segment.txt?raw';
import forestEdgeSegmentRaw from '../data/segments/forest_edge.segment.txt?raw';
import deepForestSegmentRaw from '../data/segments/deep_forest.segment.txt?raw';
import forestTempleSegmentRaw from '../data/segments/forest_temple.segment.txt?raw';
import sampleHouseSegmentRaw from '../data/segments/sample_house.segment.txt?raw';

export const THING_IN_THE_WOODS_SEGMENTS: Record<string, string> = {
  'village': villageSegmentRaw,
  'forest-edge': forestEdgeSegmentRaw,
  'deep-forest': deepForestSegmentRaw,
  'forest-temple': forestTempleSegmentRaw,
  'sample-house': sampleHouseSegmentRaw
};

export function createThingInTheWoodsRealmManager(
  biomes: BiomeRegistry,
  semantics: SemanticTileRegistry
): RealmManager {
  const manager = new RealmManager({
    biomes,
    semantics,
    structureFootprints: STRUCTURE_FOOTPRINTS
  });

  manager.registerSegment(['village', 'village.segment.txt', 'data/segments/village.segment.txt'], villageSegmentRaw);
  manager.registerSegment(['forest-edge', 'forest_edge', 'forest_edge.segment.txt', 'data/segments/forest_edge.segment.txt'], forestEdgeSegmentRaw);
  manager.registerSegment(['deep-forest', 'deep_forest', 'deep_forest.segment.txt', 'data/segments/deep_forest.segment.txt'], deepForestSegmentRaw);
  manager.registerSegment(['forest-temple', 'forest_temple', 'forest_temple.segment.txt', 'data/segments/forest_temple.segment.txt'], forestTempleSegmentRaw);
  manager.registerSegment(['sample-house', 'sample_house', 'sample_house.segment.txt', 'data/segments/sample_house.segment.txt'], sampleHouseSegmentRaw);

  const oakhavenRegion: RegionDefinition = {
    id: 'oakhaven_village',
    name: 'Oakhaven Village Shire',
    biome: 'village',
    defaultGround: '...',
    defaultBarrier: 'XXX',
    segments: [
      { id: 'village_square', file: 'village.segment.txt', x: 0, y: 0, biome: 'village' },
      { id: 'west_cottage', file: 'sample_house.segment.txt', x: -9, y: 4, biome: 'village' }
    ],
    connectors: [
      { from: { x: -1, y: 7 }, to: { x: 0, y: 7 }, tile: '-2-' }
    ]
  };
  manager.registerRegion(oakhavenRegion);

  const woodsRegion: RegionDefinition = {
    id: 'whispering_woods',
    name: 'Whispering Woods & Temple Sanctum',
    biome: 'forest-edge',
    defaultGround: '...',
    defaultBarrier: 'XXX',
    segments: [
      { id: 'forest_edge', file: 'forest_edge.segment.txt', x: 0, y: 0, biome: 'forest-edge' },
      { id: 'deep_forest', file: 'deep_forest.segment.txt', x: 0, y: 15, biome: 'deep-forest' },
      { id: 'forest_temple', file: 'forest_temple.segment.txt', x: 0, y: 30, biome: 'forest-temple' }
    ]
  };
  manager.registerRegion(woodsRegion);

  const mortalRealm: RealmDefinition = {
    id: 'mortal-realm',
    name: 'The Mortal Realm',
    defaultBiome: 'deep-ocean',
    defaultTile: '~xx',
    playerSpawn: { x: 17, y: 7 },
    chests: [
      {
        id: 'oakhaven_supply_chest',
        position: { x: 16, y: 9 },
        name: 'Oakhaven Supply Chest',
        loot: [
          { id: 'hunters_arrows', name: "Hunter's Arrows", quantity: 12 },
          {
            id: 'oakhaven_charter',
            name: 'Oakhaven Charter Seal',
            storyCritical: true,
            storyFlag: 'story.found_oakhaven_charter'
          }
        ]
      },
      {
        id: 'forest_edge_reliquary',
        position: { x: 16, y: 22 },
        name: 'Weathered Forest Coffer',
        loot: [
          {
            id: 'deity_obsidian_shard',
            name: 'Obsidian Shrine Shard',
            storyCritical: true,
            storyFlag: 'story.found_obsidian_shard'
          }
        ]
      }
    ],
    portals: [
      {
        id: 'temple_portal_fae',
        position: { x: 17, y: 57 },
        targetRealm: 'fae-wilds',
        targetPosition: { x: 7, y: 7 },
        name: 'Portal to the Fae Wilds'
      }
    ],
    regions: [
      {
        id: 'oakhaven_peaceful',
        region: oakhavenRegion,
        origin: { x: 10, y: 0 },
        precedence: 10,
        condition: '!story.oakhaven_invaded'
      },
      {
        id: 'whispering_woods_main',
        region: woodsRegion,
        origin: { x: 10, y: 15 },
        precedence: 10,
        condition: 'true'
      }
    ]
  };
  manager.registerRealm(mortalRealm);

  const faeWildsRealm: RealmDefinition = {
    id: 'fae-wilds',
    name: 'The Fae Wilds',
    defaultBiome: 'deep-forest',
    defaultTile: '...',
    playerSpawn: { x: 7, y: 7 },
    chests: [
      {
        id: 'fae_glade_coffer',
        position: { x: 8, y: 7 },
        name: 'Fae Glade Coffer',
        loot: [
          {
            id: 'luminous_heartstone',
            name: 'Luminous Heartstone',
            storyCritical: true,
            storyFlag: 'story.found_luminous_heartstone'
          }
        ]
      }
    ],
    portals: [
      {
        id: 'fae_return_portal',
        position: { x: 7, y: 7 },
        targetRealm: 'mortal-realm',
        targetPosition: { x: 17, y: 56 },
        name: 'Portal to Mortal Realm'
      }
    ],
    regions: [
      {
        id: 'fae_sanctum',
        region: woodsRegion,
        origin: { x: 0, y: 0 },
        precedence: 10,
        condition: 'true'
      }
    ]
  };
  manager.registerRealm(faeWildsRealm);

  return manager;
}

