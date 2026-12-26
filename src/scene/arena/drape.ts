/* The heights of an uneven floor as a picture, so that circles on the ground can follow it instead of disappearing in a hill */
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat, Vector4 } from "three";
import { METERS } from "../space.ts";
import type { Blueprint } from "./blueprint.ts";
import type { Floor } from "./heights.ts";

const SIZE = 128;

export interface Drape {
  /** In meters, compared to the base */
  heights: DataTexture;
  base: number;
  /** Left, top, width and depth in the scene */
  rect: Vector4;
}

/** A flat floor does not need one. */
export function createDrape(floor: Floor, { rect: [minX, minY, maxX, maxY] }: Pick<Blueprint, "rect">): Drape | undefined {
  if (floor.isFlat) return undefined;
  const heights = Uint16Array.from({ length: SIZE * SIZE }, (_, index) => {
    const [x, y] = [minX + (((index % SIZE) + 0.5) / SIZE) * (maxX - minX), maxY - ((Math.floor(index / SIZE) + 0.5) / SIZE) * (maxY - minY)];
    return DataUtils.toHalfFloat((floor.level - floor.at(x, y)) * METERS);
  });
  const texture = new DataTexture(heights, SIZE, SIZE, RedFormat, HalfFloatType);
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return { heights: texture, base: -floor.level * METERS, rect: new Vector4(minX * METERS, -maxY * METERS, (maxX - minX) * METERS, (maxY - minY) * METERS) };
}
