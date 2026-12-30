import type { Filter, Texture, Ticker } from "pixi.js";
import { Container, FillGradient, Graphics, Sprite, Text } from "pixi.js";

import { loadTextures } from "./assets";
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
  TILE_WIDTH,
  X_OFFSET,
  Y_OFFSET,
} from "./constants";
import { Effects } from "./entities/effects";
import { HUD } from "./entities/hud";
import { loadHighScore, saveHighScore } from "./platform";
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

export class LevelFlow {
  gameSystem: GameSystem;
  spawner: Spawner;
  board: Board;
  constructor(gameSystem: GameSystem, spawner: Spawner, board: Board) {
    this.gameSystem = gameSystem;
    this.spawner = spawner;
    this.board = board;
  }
  checkWaveCleared() {
    const game = this.gameSystem;
    if (this.spawner.hogsLeftInWave > 0 || this.board.hogsAlive() > 0) {
      return;
    }
    game.wave += 1;
    if (game.wave > MAX_WAVE) {
      game.wave = 1;
      game.level += 1;
      game.ticker.stop();
      game.reset();
      game.updateTowerPrices();
      if (game.level % 3 === 0) {
        game.bingoNight.show();
      } else {
        game.coupon.show();
      }
    }
    game.hud.logStatus(`Level ${game.level} Wave ${game.wave} Starting!`);
    this.spawner.timeToNextSpawn = 10_000;
    game.spawner.updateHogsLeft();
  }
}

