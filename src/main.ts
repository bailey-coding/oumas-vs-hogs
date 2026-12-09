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
const currentWave = 1;
const enemiesPerWave = 3;
const maxWave = 3;
const enemiesDefeated = 0;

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
const h1 = new Hog({ x: 15, y: 0 });

const t3 = new Tower1({ x: 0, y: 1 });
const h2 = new Hog({ x: 15, y: 1 });

const t4 = new Tower2({ x: 0, y: 2 });
const h3 = new Hog({ x: 15, y: 2 });

const t5 = new Tower3({ x: 0, y: 3 });
const h4 = new Hog({ x: 15, y: 3 });

const t6 = new Tower1({ x: 0, y: 4 });
const t7 = new Tower1({ x: 12, y: 4 });
const h5 = new Hog({ x: 15, y: 4 });
const grid: Grid = {
  0: {
    0: t1,
    1: t3,
    2: t4,
    3: t5,
    4: t6,
  },
  1: {
    0: t2,
  },
  12: {
    4: t7,
  },
  15: {
    0: h1,
    1: h2,
    2: h3,
    3: h4,
    4: h5,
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
app.ticker.add((_ticker) => {
  for (const [x, row] of Object.entries(grid)) {
    for (const [y, entity] of Object.entries(row)) {
      // console.log(
      //   `${x},${y}: ${entity.constructor.name} ${entity instanceof Enemy}`,
      // );
      if (!(entity instanceof Enemy)) {
        continue;
      }
      for (const [towerX, _row2] of Object.entries(grid)) {
        // }
        // for (const [towerX, tower] of Object.entries(row)) {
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
let hogsPerRow: { [k: number]: Hog[] } = {};
let towersPerRow: { [k: number]: Tower[] } = {};
app.ticker.add((ticker) => {
  // time += ticker.deltaTime * 0.02;
  // time = ticker.deltaTime * 0.02;
  time2 = ticker.deltaTime * 0.2;

  for (const [y, hogs] of Object.entries(hogsPerRow)) {
    let newHogs = [];
    for (let i = 0; i < hogs.length; i++) {
      // projectiles[i].y = Math.sin(time + i * 0.8) * 40;
      if (!hogs[i].graphic) {
        console.log(`Missing hog graphic: ${hogs[i]}`);
        continue;
      }
      const hog = hogs[i];
      const hogGraphic = hogs[i].graphic!;
      let broke = false;
      for (const tower of towersPerRow[hogs[i].y] || []) {
        const towerGraphic = tower.graphic!;
        if (
          hogGraphic.x >= towerGraphic.x &&
          hogGraphic.x <= towerGraphic.x + towerGraphic.width
        ) {
          console.log(`${hogs[i]} hit ${tower}`);
          tower.healthValue -= hog.damage;
          console.log(tower);
          tower.healthBar!.width =
            tower.healthBarBackground!.width *
            (tower.healthValue / tower.healthMax);
          if (tower.healthValue <= 0) {
            tower.graphic?.removeFromParent();
            delete towersPerRow[hogs[i].y];
            delete grid[tower.x][tower.y];
          }
          broke = true;
          break;
        }
      }
      if (broke) {
        hogGraphic.x += 20;
        newHogs.push(hogs[i]);
        continue;
      }
      hogGraphic.x -= time2 * (2 + Math.floor(Math.random() * (6 - 1 + 1) + 1));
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
    for (const hog of hogsPerRow[projectiles[i].y] || []) {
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
          delete hogsPerRow[projectiles[i].y];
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
  thickness: 7,
});

const statusText = new Text({
  text: "Status: Unknown",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 72,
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
    fontSize: 36,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: container.width / 6,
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
    fontSize: 36,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (container.width / 6) * 3,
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
    fontSize: 36,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (container.width / 6) * 5,
  y: height,
  anchor: { x: 0.5, y: 0.5 },
});
function updateTotalText(text: number) {
  totalText.text = `Total: ${text}`;
}
container.addChild(totalText);
updateLevelText(level);
updateWaveText(currentWave);
updateTotalText(enemiesDefeated);

// Move the container to the center
container.x = app.screen.width / 2;
container.y = app.screen.height / 2;

// Center the bunny sprites in local container coordinates
container.pivot.x = container.width / 2;
container.pivot.y = container.height / 2;

ticker.add(gameSystem.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last

gameReady(app);
