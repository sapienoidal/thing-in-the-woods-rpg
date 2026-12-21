import Phaser from 'phaser';
import {
  GridMap,
  IsometricProjection,
  SemanticTileRegistry
} from '../../../shared/engine';
import { createThingInTheWoodsBiomes } from './biomes';
import { createThingInTheWoodsRealmManager, THING_IN_THE_WOODS_SEGMENTS } from './realms';
import {
  DEFAULT_TILE_ORIGINS,
  DEFAULT_TILE_WIDTHS,
  OBJECT_TILE_IDS,
  STRUCTURE_FOOTPRINTS,
  TILE_FRAME_MAPPING,
  TILE_METADATA
} from './tiles';

export function createThingInTheWoodsMap(
  scene: Phaser.Scene,
  gridWidth: number = 15,
  gridHeight: number = 15,
  initialRealmId: string | null = 'mortal-realm'
): GridMap {
  const semantics = new SemanticTileRegistry(true);
  const biomes = createThingInTheWoodsBiomes();
  const realmManager = createThingInTheWoodsRealmManager(biomes, semantics);

  const projection = new IsometricProjection({
    tileWidth: 64,
    tileHeight: 32,
    originX: scene.cameras.main.width / 2,
    originY: 80
  });

  return new GridMap({
    scene,
    projection,
    gridWidth,
    gridHeight,
    biomes,
    semantics,
    realmManager,
    tilesetKey: 'tileset',
    spritesheetFrameWidth: 352,
    spritesheetCropHeight: 245,
    spriteScaleMode: 'width',
    tileMetadata: TILE_METADATA,
    tileFrameMapping: TILE_FRAME_MAPPING,
    defaultTileOrigins: DEFAULT_TILE_ORIGINS,
    defaultTileWidths: DEFAULT_TILE_WIDTHS,
    structureFootprints: STRUCTURE_FOOTPRINTS,
    objectTileIds: OBJECT_TILE_IDS,
    regionSegmentMap: THING_IN_THE_WOODS_SEGMENTS,
    defaultRegionId: 'village',
    initialRealmId,
    alignmentStorageKey: 'RPG_TILE_ALIGNMENTS'
  });
}

