/* Helpers for bodies whose places are read off a picture of the boss in docs/bosses/real_pics */
import type { BufferGeometry, MeshStandardMaterial } from "three";
import type { Limb, Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";

/** From pixels of a picture to meters at the scale 1. The x is that of the middle of the body, the y that of the ground, and the depth is in meters. */
export const picture = (pixels: number, middle: number, ground: number) => (x: number, y: number, z = 0): Point => [(x - middle) / pixels, (ground - y) / pixels, z];

export type Pieces<S extends string> = Partial<Record<S, BufferGeometry[]>>;

export function collect<S extends string>(...all: Pieces<S>[]): Pieces<S> {
  const result: Pieces<S> = {};
  for (const pieces of all) for (const [surface, shapes] of Object.entries(pieces) as [S, BufferGeometry[]][]) (result[surface] ??= []).push(...shapes);
  return result;
}

/**
 * Makes limbs from shapes that are built at their place in the body, and moves them to their joint.
 * The origin is the joint of the limb where this one is attached.
 */
export const jointed = <S extends string>(surfaces: Record<S, MeshStandardMaterial>) => (joint: Point, motion: Motion | undefined, pieces: Pieces<S>, origin: Point = [0, 0, 0]): Limb => ({
  at: [joint[0] - origin[0], joint[1] - origin[1], joint[2] - origin[2]],
  motion,
  shapes: (Object.entries(pieces) as [S, BufferGeometry[]][])
    .filter(([, shapes]) => shapes.length > 0)
    .map(([surface, shapes]) => [surfaces[surface], ...shapes.map((shape) => shape.translate(-joint[0], -joint[1], -joint[2]))]),
});
