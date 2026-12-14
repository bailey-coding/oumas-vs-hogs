import "@pixi/layout";
import "@pixi/sound";
import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
  TextureSource,
  Ticker,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets, greenGlowFilter } from "./assets.ts";
import { CartoonTextFilter } from "./CartoonTextFilter.ts";
import {
  colors,
  DEBUG,
  MAX_COLUMN,
  MAX_ROW,
  MAX_WAVE,
  SCROLL_CATS_EVERY_LEVEL,
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
} from "./constants.ts";
import type { Coupon, Tower } from "./entities.ts";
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
  pickCoupon,
} from "./entities.ts";
import { gameReady, initPlatform, setLoadingProgress } from "./platform.ts";
import {
  MenuScene,
  CreditsScene,
  CouponScene,
  BingoNightScene,
} from "./scenes.ts";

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
});
const parentShape = new Graphics()
  .roundRect(0, 0, TILE_WIDTH * (MAX_COLUMN + 2), TILE_WIDTH * (MAX_ROW + 5))
  .fill(colors.GREY);
parentContainer.addChild(parentShape);
const shopShapeContainer = new Container();
const shopShape = new Graphics()
  .roundRect(
    0,
    TILE_WIDTH * (MAX_ROW + 1.6),
    parentShape.width,
    TILE_WIDTH * 1,
    12,
  )
  .fill("grey");
shopShapeContainer.addChild(shopShape);
const purchasable = [Tower1, Tower2, Tower3];
const purchasableShape: Graphics[] = [];
const purchasablePriceLabels: Text[] = [];
let selectedPurchase = Tower1;
let selectedShape: number = 0;
for (let i = 0; i < purchasable.length; i++) {
  const t = purchasable[i];
  let x = i * TILE_WIDTH + TILE_WIDTH * 0.1;
  let y = TILE_WIDTH * (MAX_ROW + 1.6) + TILE_WIDTH * 0.1;
  let shape = new Graphics()
    .roundRect(x, y, TILE_WIDTH * 0.8, TILE_WIDTH * 0.8, 16)
    .fill({ color: colors.DARK_RED })
    .save()
    .stroke({ width: 4, color: colors.DARK_RED });
  shape.zIndex = 1;
  purchasableShape.push(shape);
  const text = new Text({
    text: t.displayName,
    style: {
      fontFamily: "Arial",
      fontSize: 18,
      fill: 0xffffff,
      padding: 0,
      fontWeight: "800",
    },
    x: x + TILE_WIDTH * 0.4,
    y: y + TILE_WIDTH * 0.3,
    anchor: { x: 0.5, y: 0.5 },
    zIndex: 2,
  });
  shopShapeContainer.addChild(text);
  const text2 = new Text({
    text: `R ${t.cost}`,
    style: {
      fontFamily: "Arial",
      fontSize: 18,
      fill: 0xffffff,
      padding: 0,
      fontWeight: "800",
    },
    x: x + TILE_WIDTH * 0.4,
    y: y + TILE_WIDTH * 0.5,
    anchor: { x: 0.5, y: 0.5 },
    zIndex: 2,
  });
  purchasablePriceLabels.push(text2);
  shopShapeContainer.addChild(text2);
  if (i === 0) {
    selectedShape = i;
    shape.filters = [greenGlowFilter];
  }
  shape.eventMode = "static";
  shape.on("pointerdown", (_event) => {
    console.log(
      `Updating selected purchase from ${selectedPurchase.name} to ${t.name}`,
    );
    console.log(`Updating selected shape from ${selectedShape} to ${i}`);
    selectedPurchase = t;
    // purchasableShape[selectedShape].removeFromParent();
    purchasableShape[selectedShape].filters = [];
    // shopShapeContainer.addChild(purchasableShape[selectedShape]);
    selectedShape = i;
    purchasableShape[selectedShape].filters = [greenGlowFilter];
  });
  shopShapeContainer.addChild(shape);
}
// const wheelShape = new Graphics()
//   .roundRect(
//     TILE_WIDTH * 13.75,
//     TILE_WIDTH * 8.5,
//     toolShape.width / 3,
//     toolShape.height,
//     12,
//   )
//   .fill("grey");
parentContainer.addChild(shopShapeContainer);
// parentContainer.addChild(wheelShape);
parentContainer.addChild(container);
app.stage.addChild(parentContainer);

