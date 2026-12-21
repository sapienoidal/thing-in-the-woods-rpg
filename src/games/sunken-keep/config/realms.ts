import {
  BiomeRegistry,
  RealmDefinition,
  RealmManager,
  RegionDefinition,
  SemanticTileRegistry
} from '../../../shared/engine';

import keepCourtyardRaw from '../data/segments/keep_courtyard.segment.txt?raw';
import experimentRaw from '../data/segments/experiment.segment.txt?raw';
import cryptVaultRaw from '../data/segments/crypt_vault.segment.txt?raw';

export function createSunkenKeepRealmManager(
  biomes: BiomeRegistry,
  semantics: SemanticTileRegistry
): RealmManager {
  const manager = new RealmManager({ biomes, semantics });

  manager.registerSegment(['experiment', 'experiment.segment.txt'], experimentRaw);
  manager.registerSegment(['keep-courtyard', 'keep_courtyard.segment.txt'], keepCourtyardRaw);
  manager.registerSegment(['crypt-vault', 'crypt_vault.segment.txt'], cryptVaultRaw);

  const experimentRegion: RegionDefinition = {
    id: 'experiment_region',
    name: 'Experiment',
    biome: 'keep-courtyard',
    segments: [{ id: 'experiment_main', file: 'experiment.segment.txt', x: 0, y: 0, biome: 'keep-courtyard' }]
  };
  manager.registerRegion(experimentRegion);

  const courtyardRegion: RegionDefinition = {
    id: 'courtyard_region',
    name: 'Outer Keep Courtyard',
    biome: 'keep-courtyard',
    segments: [{ id: 'courtyard_main', file: 'keep_courtyard.segment.txt', x: 0, y: 0, biome: 'keep-courtyard' }]
  };
  manager.registerRegion(courtyardRegion);

  const cryptRegion: RegionDefinition = {
    id: 'crypt_region',
    name: 'Sunken Crypt Vault',
    biome: 'sunken-crypt',
    segments: [{ id: 'crypt_main', file: 'crypt_vault.segment.txt', x: 0, y: 0, biome: 'sunken-crypt' }]
  };
  manager.registerRegion(cryptRegion);

  const experimentRealm: RealmDefinition = {
    id: 'experiment-realm',
    name: 'Experiment',
    defaultBiome: 'keep-courtyard',
    playerSpawn: { x: 7, y: 13 },
    chests: [
      {
        id: 'exp_brazier_chest',
        position: { x: 11, y: 13 },
        name: 'Wayfarer Strongbox',
        loot: [
          {
            id: 'keep_signet',
            name: 'Warden Signet',
            storyCritical: true,
            storyFlag: 'story.found_warden_signet'
          }
        ]
      }
    ],
    portals: [
      {
        id: 'to_keep',
        position: { x: 7, y: 0 },
        targetRealm: 'keep-realm',
        targetPosition: { x: 7, y: 2 },
        name: 'Path to the Keep'
      },
    ],
    regions: [
      { id: 'experiment_main', region: experimentRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' },
    ]
  };
  manager.registerRealm(experimentRealm);

  const keepRealm: RealmDefinition = {
    id: 'keep-realm',
    name: 'Outer Keep Courtyard',
    defaultBiome: 'keep-courtyard',
    playerSpawn: { x: 7, y: 1 },
    chests: [
      {
        id: 'courtyard_ne_chest',
        position: { x: 13, y: 1 },
        name: 'Rampart Supply Chest',
        loot: [{ id: 'iron_lantern', name: 'Iron Lantern' }]
      },
      {
        id: 'courtyard_sw_chest',
        position: { x: 2, y: 12 },
        name: 'Mossy Relic Chest',
        loot: [
          {
            id: 'crypt_seal',
            name: 'Sunken Crypt Seal',
            storyCritical: true,
            storyFlag: 'story.found_crypt_seal'
          }
        ]
      }
    ],
    portals: [
      {
        id: 'to_experiment',
        position: { x: 7, y: 0 },
        targetRealm: 'experiment-realm',
        targetPosition: { x: 7, y: 2 },
        name: 'Path to Experiment'
      },
      {
        id: 'to_crypt',
        position: { x: 6, y: 12 },
        targetRealm: 'crypt-realm',
        targetPosition: { x: 6, y: 2 },
        name: 'Stairs to Sunken Crypt',
        variant: 'stairs_down'
      }
    ],
    regions: [
      { id: 'keep_main', region: courtyardRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };
  manager.registerRealm(keepRealm);

  const cryptRealm: RealmDefinition = {
    id: 'crypt-realm',
    name: 'Sunken Crypt Vault',
    defaultBiome: 'sunken-crypt',
    playerSpawn: { x: 6, y: 2 },
    chests: [
      {
        id: 'crypt_west_alcove',
        position: { x: 1, y: 6 },
        name: 'West Reliquary',
        loot: [{ id: 'silver_chalice', name: 'Tarnished Chalice' }]
      },
      {
        id: 'crypt_east_alcove',
        position: { x: 10, y: 6 },
        name: 'East Reliquary',
        loot: [{ id: 'runed_tablet', name: 'Runed Slate Fragment' }]
      },
      {
        id: 'crypt_vault_left',
        position: { x: 5, y: 10 },
        name: 'Vault Coffer (West)',
        loot: [{ id: 'obsidian_idol', name: 'Obsidian Idol' }]
      },
      {
        id: 'crypt_vault_right',
        position: { x: 7, y: 10 },
        name: 'Vault Coffer (East)',
        loot: [
          {
            id: 'crown_of_the_keep',
            name: 'Crown of the Sunken Keep',
            storyCritical: true,
            storyFlag: 'story.recovered_keep_crown'
          }
        ]
      }
    ],
    portals: [
      {
        id: 'to_keep',
        position: { x: 6, y: 1 },
        targetRealm: 'keep-realm',
        targetPosition: { x: 6, y: 11 },
        name: 'Stairs to Keep Courtyard',
        variant: 'stairs_up'
      }
    ],
    regions: [
      { id: 'crypt_main', region: cryptRegion, origin: { x: 0, y: 0 }, precedence: 10, condition: 'true' }
    ]
  };
  manager.registerRealm(cryptRealm);

  return manager;
}

