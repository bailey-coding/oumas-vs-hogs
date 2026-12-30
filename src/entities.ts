import type { Filter, Texture, ColorSource, ContainerOptions } from "pixi.js";
import {
  BitmapText,
  Container,
  FillGradient,
  Graphics,
  Sprite,
  Text,
  Ticker,
} from "pixi.js";

import { loadFonts, loadTextures } from "./assets";
import {
  colors,
  HOG_COUNT_GROWTH,
  HOG_HEALTH_GROWTH,
  MAX_COLUMN,
  MAX_ROW,
  MAX_WAVE,
  PACE_GROWTH,
  powerUps,
  REWARD_GROWTH,
  SCROLL_CATS_EVERY_LEVEL,
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
} from "./constants";
import type {
  BingoNightScene,
  CouponScene,
  CreditsScene,
  MenuScene,
} from "./scenes";

export interface WeightedItem {
  weight: number;
  label: string;
  description: string;
}

export interface Coupon extends WeightedItem {
  levels: number;
  apply(game: GameSystem): void;
}

export function pickWeighted<T extends WeightedItem>(items: T[]) {
  let roll = Math.random() * items.reduce((sum, c) => sum + c.weight, 0);
  for (const i of items) {
    roll -= i.weight;
    if (roll < 0) {
      return i;
    }
  }
  return items[items.length - 1];
}

export interface HogSpawnProbability {
  h: typeof Enemy;
  weight: number;
}

export function pickHog(hogs: HogSpawnProbability[]) {
  let roll = Math.random() * hogs.reduce((sum, c) => sum + c.weight, 0);
  for (const c of hogs) {
    roll -= c.weight;
    if (roll < 0) {
      return c.h;
    }
  }
  return hogs[hogs.length - 1].h;
}

enum Species {
  Unknown,
  Human,
  Hog,
  ZombieHog,
  Slime,
  Tower,
}

interface EntityOpts {
  health?: number;
  speed?: number;
  x: number;
  y: number;
}

export class Entity {
  readonly species: Species = Species.Unknown;
  readonly killReward: number = 0;
  health: number = 0;
  healthMax: number = 0;
  readonly speed: number = 0;
  speedMax: number = 0;
  shapeContainer: Container;
  graphic?: Container = undefined;
  graphicRaw?: Sprite = undefined;
  healthBar?: Graphics = undefined;
  healthBarBackground?: Graphics = undefined;
  x: number;
  y: number;
  constructor(opts: EntityOpts) {
    opts = opts ?? {};
    this.health = opts.health ?? this.health;
    this.healthMax = this.health;
    this.speed = opts.speed ?? this.speed;
    this.speedMax = this.speed;
    this.x = opts.x;
    this.y = opts.y;
    this.shapeContainer = new Container();
  }

  toString() {
    return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}"})`;
  }
}

export class Enemy extends Entity {
  readonly species: Species = Species.Unknown;
  readonly killReward: number = 25;
  healthMax: number = 100;
  readonly speed: number = 1;
  health: number = 100;
  speedMax: number = 1;
  damage: number = 15;
  walkTextures: Texture[] = [];
  attackTextures: Texture[] = [];
  attackCooldownMs = 500;
  attackTimerMs = 0;
  damageTimerMs = 0;
  prevGraphicX = 0;
  pendingDamage = 0;
  powerUpDamageScale: number = 1;

  constructor(opts: EntityOpts) {
    super(opts);
    this.walkTextures = loadTextures().hogWalk;
    this.attackTextures = loadTextures().hogAttack;
  }

  takeDamage(n: number) {
    if (n !== 0) {
      this.damageTimerMs = 200;
      this.graphicRaw!.tint = "#ff6666";
    }
    this.health -= n;
    this.healthBar!.width =
      this.healthBarBackground!.width * (this.health / this.healthMax);
    this.pendingDamage += n;
  }

  render() {
    const shapeContainer = new Container();
    const shape = new Sprite({
      texture:
        this.walkTextures[Math.floor(Math.random() * this.walkTextures.length)],
      scale: TILE_WIDTH / 32,
    });
    shapeContainer.x =
      X_OFFSET +
      this.x * TILE_WIDTH +
      Math.floor((Math.random() * TILE_WIDTH) / 16);
    shapeContainer.y = Y_OFFSET + this.y * TILE_WIDTH;
    shapeContainer.addChild(shape);
    this.graphic = shapeContainer;
    this.graphicRaw = shape;
    this.prevGraphicX = shapeContainer.x;
    const healthBar = new Graphics()
      .roundRect(0, TILE_WIDTH - 12, TILE_WIDTH, 8, 12)
      .fill(colors.GREEN);
    const healthBarBackground = new Graphics()
      .roundRect(0, TILE_WIDTH - 12, TILE_WIDTH, 8, 12)
      .fill(colors.RED);
    shapeContainer.addChild(healthBar);
    shapeContainer.addChild(healthBarBackground);
    this.healthBar = healthBar;
    this.healthBarBackground = healthBarBackground;
    shape.zIndex = 0;
    healthBarBackground.zIndex = 1;
    healthBar.zIndex = 2;
    return shapeContainer;
  }
}

