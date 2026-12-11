import "@pixi/3d";
import "@pixi/layout";
import "@pixi/sound";
import {
  Application,
  Assets,
  Container,
  FillPattern,
  Graphics,
  Matrix,
  ObservablePoint,
  Sprite,
  Ticker,
  TilingSprite,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets } from "./assets.ts";
import { CartoonTextFilter } from "./CartoonTextFilter.ts";
import { colors, MAX_WAVE, TILE_WIDTH, Y_OFFSET } from "./constants.ts";
import type { Tower } from "./entities.ts";
import {
  Projectile,
  GameSystem,
  Physics,
  Player,
  Renderer,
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

app.stage.layout = {
  width: app.screen.width,
  height: app.screen.height,
};
const container = new Container();
const parentContainer = new Container({
  layout: {
    width: "100%",
    height: "100%",
    // justifyContent: "center",
    flexDirection: "row",
    // alignContent: "center",
    flexWrap: "wrap",
    gap: 4,
  },
});
const parentShape = new Graphics()
  .roundRect(-TILE_WIDTH * 2, -TILE_WIDTH * 2, 80 * 20, 80 * 12)
  .fill(colors.GREY);
parentContainer.addChild(parentShape);
// const toolShape = new Graphics()
//   .roundRect(TILE_WIDTH * 0.5, TILE_WIDTH * 8.5, 80 * 20, 80 * 2)
//   .fill("black");
// parentContainer.addChild(toolShape);
// const shopShapeContainer = new LayoutContainer({
//   x: TILE_WIDTH * 0.5,
//   y: TILE_WIDTH * 8.5,
// });
// const shopShape = new Graphics()
//   .roundRect(0, 0, toolShape.width / (3 / 2), toolShape.height, 12)
//   .fill("grey");
// let t1BuyShape = new Graphics()
//   .roundRect(0, 0, TILE_WIDTH, TILE_WIDTH, 16)
//   .fill({ color: "white", alpha: 200 });
// let t1BuyShapeContainer = new Container({});
// t1BuyShapeContainer.layout = {
//   borderWidth: 4,
//   borderColor: 0x000000,
// };
// t1BuyShapeContainer.addChild(t1BuyShape);
// shopShapeContainer.addChild(t1BuyShapeContainer);
// shopShapeContainer.addChild(shopShape);
// const wheelShape = new Graphics()
//   .roundRect(
//     TILE_WIDTH * 13.75,
//     TILE_WIDTH * 8.5,
//     toolShape.width / 3,
//     toolShape.height,
//     12,
//   )
//   .fill("grey");
// parentContainer.addChild(shopShapeContainer);
// parentContainer.addChild(wheelShape);
parentContainer.addChild(container);
app.stage.addChild(parentContainer);

await Assets.load(assets, setLoadingProgress);
await Assets.load(
  "https://pixijs.com/assets/webfont-loader/Grandstander-ExtraBold.ttf",
);

app.stage.addChild(createScene(app));

const ticker = new Ticker();
ticker.maxFPS = 30;

const filter = new CartoonTextFilter({
  thickness: 4,
});
const player = new Player({ x: -1, y: -1, money: 3000 });
const gameSystem = new GameSystem(container, parentContainer, filter, player);
const physics = new Physics(gameSystem);
const render = new Renderer(gameSystem);
const ui = new UI(gameSystem);

function updateHogsLeft() {
  gameSystem.updateHogsLeft();
  gameSystem.updateLeftText();
  gameSystem.updateLeftInWaveText();
}

function buildTower(player: Player, tower: typeof Tower, x: number, y: number) {
  const t = new tower({ x, y });
  if (player.money - t.cost < 0) {
    // TODO: Show this error to our user
    throw new Error(`Player can't afford tower`);
  }
  player.money -= t.cost;
  gameSystem.updateMoneyText();
  container.addChild(t.render());
  towersPerRow[y] = towersPerRow[y] || {};
  if (towersPerRow[y][x] !== undefined) {
    // TODO: Show this error to our user
    throw new Error(`Tower already exists at position ${x}, ${y}`);
  }
  towersPerRow[y][x] = t;
  t.xText!.eventMode = "static";
  t.xText!.on("pointerdown", (_event) => {
    delete towersPerRow[y][x];
    t.graphic?.removeFromParent();
    // player.money += t.cost / 2;
    // updateMoneyText(player.money);
  });
}
let projectiles: Projectile[] = [];
ticker.add((_ticker) => {
  for (const [yRaw, row] of Object.entries(gameSystem.hogsPerRow)) {
    const y = yRaw as unknown as number;
    for (const hog of row) {
      const x = hog.x;
      if (towersPerRow[y] === undefined) {
        continue;
      }
      for (const [towerXRaw, _row2] of Object.entries(towersPerRow[y])) {
        const towerX = towerXRaw as unknown as number;
        const tower = towersPerRow[y][towerX];
        if (towerX <= x) {
          if (tower.fire()) {
            const p = new Projectile({ x: tower.x, y: tower.y });
            container.addChild(p.render());
            projectiles.push(p);
          }
        }
      }
    }
  }
});

let time2 = 0;
let towersPerRow: { [k: number]: { [k: number]: Tower } } = {};
ticker.add((t) => {
  time2 = t.deltaMS * 0.005;

  for (const [yRaw, hogs] of Object.entries(gameSystem.hogsPerRow)) {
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
      for (const [towerXRaw, tower] of Object.entries(
        towersPerRow[hogs[i].y] || {},
      )) {
        const towerX = towerXRaw as unknown as number;
        const towerGraphic = tower.graphic!;
        if (
          hogGraphic.x >= towerGraphic.x &&
          hogGraphic.x <= towerGraphic.x + towerGraphic.width
        ) {
          console.log(`${hogs[i]} hit ${tower}`);
          hogGraphic.x += 20;
          // console.log(tower);
          tower.takeDamage(hog.damage);
          if (tower.health <= 0) {
            tower.graphic?.removeFromParent();
            delete towersPerRow[hogs[i].y][towerX];
          }
        }
      }
      // hogs[i].graphic!.rotation += 0.1 * ticker.deltaTime;
      if (hogs[i].graphic!.x < 0) {
        hogs[i].graphic!.removeFromParent();
        gameSystem.updateStatusText("Game over!");
        ticker.stop();
      } else {
        newHogs.push(hogs[i]);
      }
    }
    gameSystem.hogsPerRow[y] = newHogs;
  }
});
let time = 0;
ticker.add((ticker) => {
  // time += ticker.deltaTime * 0.02;
  // time = ticker.deltaTime * 0.02;
  time = ticker.deltaMS * 0.01;

  let newProjectiles = [];
  for (let i = 0; i < projectiles.length; i++) {
    // projectiles[i].y = Math.sin(time + i * 0.8) * 40;
    const graphic = projectiles[i].graphic;
    graphic.x += time * 40;
    // graphic.rotation +=
    //   0.005 * ticker.deltaMS + Math.floor((Math.random() * 6) / 10);

    let broke = false;
    for (
      let index = 0;
      index < (gameSystem.hogsPerRow[projectiles[i].y] || []).length;
      index++
    ) {
      const hog = gameSystem.hogsPerRow[projectiles[i].y][index];
      const hogGraphic = hog.graphic!;
      if (
        graphic.x >= hogGraphic.x - hogGraphic.width / 2 &&
        graphic.x <= hogGraphic.x + hogGraphic.width
      ) {
        hog.takeDamage(projectiles[i].damage);
        graphic.removeFromParent();
        if (hog.health <= 0) {
          player.money += hog.killReward;
          gameSystem.updateMoneyText();
          console.log(`${projectiles[i]} killed ${hog}`);
          hog.graphic?.removeFromParent();
          gameSystem.hogsPerRow[projectiles[i].y].splice(index, 1);
          gameSystem.hogsDefeated += 1;
          gameSystem.updateTotalText();
          gameSystem.updateLeftText();
          gameSystem.updateLeftInWaveText();
          if (gameSystem.hogsLeftInWave <= 0) {
            let hogsAlive = false;
            for (const [_y, _hogs] of Object.entries(gameSystem.hogsPerRow)) {
              if (_hogs.length !== 0) {
                hogsAlive = true;
                break;
              }
            }
            if (!hogsAlive) {
              gameSystem.wave += 1;
              if (gameSystem.wave > MAX_WAVE) {
                gameSystem.wave = 1;
                gameSystem.level += 1;
                gameSystem.updateLevelText();
              }
              gameSystem.timeToNextSpawn = 10_000;
              gameSystem.updateWaveText();
              gameSystem.updateHogsLeft();
              gameSystem.updateLeftText();
              gameSystem.updateLeftInWaveText();
            }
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

parentContainer.addChild(gameSystem.moneyText);
parentContainer.addChild(gameSystem.statusText);
parentContainer.addChild(gameSystem.levelText);
parentContainer.addChild(gameSystem.waveText);
parentContainer.addChild(gameSystem.totalText);
parentContainer.addChild(gameSystem.leftText);
parentContainer.addChild(gameSystem.leftInWaveText);

const leftBGShapeContainer = new Container();
const leftBGShape = new Graphics()
  .roundRect(-TILE_WIDTH / 2, -TILE_WIDTH / 2, TILE_WIDTH, TILE_WIDTH * 7, 8)
  .fill("red");
leftBGShapeContainer.x = -1 * TILE_WIDTH;
leftBGShapeContainer.y = Y_OFFSET;
leftBGShapeContainer.addChild(leftBGShape);
container.addChild(leftBGShapeContainer);
const rightBGShapeContainer = new Container();
const rightBGShape = new Graphics()
  .roundRect(
    -TILE_WIDTH / 2,
    -TILE_WIDTH / 2,
    TILE_WIDTH * 1,
    TILE_WIDTH * 7,
    8,
  )
  .fill("red");
rightBGShapeContainer.x = 16 * TILE_WIDTH;
rightBGShapeContainer.y = Y_OFFSET;
rightBGShapeContainer.addChild(rightBGShape);
rightBGShapeContainer.zIndex = 9;
container.addChild(rightBGShapeContainer);
for (let i = 0; i < 16 * 7; i++) {
  const [x, y] = [i % 16, Math.floor(i / 16)];
  const shapeContainer = new Container();
  // const texture = await Assets.load("basic_tiles");
  // const { frame, source } = texture; // a spritesheet frame
  // const matrix = new Matrix(
  //   frame.width / source.width,
  //   0,
  //   0,
  //   frame.height / source.height,
  //   frame.x / source.width,
  //   frame.y / source.height,
  // )
  //   .translate(320, 0)
  //   .scale(10, 10);
  const shape = new Graphics()
    .roundRect(-TILE_WIDTH / 2, -TILE_WIDTH / 2, TILE_WIDTH, TILE_WIDTH, 8)
    .fill(colors.DARK_GREEN);
  // .fill({ texture, matrix });
  shapeContainer.x = x * TILE_WIDTH;
  shapeContainer.y = Y_OFFSET + y * TILE_WIDTH;
  shapeContainer.addChild(shape);
  shapeContainer.eventMode = "static";
  shapeContainer.on("pointerdown", (event) => {
    console.log(
      `Clicked at (${x}, ${y}):`,
      Math.floor(event.global.x / TILE_WIDTH),
      Math.floor(event.global.y / TILE_WIDTH),
    );
    buildTower(player, Tower3, x, y);
  });
  container.addChild(shapeContainer);
}

gameSystem.updateMoneyText();
gameSystem.updateLevelText();
gameSystem.updateWaveText();
gameSystem.updateTotalText();
gameSystem.updateLeftText();
gameSystem.updateLeftInWaveText();

buildTower(player, Tower1, 0, 0);
buildTower(player, Tower1, 1, 0);
buildTower(player, Tower1, 0, 1);
buildTower(player, Tower2, 0, 2);
buildTower(player, Tower3, 0, 3);
buildTower(player, Tower1, 0, 4);
buildTower(player, Tower1, 12, 4);
buildTower(player, Tower3, 0, 5);
buildTower(player, Tower3, 1, 5);
buildTower(player, Tower3, 0, 6);
buildTower(player, Tower3, 1, 6);

// Move the container to the center
// parentContainer.x = app.screen.width / 2;
// parentContainer.y = app.screen.height / 2;
parentShape.x = app.screen.width / 2;
parentShape.y = app.screen.height / 2;
parentShape.pivot.x = parentShape.width / 2;
parentShape.pivot.y = parentShape.height / 2;

// // Center the bunny sprites in local container coordinates
// parentContainer.pivot.x = parentContainer.width / 2;
// parentContainer.pivot.y = parentContainer.height / 2;

// Move the container to the center
container.x = app.screen.width / 2;
container.y = app.screen.height / 2;

// Center the bunny sprites in local container coordinates
container.pivot.x = container.width / 2;
container.pivot.y = container.height / 2;

updateHogsLeft();

ticker.add(gameSystem.update, gameSystem, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last
ticker.start();

gameReady(app);
