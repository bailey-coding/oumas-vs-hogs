import type { Container, Filter, Text, Ticker } from "pixi.js";

import { powerUps } from "../constants";
import type { Tower } from "../entities";
import { purchasable } from "../entities";
import { loadHighScore, saveHighScore } from "../platform";
import type {
  BingoNightScene,
  CouponScene,
  CreditsScene,
  MenuScene,
} from "../scenes";
import { Board } from "./board";
import { Combat } from "./combat";
import { Effects } from "./effects";
import { HUD } from "./hud";
import { LevelFlow } from "./level-flow";
import { Spawner } from "./spawner";

interface GameModifiers {
  hogSpeed: number;
  hogFreezeMs: number;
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
