import type { Container, Ticker } from "pixi.js";

import { MAX_COLUMN, MAX_ROW, TILE_WIDTH, X_OFFSET } from "../constants";
import type { Enemy, GuardCat, Hog, Tower } from "../entities";
import { Projectile } from "../entities";
import type { GameSystem } from "./game-system";

export class Board {
  gameSystem: GameSystem;
  hogsPerRow: { [k: number]: Hog[] } = {};
  towersPerRow: { [k: number]: { [k: number]: Tower } } = {};
  towersLost: { [k: number]: Tower[] } = {};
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
    this.towersPerRow[y] ??= {};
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
    this.hogsPerRow[y] ??= [];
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
              this.towersLost[hog.y] ??= [];
              this.towersLost[hog.y].push(tower);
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
          game.setGameOver(hog);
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