await Assets.load(assets, setLoadingProgress);
await Assets.load("./assets/Grandstander-ExtraBold.ttf");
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

function updateTowerPrices() {
  for (let i = 0; i < purchasable.length; i++) {
    const t = purchasable[i];
    purchasablePriceLabels[i].text =
      `R ${t.cost - t.cost * gameSystem.discount}`;
  }
}

const coupons: Coupon[] = [
  {
    label: "10% off",
    description: "10% discount on all cat purchases for one level",
    weight: 5,
    levels: Infinity,
    apply: (gameSystem) => {
      gameSystem.discount = 0.1;
      updateTowerPrices();
    },
  },
  {
    label: "Vet Visit",
    description: "All cats fully healed",
    weight: 3,
    levels: 0,
    apply: (gameSystem) => {
      gameSystem.healAllCats();
    },
  },
  {
    label: "Mud Season",
    description: "All hogs slowed down 30%",
    weight: 3,
    levels: 1,
    apply: (gameSystem) => {
      gameSystem.modifiers.hogSpeed *= 0.7;
    },
  },
  {
    label: "Expired",
    description: "Whoops. Didn't use that voucher in time. No effect...",
    weight: 2,
    levels: 0,
    apply: (_gameSystem) => {},
  },
];

function updateHogsLeft() {
  gameSystem.updateHogsLeft();
  gameSystem.updateLeftText();
  gameSystem.updateLeftInWaveText();
}

let errorTTL = 0;
function logError(text: string) {
  console.log(text);
  gameSystem.updateSubStatusText(text);
  errorTTL = 5_000;
}

let statusTTL = 0;
function logStatus(text: string) {
  console.log(text);
  gameSystem.updateStatusText(text);
  statusTTL = 5_000;
}

function buildTower(player: Player, tower: typeof Tower, x: number, y: number) {
  if (gameOver) {
    return;
  }
  if (x >= MAX_COLUMN || y >= MAX_ROW || x < 0 || y < 0) {
    logError(`Tower out of bounds: ${x},${y}`);
    return;
  }
  let cost = tower.cost - tower.cost * gameSystem.discount;
  const t = new tower({ x, y, cost });
  if (player.money - cost < 0) {
    logError(`Player can't afford tower. R ${cost} > R ${player.money}`);
    return;
  }
  if (
    gameSystem.towersPerRow[y] !== undefined &&
    gameSystem.towersPerRow[y][x] !== undefined
  ) {
    logError(`Tower already exists at position ${x}, ${y}`);
    return;
  }
  player.money -= cost;
  gameSystem.updateMoneyText();
  container.addChild(t.render());
  gameSystem.towersPerRow[y] = gameSystem.towersPerRow[y] || {};
  gameSystem.towersPerRow[y][x] = t;
  t.xText!.eventMode = "static";
  t.xText!.on("pointerdown", (_event) => {
    delete gameSystem.towersPerRow[t.y][t.x];
    t.graphic?.removeFromParent();
    player.money += t.costValue / 2;
    gameSystem.updateMoneyText();
  });
}
let projectiles: Projectile[] = [];
let gameOver = false;
ticker.add((t) => {
  for (const [yRaw, towers] of Object.entries(gameSystem.towersPerRow)) {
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
ticker.add((t) => {
  // time2 = t.deltaMS * 0.1;
  time2 = t.deltaMS * 0.05;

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
        gameSystem.towersPerRow[hogs[i].y] || {},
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
              delete gameSystem.towersPerRow[hogs[i].y][towerX];
            }
          }
          break;
        }
      }

      if (!blocked) {
        hogs[i].graphic!.x -= time2 * gameSystem.modifiers.hogSpeed;
        // hogs[i].graphic!.x -= time2 + Math.floor(Math.random() * 6 + 3);
        hogs[i].x = (hogs[i].graphic!.x - X_OFFSET) / TILE_WIDTH;
        hog.attackTimerMs = 0;
      }
      // hogs[i].graphic!.rotation += 0.1 * ticker.deltaTime;
      if (hogs[i].x < 0) {
        // hogs[i].graphic!.removeFromParent();
        gameOver = true;
        gameSystem.updateStatusText("Game over!");
        menu.setPlayLabel("Play again?");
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
  time = t.deltaMS * 0.08;

  let newProjectiles = [];
  for (let i = 0; i < projectiles.length; i++) {
    // projectiles[i].y = Math.sin(time + i * 0.8) * 40;
    const graphic = projectiles[i].graphic;
    graphic.x += time * (TILE_WIDTH / 16);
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
        graphic.x >= hogGraphic.x &&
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
                        gameSystem.towersPerRow[y] !== undefined &&
                        gameSystem.towersPerRow[y][x] !== undefined
                      ) {
                        gameSystem.towersPerRow[y][
                          x
                        ].graphic!.removeFromParent();
                        delete gameSystem.towersPerRow[y][x];
                      }
                    }
                  }
                  for (let y = 0; y < MAX_ROW; y++) {
                    for (let x = 2; x < MAX_COLUMN; x++) {
                      if (
                        gameSystem.towersPerRow[y] !== undefined &&
                        gameSystem.towersPerRow[y][x] !== undefined
                      ) {
                        gameSystem.towersPerRow[y][x - 2] =
                          gameSystem.towersPerRow[y][x];
                        delete gameSystem.towersPerRow[y][x];
                        gameSystem.towersPerRow[y][x - 2].x -= 2;
                        gameSystem.towersPerRow[y][x - 2].graphic!.x -=
                          2 * TILE_WIDTH;
                      }
                    }
                  }
                }
                gameSystem.updateLevelText();
                ticker.stop();
                gameSystem.reset();
                updateTowerPrices();
                if (gameSystem.level % 3 == 0) {
                  bingoNight.show();
                } else {
                  coupon.show();
                }
              }
              logStatus(
                `Level ${gameSystem.level} Wave ${gameSystem.wave} Starting!`,
              );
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
parentContainer.addChild(gameSystem.discountText);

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
    buildTower(player, selectedPurchase, x, y);
  });
  container.addChild(shapeContainer);
}

