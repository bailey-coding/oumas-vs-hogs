import type { ContainerOptions, Filter, Ticker } from "pixi.js";
import { Text, Container } from "pixi.js";

import { CartoonTextFilter } from "../CartoonTextFilter";
import { TILE_WIDTH, X_OFFSET } from "../constants";
import type { GameSystem } from "./game-system";

export class HUD extends Container {
  statusText: Text;
  moneyText: Text;
  levelText: Text;
  waveText: Text;
  subStatusText: Text;
  discountText: Text;
  totalText: Text;
  leftText: Text;
  leftInWaveText: Text;
  errorTTL = 0;
  statusTTL = 0;

  constructor(
    parentContainerWidth: number,
    parentContainerHeight: number,
    filter: Filter,
    options?: ContainerOptions,
  ) {
    super(options);
    const errorFilter = new CartoonTextFilter({
      thickness: 4,
      topColor: "#e64545",
      bottomColor: "#a31515",
    });
    const text = (
      x: number,
      y: number,
      fontSize: number,
      anchorX = 0.5,
      textFilter = filter,
    ) =>
      this.addChild(
        new Text({
          text: "",
          style: {
            fontFamily: "Grandstander ExtraBold",
            fontSize,
            fill: "#ffffff",
            filters: [textFilter],
            fontWeight: "800",
          },
          x,
          y,
          anchor: { x: anchorX, y: 0.5 },
        }),
      );
    const column = parentContainerWidth / 12;
    this.statusText = text(column * 6, TILE_WIDTH / 2, 36);
    this.subStatusText = text(
      column * 6,
      TILE_WIDTH * 1.25,
      24,
      0.5,
      errorFilter,
    );
    this.moneyText = text(column, TILE_WIDTH, 22, 0);
    this.levelText = text(column * 3, TILE_WIDTH, 22);
    this.waveText = text(column * 4, TILE_WIDTH, 22);
    this.totalText = text(column * 6.5, TILE_WIDTH, 22);
    this.leftText = text(column * 9.5, TILE_WIDTH, 22, 1);
    this.leftInWaveText = text(column * 11.5, TILE_WIDTH, 22, 1);
    this.discountText = text(
      X_OFFSET + column * 8,
      (parentContainerHeight / 12) * 10.3,
      36,
    );
  }
  refresh(gameSystem: GameSystem) {
    const alive = gameSystem.board.hogsAlive();
    this.updateMoneyText(gameSystem.money);
    this.updateTotalText(gameSystem.hogsDefeated);
    this.updateLevelText(gameSystem.level);
    this.updateWaveText(gameSystem.wave);
    this.updateLeftText(gameSystem.spawner.hogsLeftInLevel + alive);
    this.updateLeftInWaveText(gameSystem.spawner.hogsLeftInWave + alive);
    this.updateDiscountText(gameSystem.discount);
  }
  updateErrorTTL(t: Ticker) {
    if (this.errorTTL <= 0) {
      return;
    }
    this.errorTTL -= t.elapsedMS;
    if (this.errorTTL <= 0) {
      this.updateSubStatusText("");
      return;
    }
  }
  updateStatusTTL(t: Ticker) {
    if (this.statusTTL <= 0) {
      return;
    }
    this.statusTTL -= t.elapsedMS;
    if (this.statusTTL <= 0) {
      this.updateStatusText("");
      return;
    }
  }
  updateStatusText(text: string, ttl?: number) {
    this.statusText.text = text;
    if (ttl !== undefined) {
      this.statusTTL = ttl;
    }
  }
  updateSubStatusText(text: string) {
    this.subStatusText.text = text;
  }
  updateMoneyText(money: number) {
    this.moneyText.text = `Money: R ${money}`;
  }
  updateTotalText(hogsDefeated: number) {
    this.totalText.text = `Total: ${hogsDefeated}`;
  }
  updateWaveText(wave: number) {
    this.waveText.text = `Wave: ${wave}`;
  }
  updateLevelText(level: number) {
    this.levelText.text = `Level: ${level}`;
  }
  updateLeftText(left: number) {
    this.leftText.text = `Hogs left in level: ${left}`;
  }
  updateLeftInWaveText(left: number) {
    this.leftInWaveText.text = `Hogs left: ${left}`;
  }
  updateDiscountText(discount: number) {
    const percent = Math.round(discount * 100);
    if (percent === 0) {
      this.discountText.text = `No discount`;
    } else {
      this.discountText.text = `Discount: ${percent}% off`;
    }
  }
  logError(text: string) {
    console.log(text);
    this.updateSubStatusText(text);
    this.errorTTL = 5_000;
  }

  logStatus(text: string) {
    console.log(text);
    this.updateStatusText(text);
    this.statusTTL = 5_000;
  }
}
