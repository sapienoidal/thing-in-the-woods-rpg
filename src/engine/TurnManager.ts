import { Character } from './Character';

export type TurnState = 'PLAYER' | 'MONSTER' | 'TRANSITION';

export class TurnManager {
  private player: Character;
  private monsters: Character[];
  private currentState: TurnState = 'PLAYER';
  private onTurnChangeCallback?: (state: TurnState) => void;

  constructor(player: Character, monsters: Character[]) {
    this.player = player;
    this.monsters = monsters;
  }

  public registerOnTurnChange(callback: (state: TurnState) => void) {
    this.onTurnChangeCallback = callback;
  }

  public getCurrentState(): TurnState {
    return this.currentState;
  }

  public startPlayerTurn() {
    this.currentState = 'PLAYER';
    this.player.replenishAP();
    
    // Replenish active monsters as well for their future turn
    this.monsters.forEach(m => {
      if (m.hp > 0) m.replenishAP();
    });

    window.GameAPI.logAction(`--- Player Turn --- AP Replenished to ${this.player.maxAp}.`, 'system');
    if (this.onTurnChangeCallback) this.onTurnChangeCallback('PLAYER');
  }

  public endPlayerTurn() {
    if (this.currentState !== 'PLAYER') return;
    
    // Clear any aiming target just in case
    this.player.isAiming = false;
    this.player.drawTension = 0;
    this.player.aimTarget = null;

    const activeMonsters = this.monsters.filter(m => m.hp > 0 && m.sprite && m.sprite.active);
    if (activeMonsters.length === 0) {
      this.startPlayerTurn();
      return;
    }

    this.startMonsterTurn();
  }

  private startMonsterTurn() {
    this.currentState = 'MONSTER';
    window.GameAPI.logAction(`--- Monster Turn ---`, 'system');
    if (this.onTurnChangeCallback) this.onTurnChangeCallback('MONSTER');

    // Run AI routine sequentially
    this.runMonsterAISequence();
  }

  private async runMonsterAISequence() {
    window.GameAPI.logAction("⚠️ Monster Turn begins...", 'system');
    this.clearDeadMonsters();

    for (const monster of this.monsters) {
      if (monster.hp <= 0 || !monster.sprite || !monster.sprite.active) continue;

      monster.replenishAP();
      // Small delay between monster actions to make it visually readable
      await new Promise(resolve => setTimeout(resolve, 600));

      const dx = this.player.isoX - monster.isoX;
      const dy = this.player.isoY - monster.isoY;
      const dist = Math.abs(dx) + Math.abs(dy); // Manhattan distance

      window.GameAPI.logAction(`${monster.name} senses the Agent's presence. (Dist: ${dist} tiles)`, 'combat');

      // AI Logic:
      // If adjacent, attack!
      // Otherwise, move closer.
      if (dist === 1) {
        // Attack player (cost 4 AP)
        if (monster.ap >= 4) {
          monster.ap -= 4;
          const dmg = Math.round(8 + Math.random() * 6);
          this.player.takeDamage(dmg);
          window.GameAPI.logAction(`💥 ${monster.name} strikes the Agent for ${dmg} damage!`, 'combat');
        }
      } else {
        // Path towards player: move one step in the direction of the largest delta
        let nextX = monster.isoX;
        let nextY = monster.isoY;

        if (Math.abs(dx) >= Math.abs(dy)) {
          nextX += Math.sign(dx);
        } else {
          nextY += Math.sign(dy);
        }

        // Attempt move
        const moved = monster.move(nextX, nextY, 2);
        if (!moved) {
          // Try alternative axis if primary is blocked
          if (nextX !== monster.isoX) {
            monster.move(monster.isoX, monster.isoY + Math.sign(dy), 2);
          } else {
            monster.move(monster.isoX + Math.sign(dx), monster.isoY, 2);
          }
        }
      }
    }

    // End monster turn and return to player
    await new Promise(resolve => setTimeout(resolve, 400));
    this.startPlayerTurn();
  }

  // Remove dead monsters from tracker
  public clearDeadMonsters() {
    this.monsters = this.monsters.filter(m => m.hp > 0);
  }
}
