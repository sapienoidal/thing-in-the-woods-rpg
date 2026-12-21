import { GridMap } from '../GridMap';
import { ChestLootItem } from '../RealmManager';
import { MapEntityData } from '../types';

export type ChestSearchStatus = 'opened' | 'already_open' | 'locked' | 'not_a_chest';

export interface ChestSearchResult {
  status: ChestSearchStatus;
  gx: number;
  gy: number;
  entity?: MapEntityData;
  chestName?: string;
  loot: ChestLootItem[];
  openedCount: number;
}

export interface ChestControllerCallbacks {
  onOpen?: (result: ChestSearchResult) => void;
  onAlreadyOpen?: (result: ChestSearchResult) => void;
  onLocked?: (result: ChestSearchResult) => void;
}

/**
 * Projection-agnostic chest interaction controller shared across all hosted games.
 * Handles adjacency checks, nearest walkable approach tiles, locked/story-flag gates,
 * loot collection, and persistent closed -> open visual state flipping on GridMap.
 */
export class ChestController {
  private map: GridMap;
  private callbacks: ChestControllerCallbacks;
  private openedKeys: Set<string> = new Set();
  private lootedItems: ChestLootItem[] = [];

  constructor(map: GridMap, callbacks: ChestControllerCallbacks = {}) {
    this.map = map;
    this.callbacks = callbacks;
  }

  public getChestAt(gx: number, gy: number): MapEntityData | undefined {
    return this.map.getEntities().find(e => e.type === 'CHEST' && e.x === gx && e.y === gy);
  }

  public isChestAt(gx: number, gy: number): boolean {
    return Boolean(this.getChestAt(gx, gy));
  }

  public getChestState(gx: number, gy: number): 'closed' | 'open' {
    const persisted = this.map.getCellState(gx, gy);
    if (persisted === 'open' || persisted === 'closed') {
      return persisted;
    }
    const entity = this.getChestAt(gx, gy);
    return entity?.properties?.initialState === 'open' ? 'open' : 'closed';
  }

  public isOpened(gx: number, gy: number): boolean {
    return this.getChestState(gx, gy) === 'open';
  }

  public getOpenedCount(): number {
    return this.openedKeys.size;
  }

  public getLootedItems(): ChestLootItem[] {
    return [...this.lootedItems];
  }

  /**
   * Grid-space adjacency check (projection-independent).
   * When allowDiagonals is true, matches Chebyshev distance <= 1 (consistent with NPC interaction).
   */
  public isAdjacent(
    actorX: number,
    actorY: number,
    chestX: number,
    chestY: number,
    allowDiagonals: boolean = true
  ): boolean {
    const dx = Math.abs(actorX - chestX);
    const dy = Math.abs(actorY - chestY);
    if (dx === 0 && dy === 0) return false;
    return allowDiagonals ? Math.max(dx, dy) <= 1 : dx + dy === 1;
  }

  /**
   * Finds the closest walkable orthogonal tile adjacent to a chest so clicking from afar
   * can pathfind to it and search on arrival.
   */
  public findWalkableAdjacent(
    actorX: number,
    actorY: number,
    chestX: number,
    chestY: number
  ): { x: number; y: number } | null {
    const candidates = [
      { x: chestX, y: chestY - 1 },
      { x: chestX + 1, y: chestY },
      { x: chestX, y: chestY + 1 },
      { x: chestX - 1, y: chestY }
    ].filter(c => this.map.isWalkable(c.x, c.y));

    if (candidates.length === 0) return null;

    candidates.sort(
      (a, b) =>
        Math.abs(a.x - actorX) + Math.abs(a.y - actorY) -
        (Math.abs(b.x - actorX) + Math.abs(b.y - actorY))
    );

    return candidates[0];
  }

  /**
   * Searches the chest at (gx, gy), flipping its visual state to 'open', applying any
   * story-critical flags from its loot items, and invoking configured callbacks.
   */
  public searchAt(gx: number, gy: number): ChestSearchResult {
    const entity = this.getChestAt(gx, gy);
    if (!entity) {
      return { status: 'not_a_chest', gx, gy, loot: [], openedCount: this.openedKeys.size };
    }

    const chestName = entity.name || 'Treasure Chest';
    const scopeId = this.map.getCurrentRealmId() ?? this.map.getCurrentRegionId();
    const key = `${scopeId}:${gx},${gy}`;

    if (this.getChestState(gx, gy) === 'open') {
      const result: ChestSearchResult = {
        status: 'already_open',
        gx,
        gy,
        entity,
        chestName,
        loot: [],
        openedCount: this.openedKeys.size
      };
      this.callbacks.onAlreadyOpen?.(result);
      return result;
    }

    // Check optional lock / story-flag prerequisite
    const isLocked = Boolean(entity.properties?.locked);
    const requiredFlag: string | undefined = entity.properties?.requiredFlag;
    if (isLocked) {
      const unlockedByFlag = requiredFlag
        ? this.map.getRealmManager().evaluateCondition(requiredFlag)
        : false;
      if (!unlockedByFlag) {
        const result: ChestSearchResult = {
          status: 'locked',
          gx,
          gy,
          entity,
          chestName,
          loot: [],
          openedCount: this.openedKeys.size
        };
        this.callbacks.onLocked?.(result);
        return result;
      }
    }

    // Flip persistent cell state to 'open' and refresh rendered sprite immediately
    this.map.setCellState(gx, gy, 'open', true);
    this.openedKeys.add(key);

    const loot: ChestLootItem[] = Array.isArray(entity.properties?.loot)
      ? entity.properties.loot
      : [];

    for (const item of loot) {
      this.lootedItems.push(item);
      if (item.storyFlag) {
        this.map.getRealmManager().setStoryFlag(item.storyFlag, item.storyFlagValue ?? true);
      }
    }

    const result: ChestSearchResult = {
      status: 'opened',
      gx,
      gy,
      entity,
      chestName,
      loot,
      openedCount: this.openedKeys.size
    };
    this.callbacks.onOpen?.(result);
    return result;
  }
}
