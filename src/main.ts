import "@pixi/3d";
import "@pixi/sound";
import {
  Application,
  Assets,
  Container,
  Graphics,
  Sprite,
  Text,
  Ticker,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets } from "./assets.ts";
import { CartoonTextFilter } from "./CartoonTextFilter.ts";
import type { Entity } from "./entities.ts";
import {
  Projectile,
  Enemy,
  GameSystem,
  Hog,
  Physics,
  Player,
  Renderer,
  Tower,
  Tower1,
  Tower2,
  Tower3,
  UI,
} from "./entities.ts";
import { gameReady, initPlatform, setLoadingProgress } from "./platform.ts";
import { createScene } from "./scene.ts";

await initPlatform();

const app = new Application();

await app.init({
  background: "#1099bb",
  resizeTo: window,
  // Capped at 2: a 3x phone screen looks almost the same at 2, and the canvas
  // needs less than half the memory
  // resolution: Math.min(window.devicePixelRatio, 2),
  resolution: 1,
  autoDensity: true,
  antialias: true,
});

document.getElementById("pixi-container")!.appendChild(app.canvas);

const container = new Container();
app.stage.addChild(container);

await Assets.load(assets, setLoadingProgress);
await Assets.load(
  "https://pixijs.com/assets/webfont-loader/Grandstander-ExtraBold.ttf",
);

app.stage.addChild(createScene(app));

const ticker = new Ticker();
ticker.maxFPS = 30;

const gameSystem = new GameSystem();
const physics = new Physics(gameSystem);
const render = new Renderer(gameSystem);
const ui = new UI(gameSystem);

const player = new Player();
const level = 1;
const enemiesPerWave = 3;
const maxWave = 3;
const enemiesDefeated = 0;

let wave = 1;

let hogsDefeatedInLevel = 0;
let hogsDefeatedInWave = 0;
let hogsLeftInLevel = 0;
let hogsLeftInWave = 0;

function updateHogsLeft() {
  let totalHogsInLevel = Math.floor(30 * Math.pow(1.1, level - 1));
  if (wave == 1) {
    hogsLeftInWave = Math.floor(totalHogsInLevel * (0.4 / 2.2));
  } else if (wave == 2) {
    hogsLeftInWave = Math.floor(totalHogsInLevel * (0.7 / 2.2));
  } else {
    hogsLeftInWave = totalHogsInLevel - hogsDefeatedInLevel;
  }
}

// Hogs / Health / Level / Wave Simulation
// for (let x = 1; x<=15; x++) {
//   let total = Math.floor(30 * Math.pow(1.1, x-1));
//   let health = Math.floor(100 * Math.pow(1.1, x-1));
//   console.log(`Level ${x}: Total: ${total} Health: ${health}`)
//   let cummulativeTotal = 0;
//   for (let i = 1; i<=3; i++) {
//     let n;
//     if (i == 1) {
//       n = Math.floor(total * ((0.4)/(2.2)))
//     } else if (i == 2) {
//       n = Math.floor(total * ((0.7)/(2.2)))
//     } else {
//       n = total - cummulativeTotal
//     }
//     console.log(`  Wave ${i}: ${n}`)
//     cummulativeTotal += n;
//   }
// }

type GridRow = { [k: number]: Entity };
type Grid = { [k: number]: GridRow };
const t1 = new Tower1({ x: 0, y: 0 });
const t2 = new Tower1({ x: 1, y: 0 });

const t3 = new Tower1({ x: 0, y: 1 });

const t4 = new Tower2({ x: 0, y: 2 });

const t5 = new Tower3({ x: 0, y: 3 });

const t6 = new Tower1({ x: 0, y: 4 });
const t7 = new Tower1({ x: 12, y: 4 });

