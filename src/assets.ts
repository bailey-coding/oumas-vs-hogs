import { GlowFilter } from "pixi-filters";
import { BitmapFont, Rectangle, Texture } from "pixi.js";

import { colors } from "./constants";

/**
 * The files in public/assets that load before the game starts. Each alias is
 * the name the rest of the code uses for its file.
 */
export const assets = [
  { alias: "button", src: "assets/button.png" },
  { alias: "sfx-press", src: "assets/sounds/sfx-press.wav" },
  { alias: "basic_tiles", src: "assets/basic_tiles.png" },
  { alias: "cat", src: "assets/cat.png" },
  { alias: "hog", src: "assets/Warhog_Walk.png" },
  { alias: "hog_attack", src: "assets/Warhog_Attack.png" },
];

interface Textures {
  catAttack: Texture[];
  catBox: Texture[];
  catIdle: Texture[];
  catScan: Texture[];
  catJumpOutTheBox: Texture[];
  catRun: Texture[];
  hogAttack: Texture[];
  hogWalk: Texture[];
}
let textures: Textures;

export function loadTextures(): Textures {
  if (!textures) {
    const sheet = Texture.from("hog");
    const xOffset = 12;
    const yOffset = 24;
    const hogWalk = [];
    for (let i = 0; i < 4; i++) {
      const texture = new Texture({
        source: sheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      hogWalk.push(texture);
    }
    const hogAttack = [];
    const attackSheet = Texture.from("hog_attack");
    for (let i = 0; i < 5; i++) {
      const texture = new Texture({
        source: attackSheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      hogAttack.push(texture);
    }
    const catSheet = Texture.from("cat");
    const catAttack = [];
    for (let i = 0; i < 5; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 15, 32, 32),
      });
      catAttack.push(catTexture);
    }
    const catBox = [];
    for (let i = 0; i < 5; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 18, 32, 32),
      });
      catBox.push(catTexture);
    }
    const catIdle = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 6, 32, 32),
      });
      catIdle.push(catTexture);
    }
    const catScan = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 21, 32, 32),
      });
      catScan.push(catTexture);
    }
    const catRun = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 9, 32, 32),
      });
      catRun.push(catTexture);
    }
    const catJumpOutTheBox = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 23, 32, 32),
      });
      catJumpOutTheBox.push(catTexture);
    }
    textures = {
      catAttack,
      catBox,
      catIdle,
      hogAttack,
      hogWalk,
      catScan,
      catRun,
      catJumpOutTheBox,
    };
  }
  return textures;
}

export const greenGlowFilter = new GlowFilter({
  distance: 15,
  outerStrength: 10,
  color: colors.GREEN,
});

function installFloatFont(name: string, fontSize: number, strokeWidth = 0) {
  BitmapFont.install({
    name,
    style: {
      fontFamily: "Grandstander ExtraBold",
      fontSize,
      fill: strokeWidth ? "#000000" : "#ffffff",
      stroke: strokeWidth
        ? { color: "#ffffff", width: strokeWidth }
        : undefined,
    },
    chars: [["0", "9"], "+-R"],
    textureStyle: { scaleMode: "linear" },
    dynamicFill: false,
  });
}
let fontsLoaded = false;
export function loadFonts() {
  if (fontsLoaded) {
    return;
  }
  installFloatFont("DamageOutline", 28, 5);
  installFloatFont("Damage", 28);
  installFloatFont("RewardOutline", 40, 5);
  installFloatFont("Reward", 40);
  fontsLoaded = true;
}