export class Board {
  gameSystem: GameSystem;
  hogsPerRow: { [k: number]: Hog[] } = {};
  towersPerRow: { [k: number]: { [k: number]: Tower } } = {};
  guardCats: GuardCat[] = [];
  projectiles: Projectile[] = [];
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  buildTower(tower: typeof Tower, x: number, y: number) {
    if (this.gameSystem.gameOver) {
      return;
    }
    if (x >= MAX_COLUMN - 1 || y >= MAX_ROW || x < 0 || y < 0) {
      this.gameSystem.hud.logError(`Tower out of bounds: ${x},${y}`);
      return;
    }
    const cost = this.gameSystem.priceOf(tower);
    if (
      this.towersPerRow[y] !== undefined &&
      this.towersPerRow[y][x] !== undefined
    ) {
      this.gameSystem.hud.logError(
        `Tower already exists at position ${x}, ${y}`,
      );
      return;
    }
    if (this.gameSystem.money - cost < 0) {
      this.gameSystem.hud.logError(
        `Player can't afford tower. R ${cost} > R ${this.gameSystem.money}`,
      );
      return;
    }
    const t = new tower({ x, y, cost });
    this.gameSystem.money -= cost;
    this.gameSystem.container.addChild(t.render());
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
      this.gameSystem.money += Math.floor(t.costValue / 2);
    });
  }
  addHog(container: Container, hog: Enemy, y: number) {
    container.addChild(hog.render());
    this.hogsPerRow[y] = this.hogsPerRow[y] ?? [];
    this.hogsPerRow[y].push(hog);
  }
  removeHog(hog: Hog) {
    hog.graphic?.removeFromParent();
    hog.graphic?.destroy({ children: true, context: true });
    this.hogsPerRow[hog.y].splice(this.hogsPerRow[hog.y].indexOf(hog), 1);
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
  hogsAlive(): number {
    return Object.values(this.hogsPerRow).reduce((n, row) => n + row.length, 0);
  }
  moveHogs(t: Ticker) {
    const game = this.gameSystem;
    if (game.modifiers.hogFreezeMs > 0) {
      game.modifiers.hogFreezeMs -= t.deltaMS;
      return;
    }
    const time2 = t.deltaMS * 0.1;
    for (const [yRaw, hogs] of Object.entries(game.board.hogsPerRow)) {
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
          game.board.towersPerRow[hogs[i].y] || {},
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
              delete game.board.towersPerRow[hogs[i].y][towerX];
            }
            break;
          }
        }

        if (!blocked) {
          const prevX = hog.x;
          let nextX =
            prevX - (time2 * game.modifiers.hogSpeed * hog.speed) / TILE_WIDTH;
          // A big step (slow frame at 8x) can jump a whole tower. Stop at the
          // right edge of the first tower this step would pass.
          let wall: Tower | undefined;
          for (const tower of Object.values(
            game.board.towersPerRow[hog.y] || {},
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
        if (hog.x < 0 && !game.board.guardCats[hog.y].wake()) {
          game.setGameOver();
        } else {
          newHogs.push(hogs[i]);
        }
      }
      game.board.hogsPerRow[y] = newHogs;
    }
  }
  moveGuardCats(t: Ticker) {
    for (const cat of this.gameSystem.board.guardCats) {
      if (cat.state !== "running") {
        continue;
      }
      cat.moveTo(cat.x + t.deltaMS * 0.01);
      const hogs = this.gameSystem.board.hogsPerRow[cat.row] ?? [];
      for (const hog of hogs.filter((h) => h.x <= cat.x)) {
        this.gameSystem.combat.killHog(hog);
      }
    }
  }
  moveProjectiles(t: Ticker) {
    const time = t.deltaMS * 0.08;
    let newProjectiles = [];
    for (let i = 0; i < this.projectiles.length; i++) {
      const graphic = this.projectiles[i].graphic;
      const prevX = graphic.x;
      graphic.x += time * (TILE_WIDTH / 16);
      graphic.rotation += 0.01 * t.deltaMS;

      // The hog this ball reaches first: the leftmost one its path overlaps.
      // A hog's span includes this frame's step, so fast hogs can't slip past.
      let target: Enemy | undefined;
      for (const hog of this.gameSystem.board.hogsPerRow[
        this.projectiles[i].y
      ] || []) {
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
        this.gameSystem.combat.doDamage(target, this.projectiles[i].damage);
        graphic.destroy();
        continue;
      }

      if (
        this.projectiles[i].graphic.x >=
        X_OFFSET + (MAX_COLUMN + 1) * TILE_WIDTH
      ) {
        this.projectiles[i].graphic.destroy();
      } else {
        newProjectiles.push(this.projectiles[i]);
      }
    }
    this.projectiles = newProjectiles;
  }
  spawnProjectiles(t: Ticker) {
    for (const [yRaw, towers] of Object.entries(
      this.gameSystem.board.towersPerRow,
    )) {
      const y = yRaw as unknown as number;
      for (const tower of Object.values(towers)) {
        const hasTarget = (this.gameSystem.board.hogsPerRow[y] || []).some(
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
          this.gameSystem.container.addChild(p.render());
          this.projectiles.push(p);
        }
      }
    }
  }
}

class Combat {
  gameSystem: GameSystem;
  board: Board;
  effects: Effects;
  constructor(gameSystem: GameSystem, board: Board, effects: Effects) {
    this.gameSystem = gameSystem;
    this.board = board;
    this.effects = effects;
  }
  killHog(hog: Enemy) {
    const reward = Math.round(
      hog.killReward * this.gameSystem.growth(REWARD_GROWTH),
    );
    this.gameSystem.money += reward;
    this.gameSystem.hogsDefeated += 1;
    this.effects.showDamage(hog);
    this.effects.showReward(hog, reward);
    this.board.removeHog(hog);
  }
  doDamage(target: Enemy, damage: number) {
    target.takeDamage(damage);
    if (target.health <= 0) {
      this.killHog(target);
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
}

class Spawner {
  timeToNextSpawn = 5_000;
  hogsLeftInLevel = 0;
  hogsLeftInWave = 0;
  gameSystem: GameSystem;
  constructor(gameSystem: GameSystem) {
    this.gameSystem = gameSystem;
  }
  randomRow() {
    return Math.floor(Math.random() * MAX_ROW);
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
      this.timeToNextSpawn = Math.max(
        1_000,
        3_000 / this.gameSystem.growth(PACE_GROWTH),
      );
    }
  }
  updateHogsLeft() {
    let totalHogsInLevel = Math.floor(
      30 * this.gameSystem.growth(HOG_COUNT_GROWTH),
    );
    if (this.gameSystem.wave == 1) {
      this.hogsLeftInLevel = totalHogsInLevel;
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.4 / 2.2));
    } else if (this.gameSystem.wave == 2) {
      this.hogsLeftInWave = Math.floor(totalHogsInLevel * (0.7 / 2.2));
    } else {
      this.hogsLeftInWave = this.hogsLeftInLevel;
    }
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
    hog.health = Math.floor(
      hog.health * this.gameSystem.growth(HOG_HEALTH_GROWTH),
    );
    hog.healthMax = hog.health;
    this.gameSystem.board.addHog(this.gameSystem.container, hog, y);
  }
  spawnHogs(n: number) {
    for (let i = 0; i < n; i++) {
      this.spawnHog(this.randomRow());
    }
  }
}

