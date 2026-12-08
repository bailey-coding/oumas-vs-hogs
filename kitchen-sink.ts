enum Species {
  Unknown,
  Human,
  Hog,
  ZombieHog,
  Slime,
}

class Entity {
    readonly species: Species = Species.Unknown;
    readonly killReward: Number = 0;
    readonly health: Number = 0;
    healthMax: Number = 0;
    healthValue: Number = 0;
    readonly speed: Number = 0;
    speedMax: Number = 0;
    speedValue: Number = 0;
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

class Enemy extends Entity {
    readonly species: Species = Species.Unknown;
    readonly killReward: Number = 100;
    healthMax: Number = 100;
    healthValue: Number = 100;
    readonly speed: Number = 150;
    readonly health: Number = 100;
    speedMax: Number = 150;
    speedValue: Number = 150;
}

class Hog extends Enemy {
    species = Species.Hog
}

class Hog2 extends Hog {
    speed = 200;
    health = 200;
}

class BossHog extends Hog {
    speed = 50;
    health = 2000;
}

class Player extends Entity {
    readonly species: Species = Species.Human;
    readonly killReward: Number = 0;
    readonly health: Number = 1;
    healthMax: Number = 1;
    healthValue: Number = 1;
    readonly speed: Number = 0;
    speedMax: Number = 0;
    speedValue: Number = 0;
    readonly money: Number = 800;
    moneydMax: Number = 800;
    moneyValue: Number = 800;

    constructor() {
        super()
    }

    toString() {
        return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}", "healthMax": "${this.healthMax}", "healthValue": "${this.healthValue}", "speedMax": "${this.speedMax}", "speedValue": "${this.speedValue}"})`;
    }
}