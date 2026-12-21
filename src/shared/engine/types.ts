import Phaser from 'phaser';
import { Footprint } from './projections/GridProjection';

export interface TileMetadata {
  id: number;
  name: string;
  walkable: boolean;
  occlusion: 'SILHOUETTE' | 'KNOCKOUT' | null;
  apCost?: number;
  elevation?: number;
}

export interface MapEntityData {
  id: string;
  type: 'PLAYER_SPAWN' | 'MONSTER_SPAWN' | 'SHRINE' | 'CHEST' | 'TORCH' | 'NPC' | 'PORTAL';
  x: number;
  y: number;
  name?: string;
  properties?: Record<string, any>;
}

export interface MapData {
  name: string;
  gridWidth: number;
  gridHeight: number;
  tileWidth: number;
  tileHeight: number;
  mapGrid: number[][];
  customMetadata?: Record<number, TileMetadata>;
  entities: MapEntityData[];
}

export type StructureFootprint = Footprint;

export interface ActiveTileCell {
  gx: number;
  gy: number;
  groundSprite: Phaser.GameObjects.Image;
  objectSprite: Phaser.GameObjects.Image | null;
  isBackdrop: boolean;
}

