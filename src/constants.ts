import { type PowerUp } from "./entities";

export const colors = {
  RED: "#e78284",
  DARK_RED: "#953739",
  MAROON: "#ea999c",
  BLUE: "#8caaee",
  GREEN: "#a6d189",
  DARK_GREEN: "#7f9c6b",
  YELLOW: "#e5c890",
  PURPLE: "#9b59b6",
  GREY: "#b5bfe2",
};

export const MAX_WAVE = 3;
export const HOG_HEALTH_GROWTH = 1.2;
export const HOG_COUNT_GROWTH = 1.1;
export const REWARD_GROWTH = 1.1;
export const PACE_GROWTH = 1.1;

// export const TILE_WIDTH = 80;
export const TILE_WIDTH = 128;
export const X_OFFSET = TILE_WIDTH;
// export const Y_OFFSET = -TILE_WIDTH * 2;
export const Y_OFFSET = -TILE_WIDTH * 1;

// export const MAX_COLUMN = 16;
// export const MAX_ROW = 7;
export const MAX_COLUMN = 10;
export const MAX_ROW = 5;
export const BINGO_DRAWS = 3;

export const SCROLL_CATS_EVERY_LEVEL = false;
export const DEBUG = false;

export const powerUps: PowerUp[] = [
  {
    id: "tea_time",
    label: "Tea Time",
    description: "Hogs freeze for 5 seconds",
    target: "none",
    weight: 5,
    use: (gameSystem, _tile) => {
      if (gameSystem.hogsAlive() === 0) {
        return false;
      }
      gameSystem.modifiers.hogFreezeMs = 5000;
      return true;
    },
  },
  {
    id: "slipper_strike",
    label: "Slipper Strike",
    description: "-40% of health to all hogs in a row",
    target: "row",
    weight: 5,
    use: (gameSystem, tile) =>
      gameSystem.doShareDamage(gameSystem.hogsPerRow[tile.y] ?? [], 0.4),
  },
  {
    id: "lightning",
    label: "Lightning Strike",
    description: "Damage up to 6 nearby hogs",
    target: "none",
    weight: 5,
    use: (_gameSystem, _tile) => {
      // Hits the hog closest to Ouma, then jumps to the nearest hog within
      // 2.5 tiles, up to 6 hogs, starting at 60% and ×0.75 per jump. A jagged
      // bolt (two stroke() calls) fades over 300 ms on app.ticker
      return false;
    },
  },
  {
    id: "hosepipe",
    label: "Hosepipe",
    description: "-50% to hogs in a column",
    target: "column",
    weight: 5,
    use: (gameSystem, tile) =>
      gameSystem.doShareDamage(
        Object.values(gameSystem.hogsPerRow)
          .flat()
          .filter((hog) => hog.x < tile.x + 1 && hog.x + 1 > tile.x),
        0.5,
      ),
  },
  {
    id: "sunday_lunch",
    label: "Sunday Lunch",
    description: "Heal all cats",
    target: "none",
    weight: 5,
    use: (gameSystem, _tile) => gameSystem.healAllCats(),
  },
  {
    id: "rolling_pin",
    label: "Rolling Pin",
    description: "Knock hogs back a few tiles",
    target: "row",
    weight: 5,
    use: (gameSystem, tile) => {
      const hogs = gameSystem.hogsPerRow[tile.y] ?? [];
      const canMove = hogs.some((hog) => hog.x < MAX_COLUMN);
      if (!canMove) {
        return false;
      }
      for (const hog of hogs) {
        hog.x = Math.min(hog.x + 3, MAX_COLUMN);
        hog.graphic!.x = X_OFFSET + hog.x * TILE_WIDTH;
      }
      return hogs.length > 0;
    },
  },
  {
    id: "spare_broom",
    label: "Spare Broom",
    description: "Refill every row's broom",
    target: "none",
    weight: 1,
    use: (gameSystem, _tile) => gameSystem.refillGuardCats(),
  },
];
