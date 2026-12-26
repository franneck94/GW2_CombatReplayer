/* Scrolls and flames of light stone, carved into the side of a platform */
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import { addRelief } from "../relief.ts";
import { Carver, lines, polar, type Context } from "./floors/carver.ts";
import { createRandom } from "./random.ts";

/** Of the picture, in meters. It repeats along the wall. */
const LENGTH = 4;
export const FRIEZE_HEIGHT = 3.2;
const PIXELS = 80;

/** For a wall with its texture coordinates in meters, which start at its top */
export function createFrieze(dark: string, light: string): MeshStandardMaterial {
  const [width, height] = [LENGTH * PIXELS, FRIEZE_HEIGHT * PIXELS];
  const [color, bump] = [0, 1].map(() => new OffscreenCanvas(width, height).getContext("2d")!);
  const carver = new Carver({ color, bump, random: createRandom(19), x: width / 2, y: height / 2, unit: PIXELS, radius: LENGTH / 2 });
  carver.cover(dark, 90);
  const spiral = (x: number, y: number, turn: number, side: number) => carver.at(x, y, turn, () => {
    const curl = (context: Context) => {
      for (let step = 0; step <= 26; step++) context.lineTo(...polar(0.05 + step * 0.0165, step * 0.3));
    };
    carver.strip(curl, 0.17, light, 0.05, 230);
  }, side < 0);
  for (const base of [-2, 0, 2]) {
    for (const side of [-1, 1]) {
      spiral(base + side * 0.52, -0.38, side > 0 ? 0.5 : Math.PI - 0.5, side);
      spiral(base + side * 0.46, 0.62, side > 0 ? -2.4 : Math.PI + 2.4, side);
    }
    carver.raise(lines([[base - 0.12, 1.1], [base, 0.2], [base + 0.12, 1.1]], true), light, 0.05, 230);
    carver.raise(lines([[base + 1 - 0.14, -0.9], [base + 1, 0.1], [base + 1 + 0.14, -0.9]], true), light, 0.05, 230);
  }
  for (const [y, wide] of [[-1.42, 0.36], [1.42, 0.36]]) carver.strip(lines([[-3, y], [3, y]]), wide, light, 0.06, 240);
  carver.patches({ colors: ["#5a4a24", "#c08a3c"], amount: 0.35, size: 1.1, soft: 0.7, strength: 0.45, grain: 0.2 });
  carver.finish();
  const [map, bumpMap] = [color, bump].map((context) => {
    const texture = new CanvasTexture(context.canvas);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / LENGTH, -1 / FRIEZE_HEIGHT);
    texture.anisotropy = 8;
    return texture;
  });
  map.colorSpace = SRGBColorSpace;
  return addRelief(new MeshStandardMaterial({ map, bumpMap, bumpScale: 4, roughness: 0.85 }), { contrast: 0.6 });
}