export class Hog extends Enemy {
  species = Species.Hog;
}

export class Hog2 extends Hog {
  speed = 3;
  health = 100;
}

export class Hog3 extends Hog {
  speed = 0.5;
  damage = 30;
  health = 200;
}

export class BossHog extends Hog {
  speed = 0.2;
  health = 2_000;
  killReward = 500;
  powerUpDamageScale = 0.2;
}

interface PlayerOpts extends EntityOpts {
  money: number;
}

export class Player extends Entity {
  readonly species: Species = Species.Human;
  readonly killReward: number = 0;
  readonly health: number = 1;
  readonly speed: number = 0;
  money: number = 800;
  moneyMax: number = 800;

  constructor(opts: PlayerOpts) {
    opts = opts ?? {};
    super(opts);
    this.money = opts.money ?? this.money;
    this.moneyMax = this.money;
  }

  toString() {
    const { speed, health, money, species, killReward } = this;
    const { healthMax, speedMax, moneyMax } = this;
    // A literal name: minifying renames classes, so constructor.name is "t"
    return `Player(${JSON.stringify({ speed, health, money, species, killReward, healthMax, speedMax, moneyMax })})`;
  }
}

interface TowerOpts extends EntityOpts {
  cost?: number;
  projectilesPerSecond?: number;
  projectileDamage?: number;
  projectileSize?: number;
}

export class Tower extends Entity {
  readonly species: Species = Species.Tower;
  readonly killReward: number = 0;
  readonly speed: number = 0;
  projectileDamage: number = 20;
  projectileSize: number = 16;
  projectilesPerSecond: number = 1;
  projectileCooldownMs: number;
  projectileTimerMs = 0;
  attackCooldownMs = 400;
  attackTimerMs = 0;
  damageTimerMs = 0;
  static cost: number = 100;
  costValue: number = 100;
  static displayName: string = "Tower";
  xText?: Text;
  idleTextures: Texture[] = [];
  attackTextures: Texture[] = [];
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.health = opts.health ?? 100;
    super(opts);
    this.projectilesPerSecond =
      opts.projectilesPerSecond ?? this.projectilesPerSecond;
    this.projectileCooldownMs = 1_000 / this.projectilesPerSecond;
    this.projectileDamage = opts.projectileDamage ?? this.projectileDamage;
    this.projectileSize = opts.projectileSize ?? this.projectileSize;
    this.attackCooldownMs = Math.min(
      this.attackCooldownMs,
      this.projectileCooldownMs,
    );
    this.attackTextures = loadTextures().catAttack;
    this.idleTextures = loadTextures().catIdle;
    this.costValue = opts.cost ?? (this.constructor as typeof Tower).cost;
  }
  shotsDue(deltaMs: number, hasTarget: boolean) {
    if (this.projectilesPerSecond === 0) {
      return 0;
    }
    this.projectileTimerMs -= deltaMs;
    if (!hasTarget) {
      this.projectileTimerMs = Math.max(this.projectileTimerMs, 0);
      return 0;
    }
    let shots = 0;
    while (this.projectileTimerMs <= 0) {
      this.projectileTimerMs += this.projectileCooldownMs;
      shots++;
    }
    if (shots > 0) {
      this.attackTimerMs = this.attackCooldownMs;
    }
    return shots;
  }
  takeDamage(n: number) {
    if (n !== 0) {
      this.damageTimerMs = 200;
      this.graphicRaw!.tint = "#ff6666";
    }
    this.health -= n;
    this.healthBar!.width =
      this.healthBarBackground!.width * (this.health / this.healthMax);
  }
  render(): Container {
    let shapeContainer = this.shapeContainer;
    const shape = new Sprite({
      texture:
        this.idleTextures[Math.floor(Math.random() * this.idleTextures.length)],
      scale: TILE_WIDTH / this.idleTextures[0].width,
    });
    shapeContainer.x = X_OFFSET + this.x * TILE_WIDTH;
    shapeContainer.y = Y_OFFSET + this.y * TILE_WIDTH;
    shapeContainer.addChild(shape);
    const text = new Text({
      text: (this.constructor as typeof Tower).displayName,
      style: {
        fontFamily: "Arial",
        fontSize: 24,
        fill: "#ffffff",
        padding: 0,
        fontWeight: "800",
      },
      x: TILE_WIDTH / 2,
      y: TILE_WIDTH * 0.2,
      anchor: { x: 0.5, y: 0.5 },
    });
    text.style.stroke = {
      color: "#000000",
      width: 3,
    };
    shapeContainer.addChild(text);
    const xText = new Text({
      text: "❌",
      style: {
        fontFamily: "Arial",
        fontSize: 24,
        fontWeight: "bold",
        dropShadow: true,
        fill: 0xff0000,
        padding: 0,
      },
      x: TILE_WIDTH * (3 / 4),
      y: TILE_WIDTH * (1 / 4),
      anchor: 0.5,
    });
    this.xText = xText;
    shapeContainer.addChild(xText);
    this.graphic = shapeContainer;
    this.graphicRaw = shape;
    const healthBar = new Graphics()
      .roundRect(0, TILE_WIDTH - 12, TILE_WIDTH, 8, 12)
      .fill(colors.GREEN);
    const healthBarBackground = new Graphics()
      .roundRect(0, TILE_WIDTH - 12, TILE_WIDTH, 8, 12)
      .fill(colors.RED);
    shapeContainer.addChild(healthBar);
    shapeContainer.addChild(healthBarBackground);
    this.healthBar = healthBar;
    this.healthBarBackground = healthBarBackground;
    shape.zIndex = 0;
    healthBarBackground.zIndex = 1;
    healthBar.zIndex = 2;
    this.xText!.visible = false;
    return shapeContainer;
  }
}

