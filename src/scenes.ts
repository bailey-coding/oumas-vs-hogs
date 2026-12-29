import type { FancyButton } from "@pixi/ui";
import type { Application, Filter, Text } from "pixi.js";

import { BINGO_DRAWS } from "./constants";
import type { Coupon, WeightedItem } from "./entities";
import { loadHighScore } from "./platform";
import { Overlay, makeButton, title } from "./ui";

export class MenuScene extends Overlay {
  private readonly play: FancyButton;
  private readonly subtitle: Text;
  private readonly highScore: Text;
  constructor(
    app: Application,
    filter: Filter,
    on: { play(): void; credits(): void },
  ) {
    super(app);
    this.play = makeButton("Play", on.play, filter);
    this.subtitle = title("Beware of the 30-50 feral hogs!!!", filter, 36);
    this.highScore = title(`High score: ${loadHighScore()}`, filter, 24);
    this.highScore.tint = "#888888";
    // this.highScore.style.fill = new FillGradient({
    //   colorStops: [
    //     { offset: 0, color: "red" },
    //     { offset: 0.125, color: "orange" },
    //     { offset: 0.25, color: "yellow" },
    //     { offset: 0.375, color: "green" },
    //     { offset: 0.5, color: "blue" },
    //     { offset: 0.625, color: "indigo" },
    //     { offset: 0.75, color: "violet" },
    //   ],
    // });
    this.stack([
      title("Oumas vs Hogs", filter),
      this.subtitle,
      title(
        "Pick a cat in the shop, then click a tile. Don't let the hogs reach Ouma..",
        filter,
        18,
      ),
      this.highScore,
      this.play,
      makeButton("Credits", on.credits, filter),
    ]);
  }

  setPlayLabel(label: string) {
    this.play.text = label;
  }

  setSubtitle(text: string) {
    this.subtitle.text = text;
  }

  setHighScore(n: number, isNew?: boolean) {
    this.highScore.text = isNew
      ? `New high score: ${n} hogs!`
      : `High score: ${n} hogs`;
  }
}

export class CreditsScene extends Overlay {
  constructor(app: Application, filter: Filter, on: { back(): void }) {
    super(app);
    const lines = [
      "Cat by aichan-owo",
      "Grass & paths by mando37",
      "Warhog by admurin",
      "Font: Grandstander",
    ];
    this.stack([
      title("Credits", filter),
      title(lines.join("\n"), filter, 20),
      makeButton("Back", on.back, filter),
    ]);
  }
}

export class CouponScene extends Overlay {
  private readonly outcome: Text;
  private readonly outcomeDescription: Text;
  private readonly spin: FancyButton;
  private readonly continue: FancyButton;
  constructor(
    app: Application,
    filter: Filter,
    on: { play(): void; spin(): void },
  ) {
    super(app);
    this.outcome = title("", filter, 48);
    this.outcomeDescription = title("", filter, 24);
    this.spin = makeButton("Spin", on.spin, filter);
    this.continue = makeButton("Continue", on.play, filter);
    this.continue.enabled = false;
    this.stack([
      title("Coupon Wheel", filter),
      this.outcome,
      this.outcomeDescription,
      this.spin,
      this.continue,
    ]);
  }

  updateOutcome(coupon: Coupon) {
    this.outcome.text = coupon.label;
    this.outcomeDescription.text = coupon.description;
    this.spin.enabled = false;
    this.continue.enabled = true;
  }

  reset() {
    this.outcome.text = "";
    this.outcomeDescription.text = "";
    this.spin.enabled = true;
    this.continue.enabled = false;
  }
}
export class BingoNightScene extends Overlay {
  private readonly outcome: Text;
  private readonly outcomeDescription: Text;
  private readonly next: FancyButton;
  private readonly continue: FancyButton;
  private drawsLeft = BINGO_DRAWS;
  constructor(
    app: Application,
    filter: Filter,
    on: { play(): void; next(): void },
  ) {
    super(app);
    this.outcome = title("", filter, 48);
    this.outcomeDescription = title("", filter, 24);
    this.next = makeButton(`Draw (${this.drawsLeft} left)`, on.next, filter);
    this.continue = makeButton("Continue", on.play, filter);
    this.continue.enabled = false;
    this.stack([
      title("Bingo Night!", filter),
      this.outcome,
      this.outcomeDescription,
      this.next,
      this.continue,
    ]);
  }

  updateOutcome(item: WeightedItem) {
    this.outcome.text = item.label;
    this.outcomeDescription.text = item.description;
    this.drawsLeft -= 1;
    this.updateButtons();
  }

  reset() {
    this.outcome.text = "";
    this.outcomeDescription.text = "";
    this.drawsLeft = BINGO_DRAWS;
    this.updateButtons();
  }

  private updateButtons() {
    this.next.text = `Draw (${this.drawsLeft} left)`;
    this.next.enabled = this.drawsLeft > 0;
    this.continue.enabled = this.drawsLeft === 0;
  }
}
