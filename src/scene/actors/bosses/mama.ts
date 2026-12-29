/*
 * MAMA: a rusty machine that walks on two long arms with claws and on two legs with huge hands. A glowing blue spine holds its small
 * head high above the body, and a pipe burns on its back. After docs/bosses/real_pics/MAMA.png.
 */
import { Matrix4, Vector3, type BufferGeometry, type Group } from "three";
import { ball, box, cone, plate, ring, rod, sheet, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { glowing, metal, painted } from "../creature.ts";
import { all, around, both, crawling, nodding, Sculpture, turning, waving, type Limb, type Moment, type Motion } from "../sculpture.ts";
import { chain, curved, pointTo, type Point } from "./bones.ts";
import { Spine } from "./serpent.ts";
import { jointed, type Pieces } from "./traced.ts";

type Surface = "rust" | "dark" | "steel" | "blue" | "green";

/** Red paint, with bare grey metal where it came off */
const RUST: Gradient = [[-1, 0x44463e], [-0.5, 0x3c2a24], [-0.25, 0x2a100c], [0.3, 0x45170f], [1, 0x66291c]];
const rusty = (shape: BufferGeometry, shade = 0) => tinted(shape, (x, y, z) => [Math.sin(x * 13 + y * 7) * Math.sin(y * 17 + z * 9 + 1) * 0.7 + Math.sin(z * 23 + x * 29) * Math.sin(y * 31) * 0.45 + 0.1 + shade, RUST]);

/** From one place to another */
const beam = (from: Point, to: Point, width = 0.03, depth = width) => {
  const along: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  return pointTo(box(width, Math.hypot(...along), depth), along).translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
};
/** Beams beside each other, with a gap that one can look through */
const beams = (from: Point, to: Point, apart: Point, count = 2, width = 0.028) => Array.from({ length: count }, (_, index) => {
  const off = index - (count - 1) / 2;
  const move = ([x, y, z]: Point): Point => [x + apart[0] * off, y + apart[1] * off, z + apart[2] * off];
  return beam(move(from), move(to), width, width * 1.5);
});
/** A wheel with teeth or with long spikes, lying flat around its middle */
const gear = (radius: number, teeth: number, isSpiked = false) => [
  ring(radius * 0.8, radius * 0.13).rotateX(Math.PI / 2), rod(radius * 0.24, radius * 0.24, radius * 0.5, 10),
  ...around(4, (angle) => box(radius * 1.5, radius * 0.16, radius * 0.15).rotateY(angle / 2)).slice(0, 2),
  ...around(teeth, (angle) => (isSpiked ? cone(radius * 0.17, radius * 0.75, 4).rotateZ(-Math.PI / 2).translate(radius * 1.15, 0, 0) : box(radius * 0.2, radius * 0.2, radius * 0.17).translate(radius * 0.95, 0, 0)).rotateY(angle)),
];
/** The same with its axis in a direction, at a place */
const gearAt = (at: Point, axis: Point, radius: number, teeth: number, isSpiked = false) => gear(radius, teeth, isSpiked).map((shape) => pointTo(shape, axis).translate(...at));
const bolt = (at: Point, axis: Point, radius: number, length: number) => pointTo(rod(radius, radius, length, 12), axis).translate(...at);

/** A bent plate around a line that is open at one side, and pointed at its beginning */
const husk = (points: Point[], radii: number[], back: Point, reach = 2.1, point = 0.2, end = 0.08) => {
  const spine = new Spine(points, radii, back);
  return rusty(sheet(16, 14, (u, v) => {
    const out = Math.abs(u - 0.5) * 2;
    const from = point * out ** 1.4;
    return spine.place(from + (1 - end * (1 - out) - from) * v, (u - 0.5) * 2 * reach, 0.012 * Math.cos(out * Math.PI * 0.5)).toArray() as Point;
  }));
};
/** A spine of light with dark vertebrae that have a spike at each side */
const vertebrae = (points: Point[], count: number, radius: number, wide: number): Pieces<Surface> => ({
  blue: [tube(points, [radius, radius, radius], 9), ...chain(points, [radius * 1.5, radius * 1.3], count, (size, length) => ball(size, 2).scale(1, (length / size) * 0.35, 1))],
  dark: chain(points, [1, 0.8], count, (size, length) => turned([[radius * 1.1, -length * 0.16], [radius * 2 * size, -length * 0.1], [radius * 2 * size, length * 0.1], [radius * 1.1, length * 0.16]], 10).translate(0, length * 0.5, 0))
    .concat(chain(points, [1, 0.7], count, (size, length) => box(wide * size, length * 0.24, radius * 1.3).translate(0, length * 0.5, -radius))),
});

/** The large body between the legs, with a pipe that burns */
const PIPE: [foot: Point, middle: Point, tip: Point] = [[0.06, 1.84, -0.3], [0.13, 2.16, -0.62], [0.17, 2.36, -0.82]];
function hull(): Pieces<Surface> {
  const waist = vertebrae([[0, 1.56, 0.34], [0, 1.64, 0.58], [0, 1.82, 0.72]], 7, 0.042, 0.13);
  const lean: Point = [PIPE[2][0] - PIPE[1][0], PIPE[2][1] - PIPE[1][1], PIPE[2][2] - PIPE[1][2]];
  return {
    rust: [
      husk([[0, 1.5, 0.5], [0, 1.72, 0.3], [0, 1.74, -0.1], [0, 1.6, -0.5], [0, 1.44, -0.72]], [0.14, 0.32, 0.35, 0.28, 0.13], [0, 1, 0.5], 1.7, 0.14, -0.02),
      /* a ridge along its top, and plates below */
      rusty(plate([[-0.42, 0], [0.3, 0], [0.44, 0.02], [0.24, 0.16], [-0.1, 0.12]], 0.05).rotateY(-Math.PI / 2).translate(0, 2.05, 0)),
      ...both((side) => rusty(plate([[-0.4, 0.1], [0.34, 0.14], [0.26, -0.12], [-0.3, -0.16]], 0.03).rotateY(Math.PI / 2).rotateZ(side * -0.5).translate(side * 0.27, 1.38, -0.1), -0.2)),
      rusty(rod(0.075, 0.068, 0.36, 14)).applyMatrix4(bolted(PIPE[0], PIPE[1])),
    ],
    dark: [
      ...waist.dark ?? [], ball(0.3, 3).scale(0.95, 0.75, 1.75).translate(0, 1.56, -0.12), ...[-0.42, -0.16, 0.1, 0.34].map((z) => ring(0.27 - Math.abs(z + 0.05) * 0.2, 0.03).scale(1.05, 0.95, 1).translate(0, 1.52, z)),
      ...both((side) => [beam([side * 0.16, 1.3, 0.34], [side * 0.16, 1.28, -0.56], 0.05), bolt([side * 0.36, 1.58, -0.3], [side, 0, 0], 0.11, 0.18), ...beams([side * 0.1, 1.98, -0.12], [PIPE[2][0] + side * 0.1, 2.2, -0.68], [0, 0.06, 0], 2, 0.02)]).flat(),
      bolt(PIPE[1], lean, 0.085, 0.07), bolt(PIPE[2], lean, 0.07, 0.04), tube([PIPE[0], PIPE[1], PIPE[2]], [0.05, 0.05, 0.05], 12),
    ],
    steel: both((side) => [...gearAt([side * 0.4, 1.66, 0.14], [side, 0, 0.1], 0.13, 16), ...gearAt([side * 0.2, 1.24, -0.2], [side, 0, 0], 0.09, 12)]).flat(),
    blue: [
      ...waist.blue ?? [], ...both((side) => [0, 1, 2].map((index) => box(0.012, 0.045, 0.2).rotateX(-0.35).rotateZ(side * 0.62).translate(side * (0.3 + index * 0.034), 1.93 - index * 0.058, 0.2 - index * 0.015))).flat(),
      ...[-0.29, 0.22].map((z) => ring(0.275, 0.022).scale(1, 0.85, 1).translate(0, 1.54, z)),
    ],
    green: [ball(0.055, 3).translate(PIPE[2][0], PIPE[2][1], PIPE[2][2]), ...around(8, (angle) => rod(0.012, 0.012, 0.15, 5).translate(Math.cos(angle) * 0.056, 0.17, Math.sin(angle) * 0.056)).map((shape) => pointTo(shape, lean).translate(...PIPE[1]))],
  };
}
/** Puts something that stands in its middle between two places. */
function bolted(from: Point, to: Point) {
  const along: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const marker = new Spine([from, to], [1, 1], [1, 0, 0]).frame(0.5);
  return new Matrix4().makeBasis(marker.side, new Vector3(...along).normalize(), marker.side.clone().cross(new Vector3(...along).normalize())).setPosition(marker.at);
}

/** The belly, the chest and what connects them */
function torso(): Pieces<Surface> {
  const spine = vertebrae([[0, 2.16, 0.72], [0, 2.3, 0.7], [0, 2.44, 0.7]], 4, 0.032, 0.17);
  return {
    rust: [
      husk([[0, 1.72, 0.74], [0, 1.94, 0.74], [0, 2.12, 0.72], [0, 2.24, 0.7]], [0.13, 0.23, 0.19, 0.07], [0, 0, -1], 2.55, -0.05),
      ...[0, 1].map((index) => husk([[0, 1.86 + index * 0.13, 0.74], [0, 1.97 + index * 0.12, 0.74], [0, 2.06 + index * 0.1, 0.72]], [0.225 - index * 0.02, 0.245 - index * 0.03, 0.2 - index * 0.05], [0, 0, -1], 2.2, 0.3)),
      rusty(ball(0.17, 3).scale(1.15, 0.72, 0.85).translate(0, 2.54, 0.68)), ...both((side) => [rusty(box(0.1, 0.2, 0.2).rotateZ(side * -0.2).translate(side * 0.15, 2.52, 0.71)), rusty(turned([[0.05, -0.09], [0.06, 0], [0.05, 0.09]], 10).rotateZ(Math.PI / 2).translate(side * 0.25, 2.53, 0.69))]).flat(),
    ],
    dark: [
      ...spine.dark ?? [], ring(0.085, 0.022).rotateX(Math.PI / 2).translate(0, 2.65, 0.7), ...both((side) => [beam([side * 0.06, 2.47, 0.62], [side * 0.32, 2.12, 0.66], 0.026), beam([side * 0.2, 2.5, 0.62], [side * 0.3, 2.1, 0.7], 0.022), bolt([side * 0.34, 2.54, 0.68], [0, 1, 0], 0.055, 0.2)]).flat(),
    ],
    steel: both((side) => gearAt([side * 0.33, 2.08, 0.76], [side * 0.25, 0, 1], 0.085, 12).concat(gearAt([side * 0.23, 2.1, 0.8], [side * 0.25, 0, 1], 0.06, 10))).flat(),
    blue: [...spine.blue ?? [], tube([[0, 1.74, 0.75], [0, 1.94, 0.76], [0, 2.12, 0.73]], [0.1, 0.185, 0.13], 14), box(0.12, 0.13, 0.05).rotateX(-0.12).translate(0, 2.53, 0.815), rod(0.06, 0.075, 0.05, 14).translate(0, 2.65, 0.7)],
  };
}

function neck(): Pieces<Surface> {
  return vertebrae([[0, 2.66, 0.7], [0, 2.8, 0.7], [0, 2.93, 0.77], [0, 3.03, 0.88]], 6, 0.028, 0.13);
}

/** Its face is long and thin like that of an old skull. */
function head(): Pieces<Surface> {
  const eye = (at: Point, size: number, axis: Point) => ({ rim: pointTo(ring(size * 1.1, size * 0.3).rotateX(Math.PI / 2), axis).translate(...at), iris: ball(size, 2).translate(...at) });
  const eyes = both((side) => [eye([side * 0.052, 3.14, 1.055], 0.024, [side * 0.2, 0, 1]), eye([side * 0.185, 3.15, 0.99], 0.038, [side * 0.25, 0, 1])]).flat();
  return {
    rust: [
      rusty(ball(0.125, 3).scale(0.86, 1, 1).translate(0, 3.18, 0.94)), rusty(box(0.05, 0.05, 0.2).rotateX(0.45).translate(0, 3.285, 0.98), 0.3), rusty(tube([[0, 3.17, 1.03], [0, 3.08, 1.08], [0, 3.0, 1.09]], [0.04, 0.045, 0.028], 6)),
      ...both((side) => [rusty(tube([[side * 0.08, 3.1, 0.98], [side * 0.06, 3.0, 1.03], [side * 0.032, 2.88, 1.06]], [0.045, 0.034, 0.02], 6)), rusty(box(0.05, 0.03, 0.06).rotateZ(side * 0.35).translate(side * 0.05, 3.185, 1.05), 0.2)]).flat(),
      rusty(box(0.06, 0.035, 0.05).translate(0, 2.875, 1.055)),
    ],
    dark: [
      ...eyes.map(({ rim }) => rim), ball(0.08, 2).translate(0, 3.05, 0.96), ...gearAt([0.03, 3.33, 0.92], [0.2, 0, 1], 0.075, 14), ...both((side) => [
        ...gearAt([side * 0.185, 3.15, 0.965], [side * 0.25, 0, 1], 0.085, 14), ...gearAt([side * 0.27, 3.1, 0.93], [side * 0.3, 0, 1], 0.05, 10), ...gearAt([side * 0.155, 3.0, 0.97], [side * 0.2, 0, 1], 0.052, 10), ring(0.09, 0.014, Math.PI * 0.8).rotateZ(side > 0 ? -1.9 : 2.6).translate(side * 0.17, 3.0, 0.95),
        /* ears like the claws of a bat */
        tube([[side * 0.2, 3.2, 0.93], [side * 0.27, 3.29, 0.9], [side * 0.33, 3.34, 0.86]], [0.026, 0.026, 0.022], 6),
        ...([[0.52, 3.35], [0.49, 3.27], [0.43, 3.17], [0.37, 3.07]] as const).map(([x, y], index) => curved([[side * (0.27 + index * 0.012), 3.3 - index * 0.035, 0.89], [side * (0.27 + (x - 0.27) * 0.45), y + 0.045 - index * 0.012, 0.87], [side * (0.27 + (x - 0.27) * 0.8), y + 0.03, 0.84], [side * x, y - 0.03, 0.8]], 0.019, 5)),
      ]).flat(),
    ],
    steel: [],
    blue: [...eyes.map(({ iris }) => iris), ...both((side) => box(0.012, 0.075, 0.03).rotateZ(side * 0.3).translate(side * 0.055, 3.04, 1.055))],
  };
}

/** A long arm that it walks on: two plates, open beams between them, and three claws */
function arm(side: 1 | -1): Pieces<Surface> {
  const at = (x: number, y: number, z: number): Point => [x * side, y, z];
  const out: Point = [side, 0, 0];
  const claws = [0.55, 2.35, 4.4].map((angle) => {
    const reach = (far: number, y: number): Point => [side * 0.98 + Math.cos(angle) * side * far, y, 1.1 + Math.sin(angle) * far];
    return { arm: tube([reach(0.02, 0.33), reach(0.09, 0.24), reach(0.17, 0.27)], [0.034, 0.03, 0.028], 6), joint: bolt(reach(0.18, 0.27), [-Math.sin(angle) * side, 0, Math.cos(angle)], 0.042, 0.075), claw: curved([reach(0.18, 0.27), reach(0.235, 0.2), reach(0.245, 0.1), reach(0.22, 0)], 0.03, 5) };
  });
  return {
    rust: [
      husk([at(0.66, 2.68, 0.6), at(0.78, 2.5, 0.54), at(0.88, 2.24, 0.56), at(0.9, 2.02, 0.64)], [0.09, 0.15, 0.115, 0.06], [side * 0.8, 0.4, -0.5], 2.15, 0.22),
      husk([at(0.93, 1.5, 0.84), at(0.96, 1.24, 0.95), at(0.97, 1.0, 1.02)], [0.105, 0.135, 0.085], [side * 0.4, 0, 0.9], 2.75, 0.1),
      rusty(tube([at(0.97, 0.9, 1.04), at(0.99, 0.68, 1.07), at(0.98, 0.5, 1.09), at(0.98, 0.33, 1.1)], [0.05, 0.082, 0.058, 0.05], 9)), ...claws.map(({ joint }) => rusty(joint)),
    ],
    dark: [
      ...beams(at(0.34, 2.54, 0.68), at(0.7, 2.5, 0.62), [0, 0.075, 0]), bolt(at(0.72, 2.5, 0.62), [0, 0.2, 1], 0.06, 0.16), bolt(at(0.9, 1.98, 0.66), out, 0.06, 0.24), ...beams(at(0.9, 1.98, 0.66), at(0.93, 1.5, 0.84), [0.075, 0, 0], 3, 0.024),
      bolt(at(0.93, 1.5, 0.84), out, 0.055, 0.26), bolt(at(0.97, 0.94, 1.03), out, 0.055, 0.15), ...claws.flatMap(({ arm: bone, claw }) => [bone, claw]), ball(0.055, 2).translate(...at(0.98, 0.3, 1.1)),
      ...gearAt(at(1.05, 1.98, 0.66), out, 0.075, 12), ...gearAt(at(0.8, 1.74, 0.75), out, 0.07, 12), ...gearAt(at(1.07, 1.5, 0.84), out, 0.07, 12),
    ],
    steel: [beam(at(0.93, 1.94, 0.68), at(0.95, 1.52, 0.84), 0.022), ...gearAt(at(0.78, 1.98, 0.66), out, 0.062, 12)],
    blue: [bolt(at(1.09, 1.26, 0.96), out, 0.045, 0.03), ...[-0.04, 0.04].map((x) => pointTo(ring(0.057, 0.012).rotateX(Math.PI / 2), out).translate(side * 0.97 + x, 0.94, 1.03))],
  };
}

/** A small arm at the belly. The right one holds a knife, the left one has a saw. */
function tool(side: 1 | -1): Pieces<Surface> {
  const at = (x: number, y: number, z: number): Point => [x * side, y, z];
  const fingers = [-0.035, 0, 0.035].map((x) => curved([at(0.45 + x, 1.6, 0.93), at(0.45 + x * 1.7, 1.54, 0.98), at(0.45 + x * 1.7, 1.48, 0.98), at(0.45 + x, 1.43, 0.95)], 0.015, 5));
  return {
    rust: [rusty(tube([at(0.42, 2.02, 0.8), at(0.45, 1.9, 0.83), at(0.45, 1.76, 0.88), at(0.45, 1.68, 0.91)], [0.05, 0.058, 0.046, 0.03], 8)), rusty(ball(0.036, 2).translate(...at(0.45, 1.64, 0.92)))],
    dark: [beam(at(0.32, 2.08, 0.76), at(0.43, 2.02, 0.8), 0.035), ...fingers, bolt(at(0.42, 2.02, 0.8), [0, 0, 1], 0.04, 0.13)],
    steel: side < 0
      ? [plate([[-0.03, 0], [0.03, 0], [0.036, -0.42], [-0.036, -0.42]], 0.012).rotateY(0.4).translate(...at(0.45, 1.5, 0.96)), rod(0.014, 0.014, 0.1, 6).translate(...at(0.45, 1.52, 0.96))]
      : gearAt(at(0.45, 1.4, 0.97), [1, 0, 0.3], 0.075, 9, true),
    blue: [],
  };
}

/** A leg with spiked wheels at its knee, and a hand instead of a foot */
function leg(side: 1 | -1): Pieces<Surface> {
  const at = (x: number, y: number, z: number): Point => [x * side, y, z];
  const out: Point = [side * 0.25, 0.1, 1];
  const fingers = [-0.13, -0.045, 0.045, 0.13].map((x, index) => {
    const far = 0.02 - Math.abs(index - 1.4) * 0.03;
    return [[at(1.3 + x * 0.7, 0.2, 0.1 + far), at(1.3 + x, 0.24, 0.2 + far)], [at(1.3 + x, 0.24, 0.2 + far), at(1.3 + x * 1.15, 0.13, 0.3 + far)], [at(1.3 + x * 1.15, 0.13, 0.3 + far), at(1.3 + x * 1.2, 0, 0.32 + far)]] as [Point, Point][];
  });
  fingers.push([[at(1.17, 0.18, -0.06), at(1.06, 0.2, 0)], [at(1.06, 0.2, 0), at(1.0, 0.1, 0.06)], [at(1.0, 0.1, 0.06), at(1.0, 0, 0.08)]]);
  return {
    rust: [
      husk([at(0.24, 1.6, -0.26), at(0.48, 1.66, -0.38), at(0.7, 1.58, -0.48), at(0.86, 1.48, -0.52)], [0.16, 0.2, 0.14, 0.09], [0, 1, 0.2], 2.45, 0),
      husk([at(1.15, 1.3, -0.4), at(1.2, 1.0, -0.38), at(1.25, 0.66, -0.3), at(1.28, 0.36, -0.2)], [0.13, 0.18, 0.12, 0.07], [side * 0.3, 0.2, 1], 2.3, 0.24),
      rusty(plate([[-0.1, 0], [0.1, -0.02], [0.05, 0.16], [-0.02, 0.32]], 0.03).rotateX(0.35).translate(...at(1.13, 1.3, -0.2))),
      /* the hand */
      rusty(ball(0.17, 3).scale(0.95, 0.5, 1.15).rotateX(0.25).translate(...at(1.3, 0.24, -0.03))), ...fingers.flatMap(([first, second]) => [rusty(tube([first[0], first[1]], [0.04, 0.036], 7)), rusty(tube([second[0], second[1]], [0.036, 0.028], 7))]),
    ],
    dark: [
      ...beams(at(0.88, 1.48, -0.52), at(1.14, 1.36, -0.46), [0, 0.09, 0.02], 3, 0.026), ...beams(at(0.88, 1.48, -0.44), at(1.14, 1.36, -0.38), [0, 0.09, 0.02], 2, 0.026), bolt(at(0.88, 1.48, -0.5), out, 0.07, 0.24), bolt(at(1.15, 1.34, -0.42), out, 0.065, 0.28), bolt(at(1.28, 0.36, -0.2), [side, 0, 0], 0.062, 0.2),
      tube([at(1.16, 1.28, -0.4), at(1.22, 0.9, -0.36), at(1.28, 0.38, -0.2)], [0.055, 0.055, 0.045], 8), ball(0.1, 3).scale(1, 0.6, 1).translate(...at(1.3, 0.31, -0.07)), ...fingers.flatMap(([, second, third]) => [ball(0.036, 2).translate(...second[0]), ball(0.03, 2).translate(...third[0]), tube([third[0], third[1]], [0.027, 0.003], 6)]),
    ],
    steel: [...gearAt(at(0.88, 1.48, -0.37), out, 0.12, 18), ...gearAt(at(1.19, 1.38, -0.27), out, 0.095, 8, true), ...gearAt(at(1.07, 1.26, -0.29), out, 0.08, 7, true)],
    blue: [pointTo(ring(0.073, 0.013).rotateX(Math.PI / 2), out).translate(...at(0.87, 1.48, -0.55)), bolt(at(0.6, 1.47, -0.33), [0, -0.4, 1], 0.04, 0.03)],
  };
}

/** They walk like a spider, and the arms are raised for a strike. */
const reaching = (side: 1 | -1): Motion => (part: Group, { strike }: Moment) => {
  part.rotation.x = -strike * (side > 0 ? 0.95 : 0.7);
};

export function mama(scale: number): Sculpture {
  const part = jointed<Surface>({
    rust: painted({ roughness: 0.55, metalness: 0.5 }, { contrast: 0.75, depth: 0.7 }), dark: metal(0x2c2320, { roughness: 0.5 }), steel: metal(0x77716a), blue: glowing(0x1468ff, 1.5), green: glowing(0x58f040, 1.6),
  });
  const [waist, throat]: [Point, Point] = [[0, 1.6, 0.5], [0, 2.64, 0.7]];
  const wheel = (side: 1 | -1): Limb => ({
    at: [side * 0.36, 2.66 - waist[1], 0.7 - waist[2]], shapes: [], limbs: [{ motion: turning(side * 0.9), shapes: [[metal(0x33241f), ring(0.13, 0.017).rotateX(Math.PI / 2), rod(0.035, 0.035, 0.06, 10), ...around(5, (angle) => box(0.12, 0.018, 0.022).translate(0.065, 0, 0).rotateY(angle))]] }],
  });
  return new Sculpture({
    height: 3.35,
    motion: (body, { time }) => { body.position.y = Math.sin(time * 1.4) * 0.012; },
    limbs: [
      { ...part([0, 0, 0], undefined, hull()), flames: [{ at: [PIPE[2][0], PIPE[2][1], PIPE[2][2]], width: 0.2, height: 0.3, colors: [0xffd23a, 0xff8a10], opacity: 0.95, speed: 1.6, isFire: true }, { at: [PIPE[2][0], PIPE[2][1] + 0.1, PIPE[2][2]], width: 0.4, height: 0.9, colors: [0x3a3632, 0x5a5650], opacity: 0.28 }] },
      {
        ...part(waist, all(waving("y", 0.04, 0.7), waving("z", 0.012, 1.1)), torso()), limbs: [
          { ...part(throat, all(nodding(0.25), waving("z", 0.05, 0.8)), neck(), waist), limbs: [part([0, 3.05, 0.92], nodding(0.35), head(), throat)] },
          ...both((side) => part([side * 0.36, 2.54, 0.68], all(crawling(side > 0 ? 0 : Math.PI, side), reaching(side)), arm(side), waist)),
          ...both((side) => part([side * 0.33, 2.06, 0.76], waving("x", 0.18, 1.7, side), tool(side), waist)),
          ...both(wheel),
        ],
      },
      ...both((side) => part([side * 0.36, 1.6, -0.3], crawling(side > 0 ? Math.PI : 0, side), leg(side))),
    ],
  }, scale);
}
