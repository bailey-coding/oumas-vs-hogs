import "@pixi/3d";
import "@pixi/layout";
import "@pixi/sound";
import { LayoutContainer } from "@pixi/layout/components";
import {
  Application,
  Assets,
  Container,
  FillGradient,
  Graphics,
  Text,
  Ticker,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets } from "./assets.ts";
import { CartoonTextFilter } from "./CartoonTextFilter.ts";
import { colors, MAX_WAVE, TILE_WIDTH } from "./constants.ts";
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
    width: "80%",
    height: "80%",
    // justifyContent: "center",
    flexDirection: "row",
    // alignContent: "center",
    flexWrap: "wrap",
    gap: 4,
  },
});
const shape = new Graphics()
  .roundRect(TILE_WIDTH / 2, 0, 80 * 20, 80 * 10)
  .fill(colors.GREY);
parentContainer.addChild(shape);
const toolShape = new Graphics()
  .roundRect(TILE_WIDTH * 0.5, TILE_WIDTH * 8.5, 80 * 20, 80 * 2)
  .fill("black");
parentContainer.addChild(toolShape);
const shopShapeContainer = new LayoutContainer({
  x: TILE_WIDTH * 0.5,
  y: TILE_WIDTH * 8.5,
});
const shopShape = new Graphics()
  .roundRect(0, 0, toolShape.width / (3 / 2), toolShape.height, 12)
  .fill("grey");
let t1BuyShape = new Graphics()
  .roundRect(0, 0, TILE_WIDTH, TILE_WIDTH, 16)
  .fill({ color: "white", alpha: 200 });
let t1BuyShapeContainer = new Container({});
t1BuyShapeContainer.layout = {
  borderWidth: 4,
  borderColor: 0x000000,
};
t1BuyShapeContainer.addChild(t1BuyShape);
shopShapeContainer.addChild(t1BuyShapeContainer);
shopShapeContainer.addChild(shopShape);
const wheelShape = new Graphics()
  .roundRect(
    TILE_WIDTH * 13.75,
    TILE_WIDTH * 8.5,
    toolShape.width / 3,
    toolShape.height,
    12,
  )
  .fill("grey");
parentContainer.addChild(shopShapeContainer);
parentContainer.addChild(wheelShape);
parentContainer.addChild(container);
app.stage.addChild(parentContainer);

await Assets.load(assets, setLoadingProgress);
await Assets.load(
  "https://pixijs.com/assets/webfont-loader/Grandstander-ExtraBold.ttf",
);

app.stage.addChild(createScene(app));

const ticker = new Ticker();
ticker.maxFPS = 30;

const gameSystem = new GameSystem(container);
const physics = new Physics(gameSystem);
const render = new Renderer(gameSystem);
const ui = new UI(gameSystem);

const player = new Player({ x: -1, y: -1, money: 3000 });

let level = 1;
let wave = 1;

let enemiesDefeated = 0;
let hogsDefeatedInLevel = 0;
let hogsDefeatedInWave = 0;
let hogsLeftInLevel = 0;
let hogsLeftInWave = 0;

function updateHogsLeft() {
  let totalHogsInLevel = Math.floor(30 * Math.pow(1.1, level - 1));
  if (wave == 1) {
    hogsLeftInLevel = totalHogsInLevel;
    hogsLeftInWave = Math.floor(totalHogsInLevel * (0.4 / 2.2));
  } else if (wave == 2) {
    hogsLeftInWave = Math.floor(totalHogsInLevel * (0.7 / 2.2));
  } else {
    hogsLeftInWave = totalHogsInLevel - hogsDefeatedInLevel;
  }
  updateLeftText(hogsLeftInLevel);
  updateLeftInWaveText(hogsLeftInWave);
}

