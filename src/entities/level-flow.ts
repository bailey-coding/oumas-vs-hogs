import { MAX_WAVE } from "../constants";
import type { Board } from "./board";
import type { GameSystem } from "./game-system";
import type { Spawner } from "./spawner";

export class LevelFlow {
  gameSystem: GameSystem;
  spawner: Spawner;
  board: Board;
  constructor(gameSystem: GameSystem, spawner: Spawner, board: Board) {
    this.gameSystem = gameSystem;
    this.spawner = spawner;
    this.board = board;
  }
  checkWaveCleared() {
    const game = this.gameSystem;
    if (this.spawner.hogsLeftInWave > 0 || this.board.hogsAlive() > 0) {
      return;
    }
    game.wave += 1;
    if (game.wave > MAX_WAVE) {
      game.wave = 1;
      game.level += 1;
      this.board.towersLost = {};
      game.ticker.stop();
      game.reset();
      game.updateTowerPrices();
      if (game.level % 3 === 0) {
        game.bingoNight.show();
      } else {
        game.coupon.show();
      }
    }
    game.hud.logStatus(`Level ${game.level} Wave ${game.wave} Starting!`);
    this.spawner.timeToNextSpawn = 10_000;
    game.spawner.updateHogsLeft();
  }
}
