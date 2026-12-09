import type { Container, Graphics } from "pixi.js";

enum Species {
  Unknown,
  Human,
  Hog,
  ZombieHog,
  Slime,
  Tower,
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
  constructor() {
    this.healthMax = this.health;
    this.healthValue = this.health;
    this.speedMax = this.speed;
    this.speedValue = this.speed;
  }

  toString() {
    return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}", "healthMax": "${this.healthMax}", "healthValue": "${this.healthValue}", "speedMax": "${this.speedMax}", "speedValue": "${this.speedValue}"})`;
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
  x: number;
  y: number;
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

export class Player extends Entity {
  readonly species: Species = Species.Human;
  readonly killReward: number = 0;
  readonly health: number = 1;
  readonly speed: number = 0;
  readonly money: number = 800;
  moneyMax: number = 800;
  moneyValue: number = 800;

  constructor() {
    super();
    this.moneyMax = this.money;
    this.moneyValue = this.money;
  }

  toString() {
    return `${this.constructor.name}(${JSON.stringify({ speed: "${this.speed}", health: "${this.health}", money: "${this.money}", species: "${this.species}", killReward: "${this.killReward}", healthMax: "${this.healthMax}", healthValue: "${this.healthValue}", speedMax: "${this.speedMax}", speedValue: "${this.speedValue}", moneyMax: "${this.moneyMax}", moneyValue: "${this.moneyValue}" }, null, 0)})`;
  }
}

export class Tower extends Entity {
  readonly species: Species = Species.Tower;
  readonly killReward: number = 0;
  readonly health: number = 3;
  readonly speed: number = 0;
  projectilesPerSecond: number = 0.5;
  projectileCooldownMs: number;
  projectileLastFired: number = 0;
  constructor(projectilesPerSecond: number) {
    super();
    this.projectileCooldownMs =
      1_000 / (projectilesPerSecond || this.projectilesPerSecond);
    console.log(
      `${this.constructor.name}: ${this.projectileCooldownMs} ${this.projectilesPerSecond}`,
    );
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
}

export class Tower1 extends Tower {
  constructor(projectilesPerSecond = 0.5) {
    super(projectilesPerSecond);
  }
}
export class Tower2 extends Tower {
  constructor(projectilesPerSecond = 1) {
    super(projectilesPerSecond);
  }
}
export class Tower3 extends Tower {
  constructor(projectilesPerSecond = 2) {
    super(projectilesPerSecond);
  }
}

export class Projectile {
  x: number;
  y: number;
  graphic: Graphics;
  damage: number = 10;
  constructor(x: number, y: number, graphic: Graphics, damage: number = 10) {
    this.x = x;
    this.y = y;
    this.graphic = graphic;
    this.damage = damage;
  }

  toString() {
    return `${this.constructor.name}({x: ${this.x}, y: ${this.y}, ${this.damage}})`;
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
