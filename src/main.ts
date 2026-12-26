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
  TilingSprite,
  UPDATE_PRIORITY,
} from "pixi.js";

import { assets, greenGlowFilter } from "./assets.ts";
import { CartoonTextFilter } from "./CartoonTextFilter.ts";
import {
  DEBUG,
  MAX_COLUMN,
  MAX_ROW,
  MAX_WAVE,
  REWARD_GROWTH,
  SCROLL_CATS_EVERY_LEVEL,
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
  colors,
  powerUps,
} from "./constants.ts";
import type { Coupon, Enemy, PowerUp, Tower } from "./entities.ts";
import {
  GameSystem,
  Physics,
  Player,
  Projectile,
  Renderer,
  Tin,
  Tin2,
  Tower1,
  Tower2,
  Tower3,
  UI,
  Floaters,
  DAMAGE,
  REWARD,
  Tower4,
  pickWeighted,
} from "./entities.ts";
import { gameReady, initPlatform, setLoadingProgress } from "./platform.ts";
import {
  BingoNightScene,
  CouponScene,
  CreditsScene,
  MenuScene,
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
  x: TILE_WIDTH / 2,
});
const parentShape = new Graphics()
  .roundRect(0, 0, TILE_WIDTH * (MAX_COLUMN + 2), TILE_WIDTH * (MAX_ROW + 3))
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
const purchasable = [Tower1, Tower2, Tower3, Tower4, Tin, Tin2];
const purchasableShape: Graphics[] = [];
const purchasablePriceLabels: Text[] = [];
let selectedPurchase = Tower1;
let selectedShape: number = 0;
for (let i = 0; i < purchasable.length; i++) {
  const t = purchasable[i];
  let x = i * TILE_WIDTH + TILE_WIDTH * 0.05;
  let y = TILE_WIDTH * (MAX_ROW + 1.6) + TILE_WIDTH * 0.05;
  let shape = new Graphics()
    .roundRect(x, y, TILE_WIDTH * 0.9, TILE_WIDTH * 0.4, 16)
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
    x: x + TILE_WIDTH * 0.45,
    y: y + TILE_WIDTH * 0.05,
    anchor: { x: 0.5, y: 0 },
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
    x: x + TILE_WIDTH * 0.45,
    y: y + TILE_WIDTH * 0.2,
    anchor: { x: 0.5, y: 0 },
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
    purchasableShape[selectedShape].filters = [];
    selectedShape = i;
    purchasableShape[selectedShape].filters = [greenGlowFilter];
  });
  shopShapeContainer.addChild(shape);
}
// let selectedPowerUp: PowerUp;
for (let i = 0; i < powerUps.length; i++) {
  const t = powerUps[i];
  let x = i * TILE_WIDTH + TILE_WIDTH * 0.05;
  let y = TILE_WIDTH * (MAX_ROW + 1.6) + TILE_WIDTH * 0.55;
  let shape = new Graphics()
    .roundRect(x, y, TILE_WIDTH * 0.9, TILE_WIDTH * 0.4, 16)
    .fill({ color: colors.DARK_RED })
    .save()
    .stroke({ width: 4, color: colors.DARK_RED });
  shape.zIndex = 1;
  purchasableShape.push(shape);
  const text = new Text({
    text: t.label,
    style: {
      fontFamily: "Arial",
      fontSize: 14,
      fill: 0xffffff,
      padding: 0,
      fontWeight: "800",
    },
    x: x + TILE_WIDTH * 0.45,
    y: y + TILE_WIDTH * 0.05,
    anchor: { x: 0.5, y: 0 },
    zIndex: 2,
  });
  shopShapeContainer.addChild(text);
  const text2 = new Text({
    text: `0 uses`,
    style: {
      fontFamily: "Arial",
      fontSize: 14,
      fill: 0xffffff,
      padding: 0,
      fontWeight: "800",
    },
    x: x + TILE_WIDTH * 0.45,
    y: y + TILE_WIDTH * 0.2,
    anchor: { x: 0.5, y: 0 },
    zIndex: 2,
  });
  purchasablePriceLabels.push(text2);
  shopShapeContainer.addChild(text2);
  // if (i === 0) {
  //   selectedShape = i;
  //   shape.filters = [greenGlowFilter];
  // }
  shape.eventMode = "static";
  // shape.on("pointerdown", (_event) => {
  //   console.log(
  //     `Updating selected purchase from ${selectedPurchase.name} to ${t.label}`,
  //   );
  //   console.log(`Updating selected shape from ${selectedShape} to ${i}`);
  //   selectedPowerUp = t;
  //   purchasableShape[selectedShape].filters = [];
  //   selectedShape = i;
  //   purchasableShape[selectedShape].filters = [greenGlowFilter];
  // });
  shopShapeContainer.addChild(shape);
}
parentContainer.addChild(shopShapeContainer);
parentContainer.addChild(container);
const floaterLayer = new Container({
  x: container.x,
  y: container.y,
  eventMode: "none",
});
parentContainer.addChild(floaterLayer); // after container, so always above the hogs
const damageFloaters = new Floaters(floaterLayer, DAMAGE);
const rewardFloaters = new Floaters(floaterLayer, REWARD);
// app.stage.addChild(parentContainer);
const root = new Container();
root.addChild(parentContainer);
app.stage.addChild(root);

