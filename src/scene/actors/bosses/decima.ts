/* Decima: a spider of golden crystal in a shell of pale rock, with a crown of basalt */
import type { BufferGeometry } from "three";
import { ball, boulder, cone, crag, join, plate, rod, shard } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { around, both, crawling, floating, nodding, Sculpture, striking, type Limb } from "../sculpture.ts";
import { chain, mirrored, pointTo, type Point } from "./bones.ts";

/** Plates of rock along a line that leave some of the crystal below them open */
const shells = (points: Point[], radii: number[], count: number, seed: number): BufferGeometry[] =>
  chain(points, radii, count, (radius, length, index) => join(
    crag(radius * 2.1, length * 1.02, radius * 1.5, seed + index, 10, 4).translate(radius * 0.2, 0, radius * 0.34),
    crag(radius * 1.3, length * 0.9, radius * 1.4, seed + 40 + index, 9, 4).translate(-radius * 0.45, length * 0.06, -radius * 0.36),
  ).rotateY(index * 1.9));
const crystals = (points: Point[], radii: number[], count: number, seed: number): BufferGeometry[] =>
  chain(points, radii, count, (radius, length, index) => crag(radius * 1.8, length * 1.5, radius * 1.7, seed + index, 9, 3));

/** A column with six sides and a slanted top */
const column = (radius: number, height: number) => join(rod(radius, radius * 0.82, height, 6), cone(radius * 0.82, radius * 1.5, 6).translate(radius * 0.12, height / 2 + radius * 0.7, 0));