const speedButtons = [
  {
    label: "⏸️",
    value: () => {
      if (ticker.started) {
        ticker.stop();
      } else {
        ticker.speed = 1;
        ticker.start();
      }
    },
  },
  {
    label: "0.5x",
    value: () => {
      if (ticker.started) {
        ticker.stop();
      } else {
        ticker.speed = 1;
        ticker.start();
      }
    },
  },
  {
    label: "▶️",
    value: () => {
      if (ticker.started) {
        ticker.stop();
      } else {
        ticker.speed = 1;
        ticker.start();
      }
    },
  },
  {
    label: "2x",
    value: () => {
      ticker.speed = 2;
      ticker.start();
    },
  },
  {
    label: "4x",
    value: () => {
      ticker.speed = 4;
      ticker.start();
    },
  },
];
for (let index = 0; index < speedButtons.length; index++) {
  const element = speedButtons[speedButtons.length - (1 + index)];
  const shapeContainer = new Container();
  const shape = new Graphics()
    .roundRect(
      X_OFFSET + MAX_COLUMN * TILE_WIDTH - (TILE_WIDTH / 4) * (index + 1),
      Y_OFFSET + (MAX_ROW + 1) * TILE_WIDTH - TILE_WIDTH / 8,
      TILE_WIDTH / 4,
      TILE_WIDTH / 4,
      4,
    )
    .fill(colors.GREY);
  const text = new Text({
    x:
      X_OFFSET +
      MAX_COLUMN * TILE_WIDTH -
      (TILE_WIDTH / 4) * (index + 1) +
      TILE_WIDTH / 8,
    y: Y_OFFSET + (MAX_ROW + 1) * TILE_WIDTH,
    anchor: 0.5,
    text: element.label,
    style: {
      // fontFamily: FONT,
      fontSize: 16,
      fill: "#eff1f5",
      fontWeight: "800",
      // filters: [filter],
    },
  });
  shape.zIndex = 8;
  text.zIndex = 9;
  shapeContainer.addChild(text);
  shapeContainer.addChild(shape);
  shapeContainer.x = shape.x;
  shapeContainer.y = shape.y;
  shapeContainer.eventMode = "static";
  shapeContainer.on("pointerdown", (_event) => {
    element.value();
  });
  container.addChild(shapeContainer);
}

