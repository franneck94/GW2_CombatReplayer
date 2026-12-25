/* Mount Balrior: three titans with the same bones, but of wood, of rock with crystals, and of round stones */
import { CatmullRomCurve3, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { ball, boulder, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, rough, smooth } from "../creature.ts";
import type { LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, striking, turning, type Limb } from "../sculpture.ts";

type Point = [x: number, y: number, z: number];
/** Builds the flesh around some bones */
type Flesh = (points: Point[], radii: number[], seed: number) => BufferGeometry[];

interface Titan {
  flesh: Flesh;
  /** How much of the fire can be seen, as a part of the flesh around it */
  gaps: number;
  skin: MeshStandardMaterial;
  /** What shines between the pieces */
  fire: MeshStandardMaterial;
  /** Where the claws of the hands start. The right hand is the small one. */
  claws: (side: 1 | -1) => BufferGeometry[];
  /** Around the middle of the chest */
  torso: Limb[];
  /** Around the neck */
  head: Limb;
}

const UP = new Vector3(0, 1, 0);
/** Many pieces behind each other along the bones, like a chain */
function chain(points: Point[], radii: number[], count: number, piece: (radius: number, length: number, index: number) => BufferGeometry): BufferGeometry[] {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const length = curve.getLength() / count;
  return Array.from({ length: count }, (_, index) => {
    const part = (index + 0.5) / count;
    const along = part * (radii.length - 1);
    const from = Math.min(radii.length - 2, Math.floor(along));
    const radius = radii[from] + (radii[from + 1] - radii[from]) * (along - from);
    const place = curve.getPointAt(part);
    return piece(radius, length, index).applyQuaternion(new Quaternion().setFromUnitVectors(UP, curve.getTangentAt(part))).translate(place.x, place.y, place.z);
  });
}
const mirrored = (points: Point[], side: number): Point[] => points.map(([x, y, z]) => [x * side, y, z]);

const FRONT_LEG: Point[] = [[0, 0, 0], [0.42, 0.42, 0.22], [0.92, 0.3, 0.5], [1.16, -0.45, 0.66], [1.2, -1.24, 0.7]];
const REAR_LEG: Point[] = [[0, 0, 0], [0.4, 0.4, -0.2], [0.86, 0.26, -0.5], [1.12, -0.5, -0.78], [1.18, -1.24, -0.86]];
const LEG: number[] = [0.24, 0.3, 0.32, 0.24, 0.17];
/** The left one is much larger. */
const LARGE_ARM: Point[] = [[0, 0, 0], [0.5, 0.06, 0.1], [0.98, 0.02, 0.32], [1.4, 0.42, 0.6]];
const SMALL_ARM: Point[] = [[0, 0, 0], [0.48, 0, 0.12], [0.92, -0.02, 0.4], [1.32, 0.22, 0.74]];
const HEIGHT = 3.1;

function titan({ flesh, gaps, skin, fire, claws, torso, head }: Titan, scale: number): Sculpture {
  const legs = both((side) => ([[FRONT_LEG, 0.34, 0], [REAR_LEG, -0.32, Math.PI]] as const).map(([points, z, phase], index): Limb => ({
    at: [side * 0.36, 1.22, z], motion: crawling(phase + (side > 0 ? Math.PI : 0), side),
    shapes: [[skin, ...flesh(mirrored(points, side), LEG, 200 + index * 10 + side)], [fire, tube(mirrored(points, side), LEG.map((radius) => radius * gaps), 6)]],
  }))).flat();
  const arms = both((side): Limb => {
    const [points, radii] = side > 0 ? [LARGE_ARM, [0.24, 0.26, 0.42, 0.46]] : [SMALL_ARM, [0.2, 0.2, 0.22, 0.17]];
    return {
      at: [side * 0.56, 2.28, 0.1], motion: striking(side, 0.9),
      shapes: [[skin, ...flesh(mirrored(points, side), radii, 230 + side), ...claws(side).map((claw) => claw.translate(...mirrored([points.at(-1)!], side)[0]))], [fire, tube(mirrored(points, side), radii.map((radius) => radius * gaps), 6)]],
    };
  });
  return new Sculpture({ height: HEIGHT, limbs: [...legs, { motion: floating(0, 0.02), shapes: [], limbs: [...torso, ...arms, { ...head, at: [0, 2.62, 0.42], motion: nodding(0.35) }] }] }, scale);
}

/** Old wood, with many strands that are wound around each other */
const wood: Flesh = (points, radii, seed) => [
  tube(points, radii.map((radius) => radius * 0.82), 7),
  ...around(4, (angle, index) => tube(points.map(([x, y, z], step): Point => {
    const turn = angle + step * 0.9 + seed;
    const away = radii[Math.min(step, radii.length - 1)] * 0.62;
    return [x + Math.cos(turn) * away, y + Math.sin(turn * 1.3 + index) * away * 0.5, z + Math.sin(turn) * away];
  }), radii.map((radius) => radius * 0.48), 5)),
  /* pieces of bark that stick out */
  ...chain(points, radii, 5, (radius, length, index) => shard(radius * 0.5, length * 1.7, radius * 0.24, 4).rotateX(-0.35).translate(0, 0, radius * 0.86).rotateY(index * 2.2 + seed)),
];
const stones = (roughness: number, count: number, stretch: number): Flesh => (points, radii, seed) =>
  chain(points, radii, count, (radius, length, index) => boulder(radius * 2.15, length * stretch, radius * 2, seed * 7 + index, roughness).rotateY(index * 1.7));

const curved = (points: Point[], radius: number) => tube(points, [radius, radius * 0.95, radius * 0.6, 0.006], 6);

/** Of rotten wood, with a mane of bark. Its smaller siblings look nearly the same. */
export const greer = (bark: number, blight: number) => (scale: number): Sculpture => {
  const [skin, fire, light, fungus] = [rough(bark), burning(0xffa81c, 0x3c2a10, 1.3), glowing(0xffc02a, 1.6), rough(blight)];
  const claws = (side: 1 | -1) => side < 0
    ? [[-0.7, 0.1, 0.2], [-0.62, 0.42, 0.42], [-0.45, -0.18, 0.55], [-0.72, 0.22, -0.12]].map(([x, y, z]) => curved([[0.1, 0, 0], [x * 0.4, y * 0.3 + 0.05, z * 0.4], [x * 0.8, y * 0.8, z * 0.8], [x, y + 0.14, z]], 0.075))
    : [[0.42, 0.72, 0.1], [0.1, 0.86, 0.34], [-0.3, 0.7, 0.3], [0.5, 0.36, 0.42]].map(([x, y, z]) => curved([[0, 0, 0], [x * 1.05, y * 0.4, z * 1.1], [x * 1.1, y * 0.8, z * 1.2], [x * 0.5, y * 1.15, z * 1.3]], 0.14));
  return titan({
    flesh: wood, gaps: 0.6, skin, fire, claws,
    torso: [{
      shapes: [
        [skin, ...wood([[0, 0.95, -0.3], [0, 1.3, -0.05], [0, 1.9, 0.02], [0, 2.4, 0.14]], [0.34, 0.5, 0.46, 0.56], 3), ...both((side) => join(...[0, 1, 2, 3].map((index) => tube([[side * 0.5, 2.2 - index * 0.2, 0.1], [side * 0.42, 2.14 - index * 0.2, 0.44], [side * 0.1, 2.02 - index * 0.2, 0.56]], [0.075, 0.07, 0.03], 5)))), ...around(9, (angle, index) => shard(0.2, 0.85 + (index % 3) * 0.2, 0.1, 4).rotateX(-0.7).translate(0, 2.4, -0.42).rotateY(((angle / Math.PI) - 1) * 1.7))],
        [fire, ball(0.36, 2).scale(1, 1.25, 0.8).translate(0, 1.86, 0.26)],
        [light, ...[[0.14, 2.05], [-0.12, 1.94], [0.05, 1.78], [-0.16, 1.66], [0.16, 1.58]].map(([x, y]) => ball(0.055).translate(x, y, 0.55))],
        [fungus, ...[[0.5, 1.4, 0.2], [-0.46, 1.6, 0.22], [0.42, 2.44, 0.3], [-0.52, 2.38, 0.2], [-0.3, 1.1, 0.3]].map(([x, y, z], index) => boulder(0.17, 0.12, 0.15, 260 + index).translate(x, y, z))],
      ],
    }],
    head: {
      shapes: [
        [skin, boulder(0.5, 0.6, 0.42, 251, 0.3).translate(0, 0.1, 0), ...Array.from({ length: 15 }, (_, index) => { const angle = (index - 7) * 0.32; return shard(0.17, 0.66 + (index % 3) * 0.16, 0.07, 4).translate(0, 0.42, 0).rotateX(-0.45 - (index % 2) * 0.35).rotateZ(-angle).translate(0, 0.14, -0.08); }), ...both((side) => tube([[side * 0.1, 0.42, -0.1], [side * 0.26, 0.76, -0.14], [side * 0.2, 1.02, -0.06], [side * 0.36, 1.2, -0.1]], [0.05, 0.04, 0.025, 0.004], 5)), plate([[-0.14, 0], [0.14, 0], [0.08, -0.2], [-0.08, -0.2]], 0.1).translate(0, -0.2, 0.16)],
        [light, ...both((side) => ball(0.06).scale(1.2, 0.7, 0.8).translate(side * 0.12, 0.14, 0.2)), ball(0.09).scale(1.1, 0.9, 0.6).translate(0, -0.1, 0.2)],
      ],
    },
  }, scale);
};

/** Black rock with fire between the pieces, and columns of basalt on the shoulder and the large arm */
export function decima(scale: number): Sculpture {
  const [skin, fire, crystal] = [rough(0x353c48, { roughness: 0.6 }), burning(0xffa21c, 0x7a2c18, 1.3), rough(0xbdb398, { roughness: 0.6 })];
  const flesh = stones(0.42, 5, 1.12);
  const columns = (list: [x: number, y: number, z: number, height: number][]) => join(...list.map(([x, y, z, height]) => box(0.12, height, 0.12).translate(x, y + height / 2, z)));
  const claws = (side: 1 | -1) => side < 0
    ? [[-0.42, 0.42, 0.34], [-0.06, 0.62, 0.3], [-0.5, 0.02, 0.5]].map(([x, y, z], index) => boulder(0.2, Math.hypot(x, y, z) * 1.2, 0.13, 270 + index, 0.35).applyQuaternion(new Quaternion().setFromUnitVectors(UP, new Vector3(x, y, z).normalize())).translate(x * 0.6, y * 0.6, z * 0.6))
    : [boulder(0.95, 1.3, 0.8, 275, 0.35).rotateZ(-0.9).translate(-0.1, 0, -0.05), shard(0.4, 1.25, 0.24, 4).rotateZ(-1.05).translate(0.62, 0.36, 0.05)];
  return titan({
    flesh, gaps: 0.86, skin, fire, claws,
    torso: [{
      shapes: [
        [skin, boulder(1.12, 0.62, 1, 281, 0.35).translate(0, 1.22, -0.04), boulder(0.6, 0.62, 0.55, 282, 0.35).translate(0, 1.68, -0.02), ...both((side) => join(boulder(0.72, 0.6, 0.72, 283 + side, 0.4).translate(side * 0.42, 2.3, -0.02), shard(0.44, 1.5, 0.22, 4).rotateZ(-side * 1.2).rotateY(side * 0.3).translate(side * 0.7, 2.62, -0.34))), boulder(0.9, 0.9, 0.5, 286, 0.4).translate(0, 2.2, -0.36)],
        [fire, ball(0.42, 2).scale(1, 0.95, 0.75).translate(0, 2.18, 0.16), rod(0.24, 0.3, 0.4, 7).translate(0, 1.56, 0.06)],
        [crystal, columns([[0.74, 2.62, -0.1, 0.62], [0.87, 2.62, -0.08, 0.44], [0.62, 2.62, -0.04, 0.4], [0.74, 2.62, 0.04, 0.36], [0.88, 2.6, 0.05, 0.28], [0.98, 2.56, -0.14, 0.3]]).rotateZ(-0.16)],
      ],
    }],
    head: {
      shapes: [
        [skin, boulder(0.44, 0.42, 0.44, 291, 0.35).translate(0, 0.08, 0), shard(0.2, 0.95, 0.14, 4).rotateX(-0.2).translate(0, 0.56, -0.06), ...both((side) => join(shard(0.16, 0.66, 0.1, 4).rotateZ(-side * 0.55).translate(side * 0.26, 0.4, -0.1), shard(0.13, 0.5, 0.09, 4).rotateZ(-side * 1).translate(side * 0.36, 0.16, -0.08))), plate([[-0.13, 0], [0.13, 0], [0, -0.3]], 0.1).translate(0, -0.1, 0.14)],
        [fire, ...both((side) => box(0.13, 0.05, 0.06).rotateZ(side * 0.45).translate(side * 0.1, 0.1, 0.22)), box(0.05, 0.24, 0.05).translate(0, 0.3, 0.17)],
      ],
    },
  }, scale);
}
/** Its columns grow on the large arm as well. */
const CRYSTAL_ARM: [number, number, number][] = [[0.1, 0.5, 0.1], [0.26, 0.44, 0], [-0.08, 0.5, 0.02], [0.12, 0.4, -0.14], [0.36, 0.3, 0.12]];

/** Round stones with lava between them, and a hot spring on the back */
export function ura(scale: number): Sculpture {
  const [skin, fire, water, claw] = [rough(0x86694a), burning(0xffb818, 0x8a2440, 1.3), glowing(0x35d6b4, 1.2), rough(0x5a4636)];
  const flesh = stones(0.2, 5, 1.32);
  const claws = (side: 1 | -1) => (side < 0 ? [[-0.42, 0.34, 0.3], [-0.12, 0.5, 0.42]] : [[0.5, 0.66, 0.16], [0.16, 0.84, 0.4], [-0.26, 0.72, 0.36], [0.6, 0.24, 0.5]]).flatMap(([x, y, z], index) => {
    const size = side < 0 ? 0.72 : 1;
    return [boulder(0.32 * size, 0.36 * size, 0.3 * size, 300 + index).translate(x * 0.55, y * 0.45, z * 0.6), boulder(0.25 * size, 0.32 * size, 0.24 * size, 305 + index).translate(x * 0.85, y * 0.78, z * 0.9), curved([[x * 0.95, y * 0.95, z], [x * 1.05, y * 1.2, z * 1.1], [x * 0.95, y * 1.45, z * 1.25], [x * 0.7, y * 1.6, z * 1.4]], 0.12 * size)];
  });
  return titan({
    flesh, gaps: 0.86, skin, fire, claws,
    torso: [{
      shapes: [
        [skin, boulder(1.2, 0.72, 1.1, 311).translate(0, 1.22, -0.04), ...both((side) => join(boulder(0.78, 0.74, 0.8, 313 + side).translate(side * 0.44, 2.22, -0.06), boulder(0.5, 0.46, 0.46, 316 + side).translate(side * 0.28, 1.62, 0.26))), boulder(1.12, 0.96, 0.82, 318).translate(0, 2.36, -0.42), ...around(8, (angle, index) => boulder(0.34, 0.3, 0.26, 320 + index).translate(0, 2.88, 0.36).rotateY(angle).translate(0, 0, -0.5))],
        [fire, ball(0.44, 2).scale(1, 1.05, 0.8).translate(0, 2.08, 0.24), rod(0.3, 0.34, 0.5, 8).translate(0, 1.56, 0.06)],
        [water, rod(0.34, 0.34, 0.05, 14).translate(0, 2.9, -0.5)],
      ],
    }],
    head: {
      shapes: [
        [skin, boulder(0.66, 0.46, 0.5, 331).translate(0, 0.16, -0.06), ...both((side) => join(boulder(0.26, 0.3, 0.3, 333 + side).translate(side * 0.3, -0.06, 0.08), cone(0.08, 0.28, 5).rotateZ(-side * 0.8).translate(side * 0.38, 0.3, 0))), boulder(0.36, 0.16, 0.26, 336).translate(0, -0.3, 0.14)],
        [fire, ball(0.22, 2).scale(1.15, 0.9, 0.7).translate(0, -0.06, 0.12)],
        [claw, ...both((side) => ball(0.05).translate(side * 0.11, 0.04, 0.27))],
      ],
    },
  }, scale);
}

/** A crater with a jet of hot water */
export const geyser = (color: number) => (scale: number): Sculpture => {
  const [stone, light] = [rough(0x7d6146), glowing(color, 1.2)];
  const jet = smooth(color, { emissive: color, emissiveIntensity: 0.5, roughness: 0.3, opacity: 0.42, depthWrite: false });
  return new Sculpture({
    height: 1.7,
    limbs: [
      { shapes: [[stone, turned([[0.98, 0], [0.8, 0.16], [0.52, 0.3], [0.36, 0.3], [0.3, 0.16]], 13), ...around(9, (angle, index) => boulder(0.26, 0.2 + (index % 3) * 0.07, 0.22, 340 + index).translate(0, 0.24, 0.5 + (index % 2) * 0.1).rotateY(angle))], [light, rod(0.36, 0.36, 0.03, 14).translate(0, 0.22, 0)]] },
      ...[0, 1, 2].map((index): Limb => ({
        at: [0, 0.2, 0], motion: all(turning(1.5 - index), (part, { time }) => void (part.scale.y = 0.72 + 0.28 * Math.sin(time * (3.1 + index) + index * 2))),
        shapes: [[jet, turned([[0.1 + index * 0.05, 0], [0.12 + index * 0.05, 0.7 - index * 0.12], [0.24 + index * 0.13, 1.25 - index * 0.3], [0.42 + index * 0.16, 1.4 - index * 0.42]], 11)]],
      })),
    ],
  }, scale);
};

/** A ball of lightning in a ring of stones */
export function conduit(scale: number): Sculpture {
  const [stone, light, haze] = [rough(0x3d4450), glowing(0xd9b8ff, 1.9), smooth(0xa060ff, { emissive: 0x8a4aff, emissiveIntensity: 0.7, opacity: 0.32, depthWrite: false })];
  return new Sculpture({
    height: 1.8,
    limbs: [
      { shapes: [[stone, ...around(6, (angle, index) => shard(0.2, 0.5 + (index % 2) * 0.2, 0.14, 4).rotateX(-0.35).translate(0, 0.16, 0.6).rotateY(angle))]] },
      { at: [0, 1.05, 0], motion: all(turning(1.3), floating(0, 0.06)), shapes: [[light, ball(0.24, 2), ring(0.5, 0.016).rotateX(0.6), ring(0.56, 0.012).rotateX(-0.9)], [haze, ball(0.42, 2)]] },
    ],
  }, scale);
}

/** A block of rock full of lightning */
function chargedBoulder(scale: number): Sculpture {
  const [stone, light, crystal] = [rough(0x363d49, { roughness: 0.6 }), glowing(0xb070ff, 1.7), rough(0xbdb398, { roughness: 0.6 })];
  return new Sculpture({
    height: 1.9,
    limbs: [
      { shapes: [[stone, boulder(1.6, 1.5, 1.5, 351, 0.35).translate(0, 0.72, 0), ...around(5, (angle, index) => shard(0.4, 0.9 + (index % 2) * 0.4, 0.3, 4).rotateX(0.7).translate(0, 0.4, 0.75).rotateY(angle))], [light, ...around(7, (angle, index) => box(0.05, 0.7, 0.04).rotateZ(index % 2 ? 0.5 : -0.6).translate(0, 0.7 + (index % 3) * 0.14, 0.76).rotateY(angle))], [crystal, ...CRYSTAL_ARM.map(([x, height, z]) => box(0.16, height * 1.4, 0.16).translate(x, 1.4 + height * 0.5, z))]] },
      { at: [0, 1, 0], motion: turning(2), shapes: [[light, ring(1.05, 0.016).rotateX(1.2), ring(0.98, 0.012).rotateX(1.9)]] },
    ],
  }, scale);
}

/** A lizard of stones with a hot chimney on its back */
function fumaroller(scale: number): Sculpture {
  const [skin, fire] = [rough(0x7a5e42), burning(0xffb818, 0x8a2440)];
  return new Sculpture({
    height: 1.4,
    limbs: [
      { shapes: [[skin, ...stones(0.2, 4, 1.35)([[0, 0.55, -0.6], [0, 0.72, 0], [0, 0.62, 0.55]], [0.3, 0.46, 0.3], 36), turned([[0.34, 1.02], [0.24, 1.34], [0.16, 1.34], [0.14, 1.2]], 9)], [fire, tube([[0, 0.55, -0.6], [0, 0.72, 0], [0, 0.62, 0.55]], [0.24, 0.38, 0.24], 7), rod(0.15, 0.15, 0.03, 9).translate(0, 1.26, 0)]] },
      { at: [0, 0.62, 0.72], motion: nodding(0.5), shapes: [[skin, boulder(0.42, 0.3, 0.5, 361).translate(0, 0, 0.14), ...both((side) => cone(0.06, 0.24, 4).rotateZ(-side * 0.7).translate(side * 0.18, 0.2, 0))], [fire, ...both((side) => ball(0.04).translate(side * 0.13, 0.07, 0.34))]] },
      ...both((side) => [0.34, -0.36].map((z, index): Limb => ({ at: [side * 0.3, 0.6, z], motion: crawling(index * Math.PI + (side > 0 ? Math.PI : 0), side), shapes: [[skin, ...stones(0.2, 3, 1.4)(mirrored([[0, 0, 0], [0.28, 0, 0.05], [0.4, -0.5, 0.1]], side), [0.17, 0.15, 0.11], 365 + index)]] }))).flat(),
    ],
  }, scale);
}

export const BALRIOR: LookTable = [
  [[26725], { build: greer(0x5c4d3c, 0x7a3f86), scale: 2.9 }],
  [[26742, 26859], { build: greer(0x4f5638, 0x9a3f7a), scale: 2.2 }],
  [[26771], { build: greer(0x5a463c, 0x5a4a9a), scale: 2.2 }],
  [[26774, 26867], { build: decima, scale: 2.8 }],
  [[26856], { build: chargedBoulder, scale: 2.6 }],
  [[26712], { build: ura, scale: 3.4 }],
  [[26744, 26797, 26766, 26795, 26799], { build: fumaroller, scale: 1.6 }],
  /* the ends of beams */
  [[26708, 26793, 26858], { kind: "none" }],
];
