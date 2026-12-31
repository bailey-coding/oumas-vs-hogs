import {
  DEBUG,
  HOG_COUNT_GROWTH,
  MAX_ROW,
  REWARD_GROWTH,
  powerUps,
} from "./constants";
import type { Enemy, Tower } from "./entities";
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

// "3x Cat Lvl. 4, 1x Tin Lvl. 2"
function countTowers(towers: Tower[]) {
  const counts: Record<string, number> = {};
  for (const tower of towers) {
    const name = (tower.constructor as typeof Tower).displayName;
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([name, count]) => `${count}x ${name}`)
    .join(", ");
}

function damagePerSecond(towers: Tower[]) {
  return towers.reduce(
    (sum, t) => sum + t.projectileDamage * t.projectilesPerSecond,
    0,
  );
}

export function logGameOver(game: GameSystem, endedBy: Enemy) {
  const { board, spawner } = game;
  const rows: Record<string, object> = {};
  let towersLeft = 0;
  for (let y = 0; y < MAX_ROW; y++) {
    const standing = Object.values(board.towersPerRow[y] ?? {});
    const lost = board.towersLost[y] ?? [];
    const hogs = board.hogsPerRow[y] ?? [];
    towersLeft += standing.length;
    rows[`Row ${y + 1}`] = {
      standing: countTowers(standing),
      standingDps: damagePerSecond(standing),
      lostThisLevel: countTowers(lost),
      lostDps: damagePerSecond(lost),
      hogs: hogs.length,
      hogHealth: hogs.reduce((sum, hog) => sum + hog.health, 0),
      guardCat: board.guardCats[y].state,
    };
  }
  console.table({
    level: game.level,
    wave: game.wave,
    speed: game.ticker.speed,
    cheats: game.cheats,
    hogsDefeated: game.hogsDefeated,
    hogsLeftInWave: spawner.hogsLeftInWave,
    moneyLeft: game.money,
    towersLeft,
    powerUpsLeft: Object.values(game.powerups).reduce((sum, n) => sum + n, 0),
    endedBy: (endedBy.constructor as typeof Enemy).displayName,
    endedByHealth: `${endedBy.health} / ${endedBy.healthMax}`,
    endedInRow: endedBy.y + 1,
  });
  console.table(rows);
}
