import { DEBUG, HOG_COUNT_GROWTH, REWARD_GROWTH, powerUps } from "./constants";
import { Tower4 } from "./entities";
import type { GameSystem } from "./entities/game-system";

export function loadDebug(gameSystem: GameSystem) {
  const queryParams = new URLSearchParams(window.location.search);
  const dynamicConfig = {
    debug: queryParams.get("debug")?.toLowerCase() === "true",
    levelOverride: parseInt(queryParams.get("level") ?? "", 10),
    moneyOverride: parseInt(queryParams.get("money") ?? "", 10),
  };

  console.table(dynamicConfig);
  if (dynamicConfig.levelOverride) {
    gameSystem.cheats = true;
    for (let i = 1; i < dynamicConfig.levelOverride; i++) {
      gameSystem.level = i;
      const hogs = Math.floor(30 * gameSystem.growth(HOG_COUNT_GROWTH));
      const growth = gameSystem.growth(REWARD_GROWTH);
      gameSystem.money +=
        (hogs - 1) * Math.round(25 * growth) + Math.round(500 * growth);
    }
    gameSystem.level = dynamicConfig.levelOverride;
    gameSystem.spawner.updateHogsLeft();
    gameSystem.reset();
  }

  if (dynamicConfig.moneyOverride) {
    gameSystem.cheats = true;
    gameSystem.money = dynamicConfig.moneyOverride;
  }

  if (DEBUG || dynamicConfig.debug) {
    gameSystem.cheats = true;
    for (let i = 0; i < powerUps.length; i++) {
      gameSystem.powerups[powerUps[i].id] =
        powerUps[i].weight > 0 ? Math.floor(Math.random() * 10) : 0;
    }
    gameSystem.updatePowerUpTotals();
    gameSystem.money = Math.max(gameSystem.money, Tower4.cost * 5);
    gameSystem.board.buildTower(Tower4, 0, 0);
    gameSystem.board.buildTower(Tower4, 0, 1);
    gameSystem.board.buildTower(Tower4, 0, 2);
    gameSystem.board.buildTower(Tower4, 0, 3);
    gameSystem.board.buildTower(Tower4, 0, 4);
  }
}
