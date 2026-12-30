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
  { alias: "tin", src: "assets/rusk_tin1.png" },
  { alias: "tin2", src: "assets/rusk_tin2.png" },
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
  tinIdle: Texture[];
  tinIdle2: Texture[];
}
let textures: Textures;

export function loadTextures(): Textures {
  if (!textures) {
    function loadHogFrames(sheetName: string, count: number) {
      const sheet = Texture.from(sheetName);
      const textures = [];
      for (let i = 0; i < count; i++) {
        const texture = new Texture({
          source: sheet.source,
          frame: new Rectangle(i * 64 + 12, 64 + 24, 32, 32),
        });
        textures.push(texture);
      }
      return textures;
    }
    const hogWalk = loadHogFrames("hog", 4);
    const hogAttack = loadHogFrames("hog_attack", 5);
    function loadCatFrames(row: number, count: number) {
      const sheet = Texture.from("cat");
      const textures = [];
      for (let i = 0; i < count; i++) {
        const texture = new Texture({
          source: sheet.source,
          frame: new Rectangle(i + i * 32, 32 * row, 32, 32),
        });
        textures.push(texture);
      }
      return textures;
    }
    const catAttack = loadCatFrames(15, 5);
    const catBox = loadCatFrames(18, 5);
    const catIdle = loadCatFrames(6, 4);
    const catScan = loadCatFrames(21, 4);
    const catRun = loadCatFrames(9, 4);
    const catJumpOutTheBox = loadCatFrames(23, 4);
    const sheet = Texture.from("tin");
    const tinTextures = [];
    const texture = new Texture({
      source: sheet.source,
      frame: new Rectangle(0, 0, 32, 32),
    });
    tinTextures.push(texture);
    const sheet2 = Texture.from("tin2");
    const tinTextures2 = [];
    const texture2 = new Texture({
      source: sheet2.source,
      frame: new Rectangle(0, 0, 32, 32),
    });
    tinTextures2.push(texture2);
    textures = {
      catAttack,
      catBox,
      catIdle,
      hogAttack,
      hogWalk,
      catScan,
      catRun,
      catJumpOutTheBox,
      tinIdle: tinTextures,
      tinIdle2: tinTextures2,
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