export class Tower1 extends Tower {
  static cost = 100;
  static displayName = "Cat Lvl. 1";
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.projectilesPerSecond = opts.projectilesPerSecond ?? 1;
    super(opts);
  }
}
export class Tower2 extends Tower {
  static cost = 300;
  static displayName = "Cat Lvl. 2";
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.health = opts.health ?? 200;
    opts.projectilesPerSecond = opts.projectilesPerSecond ?? 2;
    super(opts);
  }
}
export class Tower3 extends Tower {
  static cost = 700;
  static displayName = "Cat Lvl. 3";
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.health = opts.health ?? 400;
    opts.projectilesPerSecond = opts.projectilesPerSecond ?? 4;
    super(opts);
  }
}
export class Tower4 extends Tower {
  static cost = 3_000;
  static displayName = "Cat Lvl. 4";
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.health = opts.health ?? 800;
    opts.projectilesPerSecond = opts.projectilesPerSecond ?? 2;
    opts.projectileDamage = opts.projectileDamage ?? 80;
    opts.projectileSize = opts.projectileSize ?? 32;
    super(opts);
  }
}

export class Tin extends Tower {
  static cost = 200;
  static displayName = "Tin Lvl. 1";
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.health = opts.health ?? 1_000;
    opts.projectilesPerSecond = opts.projectilesPerSecond ?? 0;
    super(opts);
    this.idleTextures = loadTextures().tinIdle;
  }
}

export class Tin2 extends Tower {
  static cost = 500;
  static displayName = "Tin Lvl. 2";
  constructor(opts: TowerOpts) {
    opts = opts ?? {};
    opts.health = opts.health ?? 2_500;
    opts.projectilesPerSecond = opts.projectilesPerSecond ?? 0;
    super(opts);
    this.idleTextures = loadTextures().tinIdle;
  }
}

export const purchasable = [Tower1, Tower2, Tower3, Tower4, Tin, Tin2];

interface ProjectileOpts {
  x: number;
  y: number;
  damage: number;
  size: number;
}
const ProjectileGradient1 = new FillGradient({
  colorStops: [
    { offset: 0, color: "#ffffff" },
    { offset: 0.2, color: "#888888" },
    { offset: 0.25, color: "#888888" },
    { offset: 0.4, color: "#ffffff" },
    { offset: 0.6, color: "#ffffff" },
    { offset: 0.75, color: "#888888" },
    { offset: 0.8, color: "#888888" },
    { offset: 1, color: "#ffffff" },
  ],
});
const ProjectileGradient2 = new FillGradient({
  type: "radial",
  colorStops: [
    { offset: 0, color: "#888888" },
    // { offset: 0.2, color: "#888888" },
    { offset: 0.3, color: "#ffffff" },
    { offset: 0.75, color: "#ffffff" },
    // { offset: 0.8, color: "#888888" },
    { offset: 1, color: "#888888" },
  ],
});
const gradients = [ProjectileGradient1, ProjectileGradient2];

const tints = [
  "#ff0000",
  "#ff8800",
  "#ffff00",
  "#00ff00",
  "#0000ff",
  "#8888ff",
  "#ff00ff",
];