const t8 = new Tower3({ x: 0, y: 5 });
const t9 = new Tower3({ x: 0, y: 6 });
const t10 = new Tower3({ x: 1, y: 5 });
const t11 = new Tower3({ x: 1, y: 6 });
const grid: Grid = {
  0: {
    0: t1,
    1: t3,
    2: t4,
    3: t5,
    4: t6,
    5: t8,
    6: t9,
  },
  1: {
    0: t2,
    5: t10,
    6: t11,
  },
  12: {
    4: t7,
  },
};
let projectiles: Projectile[] = [];
const colors = {
  RED: "#e78284",
  MAROON: "#ea999c",
  BLUE: "#8caaee",
  GREEN: "#a6d189",
  YELLOW: "#e5c890",
  PURPLE: "#9b59b6",
  GREY: "#b5bfe2",
};
let hogsPerRow: { [k: number]: Hog[] } = {};
app.ticker.add((_ticker) => {
  for (const [yRaw, row] of Object.entries(hogsPerRow)) {
    const y = yRaw as unknown as number;
    for (const entity of row) {
      const x = entity.x;
      for (const [towerXRaw, _row2] of Object.entries(grid)) {
        const towerX = towerXRaw as unknown as number;
        const tower = grid[towerX][y];
        if (tower == undefined || !(tower instanceof Tower)) {
          continue;
        }
        // console.log(`  ${towerX},${y}: ${tower.constructor.name} (hogX: ${x})`);
        if (towerX <= x) {
          // const now = Date.now();
          // console.log(`towerX <= x: ${tower.canFire(now)}, now=${now}`);
          if (tower.fire()) {
            // console.log(`tower can fire`);
            const shape = new Graphics()
              .roundRect(-10, -10, 20, 20, 12)
              .fill(colors.PURPLE);
            shape.x = (towerX % 16) * 80;
            // shape.y = Math.floor(y / 16) * 80;
            shape.y = y * 80;
            shape.zIndex = 10;
            container.addChild(shape);
            projectiles.push(new Projectile(towerX % 16, y, shape));
            // console.log(`Firing projectile at ${towerX}, ${y}`);
          }
        }
      }
    }
  }
});

// Animate shapes
let time2 = 0;
let towersPerRow: { [k: number]: Tower[] } = {};
app.ticker.add((ticker) => {
  // time += ticker.deltaTime * 0.02;
  // time = ticker.deltaTime * 0.02;
  time2 = ticker.deltaTime * 0.2;
  time2 = ticker.deltaMS * 0.01;

  for (const [yRaw, hogs] of Object.entries(hogsPerRow)) {
    let y = yRaw as unknown as number;
    let newHogs = [];
    for (let i = 0; i < hogs.length; i++) {
      // projectiles[i].y = Math.sin(time + i * 0.8) * 40;
      if (!hogs[i].graphic) {
        console.log(`Missing hog graphic: ${hogs[i]}`);
        continue;
      }
      const hog = hogs[i];
      const hogGraphic = hogs[i].graphic!;
      hogGraphic.x -= time2 * (2 + Math.floor(Math.random() * (6 - 1 + 1) + 1));
      for (const tower of towersPerRow[hogs[i].y] || []) {
        const towerGraphic = tower.graphic!;
        if (
          hogGraphic.x >= towerGraphic.x &&
          hogGraphic.x <= towerGraphic.x + towerGraphic.width
        ) {
          console.log(`${hogs[i]} hit ${tower}`);
          tower.healthValue -= hog.damage;
          hogGraphic.x += 20;
          // console.log(tower);
          tower.healthBar!.width =
            tower.healthBarBackground!.width *
            (tower.healthValue / tower.healthMax);
          if (tower.healthValue <= 0) {
            tower.graphic?.removeFromParent();
            delete towersPerRow[hogs[i].y];
            delete grid[tower.x][tower.y];
          }
        }
      }
      // hogs[i].graphic!.rotation += 0.1 * ticker.deltaTime;
      if (hogs[i].graphic!.x < 0) {
        hogs[i].graphic!.removeFromParent();
        updateStatusText("Game over!");
        app.ticker.stop();
      } else {
        newHogs.push(hogs[i]);
      }
    }
    hogsPerRow[y] = newHogs;
  }
});
let time = 0;
app.ticker.add((ticker) => {
  // time += ticker.deltaTime * 0.02;
  // time = ticker.deltaTime * 0.02;
  time = ticker.deltaTime * 0.2;

  let newProjectiles = [];
  for (let i = 0; i < projectiles.length; i++) {
    // projectiles[i].y = Math.sin(time + i * 0.8) * 40;
    const graphic = projectiles[i].graphic;
    graphic.x += time * 40;
    graphic.rotation += 0.1 * ticker.deltaTime;

    let broke = false;
    for (let index = 0; index < hogsPerRow[projectiles[i].y].length; index++) {
      const hog = hogsPerRow[projectiles[i].y][index];
      const hogGraphic = hog.graphic!;
      if (
        projectiles[i].graphic.x >= hogGraphic.x &&
        projectiles[i].graphic.x <= hogGraphic.x + hogGraphic.width
      ) {
        // console.log(`${projectiles[i]} hit ${hog}`);
        hog.healthValue -= projectiles[i].damage;
        hog.healthBar!.width =
          hog.healthBarBackground!.width * (hog.healthValue / hog.healthMax);
        projectiles[i].graphic.removeFromParent();
        if (hog.healthValue <= 0) {
          console.log(`${projectiles[i]} killed ${hog}`);
          hog.graphic?.removeFromParent();
          hogsPerRow[projectiles[i].y].splice(index, 1);
          hogsDefeatedInLevel += 1;
          hogsDefeatedInWave += 1;
          hogsLeftInLevel -= 1;
          hogsLeftInWave -= 1;
          updateTotalText(enemiesDefeated);
          updateLeftText(hogsLeftInLevel);
          updateLeftInWaveText(hogsLeftInWave);
          if (hogsLeftInWave <= 0) {
            wave += 1;
            updateWaveText(wave);
            updateHogsLeft();
            updateLeftText(hogsLeftInLevel);
            updateLeftInWaveText(hogsLeftInWave);
          }
        }
        broke = true;
        break;
      }
    }
    if (broke) {
      continue;
    }

    if (projectiles[i].graphic.x >= 18 * 70) {
      projectiles[i].graphic.removeFromParent();
    } else {
      newProjectiles.push(projectiles[i]);
    }
  }
  projectiles = newProjectiles;
});
const shapes = [];