await Assets.load(assets, setLoadingProgress);
await Assets.load("./assets/Grandstander-ExtraBold.ttf");
await Assets.load("basic_tiles");

const ticker = new Ticker();
ticker.maxFPS = 30;

const filter = new CartoonTextFilter({
  thickness: 4,
});
const player = new Player({ x: -1, y: -1, money: 1000 });
const gameSystem = new GameSystem(container, parentContainer, filter, player);
const physics = new Physics(gameSystem);
const render = new Renderer(gameSystem);
const ui = new UI(gameSystem);

/** What a tower costs right now, after any discount, in whole Rand */
function priceOf(tower: typeof Tower) {
  return Math.round(tower.cost * (1 - gameSystem.discount));
}

function updateTowerPrices() {
  for (let i = 0; i < purchasable.length; i++) {
    purchasablePriceLabels[i].text = `R ${priceOf(purchasable[i])}`;
  }
}

const coupons: Coupon[] = [
  {
    label: "10% off",
    description: "10% discount on all cat purchases for one level",
    weight: 5,
    levels: 1,
    apply: (gameSystem) => {
      gameSystem.discount = 0.1;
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
  gameSystem.markHUDDirty();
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
  if (x >= MAX_COLUMN - 1 || y >= MAX_ROW || x < 0 || y < 0) {
    logError(`Tower out of bounds: ${x},${y}`);
    return;
  }
  const cost = priceOf(tower);
  if (
    gameSystem.towersPerRow[y] !== undefined &&
    gameSystem.towersPerRow[y][x] !== undefined
  ) {
    logError(`Tower already exists at position ${x}, ${y}`);
    return;
  }
  if (player.money - cost < 0) {
    logError(`Player can't afford tower. R ${cost} > R ${player.money}`);
    return;
  }
  const t = new tower({ x, y, cost });
  player.money -= cost;
  gameSystem.markHUDDirty();
  container.addChild(t.render());
  gameSystem.towersPerRow[y] = gameSystem.towersPerRow[y] || {};
  gameSystem.towersPerRow[y][x] = t;
  t.graphic!.eventMode = "static";
  t.graphic!.on("pointerover", (_event) => {
    t.xText!.visible = true;
  });
  t.graphic!.on("pointerout", (_event) => {
    t.xText!.visible = false;
  });
  t.xText!.eventMode = "static";
  t.xText!.on("pointerdown", (_event) => {
    delete gameSystem.towersPerRow[t.y][t.x];
    t.graphic?.destroy({ children: true, context: true });
    player.money += Math.floor(t.costValue / 2);
    gameSystem.markHUDDirty();
  });
}
let projectiles: Projectile[] = [];
let gameOver = false;
function setGameOver() {
  if (gameOver) {
    return;
  }
  gameOver = true;
  const reached = `level ${gameSystem.level}, wave ${gameSystem.wave}`;
  gameSystem.updateStatusText(`Game over on ${reached}!`);
  statusTTL = Infinity;
  menu.setSubtitle(`You reached ${reached}!`);
  menu.setPlayLabel("Play again?");
  ticker.stop();
  menu.show();
  console.table({
    level: gameSystem.level,
    wave: gameSystem.wave,
    hogsDefeated: gameSystem.hogsDefeated,
    moneyLeft: player.money,
    cats: Object.values(gameSystem.towersPerRow).flatMap((r) =>
      Object.values(r),
    ).length,
  });
}

function spawnProjectiles(t: Ticker) {
  for (const [yRaw, towers] of Object.entries(gameSystem.towersPerRow)) {
    const y = yRaw as unknown as number;
    for (const tower of Object.values(towers)) {
      const hasTarget = (gameSystem.hogsPerRow[y] || []).some(
        (hog) => hog.x >= tower.x,
      );
      const shots = tower.shotsDue(t.deltaMS, hasTarget);
      for (let s = 0; s < shots; s++) {
        const p = new Projectile({
          x: tower.x,
          y: tower.y,
          damage: tower.projectileDamage,
          size: tower.projectileSize,
        });
        container.addChild(p.render());
        projectiles.push(p);
      }
    }
  }
}

function showDamage(hog: Enemy) {
  if (hog.pendingDamage <= 0) {
    return;
  }
  damageFloaters.spawn(
    `-${hog.pendingDamage}`,
    hog.graphic!.x + TILE_WIDTH / 2,
    hog.graphic!.y + TILE_WIDTH / 4,
  );
  hog.pendingDamage = 0;
}

function onHogKilled(hog: Enemy) {
  showDamage(hog);
  const reward = Math.round(hog.killReward * gameSystem.growth(REWARD_GROWTH));
  player.money += reward;
  rewardFloaters.spawn(
    `+R${reward}`,
    hog.graphic!.x + TILE_WIDTH / 2,
    hog.graphic!.y + TILE_WIDTH / 4,
  );
  gameSystem.markHUDDirty();
  hog.graphic?.removeFromParent();
  hog.graphic?.destroy({ children: true, context: true });
  gameSystem.hogsPerRow[hog.y].splice(
    gameSystem.hogsPerRow[hog.y].indexOf(hog),
    1,
  );
  gameSystem.hogsDefeated += 1;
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
                gameSystem.towersPerRow[y][x].graphic!.removeFromParent();
                gameSystem.towersPerRow[y][x].graphic!.destroy({
                  children: true,
                  context: true,
                });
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
                gameSystem.towersPerRow[y][x - 2].graphic!.x -= 2 * TILE_WIDTH;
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
      logStatus(`Level ${gameSystem.level} Wave ${gameSystem.wave} Starting!`);
      gameSystem.timeToNextSpawn = 10_000;
      // gameSystem.timeToNextSpawn = Math.max(
      //   5_000,
      //   10_000 / gameSystem.growth(PACE_GROWTH),
      // );
      gameSystem.updateWaveText();
      gameSystem.updateHogsLeft();
      gameSystem.markHUDDirty();
    }
  }
}

