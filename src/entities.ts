import { Container, Graphics } from "pixi.js";

import { colors } from "./constants";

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
  readonly health: number = 0;
  healthMax: number = 0;
  healthValue: number = 0;
  readonly speed: number = 0;
  speedMax: number = 0;
  speedValue: number = 0;
  graphic?: Container = undefined;
  graphicRaw?: Graphics = undefined;
  healthBar?: Graphics = undefined;
  healthBarBackground?: Graphics = undefined;
  x: number;
  y: number;
  constructor(opts: EntityOpts) {
    opts = opts || {};
    this.health = opts.health || this.health;
    this.healthMax = this.health;
    this.healthValue = this.health;
    this.speed = opts.speed || this.speed;
    this.speedMax = this.speed;
    this.speedValue = this.speed;
    this.x = opts.x;
    this.y = opts.y;
  }

  toString() {
    // return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}", "healthMax": "${this.healthMax}", "healthValue": "${this.healthValue}", "speedMax": "${this.speedMax}", "speedValue": "${this.speedValue}"})`;
    return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}"})`;
  }
}

export class Enemy extends Entity {
  readonly species: Species = Species.Unknown;
  readonly killReward: number = 100;
  healthMax: number = 100;
  healthValue: number = 100;
  readonly speed: number = 150;
  readonly health: number = 100;
  speedMax: number = 150;
  speedValue: number = 150;
  damage: number = 30;
}

export class Hog extends Enemy {
  species = Species.Hog;
}

export class Hog2 extends Hog {
  speed = 200;
  health = 200;
}

export class BossHog extends Hog {
  speed = 50;
  health = 2000;
}

interface PlayerOpts extends EntityOpts {
  money: number;
}

export class Player extends Entity {
  readonly species: Species = Species.Human;
  readonly killReward: number = 0;
  readonly health: number = 1;
  readonly speed: number = 0;
  readonly money: number = 800;
  moneyMax: number = 800;
  moneyValue: number = 800;

  constructor(opts: PlayerOpts) {
    opts = opts || {};
    super(opts);
    this.money = opts.money || this.money;
    this.moneyMax = this.money;
    this.moneyValue = this.money;
  }

  toString() {
    return `${this.constructor.name}(${JSON.stringify({ speed: "${this.speed}", health: "${this.health}", money: "${this.money}", species: "${this.species}", killReward: "${this.killReward}", healthMax: "${this.healthMax}", healthValue: "${this.healthValue}", speedMax: "${this.speedMax}", speedValue: "${this.speedValue}", moneyMax: "${this.moneyMax}", moneyValue: "${this.moneyValue}" }, null, 0)})`;
  }
}

interface TowerOpts extends EntityOpts {
  cost?: number;
  projectilesPerSecond?: number;
}

export class Tower extends Entity {
  readonly species: Species = Species.Tower;
  readonly killReward: number = 0;
  readonly speed: number = 0;
  readonly projectileDamage: number = 10;
  projectilesPerSecond: number = 0.5;
  projectileCooldownMs: number;
  projectileLastFired: number = 0;
  cost: number = 100;
  constructor(opts: TowerOpts) {
    opts = opts || {};
    opts.health = opts.health || 100;
    super(opts);
    this.projectilesPerSecond =
      opts.projectilesPerSecond || this.projectilesPerSecond;
    this.projectileCooldownMs = 1_000 / this.projectilesPerSecond;
    this.cost = opts.cost || this.cost;
    // console.log(
    //   `${this.constructor.name}: ${this.projectileCooldownMs} ${this.projectilesPerSecond} ${this.cost}`,
    // );
  }
  canFire(now: number) {
    if (now > this.projectileLastFired + this.projectileCooldownMs) {
      return true;
    }
    return false;
  }
  fire() {
    const now = Date.now();
    // console.log(
    //   `${now}, ${this.projectileLastFired}, ${this.projectileCooldownMs}`,
    // );
    if (this.canFire(now)) {
      this.projectileLastFired = now;
      return true;
    }
    return false;
  }
  render() {
    const shapeContainer = new Container();
    const shape = new Graphics()
      .roundRect(-40, -40, 80, 80, 12)
      .fill(colors.BLUE);
    shapeContainer.x = this.x * 80;
    shapeContainer.y = this.y * 80;
    shapeContainer.addChild(shape);
    this.graphic = shapeContainer;
    this.graphicRaw = shape;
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
    this.healthBar = healthBar;
    this.healthBarBackground = healthBarBackground;
    shape.zIndex = 0;
    healthBarBackground.zIndex = 1;
    healthBar.zIndex = 2;
    return shapeContainer;
  }
}

export class Tower1 extends Tower {
  constructor(opts: TowerOpts) {
    opts = opts || {};
    opts.projectilesPerSecond = opts.projectilesPerSecond || 0.5;
    opts.cost = opts.cost || 100;
    super(opts);
  }
}
export class Tower2 extends Tower {
  constructor(opts: TowerOpts) {
    opts = opts || {};
    opts.projectilesPerSecond = opts.projectilesPerSecond || 1;
    opts.cost = opts.cost || 200;
    super(opts);
  }
}
export class Tower3 extends Tower {
  constructor(opts: TowerOpts) {
    opts = opts || {};
    opts.projectilesPerSecond = opts.projectilesPerSecond || 2;
    opts.cost = opts.cost || 400;
    super(opts);
  }
}

interface ProjectileOpts {
  x: number;
  y: number;
  damage?: number;
}

export class Projectile {
  x: number;
  y: number;
  graphic: Graphics;
  damage: number = 10;
  constructor(opts: ProjectileOpts) {
    this.x = opts.x;
    this.y = opts.y;
    this.damage = opts.damage || 10;
    const shape = new Graphics().circle(0, 0, 16).fill(colors.PURPLE);
    shape.x = this.x * 80;
    // shape.y = Math.floor(y / 16) * 80;
    shape.y = this.y * 80;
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

export class GameSystem {
  update() {
    throw new Error("Method not implemented.");
  }
}

export class Physics {
  readonly gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  update() {
    throw new Error("Method not implemented.");
  }
}

export class Renderer {
  readonly gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  update() {
    throw new Error("Method not implemented.");
  }
}

export class UI {
  readonly gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  update() {
    throw new Error("Method not implemented.");
  }
}
