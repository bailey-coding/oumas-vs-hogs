import { GlowFilter } from "pixi-filters";
import { Rectangle, Texture } from "pixi.js";

import { colors } from "./constants";

/**
 * The files in public/assets that load before the game starts. Each alias is
 * the name the rest of the code uses for its file.
 */
export const assets = [
  { alias: "bunny", src: "assets/bunny.png" },
  { alias: "button", src: "assets/button.png" },
  { alias: "sfx-press", src: "assets/sounds/sfx-press.wav" },
  { alias: "basic_tiles", src: "assets/basic_tiles.png" },
  { alias: "basic_tiles2", src: "assets/basic_tiles2.png" },
  { alias: "cat", src: "assets/cat.png" },
  { alias: "hog", src: "assets/Warhog_Walk.png" },
  { alias: "hog_attack", src: "assets/Warhog_Attack.png" },
];

interface Textures {
  catAttack: Texture[];
  catIdle: Texture[];
  hogAttack: Texture[];
  hogIdle: Texture[];
}
let textures: Textures;

export function loadTextures(): Textures {
  if (!textures) {
    const sheet = Texture.from("hog");
    const xOffset = 12;
    const yOffset = 24;
    const hogIdle = [];
    for (let i = 0; i < 4; i++) {
      const texture = new Texture({
        source: sheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      hogIdle.push(texture);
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
    const catIdle = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 6, 32, 32),
      });
      catIdle.push(catTexture);
    }
    const catAttack = [];
    for (let i = 0; i < 5; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 15, 32, 32),
      });
      catAttack.push(catTexture);
    }
    textures = {
      catAttack,
      catIdle,
      hogAttack,
      hogIdle,
    };
  }
  return textures;
}

export const greenGlowFilter = new GlowFilter({
  distance: 15,
  outerStrength: 10,
  color: colors.GREEN,
});

export const redGlowFilter = new GlowFilter({
  distance: 15,
  outerStrength: 10,
  color: colors.RED,
});
