import type { Ticker, Filter } from "pixi.js";
import { Container, Graphics, Rectangle, Sprite, Text, Texture } from "pixi.js";

import {
  colors,
  MAX_COLUMN,
  MAX_ROW,
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
} from "./constants";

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
    opts = opts || {};
    this.health = opts.health || this.health;
    this.healthMax = this.health;
    this.speed = opts.speed || this.speed;
    this.speedMax = this.speed;
    this.x = opts.x;
    this.y = opts.y;
    this.shapeContainer = new Container();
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
  idleTextures: Texture[] = [];
  attackTextures: Texture[] = [];

  constructor(opts: EntityOpts) {
    super(opts);
    const sheet = Texture.from("hog");
    const xOffset = 12;
    const yOffset = 24;
    this.idleTextures = [];
    for (let i = 0; i < 4; i++) {
      const texture = new Texture({
        source: sheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      this.idleTextures.push(texture);
    }
    const attackSheet = Texture.from("hog_attack");
    for (let i = 0; i < 5; i++) {
      const texture = new Texture({
        source: attackSheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      this.attackTextures.push(texture);
    }
  }

  takeDamage(n: number) {
    this.health -= n;
    this.healthBar!.width =
      this.healthBarBackground!.width * (this.health / this.healthMax);
  }

  render() {
    const shapeContainer = new Container();
    const shape = new Sprite({
      texture:
        this.idleTextures[Math.floor(Math.random() * this.idleTextures.length)],
      scale: TILE_WIDTH / 32,
    });
    // const shape = new Graphics()
    //   .roundRect(0, 0, TILE_WIDTH, TILE_WIDTH, 12)
    //   .fill(colors.MAROON);
    shapeContainer.x =
      X_OFFSET +
      this.x * TILE_WIDTH +
      Math.floor((Math.random() * TILE_WIDTH) / 16);
    shapeContainer.y = Y_OFFSET + this.y * TILE_WIDTH;
    shapeContainer.addChild(shape);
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
    return shapeContainer;
  }
}

export class Hog extends Enemy {
  species = Species.Hog;
  attackCooldownMs = 1000;
  attackTimerMs = 0;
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
  projectileTimerMs = 0;
  attackCooldownMs = 800;
  attackTimerMs = 0;
  cost: number = 100;
  xText?: Text;
  idleTextures: Texture[] = [];
  attackTextures: Texture[] = [];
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
    const catSheet = Texture.from("cat");
    this.idleTextures = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 6, 32, 32),
      });
      this.idleTextures.push(catTexture);
    }
    for (let i = 0; i < 5; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 15, 32, 32),
      });
      this.attackTextures.push(catTexture);
    }
  }
  canFire() {
    if (this.projectileTimerMs < 0) {
      return true;
    }
    return false;
  }
  fire() {
    if (this.canFire()) {
      this.projectileTimerMs = this.projectileCooldownMs;
      this.attackTimerMs = this.attackCooldownMs;
      return true;
    }
    return false;
  }
  takeDamage(n: number) {
    this.health -= n;
    this.healthBar!.width =
      this.healthBarBackground!.width * (this.health / this.healthMax);
  }
  render(): Container {
    let shapeContainer = this.shapeContainer;
    const shape = new Sprite({
      texture:
        this.idleTextures[Math.floor(Math.random() * this.idleTextures.length)],
      scale: TILE_WIDTH / 32,
    });
    shapeContainer.x = X_OFFSET + this.x * TILE_WIDTH;
    shapeContainer.y = Y_OFFSET + this.y * TILE_WIDTH;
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
      x: TILE_WIDTH / 2,
      y: TILE_WIDTH / 2,
      anchor: { x: 0.5, y: 0.5 },
    });
    shapeContainer.addChild(text);
    const xText = new Text({
      text: "X",
      style: {
        fontFamily: "Arial",
        fontSize: 16,
        fontWeight: "bold",
        dropShadow: true,
        fill: 0xff0000,
        padding: 0,
      },
      x: TILE_WIDTH - 16,
      y: 4,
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
    shape.x = X_OFFSET + this.x * TILE_WIDTH;
    // shape.y = Math.floor(y / 16) * 80;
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

export class GameSystem {
  player: Player;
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
  statusText: Text;
  moneyText: Text;
  levelText: Text;
  waveText: Text;
  totalText: Text;
  leftText: Text;
  leftInWaveText: Text;

  constructor(
    container: Container,
    parentContainer: Container,
    filter: Filter,
    player: Player,
  ) {
    this.timeToNextSpawn = 5_000;
    this.container = container;
    this.hogsPerRow = {};
    this.parentContainer = parentContainer;
    this.filter = filter;
    this.player = player;
    this.statusText = new Text({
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

    this.moneyText = new Text({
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
    this.levelText = new Text({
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
    this.waveText = new Text({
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
    this.totalText = new Text({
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
    this.leftText = new Text({
      text: "Hogs left in Level: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 18,
        fill: 0xffffff,
        padding: 0,
        filters: [this.filter],
        fontWeight: "800",
      },
      x: (this.parentContainer.width / 10) * 6,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });

    this.leftInWaveText = new Text({
      text: "Hogs left: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 18,
        fill: 0xffffff,
        padding: 0,
        filters: [this.filter],
        fontWeight: "800",
      },
      x: (this.parentContainer.width / 10) * 8,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
  }

  spawnHog(row: number) {
    const [x, y] = [MAX_COLUMN, row];
    // TODO: Randomise type of hog with probability
    const hog = new Hog({ x, y });
    hog.health = Math.floor(hog.health * Math.pow(1.1, this.level - 1));
    hog.healthMax = hog.health;
    this.container.addChild(hog.render());
    this.hogsPerRow[y] = this.hogsPerRow[y] || [];
    this.hogsPerRow[y].push(hog);
  }

  spawnHogs(n: number) {
    for (let i = 0; i < n; i++) {
      const row = Math.floor(Math.random() * MAX_ROW);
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
      this.updateLeftText();
      this.updateLeftInWaveText();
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
      this.hogsLeftInWave = this.hogsLeftInLevel;
    }
  }

  updateStatusText(text: string) {
    this.statusText.text = text;
  }
  updateMoneyText() {
    this.moneyText.text = `Money: R ${this.player.money}`;
  }
  updateTotalText() {
    this.totalText.text = `Total: ${this.hogsDefeated}`;
  }
  updateWaveText() {
    this.waveText.text = `Wave: ${this.wave}`;
  }
  updateLevelText() {
    this.levelText.text = `Level: ${this.level}`;
  }
  hogsAlive() {
    return Object.values(this.hogsPerRow).reduce((n, row) => n + row.length, 0);
  }
  updateLeftText() {
    this.leftText.text = `Hogs left in level: ${this.hogsLeftInLevel + this.hogsAlive()}`;
  }
  updateLeftInWaveText() {
    this.leftInWaveText.text = `Hogs left: ${this.hogsLeftInWave + this.hogsAlive()}`;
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
