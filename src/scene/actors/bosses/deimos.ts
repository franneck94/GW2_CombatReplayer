/*
 * Deimos: a hunched giant under a mane of bony plates, which ends in four horns with lanterns on them. Pale arms of prisoners grow around his chest,
 * and he holds a mace on a chain in each fist. All places were measured in the game and are in meters.
 * In the Lonely Tower he has no prisoners and no maces, but two more arms with claws like scythes.
 */
import { CatmullRomCurve3, Color, CubicInterpolant, Group, MathUtils, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import { boulder, cone, join, loft, mirror, ring, rod, surface, tinted, tube, type Gradient, type Station } from "../../figure/geometry.ts";
import type { ActorPose, Body } from "../body.ts";
import { glowing, metal, painted } from "../creature.ts";
import { Flail } from "../flail.ts";
import { all, around, both, nodding, Sculpture, waving, type Limb, type Motion } from "../sculpture.ts";
import { chain, mirrored, type Point } from "./bones.ts";
import { collect, jointed, type Pieces } from "./traced.ts";

const HEIGHT = 9.84;
const WAIST: Point = [0, 4.01, -1.34];
const NECK: Point = [0, 6.73, 0.81];
/** He stands with his legs far apart: the left one is in front and the right one behind. */
const LEFT_HIP: Point = [0.84, 3.83, -1.36];
const RIGHT_HIP: Point = [-0.63, 3.74, -1.66];
const SHOULDER: Point = [1.2, 6.3, 0.2];
const FIST: Point = [3.2, 5.05, 1.6];
/** From his fist to the middle of the mace, and the radius of its body */
const MACE = { chain: 3.7, radius: 0.62 };

const BONE: Gradient = [[0, 0x17110f], [0.35, 0x33271f], [0.8, 0x503d2f], [1, 0x8c7558]];
const IVORY: Gradient = [[0, 0x4a3528], [0.3, 0x9a7c5e], [0.7, 0xd8c8b0], [1, 0xefe6d6]];
const ARMOR: Gradient = [[0, 0x1f1c19], [0.6, 0x3a332c], [1, 0x7a654c]];
const PALE: Gradient = [[0, 0xa87f7a], [0.4, 0xc8aca8], [0.8, 0xb8a0a2], [1, 0x574c54]];

/* ---- shapes ---- */

const vector = (point: Point) => new Vector3(...point);
const solid = (color: number) => (geometry: BufferGeometry) => tinted(geometry, () => [0, [[0, color]]]);
/** Paints a shape between two places */
function shaded(geometry: BufferGeometry, from: Point, to: Point, gradient: Gradient): BufferGeometry {
  const way = vector(to).sub(vector(from));
  const [length, start] = [way.lengthSq(), vector(from).dot(way)];
  return tinted(geometry, (x, y, z) => [(x * way.x + y * way.y + z * way.z - start) / length, gradient]);
}

const LEAF_ROWS = 5;
/** A long pointed plate with a ridge. Its broad side looks to a direction, and the bend lifts its tip to that side. */
function leaf(from: Point, to: Point, facing: Vector3, width: number, bend = 0, gradient = BONE): BufferGeometry {
  const along = vector(to).sub(vector(from));
  const length = along.length();
  const up = along.normalize();
  const out = facing.clone().projectOnPlane(up).normalize();
  const white = new Color(0xffffff);
  const geometry = surface(4, LEAF_ROWS, (u, v) => {
    const wide = (width / 2) * Math.min(1, 0.6 + v * 1.7) * (1 - v ** 2.4) + 0.004;
    const corner = Math.round(u * 4) % 4;
    return [[[wide, 0, -wide, 0][corner], length * v, v * v * bend + [0, -wide * 0.25, 0, wide * 0.45][corner]], white];
  });
  return tinted(geometry, (_, y) => [y / length, gradient]).applyMatrix4(new Matrix4().makeBasis(new Vector3().crossVectors(up, out), up, out).setPosition(...from));
}

/** Plates that lie over each other around a line like the scales of a cone, with their tips to its end. They cover a part of it, and a filter leaves some out. */
function scales(line: Point[], radii: number[], rows: number, count: number, width: number, length: number, reach: number, isThere: (out: Vector3, part: number) => boolean): BufferGeometry[] {
  const curve = new CatmullRomCurve3(line.map(vector));
  const plates: BufferGeometry[] = [];
  for (let row = 0; row < rows; row++) {
    const part = (row / rows) * reach;
    const [place, along] = [curve.getPointAt(part), curve.getTangentAt(part)];
    const side = new Vector3().crossVectors(along, new Vector3(0, 1, 0.01)).normalize();
    const top = new Vector3().crossVectors(side, along);
    const at = part * (radii.length - 1);
    const radius = radii[Math.floor(at)] + ((radii[Math.floor(at) + 1] ?? 0) - radii[Math.floor(at)]) * (at % 1);
    for (let index = 0; index < count; index++) {
      const turn = ((index + (row % 2) / 2) / count) * Math.PI * 2;
      const out = side.clone().multiplyScalar(Math.sin(turn)).addScaledVector(top, Math.cos(turn));
      if (!isThere(out, part)) continue;
      const grow = 0.82 + ((row * 7 + index * 5) % 4) * 0.13;
      const from = place.clone().addScaledVector(out, radius * 0.88);
      const to = from.clone().addScaledVector(along, length * grow).addScaledVector(out, length * 0.1);
      plates.push(leaf(from.toArray() as Point, to.toArray() as Point, out, width * grow, length * 0.1));
    }
  }
  return plates;
}

/** Links of a chain along a line, each turned against the next */
const links = (points: Point[], size = 0.09) => {
  const count = Math.max(2, Math.round(new CatmullRomCurve3(points.map(vector)).getLength() / (size * 2.3)));
  return chain(points, [size, size], count, (radius, length, index) => ring(radius, radius * 0.3).scale(1, length / radius / 1.5, 1).rotateY((index * Math.PI) / 2));
};
/** It bends and gets thin to its tip. */
const horn = (points: Point[], radii: number[], gradient = IVORY) => shaded(tube(points, radii, 9), points[0], points.at(-1)!, gradient);

/* ---- mane and face ---- */

/** The lobes of the mane: one goes up over the head, the other one to the side and behind the shoulder. A horn grows out of the end of each. */
const LOBES: { line: Point[]; radii: number[]; horn: Point[]; rows: number; count: number; width: number; length: number }[] = [
  { line: [[0.3, 7.75, 2.0], [0.62, 8.05, 1.2], [0.78, 8.25, 0.35], [1.1, 8.6, -0.22]], radii: [0.34, 0.46, 0.38, 0.22], horn: [[1.05, 8.54, -0.14], [1.27, 8.8, -0.36], [1.5, 9.2, -0.54], [1.64, 9.74, -0.56]], rows: 5, count: 6, width: 0.66, length: 1.15 },
  { line: [[0.7, 7.5, 1.9], [1.35, 7.66, 0.9], [1.95, 7.6, 0], [2.5, 7.36, -0.75], [3.02, 7.32, -1.25]], radii: [0.4, 0.48, 0.42, 0.34, 0.18], horn: [[2.94, 7.32, -1.18], [3.24, 7.42, -1.42], [3.46, 7.7, -1.6], [3.54, 8.15, -1.68]], rows: 6, count: 6, width: 0.66, length: 1.2 },
];

function lantern([x, y, z]: Point, drop: number): { iron: BufferGeometry[]; candle: BufferGeometry[] } {
  const top = y - drop;
  return {
    iron: [...links([[x, y, z], [x, top, z]], 0.045),
      cone(0.2, 0.17, 6).translate(x, top - 0.08, z), rod(0.17, 0.17, 0.05, 6).translate(x, top - 0.18, z), rod(0.13, 0.17, 0.07, 6).translate(x, top - 0.72, z),
      ...around(6, (angle) => rod(0.016, 0.016, 0.52, 4).translate(0.145, top - 0.44, 0).rotateY(angle).translate(x, 0, z)),
      ...around(3, (angle) => tube([[0.13, top - 0.72, 0], [0.19, top - 0.84, 0], [0.09, top - 0.95, 0]], [0.035, 0.03, 0.004], 4).rotateY(angle).translate(x, 0, z))].map(solid(0x2a2420)),
    candle: [rod(0.07, 0.065, 0.34, 7).translate(x, top - 0.5, z)],
  };
}

/** The lanterns hang from the ends of the mane and swing a bit. */
const LANTERNS: [from: Point, drop: number][] = [[[2.42, 6.95, -0.8], 0.55], [[3.05, 7.25, -1.3], 0.75], [[1.2, 8.55, -0.42], 0.5]];

function mane(): Pieces<Surface> {
  const lobes = LOBES.flatMap(({ line, radii, horn: tip, rows, count, width, length }) => {
    /* the two lobes of the head would grow through each other in the middle */
    const plates = scales(line, radii, rows, count, width, length, 0.72, (out, part) => out.y > -0.6 && (part > 0.3 || out.x > -0.5));
    return [shaded(tube(line, radii, 10), line[0], line.at(-1)!, [[0, 0x1c1512], [0.7, 0x3a2c22], [1, 0x57442f]]), ...plates, horn(tip, [radii.at(-1)! * 0.92, radii.at(-1)! * 0.8, radii.at(-1)! * 0.5, 0.01]),
      ...chain(tip, [radii.at(-1)!, radii.at(-1)! * 0.8], 7, (radius) => ring(radius, 0.045).rotateX(Math.PI / 2)).slice(1, 3).map(solid(0x1a1614))];
  });
  /* long spikes that go from the brow to the side, one above the other, and the hook where a lantern hangs */
  const brow: [from: Point, to: Point, width: number][] = [
    [[0.22, 7.2, 2.75], [2.12, 7.0, 1.95], 0.5], [[0.25, 7.36, 2.65], [1.95, 7.42, 1.75], 0.52], [[0.28, 7.5, 2.55], [1.55, 7.85, 1.75], 0.5], [[0.2, 7.66, 2.45], [1.05, 8.2, 1.85], 0.44], [[0.3, 7.08, 2.55], [1.35, 6.72, 2.0], 0.34],
  ];
  const side = [...lobes, ...brow.map(([from, to, width]) => leaf(from, to, new Vector3(0.1, 0.45, 1), width, 0.16, [[0, 0x1e1613], [0.5, 0x44342a], [0.8, 0x6b543f], [1, 0xc8b69c]])),
    ...[[[2.9, 7.2, -1.1], [2.7, 6.55, -1.0], [2.45, 6.98, -0.8]], [[3.3, 7.45, -1.45], [3.1, 6.3, -1.4], [2.75, 7.2, -1.0]]].flatMap((line) => links(line as Point[], 0.055)).map(solid(0x2a2420)),
    leaf([2.4, 7.45, -0.7], [2.45, 6.75, -0.8], new Vector3(1, 0, 1), 0.5),
    horn([[0.26, 7.62, 2.5], [0.42, 7.95, 2.62], [0.4, 8.22, 2.55], [0.27, 8.42, 2.4]], [0.11, 0.09, 0.06, 0.006], [[0, 0x4a3a2e], [0.6, 0x7d6b5a], [1, 0xc8bcae]])];
  const middle = [
    shaded(loft([[0, 7.1, -0.4, 1.15, 0.45], [0, 7.45, 0.5, 1.35, 0.75], [0, 7.7, 1.4, 1.05, 0.75], [0, 7.62, 2.15, 0.62, 0.42]], { round: 0.8 }), [0, 7, -0.4], [0, 7.7, 2.2], [[0, 0x211915], [1, 0x3a2c23]]),
    /* a wedge over his face, down to its point in front of the mouth */
    shaded(loft([[0, 7.72, 1.9, 0.5, 0.34], [0, 7.5, 2.45, 0.46, 0.26], [0, 7.12, 2.82, 0.27, 0.16], [0, 6.72, 2.98, 0.05, 0.05]], { sides: 8, square: 0.8 }), [0, 7.7, 2], [0, 6.7, 3], [[0, 0x2a1f19], [0.7, 0x4a392d], [1, 0x7a634c]]),
    leaf([0, 7.75, 2.35], [0, 6.98, 3.02], new Vector3(0, 0.6, 1), 0.3, -0.03), leaf([0, 7.68, 2.4], [0, 8.05, 2.35], new Vector3(0, 0, 1), 0.3, -0.05),
  ];
  return { bone: [...middle, ...side, ...side.map(mirror)] };
}

/** A mouth full of teeth below the mane, and small burning eyes in the shadow above it */
function face(): Pieces<Surface> {
  const teeth = [0.1, 0.24, 0.38, 0.52, 0.66, 0.8].flatMap((part) => both((side) => {
    const [x, z] = [side * (0.1 + part * 0.36), 2.62 - part * 0.95];
    return join(cone(0.045, 0.22, 4).rotateX(Math.PI).translate(x, 6.5 + part * 0.2, z + 0.06), cone(0.045, 0.2, 4).translate(x * 0.94, 5.98 + part * 0.28, z - 0.1));
  }));
  return {
    flesh: [
      boulder(1.3, 1.1, 1.5, 3, 0.1, 4).translate(0, 6.6, 1.35), boulder(0.72, 0.6, 0.9, 8, 0.1, 3).translate(0, 6.32, 1.75),
      /* the upper and the lower jaw, and the sinews between them */
      loft([[0, 6.95, 1.4, 0.68, 0.34], [0, 6.82, 2.1, 0.5, 0.24], [0, 6.68, 2.68, 0.24, 0.14]], { round: 0.7 }), loft([[0, 6.15, 1.2, 0.6, 0.34], [0, 5.98, 1.85, 0.44, 0.2], [0, 5.8, 2.35, 0.24, 0.14], [0, 5.52, 2.55, 0.05, 0.05]], { round: 0.7 }),
      ...both((side) => [tube([[side * 0.5, 6.85, 1.75], [side * 0.52, 6.45, 1.72], [side * 0.42, 6.1, 1.8]], [0.1, 0.06, 0.09], 6), tube([[side * 0.6, 6.85, 1.45], [side * 0.62, 6.4, 1.4], [side * 0.5, 6.0, 1.5]], [0.14, 0.09, 0.12], 6)]).flat(),
    ].map((part) => shaded(part, [0, 5.6, 2.5], [0, 7, 1.3], [[0, 0x3e1c18], [0.5, 0x5e2a22], [1, 0x241210]])),
    ivory: teeth,
    eyes: both((side) => boulder(0.16, 0.07, 0.08, 4, 0, 2).rotateZ(side * 0.35).translate(side * 0.3, 6.98, 2.56)),
  };
}

/* ---- body ---- */

const BODY: Station[] = [[0, 3.6, -1.55, 0.92, 0.72], [0, 4.4, -1.2, 0.94, 0.72], [0, 5.1, -0.7, 1.16, 0.9], [0, 5.8, -0.12, 1.5, 1.08], [0, 6.45, 0.42, 1.52, 1.0], [0, 6.9, 0.95, 0.95, 0.72]];
const [HIDE, FUR, RAW, ROSE, BELLY, CHEST] = [0x2c2421, 0x3c2521, 0x7a4640, 0xb48c86, 0x74503f, 0x452a25].map((color) => new Color(color));
/** Between two values from 0 to 1 */
const ramp = (from: number, to: number, value: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** His back is raw flesh above and dark hide below. In front are a belly like that of a human and a torn chest. */
function bodySkin(angle: number, along: number): [Color, number] {
  /* 1 at the middle of the back, and -1 at that of the belly */
  const back = Math.sin(angle);
  const ripple = Math.sin(angle * 9 + along * 14) * 0.5 + Math.sin(angle * 5 - along * 31) * 0.5;
  const behind = HIDE.clone().lerp(FUR, ramp(0.35, 0.5, along + ripple * 0.05)).lerp(RAW, ramp(0.46, 0.62, along + ripple * 0.07)).lerp(ROSE, ramp(0.58, 0.8, along + ripple * 0.14));
  const front = BELLY.clone().lerp(CHEST, ramp(0.32, 0.5, along + ripple * 0.05));
  const spine = 1 - Math.min(1, Math.abs(Math.cos(angle)) * 6);
  return [front.lerp(behind, ramp(-0.45, 0.1, back + ripple * 0.12)), 1 + ripple * 0.025 * (0.5 + along) - (back > 0 ? spine * 0.07 : 0)];
}

/** An arm of somebody else, that holds on to him: from the shoulder over the elbow to the wrist, and where the hand ends */
function paleArm([shoulder, elbow, wrist, tip]: Point[]): Pieces<Surface> {
  const [end, along] = [vector(tip), vector(tip).sub(vector(wrist)).normalize()];
  const palm = vector(wrist).addScaledVector(along, 0.18);
  /* the hand lies flat on his body */
  const side = new Vector3().crossVectors(along, new Vector3(palm.x * 0.6, 0.35, 1)).normalize();
  const down = new Vector3().crossVectors(side, along);
  const at = (from: Vector3, across: number, ahead: number, deep: number): Point => from.clone().addScaledVector(side, across).addScaledVector(along, ahead).addScaledVector(down, deep).toArray() as Point;
  const reach = palm.distanceTo(end);
  const fingers = [-1.5, -0.5, 0.5, 1.5].map((finger) => tube([at(palm, finger * 0.07, 0.06, 0), at(palm, finger * 0.1, reach * 0.6, 0.03), at(palm, finger * 0.1, reach, -0.05)], [0.048, 0.042, 0.022], 5));
  const thumb = tube([at(palm, 0.08, 0, 0), at(palm, 0.2, 0.1, 0), at(palm, 0.24, 0.24, -0.03)], [0.05, 0.042, 0.022], 5);
  const hand = new Matrix4().makeBasis(side, along, down.clone().negate()).setPosition(palm);
  const cuffAt = new Matrix4().makeBasis(side, along, down.clone().negate()).setPosition(vector(elbow).lerp(vector(wrist), 0.82));
  return {
    pale: [tube([shoulder, elbow, wrist], [0.24, 0.165, 0.105], 9), boulder(0.35, 0.35, 0.35, 7, 0.1, 3).translate(...elbow), boulder(0.28, 0.32, 0.13, 3, 0.05, 3).applyMatrix4(hand), ...fingers, thumb].map((part) => shaded(part, shoulder, tip, PALE)),
    leather: [join(rod(0.16, 0.16, 0.24, 9), rod(0.185, 0.185, 0.05, 9).translate(0, 0.11, 0), rod(0.185, 0.185, 0.05, 9).translate(0, -0.11, 0)).applyMatrix4(cuffAt)],
  };
}
/** Those of his left side, and those of his right side */
const PRISONERS: [Point[][], Point[][]] = [
  [
    [[1.25, 7.0, 0.5], [1.55, 7.02, 1.5], [1.0, 6.75, 2.25], [0.5, 6.6, 2.65]], [[1.4, 6.8, 0.7], [1.72, 6.42, 1.6], [1.05, 6.2, 2.05], [0.45, 5.85, 2.1]], [[1.35, 6.4, 0.8], [1.75, 5.95, 1.5], [1.15, 5.72, 1.75], [0.5, 5.5, 1.75]],
    [[1.55, 6.6, 0.4], [2.0, 5.95, 1.0], [1.62, 5.25, 1.35], [1.0, 4.95, 1.35]], [[1.6, 6.3, 0.2], [2.08, 5.55, 0.8], [1.5, 4.85, 1.1], [1.2, 4.35, 1.1]],
  ],
  [
    [[-1.25, 7.0, 0.5], [-1.45, 6.95, 1.55], [-0.95, 6.5, 2.0], [-0.45, 6.05, 2.15]], [[-1.35, 6.75, 0.8], [-1.6, 6.35, 1.8], [-1.75, 6.15, 2.7], [-2.2, 6.25, 3.2]], [[-1.4, 6.5, 0.7], [-1.75, 6.05, 1.5], [-1.1, 5.95, 1.95], [-0.45, 5.75, 2.05]],
    [[-1.5, 6.4, 0.5], [-1.75, 5.85, 1.3], [-1.35, 5.3, 1.55], [-1.3, 4.7, 1.45]], [[-1.4, 6.2, 0.6], [-1.6, 5.5, 1.25], [-0.95, 5.35, 1.55], [-0.35, 5.2, 1.5]],
  ],
];

/** What others are made of, who became a part of his back */
const STRANDS: Point[][] = [
  [[0.35, 7.35, -0.15], [0.6, 6.95, -0.85], [0.5, 6.3, -1.3]], [[0.95, 7.35, 0.25], [1.25, 6.95, -0.5], [1.0, 6.3, -1.1]], [[0.15, 7.2, -0.35], [0.95, 7.2, -0.4], [1.5, 6.75, -0.1]], [[1.35, 7.1, 0.5], [1.75, 6.75, 0.0], [1.6, 6.15, -0.5]], [[0.45, 6.6, -1.15], [1.0, 6.75, -0.85], [1.55, 6.35, -0.45]],
];

function torso(): Pieces<Surface> {
  const up = (from: Point, to: Point, width: number) => leaf(from, to, new Vector3(0, 0.3, -1), width, 0.1, ARMOR);
  const chains: Point[][] = [
    [[-1.75, 5.7, 0.5], [-1.05, 5.0, 1.15], [0, 4.72, 1.2], [1.05, 5.0, 1.15], [1.75, 5.7, 0.5]], [[-1.5, 5.2, 0], [-0.9, 4.6, 0.75], [0, 4.4, 0.8], [0.9, 4.6, 0.75], [1.5, 5.2, 0]], [[-1.65, 6.2, 0.9], [-0.7, 5.2, 1.35], [0.4, 4.6, 1.05], [1.15, 4.4, 0.2]],
  ];
  return {
    flesh: [loft(BODY, { sides: 48, steps: 8, round: 0.4, skin: bodySkin }),
      ...STRANDS.flatMap((line) => both((side) => shaded(tube(mirrored(line, side), [0.03, 0.2, 0.03], 8), mirrored(line, side)[0], mirrored(line, side)[2], [[0, 0xc8a6a0], [0.6, 0xb48680], [1, 0x7a443e]]))),
      ...both((side) => shaded(boulder(1.45, 1.3, 1.45, 11 + side, 0.1, 6).translate(side * 1.25, 6.35, 0.15), [0, 5.6, 0], [0, 6.9, 0], [[0, 0x33211d], [0.55, 0x462824], [1, 0xa07a74]]))],
    /* a crest along his spine, with a smaller blade at each side */
    armor: [up([0, 6.7, -0.95], [0, 8.5, -1.0], 0.42), up([0, 5.9, -1.15], [0, 7.05, -1.7], 0.36), up([0, 5.2, -1.4], [0, 5.95, -2.0], 0.3), ...both((side) => up([side * 0.95, 6.9, -0.5], [side * 1.05, 8.0, -0.85], 0.28))],
    iron: chains.flatMap((line) => links(line)),
    /* the sign on his chest */
    glow: [[[-0.4, 0.24], [0.4, 0.24], [0, -0.46], [-0.4, 0.24]], [[-0.26, 0.24], [0, -0.02], [0.26, 0.24]], [[0, -0.02], [0, -0.2]]].map((line) => join(...line.slice(1).map((to, index) => tube([[...line[index], 0], [...to, 0]] as Point[], [0.03, 0.03], 5)))).map((part) => part.rotateX(0.62).translate(0, 5.16, 1.0)),
  };
}

function belt(): Pieces<Surface> {
  const front = (x: number) => new Vector3(x, 0, 1);
  /* it lies around his hips, which lean forward */
  const spikes = around(16, (angle, index) => {
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const at: Point = [x * 1.02, 4.1 - z * 0.28, -1.35 + z * 0.98];
    const out = 0.16 + (index % 2) * 0.16;
    return [leaf(at, [at[0] + x * out * 1.8, at[1] + 0.55, at[2] + z * out * 1.8], new Vector3(x, 0, z), 0.42, 0.06, ARMOR), leaf(at, [at[0] + x * 0.3, at[1] - 0.62, at[2] + z * 0.3], new Vector3(x, 0, z), 0.52, 0.04, ARMOR)];
  }).flat();
  const cloth = (points: Point[], widths: number[]) => shaded(loft(points.map(([x, y, z], index): Station => [x, y, z, widths[index], 0.035]), { sides: 8, square: 0.5, steps: 5 }), points[0], points.at(-1)!, [[0, 0x2a2624], [0.6, 0x4a4543], [1, 0x34302e]]);
  return {
    armor: [
      shaded(loft([[0, 4.35, -1.28, 1.04, 0.95], [0, 3.9, -1.4, 1.06, 0.95], [0, 3.35, -1.5, 0.95, 0.8], [0, 2.95, -1.5, 0.6, 0.6]], { round: 0.8 }), [0, 3.3, 0], [0, 4.6, 0], [[0, 0x1f1c19], [1, 0x38312a]]), ...spikes,
      /* the great plate in front, with a crown on top and a point below */
      leaf([0, 4.3, -0.18], [0, 2.75, 0.05], front(0), 1.15, 0.1, ARMOR), leaf([0, 4.15, -0.08], [0, 3.0, 0.12], front(0), 0.6, 0.06, [[0, 0x57493a], [1, 0x2e2924]]),
      ...[-2, -1, 0, 1, 2].map((step) => leaf([step * 0.2, 3.95, -0.1], [step * 0.34, 4.85 - Math.abs(step) * 0.14, 0.12 - Math.abs(step) * 0.06], front(step * 0.15), 0.34, 0.08, ARMOR)),
      /* wide plates that hang over his thighs, and one behind */
      ...both((side) => [leaf([side * 0.75, 4.1, -0.75], [side * 1.5, 3.3, -0.3], new Vector3(side, 0.3, 0.8), 0.95, 0.14, ARMOR), leaf([side * 0.95, 4.1, -1.3], [side * 1.75, 3.5, -1.25], new Vector3(side, 0.4, 0), 0.95, 0.14, ARMOR), leaf([side * 0.4, 4.3, -2.2], [side * 0.65, 3.35, -2.6], new Vector3(side * 0.3, 0, -1), 0.9, 0.05, ARMOR)]).flat()],
    cloth: [cloth([[0, 3.6, -0.32], [0, 2.7, -0.08], [0, 1.75, -0.12]], [0.34, 0.4, 0.42]), cloth([[0, 4.1, -2.2], [0, 3.0, -2.75], [0, 1.7, -3.0]], [0.5, 0.5, 0.42])],
  };
}

/** Plates and spikes along a leg, on its front and its outer side */
const shin = (knee: Point, ankle: Point, side: number, front: Vector3): BufferGeometry[] => {
  const at = (part: number, out: number, aside: number) => vector(knee).lerp(vector(ankle), part).addScaledVector(front, out).add(new Vector3(side * aside, 0, 0));
  const plateOf = (from: Vector3, to: Vector3, facing: Vector3, width: number, bend = 0.08) => leaf(from.toArray() as Point, to.toArray() as Point, facing, width, bend, ARMOR);
  const outer = front.clone().multiplyScalar(-0.5).add(new Vector3(side, 0, 0));
  return [
    /* the knee has a crown of its own */
    plateOf(at(0.16, 0.36, 0), at(-0.1, 0.7, 0).add(new Vector3(0, 0.35, 0)), front, 0.62), ...[-1, 1].map((x) => plateOf(at(0.14, 0.32, x * 0.25), at(-0.04, 0.5, x * 0.6).add(new Vector3(0, 0.3, 0)), front, 0.46)),
    plateOf(at(-0.02, 0.36, 0), at(0.5, 0.4, 0), front, 0.85), plateOf(at(0.35, 0.34, 0), at(0.98, 0.32, 0), front, 0.72),
    ...[0.15, 0.4, 0.62].map((part) => plateOf(at(part + 0.1, -0.12, 0.3), at(part - 0.22, -0.55, 0.8), outer, 0.32, 0.12)),
    ...[-0.6, 0.6].map((x) => plateOf(at(0.86, 0.2, x * 0.5), at(1.02, 0.45, x), front, 0.4)),
    plateOf(at(0.95, -0.25, 0), at(0.72, -0.85, 0), front.clone().negate(), 0.34, 0.1),
  ];
};
/** A foot with four claws. Its toes look to a direction, which is an angle around the up axis. */
const foot = ([x, , z]: Point, turn: number): Pieces<Surface> => {
  const placedAt = (geometry: BufferGeometry) => geometry.rotateY(turn).translate(x, 0, z);
  return {
    armor: [placedAt(shaded(loft([[0, 0.34, -0.5, 0.34, 0.34], [0, 0.42, -0.05, 0.42, 0.42], [0, 0.24, 0.6, 0.5, 0.24], [0, 0.14, 1.05, 0.46, 0.14]], { round: 0.35, square: 0.7 }), [0, 0, 0], [0, 0.9, 0], ARMOR)), ...[0, 0.32, 0.64].map((ahead) => placedAt(leaf([0, 0.98 - ahead * 0.85, ahead - 0.05], [0, 0.6 - ahead * 0.5, ahead + 0.6], new Vector3(0, 1, 0.5), 0.95, 0.03, ARMOR))),
      /* a cuff of plates around the ankle */
      ...around(8, (angle) => placedAt(leaf([Math.sin(angle) * 0.36, 0.95, Math.cos(angle) * 0.36], [Math.sin(angle) * 0.62, 0.42, Math.cos(angle) * 0.62], new Vector3(Math.sin(angle), 0.4, Math.cos(angle)), 0.4, 0.05, ARMOR)))],
    claw: [-0.36, -0.12, 0.12, 0.36].map((step) => placedAt(horn([[step, 0.2, 1.0], [step * 1.25, 0.27, 1.32], [step * 1.4, 0.03, 1.62]], [0.13, 0.1, 0.008], ARMOR))),
  };
};

/* ---- motions ---- */

const ANNIHILATE = [38208, 37929];
/** In seconds. A log can stop the cast early, but he always finishes it, see src/encounters/deimos.ts. */
const ANNIHILATE_DURATION = 4.75;
/**
 * He bends far back with both maces behind him, leaps ahead and slams them down in front, where they lie until he goes back.
 * Each line is a moment: the seconds, how far his hips are up and ahead, how far his back leans, where both hands are from the shoulders,
 * how far the left and the right foot are up and ahead of their usual place, and the angle of the maces around the hands with how firmly he holds them.
 */
const ANNIHILATE_POSES = [
  [0, 0, 0, 0, 2, -1.25, 1.4, 0, 0, 0, 0, -65, 0],
  [0.2, 0.5, -0.2, -20, 1.4, -0.7, 1.9, 0.7, -0.1, 0, 0, -60, 0.3],
  [0.4, 0.5, -0.5, -40, 1.2, 0.5, 2.3, 0.9, -3, 0, 0, 10, 1],
  [0.6, -0.4, -0.9, -60, 0.7, 2.4, 1.2, 0, -4.2, 0, 0, 105, 1],
  [0.85, -1.1, -1.3, -80, 0.2, 2.7, -0.6, 0, -4.2, 0, 0, 185, 1],
  [1.1, -0.9, -1.3, -105, 0.1, 1.3, -2.1, 0, -4.2, 0, 0, 262, 1],
  [1.35, -0.4, -0.9, -120, 0.1, 0.1, -2.6, 0, -4.2, 0, 0, 272, 1],
  [1.6, 1.8, 0.3, -105, 0, 0.1, -2.5, 1.6, -1.7, 0.9, 1.1, 244, 1],
  [1.8, 2, 2.1, -80, 0, 2.3, -1.3, 1, 1.2, 2.4, 5.2, 200, 1],
  [2, 0.6, 4, -52, 0, 2.7, -0.4, 0, 2.1, 0, 7.7, 133, 1],
  [2.2, -1.1, 5.2, 10, -0.4, 0.4, 3.2, 0, 2.1, 0, 8.1, 45, 1],
  [2.35, -1, 5.5, 28, -0.6, -2.2, 2.4, 0, 2.1, 0, 8.1, -10, 1],
  [3, -0.9, 5.5, 28, -0.6, -2.2, 2.5, 0, 2.1, 0, 8.1, -12, 1],
  [3.4, -0.3, 4.6, 26, 0.4, -1.9, 2.4, 0, 2.1, 0, 7.8, -28, 0.8],
  [3.8, 0.6, 2.7, 19, 1.7, -1.4, 1.6, 0, 2.1, 0.7, 5, -45, 0.2],
  [4.15, 0.3, 1, 9, 2, -1.25, 1.4, 0, 1.8, 0.5, 0.5, -60, 0],
  [4.5, 0, 0.2, 1, 2, -1.25, 1.4, 0.1, 0.1, 0, 0, -65, 0],
  [ANNIHILATE_DURATION, 0, 0, 0, 2, -1.25, 1.4, 0, 0, 0, 0, -65, 0],
];
const annihilate = new CubicInterpolant(Float32Array.from(ANNIHILATE_POSES, ([time]) => time), Float32Array.from(ANNIHILATE_POSES.flatMap((line) => line.slice(1))), ANNIHILATE_POSES[0].length - 1);
/** How he stands at the moment, while he uses Annihilate */
function annihilating({ action }: ActorPose) {
  if (!action || !ANNIHILATE.includes(action.skill ?? 0)) return undefined;
  const [up, ahead, lean, armX, armY, armZ, leftUp, leftAhead, rightUp, rightAhead, mace, hold] = annihilate.evaluate(action.progress * ANNIHILATE_DURATION);
  return { up, ahead, lean: lean * MathUtils.DEG2RAD, armX, armY, armZ, feet: { 1: [leftUp, leftAhead], [-1]: [rightUp, rightAhead] }, mace: mace * MathUtils.DEG2RAD, hold };
}

const AHEAD_AXIS = new Vector3(1, 0, 0);
/** His back, or the part of him that follows it */
const leaning = (part: number): Motion => (limb, { time, pose }) => {
  limb.rotation.x = (annihilating(pose)?.lean ?? 0) * part + (part === 1 ? Math.sin(time * 1.1) * 0.014 : 0);
};
/** Finds how much a leg turns above and below its knee, so that the foot is where Annihilate wants it. Seen from the side, a leg is a triangle. */
function bending(hip: Point, knee: Point, ankle: Point, side: 1 | -1): (pose: ActorPose) => { thigh: number; calf: number } {
  const [upper, lower] = [[knee[1] - hip[1], knee[2] - hip[2]], [ankle[1] - knee[1], ankle[2] - knee[2]]];
  const [long, short] = [Math.hypot(...upper), Math.hypot(...lower)];
  const angleOf = ([up, ahead]: number[]) => Math.atan2(ahead, up);
  return (pose) => {
    const slam = annihilating(pose);
    if (!slam) return { thigh: 0, calf: 0 };
    const goal = [ankle[1] + slam.feet[side][0] - slam.up - hip[1], ankle[2] + slam.feet[side][1] - slam.ahead - hip[2]];
    const reach = MathUtils.clamp(Math.hypot(...goal), Math.abs(long - short) + 0.01, long + short - 0.01);
    /* the knee is always ahead of the line from the hip to the foot */
    const thigh = angleOf(goal) - Math.acos((long ** 2 + reach ** 2 - short ** 2) / (2 * long * reach));
    const calf = angleOf([goal[0] - Math.cos(thigh) * long, goal[1] - Math.sin(thigh) * long]);
    return { thigh: thigh - angleOf(upper), calf: calf - angleOf(lower) };
  };
}

/** The length of one of his steps, in meters */
const STEP = 3.4;
const walking = (speed: number) => Math.min(1, speed / 1.5);
/** From -1 to 1 and back with every two steps. The stride counts steps of 0.9 meters. */
const swingAt = (stride: number) => Math.sin(((stride * 0.9) / STEP) * Math.PI);
/** He stands with one leg in front of the other, so they first have to come together before he can walk. */
const marching = (side: 1 | -1): Motion => (part, { stride, pose }) => {
  part.rotation.x = side * (0.46 + swingAt(stride) * 0.34) * walking(pose.speed);
};
/** With his legs below him he is taller, and less when they are apart. */
const rising: Motion = (part, { time, stride, pose }) => {
  const slam = annihilating(pose);
  part.position.z = slam?.ahead ?? 0;
  if (slam) return void (part.position.y = slam.up);
  part.position.y = walking(pose.speed) * (1.1 - Math.max(0, -swingAt(stride)) ** 2 * 0.6) + Math.sin(time * 1.1) * 0.03;
};
/** An arm is so heavy that it only swings a bit. */
const swinging = (side: 1 | -1, rest: number): Motion => (part, { time, stride, strike, pose }) => {
  const slam = annihilating(pose);
  if (slam) {
    const { armX, armY, armZ, lean } = slam;
    const goal = new Vector3(armX * side, armY, armZ).applyAxisAngle(AHEAD_AXIS, -lean).normalize();
    part.quaternion.setFromUnitVectors(new Vector3((FIST[0] - SHOULDER[0]) * side, FIST[1] - SHOULDER[1], FIST[2] - SHOULDER[2]).normalize(), goal);
    return;
  }
  part.rotation.y = 0;
  part.rotation.x = rest + swingAt(stride) * -0.16 * side * walking(pose.speed) - strike * (side > 0 ? 1.15 : 0.85) + Math.sin(time * 0.9 + side) * 0.02;
  part.rotation.z = side * Math.sin(time * 1.1 + side) * 0.02;
};

/* ---- all of him ---- */

const surfacesOf = (warmth: number) => {
  /* the giant glows like embers */
  const ember = { emissive: 0x6a1c04, emissiveIntensity: warmth };
  return {
    bone: painted({ roughness: 0.62, metalness: 0.1, ...ember }, { contrast: 0.7, depth: 0.8 }), flesh: painted({ roughness: 0.6, ...ember }, { contrast: 0.9, depth: 0.9 }), pale: painted({ roughness: 0.65, ...ember }, { contrast: 0.45, depth: 0.5 }),
    armor: painted({ roughness: 0.5, metalness: 0.4, ...ember }, { contrast: 0.6, depth: 0.6 }), claw: painted({ roughness: 0.45, metalness: 0.2 }), ivory: painted({ roughness: 0.5 }, { contrast: 0.3 }), cloth: painted({ roughness: 0.9 }, { contrast: 0.7, grain: [1.6, 0.3, 1.6] }),
    leather: metal(0x4a4230, { roughness: 0.6, metalness: 0.4 }), iron: metal(0x2e2a28, { roughness: 0.5, metalness: 0.6 }), candle: glowing(0xffe2a8, 1.3), glow: glowing(0xe01408, 1.0), eyes: glowing(0xff1a0c, 1.4),
  };
};
type Surface = keyof ReturnType<typeof surfacesOf>;

function arm(side: 1 | -1): Pieces<Surface> {
  const lead = (points: Point[]) => mirrored(points, side);
  const forearm = lead([[2.2, 4.78, -0.4], [2.7, 4.78, 0.2], [3.14, 4.94, 1.0], [3.2, 5.0, 1.45]]);
  const [top, elbow] = lead([[1.3, 6.4, 0.15], [2.25, 4.75, -0.35]]);
  const spike = (from: Point, to: Point, facing: Point, width: number) => leaf(...(lead([from, to]) as [Point, Point]), new Vector3(facing[0] * side, facing[1], facing[2]), width, 0.12, ARMOR);
  const hand = (points: Point[]) => lead(points.map(([x, y, z]): Point => [FIST[0] + x, FIST[1] + y, FIST[2] + z]));
  return {
    flesh: [
      shaded(tube(lead([[1.3, 6.4, 0.15], [1.75, 5.7, -0.12], [2.15, 5.0, -0.38], [2.25, 4.75, -0.35]]), [0.68, 0.62, 0.48, 0.3], 12), top, elbow, [[0, 0x54322c], [0.4, 0x3c2420], [0.75, 0x5c382d], [1, 0x7c5140]]),
      ...[forearm].map((line) => shaded(tube(line, [0.42, 0.42, 0.26, 0.22], 11), line[0], line[3], [[0, 0x7c5140], [1, 0x67473b]])),
      shaded(boulder(1.08, 1.08, 1.08, 9, 0.08, 4).translate(...elbow), top, elbow, [[0.7, 0x4a2c26], [1, 0x7c5140]]),
      /* a fist around the chain */
      ...[boulder(0.52, 0.56, 0.62, 5, 0.08, 4).translate(...hand([[0, -0.02, -0.18]])[0]), ...[-0.2, -0.06, 0.08, 0.21].map((y) => tube(hand([[0.24, y, -0.2], [0.24, y, 0.16], [0.02, y, 0.3], [-0.16, y, 0.12]]), [0.085, 0.09, 0.08, 0.06], 6)), tube(hand([[-0.2, 0.14, -0.3], [-0.22, 0.26, 0.02], [0.02, 0.24, 0.24]]), [0.1, 0.09, 0.06], 6)].map((part) => shaded(part, forearm[3], hand([[0, 0, 0.4]])[0], [[0, 0x7a5342], [0.7, 0x67473b], [1, 0x4a2e26]])),
    ],
    armor: [
      /* a long bracer with thick rims */
      shaded(tube(lead([[2.4, 4.74, -0.2], [2.72, 4.78, 0.24], [3.12, 4.93, 0.98]]), [0.54, 0.52, 0.4], 12), forearm[0], forearm[3], [[0, 0x1f1c19], [1, 0x34302b]]),
      ...chain(lead([[2.36, 4.74, -0.24], [2.72, 4.78, 0.24], [3.14, 4.94, 1.06]]), [0.56, 0.54, 0.4], 5, (radius) => ring(radius, 0.05).rotateX(Math.PI / 2)).filter((_, index) => index % 2 === 0).map(solid(0x3a332c)),
      /* spikes on the bracer and at the elbow */
      ...([
        [[2.5, 5.15, -0.2], [2.35, 5.95, -0.75], [0, 1, 0.3], 0.46], [[2.75, 5.2, 0.1], [2.95, 5.95, -0.2], [0, 1, 0.3], 0.44], [[2.95, 5.2, 0.45], [3.35, 5.8, 0.25], [0.4, 1, 0], 0.38], [[3.0, 4.85, 0.0], [3.8, 5.15, -0.45], [1, 0, 0.4], 0.44], [[3.15, 4.85, 0.4], [3.85, 5.05, 0.15], [1, 0, 0.4], 0.38],
        [[2.3, 4.6, -0.6], [2.6, 4.75, -1.6], [0.3, 0, -1], 0.5], [[2.6, 4.45, -0.35], [3.2, 4.2, -1.05], [0.6, -0.3, -0.6], 0.46], [[2.05, 5.0, -0.7], [1.95, 5.55, -1.4], [0, 0.4, -1], 0.46], [[2.75, 4.4, 0.2], [2.85, 3.95, -0.3], [0, -1, 0], 0.36],
        /* and a plate that hangs over the upper arm */
        [[1.95, 5.9, -0.45], [2.55, 5.05, -0.75], [0.8, 0.2, -0.6], 0.8], [[2.1, 5.8, 0], [2.75, 5.2, -0.15], [1, 0.3, 0.2], 0.7],
      ] as [Point, Point, Point, number][]).map((spec) => spike(...spec)),
    ],
    iron: [...links(lead([[1.55, 5.15, 0.2], [2.0, 5.0, 0.22], [2.55, 5.3, -0.1], [2.5, 5.45, -0.6]])), ...links(lead([[1.65, 5.3, 0.35], [2.15, 4.75, 0.3], [2.6, 5.05, 0.1]]))],
  };
}

/** Of the Lonely Tower: four long horns that bend to each other */
const greatHorns = (): BufferGeometry[] => both((side) => [
  horn(mirrored([[0.85, 8.2, 0.1], [1.65, 9.0, -0.35], [1.85, 10.0, -0.5], [1.35, 11.0, -0.2]], side), [0.34, 0.3, 0.2, 0.01]),
  horn(mirrored([[2.2, 7.5, -0.5], [3.2, 7.8, -1.2], [3.6, 8.8, -1.5], [3.2, 9.8, -1.3]], side), [0.34, 0.3, 0.19, 0.01]),
]).flat();
/** Of the Lonely Tower: an arm that is longer than he is tall. It stands on the ground, and from there its claw goes up again. */
function greatArm(side: 1 | -1): Pieces<Surface> {
  const lead = (points: Point[]) => mirrored(points, side);
  const limb = lead([[0.9, 6.9, -0.9], [2.6, 6.8, -2.3], [4.4, 6.3, -3.4], [5.0, 4.5, -4.1], [4.5, 2.2, -4.2], [4.6, 0.8, -4.4]]);
  const claw = lead([[4.6, 0.8, -4.4], [6.0, 1.6, -5.0], [7.4, 3.7, -5.8], [8.3, 6.2, -6.2], [8.5, 8.4, -5.9]]);
  const [thick, wide] = [[0.55, 0.7, 1.05, 0.95, 0.7, 0.75], [0.75, 0.95, 0.85, 0.5, 0.03]];
  const outside = (out: Vector3) => out.x * side > -0.25;
  return {
    flesh: [shaded(tube(limb, thick, 14), limb[0], limb.at(-1)!, [[0, 0x8a625a], [0.4, 0x4a3538], [1, 0x2a2024]]), shaded(boulder(1.7, 1.5, 1.7, 5, 0.1, 4).translate(...limb.at(-1)!), limb[0], limb.at(-1)!, [[0, 0x2a2024], [1, 0x2a2024]])],
    bone: [...scales(limb, thick, 7, 6, 0.7, 1.5, 0.75, outside), shaded(tube(claw, wide, 12), claw[0], claw.at(-1)!, [[0, 0x2a201c], [1, 0x5a463a]]), ...scales(claw, wide, 9, 8, 0.62, 1.15, 0.85, () => true),
      /* long spikes at the elbow */
      ...([[[4.6, 6.9, -3.2], [5.4, 8.5, -3.0]], [[5.1, 6.2, -3.6], [6.6, 7.3, -3.7]], [[4.0, 7.2, -3.0], [4.3, 8.4, -3.3]], [[5.6, 4.9, -4.2], [6.7, 5.5, -4.6]]] as Point[][]).map((line) => { const [from, to] = lead(line); return leaf(from, to, new Vector3(0, 0.2, 1), 0.6, 0.15); })],
  };
}

/** From the hip to the knee and the ankle, with the foot below */
function leg(limb: ReturnType<typeof jointed<Surface>>, [hip, knee, ankle]: Point[], thigh: Station[], calf: Station[], side: 1 | -1, front: Vector3, turn: number): Limb {
  const bend = bending(hip, knee, ankle, side);
  const paint = (part: BufferGeometry) => shaded(part, [0, 0, 0], [0, 4.5, 0], [[0, 0x232120], [0.6, 0x302d2c], [1, 0x393432]]);
  const sole = limb(ankle, (part, { pose }) => void (part.rotation.x = -bend(pose).calf), foot(ankle, turn), knee);
  const lower = limb(knee, (part, { pose }) => void (part.rotation.x = bend(pose).calf - bend(pose).thigh), { cloth: [paint(loft(calf, { round: 0.5, sides: 16 }))], armor: shin(knee, ankle, side, front) }, hip);
  const upper = limb(hip, all(marching(side), (part, { pose }) => void (part.rotation.x += bend(pose).thigh)), { cloth: [paint(loft(thigh, { round: 0.5, sides: 16 }))] });
  return { ...upper, limbs: [{ ...lower, limbs: [sole] }] };
}

function body(surfaces: ReturnType<typeof surfacesOf>, hands: Group[], isClawed: boolean): Limb[] {
  const limb = jointed(surfaces);
  const lanterns = isClawed ? [] : LANTERNS.flatMap(([from, drop], index) => both((side) => {
    const { iron, candle } = lantern([from[0] * side, from[1], from[2]], drop);
    return limb([from[0] * side, from[1], from[2]], all(waving("z", 0.07, 1.7, index * 2 + side), waving("x", 0.08, 1.3, index + side)), { iron, candle }, NECK);
  }));
  const others = isClawed ? both((side) => limb([side * 0.9, 6.9, -0.9], all(waving("y", 0.03, 0.8, side), (part, { strike }) => void (part.rotation.x = -strike * 0.35)), greatArm(side), WAIST)) : PRISONERS.map((arms, index) => limb([index === 0 ? 1.3 : -1.3, 6.6, 0.5], waving(index === 0 ? "x" : "y", 0.025, 1.1, index), collect<Surface>(...arms.map(paleArm)), WAIST));
  const arms = both((side): Limb => ({
    ...limb([side * SHOULDER[0], SHOULDER[1], SHOULDER[2]], swinging(side, isClawed ? 0.6 : 0), arm(side), WAIST),
    limbs: [{ at: [(FIST[0] - SHOULDER[0]) * side, FIST[1] - SHOULDER[1], FIST[2] - SHOULDER[2]], motion: (part) => void (hands[side > 0 ? 0 : 1] = part), shapes: [] }],
  }));
  const chest = torso();
  if (isClawed) chest.iron = chest.glow = [];
  return [
    leg(limb, [LEFT_HIP, [1.27, 2.79, 0.75], [2.39, 0.62, 0.3]],
      [[0.75, 4.1, -1.7, 0.7, 0.62], [1.0, 3.8, -0.9, 0.72, 0.7], [1.12, 3.3, 0.0, 0.6, 0.62], [1.27, 2.85, 0.72, 0.48, 0.48]], [[1.27, 2.9, 0.72, 0.46, 0.46], [1.62, 2.1, 0.5, 0.44, 0.48], [2.05, 1.25, 0.32, 0.34, 0.38], [2.39, 0.55, 0.28, 0.32, 0.36]], 1, new Vector3(0.1, 0.1, 1), 0.3),
    leg(limb, [RIGHT_HIP, [-2.3, 2.0, -1.25], [-2.6, 0.62, -3.3]],
      [[-0.6, 4.1, -1.7, 0.68, 0.64], [-1.1, 3.5, -1.5, 0.7, 0.7], [-1.72, 2.75, -1.3, 0.62, 0.64], [-2.3, 2.0, -1.25, 0.46, 0.46]], [[-2.28, 2.1, -1.2, 0.46, 0.46], [-2.4, 1.6, -1.95, 0.44, 0.48], [-2.52, 1.05, -2.75, 0.35, 0.38], [-2.6, 0.5, -3.35, 0.32, 0.36]], -1, new Vector3(-0.2, 0.75, 0.6), -0.45),
    limb(WAIST, leaning(0.4), belt()),
    {
      ...limb(WAIST, leaning(1), chest),
      limbs: [...others, { ...limb(NECK, nodding(0.16), collect<Surface>(mane(), face(), isClawed ? { ivory: greatHorns() } : {}), WAIST), limbs: lanterns }, ...arms],
    },
  ];
}

const MIND_CRUSH = 37613;
/** How often the maces go around during one cast */
const MIND_CRUSH_TURNS = 7;

export class DeimosBody implements Body {
  readonly root;
  readonly height: number;
  readonly loose = new Group();
  private readonly hands: Group[] = [];
  private readonly flails: Flail[] = [];
  private readonly sculpture: Sculpture;
  private readonly surfaces: ReturnType<typeof surfacesOf>;

  /** The scale is 1 at the size of the game. The ground is higher than the feet of the giant, who stands next to the platform. */
  constructor(
    private readonly scale: number,
    private readonly sunk = 0,
    warmth = 0,
    private readonly isClawed = false,
  ) {
    this.surfaces = surfacesOf(warmth);
    if (isClawed) for (const [name, color] of [["bone", 0x9088c8], ["ivory", 0x4a4470]] as const) this.surfaces[name].color.set(color);
    this.sculpture = new Sculpture({ height: HEIGHT, motion: rising, limbs: body(this.surfaces, this.hands, isClawed) }, scale);
    this.root = this.sculpture.root;
    this.height = this.sculpture.height;
  }

  update(pose: ActorPose, elapsed: number): void {
    this.sculpture.update(pose, elapsed);
    if (this.isClawed) return;
    /* the first motion tells where the hands are */
    if (this.flails.length === 0) {
      for (const hand of this.hands) this.flails.push(new Flail(hand, MACE.chain * this.scale, MACE.radius * this.scale, this.surfaces.iron, this.surfaces.eyes));
      this.loose.add(...this.flails.map((flail) => flail.group));
    }
    const ground = this.root.getWorldPosition(new Vector3()).y + this.sunk;
    /* while he crushes minds, he swings his maces around */
    const crush = pose.action?.skill === MIND_CRUSH ? pose.action.progress : undefined;
    const ahead = new Vector3(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(new Quaternion()));
    const slam = annihilating(pose);
    this.flails.forEach((flail, index) => {
      const whirl = slam ? { angle: slam.mace, strength: slam.hold, ahead } : crush === undefined ? undefined : { angle: crush * MIND_CRUSH_TURNS * Math.PI * 2 + index * Math.PI, strength: Math.max(0, Math.min(1, crush * 8, (1 - crush) * 8)), ahead };
      flail.update(elapsed, ground, whirl);
    });
  }

  setOpacity(opacity: number): void {
    this.sculpture.setOpacity(opacity);
    for (const flail of this.flails) flail.group.visible = opacity > 0.5;
  }
}
