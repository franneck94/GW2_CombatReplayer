/*
 * Boneskinner: a hunched hunter whose ribs and spine lie outside of its dark sinews, with the skull of a deer, antlers as wide as it is long
 * and green fire in its jaws. After docs/bosses/real_boss_models/boneskinner.png.
 */
import { Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { boulder, cone, join, plate, ring, shard, tube } from "../../figure/geometry.ts";
import { burning, glowing, metal, rough } from "../creature.ts";
import { around, both, nodding, Sculpture, stepping, waving, type Limb } from "../sculpture.ts";
import { curved, mirrored, type Point } from "./bones.ts";

const materials = () => ({
  hide: rough(0x2a2627, { roughness: 0.8 }, { contrast: 1.3, depth: 1.4, grain: [1, 0.25, 1] }),
  sinew: rough(0x45413c, { roughness: 0.7 }, { contrast: 1.2, depth: 1.2, grain: [1, 0.25, 1] }),
  bone: rough(0x8c947a, { roughness: 0.75 }, { contrast: 1.2, depth: 1.2 }),
  horn: rough(0x39372d, { roughness: 0.5, metalness: 0.2 }, { contrast: 1.1, grain: [1, 0.3, 1] }),
  claw: metal(0x121110, { roughness: 0.3, metalness: 0.6 }),
  rag: rough(0x70401a, { roughness: 0.9 }),
  tatter: rough(0x0b0a0d, { roughness: 1 }),
  fire: burning(0x3fc20c, 0x0c2206, 0.35, 0.55),
  light: glowing(0x8cf030, 1.2),
});
type Materials = ReturnType<typeof materials>;

/** A muscle of many fibres: thin strands that lie around a thicker one and cross it a bit */
function strands(points: Point[], radii: number[], seed: number, count = 6): BufferGeometry[] {
  const random = createRandom(seed);
  return around(count, (angle) => {
    const turn = angle + random();
    return tube(points.map(([x, y, z], index): Point => {
      const out = radii[index] * 0.72;
      const at = turn + index * 0.6;
      return [x + Math.cos(at) * out, y, z + Math.sin(at) * out];
    }), radii.map((radius) => radius * 0.46), 5);
  });
}

/** A splint of bone that lies on a limb, pointed at both ends */
const splint = (points: Point[], radius: number) => tube(points, [0.006, radius, radius * 0.8, 0.006].slice(0, points.length === 4 ? 4 : 3), 6);

/** A hand or a foot with long toes that end in black claws. It points to the front. */
function paw([x, y, z]: Point, side: 1 | -1, size: number): { sinew: BufferGeometry[]; bone: BufferGeometry[]; claw: BufferGeometry[] } {
  const toes = [-1.5, -0.5, 0.5, 1.5].map((index) => {
    const spread = index * 0.075 * size + side * 0.02;
    const knuckle: Point = [x + spread * 1.5, y - 0.02 * size, z + (0.2 - Math.abs(index) * 0.025) * size];
    const tip: Point = [x + spread * 2.2, y - 0.1 * size, z + (0.34 - Math.abs(index) * 0.04) * size];
    return {
      sinew: tube([[x + spread * 0.3, y, z], knuckle, tip], [0.06 * size, 0.045 * size, 0.032 * size], 6),
      bone: splint([[x + spread * 0.5, y + 0.05 * size, z + 0.02], [knuckle[0], knuckle[1] + 0.045 * size, knuckle[2]], tip], 0.018 * size),
      claw: curved([tip, [tip[0] + spread * 0.2, tip[1] + 0.03 * size, tip[2] + 0.13 * size], [tip[0] + spread * 0.3, y - 0.135 * size, tip[2] + 0.2 * size]], 0.033 * size, 6),
    };
  });
  return {
    sinew: [boulder(0.24 * size, 0.15 * size, 0.24 * size, 510, 0.2, 3).translate(x, y, z), ...toes.map((toe) => toe.sinew)],
    bone: toes.map((toe) => toe.bone),
    claw: toes.map((toe) => toe.claw),
  };
}

/** The front legs are long and strong, and their elbows point to the back. */
function frontLeg(m: Materials, side: 1 | -1): Limb {
  const line = mirrored([[0, 0, 0], [0.3, -0.62, -0.3], [0.34, -1.2, 0.18], [0.35, -1.48, 0.38]], side);
  const [shoulder, elbow, wrist] = line;
  const hand = paw(line[3], side, 1.15);
  return {
    at: [side * 0.44, 1.62, 0.34], motion: stepping(side > 0 ? 0 : 1, 0.32),
    shapes: [
      [m.hide, ...strands([shoulder, elbow], [0.29, 0.16], 520 + side, 7), tube(line.slice(0, 3), [0.24, 0.135, 0.095], 8), boulder(0.56, 0.66, 0.62, 522 + side, 0.2, 4).translate(side * 0.02, -0.04, -0.02)],
      [m.sinew, ...strands([elbow, wrist], [0.18, 0.12], 524 + side, 5), tube([elbow, wrist, line[3]], [0.13, 0.095, 0.11], 7), ...hand.sinew],
      [m.bone,
        splint([[side * 0.1, 0.1, 0.12], [side * 0.34, -0.3, -0.05], [side * 0.36, -0.62, -0.2]], 0.065),
        splint([[side * 0.42, -0.62, -0.26], [side * 0.45, -0.88, -0.02], [side * 0.42, -1.16, 0.24]], 0.06),
        splint([[side * 0.26, -0.66, -0.24], [side * 0.25, -0.92, 0.04], [side * 0.3, -1.2, 0.27]], 0.038),
        /* the spur of its elbow */
        curved([[side * 0.3, -0.6, -0.34], [side * 0.38, -0.46, -0.56], [side * 0.46, -0.24, -0.66]], 0.055, 6),
        ...hand.bone],
      [m.horn, ring(0.105, 0.028).rotateX(Math.PI / 2 - 0.5).translate(side * 0.34, -1.14, 0.14)],
      [m.claw, ...hand.claw],
    ],
  };
}

/** The hind legs are crouched, with the knee to the front and the heel high up. */
function hindLeg(m: Materials, side: 1 | -1): Limb {
  const line = mirrored([[0, 0, 0], [0.12, -0.52, 0.16], [0.16, -0.82, -0.6], [0.18, -1.4, -0.3]], side);
  const [hip, knee, heel, foot] = line;
  const toes = paw(foot, side, 1.05);
  return {
    at: [side * 0.29, 1.56, -0.76], motion: stepping(side > 0 ? 1 : 0, 0.32),
    shapes: [
      [m.hide, ...strands([hip, knee], [0.3, 0.16], 530 + side, 7), tube([hip, knee], [0.25, 0.14], 8), boulder(0.46, 0.64, 0.62, 532 + side, 0.2, 4).translate(side * 0.02, -0.14, 0.04)],
      [m.sinew, ...strands([knee, heel], [0.16, 0.11], 534 + side, 5), tube([knee, heel, foot], [0.125, 0.095, 0.1], 7), ...toes.sinew],
      [m.bone,
        splint([[side * 0.14, 0.06, 0.02], [side * 0.27, -0.22, 0.14], [side * 0.2, -0.5, 0.26]], 0.055),
        splint([[side * 0.2, -0.56, 0.12], [side * 0.26, -0.68, -0.2], [side * 0.22, -0.8, -0.56]], 0.048),
        splint([[side * 0.2, -0.86, -0.64], [side * 0.22, -1.12, -0.5], [side * 0.2, -1.34, -0.33]], 0.04),
        curved([[side * 0.16, -0.82, -0.66], [side * 0.18, -0.74, -0.84], [side * 0.2, -0.56, -0.9]], 0.045, 6),
        ...toes.bone],
      [m.horn, ring(0.1, 0.026).rotateX(1.15).translate(side * 0.165, -0.95, -0.53)],
      [m.claw, ...toes.claw],
    ],
  };
}

/** One of the stubs of bone that stand on its spine, thicker at its end */
function stub(from: Point, to: Point, radius: number): BufferGeometry {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const before = start.clone().lerp(end, 0.82).toArray() as Point;
  return tube([from, before, to], [radius, radius * 0.6, radius * 0.95], 6);
}

/** Jagged black shapes that hang in the air behind its shoulders */
function tatters(seed: number): BufferGeometry[] {
  const random = createRandom(seed);
  return Array.from({ length: 16 }, (_, index) => {
    const side = index % 2 ? 1 : -1;
    const points: Point[] = [[side * (0.2 + random() * 0.25), 1.85 + random() * 0.15, 0.3 - random() * 0.9]];
    for (let step = 1; step < 4; step++) {
      const [x, y, z] = points[step - 1];
      points.push([x + side * (random() * 0.3), y + (random() - 0.3) * 0.32, z - 0.08 - random() * 0.24]);
    }
    return join(...points.slice(1).map((to, step) => tube([points[step], to], [0.032 - step * 0.009, 0.022 - step * 0.009], 3)));
  });
}

function body(m: Materials): Limb["shapes"] {
  /* from the neck over the high shoulders down to the root of its tail */
  const spine: Point[] = [[0, 1.66, 0.74], [0, 1.94, 0.3], [0, 1.9, -0.18], [0, 1.74, -0.62], [0, 1.54, -0.9], [0, 1.18, -1.08]];
  /* ribs from the spine around its chest, shorter and closer to the back */
  const ribs = both((side) => [0, 1, 2, 3, 4, 5].map((index) => {
    const z = 0.55 - index * 0.17;
    const width = [0.66, 0.76, 0.75, 0.62, 0.44, 0.3][index];
    return tube([[side * 0.08, 2.06 - index * 0.045, z], [side * width * 0.9, 1.87 - index * 0.025, z - 0.04], [side * width, 1.52 + index * 0.02, z + 0.05], [side * width * 0.52, 1.16 + index * 0.08, z + 0.24]], [0.035, 0.068, 0.056, 0.008], 6);
  })).flat();
  const stubs = [
    /* the long ones over its shoulders lean to the front */
    ...[[0.66, 1.83, 0.34, 0.42], [0.45, 1.97, 0.2, 0.46], [0.22, 2.0, 0.08, 0.44], [0.0, 1.99, -0.02, 0.34]].flatMap(([z, y, lean, length]) => [
      stub([0, y - 0.08, z], [0, y + length, z + lean], 0.05),
      ...both((side) => stub([side * 0.14, y - 0.14, z - 0.03], [side * (0.3 + lean * 0.4), y + length * 0.62, z + lean * 0.6], 0.036)),
    ]),
    ...[[-0.18, 1.92], [-0.35, 1.86], [-0.52, 1.8], [-0.68, 1.72], [-0.82, 1.64], [-0.94, 1.52], [-1.02, 1.38], [-1.07, 1.24]].map(([z, y], index) => stub([0, y, z], [0, y + 0.19 - index * 0.012, z - 0.04 - index * 0.012], 0.033)),
  ];
  /* the two wings of its pelvis */
  const pelvis = both((side) => join(
    plate([[0, 0.14], [side * 0.2, 0.24], [side * 0.3, 0.06], [side * 0.13, -0.04], [side * 0.11, -0.3], [side * 0.03, -0.24]], 0.07, 0.025).rotateX(-0.62).translate(side * 0.05, 1.7, -0.95),
    tube([[side * 0.22, 1.85, -0.78], [side * 0.34, 1.62, -0.8], [side * 0.28, 1.34, -0.66]], [0.02, 0.045, 0.012], 6),
  ));
  return [
    [m.hide,
      boulder(1.02, 0.98, 1.04, 501, 0.18).translate(0, 1.64, 0.2),
      /* its waist is thin */
      tube([[0, 1.66, 0], [0, 1.66, -0.42], [0, 1.6, -0.72]], [0.28, 0.17, 0.2], 9),
      boulder(0.56, 0.5, 0.56, 502, 0.18, 4).translate(0, 1.56, -0.78),
      tube([[0, 1.74, 0.45], [0, 1.6, 0.82], [0, 1.44, 1.02]], [0.3, 0.2, 0.15], 9),
      ...both((side) => boulder(0.56, 0.62, 0.72, 503 + side, 0.2, 4).translate(side * 0.38, 1.8, 0.26))],
    [m.sinew, ...strands([[0, 1.72, 0.02], [0, 1.66, -0.4], [0, 1.6, -0.7]], [0.26, 0.17, 0.2], 505, 8), ...strands([[0, 1.72, 0.5], [0, 1.58, 0.82], [0, 1.42, 1.02]], [0.24, 0.17, 0.13], 506, 7), ...both((side) => tube([[side * 0.3, 1.9, 0.3], [side * 0.2, 1.3, 0.48], [side * 0.06, 1.16, 0.2]], [0.09, 0.1, 0.04], 7))],
    [m.bone,
      ...ribs, ...stubs, ...pelvis,
      tube(spine, [0.05, 0.085, 0.085, 0.075, 0.065, 0.04], 7),
      ...[...Array(11).keys()].map((index) => boulder(0.17, 0.075, 0.1, 540 + index, 0.3, 2).translate(0, [1.98, 2.0, 2.0, 1.97, 1.92, 1.86, 1.8, 1.72, 1.64, 1.5, 1.34][index], [0.36, 0.2, 0.04, -0.14, -0.31, -0.48, -0.62, -0.75, -0.87, -0.97, -1.04][index])),
      /* plates on the shoulders and the breast bone */
      ...both((side) => join(
        plate([[0, 0.24], [side * 0.14, 0.12], [side * 0.1, -0.16], [0, -0.26], [-side * 0.06, -0.02]], 0.06, 0.022).rotateY(side * 1.25).rotateZ(-side * 0.4).translate(side * 0.68, 1.86, 0.4),
        splint([[side * 0.36, 2.1, 0.46], [side * 0.66, 1.86, 0.62], [side * 0.6, 1.52, 0.6]], 0.065),
      )),
      splint([[0, 1.62, 0.66], [0, 1.34, 0.6], [0, 1.12, 0.32]], 0.07)],
    /* rags of its prey between the shoulders */
    [m.rag, ...both((side) => [0, 1, 2].map((index) => plate([[-0.035, 0.06], [0.045, 0.09], [0.02, -0.05], [0.05, -0.17 - index * 0.02], [-0.02, -0.08], [-0.05, -0.13]], 0.008).rotateY(side * 1.1).rotateZ(side * (0.5 - index * 0.3)).translate(side * (0.52 + index * 0.03), 1.92 - index * 0.12, 0.42 - index * 0.28))).flat()],
    [m.tatter, ...tatters(560)],
  ];
}

/** The antlers of one side: a wide one, one that stands up over the brow, and a low one that sticks out. They are relative to the neck. */
function antlers(side: 1 | -1): { horn: BufferGeometry[]; bone: BufferGeometry[] } {
  const branches: { points: Point[]; radius: number }[] = [
    { points: [[0.14, -0.02, 0.14], [0.5, 0.14, 0.06], [0.9, 0.36, 0.1], [1.2, 0.72, 0.28], [1.24, 1.04, 0.52]], radius: 0.12 },
    { points: [[0.1, 0.04, 0.2], [0.26, 0.4, 0.14], [0.4, 0.78, 0.24], [0.34, 1.06, 0.5], [0.18, 1.14, 0.7]], radius: 0.1 },
    { points: [[0.16, -0.12, 0.1], [0.56, -0.2, 0.0], [0.96, -0.2, 0.04], [1.3, -0.04, 0.18]], radius: 0.085 },
  ];
  /* smaller tines on them */
  const tines: [from: Point, to: Point, radius: number][] = [
    [[0.54, 0.16, 0.07], [0.6, 0.52, 0.02], 0.055], [[0.92, 0.38, 0.11], [1.28, 0.36, 0.06], 0.05], [[1.1, 0.58, 0.2], [0.9, 0.88, 0.22], 0.042],
    [[0.34, 0.62, 0.19], [0.62, 0.84, 0.1], 0.042], [[0.62, -0.2, 0.0], [0.72, -0.46, 0.06], 0.04], [[0.98, -0.19, 0.05], [1.14, 0.1, -0.08], 0.035],
  ];
  return {
    horn: [
      ...branches.map(({ points, radius }) => {
        const line = mirrored(points.slice(0, -1), side);
        return tube(line, line.map((_, index) => radius * (1 - (index / points.length) * 0.75)), 8);
      }),
      ...tines.map(([from, to, radius]) => curved(mirrored([from, [(from[0] + to[0]) / 2 + 0.03, (from[1] + to[1]) / 2 - 0.02, (from[2] + to[2]) / 2], to], side), radius, 6)),
      /* bark around the thick ends */
      ...branches.flatMap(({ points: [from, next], radius }) => {
        const [start, end] = [new Vector3(...from), new Vector3(...next)];
        return [0.35, 0.8].map((part) => {
          const [x, y, z] = start.clone().lerp(end, part).toArray();
          return boulder(radius * 2.3, radius * 1.7, radius * 2.3, 570 + Math.round(part * 10), 0.3, 2).translate(x * side, y, z);
        });
      }),
    ],
    /* the tips are pale */
    bone: branches.map(({ points, radius }) => {
      const [before, tip] = mirrored(points.slice(-2), side);
      return tube([before, tip], [radius * (1 - ((points.length - 2) / points.length) * 0.75), 0.004], 8);
    }),
  };
}

/** A long skull with open jaws, and everything green in it */
function head(m: Materials): Limb["shapes"] {
  const horns = both(antlers);
  /* teeth along both jaws */
  const upper = both((side) => [0, 1, 2, 3, 4, 5].map((index) => cone(0.018, 0.1 - index * 0.006, 4).rotateX(Math.PI).translate(side * (0.14 - index * 0.018), -0.34 - index * 0.066, 0.42 + index * 0.08))).flat();
  const lower = both((side) => [0, 1, 2, 3, 4].map((index) => cone(0.016, 0.085, 4).rotateZ(side * 0.35).rotateX(-0.5).translate(side * (0.145 - index * 0.024), -0.58 - index * 0.09, 0.31 + index * 0.055))).flat();
  return [
    [m.bone,
      tube([[0, -0.02, 0.06], [0, -0.14, 0.34], [0, -0.34, 0.54], [0, -0.52, 0.72], [0, -0.66, 0.9]], [0.2, 0.2, 0.11, 0.075, 0.04], 8),
      /* brows, cheek bones and the bridge of the nose */
      ...both((side) => join(
        tube([[side * 0.04, -0.03, 0.34], [side * 0.19, -0.08, 0.42], [side * 0.24, -0.24, 0.34]], [0.045, 0.062, 0.035], 6),
        tube([[side * 0.23, -0.22, 0.32], [side * 0.2, -0.38, 0.42], [side * 0.09, -0.44, 0.6]], [0.04, 0.042, 0.02], 6),
        boulder(0.11, 0.1, 0.12, 580 + side, 0.3, 2).translate(side * 0.055, -0.66, 0.9),
      )),
      splint([[0, -0.05, 0.3], [0, -0.3, 0.62], [0, -0.6, 0.9]], 0.05),
      /* the two bones of the lower jaw meet at the chin */
      ...both((side) => tube([[side * 0.18, -0.3, 0.14], [side * 0.19, -0.58, 0.26], [side * 0.11, -0.86, 0.44], [side * 0.02, -1.06, 0.58]], [0.07, 0.052, 0.042, 0.022], 7)),
      boulder(0.1, 0.13, 0.11, 583, 0.3, 2).translate(0, -1.07, 0.59),
      ...upper, ...lower,
      ...horns.flatMap((side) => side.bone)],
    [m.horn, ...horns.flatMap((side) => side.horn), ...both((side) => curved([[side * 0.2, -0.4, 0.16], [side * 0.33, -0.56, 0.14], [side * 0.34, -0.74, 0.22]], 0.035, 5))],
    [m.hide, boulder(0.36, 0.3, 0.32, 584, 0.25, 3).translate(0, 0, 0.04), ...both((side) => boulder(0.11, 0.1, 0.07, 585, 0.2, 2).translate(side * 0.155, -0.18, 0.445))],
    [m.light, ...both((side) => shard(0.085, 0.1, 0.07, 6).rotateZ(side * 0.5).translate(side * 0.165, -0.175, 0.485))],
    /* the fire that fills its jaws and drips from them */
    [m.fire,
      tube([[0, -0.3, 0.2], [0, -0.55, 0.38], [0, -0.8, 0.5], [0, -1.02, 0.56]], [0.13, 0.11, 0.075, 0.025], 8),
      ...both((side) => join(...[0, 1, 2].map((index) => shard(0.07, 0.3 - index * 0.04, 0.05, 4).rotateX(Math.PI - 0.5).rotateZ(side * 0.2).translate(side * (0.12 - index * 0.025), -0.62 - index * 0.16, 0.24 + index * 0.1)))),
    ],
  ];
}

export function boneskinner(scale: number): Sculpture {
  const m = materials();
  return new Sculpture({
    height: 2.55,
    limbs: [
      { shapes: body(m) },
      frontLeg(m, 1), frontLeg(m, -1), hindLeg(m, 1), hindLeg(m, -1),
      { at: [0, 1.42, 1], motion: nodding(0.45), shapes: head(m) },
      { at: [0, 1.18, -1.08], motion: waving("y", 0.22, 0.9), shapes: [[m.hide, tube([[0, 0, 0], [0, -0.2, -0.2], [0, -0.3, -0.46]], [0.075, 0.04, 0.004], 6)], [m.bone, ...[0, 1, 2].map((index) => boulder(0.09 - index * 0.018, 0.06, 0.08, 590 + index, 0.3, 2).translate(0, -0.03 - index * 0.085, -0.07 - index * 0.12))]] },
    ],
  }, scale);
}
