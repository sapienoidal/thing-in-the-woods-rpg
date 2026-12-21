import Phaser from 'phaser';
import { ProjectionType } from '../engine/projections/GridProjection';

export interface GameMountContext {
  rootEl: HTMLElement;
}

export interface MountedGameHandle {
  phaserGame: Phaser.Game;
  destroy: () => void;
}

export interface GameDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  projection: ProjectionType;
  badge: string;
  accentColor: string;
  mount: (ctx: GameMountContext) => MountedGameHandle;
}

export class GameRegistry {
  private games: Map<string, GameDefinition> = new Map();

  public register(game: GameDefinition): this {
    this.games.set(game.id, game);
    return this;
  }

  public get(id: string): GameDefinition | undefined {
    return this.games.get(id);
  }

  public getAll(): GameDefinition[] {
    return Array.from(this.games.values());
  }

  public getDefault(): GameDefinition | undefined {
    return this.games.values().next().value;
  }
}

