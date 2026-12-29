import { DEBUG, HOG_COUNT_GROWTH, REWARD_GROWTH, powerUps } from "./constants";
import { Tower4, type GameSystem } from "./entities";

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
      gameSystem.player.money +=
        (hogs - 1) * Math.round(25 * growth) + Math.round(500 * growth);
    }
    gameSystem.level = dynamicConfig.levelOverride;
    gameSystem.updateLevelText();
    gameSystem.updateHogsLeft();
    gameSystem.markHUDDirty();
    gameSystem.reset();
  }

  if (dynamicConfig.moneyOverride) {
    gameSystem.cheats = true;
    gameSystem.player.money = dynamicConfig.moneyOverride;
    gameSystem.markHUDDirty();
  }

  if (DEBUG || dynamicConfig.debug) {
    gameSystem.cheats = true;
    for (let i = 0; i < powerUps.length; i++) {
      gameSystem.powerups[powerUps[i].id] =
        powerUps[i].weight > 0 ? Math.floor(Math.random() * 10) : 0;
    }
    gameSystem.updatePowerUpTotals();
    gameSystem.player.money = Math.max(
      gameSystem.player.money,
      Tower4.cost * 5,
    );
    gameSystem.markHUDDirty();
    gameSystem.buildTower(Tower4, 0, 0);
    gameSystem.buildTower(Tower4, 0, 1);
    gameSystem.buildTower(Tower4, 0, 2);
    gameSystem.buildTower(Tower4, 0, 3);
    gameSystem.buildTower(Tower4, 0, 4);
    // gameSystem.buildTower(Tower1, 1, 0);
    // gameSystem.buildTower(Tower1, 1, 1);
    // gameSystem.buildTower(Tower1, 1, 2);
    // gameSystem.buildTower(Tower1, 1, 3);
    // gameSystem.buildTower(Tower1, 1, 4);
    // Old Debugging towers
    // gameSystem.buildTower(Tower1, 0, 0);
    // gameSystem.buildTower(Tower1, 1, 0);
    // gameSystem.buildTower(Tower1, 0, 1);
    // gameSystem.buildTower(Tower2, 0, 2);
    // gameSystem.buildTower(Tower3, 0, 3);
    // gameSystem.buildTower(Tower1, 0, 4);
    // gameSystem.buildTower(Tower1, 5, 4);
    // gameSystem.buildTower(Tower3, 1, 1);
    // gameSystem.buildTower(Tower3, 1, 4);
    // Relevant debugging towers, if we bump max columns + rows again
    // gameSystem.buildTower(Tower1, 12, 4);
    // gameSystem.buildTower(Tower3, 0, 5);
    // gameSystem.buildTower(Tower3, 1, 5);
    // gameSystem.buildTower(Tower3, 0, 6);
    // gameSystem.buildTower(Tower3, 1, 6);
  }
}
