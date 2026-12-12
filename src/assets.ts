import { Rectangle, Texture } from "pixi.js";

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
  [k: string]: Texture[];
}
let textures: Textures;

export function loadTextures(): Textures {
  if (!textures) {
    textures = {};
    const sheet = Texture.from("hog");
    const xOffset = 12;
    const yOffset = 24;
    const hogIdleTextures = [];
    for (let i = 0; i < 4; i++) {
      const texture = new Texture({
        source: sheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      hogIdleTextures.push(texture);
    }
    textures["hog_idle"] = hogIdleTextures;
    const hogAttackTextures = [];
    const attackSheet = Texture.from("hog_attack");
    for (let i = 0; i < 5; i++) {
      const texture = new Texture({
        source: attackSheet.source,
        frame: new Rectangle(i * 64 + xOffset, 64 + yOffset, 32, 32),
      });
      hogAttackTextures.push(texture);
    }
    textures["hog_attack"] = hogAttackTextures;
    const catSheet = Texture.from("cat");
    const catIdleTextures = [];
    for (let i = 0; i < 4; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 6, 32, 32),
      });
      catIdleTextures.push(catTexture);
    }
    textures["cat_idle"] = catIdleTextures;
    const catAttackTextures = [];
    for (let i = 0; i < 5; i++) {
      const catTexture = new Texture({
        source: catSheet.source,
        frame: new Rectangle(i + i * 32, 32 * 15, 32, 32),
      });
      catAttackTextures.push(catTexture);
    }
    textures["cat_attack"] = catAttackTextures;
  }
  return textures;
}