let timeOfLastUpdate = 0;
ticker.add(
  (t) => {
    timeOfLastUpdate += t.deltaMS;
    if (timeOfLastUpdate < 100) {
      return;
    }
    for (const towers of Object.values(gameSystem.towersPerRow)) {
      for (const tower of Object.values(towers)) {
        if (tower.damageTimerMs > 0) {
          tower.damageTimerMs -= timeOfLastUpdate;
        } else {
          tower.damageTimerMs = 0;
          tower.graphicRaw!.filters = [];
        }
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
        if (hog.damageTimerMs > 0) {
          hog.damageTimerMs -= timeOfLastUpdate;
        } else {
          hog.damageTimerMs = 0;
          hog.graphicRaw!.filters = [];
        }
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

app.ticker.add(
  (t) => {
    if (errorTTL <= 0) {
      return;
    }
    errorTTL -= t.deltaMS;
    if (errorTTL <= 0) {
      gameSystem.updateSubStatusText("");
      return;
    }
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

app.ticker.add(
  (t) => {
    if (statusTTL <= 0) {
      return;
    }
    statusTTL -= t.deltaMS;
    if (statusTTL <= 0) {
      gameSystem.updateStatusText("");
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

if (DEBUG) {
  buildTower(player, Tower1, 0, 0);
  buildTower(player, Tower1, 1, 0);
  buildTower(player, Tower1, 0, 1);
  buildTower(player, Tower2, 0, 2);
  buildTower(player, Tower3, 0, 3);
  buildTower(player, Tower1, 0, 4);
  buildTower(player, Tower1, 5, 4);
  // buildTower(player, Tower1, 12, 4);
  // buildTower(player, Tower3, 0, 5);
  // buildTower(player, Tower3, 1, 5);
  // buildTower(player, Tower3, 0, 6);
  // buildTower(player, Tower3, 1, 6);

  buildTower(player, Tower3, 1, 1);
  buildTower(player, Tower3, 1, 4);
}

ticker.add(gameSystem.update, gameSystem, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last
// ticker.speed = 4;

let started = false;
const resume = () => {
  if (gameOver) {
    window.location.reload();
  }
  menu.hide();
  coupon.hide();
  bingoNight.hide();
  logStatus(`Level ${gameSystem.level} Wave ${gameSystem.wave} in Progress!`);
  started = true;
  menu.setPlayLabel("Resume");
  if (!gameOver) {
    ticker.start();
  }
};
const menu = new MenuScene(app, filter, {
  play: resume,
  credits: () => {
    menu.hide();
    credits.show();
  },
});
const credits = new CreditsScene(app, filter, {
  back: () => {
    credits.hide();
    menu.show();
  },
});
const coupon = new CouponScene(app, filter, {
  play: () => {
    coupon.reset();
    resume();
  },
  spin: () => {
    let selectedCoupon = pickCoupon(coupons);
    coupon.updateOutcome(selectedCoupon);
    selectedCoupon.apply(gameSystem);
    gameSystem.updateDiscountText();
  },
});
const bingoNight = new BingoNightScene(app, filter, {
  play: () => {
    bingoNight.reset();
    resume();
  },
  next: () => {
    let selectedCoupon = pickCoupon(coupons);
    bingoNight.updateOutcome(selectedCoupon);
    selectedCoupon.apply(gameSystem);
    gameSystem.updateDiscountText();
  },
});
app.stage.addChild(menu.view, credits.view, coupon.view, bingoNight.view);
menu.show();
// coupon.show();
// bingoNight.show();

window.addEventListener("keydown", (e) => {
  if (
    e.key !== "Escape" ||
    credits.view.visible ||
    coupon.view.visible ||
    bingoNight.view.visible
  ) {
    return;
  }
  if (menu.view.visible) {
    if (started) {
      resume();
    }
  } else {
    ticker.stop();
    menu.show();
  }
});

gameReady(app);