for (let i = 0; i < 16 * 7; i++) {
  let color = colors.GREEN;
  const [x, y] = [i % 16, Math.floor(i / 16)];
  // console.log(`${i}: ${x}, ${y}`);
  if (grid[x] !== undefined && grid[x][y] !== undefined) {
    if (grid[x][y] instanceof Enemy) {
      color = colors.MAROON;
      const bgShape = new Graphics()
        .roundRect(-40, -40, 80, 80, 12)
        .fill(colors.GREEN);
      bgShape.x = (i % 16) * 80;
      bgShape.y = Math.floor(i / 16) * 80;
      container.addChild(bgShape);
    }
    if (grid[x][y] instanceof Tower) {
      color = colors.BLUE;
      const bgShape = new Graphics()
        .roundRect(-40, -40, 80, 80, 12)
        .fill(colors.GREEN);
      bgShape.x = (i % 16) * 80;
      bgShape.y = Math.floor(i / 16) * 80;
      container.addChild(bgShape);
    }
  }
  const shapeContainer = new Container();
  const shape = new Graphics().roundRect(-40, -40, 80, 80, 12).fill(color);
  shapeContainer.x = (i % 16) * 80;
  shapeContainer.y = Math.floor(i / 16) * 80;
  shapeContainer.addChild(shape);
  container.addChild(shapeContainer);
  shapes.push(shapeContainer);
  if (
    grid[x] !== undefined &&
    grid[x][y] !== undefined &&
    grid[x][y] instanceof Tower
  ) {
    towersPerRow[y] = towersPerRow[y] || [];
    towersPerRow[y].push(grid[x][y]);
    grid[x][y].graphic = shapeContainer;
    grid[x][y].graphicRaw = shape;
    const healthBar = new Graphics()
      .roundRect(
        -shapeContainer.width / 2,
        shape.height / 2 - 12,
        shape.width,
        8,
        12,
      )
      .fill(colors.GREEN);
    const healthBarBackground = new Graphics()
      .roundRect(
        -shapeContainer.width / 2,
        shape.height / 2 - 12,
        shape.width,
        8,
        12,
      )
      .fill(colors.RED);
    shapeContainer.addChild(healthBar);
    shapeContainer.addChild(healthBarBackground);
    grid[x][y].healthBar = healthBar;
    grid[x][y].healthBarBackground = healthBarBackground;
    shape.zIndex = 0;
    healthBarBackground.zIndex = 1;
    healthBar.zIndex = 2;
  }
  if (
    grid[x] !== undefined &&
    grid[x][y] !== undefined &&
    grid[x][y] instanceof Enemy
  ) {
    hogsPerRow[y] = hogsPerRow[y] || [];
    hogsPerRow[y].push(grid[x][y]);
    grid[x][y].x = x;
    grid[x][y].y = y;
    grid[x][y].graphic = shapeContainer;
    grid[x][y].graphicRaw = shape;
    const healthBar = new Graphics()
      .roundRect(-shape.width / 2, shape.height / 2 - 12, shape.width, 8, 12)
      .fill(colors.GREEN);
    const healthBarBackground = new Graphics()
      .roundRect(-shape.width / 2, shape.height / 2 - 12, shape.width, 8, 12)
      .fill(colors.RED);
    shapeContainer.addChild(healthBar);
    shapeContainer.addChild(healthBarBackground);
    grid[x][y].healthBar = healthBar;
    grid[x][y].healthBarBackground = healthBarBackground;
    shape.zIndex = 0;
    healthBarBackground.zIndex = 1;
    healthBar.zIndex = 2;
  }
}

