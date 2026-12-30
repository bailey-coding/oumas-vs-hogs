import type { Texture } from "pixi.js";
import { Container, FillGradient, Graphics, Sprite, Text } from "pixi.js";

import { loadTextures } from "./assets";
import {
  colors,
  MAX_COLUMN,
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
} from "./constants";
import type { GameSystem } from "./entities/game-system";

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
    this.idleTextures = loadTextures().tinIdle2;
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
