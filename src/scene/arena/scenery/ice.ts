/* Ice that ran down and froze: columns, spikes and rows of icicles */
import { MeshStandardMaterial, type BufferGeometry } from "three";
import { cone, join, soften, turned } from "../../figure/geometry.ts";
import { addRelief } from "../../relief.ts";
import { createRandom, createSpaceNoise } from "../random.ts";

/** From the ground to the ceiling, thin in the middle */
export const COLUMN: [radius: number, height: number][] = [[1, 0], [0.72, 0.05], [0.46, 0.14], [0.3, 0.3], [0.23, 0.48], [0.27, 0.64], [0.42, 0.8], [0.66, 0.93], [0.9, 1]];
export const SPIKE: [radius: number, height: number][] = [[1, 0], [0.68, 0.07], [0.42, 0.2], [0.25, 0.42], [0.14, 0.7], [0, 1]];

const SIDES = 18;

/** A mass of ice with folds, with the radius 1 and the height 1 */
export function iceMass(profile: [radius: number, height: number][], seed: number): BufferGeometry {
  const [folds, lumps] = [createSpaceNoise(seed, 5, 2), createSpaceNoise(seed + 1, 5, 2)];
  const random = createRandom(seed);
  const [leanX, leanZ] = [random() - 0.5, random() - 0.5].map((value) => value * 0.5);
  const geometry = turned(profile, SIDES);
  const { array } = geometry.attributes.position;
  for (let index = 0; index < array.length; index += 3) {
    const [x, y, z] = [array[index], array[index + 1], array[index + 2]];
    const angle = Math.atan2(z, x);
    /* the folds run down, so they hardly depend on the height */
    const fold = folds(Math.cos(angle) * 0.4 + 0.5, y * 0.12, Math.sin(angle) * 0.4 + 0.5) - 0.5;
    const lump = lumps(Math.cos(angle) * 0.3 + 0.5, y * 0.8, Math.sin(angle) * 0.3 + 0.5) - 0.5;
    const wide = 1 + fold * 1.3 + lump * 0.8;
    const lean = Math.sin(y * Math.PI) * 0.6;
    array[index] = x * wide + leanX * lean;
    array[index + 2] = z * wide + leanZ * lean;
  }
  return soften(geometry.toNonIndexed(), 0.62);
}

/** A row of icicles along x that hang down from the height 0. All lengths are in meters. */
export function icicles(width: number, count: number, longest: number, random: () => number): BufferGeometry {
  return join(...Array.from({ length: count }, () => {
    const length = longest * (0.2 + random() ** 2 * 0.8);
    return cone(0.09 + length * 0.055, length, 5).rotateX(Math.PI).translate((random() - 0.5) * width, -length / 2, (random() - 0.5) * 0.5);
  }));
}

export const iceMaterial = (color: number, glow: number) => addRelief(new MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: 0.5, roughness: 0.28, metalness: 0.05 }), { contrast: 0.9, depth: 0.6, grain: [1, 0.35, 1] });