let time2 = 0;
function moveHogs(t: Ticker) {
  time2 = t.deltaMS * 0.1;
  for (const [yRaw, hogs] of Object.entries(gameSystem.hogsPerRow)) {
    let y = yRaw as unknown as number;
    let newHogs = [];
    for (let i = 0; i < hogs.length; i++) {
      if (!hogs[i].graphic) {
        console.log(`Missing hog graphic: ${hogs[i]}`);
        continue;
      }
      const hog = hogs[i];
      hog.prevGraphicX = hog.graphic!.x;

      let blocked = false;
      for (const [towerXRaw, tower] of Object.entries(
        gameSystem.towersPerRow[hogs[i].y] || {},
      )) {
        const towerX = towerXRaw as unknown as number;
        if (hog.x >= tower.x && hog.x <= tower.x + 1) {
          blocked = true;
          hog.attackTimerMs -= t.deltaMS;
          while (hog.attackTimerMs <= 0 && tower.health > 0) {
            tower.takeDamage(hog.damage);
            hog.attackTimerMs += hog.attackCooldownMs;
          }
          if (tower.health <= 0) {
            tower.graphic?.destroy({ children: true, context: true });
            delete gameSystem.towersPerRow[hogs[i].y][towerX];
          }
          break;
        }
      }

      if (!blocked) {
        const prevX = hog.x;
        let nextX =
          prevX -
          (time2 * gameSystem.modifiers.hogSpeed * hog.speed) / TILE_WIDTH;
        // A big step (slow frame at 8x) can jump a whole tower. Stop at the
        // right edge of the first tower this step would pass.
        let wall: Tower | undefined;
        for (const tower of Object.values(
          gameSystem.towersPerRow[hog.y] || {},
        )) {
          if (
            prevX >= tower.x &&
            nextX <= tower.x + 1 &&
            (wall === undefined || tower.x > wall.x)
          ) {
            wall = tower;
          }
        }
        if (wall !== undefined) {
          nextX = wall.x + 1;
        }
        hog.x = nextX;
        hog.graphic!.x = X_OFFSET + nextX * TILE_WIDTH;
        hog.attackTimerMs = 0;
      }
      if (hogs[i].x < 0) {
        setGameOver();
      } else {
        newHogs.push(hogs[i]);
      }
    }
    gameSystem.hogsPerRow[y] = newHogs;
  }
}