export class Projectile {
  x: number;
  y: number;
  damage: number;
  size: number;
  graphic: Graphics;
  constructor(opts: ProjectileOpts) {
    this.x = opts.x;
    this.y = opts.y;
    this.damage = opts.damage;
    this.size = opts.size;
    const shape = new Graphics()
      .circle(0, 0, this.size)
      .fill(gradients[Math.floor(Math.random() * gradients.length)]);
    shape.tint = tints[Math.floor(Math.random() * tints.length)];
    // if (this.size > 16) {
    //   shape.tint = "#9cf3f3";
    // }
    shape.x = X_OFFSET + this.x * TILE_WIDTH;
    shape.y = Y_OFFSET + this.y * TILE_WIDTH + TILE_WIDTH / 2;
    shape.zIndex = 10;
    this.graphic = shape;
  }

  toString() {
    return `${this.constructor.name}({x: ${this.x}, y: ${this.y}, ${this.damage}})`;
  }

  render(): Graphics {
    return this.graphic;
  }
}

interface GameModifiers {
  hogSpeed: number;
  hogFreezeMs: number;
}

export interface PowerUp extends WeightedItem {
  id: string;
  label: string;
  description: string;
  target: "none" | "row" | "column";
  use(gameSystem: GameSystem, tile: { x: number; y: number }): boolean;
}

export class GuardCat {
  readonly row: number;
  readonly sprite: Sprite;
  state: "asleep" | "running" | "gone" = "asleep";
  x = -1;

  constructor(row: number) {
    this.row = row;
    this.sprite = new Sprite({
      texture: loadTextures().catBox[0],
      scale: TILE_WIDTH / 32,
    });
    this.sprite.y = Y_OFFSET + row * TILE_WIDTH;
    this.reset();
  }

  reset() {
    this.state = "asleep";
    this.sprite.visible = true;
    this.moveTo(-1);
  }

  wake() {
    if (this.state === "asleep") {
      this.state = "running";
    }
    return this.state === "running";
  }

  moveTo(x: number) {
    this.x = x;
    this.sprite.x = X_OFFSET + x * TILE_WIDTH;
    if (x > MAX_COLUMN + 1) {
      this.state = "gone";
      this.sprite.visible = false;
    }
  }

  animate(hogs: Enemy[]) {
    const { catBox, catRun, catScan } = loadTextures();
    let frames = catBox;
    if (this.state === "running") {
      frames = catRun;
    } else if (hogs.some((hog) => hog.x < 3)) {
      frames = catScan;
    }
    const next = frames.indexOf(this.sprite.texture) + 1;
    this.sprite.texture = frames[next % frames.length];
  }
}

export class Effects extends Container {
  damageFloaters: Floaters;
  rewardFloaters: Floaters;
  damageFlushMs = 0;

  constructor(options?: ContainerOptions) {
    super(options);
    this.damageFloaters = new Floaters(this, DAMAGE);
    this.rewardFloaters = new Floaters(this, REWARD);
  }

  update(gameSystem: GameSystem, t: Ticker) {
    const ms = Math.min(t.elapsedMS, 100);
    this.damageFlushMs += ms;
    if (this.damageFlushMs >= 200) {
      this.damageFlushMs = 0;
      for (const hogs of Object.values(gameSystem.hogsPerRow)) {
        for (const hog of hogs) {
          gameSystem.effects.showDamage(hog);
        }
      }
    }
    gameSystem.effects.damageFloaters.update(ms);
    gameSystem.effects.rewardFloaters.update(ms);
  }

  showDamage(hog: Enemy) {
    if (hog.pendingDamage <= 0) {
      return;
    }
    this.damageFloaters.spawn(
      `-${hog.pendingDamage}`,
      hog.graphic!.x + TILE_WIDTH / 2,
      hog.graphic!.y + TILE_WIDTH / 4,
    );
    hog.pendingDamage = 0;
  }

  showReward(hog: Enemy, reward: number) {
    this.rewardFloaters.spawn(
      `+R${reward}`,
      hog.graphic!.x + TILE_WIDTH / 2,
      hog.graphic!.y + TILE_WIDTH / 4,
    );
  }

  drawBolt(hogs: Enemy[]) {
    const centre = (h: Enemy) => ({
      x: h.graphic!.x + TILE_WIDTH / 2,
      y: h.graphic!.y + TILE_WIDTH / 2,
    });
    const points = hogs.map(centre);
    points.unshift({ x: points[0].x, y: points[0].y - TILE_WIDTH * 3 });
    const jitter = () => (Math.random() - 0.5) * 24;
    const line = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      for (let s = 1; s < 6; s++) {
        line.push({
          x: a.x + ((b.x - a.x) * s) / 6 + jitter(),
          y: a.y + ((b.y - a.y) * s) / 6 + jitter(),
        });
      }
      line.push(b);
    }

    const g = new Graphics()
      .poly(line, false)
      .stroke({ width: 10, color: "#a0ffff", alpha: 0.5 })
      .poly(line, false)
      .stroke({ width: 4, color: "#ffffff" });
    this.addChild(g);
    let lifeMs = 400;
    const fade = (t: Ticker) => {
      lifeMs -= t.deltaMS;
      g.alpha = Math.max(lifeMs / 300, 0);
      if (lifeMs <= 0) {
        Ticker.shared.remove(fade);
        g.destroy();
      }
    };
    Ticker.shared.add(fade);
  }
}