export class GameSystem {
  money: number = 500;
  powerups: Record<string, number>;
  container: Container;
  parentContainer: Container;
  filter: Filter;
  level = 1;
  wave = 1;
  hogsDefeated = 0;
  discount: number = 0;
  modifiers: GameModifiers = {
    hogSpeed: 1,
    hogFreezeMs: 0,
  };
  effects: Effects;
  hud: HUD;
  ticker: Ticker;
  menu: MenuScene;
  credits: CreditsScene;
  coupon: CouponScene;
  bingoNight: BingoNightScene;
  purchasablePriceLabels: Text[];
  powerUpLabels: Text[];
  cheats = false;
  gameOver = false;
  board: Board;
  spawner: Spawner;
  combat: Combat;
  levelFlow: LevelFlow;
  constructor(
    container: Container,
    parentContainer: Container,
    filter: Filter,
    ticker: Ticker,
    menu: MenuScene,
    credits: CreditsScene,
    coupon: CouponScene,
    bingoNight: BingoNightScene,
    purchasablePriceLabels: Text[],
    powerUpLabels: Text[],
  ) {
    this.container = container;
    this.parentContainer = parentContainer;
    this.effects = new Effects({
      x: container.x,
      y: container.y,
      eventMode: "none",
    });
    this.parentContainer.addChild(this.effects);
    this.hud = new HUD(parentContainer.width, parentContainer.height, filter);
    this.parentContainer.addChild(this.hud);
    this.filter = filter;
    this.ticker = ticker;
    this.menu = menu;
    this.credits = credits;
    this.coupon = coupon;
    this.bingoNight = bingoNight;
    this.purchasablePriceLabels = purchasablePriceLabels;
    this.powerUpLabels = powerUpLabels;
    this.powerups = {};
    this.board = new Board(this);
    this.spawner = new Spawner(this);
    this.combat = new Combat(this, this.board, this.effects);
    this.levelFlow = new LevelFlow(this, this.spawner, this.board);
  }
  growth(rate: number) {
    return Math.pow(rate, this.level - 1);
  }
  update(ticker: Ticker) {
    this.spawner.update(ticker);
  }
  reset() {
    this.discount = 0;
    this.modifiers.hogSpeed = 1;
    this.modifiers.hogFreezeMs = 0;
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
  setGameOver() {
    if (this.gameOver) {
      return;
    }
    this.gameOver = true;
    const reached = `level ${this.level}, wave ${this.wave}`;
    this.hud.updateStatusText(`Game over on ${reached}!`, Infinity);
    this.menu.setSubtitle(`You reached ${reached}!`);
    this.menu.setPlayLabel("Play again?");
    const highscore = loadHighScore();
    if (this.hogsDefeated > highscore && !this.cheats) {
      saveHighScore(this.hogsDefeated);
      this.menu.setHighScore(this.hogsDefeated, true);
    }
    this.ticker.stop();
    this.menu.show();
    console.table({
      level: this.level,
      wave: this.wave,
      hogsDefeated: this.hogsDefeated,
      moneyLeft: this.money,
      cats: Object.values(this.board.towersPerRow).flatMap((r) =>
        Object.values(r),
      ).length,
    });
  }
}
