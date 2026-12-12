import "@pixi/layout";
import "@pixi/sound";
import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Texture,
  TextureSource,
  Ticker,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets } from "./assets.ts";
import { CartoonTextFilter } from "./CartoonTextFilter.ts";
import {
  colors,
  MAX_COLUMN,
  MAX_ROW,
  MAX_WAVE,
  SCROLL_CATS_EVERY_LEVEL,
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
} from "./constants.ts";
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

await initPlatform();

const app = new Application();
TextureSource.defaultOptions.scaleMode = "nearest";
await app.init({
  background: "#1099bb",
  resizeTo: window,
  // Capped at 2: a 3x phone screen looks almost the same at 2, and the canvas
  // needs less than half the memory
  // resolution: Math.min(window.devicePixelRatio, 2),
  // resolution: 2,
  // autoDensity: true,
  antialias: true,
});

document.getElementById("pixi-container")!.appendChild(app.canvas);

app.stage.layout = {
  width: app.screen.width,
  height: app.screen.height,
  justifyContent: "center",
};
const container = new Container({
  x: 0,
  y: TILE_WIDTH * 2.5,
});
const parentContainer = new Container({
  x: TILE_WIDTH,
  layout: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    flexDirection: "row",
    alignContent: "center",
    flexWrap: "wrap",
    gap: 4,
  },
});
const parentShape = new Graphics()
  .roundRect(0, 0, TILE_WIDTH * (MAX_COLUMN + 2), TILE_WIDTH * (MAX_ROW + 5))
  .fill(colors.GREY);
parentContainer.addChild(parentShape);
// const toolShape = new Graphics()
//   .roundRect(TILE_WIDTH * 0.5, TILE_WIDTH * 8.5, TILE_WIDTH * 20, TILE_WIDTH * 2)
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
await Assets.load("basic_tiles");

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

function logError(text: string) {
  console.log(text);
  if (error == "") {
    error = text;
    errorTTL = 5_000;
  } else {
    error = `${error}. ${text}`;
  }
  gameSystem.updateSubStatusText(error);
}

function buildTower(player: Player, tower: typeof Tower, x: number, y: number) {
  if (x >= MAX_COLUMN || y >= MAX_ROW || x < 0 || y < 0) {
    logError(`Tower out of bounds: ${x},${y}`);
    return;
  }
  const t = new tower({ x, y });
  if (player.money - t.cost < 0) {
    logError(`Player can't afford tower. Cost = ${t.cost}`);
    return;
  }
  if (towersPerRow[y] !== undefined && towersPerRow[y][x] !== undefined) {
    logError(`Tower already exists at position ${x}, ${y}`);
    return;
  }
  player.money -= t.cost;
  gameSystem.updateMoneyText();
  container.addChild(t.render());
  towersPerRow[y] = towersPerRow[y] || {};
  towersPerRow[y][x] = t;
  t.xText!.eventMode = "static";
  t.xText!.on("pointerdown", (_event) => {
    delete towersPerRow[t.y][t.x];
    t.graphic?.removeFromParent();
    // player.money += t.cost / 2;
    // updateMoneyText(player.money);
  });
}
let projectiles: Projectile[] = [];
ticker.add((t) => {
  for (const [yRaw, towers] of Object.entries(towersPerRow)) {
    const y = yRaw as unknown as number;
    for (const tower of Object.values(towers)) {
      tower.projectileTimerMs -= t.deltaMS;
      const hasTarget = (gameSystem.hogsPerRow[y] || []).some(
        (hog) => hog.x >= tower.x,
      );
      if (hasTarget && tower.fire()) {
        const p = new Projectile({ x: tower.x, y: tower.y });
        container.addChild(p.render());
        projectiles.push(p);
      }
    }
  }
});

