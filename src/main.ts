// Registers PixiJS 3D, so app.init loads its WebGL or WebGPU code. Keep this
// import here even if your 3D code moves to a lazily loaded file.
import "@pixi/3d";
// Registers the asset loader for sound files
import "@pixi/sound";
import { Application, Assets, Ticker, UPDATE_PRIORITY } from "pixi.js";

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
  resolution: Math.min(window.devicePixelRatio, 2),
  autoDensity: true,
  antialias: true,
});

document.getElementById("pixi-container")!.appendChild(app.canvas);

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

type GridRow = { [k: string]: Entity };
type Grid = { [k: string]: GridRow };
const grid: Grid = {
  0: {
    0: t1,
    1: t2,
    15: h1,
  },
};
const projectiles = [];
for (const [y, row] of Object.entries(grid)) {
  for (const [x, entity] of Object.entries(row)) {
    console.log(
      `${x},${y}: ${entity.constructor.name} ${entity instanceof Enemy}`,
    );
    if (!(entity instanceof Enemy)) {
      continue;
    }
    for (const [towerX, tower] of Object.entries(row)) {
      if (!(tower instanceof Tower)) {
        continue;
      }
      console.log(`  ${towerX},${y}: ${tower.constructor.name}`);
      if (towerX <= x) {
        if (tower.fire()) {
          projectiles.push(Object.freeze([towerX, y]));
          console.log(`Firing projectile at ${towerX}, ${y}`);
        }
      }
    }
  }
}

ticker.add(gameSystem.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last

gameReady(app);
