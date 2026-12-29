import { FancyButton } from "@pixi/ui";
import type { Filter, Application, ColorSource } from "pixi.js";
import { Container, Graphics, Text } from "pixi.js";

const FONT = "Grandstander ExtraBold";

function buttonView(color: ColorSource) {
  return new Graphics()
    .roundRect(0, 0, 280, 72, 16)
    .fill(color)
    .stroke({ width: 4, color: "#000000" });
}

export function makeButton(label: string, onPress: () => void, filter: Filter) {
  const button = new FancyButton({
    defaultView: buttonView("#40a02b"),
    hoverView: buttonView("#4ebb35"),
    pressedView: buttonView("#2e7b1c"),
    disabledView: buttonView("#0f3c05"),
    text: new Text({
      text: label,
      style: {
        fontFamily: FONT,
        fontSize: 32,
        fill: "#eff1f5",
        fontWeight: "800",
        filters: [filter],
      },
    }),
    anchor: 0.5,
    padding: 12,
    animations: {
      hover: { props: { scale: { x: 1.05, y: 1.05 } }, duration: 100 },
      pressed: { props: { scale: { x: 0.95, y: 0.95 } }, duration: 100 },
    },
  });
  button.onPress.connect(onPress);
  return button;
}

export class Overlay {
  readonly view = new Container({ visible: false });
  protected readonly content = new Container();
  private readonly backdrop = new Graphics();

  constructor(private readonly app: Application) {
    this.backdrop.eventMode = "static";
    this.view.addChild(this.backdrop, this.content);
    this.layout();
    app.renderer.on("resize", () => this.layout());
  }
  private layout() {
    const { width, height } = this.app.screen;
    this.backdrop
      .clear()
      .rect(0, 0, width, height)
      .fill({ color: 0x000000, alpha: 0.75 });
    this.content.position.set(width / 2, height / 2);
  }

  show() {
    this.view.visible = true;
  }
  hide() {
    this.view.visible = false;
  }

  protected stack(items: Container[], gap = 24) {
    let y = 0;
    for (const item of items) {
      item.y = y + item.height / 2;
      y += item.height + gap;
      this.content.addChild(item);
    }
    this.content.pivot.y = (y - gap) / 2;
  }
}

export function title(text: string, filter: Filter, fontSize = 64) {
  return new Text({
    text,
    style: {
      fontFamily: FONT,
      fontSize,
      fill: "#eff1f5",
      fontWeight: "800",
      filters: [filter],
      align: "center",
    },
    anchor: 0.5,
  });
}
