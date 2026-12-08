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

export class Tower1 extends Entity {
  readonly species: Species = Species.Tower;
  readonly killReward: number = 0;
  readonly health: number = 100;
  readonly speed: number = 0;
}
