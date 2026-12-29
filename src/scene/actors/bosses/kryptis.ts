/* The three helpers of Eparch: a giant of thorns, and two bodies around red eyes that hang in the air */
import type { BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, cone, plate, ring, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { glowing, painted } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";
import { mirrored, pointTo, stones, type Point } from "./bones.ts";
import { star } from "./shapes.ts";
import { jointed, type Pieces } from "./traced.ts";

type Surface = "shell" | "eye" | "pupil";

const SHELL: Gradient = [[0, 0x12141c], [0.6, 0x3a4250], [1, 0xb4b6bc]];
const shell = (shape: BufferGeometry, shade = 0) => tinted(shape, (x, y, z) => [0.25 + Math.sin(x * 11 + y * 5) * Math.sin(y * 13 + z * 9) * 0.3 + shade, SHELL]);
/** Its tip is pale. */
const thorn = (at: Point, out: Point, length: number, radius: number) => pointTo(tinted(cone(radius, length, 5).translate(0, length * 0.42, 0), (_x, y) => [y / length, SHELL]), out).translate(...at);
/** Thorns on a round body that point away from its middle */
const thorns = (middle: Point, size: Point, count: number, length: number, seed: number, isFree: (x: number, y: number, z: number) => boolean) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const [turn, up] = [random() * Math.PI * 2, random() * 2 - 1];
    const flat = Math.sqrt(1 - up * up);
    return [Math.cos(turn) * flat, up, Math.sin(turn) * flat] as Point;
  }).filter(([x, y, z]) => isFree(x, y, z)).map((out) => thorn(out.map((value, axis) => middle[axis] + value * size[axis] * 0.94) as Point, out, length * (0.6 + random() * 0.7), length * 0.17));
};
/** A red eye with a pupil like a star, which looks to the front */
const eye = ([x, y, z]: Point, size: number): Pieces<Surface> => ({
  eye: [ball(size, 3).scale(1, 1, 0.45).translate(x, y, z), star(4, size * 0.2, size * 0.07, 0.01).translate(x, y, z + size * 0.52)], pupil: [star(4, size * 0.72, size * 0.17, 0.012).translate(x, y, z + size * 0.46)],
  shell: [shell(ring(size * 1.05, size * 0.2).translate(x, y, z)), ...around(9, (angle) => thorn([x + Math.cos(angle) * size * 1.15, y + Math.sin(angle) * size * 1.15, z], [Math.cos(angle), Math.sin(angle), 0.5], size * 0.5, size * 0.13))],
});
const together = (...parts: Pieces<Surface>[]): Pieces<Surface> => Object.fromEntries((["shell", "eye", "pupil"] as const).map((surface) => [surface, parts.flatMap((part) => part[surface] ?? [])]));
const surfaces = () => jointed<Surface>({ shell: painted({ roughness: 0.45, metalness: 0.3 }, { contrast: 0.8 }), eye: glowing(0xe0401c, 0.9), pupil: painted({ roughness: 0.4 }) });
const dark = (parts: Pieces<Surface>): Pieces<Surface> => ({ ...parts, pupil: parts.pupil?.map((shape) => tinted(shape, () => [0, SHELL])) });

/** A head with one eye, and two claws beside it that nothing holds */
export function judgment(scale: number): Sculpture {
  const part = surfaces();
  const claw = (side: 1 | -1): Limb => ({
    ...part([side * 0.42, 1.0, 0.1], all(floating(side, 0.05), striking(side, 0.9)), { shell: [
      shell(ball(0.15, 3).scale(0.8, 1.25, 0.8).translate(side * 0.42, 1.0, 0.1)), ...thorns([side * 0.42, 1.0, 0.1], [0.12, 0.19, 0.12], 14, 0.13, 260 + side, (_x, y) => y > -0.3),
      ...[-0.07, 0, 0.07].map((x, index) => shell(tube([[side * 0.42 + x, 0.9, 0.12], [side * 0.44 + x * 1.6, 0.66, 0.2], [side * 0.43 + x * 1.5, 0.36 + (index % 2) * 0.12, 0.14]], [0.055, 0.045, 0.002], 6), 0.25)),
    ] }),
  });
  return new Sculpture({
    height: 2.2, motion: floating(0, 0.05), limbs: [
      part([0, 1.75, 0], nodding(0.35), dark(together(eye([0, 1.72, 0.2], 0.17), { shell: [
        shell(ball(0.3, 4).scale(1.35, 0.85, 0.8).translate(0, 1.78, 0)), ...thorns([0, 1.78, 0], [0.4, 0.25, 0.24], 60, 0.24, 26, (_x, y, z) => z < 0.45 && y > -0.35), ...both((side) => [thorn([side * 0.3, 1.85, 0.02], [side, 0.15, 0], 0.5, 0.07), thorn([side * 0.28, 1.68, 0.04], [side, -0.35, 0.1], 0.34, 0.06), thorn([side * 0.16, 1.55, 0.08], [side * 0.3, -1, 0.2], 0.3, 0.05)]).flat(), thorn([0, 1.55, 0.1], [0, -1, 0.15], 0.42, 0.08),
      ] }))),
      ...both(claw),
    ],
  }, scale);
}