const filter = new CartoonTextFilter({
  thickness: 4,
});

const statusText = new Text({
  text: "Status: Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 36,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: container.width / 2,
  y: container.height,
  anchor: { x: 0.5, y: 0.5 },
});

function updateStatusText(text: string) {
  statusText.text = text;
}

container.addChild(statusText);

const height = container.height;
const levelText = new Text({
  text: "Level: Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 18,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: container.width / 10,
  y: height,
  anchor: { x: 0.5, y: 0.5 },
});
function updateLevelText(text: number) {
  levelText.text = `Level: ${text}`;
}
container.addChild(levelText);
const waveText = new Text({
  text: "Wave: Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 18,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (container.width / 10) * 2,
  y: height,
  anchor: { x: 0.5, y: 0.5 },
});
function updateWaveText(text: number) {
  waveText.text = `Wave: ${text}`;
}
container.addChild(waveText);
const totalText = new Text({
  text: "Total: Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 18,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (container.width / 10) * 5,
  y: height,
  anchor: { x: 0.5, y: 0.5 },
});
function updateTotalText(text: number) {
  totalText.text = `Total: ${text}`;
}
container.addChild(totalText);
updateLevelText(level);
updateWaveText(wave);
updateTotalText(enemiesDefeated);

const leftText = new Text({
  text: "Left (in Level): Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 18,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (container.width / 10) * 6,
  y: height,
  anchor: { x: 0.5, y: 0.5 },
});
function updateLeftText(text: number) {
  leftText.text = `Left (in Level): ${text}`;
}
container.addChild(leftText);
updateLeftText(0);

const leftInWaveText = new Text({
  text: "Left (in Wave): Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 18,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (container.width / 10) * 8,
  y: height,
  anchor: { x: 0.5, y: 0.5 },
});
function updateLeftInWaveText(text: number) {
  leftInWaveText.text = `Left (in Wave): ${text}`;
}
container.addChild(leftInWaveText);
updateLeftInWaveText(0);
// Move the container to the center
container.x = app.screen.width / 2;
container.y = app.screen.height / 2;

// Center the bunny sprites in local container coordinates
container.pivot.x = container.width / 2;
container.pivot.y = container.height / 2;

function spawnHog(row: number) {
  const [x, y] = [16, row];
  const shapeContainer = new Container();
  const shape = new Graphics()
    .roundRect(-40, -40, 80, 80, 12)
    .fill(colors.MAROON);
  shapeContainer.x = x * 80;
  shapeContainer.y = y * 80;
  shapeContainer.addChild(shape);
  container.addChild(shapeContainer);
  shapes.push(shapeContainer);
  hogsPerRow[y] = hogsPerRow[y] || [];
  // TODO: Randomise type of hog with probability
  const hog = new Hog({ x, y });
  hogsPerRow[y].push(hog);
  hog.x = x;
  hog.y = y;
  hog.graphic = shapeContainer;
  hog.graphicRaw = shape;
  const healthBar = new Graphics()
    .roundRect(-shape.width / 2, shape.height / 2 - 12, shape.width, 8, 12)
    .fill(colors.GREEN);
  const healthBarBackground = new Graphics()
    .roundRect(-shape.width / 2, shape.height / 2 - 12, shape.width, 8, 12)
    .fill(colors.RED);
  shapeContainer.addChild(healthBar);
  shapeContainer.addChild(healthBarBackground);
  hog.healthBar = healthBar;
  hog.healthBarBackground = healthBarBackground;
  shape.zIndex = 0;
  healthBarBackground.zIndex = 1;
  healthBar.zIndex = 2;
}

function spawnHogs(n: number) {
  for (let i = 0; i < n; i++) {
    const row = Math.floor(Math.random() * 7);
    spawnHog(row);
  }
}

let timeToNextSpawn = 5_000;
app.ticker.add((ticker) => {
  timeToNextSpawn -= ticker.deltaMS;
  if (timeToNextSpawn <= 0) {
    const roll = Math.floor(Math.random() * 6 + 1);
    switch (roll) {
      case 6:
        spawnHogs(3);
        break;
      case 5:
        spawnHogs(2);
        break;
      case 4:
      case 3:
      case 2:
      case 1:
        spawnHogs(1);
        break;
      default:
        throw new Error(`Unexpected number: ${roll}`);
    }
    timeToNextSpawn = 3_000;
  }
});

updateHogsLeft();
updateLeftText(hogsLeftInLevel);
updateLeftInWaveText(hogsLeftInWave);

ticker.add(gameSystem.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last

gameReady(app);
