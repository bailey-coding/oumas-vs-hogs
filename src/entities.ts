import type { Ticker } from "pixi.js";
import { Container, Graphics, Text } from "pixi.js";

import { colors, TILE_WIDTH } from "./constants";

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
    this.speed = opts.speed || this.speed;
    this.speedMax = this.speed;
    this.x = opts.x;
    this.y = opts.y;
  }

  toString() {
    // return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}", "healthMax": "${this.healthMax}", "speedMax": "${this.speedMax}"})`;
    return `${this.constructor.name}({"speed": "${this.speed}", "health": "${this.health}", "species": "${this.species}", "killReward": "${this.killReward}"})`;
  }
}

export class Enemy extends Entity {
  readonly species: Species = Species.Unknown;
  readonly killReward: number = 100;
  healthMax: number = 100;
  readonly speed: number = 150;
  health: number = 100;
  speedMax: number = 150;
  damage: number = 30;

  takeDamage(n: number) {
    this.health -= n;
    this.healthBar!.width =
      this.healthBarBackground!.width * (this.health / this.healthMax);
  }

  render() {
    const shapeContainer = new Container();
    const shape = new Graphics()
      .roundRect(-40, -40, 80, 80, 12)
      .fill(colors.MAROON);
    shapeContainer.x = this.x * TILE_WIDTH + Math.floor(Math.random() * 16);
    shapeContainer.y = this.y * TILE_WIDTH;
    shapeContainer.addChild(shape);
    this.graphic = shapeContainer;
    this.graphicRaw = shape;
    const healthBar = new Graphics()
      .roundRect(-shape.width / 2, shape.height / 2 - 12, shape.width, 8, 12)
      .fill(colors.GREEN);
    const healthBarBackground = new Graphics()
      .roundRect(-shape.width / 2, shape.height / 2 - 12, shape.width, 8, 12)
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
  money: number = 800;
  moneyMax: number = 800;

  constructor(opts: PlayerOpts) {
    opts = opts || {};
    super(opts);
    this.money = opts.money || this.money;
    this.moneyMax = this.money;
  }

  toString() {
    return `${this.constructor.name}(${JSON.stringify({ speed: "${this.speed}", health: "${this.health}", money: "${this.money}", species: "${this.species}", killReward: "${this.killReward}", healthMax: "${this.healthMax}", speedMax: "${this.speedMax}", moneyMax: "${this.moneyMax}" }, null, 0)})`;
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
  xText?: Text;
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
  takeDamage(n: number) {
    this.health -= n;
    this.healthBar!.width =
      this.healthBarBackground!.width * (this.health / this.healthMax);
  }
  render() {
    const shapeContainer = new Container();
    const shape = new Graphics()
      .roundRect(-TILE_WIDTH / 2, -TILE_WIDTH / 2, TILE_WIDTH, TILE_WIDTH, 12)
      .fill(colors.BLUE);
    shapeContainer.x = this.x * TILE_WIDTH;
    shapeContainer.y = this.y * TILE_WIDTH;
    shapeContainer.addChild(shape);
    const text = new Text({
      text: this.constructor.name,
      style: {
        fontFamily: "Arial",
        fontSize: 12,
        fill: 0xffffff,
        padding: 0,
        fontWeight: "800",
      },
      x: 0,
      y: 0,
      anchor: { x: 0.5, y: 0.5 },
    });
    shapeContainer.addChild(text);
    const xText = new Text({
      text: "X",
      style: {
        fontFamily: "Consolas",
        fontSize: 12,
        fill: colors.DARK_RED,
        padding: 0,
        fontWeight: "800",
      },
      x: TILE_WIDTH / 2 - 16,
      y: -TILE_WIDTH / 2 + 8,
    });
    this.xText = xText;
    shapeContainer.addChild(xText);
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
    shape.x = this.x * TILE_WIDTH;
    // shape.y = Math.floor(y / 16) * 80;
    shape.y = this.y * TILE_WIDTH;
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
  timeToNextSpawn: number;
  container: Container;
  hogsPerRow: { [k: number]: Hog[] } = {};
  level = 1;
  wave = 1;
  enemiesDefeated = 0;
  hogsDefeatedInLevel = 0;
  hogsDefeatedInWave = 0;
  hogsLeftInLevel = 0;
  hogsLeftInWave = 0;

  constructor(container: Container) {
    this.timeToNextSpawn = 5_000;
    this.container = container;
    this.hogsPerRow = {};
  }

  spawnHog(row: number) {
    const [x, y] = [16, row];
    // TODO: Randomise type of hog with probability
    const hog = new Hog({ x, y });
    this.container.addChild(hog.render());
    this.hogsPerRow[y] = this.hogsPerRow[y] || [];
    this.hogsPerRow[y].push(hog);
  }

  spawnHogs(n: number) {
    for (let i = 0; i < n; i++) {
      const row = Math.floor(Math.random() * 7);
      this.spawnHog(row);
    }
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
      this.spawnHogs(n);
      this.hogsLeftInLevel -= n;
      this.hogsLeftInWave -= n;
      this.timeToNextSpawn = 3_000;
    }
  }

  updateHogsLeft() {
    let totalHogsInLevel = Math.floor(30 * Math.pow(1.1, this.level - 1));
    if (this.wave == 1) {
      this.hogsLeftInLevel = totalHogsInLevel;
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.4 / 2.2));
    } else if (this.wave == 2) {
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.7 / 2.2));
    } else {
      this.hogsLeftInWave = totalHogsInLevel - this.hogsDefeatedInLevel;
    }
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
