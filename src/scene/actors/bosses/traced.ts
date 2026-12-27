/* Helpers for bodies whose places are read off a picture of the boss in docs/bosses/real_pics */
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { join, tube } from "../../figure/geometry.ts";
import type { Limb, Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";

/** From pixels of a picture to meters at the scale 1. The x is that of the middle of the body, the y that of the ground, and the depth is in meters. */
export const picture = (pixels: number, middle: number, ground: number) => (x: number, y: number, z = 0): Point => [(x - middle) / pixels, (ground - y) / pixels, z];

/**
 * A thin jagged line that lies on a tube, like lightning or a vein. It follows the places and radii of the tube.
 * The angle says at which side of it, 0 is the front, and the seed changes its course.
 */
export function vein(places: Point[], radii: number[], angle: number, seed: number, thick = 0.006): BufferGeometry {
  const line: Point[] = [];
  for (let index = 0; index < places.length - 1; index++) {
    for (let step = 0; step < 3; step++) {
      const part = step / 3;
      const [x, y, z] = places[index].map((value, axis) => value + (places[index + 1][axis] - value) * part);
      const out = (radii[index] + (radii[index + 1] - radii[index]) * part) * 0.98;
      /* jumps to one side and to the other, always by the same amount for a seed */
      const turn = angle + Math.sin((index * 3 + step) * 12.9898 + seed * 78.233) * 1.1;
      line.push([x + Math.sin(turn) * out, y, z + Math.cos(turn) * out]);
    }
  }
  /* straight pieces, as a curve would smooth out the zigzag */
  return join(...line.slice(1).map((to, index) => tube([line[index], to], [thick * (index === 0 ? 0.3 : 1), thick * (index === line.length - 2 ? 0.2 : 0.7)], 4)));
}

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