function buildTower(player: Player, tower: typeof Tower, x: number, y: number) {
  const t = new tower({ x, y });
  if (player.money - t.cost < 0) {
    // TODO: Show this error to our user
    throw new Error(`Player can't afford tower`);
  }
  player.money -= t.cost;
  updateMoneyText(player.money);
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
app.ticker.add((_ticker) => {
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
app.ticker.add((ticker) => {
  time2 = ticker.deltaMS * 0.005;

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
        updateStatusText("Game over!");
        app.ticker.stop();
      } else {
        newHogs.push(hogs[i]);
      }
    }
    gameSystem.hogsPerRow[y] = newHogs;
  }
});
let time = 0;
app.ticker.add((ticker) => {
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
          updateMoneyText(player.money);
          console.log(`${projectiles[i]} killed ${hog}`);
          hog.graphic?.removeFromParent();
          gameSystem.hogsPerRow[projectiles[i].y].splice(index, 1);
          enemiesDefeated += 1;
          hogsDefeatedInLevel += 1;
          hogsDefeatedInWave += 1;
          hogsLeftInLevel -= 1;
          hogsLeftInWave -= 1;
          updateTotalText(enemiesDefeated);
          updateLeftText(hogsLeftInLevel);
          updateLeftInWaveText(hogsLeftInWave);
          if (hogsLeftInWave <= 0) {
            wave += 1;
            if (wave > MAX_WAVE) {
              wave = 1;
              level += 1;
              updateLevelText(level);
            }
            gameSystem.timeToNextSpawn = 10_000;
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
  x: parentContainer.width / 2,
  y: TILE_WIDTH / 2,
  anchor: { x: 0.5, y: 0.5 },
});

const moneyText = new Text({
  text: "Money: R 0",
  style: {
    fontFamily: "Grandstander ExtraBold",
    fontSize: 18,
    fill: 0xffffff,
    padding: 0,
    filters: [filter],
    fontWeight: "800",
  },
  x: (parentContainer.width / 12) * 2,
  y: TILE_WIDTH,
  anchor: { x: 0.5, y: 0.5 },
});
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
  x: (parentContainer.width / 12) * 3,
  y: TILE_WIDTH,
  anchor: { x: 0.5, y: 0.5 },
});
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
  x: (parentContainer.width / 12) * 4,
  y: TILE_WIDTH,
  anchor: { x: 0.5, y: 0.5 },
});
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
  x: (parentContainer.width / 10) * 5,
  y: TILE_WIDTH,
  anchor: { x: 0.5, y: 0.5 },
});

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
  x: (parentContainer.width / 10) * 6,
  y: TILE_WIDTH,
  anchor: { x: 0.5, y: 0.5 },
});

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
  x: (parentContainer.width / 10) * 8,
  y: TILE_WIDTH,
  anchor: { x: 0.5, y: 0.5 },
});
function updateLeftText(text: number) {
  leftText.text = `Left (in Level): ${text}`;
}
function updateLeftInWaveText(text: number) {
  leftInWaveText.text = `Left (in Wave): ${text}`;
}
function updateStatusText(text: string) {
  statusText.text = text;
}
function updateMoneyText(text: number) {
  moneyText!.text = `Money: R ${text}`;
}
function updateTotalText(text: number) {
  totalText.text = `Total: ${text}`;
}
function updateWaveText(text: number) {
  waveText.text = `Wave: ${text}`;
}
function updateLevelText(text: number) {
  levelText.text = `Level: ${text}`;
}
parentContainer.addChild(moneyText);
parentContainer.addChild(statusText);
parentContainer.addChild(levelText);
parentContainer.addChild(waveText);
parentContainer.addChild(totalText);
parentContainer.addChild(leftText);
parentContainer.addChild(leftInWaveText);

for (let i = 0; i < 16 * 7; i++) {
  const [x, y] = [i % 16, Math.floor(i / 16)];
  const shapeContainer = new Container();
  const shape = new Graphics()
    .roundRect(-TILE_WIDTH / 2, -TILE_WIDTH / 2, TILE_WIDTH, TILE_WIDTH, 8)
    .fill(colors.DARK_GREEN);
  shapeContainer.x = x * TILE_WIDTH;
  shapeContainer.y = y * TILE_WIDTH;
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

updateMoneyText(player.money);
updateLevelText(level);
updateWaveText(wave);
updateTotalText(enemiesDefeated);
updateLeftText(0);
updateLeftInWaveText(0);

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
container.x = app.screen.width / 2;
container.y = app.screen.height / 2;

// Center the bunny sprites in local container coordinates
container.pivot.x = container.width / 2;
container.pivot.y = container.height / 2;

updateHogsLeft();
updateLeftText(hogsLeftInLevel);
updateLeftInWaveText(hogsLeftInWave);

ticker.add(gameSystem.update, gameSystem, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last
ticker.start();

gameReady(app);
