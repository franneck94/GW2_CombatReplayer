/* Hangs a skin of clay on the limbs of a body, so that it bends with them */
import { BufferAttribute, type BufferGeometry } from "three";
import type { Point } from "./bones.ts";

/** A line inside of a limb that holds the skin, how thick it is there, and how far its start is along the folds */
export interface Hold {
  from: Point;
  to: Point;
  thick: number;
  start: number;
  /** Its number in the order of the plan. Without it, that is its place in the list. */
  limb?: number;
}

const limit = (value: number) => Math.min(1, Math.max(0, value));
/** Over how many meters one limb goes over into the next one */
const SOFT = 0.17;

/** Tells each corner of the skin which limbs hold it. `fold` grows along the trunk and the limbs. */
export function hung(skin: BufferGeometry, holds: Hold[]): BufferGeometry {
  const { array, count } = skin.attributes.position;
  const [indices, weights, folds] = [new Uint16Array(count * 4), new Float32Array(count * 4), new Float32Array(count)];
  for (let corner = 0; corner < count; corner++) {
    const [x, y, z] = [array[corner * 3], array[corner * 3 + 1], array[corner * 3 + 2]];
    const near = holds.map(({ from, to, thick, start, limb: own }, index) => {
      const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const length = Math.hypot(dx, dy, dz);
      const along = ((x - from[0]) * dx + (y - from[1]) * dy + (z - from[2]) * dz) / length;
      const part = limit(along / length);
      const away = Math.hypot(x - from[0] - dx * part, y - from[1] - dy * part, z - from[2] - dz * part) - thick;
      return { limb: own ?? index, weight: Math.exp(-away / SOFT), fold: start + along };
    }).sort((a, b) => b.weight - a.weight).slice(0, 4);
    const sum = near.reduce((all, { weight }) => all + weight, 0);
    near.forEach(({ limb, weight, fold }, index) => {
      indices[corner * 4 + index] = limb;
      weights[corner * 4 + index] = weight / sum;
      folds[corner] += (fold * weight) / sum;
    });
  }
  return skin.setAttribute("skinIndex", new BufferAttribute(indices, 4)).setAttribute("skinWeight", new BufferAttribute(weights, 4)).setAttribute("fold", new BufferAttribute(folds, 1));
}
