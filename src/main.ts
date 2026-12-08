// Registers PixiJS 3D, so app.init loads its WebGL or WebGPU code. Keep this
// import here even if your 3D code moves to a lazily loaded file.
import "@pixi/3d";
// Registers the asset loader for sound files
import "@pixi/sound";
import {
  Application,
  Assets,
  Container,
  Graphics,
  Sprite,
  Ticker,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets } from "./assets.ts";
import type { Entity } from "./entities.ts";
import {
  Enemy,
  GameSystem,
  Hog,
  Physics,
  Player,
  Renderer,
  Tower,
  Tower1,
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

// Create and add a container to the stage
const container = new Container();

app.stage.addChild(container);

// Load the bunny texture
const texture = await Assets.load("https://pixijs.com/assets/bunny.png");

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
const t1 = new Tower1();
const t2 = new Tower1();
const h1 = new Hog();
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

type GridRow = { [k: string]: Entity };
type Grid = { [k: string]: GridRow };
const grid: Grid = {
  0: {
    0: t1,
  },
  1: {
    0: t2,
  },
  15: {
    0: h1,
  },
};
const projectiles = [];
for (const [x, row] of Object.entries(grid)) {
  for (const [y, entity] of Object.entries(row)) {
    console.log(
      `${x},${y}: ${entity.constructor.name} ${entity instanceof Enemy}`,
    );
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
      console.log(`  ${towerX},${y}: ${tower.constructor.name} (hogX: ${x})`);
      if (towerX <= x) {
        const now = Date.now();
        console.log(`towerX <= x: ${tower.canFire(now)}, now=${now}`);
        if (tower.fire()) {
          console.log(`tower can fire`);
          projectiles.push(Object.freeze([towerX, y]));
          console.log(`Firing projectile at ${towerX}, ${y}`);
        }
      }
    }
  }
}

const colors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12, 0x9b59b6];
const shapes = [];

for (let i = 0; i < 16 * 7; i++) {
  let colorIndex = 2;
  const [x, y] = [Math.floor(i / 16), i % 16];
  // console.log(`${i}: ${x}, ${y}`);
  if (grid[y] !== undefined && grid[y][x] !== undefined) {
    if (grid[y][x] instanceof Enemy) {
      colorIndex = 0;
    }
    if (grid[y][x] instanceof Tower) {
      colorIndex = 1;
    }
  }
  const shape = new Graphics()
    .roundRect(-40, -40, 80, 80, 12)
    .fill(colors[colorIndex]);
  shape.x = (i % 16) * 80;
  shape.y = Math.floor(i / 16) * 80;
  container.addChild(shape);
  shapes.push(shape);
}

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