export class HUD extends Container {
  statusText: Text;
  moneyText: Text;
  levelText: Text;
  waveText: Text;
  subStatusText: Text;
  discountText: Text;
  totalText: Text;
  leftText: Text;
  leftInWaveText: Text;
  errorTTL = 0;
  statusTTL = 0;

  constructor(
    parentContainerHeight: number,
    parentContainerWidth: number,
    filter: Filter,
    options?: ContainerOptions,
  ) {
    super(options);
    this.statusText = new Text({
      text: "",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 36,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: parentContainerWidth / 2,
      y: TILE_WIDTH / 2,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.subStatusText = new Text({
      text: "",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 24,
        fill: "#d21c1c",
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: parentContainerWidth / 2,
      y: TILE_WIDTH * 1.25,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.moneyText = new Text({
      text: "Money: R 0",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: parentContainerWidth / 12,
      y: TILE_WIDTH,
      anchor: { x: 0, y: 0.5 },
    });
    this.levelText = new Text({
      text: "Level: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 3,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.waveText = new Text({
      text: "Wave: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 4,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.discountText = new Text({
      text: "No discount",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 36,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: X_OFFSET + (parentContainerWidth / 12) * 8,
      y: (parentContainerHeight / 12) * 10.3,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.totalText = new Text({
      text: "Total: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 6.5,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.leftText = new Text({
      text: "Hogs left in Level: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 9.5,
      y: TILE_WIDTH,
      anchor: { x: 1, y: 0.5 },
    });
    this.leftInWaveText = new Text({
      text: "Hogs left: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 11.5,
      y: TILE_WIDTH,
      anchor: { x: 1, y: 0.5 },
    });
    this.addChild(this.statusText);
    this.addChild(this.moneyText);
    this.addChild(this.levelText);
    this.addChild(this.waveText);
    this.addChild(this.subStatusText);
    this.addChild(this.totalText);
    this.addChild(this.leftText);
    this.addChild(this.leftInWaveText);
    this.addChild(this.discountText);
  }
  update(t: Ticker) {
    this.updateErrorTTL(t);
    this.updateStatusTTL(t);
  }
  updateErrorTTL(t: Ticker) {
    if (this.errorTTL <= 0) {
      return;
    }
    this.errorTTL -= t.elapsedMS;
    if (this.errorTTL <= 0) {
      this.updateSubStatusText("");
      return;
    }
  }
  updateStatusTTL(t: Ticker) {
    if (this.statusTTL <= 0) {
      return;
    }
    this.statusTTL -= t.elapsedMS;
    if (this.statusTTL <= 0) {
      this.updateStatusText("");
      return;
    }
  }
  updateStatusText(text: string, ttl?: number) {
    this.statusText.text = text;
    if (ttl !== undefined) {
      this.statusTTL = ttl;
    }
  }
  updateSubStatusText(text: string) {
    this.subStatusText.text = text;
  }
  updateMoneyText(money: number) {
    this.moneyText.text = `Money: R ${money}`;
  }
  updateTotalText(hogsDefeated: number) {
    this.totalText.text = `Total: ${hogsDefeated}`;
  }
  updateWaveText(wave: number) {
    this.waveText.text = `Wave: ${wave}`;
  }
  updateLevelText(level: number) {
    this.levelText.text = `Level: ${level}`;
  }
  updateLeftText(left: number) {
    this.leftText.text = `Hogs left in level: ${left}`;
  }
  updateLeftInWaveText(left: number) {
    this.leftInWaveText.text = `Hogs left: ${left}`;
  }
  updateDiscountText(discount: number) {
    const percent = Math.round(discount * 100);
    if (percent === 0) {
      this.discountText.text = `No discount`;
    } else {
      this.discountText.text = `Discount: ${percent}% off`;
    }
  }
  logError(text: string) {
    console.log(text);
    this.updateSubStatusText(text);
    this.errorTTL = 5_000;
  }

  logStatus(text: string) {
    console.log(text);
    this.updateStatusText(text);
    this.statusTTL = 5_000;
  }
}

export class LevelFlow {}

export class Spawner {}

export class Board {}

export class GameState {}

export class GameSystem {
  player: Player;
  powerups: Record<string, number>;
  timeToNextSpawn: number;
  container: Container;
  parentContainer: Container;
  filter: Filter;
  hogsPerRow: { [k: number]: Hog[] } = {};
  level = 1;
  wave = 1;
  hogsDefeated = 0;
  hogsLeftInLevel = 0;
  hogsLeftInWave = 0;
  discount: number = 0;
  towersPerRow: { [k: number]: { [k: number]: Tower } } = {};
  modifiers: GameModifiers = {
    hogSpeed: 1,
    hogFreezeMs: 0,
  };
  HUDDirty = false;
  effects: Effects;
  hud: HUD;
  ticker: Ticker;
  menu: MenuScene;
  credits: CreditsScene;
  coupon: CouponScene;
  bingoNight: BingoNightScene;
  purchasablePriceLabels: Text[];
  powerUpLabels: Text[];
  guardCats: GuardCat[] = [];
  cheats = false;
  gameOver = false;

  constructor(
    container: Container,
    parentContainer: Container,
    filter: Filter,
    player: Player,
    ticker: Ticker,
    menu: MenuScene,
    credits: CreditsScene,
    coupon: CouponScene,
    bingoNight: BingoNightScene,
    purchasablePriceLabels: Text[],
    powerUpLabels: Text[],
  ) {
    this.timeToNextSpawn = 5_000;
    this.container = container;
    this.hogsPerRow = {};
    this.parentContainer = parentContainer;
    this.effects = new Effects({
      x: container.x,
      y: container.y,
      eventMode: "none",
    });
    this.parentContainer.addChild(this.effects);
    this.hud = new HUD(parentContainer.height, parentContainer.width, filter);
    this.filter = filter;
    this.player = player;
    this.ticker = ticker;
    this.menu = menu;
    this.credits = credits;
    this.coupon = coupon;
    this.bingoNight = bingoNight;
    this.purchasablePriceLabels = purchasablePriceLabels;
    this.powerUpLabels = powerUpLabels;
    this.powerups = {};
  }

  growth(rate: number) {
    return Math.pow(rate, this.level - 1);
  }

  spawnHog(row: number, h?: typeof Enemy) {
    const [x, y] = [MAX_COLUMN, row];
    if (h === undefined) {
      let spawnProbabilities = [
        { h: Hog, weight: 6 },
        { h: Hog2, weight: 2 },
        { h: Hog3, weight: 2 },
      ];
      h = pickHog(spawnProbabilities);
    }
    const hog = new h({ x, y });
    hog.health = Math.floor(hog.health * this.growth(HOG_HEALTH_GROWTH));
    hog.healthMax = hog.health;
    this.container.addChild(hog.render());
    this.hogsPerRow[y] = this.hogsPerRow[y] ?? [];
    this.hogsPerRow[y].push(hog);
  }

  randomRow() {
    return Math.floor(Math.random() * MAX_ROW);
  }

  spawnHogs(n: number) {
    for (let i = 0; i < n; i++) {
      this.spawnHog(this.randomRow());
    }
  }

  markHUDDirty() {
    this.HUDDirty = true;
  }

  buildTower(tower: typeof Tower, x: number, y: number) {
    if (this.gameOver) {
      return;
    }
    if (x >= MAX_COLUMN - 1 || y >= MAX_ROW || x < 0 || y < 0) {
      this.hud.logError(`Tower out of bounds: ${x},${y}`);
      return;
    }
    const cost = this.priceOf(tower);
    if (
      this.towersPerRow[y] !== undefined &&
      this.towersPerRow[y][x] !== undefined
    ) {
      this.hud.logError(`Tower already exists at position ${x}, ${y}`);
      return;
    }
    if (this.player.money - cost < 0) {
      this.hud.logError(
        `Player can't afford tower. R ${cost} > R ${this.player.money}`,
      );
      return;
    }
    const t = new tower({ x, y, cost });
    this.player.money -= cost;
    this.markHUDDirty();
    this.container.addChild(t.render());
    this.towersPerRow[y] = this.towersPerRow[y] || {};
    this.towersPerRow[y][x] = t;
    t.graphic!.eventMode = "static";
    t.graphic!.on("pointerover", (_event) => {
      t.xText!.visible = true;
    });
    t.graphic!.on("pointerout", (_event) => {
      t.xText!.visible = false;
    });
    t.xText!.eventMode = "static";
    t.xText!.on("pointerdown", (_event) => {
      delete this.towersPerRow[t.y][t.x];
      t.graphic?.destroy({ children: true, context: true });
      this.player.money += Math.floor(t.costValue / 2);
      this.markHUDDirty();
    });
  }

  flushHUD() {
    if (!this.HUDDirty) {
      return;
    }
    this.updateMoneyText();
    this.updateTotalText();
    this.updateLeftText();
    this.updateLeftInWaveText();
    this.HUDDirty = false;
  }

  update(ticker: Ticker) {
    this.timeToNextSpawn -= ticker.deltaMS;
    if (this.timeToNextSpawn <= 0 && this.hogsLeftInWave > 0) {
      const roll = Math.floor(Math.random() * 6 + 1);
      let n = 1;
      switch (roll) {
        case 6:
          n = 3;
          break;
        case 5:
          n = 2;
          break;
        case 4:
        case 3:
        case 2:
        case 1:
          n = 1;
          break;
        default:
          throw new Error(`Unexpected number: ${roll}`);
      }
      n = Math.min(n, this.hogsLeftInWave);
      if (n == this.hogsLeftInLevel) {
        this.spawnHogs(n - 1);
        this.spawnHog(this.randomRow(), BossHog);
      } else {
        this.spawnHogs(n);
      }
      this.hogsLeftInLevel -= n;
      this.hogsLeftInWave -= n;
      this.timeToNextSpawn = Math.max(1_000, 3_000 / this.growth(PACE_GROWTH));
      this.updateLeftText();
      this.updateLeftInWaveText();
    }
  }

  refillGuardCats() {
    const gone = this.guardCats.filter((cat) => cat.state === "gone");
    for (const cat of gone) {
      cat.reset();
    }
    return gone.length > 0;
  }

  healAllCats(): boolean {
    let healed = 0;
    for (const towers of Object.values(this.towersPerRow)) {
      for (const t of Object.values(towers)) {
        healed += t.healthMax - t.health;
        t.health = t.healthMax;
        t.takeDamage(0);
      }
    }
    return healed > 0;
  }

  reset() {
    this.discount = 0;
    this.modifiers.hogSpeed = 1;
    this.modifiers.hogFreezeMs = 0;
    this.updateDiscountText();
  }

  updateHogsLeft() {
    let totalHogsInLevel = Math.floor(30 * this.growth(HOG_COUNT_GROWTH));
    if (this.wave == 1) {
      this.hogsLeftInLevel = totalHogsInLevel;
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.4 / 2.2));
    } else if (this.wave == 2) {
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.7 / 2.2));
    } else {
      this.hogsLeftInWave = this.hogsLeftInLevel;
    }
  }

  hogsAlive() {
    return Object.values(this.hogsPerRow).reduce((n, row) => n + row.length, 0);
  }

  doDamage(target: Enemy, damage: number) {
    target.takeDamage(damage);
    if (target.health <= 0) {
      this.onHogKilled(target);
    }
  }

  doShareDamage(hogs: Enemy[], share: number) {
    const targets = [...hogs];
    for (const hog of targets) {
      const damage = hog.healthMax * share * hog.powerUpDamageScale;
      this.doDamage(hog, Math.round(damage));
    }
    return targets.length > 0;
  }

  priceOf(tower: typeof Tower) {
    return Math.round(tower.cost * (1 - this.discount));
  }

  updateTowerPrices() {
    for (let i = 0; i < purchasable.length; i++) {
      this.purchasablePriceLabels[i].text = `R ${this.priceOf(purchasable[i])}`;
    }
  }

  updatePowerUpTotals() {
    for (let i = 0; i < powerUps.length; i++) {
      let count = this.powerups[powerUps[i].id] ?? 0;
      this.powerUpLabels[i].text = `${count} use${count == 1 ? "" : "s"}`;
    }
  }

  onHogKilled(hog: Enemy) {
    this.effects.showDamage(hog);
    const reward = Math.round(hog.killReward * this.growth(REWARD_GROWTH));
    this.player.money += reward;
    this.effects.showReward(hog, reward);
    this.markHUDDirty();
    hog.graphic?.removeFromParent();
    hog.graphic?.destroy({ children: true, context: true });
    this.hogsPerRow[hog.y].splice(this.hogsPerRow[hog.y].indexOf(hog), 1);
    this.hogsDefeated += 1;
    if (this.hogsLeftInWave <= 0) {
      let hogsAlive = false;
      for (const [_y, hogs] of Object.entries(this.hogsPerRow)) {
        if (hogs.length !== 0) {
          hogsAlive = true;
          break;
        }
      }
      if (!hogsAlive) {
        this.wave += 1;
        if (this.wave > MAX_WAVE) {
          this.wave = 1;
          this.level += 1;
          if (SCROLL_CATS_EVERY_LEVEL) {
            for (let y = 0; y < MAX_ROW; y++) {
              for (let x = 0; x < 2; x++) {
                if (
                  this.towersPerRow[y] !== undefined &&
                  this.towersPerRow[y][x] !== undefined
                ) {
                  this.towersPerRow[y][x].graphic!.removeFromParent();
                  this.towersPerRow[y][x].graphic!.destroy({
                    children: true,
                    context: true,
                  });
                  delete this.towersPerRow[y][x];
                }
              }
            }
            for (let y = 0; y < MAX_ROW; y++) {
              for (let x = 2; x < MAX_COLUMN; x++) {
                if (
                  this.towersPerRow[y] !== undefined &&
                  this.towersPerRow[y][x] !== undefined
                ) {
                  this.towersPerRow[y][x - 2] = this.towersPerRow[y][x];
                  delete this.towersPerRow[y][x];
                  this.towersPerRow[y][x - 2].x -= 2;
                  this.towersPerRow[y][x - 2].graphic!.x -= 2 * TILE_WIDTH;
                }
              }
            }
          }
          this.updateLevelText();
          this.ticker.stop();
          this.reset();
          this.updateTowerPrices();
          if (this.level % 3 == 0) {
            this.bingoNight.show();
          } else {
            this.coupon.show();
          }
        }
        this.hud.logStatus(`Level ${this.level} Wave ${this.wave} Starting!`);
        this.timeToNextSpawn = 10_000;
        this.updateWaveText();
        this.updateHogsLeft();
        this.markHUDDirty();
      }
    }
  }
  updateMoneyText() {
    this.hud.updateMoneyText(this.player.money);
  }
  updateTotalText() {
    this.hud.updateTotalText(this.hogsDefeated);
  }
  updateWaveText() {
    this.hud.updateWaveText(this.wave);
  }
  updateLevelText() {
    this.hud.updateLevelText(this.level);
  }
  updateLeftText() {
    this.hud.updateLeftText(this.hogsLeftInLevel + this.hogsAlive());
  }
  updateLeftInWaveText() {
    this.hud.updateLeftInWaveText(this.hogsLeftInWave + this.hogsAlive());
  }
  updateDiscountText() {
    this.hud.updateDiscountText(this.discount);
  }
}

export class Physics {
  readonly gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  update() {}
}

export class Renderer {
  readonly gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  update() {}
}

export class UI {
  readonly gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  update() {}
}

const DAMAGE_DRIFT: [number, number][] = [
  [-0.32, -0.16],
  [0.32, -0.16],
  [-0.48, -0.16],
  [0.48, -0.16],
  [-0.16, -0.16],
  [0.16, -0.16],
];

export interface FloaterKind {
  font: string; // the outline font is font + "Outline"
  fontSize: number;
  fill: ColorSource;
  outline: ColorSource;
  lifeMs: number;
  velocity(): [number, number]; // px per ms
}

// The old 50 ms steps converted to px per ms: the same paths, but smooth
export const DAMAGE: FloaterKind = {
  font: "Damage",
  fontSize: 28,
  fill: "#f00505",
  outline: "#eff1f5",
  lifeMs: 500,
  velocity: () => DAMAGE_DRIFT[Math.floor(Math.random() * DAMAGE_DRIFT.length)],
};

export const REWARD: FloaterKind = {
  font: "Reward",
  fontSize: 40,
  fill: "#14ff10",
  outline: "#000000",
  lifeMs: 1250,
  velocity: () => [0.04, -0.16],
};

export class FloatingText extends Container {
  outlineText: BitmapText;
  fillText: BitmapText;
  vx: number = 0;
  vy: number = 0;
  kind: FloaterKind;
  ageMs: number = 0;

  constructor(kind: FloaterKind) {
    super();
    loadFonts();
    this.outlineText = new BitmapText({
      text: "",
      style: {
        fontFamily: `${kind.font}Outline`,
        fontSize: kind.fontSize,
      },
      anchor: 0.5,
      tint: kind.outline,
    });
    this.fillText = new BitmapText({
      text: "",
      style: {
        fontFamily: kind.font,
        fontSize: kind.fontSize,
      },
      anchor: 0.5,
      tint: kind.fill,
    });
    this.addChild(this.outlineText, this.fillText);
    this.kind = kind;
  }
  start(text: string, x: number, y: number) {
    this.outlineText.text = text;
    this.fillText.text = text;
    this.position.set(x, y);
    [this.vx, this.vy] = this.kind.velocity();
    this.ageMs = 0;
    this.alpha = 1;
    this.visible = true;
  }
  step(ms: number) {
    this.ageMs += ms;
    if (this.ageMs >= this.kind.lifeMs) {
      return false;
    }
    this.x += this.vx * ms;
    this.y += this.vy * ms;
    this.alpha = Math.pow(0.9, this.ageMs / 50);
    return true;
  }
}

export class Floaters {
  private readonly active: FloatingText[] = [];
  private readonly free: FloatingText[] = [];
  private readonly layer: Container;
  private readonly kind: FloaterKind;
  constructor(layer: Container, kind: FloaterKind) {
    this.layer = layer;
    this.kind = kind;
  }
  spawn(text: string, x: number, y: number) {
    let f = this.free.pop();
    if (f === undefined) {
      f = new FloatingText(this.kind);
      this.layer.addChild(f);
    }
    f.start(text, x, y);
    this.active.push(f);
  }
  update(ms: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const f = this.active[i];
      if (f.step(ms)) {
        continue;
      }
      f.visible = false;
      this.free.push(f);
      this.active[i] = this.active[this.active.length - 1];
      this.active.pop();
    }
  }
}