export function decima(scale: number): Sculpture {
  const [shell, basalt] = [rough(0x9b978d, { roughness: 0.75 }, { depth: 1.3 }), rough(0x46484c, { roughness: 0.7 }, { depth: 1.2 })];
  const amber = rough(0xf0a21a, { emissive: 0xe07a06, emissiveIntensity: 0.55, roughness: 0.3 }, { contrast: 1.2 });
  const light = glowing(0xffc840, 1.5);

  const legs = both((side) => ([[1, 0], [-1, Math.PI]] as const).map(([lead, phase], index): Limb => {
    const seed = 600 + index * 20 + side * 5;
    const thigh = mirrored([[0, 0, 0], [0.5, 0.36, 0.16 * lead], [1.02, 0.5, 0.36 * lead]], side);
    const shin = mirrored([[1.02, 0.5, 0.36 * lead], [1.36, -0.02, 0.56 * lead], [1.5, -0.66, 0.68 * lead], [1.58, -1.16, 0.74 * lead]], side);
    const [kneeX, kneeY, kneeZ] = shin[0];
    return {
      at: [side * 0.26, 1.14, lead * 0.26 - 0.08], motion: crawling(phase + (side > 0 ? Math.PI : 0), side),
      shapes: [
        [shell, ...shells(thigh, [0.14, 0.19, 0.17], 3, seed), ...shells(shin.slice(0, 3), [0.18, 0.2, 0.13], 3, seed + 7), pointTo(crag(0.24, 0.95, 0.2, seed + 9, 9, 4), [-side * 0.12, 1, -0.1 * lead]).translate(side * 1.54, -0.9, 0.7 * lead)],
        [amber, ...crystals(thigh, [0.13, 0.17, 0.17], 3, seed + 3), ...crystals(shin, [0.17, 0.16, 0.1, 0.05], 4, seed + 5), pointTo(shard(0.42, 0.62, 0.2, 4), [side, 0.9, 0.3 * lead]).translate(kneeX, kneeY, kneeZ)],
      ],
    };
  })).flat();

  /* the forearms hang down like scythes */
  const arms = both((side): Limb => {
    const seed = 680 + side * 9;
    const upper = mirrored([[0, 0, 0], [0.44, 0.2, 0.18], [0.92, 0.26, 0.5]], side);
    const lower = mirrored([[0.92, 0.26, 0.5], [1.2, 0.1, 0.86], [1.24, -0.42, 1.16]], side);
    const [handX, handY, handZ] = lower.at(-1)!;
    const claws = ([[-0.24, -1, 0.1, 0.62], [0.1, -1, 0.3, 0.74], [0.4, -0.9, 0.02, 0.5]] as const).map(([x, y, z, length], index) => pointTo(crag(0.17, length, 0.13, seed + 30 + index, 8, 4), [side * x, y, z]).translate(handX + side * x * 0.3, handY - length * 0.42, handZ + z * 0.3));
    return {
      at: [side * 0.4, 2, 0.12], motion: striking(side, 0.9),
      shapes: [
        [shell, ...shells(upper, [0.15, 0.18, 0.17], 3, seed), ...shells(lower, [0.2, 0.24, 0.15], 3, seed + 6), pointTo(shard(0.4, 1.35, 0.24, 5), [side * 0.5, 1, 0.2]).translate(side * 1.12, 0.5, 0.72), ...claws],
        [amber, ...crystals(upper, [0.14, 0.17, 0.18], 3, seed + 3), ...crystals(lower, [0.19, 0.2, 0.15], 3, seed + 5), pointTo(shard(0.46, 0.6, 0.24, 4), [side, 0.5, -0.2]).translate(side * 0.94, 0.24, 0.52)],
      ],
    };
  });

  const crown = [[9, 0.26, 1.15, 0.13], [8, 0.62, 0.92, 0.11], [6, 0.98, 0.7, 0.1]].flatMap(([count, lean, height, radius], row) =>
    Array.from({ length: count }, (_, index) => {
      const turn = Math.PI + ((index + 0.5) / count - 0.5) * Math.PI * 1.15;
      const own = height * (0.7 + ((index * 5 + row * 3) % 4) * 0.16);
      const direction: Point = [Math.sin(turn) * Math.sin(lean), Math.cos(lean), Math.cos(turn) * Math.sin(lean)];
      return pointTo(column(radius * (0.8 + (index % 3) * 0.18), own).translate(0, own * 0.5, 0), direction).translate(Math.sin(turn) * 0.24, 2.12 - row * 0.12, Math.cos(turn) * 0.2 - 0.16);
    }));

  return new Sculpture({
    height: 3.1,
    limbs: [
      ...legs,
      {
        motion: floating(0, 0.025),
        shapes: [
          [amber, boulder(0.62, 1.5, 0.56, 640, 0.3).translate(0, 1.56, 0.02), ...([[0.3, 1.24, 0.3], [-0.32, 1.42, 0.28], [0.26, 1.86, 0.32], [-0.24, 2.02, 0.32], [0, 1.02, 0.2]] as Point[]).map((at, index) => pointTo(shard(0.24, 0.6, 0.16, 4), [at[0], 0.5 - index * 0.2, 0.6]).translate(...at))],
          [shell, ...([[0.36, 1.12, 0.1, 0.44, 0.6], [-0.36, 1.16, 0.12, 0.42, 0.62], [0.4, 1.66, 0.1, 0.38, 0.7], [-0.42, 1.76, 0.06, 0.4, 0.72], [0.02, 1.36, 0.34, 0.3, 0.36], [0.3, 2.14, 0.16, 0.36, 0.46], [-0.3, 2.2, 0.14, 0.34, 0.44]] as const).map(([x, y, z, width, height], index) => crag(width, height, width * 0.8, 650 + index, 11, 5).rotateZ(-x * 0.5).translate(x, y, z))],
          [basalt, crag(1, 1.3, 0.62, 660, 12, 6).translate(0, 1.72, -0.34), crag(0.8, 0.6, 0.7, 661, 12, 5).translate(0, 1.06, -0.2), ...crown],
        ],
        limbs: [
          ...arms,
          {
            at: [0, 2.12, 0.42], motion: nodding(0.35),
            shapes: [
              [shell, crag(0.46, 0.4, 0.44, 670, 11, 5), ...both((side) => pointTo(crag(0.16, 0.6, 0.1, 672 + side, 8, 4), [side * 0.7, 1, 0]).translate(side * 0.24, 0.26, -0.04)), plate([[-0.12, 0], [0.12, 0], [0, -0.3]], 0.1).translate(0, -0.12, 0.16)],
              [basalt, ...around(5, (_, index) => pointTo(cone(0.06, 0.34, 6), [(index - 2) * 0.4, 1, 0.1]).translate((index - 2) * 0.09, 0.32, 0))],
              [light, ...both((side) => ball(0.05, 2).scale(1.5, 0.7, 0.8).rotateZ(side * 0.4).translate(side * 0.1, 0.05, 0.21))],
              [amber, shard(0.14, 0.34, 0.1, 4).translate(0, 0.2, 0.18)],
            ],
          },
        ],
      },
    ],
  }, scale);
}
