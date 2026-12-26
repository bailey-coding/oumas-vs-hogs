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

export const SCROLL_CATS_EVERY_LEVEL = false;
export const DEBUG = false;

export const powerUps: PowerUp[] = [
  {
    id: "tea_time",
    label: "Tea Time",
    description: "Hogs freeze for 5 seconds",
    target: "none",
    weight: 1,
    use: (gameSystem, _tile) => {
      gameSystem.modifiers.hogFreezeMs = 5000;
      return true;
    },
  },
  {
    id: "slipper_strike",
    label: "Slipper Strike",
    description: "-40% of health to all hogs in a row",
    target: "row",
    weight: 1,
    use: (gameSystem, tile) => {
      for (const hog of gameSystem.hogsPerRow[tile.y] ?? []) {
        hog.takeDamage(hog.healthMax * 0.4);
        if (hog.health <= 0) {
          gameSystem.onHogKilled(hog);
        }
      }
      return true;
    },
  },
  {
    id: "lightning",
    label: "Lightning Strike",
    description: "Damage up to 6 nearby hogs",
    target: "none",
    weight: 1,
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
    weight: 1,
    use: (gameSystem, tile) => {
      for (const hogs of Object.values(gameSystem.hogsPerRow)) {
        for (const hog of hogs) {
          if (
            hog.graphic!.x > X_OFFSET + tile.x * TILE_WIDTH &&
            hog.graphic!.x < X_OFFSET + (tile.x + 1) * TILE_WIDTH
          ) {
            hog.takeDamage(hog.healthMax * 0.5);
            if (hog.health <= 0) {
              gameSystem.onHogKilled(hog);
            }
          }
        }
      }
      return true;
    },
  },
  {
    id: "sunday_lunch",
    label: "Sunday Lunch",
    description: "Heal all cats",
    target: "none",
    weight: 1,
    use: (gameSystem, _tile) => {
      gameSystem.healAllCats();
      return true;
    },
  },
  {
    id: "rolling_pin",
    label: "Rolling Pin",
    description: "Heal all cats",
    target: "none",
    weight: 1,
    use: (gameSystem, _tile) => {
      for (const hogs of Object.values(gameSystem.hogsPerRow)) {
        for (const hog of hogs) {
          hog.graphic!.x += TILE_WIDTH * 3;
        }
      }
      return true;
    },
  },
  {
    id: "spare_broom",
    label: "Spare Broom",
    description: "Refill every rows broom",
    target: "none",
    weight: 1,
    use: (_tile) => {
      return false;
    },
  },
];
