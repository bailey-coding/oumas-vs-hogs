import type { ContainerOptions, Filter, Ticker } from "pixi.js";
import { Text, Container } from "pixi.js";

import { TILE_WIDTH, X_OFFSET } from "../constants";
import type { GameSystem } from "../entities";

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
    this.statusText = new Text({
      text: "",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 36,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: parentContainerWidth / 2,
      y: TILE_WIDTH / 2,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.subStatusText = new Text({
      text: "",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 24,
        fill: "#d21c1c",
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: parentContainerWidth / 2,
      y: TILE_WIDTH * 1.25,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.moneyText = new Text({
      text: "Money: R 0",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: parentContainerWidth / 12,
      y: TILE_WIDTH,
      anchor: { x: 0, y: 0.5 },
    });
    this.levelText = new Text({
      text: "Level: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 3,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.waveText = new Text({
      text: "Wave: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 4,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.discountText = new Text({
      text: "No discount",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 36,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: X_OFFSET + (parentContainerWidth / 12) * 8,
      y: (parentContainerHeight / 12) * 10.3,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.totalText = new Text({
      text: "Total: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 6.5,
      y: TILE_WIDTH,
      anchor: { x: 0.5, y: 0.5 },
    });
    this.leftText = new Text({
      text: "Hogs left in Level: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 9.5,
      y: TILE_WIDTH,
      anchor: { x: 1, y: 0.5 },
    });
    this.leftInWaveText = new Text({
      text: "Hogs left: Unknown",
      style: {
        fontFamily: "Grandstander ExtraBold",
        fontSize: 22,
        fill: 0xffffff,
        padding: 0,
        filters: [filter],
        fontWeight: "800",
      },
      x: (parentContainerWidth / 12) * 11.5,
      y: TILE_WIDTH,
      anchor: { x: 1, y: 0.5 },
    });
    this.addChild(this.statusText);
    this.addChild(this.moneyText);
    this.addChild(this.levelText);
    this.addChild(this.waveText);
    this.addChild(this.subStatusText);
    this.addChild(this.totalText);
    this.addChild(this.leftText);
    this.addChild(this.leftInWaveText);
    this.addChild(this.discountText);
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
