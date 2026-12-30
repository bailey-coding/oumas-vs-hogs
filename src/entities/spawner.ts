import type { Ticker } from "pixi.js";

import {
  HOG_COUNT_GROWTH,
  HOG_HEALTH_GROWTH,
  MAX_COLUMN,
  MAX_ROW,
  PACE_GROWTH,
} from "../constants";
import type { Enemy } from "../entities";
import { BossHog, Hog, Hog2, Hog3, pickHog } from "../entities";
import type { GameSystem } from "./game-system";

export class Spawner {
  timeToNextSpawn = 5_000;
  hogsLeftInLevel = 0;
  hogsLeftInWave = 0;
  gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  randomRow() {
    return Math.floor(Math.random() * MAX_ROW);
  }
  update(ticker: Ticker) {
    this.timeToNextSpawn -= ticker.deltaMS;
    if (this.timeToNextSpawn <= 0 && this.hogsLeftInWave > 0) {
      const roll = Math.floor(Math.random() * 6 + 1);
      let n = 1;
      switch (roll) {
        case 6:
          n = 3;
          break;
        case 5:
          n = 2;
          break;
        case 4:
        case 3:
        case 2:
        case 1:
          n = 1;
          break;
        default:
          throw new Error(`Unexpected number: ${roll}`);
      }
      n = Math.min(n, this.hogsLeftInWave);
      if (n == this.hogsLeftInLevel) {
        this.spawnHogs(n - 1);
        this.spawnHog(this.randomRow(), BossHog);
      } else {
        this.spawnHogs(n);
      }
      this.hogsLeftInLevel -= n;
      this.hogsLeftInWave -= n;
      this.timeToNextSpawn = Math.max(
        1_000,
        3_000 / this.gameSystem.growth(PACE_GROWTH),
      );
    }
  }
  updateHogsLeft() {
    let totalHogsInLevel = Math.floor(
      30 * this.gameSystem.growth(HOG_COUNT_GROWTH),
    );
    if (this.gameSystem.wave == 1) {
      this.hogsLeftInLevel = totalHogsInLevel;
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.4 / 2.2));
    } else if (this.gameSystem.wave == 2) {
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.7 / 2.2));
    } else {
      this.hogsLeftInWave = this.hogsLeftInLevel;
    }
  }
  spawnHog(row: number, h?: typeof Enemy) {
    const [x, y] = [MAX_COLUMN, row];
    if (h === undefined) {
      let spawnProbabilities = [
        { h: Hog, weight: 6 },
        { h: Hog2, weight: 2 },
        { h: Hog3, weight: 2 },
      ];
      h = pickHog(spawnProbabilities);
    }
    const hog = new h({ x, y });
    hog.health = Math.floor(
      hog.health * this.gameSystem.growth(HOG_HEALTH_GROWTH),
    );
    hog.healthMax = hog.health;
    this.gameSystem.board.addHog(this.gameSystem.container, hog, y);
  }
  spawnHogs(n: number) {
    for (let i = 0; i < n; i++) {
      this.spawnHog(this.randomRow());
    }
  }
}
