import type { ColorSource, ContainerOptions } from "pixi.js";
import { BitmapText, Container, Graphics, Ticker } from "pixi.js";

import { loadFonts } from "../assets";
import { TILE_WIDTH } from "../constants";
import type { Enemy } from "../entities";
import type { Board } from "./board";

const DAMAGE_DRIFT: [number, number][] = [
  [-0.32, -0.16],
  [0.32, -0.16],
  [-0.48, -0.16],
  [0.48, -0.16],
  [-0.16, -0.16],
  [0.16, -0.16],
];

export interface FloaterKind {
  font: string;
  fontSize: number;
  fill: ColorSource;
  outline: ColorSource;
  lifeMs: number;
  velocity(): [number, number];
}

export const DAMAGE: FloaterKind = {
  font: "Damage",
  fontSize: 28,
  fill: "#f00505",
  outline: "#eff1f5",
  lifeMs: 500,
  velocity: () => DAMAGE_DRIFT[Math.floor(Math.random() * DAMAGE_DRIFT.length)],
};

export const REWARD: FloaterKind = {
  font: "Reward",
  fontSize: 40,
  fill: "#14ff10",
  outline: "#000000",
  lifeMs: 1250,
  velocity: () => [0.04, -0.16],
};

export class FloatingText extends Container {
  outlineText: BitmapText;
  fillText: BitmapText;
  vx: number = 0;
  vy: number = 0;
  kind: FloaterKind;
  ageMs: number = 0;

  constructor(kind: FloaterKind) {
    super();
    loadFonts();
    this.outlineText = new BitmapText({
      text: "",
      style: {
        fontFamily: `${kind.font}Outline`,
        fontSize: kind.fontSize,
      },
      anchor: 0.5,
      tint: kind.outline,
    });
    this.fillText = new BitmapText({
      text: "",
      style: {
        fontFamily: kind.font,
        fontSize: kind.fontSize,
      },
      anchor: 0.5,
      tint: kind.fill,
    });
    this.addChild(this.outlineText, this.fillText);
    this.kind = kind;
  }
  start(text: string, x: number, y: number) {
    this.outlineText.text = text;
    this.fillText.text = text;
    this.position.set(x, y);
    [this.vx, this.vy] = this.kind.velocity();
    this.ageMs = 0;
    this.alpha = 1;
    this.visible = true;
  }
  step(ms: number) {
    this.ageMs += ms;
    if (this.ageMs >= this.kind.lifeMs) {
      return false;
    }
    this.x += this.vx * ms;
    this.y += this.vy * ms;
    this.alpha = Math.pow(0.9, this.ageMs / 50);
    return true;
  }
}

export class Floaters {
  private readonly active: FloatingText[] = [];
  private readonly free: FloatingText[] = [];
  private readonly layer: Container;
  private readonly kind: FloaterKind;
  constructor(layer: Container, kind: FloaterKind) {
    this.layer = layer;
    this.kind = kind;
  }
  spawn(text: string, x: number, y: number) {
    let f = this.free.pop();
    if (f === undefined) {
      f = new FloatingText(this.kind);
      this.layer.addChild(f);
    }
    f.start(text, x, y);
    this.active.push(f);
  }
  update(ms: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const f = this.active[i];
      if (f.step(ms)) {
        continue;
      }
      f.visible = false;
      this.free.push(f);
      this.active[i] = this.active[this.active.length - 1];
      this.active.pop();
    }
  }
}
export class Effects extends Container {
  damageFloaters: Floaters;
  rewardFloaters: Floaters;
  damageFlushMs = 0;

  constructor(options?: ContainerOptions) {
    super(options);
    this.damageFloaters = new Floaters(this, DAMAGE);
    this.rewardFloaters = new Floaters(this, REWARD);
  }

  update(hogsPerRow: Board["hogsPerRow"], t: Ticker) {
    const ms = Math.min(t.elapsedMS, 100);
    this.damageFlushMs += ms;
    if (this.damageFlushMs >= 200) {
      this.damageFlushMs = 0;
      for (const hogs of Object.values(hogsPerRow)) {
        for (const hog of hogs) {
          this.showDamage(hog);
        }
      }
    }
    this.damageFloaters.update(ms);
    this.rewardFloaters.update(ms);
  }

  showDamage(hog: Enemy) {
    if (hog.pendingDamage <= 0) {
      return;
    }
    this.damageFloaters.spawn(
      `-${hog.pendingDamage}`,
      hog.graphic!.x + TILE_WIDTH / 2,
      hog.graphic!.y + TILE_WIDTH / 4,
    );
    hog.pendingDamage = 0;
  }

  showReward(hog: Enemy, reward: number) {
    this.rewardFloaters.spawn(
      `+R${reward}`,
      hog.graphic!.x + TILE_WIDTH / 2,
      hog.graphic!.y + TILE_WIDTH / 4,
    );
  }

  drawBolt(hogs: Enemy[]) {
    const centre = (h: Enemy) => ({
      x: h.graphic!.x + TILE_WIDTH / 2,
      y: h.graphic!.y + TILE_WIDTH / 2,
    });
    const points = hogs.map(centre);
    points.unshift({ x: points[0].x, y: points[0].y - TILE_WIDTH * 3 });
    const jitter = () => (Math.random() - 0.5) * 24;
    const line = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      for (let s = 1; s < 6; s++) {
        line.push({
          x: a.x + ((b.x - a.x) * s) / 6 + jitter(),
          y: a.y + ((b.y - a.y) * s) / 6 + jitter(),
        });
      }
      line.push(b);
    }

    const g = new Graphics()
      .poly(line, false)
      .stroke({ width: 10, color: "#a0ffff", alpha: 0.5 })
      .poly(line, false)
      .stroke({ width: 4, color: "#ffffff" });
    this.addChild(g);
    let lifeMs = 400;
    const fade = (t: Ticker) => {
      lifeMs -= t.deltaMS;
      g.alpha = Math.max(lifeMs / 300, 0);
      if (lifeMs <= 0) {
        Ticker.shared.remove(fade);
        g.destroy();
      }
    };
    Ticker.shared.add(fade);
  }
}
