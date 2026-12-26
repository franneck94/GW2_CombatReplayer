/* The smaller titans of Mount Balrior: fumarollers, ventshots and the beasts that make Greer stronger. Their limbs are not connected to them. */
import type { BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, bowl, cone, shard, tinted, type Gradient } from "../../figure/geometry.ts";
import { painted, rough, smooth } from "../creature.ts";
import { around, both, crawling, floating, nodding, Sculpture, stepping, striking, type Limb } from "../sculpture.ts";
import { curved, pointTo, type Point } from "./bones.ts";
import { pebble, spring } from "./ura.ts";

const springStone = () => ({ skin: rough(0x8e5a3c, { roughness: 0.85 }), dark: rough(0x6a4a38, { roughness: 0.9 }), pale: rough(0xc9a06a, { roughness: 0.75 }), wet: painted({ roughness: 0.32 }, { depth: 1.6 }) });

/** Pointed horns that grow out of a round body to all sides */
function thorns(count: number, seed: number, center: Point, reach: Point, length: number, from: number, to: number): BufferGeometry[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const angle = from + random() * (to - from);
    const height = -0.1 + random() * 0.95;
    const flat = Math.sqrt(1 - height * height);
    const out: Point = [Math.sin(angle) * flat, height, Math.cos(angle) * flat];
    const own = length * (0.6 + random() * 0.7);
    return pointTo(curved([[0, -0.1, 0], [0, own * 0.35, 0], [own * 0.05, own * 0.7, 0], [own * 0.14, own, 0]], own * 0.17), [out[0], out[1] + 0.5, out[2]]).translate(center[0] + out[0] * reach[0], center[1] + out[1] * reach[1], center[2] + out[2] * reach[2]);
  });
}

/** A lump of rock with hot springs like chimneys on its back, full of thorns, on six loose stones */
export function fumaroller(scale: number): Sculpture {
  const { skin, dark, pale, wet } = springStone();
  const springs = ([[[0, 1.42, -0.12], [0, 1, 0.12], 0.27], [[0.44, 1.24, -0.3], [0.5, 1, -0.2], 0.19], [[-0.42, 1.24, 0.04], [-0.5, 1, 0.1], 0.17], [[0.04, 1.12, -0.74], [0, 0.8, -1], 0.21]] as [Point, Point, number][]).map(([at, opensTo, radius], index) => spring(radius, at, opensTo, 30 + index));
  return new Sculpture({
    height: 1.6,
    limbs: [
      {
        motion: floating(0, 0.025),
        shapes: [
          [skin, pebble(1.3, 1.05, 1.5, 361).translate(0, 0.74, -0.1), ...around(7, (angle, index) => pebble(0.62, 0.5, 0.6, 362 + index).translate(Math.sin(angle) * 0.44, 0.66 + (index % 3) * 0.12, Math.cos(angle) * 0.54 - 0.1)), ...springs.map(({ wall }) => wall)],
          [pale, ...springs.map(({ edge }) => edge)],
          [wet, ...springs.map(({ water }) => water)],
          [dark, ...thorns(20, 71, [0, 0.7, -0.08], [0.56, 0.44, 0.62], 0.56, -2.4, 2.4), ...thorns(9, 72, [0, 0.7, 0.16], [0.44, 0.34, 0.4], 0.4, -1, 1)],
        ],
        limbs: [{
          at: [0, 0.56, 0.62], motion: nodding(0.5),
          /* a snout with an open end */
          shapes: [[skin, pebble(0.5, 0.42, 0.5, 371)], [pale, bowl(0.2).rotateX(-Math.PI / 2 - 0.25).translate(0, -0.06, 0.32), ...both((side) => cone(0.05, 0.26, 5).rotateZ(-side * 0.6).translate(side * 0.2, 0.18, 0.06))]],
        }],
      },
      ...both((side) => [0.52, -0.06, -0.62].map((z, index): Limb => ({ at: [side * 0.62, 0.3, z], motion: crawling(index * Math.PI + (side > 0 ? Math.PI : 0), side), shapes: [[skin, pointTo(pebble(0.27, 0.5, 0.27, 374 + index * 2 + side), [-side * 0.35, 1, -0.2]).translate(0, -0.06, 0)]] }))).flat(),
    ],
  }, scale);
}