/** Three eyes above each other in a long shell with horns */
export function spite(scale: number): Sculpture {
  const part = surfaces();
  return new Sculpture({
    height: 2.4, motion: floating(1, 0.06), limbs: [part([0, 1.3, 0], all(nodding(0.2), waving("z", 0.04, 0.8)), dark(together(eye([0, 1.52, 0.32], 0.2), eye([0, 1.96, 0.2], 0.12), eye([0, 0.92, 0.22], 0.1), ...both((side) => eye([side * 0.2, 1.88, 0.16], 0.07)), { shell: [
      shell(ball(0.4, 4).scale(0.95, 1.15, 0.8).translate(0, 1.56, 0)), shell(tube([[0, 1.5, 0], [0, 1.0, 0.02], [0, 0.62, 0.06], [0, 0.36, 0.12]], [0.34, 0.25, 0.15, 0.05], 12)), ...thorns([0, 1.5, 0], [0.38, 0.46, 0.32], 60, 0.2, 27, (_x, _y, z) => z < 0.4), ...thorns([0, 0.9, 0.02], [0.24, 0.4, 0.2], 30, 0.15, 28, (_x, _y, z) => z < 0.5),
      ...both((side) => [shell(tube([[side * 0.14, 1.98, 0], [side * 0.2, 2.2, 0.02], [side * 0.13, 2.42, 0.06]], [0.06, 0.045, 0.002], 6), 0.2), shell(plate([[0, 0], [0.28, 0.14], [0.2, -0.12], [0.24, -0.3], [0, -0.24]], 0.03).scale(side, 1, 1).translate(side * 0.3, 1.5, -0.05))]).flat(),
    ] })))],
  }, scale);
}

/** It walks bent over on short legs, and its arms are heavier than the rest of it. */
export function cruelty(scale: number): Sculpture {
  const part = surfaces();
  const along = (points: Point[], radii: number[], count: number, seed: number) => stones(points, radii, count, seed, 1.5, 0.3).map((stone) => shell(stone));
  const arm = (side: 1 | -1) => {
    const [shoulder, elbow, wrist, hand] = mirrored([[0.5, 1.72, 0.05], [0.86, 1.3, 0.1], [0.98, 0.72, 0.34], [1.02, 0.22, 0.46]], side);
    return part([side * 0.46, 1.74, 0.03], striking(side, 1.2), { shell: [
      ...along([shoulder, elbow], [0.17, 0.14], 3, 30 + side), ...along([elbow, wrist, hand], [0.17, 0.25, 0.2], 5, 34 + side), ...thorns(shoulder, [0.2, 0.2, 0.2], 26, 0.32, 38 + side, (x, y) => x * side > -0.3 && y > -0.2), ...thorns(wrist, [0.22, 0.42, 0.22], 44, 0.24, 40 + side, (x) => x * side > -0.4),
      ...[-0.12, 0, 0.12].map((x) => shell(tube([[hand[0] + x, 0.2, hand[2] + 0.08], [hand[0] + x * 1.5, 0.12, hand[2] + 0.24], [hand[0] + x * 1.5, 0.01, hand[2] + 0.32]], [0.065, 0.05, 0.002], 6), 0.3)),
    ] });
  };
  return new Sculpture({
    height: 2.4, limbs: [
      { ...part([0, 1.05, 0], waving("x", 0.03, 1), dark(together(eye([0, 1.86, 0.36], 0.05), { shell: [
        ...along([[0, 0.95, -0.05], [0, 1.3, 0], [0, 1.68, 0.08]], [0.24, 0.3, 0.4], 5, 50), shell(ball(0.42, 3).scale(1.15, 0.7, 0.8).translate(0, 1.68, 0.02)), shell(ball(0.16, 3).scale(0.9, 1.15, 1).translate(0, 1.86, 0.24), 0.1), ...thorns([0, 1.7, -0.02], [0.46, 0.3, 0.32], 50, 0.26, 51, (_x, y, z) => y > 0 && z < 0.5),
        ...([[-0.2, 0.24], [-0.09, 0.36], [0.02, 0.48], [0.13, 0.34], [0.22, 0.22]] as const).map(([x, length]) => thorn([x * 0.8, 1.98, 0.18], [x * 1.6, 1, -0.1], length, 0.055)),
      ] }))), limbs: both((side): Limb => { const limb = arm(side); return { ...limb, at: [limb.at![0], limb.at![1] - 1.05, limb.at![2]] }; }) },
      ...both((side) => part([side * 0.2, 0.98, -0.04], stepping(side > 0 ? 0 : 1, 0.4), { shell: [...along([[side * 0.2, 0.98, -0.04], [side * 0.36, 0.56, 0.08], [side * 0.34, 0.1, -0.04]], [0.17, 0.15, 0.12], 5, 60 + side), shell(ball(0.14, 2).scale(1, 0.55, 1.5).translate(side * 0.34, 0.08, 0.07)), ...thorns([side * 0.36, 0.56, 0.08], [0.13, 0.18, 0.13], 14, 0.16, 62 + side, (_x, _y, z) => z > -0.2)] })),
    ],
  }, scale);
}
