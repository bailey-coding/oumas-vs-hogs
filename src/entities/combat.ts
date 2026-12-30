import { REWARD_GROWTH } from "../constants";
import type { Enemy } from "../entities";
import type { Board } from "./board";
import type { Effects } from "./effects";
import type { GameSystem } from "./game-system";

export class Combat {
  gameSystem: GameSystem;
  board: Board;
  effects: Effects;
  constructor(gameSystem: GameSystem, board: Board, effects: Effects) {
    this.gameSystem = gameSystem;
    this.board = board;
    this.effects = effects;
  }
  killHog(hog: Enemy) {
    const reward = Math.round(
      hog.killReward * this.gameSystem.growth(REWARD_GROWTH),
    );
    this.gameSystem.money += reward;
    this.gameSystem.hogsDefeated += 1;
    this.effects.showDamage(hog);
    this.effects.showReward(hog, reward);
    this.board.removeHog(hog);
  }
  doDamage(target: Enemy, damage: number) {
    target.takeDamage(damage);
    if (target.health <= 0) {
      this.killHog(target);
    }
  }
  doShareDamage(hogs: Enemy[], share: number) {
    const targets = [...hogs];
    for (const hog of targets) {
      const damage = hog.healthMax * share * hog.powerUpDamageScale;
      this.doDamage(hog, Math.round(damage));
    }
    return targets.length > 0;
  }
}