let time = 0;
function moveProjectiles(t: Ticker) {
  time = t.deltaMS * 0.08;

  let newProjectiles = [];
  for (let i = 0; i < projectiles.length; i++) {
    const graphic = projectiles[i].graphic;
    const prevX = graphic.x;
    graphic.x += time * (TILE_WIDTH / 16);
    graphic.rotation += 0.01 * t.deltaMS;

    // The hog this ball reaches first: the leftmost one its path overlaps.
    // A hog's span includes this frame's step, so fast hogs can't slip past.
    let target: Enemy | undefined;
    for (const hog of gameSystem.hogsPerRow[projectiles[i].y] || []) {
      const left = hog.graphic!.x;
      const right = Math.max(left, hog.prevGraphicX) + hog.graphic!.width;
      if (
        graphic.x >= left &&
        prevX <= right &&
        (target === undefined || left < target.graphic!.x)
      ) {
        target = hog;
      }
    }
    if (target !== undefined) {
      target.takeDamage(projectiles[i].damage);
      target.pendingDamage += projectiles[i].damage;
      graphic.destroy();
      if (target.health <= 0) {
        onHogKilled(target);
      }
      continue;
    }

    if (projectiles[i].graphic.x >= X_OFFSET + (MAX_COLUMN + 1) * TILE_WIDTH) {
      projectiles[i].graphic.destroy();
    } else {
      newProjectiles.push(projectiles[i]);
    }
  }
  projectiles = newProjectiles;
}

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
const grassSheet = Texture.from("basic_tiles");
const grassTexture = new Texture({
  source: grassSheet.source,
  frame: new Rectangle(3 * 16, 16, 16, 16),
});
const leftBGShape = new TilingSprite({
  texture: grassTexture,
  scale: TILE_WIDTH / 16,
  x: 0,
  y: 0,
  width: 16,
  height: 16 * MAX_ROW,
});
leftBGShapeContainer.x = 0;
leftBGShapeContainer.y = Y_OFFSET;
leftBGShapeContainer.addChild(leftBGShape);
container.addChild(leftBGShapeContainer);
// const rightBGShapeContainer = new Container();
// const rightBGShape = new Graphics()
//   .roundRect(0, 0, TILE_WIDTH * 1, TILE_WIDTH * MAX_ROW, 8)
//   .fill("black");
// rightBGShapeContainer.x = X_OFFSET + MAX_COLUMN * TILE_WIDTH;
// rightBGShapeContainer.y = Y_OFFSET;
// rightBGShapeContainer.addChild(rightBGShape);
// rightBGShapeContainer.zIndex = 9;
// container.addChild(rightBGShapeContainer);
for (let i = 0; i < (MAX_COLUMN + 1) * MAX_ROW; i++) {
  const [x, y] = [i % (MAX_COLUMN + 1), Math.floor(i / (MAX_COLUMN + 1))];
  const shapeContainer = new Container();
  const grassSheet = Texture.from("basic_tiles");
  let frame = new Rectangle(0, 0, 16, 16);
  if (y % 2 === 0 && x % 2 === 1) {
    frame = new Rectangle(16, 64, 16, 16);
  } else if (y % 2 === 1 && x % 2 === 0) {
    frame = new Rectangle(0, 64, 16, 16);
  } else if (y % 2 === 1 && x % 2 === 1) {
    frame = new Rectangle(16, 0, 16, 16);
  }
  if (x >= MAX_COLUMN - 1) {
    frame = new Rectangle(0, 10 * 16, 16, 16);
    if (y % 2 === 1) {
      frame = new Rectangle(0, 11 * 16, 16, 16);
    }
  }
  const grassTexture = new Texture({
    source: grassSheet.source,
    frame,
  });
  const shape = new Sprite({
    texture: grassTexture,
    scale: TILE_WIDTH / 16,
  });
  shapeContainer.x = X_OFFSET + x * TILE_WIDTH;
  shapeContainer.y = Y_OFFSET + y * TILE_WIDTH;
  shapeContainer.addChild(shape);
  if (x == MAX_COLUMN) {
    const overlayFrame = new Rectangle(6 * 16, 12 * 16, 16, 16);
    const overlayTexture = new Texture({
      source: grassSheet.source,
      frame: overlayFrame,
    });
    const overlaySprite = new Sprite({
      texture: overlayTexture,
      scale: TILE_WIDTH / 16,
    });
    shapeContainer.addChild(overlaySprite);
  }
  shapeContainer.eventMode = "static";
  shapeContainer.on("pointerdown", (_event) => {
    console.log(`Clicked tile (${x}, ${y})`);
    buildTower(player, selectedPurchase, x, y);
  });
  container.addChild(shapeContainer);
}