let time2 = 0;
let towersPerRow: { [k: number]: { [k: number]: Tower } } = {};
ticker.add((t) => {
  time2 = t.deltaMS * 0.1;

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

      let blocked = false;
      for (const [towerXRaw, tower] of Object.entries(
        towersPerRow[hogs[i].y] || {},
      )) {
        const towerX = towerXRaw as unknown as number;
        if (hog.x >= tower.x && hog.x <= tower.x + 1) {
          blocked = true;
          hog.attackTimerMs -= t.deltaMS;
          if (hog.attackTimerMs <= 0) {
            console.log(`${hogs[i]} hit ${tower}`);
            tower.takeDamage(hog.damage);
            hog.attackTimerMs = hog.attackCooldownMs;
            if (tower.health <= 0) {
              tower.graphic?.removeFromParent();
              delete towersPerRow[hogs[i].y][towerX];
            }
          }
          break;
        }
      }

      if (!blocked) {
        hogs[i].graphic!.x -= time2;
        // hogs[i].graphic!.x -= time2 + Math.floor(Math.random() * 6 + 3);
        hogs[i].x = (hogs[i].graphic!.x - X_OFFSET) / TILE_WIDTH;
        hog.attackTimerMs = 0;
      }
      // hogs[i].graphic!.rotation += 0.1 * ticker.deltaTime;
      if (hogs[i].x < 0) {
        // hogs[i].graphic!.removeFromParent();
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
ticker.add((t) => {
  // time += ticker.deltaTime * 0.02;
  // time = ticker.deltaTime * 0.02;
  time = t.deltaMS * 0.02;

  let newProjectiles = [];
  for (let i = 0; i < projectiles.length; i++) {
    // projectiles[i].y = Math.sin(time + i * 0.8) * 40;
    const graphic = projectiles[i].graphic;
    graphic.x += time * (TILE_WIDTH / 4);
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
                if (SCROLL_CATS_EVERY_LEVEL) {
                  for (let y = 0; y < MAX_ROW; y++) {
                    for (let x = 0; x < 2; x++) {
                      if (
                        towersPerRow[y] !== undefined &&
                        towersPerRow[y][x] !== undefined
                      ) {
                        towersPerRow[y][x].graphic!.removeFromParent();
                        delete towersPerRow[y][x];
                      }
                    }
                  }
                  for (let y = 0; y < MAX_ROW; y++) {
                    for (let x = 2; x < MAX_COLUMN; x++) {
                      if (
                        towersPerRow[y] !== undefined &&
                        towersPerRow[y][x] !== undefined
                      ) {
                        towersPerRow[y][x - 2] = towersPerRow[y][x];
                        delete towersPerRow[y][x];
                        towersPerRow[y][x - 2].x -= 2;
                        towersPerRow[y][x - 2].graphic!.x -= 2 * TILE_WIDTH;
                      }
                    }
                  }
                }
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

    if (projectiles[i].graphic.x >= X_OFFSET + (MAX_COLUMN + 1) * TILE_WIDTH) {
      projectiles[i].graphic.removeFromParent();
    } else {
      newProjectiles.push(projectiles[i]);
    }
  }
  projectiles = newProjectiles;
});

parentContainer.addChild(gameSystem.statusText);
parentContainer.addChild(gameSystem.moneyText);
parentContainer.addChild(gameSystem.levelText);
parentContainer.addChild(gameSystem.waveText);
parentContainer.addChild(gameSystem.subStatusText);
parentContainer.addChild(gameSystem.totalText);
parentContainer.addChild(gameSystem.leftText);
parentContainer.addChild(gameSystem.leftInWaveText);

const leftBGShapeContainer = new Container();
const leftBGShape = new Graphics()
  .roundRect(0, 0, X_OFFSET, TILE_WIDTH * MAX_ROW, 8)
  .fill("red");
leftBGShapeContainer.x = 0;
leftBGShapeContainer.y = Y_OFFSET;
leftBGShapeContainer.addChild(leftBGShape);
container.addChild(leftBGShapeContainer);
const rightBGShapeContainer = new Container();
const rightBGShape = new Graphics()
  .roundRect(0, 0, TILE_WIDTH * 1, TILE_WIDTH * MAX_ROW, 8)
  .fill("black");
rightBGShapeContainer.x = X_OFFSET + MAX_COLUMN * TILE_WIDTH;
rightBGShapeContainer.y = Y_OFFSET;
rightBGShapeContainer.addChild(rightBGShape);
rightBGShapeContainer.zIndex = 9;
container.addChild(rightBGShapeContainer);
for (let i = 0; i < MAX_COLUMN * MAX_ROW; i++) {
  const [x, y] = [i % MAX_COLUMN, Math.floor(i / MAX_COLUMN)];
  const shapeContainer = new Container();
  const grassSheet = Texture.from("basic_tiles");
  const grassTexture = new Texture({
    source: grassSheet.source,
    frame: new Rectangle(16, 16, 16, 16),
  });
  const shape = new Sprite({
    texture: grassTexture,
    scale: TILE_WIDTH / 16,
  });
  shapeContainer.x = X_OFFSET + x * TILE_WIDTH;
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

let timeOfLastUpdate = 0;
ticker.add(
  (t) => {
    timeOfLastUpdate += t.deltaMS;
    if (timeOfLastUpdate < 400) {
      return;
    }
    for (const towers of Object.values(towersPerRow)) {
      for (const tower of Object.values(towers)) {
        if (tower.attackTimerMs > 0) {
          tower.attackTimerMs -= timeOfLastUpdate;
          tower.graphicRaw!.texture =
            tower.attackTextures[
              (tower.attackTextures.indexOf(tower.graphicRaw!.texture) + 1) %
                tower.attackTextures.length
            ];
        } else {
          tower.attackTimerMs = 0;
          tower.graphicRaw!.texture =
            tower.idleTextures[
              (tower.idleTextures.indexOf(tower.graphicRaw!.texture) + 1) %
                tower.idleTextures.length
            ];
        }
      }
    }
    for (const hogs of Object.values(gameSystem.hogsPerRow)) {
      for (const hog of Object.values(hogs)) {
        if (hog.attackTimerMs > 0) {
          hog.graphicRaw!.texture =
            hog.attackTextures[
              (hog.attackTextures.indexOf(hog.graphicRaw!.texture) + 1) %
                hog.attackTextures.length
            ];
        } else {
          hog.graphicRaw!.texture =
            hog.idleTextures[
              (hog.idleTextures.indexOf(hog.graphicRaw!.texture) + 1) %
                hog.idleTextures.length
            ];
        }
      }
    }
    timeOfLastUpdate = 0;
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

let error = "";
let errorTTL = 0;
ticker.add(
  (t) => {
    if (errorTTL == 0 && error === "") {
      return;
    }
    errorTTL -= t.deltaMS;
    if (errorTTL <= 0) {
      error = "";
      return;
    }
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

gameSystem.updateMoneyText();
gameSystem.updateLevelText();
gameSystem.updateWaveText();
gameSystem.updateTotalText();
gameSystem.updateLeftText();
gameSystem.updateLeftInWaveText();
updateHogsLeft();

buildTower(player, Tower1, 0, 0);
buildTower(player, Tower1, 1, 0);
buildTower(player, Tower1, 0, 1);
buildTower(player, Tower2, 0, 2);
buildTower(player, Tower3, 0, 3);
buildTower(player, Tower1, 0, 4);
buildTower(player, Tower1, 5, 4);
// await buildTower(player, Tower1, 12, 4);
// await buildTower(player, Tower3, 0, 5);
// await buildTower(player, Tower3, 1, 5);
// await buildTower(player, Tower3, 0, 6);
// await buildTower(player, Tower3, 1, 6);

buildTower(player, Tower3, 1, 1);
buildTower(player, Tower3, 1, 4);

ticker.add(gameSystem.update, gameSystem, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last
ticker.start();
ticker.speed = 4;

gameReady(app);