/** Like a human of brown stones. Its chest and its head are open and full of green water. */
export function ventshot(scale: number): Sculpture {
  const { skin, dark, pale, wet } = springStone();
  const [belly, face] = [spring(0.2, [0, 1.22, 0.18], [0, 0.15, 1], 41), spring(0.25, [0.06, 1.66, 0.31], [0.25, 0.35, 1], 42)];
  const arm = (side: 1 | -1): Limb => {
    const size = side > 0 ? 0.8 : 1.15;
    return {
      at: [side * 0.44, 1.66, 0], motion: striking(side, 1.4),
      shapes: [
        [skin, pebble(0.36 * size, 0.44 * size, 0.34 * size, 380 + side).translate(side * 0.04, -0.04, 0), pebble(0.22 * size, 0.34, 0.2 * size, 383 + side).translate(side * 0.1, -0.38, 0.02), pebble(0.32 * size, 0.44, 0.3 * size, 386 + side).translate(side * 0.18, -0.78, 0.1)],
        /* longer on the thin arm */
        [dark, ...[-2, -1, 0, 1, 2].map((index) => pointTo(cone(0.035, side > 0 ? 0.26 : 0.12, 5), [0.1 * index, -1, 0.3]).translate(side * 0.18 + index * 0.05, -1.02, 0.14))],
      ],
    };
  };
  return new Sculpture({
    height: 2,
    limbs: [
      ...both((side): Limb => ({
        at: [side * 0.16, 0.92, 0], motion: stepping(side > 0 ? 0 : 1),
        shapes: [[skin, pebble(0.25, 0.44, 0.26, 390 + side).translate(side * 0.02, -0.18, 0), pebble(0.18, 0.28, 0.2, 393 + side).translate(side * 0.05, -0.42, 0.02)], [dark, pointTo(cone(0.1, 0.56, 7), [0, -1, 0.05]).translate(side * 0.07, -0.66, 0.02)]],
      })),
      {
        motion: floating(0, 0.02),
        shapes: [
          [skin, pebble(0.36, 0.34, 0.32, 396).translate(0, 0.96, 0), pebble(0.56, 0.62, 0.42, 397).translate(0, 1.26, -0.1), pebble(0.82, 0.62, 0.6, 398).translate(0, 1.66, -0.08), pebble(0.5, 0.36, 0.44, 399).translate(-0.12, 1.92, -0.04), belly.wall, face.wall],
          [pale, belly.edge, face.edge, ...([[-0.1, 2.08], [0.16, 2.02], [0.02, 2.12]] as const).map(([x, y]) => cone(0.045, 0.22, 5).rotateZ(-x).translate(x, y, 0))],
          [wet, belly.water, face.water],
        ],
        limbs: both(arm),
      },
    ],
  }, scale);
}

/** From the foot of a splinter to its tip */
const BLIGHTED: Gradient = [[0, 0x2c0c1a], [0.45, 0x521c34], [0.72, 0x6a3c44], [0.88, 0x787230], [1, 0x9c983e]];

/** Flat splinters in a circle around a line that goes up. They open to the top. */
function splinters(count: number, length: number, radius: number, opening: number, seed: number, width = radius): BufferGeometry[] {
  const random = createRandom(seed);
  return around(count, (angle, index) => {
    const own = length * (0.62 + random() * 0.5);
    const place = radius * (index % 2 ? 1 : 0.6);
    const splinter = shard(width * (0.8 + random() * 0.5), own, width * 0.32, 5).translate(0, own * 0.42, 0);
    return tinted(splinter, (_, y) => [y / length, BLIGHTED]).rotateX(opening * (0.6 + random() * 0.8)).translate(0, (random() - 0.5) * length * 0.16, place).rotateY(angle + random() * 0.3);
  });
}

/** A hunched body of splintered bark, with a hole instead of a face. It walks on four long pieces that do not touch it. */
export function blightBeast(scale: number): Sculpture {
  const [bark, hole] = [painted({ roughness: 0.9 }, { depth: 1.5 }), smooth(0x0c0408, { roughness: 1 })];
  const bundle = (pieces: BufferGeometry[], direction: Point, at: Point) => pieces.map((piece) => pointTo(piece, direction).translate(...at));
  return new Sculpture({
    height: 2.2,
    limbs: [
      ...both((side) => [0.42, -0.62].map((z, index): Limb => ({
        at: [side * 0.72, 1.1, z], motion: crawling(index * Math.PI + (side > 0 ? Math.PI : 0), side),
        /* pointed at the ground and splintered at the top */
        shapes: [[bark, ...bundle([...splinters(7, 1.45, 0.08, 0.12, 700 + index * 2 + side, 0.24), ...splinters(5, 0.8, 0.07, 0.2, 720 + index * 2 + side, 0.2)], [side * -0.1, 1, 0], [side * 0.06, -1.02, 0])]],
      }))).flat(),
      {
        motion: floating(0, 0.03),
        shapes: [[bark,
          ...bundle(splinters(15, 0.95, 0.22, 0.42, 711), [0, 0.35, -1], [0, 1.42, 0.12]),
          ...bundle(splinters(13, 0.8, 0.2, 0.5, 712), [0, 0.9, -0.7], [0, 1.6, 0.2]),
          ...bundle(splinters(11, 0.7, 0.18, 0.4, 713), [0, -0.6, -0.9], [0, 1.3, -0.1]),
        ]],
        limbs: [{
          at: [0, 1.56, 0.4], motion: nodding(0.4),
          shapes: [[bark, ...bundle(splinters(20, 0.72, 0.3, 0.55, 715), [0, 0.12, -1], [0, 0, 0.26]),
            /* yellow around the hole */
            ...bundle(splinters(16, 0.34, 0.27, 0.25, 716), [0, -0.05, 1], [0, 0, 0.12])], [hole, ball(0.25, 3).scale(1, 1, 0.7).translate(0, 0, 0.08)]],
        }],
      },
    ],
  }, scale);
}