let selectedSpeedButton: Graphics;
function selectSpeedButton(shape: Graphics) {
  selectedSpeedButton.filters = [];
  selectedSpeedButton = shape;
  shape.filters = [greenGlowFilter];
}
let buttonBeforePause: Graphics;
const speeds = [0, 0.5, 1, 2, 4, 8];
for (let index = 0; index < speeds.length; index++) {
  const shapeContainer = new Container();
  const speed = speeds[speeds.length - (1 + index)];
  const shape = new Graphics()
    .roundRect(
      X_OFFSET + (MAX_COLUMN + 1) * TILE_WIDTH - (TILE_WIDTH / 2) * (index + 1),
      Y_OFFSET + (MAX_ROW + 1) * TILE_WIDTH - TILE_WIDTH * (3 / 8),
      TILE_WIDTH * (7 / 16),
      TILE_WIDTH * (7 / 16),
      4,
    )
    .fill(colors.GREY);
  const text = new Text({
    x:
      X_OFFSET +
      (MAX_COLUMN + 1) * TILE_WIDTH -
      (TILE_WIDTH / 2) * (index + 1) +
      TILE_WIDTH * (7 / 32),
    y: Y_OFFSET + (MAX_ROW + 1) * TILE_WIDTH - TILE_WIDTH * (1 / 8),
    anchor: 0.5,
    text: `${speed === 0.5 ? "½" : speed}x`,
    style: {
      fontSize: 32,
      fill: "#eff1f5",
      fontWeight: "800",
    },
  });
  shape.zIndex = 7;
  text.zIndex = 8;
  shapeContainer.addChild(text);
  shapeContainer.addChild(shape);
  shapeContainer.x = shape.x;
  shapeContainer.y = shape.y;
  shapeContainer.eventMode = "static";
  if (speed === 1) {
    buttonBeforePause = shape;
    selectedSpeedButton = shape;
    selectSpeedButton(shape);
  }
  shapeContainer.on("pointerdown", (_event) => {
    if (gameOver) {
      return;
    }
    if (speed == 0) {
      if (ticker.started) {
        ticker.stop();
        selectSpeedButton(shape);
      } else {
        ticker.start();
        selectSpeedButton(buttonBeforePause);
      }
      return;
    }
    buttonBeforePause = shape;
    selectSpeedButton(shape);
    ticker.speed = speed;
    ticker.start();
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
          tower.graphicRaw!.tint = "#ffffff";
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
          hog.graphicRaw!.tint = "#ffffff";
        }
        if (hog.attackTimerMs > 0) {
          hog.graphicRaw!.texture =
            hog.attackTextures[
              (hog.attackTextures.indexOf(hog.graphicRaw!.texture) + 1) %
                hog.attackTextures.length
            ];
        } else {
          hog.graphicRaw!.texture =
            hog.walkTextures[
              (hog.walkTextures.indexOf(hog.graphicRaw!.texture) + 1) %
                hog.walkTextures.length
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
    errorTTL -= t.elapsedMS;
    if (errorTTL <= 0) {
      gameSystem.updateSubStatusText("");
      return;
    }
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

ticker.add(
  (t) => {
    if (statusTTL <= 0) {
      return;
    }
    statusTTL -= t.elapsedMS;
    if (statusTTL <= 0) {
      gameSystem.updateStatusText("");
      return;
    }
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

let damageFlushMs = 0;
ticker.add(
  (t) => {
    const ms = Math.min(t.elapsedMS, 100);
    damageFlushMs += ms;
    if (damageFlushMs >= 200) {
      damageFlushMs = 0;
      for (const hogs of Object.values(gameSystem.hogsPerRow)) {
        for (const hog of hogs) {
          showDamage(hog);
        }
      }
    }
    damageFloaters.update(ms);
    rewardFloaters.update(ms);
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

let HUDFlushMs = 0;
app.ticker.add(
  (t) => {
    HUDFlushMs += t.elapsedMS;
    if (HUDFlushMs >= 100) {
      HUDFlushMs = 0;
      gameSystem.flushHUD();
    }
  },
  undefined,
  UPDATE_PRIORITY.LOW,
);

gameSystem.updateLevelText();
gameSystem.updateWaveText();
gameSystem.markHUDDirty();
updateHogsLeft();

if (DEBUG) {
  buildTower(player, Tower1, 0, 0);
  buildTower(player, Tower1, 0, 1);
  buildTower(player, Tower1, 0, 2);
  buildTower(player, Tower1, 0, 3);
  buildTower(player, Tower1, 0, 4);
  buildTower(player, Tower1, 1, 0);
  buildTower(player, Tower1, 1, 1);
  buildTower(player, Tower1, 1, 2);
  buildTower(player, Tower1, 1, 3);
  buildTower(player, Tower1, 1, 4);
  // Old Debugging towers
  // buildTower(player, Tower1, 0, 0);
  // buildTower(player, Tower1, 1, 0);
  // buildTower(player, Tower1, 0, 1);
  // buildTower(player, Tower2, 0, 2);
  // buildTower(player, Tower3, 0, 3);
  // buildTower(player, Tower1, 0, 4);
  // buildTower(player, Tower1, 5, 4);
  // buildTower(player, Tower3, 1, 1);
  // buildTower(player, Tower3, 1, 4);
  // Relevant debugging towers, if we bump max columns + rows again
  // buildTower(player, Tower1, 12, 4);
  // buildTower(player, Tower3, 0, 5);
  // buildTower(player, Tower3, 1, 5);
  // buildTower(player, Tower3, 0, 6);
  // buildTower(player, Tower3, 1, 6);
}

ticker.add(
  (t: Ticker) => {
    gameSystem.update(t);
    spawnProjectiles(t);
    moveHogs(t);
    moveProjectiles(t);
  },
  gameSystem,
  UPDATE_PRIORITY.HIGH,
);
ticker.add(gameSystem.update, gameSystem, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(physics.update, physics, UPDATE_PRIORITY.HIGH); // runs first
ticker.add(render.update, render, UPDATE_PRIORITY.NORMAL); // runs second
ticker.add(ui.update, ui, UPDATE_PRIORITY.LOW); // runs last
// ticker.speed = 4;

let started = false;
const resume = () => {
  if (gameOver) {
    window.location.reload();
    return;
  }
  menu.hide();
  coupon.hide();
  bingoNight.hide();
  if (!started) {
    logStatus(`Level ${gameSystem.level} Wave ${gameSystem.wave} Starting!`);
  }
  started = true;
  menu.setPlayLabel("Resume");
  if (!gameOver) {
    ticker.start();
    selectSpeedButton(buttonBeforePause);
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
    updateTowerPrices();
  },
});
const bingoNight = new BingoNightScene(app, filter, {
  play: () => {
    bingoNight.reset();
    resume();
  },
  next: () => {
    // let selectedPowerUps = [];
    let selectedPowerUp = pickWeighted(powerUps) as PowerUp;
    bingoNight.updateOutcome(selectedPowerUp);
    gameSystem.powerups[selectedPowerUp.id]++;
    // selectedCoupon.apply(gameSystem);
    gameSystem.updateDiscountText();
    updateTowerPrices();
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

const BOARD_W = TILE_WIDTH * (MAX_COLUMN + 3);
const BOARD_H = TILE_WIDTH * (MAX_ROW + 3);

function fitBoard() {
  const { width, height } = app.screen;
  const fits = (s: number) => {
    return BOARD_W * s <= width && BOARD_H * s <= height;
  };
  let scale = Math.min(width / BOARD_W, height / BOARD_H);
  for (const s of [1, 0.75, 0.5]) {
    if (fits(s)) {
      scale = s;
      break;
    }
  }
  root.scale.set(scale);
  root.x = Math.round((width - BOARD_W * scale) / 2);
  root.y = Math.round((height - BOARD_H * scale) / 2);
}

fitBoard();
app.renderer.on("resize", fitBoard);

gameReady(app);
