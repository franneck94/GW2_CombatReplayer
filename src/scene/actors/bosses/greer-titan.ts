/*
 * Greer, its helpers Reeg, Gree and Ereg, and the Proto-Greerlings, after measures and views of the game. All of them are the same lean body on four
 * bent legs, one skin of clay that bends with its joints. That of a Proto-Greerling is bare and glows, the others wear broken wood over it.
 */
import { Color, Euler, Line3, MathUtils, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { Clay, type Skin } from "../../figure/clay.ts";
import { ball, bowl, cone, tinted, tube } from "../../figure/geometry.ts";
import { glowing, painted, rough, shineWhereBright, smooth } from "../creature.ts";
import { all, around, nodding, Sculpture, waving, type Limb, type Moment, type Motion } from "../sculpture.ts";
import { bundle, GREER_BARK, plank, type Paint, type Plank } from "./bark.ts";
import { pointTo, type Point } from "./bones.ts";
import { TITAN_MOVES } from "./greer-moves.ts";
import { hung, type Hold } from "./hung.ts";
import { acting, inTurn, type Key } from "./moves.ts";
import { collect, jointed, type Pieces } from "./traced.ts";

/** The places of Greer are in meters of the game, where the body is almost six times as large as at the scale 1. */
const METER = 1 / 5.82;
/** The places of the bare body are in meters of a Proto-Greerling, which is so much smaller. */
const BARE = 1 / 0.6;
const HEIGHT = 17.2;

const limit = (value: number) => Math.min(1, Math.max(0, value));
const rise = (from: number, to: number, value: number) => ((part) => part * part * (3 - 2 * part))(limit((value - from) / (to - from)));

/* ---- the bare body ---- */

type Strand = [points: Point[], radii: number[]];
const TRUNK: Strand[] = [
  /* the hips, the waist and the chest */
  [[[0.25, 2.95, 0], [0.26, 3.55, 0.12], [0.25, 4.1, 0.05], [0.2, 4.55, 0.05], [0.05, 5.2, 0.02], [-0.1, 5.8, 0], [-0.2, 6.4, 0], [-0.25, 6.8, 0.2]], [0.4, 0.72, 0.66, 0.5, 0.62, 0.85, 1.02, 0.9]],
  /* the hump of the back */
  [[[-0.05, 5.7, -0.35], [-0.15, 6.5, -0.45], [-0.1, 6.95, -0.1], [0, 7.1, 0.5]], [0.45, 0.72, 0.62, 0.55]],
  /* skull and jaw */
  [[[-0.1, 7.1, 0.9], [0.25, 7.2, 1.5], [0.5, 6.95, 2], [0.56, 6.72, 2.3]], [0.5, 0.46, 0.48, 0.38]],
  [[[0.42, 6.55, 1.6], [0.55, 6.32, 2.2]], [0.26, 0.28]],
  /* the shoulders */
  [[[-0.5, 7, 0.5], [-1.2, 6.85, 0.7], [-1.65, 6.4, 0.85]], [0.55, 0.5, 0.42]],
  [[[0.4, 7.15, 0.5], [1, 7.2, 0.6], [1.35, 7, 0.75]], [0.55, 0.5, 0.42]],
];
const ARMS: Strand[] = [
  [[[-1.65, 6.4, 0.85], [-2.1, 5.5, 0.65], [-2.6, 4.7, 0.5], [-2.85, 4.4, 0.45], [-3.6, 4.2, 1.7], [-4.3, 4.05, 2.8], [-4.66, 4, 3.31]], [0.42, 0.28, 0.26, 0.32, 0.28, 0.24, 0.2]],
  [[[-4.66, 4, 3.3], [-5.1, 3.95, 4], [-5.4, 3.95, 4.6]], [0.2, 0.3, 0.22]],
  [[[-5.1, 4.25, 3.8], [-5.7, 4.6, 4.4], [-6.3, 4.75, 4.7], [-6.7, 4.95, 5.2]], [0.16, 0.11, 0.1, 0.05]],
  [[[-5.5, 3.95, 4.7], [-6.1, 3.7, 5.3], [-6.2, 3.9, 5.7], [-6.05, 4.8, 6]], [0.14, 0.11, 0.1, 0.05]],
  [[[-5.2, 3.9, 4.7], [-5.2, 3.65, 5.2], [-5, 3.9, 5.4], [-4.55, 5, 5.25]], [0.14, 0.11, 0.1, 0.05]],
  [[[1.35, 7, 0.75], [1.8, 6.2, 0.3], [2.1, 5.5, 0], [2.3, 5.2, -0.1], [3.2, 5.05, 0.9], [4.1, 4.95, 1.9], [4.68, 4.87, 2.42]], [0.42, 0.28, 0.26, 0.32, 0.28, 0.24, 0.2]],
  [[[4.68, 4.87, 2.42], [5, 4.85, 3.1], [5.1, 4.9, 3.7]], [0.2, 0.3, 0.22]],
  [[[4.8, 5.2, 3], [4.9, 5.9, 3.7], [5.05, 6.2, 4.2], [5.1, 6.35, 4.85]], [0.16, 0.11, 0.1, 0.05]],
  [[[5.2, 4.85, 3.8], [5.65, 4.8, 4.5], [5.75, 5.1, 5], [5.35, 6.1, 5.5]], [0.14, 0.11, 0.1, 0.05]],
  [[[4.9, 4.75, 3.9], [4.95, 4.65, 4.5], [4.85, 4.85, 4.9], [4.25, 5.6, 5.25]], [0.14, 0.11, 0.1, 0.05]],
];
/** From the hip down, up to the knee and down to the pointed foot. The knee is the fifth place. */
const LEGS: Record<"frontLeft" | "backLeft" | "frontRight" | "backRight", Point[]> = {
  frontLeft: [[0.88, 3.55, -0.1], [2.1, 2.5, 0.5], [3.24, 1.51, 1.11], [3.5, 2.25, 1.95], [3.76, 2.94, 2.75], [4.2, 2.45, 3.3], [4.5, 1.95, 3.79], [4.75, 1, 3.8], [4.72, 0.06, 3.55]],
  backLeft: [[0.3, 3.35, -0.55], [0.75, 2.85, -1.7], [1.24, 2.58, -2.59], [1.8, 4, -3.3], [2.37, 5.35, -3.96], [3.4, 4.3, -4.85], [4.34, 3.29, -5.68], [5.1, 2.2, -6.2], [5.45, 0.06, -6.45]],
  frontRight: [[0.02, 3.52, 0.7], [-0.35, 2.3, 2], [-0.72, 1.27, 3.17], [-1.35, 1.85, 3.9], [-2.01, 2.43, 4.58], [-2.6, 2.2, 5.1], [-3.13, 1.91, 5.64], [-3.55, 1.1, 5.95], [-3.65, 0.06, 5.95]],
  backRight: [[-0.45, 3.3, 0.15], [-1.5, 2.5, 0.2], [-2.42, 1.92, 0.21], [-2.9, 2.95, -0.95], [-3.41, 3.98, -2.16], [-4.4, 3.2, -3.2], [-5.51, 2.47, -4.26], [-6.7, 1.5, -5.4], [-7.7, 0.06, -5.8]],
};
const LEG_RADII = [0.52, 0.34, 0.3, 0.24, 0.28, 0.23, 0.27, 0.2, 0.04];
/** The open chest below the head */
const HOLLOW: Strand = [[[-0.4, 6.35, 1.35], [-0.1, 5.95, 1.15], [0.25, 5.4, 0.9], [0.48, 4.95, 0.78]], [0.55, 0.58, 0.42, 0.16]];

const GRAIN = createSpaceNoise(23, 5, 3);
const PATCHES = createSpaceNoise(57, 4, 2);
const [GOLD, AMBER, WINE, VIOLET, RUST, UMBER, PLUM] = [0xffb400, 0xc87800, 0x8e1a3c, 0x54105a, 0x6e4520, 0x33210f, 0x6a1488].map((color) => new Color(color));

const [GROOVE, BARK, RIDGE, RAW, MOSS] = [0x2a1e12, 0x66553a, 0x93805e, 0xa8946e, 0x565a34].map((color) => new Color(color));

/** How far away the middle of the closest hole is, in a pattern of holes that are about 0.4 m apart */
function toHole(x: number, y: number, z: number): number {
  const place = [x / 0.4, y / 0.52, z / 0.4];
  const cell = place.map(Math.floor);
  let least = 9;
  for (let index = 0; index < 27; index++) {
    const [a, b, c] = [cell[0] + (index % 3) - 1, cell[1] + (Math.floor(index / 3) % 3) - 1, cell[2] + Math.floor(index / 9) - 1];
    const dice = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    const [u, v, w] = [dice, dice * 7.13, dice * 13.7].map((value) => 0.2 + (value - Math.floor(value)) * 0.6);
    least = Math.min(least, Math.hypot(place[0] - a - u, place[1] - b - v, place[2] - c - w));
  }
  return least;
}
/** How deep a place is in the open chest, from 0 to 1 */
function inChest({ x, y, z }: Skin): number {
  let inside = 0;
  const [places, radii] = HOLLOW;
  places.forEach(([px, py, pz], index) => void (inside = Math.max(inside, rise(radii[index] + 0.14, radii[index] + 0.02, Math.hypot(x - px, y - py, z - pz)))));
  return inside;
}
/** It glows like gold, with specks in red and purple. */
function paintBare(skin: Skin, color: Color): void {
  const { x, y, z, hollow } = skin;
  const [speck, patch] = [GRAIN(x / 1.3, y / 1.3, z / 1.3), PATCHES(x / 2.6, y / 2.6, z / 2.6)];
  color.setHex(0xffa200).multiplyScalar(1.2).lerp(AMBER, rise(0.5, 0.64, patch) * 0.6);
  color.lerp(WINE, rise(0.57, 0.63, speck)).lerp(VIOLET, rise(0.64, 0.7, speck)).lerp(WINE, inChest(skin) * 0.7).lerp(AMBER, rise(0.3, 0.9, hollow) * 0.5);
}
/** Below the bark it is dark, with a purple hollow in its chest and glowing holes around the waist and below the shoulders. */
function paintInside(skin: Skin, color: Color): void {
  const { x, y, z, hollow } = skin;
  const patch = PATCHES(x / 2.4, y / 2.4, z / 2.4);
  const chest = inChest(skin);
  color.copy(RUST).lerp(UMBER, rise(0.4, 0.62, patch) * 0.7 + rise(0.3, 0.9, hollow) * 0.3).lerp(PLUM, chest);
  const waist = rise(3.2, 3.7, y) * rise(5, 4.5, y) * rise(1.2, 0.9, Math.abs(x - 0.2));
  const sides = rise(5.9, 6.3, y) * rise(1.3, 1.7, Math.abs(x + 0.1));
  const glow = limit(waist + sides + 0.3) * (1 - chest) * rise(0.42, 0.3, toHole(x, y, z));
  /* arms and legs are wood down to the core */
  const limbs = Math.max(rise(1.5, 2, Math.abs(x + 0.1)), rise(2.9, 2.5, y), rise(1, 1.5, Math.abs(z)) * rise(4.5, 4, y));
  color.lerp(new Color().copy(BARK).lerp(GROOVE, rise(0.4, 0.62, patch) * 0.6 + rise(0.3, 0.8, hollow) * 0.4), limbs * 0.9);
  color.lerp(new Color().copy(GOLD).multiplyScalar(1.9), glow * (1 - limbs * 0.75));
}

/* ---- how it hangs on the joints ---- */

const bare = ([x, y, z]: Point): Point => [x * BARE, y * BARE, z * BARE];
/** Around it both the hips and the chest turn. */
const CHEST: Point = bare([0.23, 3.94, 0.13]);
const NECK: Point = bare([-0.2, 7.05, 0.8]);
type Joints = [root: Point, middle: Point, end: Point];
/** The shoulder, the elbow, and the place inside the fingers that touches the ground */
const JOINTS: Record<-1 | 1, Joints> = {
  [-1]: [bare([-1.65, 6.38, 0.82]), bare([-2.8, 4.42, 0.42]), [-9.8, 6.5, 9.6]],
  1: [bare([1.31, 7.14, 0.74]), bare([2.28, 5.22, -0.11]), [8.9, 8.4, 8.4]],
};
type Leg = keyof typeof LEGS;
const LEG_NAMES = Object.keys(LEGS) as Leg[];
/** The hip, the knee and the foot */
const LEG_JOINTS = (name: Leg): Joints => [bare(LEGS[name][0]), bare(LEGS[name][4]), bare(LEGS[name][8])];
/** In the order of the plan: the hips, the upper and the lower part of each leg, the chest, the head, and both arms from the shoulder on */
const HOLDS: Hold[] = [
  { limb: 0, from: [0.25, 3.1, 0], to: [0.25, 3.7, 0.1], thick: 0.7, start: 0 },
  ...Object.values(LEGS).flatMap((places, leg) => [[1, 2], [2, 4], [4, 6], [6, 8]].map(([from, to]) => ({ limb: 1 + leg * 2 + (from < 4 ? 0 : 1), from: places[from], to: places[to], thick: 0.25, start: 0 }))),
  { limb: 9, from: [0.2, 4.5, 0.05], to: [-0.2, 6.7, 0], thick: 0.9, start: 0 },
  { limb: 10, from: [0.25, 7.15, 1.4], to: [0.55, 6.6, 2.3], thick: 0.45, start: 0 },
  { limb: 11, from: [-1.7, 6.3, 0.85], to: [-2.6, 4.8, 0.5], thick: 0.3, start: 0 },
  { limb: 12, from: [-3.05, 4.33, 0.8], to: [-5.9, 4, 5.4], thick: 0.3, start: 0 },
  { limb: 13, from: [1.4, 6.9, 0.7], to: [2.1, 5.55, 0.05], thick: 0.3, start: 0 },
  { limb: 14, from: [2.55, 5.17, 0.2], to: [5.1, 5, 4.9], thick: 0.3, start: 0 },
];

/** Whether a piece of wood is nearer to the lower part of a leg than to the upper one */
function isBelowKnee(name: Leg, [from, to]: Plank): boolean {
  const middle = new Vector3(...from).add(new Vector3(...to)).divideScalar(2);
  const away = (start: number) => Math.min(...[start, start + 2].map((index) => new Line3(new Vector3(...bare(LEGS[name][index])), new Vector3(...bare(LEGS[name][index + 2]))).closestPointToPoint(middle, true, new Vector3()).distanceTo(middle)));
  return away(4) < away(0);
}

/** Kneaded only once for all bodies of a fight that look the same */
function kneaded(paint: (skin: Skin, color: Color) => void): () => BufferGeometry {
  let skin: BufferGeometry | undefined;
  return () => {
    if (skin) return skin;
    const clay = new Clay(0.09, 0.06);
    for (const [points, radii] of [...TRUNK, ...ARMS]) clay.strand(points, radii);
    for (const points of Object.values(LEGS)) {
      clay.strand(points, LEG_RADII);
      /* the bone stands out below the first bend and above the knee */
      clay.strand([points[1], points[2], points[2].map((value, axis) => value + (points[2][axis] - points[1][axis]) * 0.22) as Point], [0.2, 0.24, 0.1]);
    }
    clay.cut(...HOLLOW);
    /* the line of the mouth */
    clay.cut([[0.2, 6.62, 2.1], [0.55, 6.5, 2.75], [0.95, 6.6, 2.1]], [0.04, 0.06, 0.04]);
    skin = hung(clay.build(paint), HOLDS).scale(BARE * METER, BARE * METER, BARE * METER);
    return skin;
  };
}
const [bareSkin, insideSkin] = [kneaded(paintBare), kneaded(paintInside)];

/* ---- its wood ---- */

/** What the limbs wear */
type Part = keyof typeof GREER_BARK | "head" | `${Leg}Lower`;
type Surface = "wood" | "core" | "fungus";

const wooden: Paint = (ridge, along, own) => new Color().copy(GROOVE).lerp(BARK, rise(0, 0.45, ridge)).lerp(RIDGE, rise(0.55, 1, ridge) * (0.45 + own * 0.5))
  .lerp(MOSS, own > 0.6 ? rise(0.3, 0.7, ridge) * 0.35 : 0).lerp(RAW, rise(0.82, 1, along) * 0.5);

/** The eye, which the wood of the head grows around */
const EYE: Point = [1.15, 11.3, 4.85];
/** Broken wood that grows from around the eye to the back, longer to the top, like a mane */
function mane(): Plank[] {
  const random = createRandom(850);
  /* small ones in front of the edge of the eye */
  const lids = around(15, (angle): Plank => {
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    const inner = 0.28 + random() * 0.14;
    return [[EYE[0] + x * 0.9, EYE[1] + y * 0.9, EYE[2] - 0.15], [EYE[0] + x * inner, EYE[1] + y * inner, EYE[2] + 0.34], [-y, x, 0], 0.17, 0.1, 0.3, 0.7, 0.05];
  });
  return [...lids, ...[[24,0.5, 0], [30, 0.9, -0.6], [30, 1.35, -1.4]].flatMap(([count, ring, back]) => around(count, (angle): Plank => {
    const turn = angle + random() * 0.4;
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    const length = (1.6 + Math.max(0, y) * 1.1 + random() ** 2 * 2.2) * (y < -0.3 ? 0.75 : 1);
    const from: Point = [EYE[0] + x * ring, EYE[1] + y * ring, EYE[2] - 0.1 + back * 0.8];
    const to: Point = [from[0] + x * length * 0.62, from[1] + y * length * (y > 0 ? 0.6 + random() * 0.2 : 0.3), from[2] - length * (0.72 - Math.max(0, y) * 0.2)];
    return [from, to, [-y, x, 0], 0.16 + random() * 0.24, 0.12 + random() * 0.1, 0.4, 0.4, 0.12];
  }))];
}
/** The boards on the hump, which point to the back */
function hump(): Plank[] {
  const random = createRandom(851);
  return [[11, 2.15, 1.9, 2.9], [10, 2.35, 0.3, 2.9]].flatMap(([count, far, front, length], row) => Array.from({ length: count }, (_, index): Plank => {
    const turn = ((index + 0.5) / count - 0.5) * 3.9 + (random() - 0.5) * 0.15;
    const [x, y] = [Math.sin(turn), Math.cos(turn)];
    const [near, end] = [far * (0.94 + random() * 0.1), far * (0.8 + random() * 0.25)];
    return [[-0.3 + x * near * 1.08, 10.9 + y * near, front + random() * 0.4], [-0.3 + x * end, 10.7 + y * end - row * 0.3, front - length - random() * 1.1], [y, -x, 0], 0.5 + random() * 0.2, 0.2, 0.5, 0.6, 0.5];
  }));
}
/** Around the upper arms, where the measured pieces leave gaps */
const UPPER_ARMS: Record<-1 | 1, Plank[]> = {
  [-1]: [[[-2.5, 11.4, 1.3], [-4.8, 7.1, 0.7], [0.9, 0.5, 0], 1.35, 1.35, 0.3, 0.9, 0.7]],
  1: [[[2.2, 12.4, 1.2], [3.9, 8.2, -0.2], [0.9, 0.4, 0], 1.35, 1.35, 0.3, 0.9, 0.7]],
};
/** Palm, fingers and claws, as the measures of the wood do not have them */
const HANDS: Record<-1 | 1, Plank[]> = {
  [-1]: [
    [[-7.7, 6.8, 5.2], [-9.1, 6.4, 8.1], [1, 0.1, 0.4], 0.85, 0.5, 0.5, 0.6, 0.6],
    [[-9.2, 6.2, 7.5], [-10.4, 5.8, 9.9], [1, 0, 0.5], 0.4, 0.34, 0.4, 0.7, 0.5], [[-10.5, 5.7, 9.5], [-9.6, 8.1, 10.4], [0.8, -0.2, 0.5], 0.44, 0.3, 0.3, 0.6, 0.06],
    [[-8.6, 6.2, 7.5], [-8.6, 5.7, 9.5], [1, 0, 0], 0.4, 0.34, 0.4, 0.7, 0.5], [[-8.6, 5.6, 9.1], [-7.5, 8.5, 8.9], [0.8, -0.3, 0.5], 0.44, 0.3, 0.3, 0.6, 0.06],
    [[-8.5, 7.3, 6], [-10.1, 7.9, 7.5], [0.3, 0, 1], 0.42, 0.32, 0.4, 0.7, 0.5], [[-9.7, 7.9, 7], [-11.4, 8.2, 9.2], [0.6, 0.2, -0.5], 0.44, 0.3, 0.3, 0.6, 0.06],
  ],
  1: [
    [[7.6, 8.1, 3.8], [8.6, 7.9, 6.7], [1, 0, -0.3], 0.85, 0.5, 0.5, 0.6, 0.6],
    [[8.8, 7.9, 6.2], [9.6, 8.1, 8.6], [1, 0, -0.3], 0.4, 0.34, 0.4, 0.7, 0.5], [[9.7, 8, 8.2], [8.9, 10.6, 9.3], [0.8, 0.2, 0.3], 0.44, 0.3, 0.3, 0.6, 0.06],
    [[8.1, 7.8, 6.3], [8.1, 7.8, 8.5], [1, 0, 0], 0.4, 0.34, 0.4, 0.7, 0.5], [[8.1, 7.7, 8.1], [7, 9.7, 8.8], [0.8, 0.4, 0.3], 0.44, 0.3, 0.3, 0.6, 0.06],
    [[7.9, 8.5, 4.9], [8.2, 10, 6.4], [1, 0, 0], 0.42, 0.32, 0.4, 0.7, 0.5], [[8.2, 9.9, 5.9], [8.5, 11, 8.3], [1, 0, 0], 0.44, 0.3, 0.3, 0.6, 0.06],
  ],
};

/** Thin dry branches, each from its root to its tip */
const BRANCHES: Record<"head" | "rightUpper" | "leftLower", [points: Point[], radius: number][]> = {
  head: [
    [[[1.2, 13.4, 3], [1.1, 14.8, 2.6], [0.9, 15.4, 2.5], [0, 16.2, 2.5], [-1.1, 16.6, 2.4]], 0.24], [[[1, 15.1, 2.5], [1.3, 15.7, 2.4], [1.35, 16.3, 2.5]], 0.1], [[[0.5, 15.8, 2.5], [0, 15.6, 2.7], [-0.2, 16.3, 2.9]], 0.07],
    [[[-0.4, 13.8, 2.6], [-0.9, 14.9, 2.3], [-1.4, 15.8, 2.2]], 0.13], [[[-0.8, 14.7, 2.3], [-1.2, 15.1, 2.5], [-1.5, 15.3, 2.7]], 0.06], [[[2, 13.4, 2.9], [2.2, 14.4, 2.6], [2.5, 14.9, 2.5]], 0.14], [[[2.1, 14.2, 2.6], [2, 14.8, 2.5], [1.9, 15.4, 2.4]], 0.07],
  ],
  rightUpper: [[[[-3.6, 10.8, 1.2], [-4.8, 11.4, 1.6], [-5.6, 11.6, 1.8], [-6.6, 12.6, 1.9]], 0.15], [[[-5.2, 11.5, 1.7], [-6.2, 11.3, 2], [-6.9, 11.6, 2.1]], 0.07]],
  leftLower: [[[[7.2, 8.6, 3], [8.6, 9.6, 2.8], [9.4, 10.6, 2.9]], 0.12], [[[8.3, 9.3, 2.8], [9.2, 9.4, 2.4], [9.8, 9.9, 2.3]], 0.06]],
};
const branches = (which: keyof typeof BRANCHES): BufferGeometry[] =>
  BRANCHES[which].map(([points, radius]) => tinted(tube(points, [radius, radius * 0.3], 5), () => [0, [[0, 0x7c6a4c]]]));

/** Rows of thin shelves of pink fungus, along a line on the wood */
function fungi(from: Point, to: Point, seed: number): BufferGeometry[] {
  const random = createRandom(seed);
  return Array.from({ length: 20 }, (_, index) => {
    const part = index / 19;
    const [x, y, z] = from.map((value, axis) => value + (to[axis] - value) * part + (random() - 0.5) * 0.4);
    return bowl(0.1 + random() * 0.12, Math.PI / 2.1).scale(1.2, 0.55, 1.2).rotateX((random() - 0.5) * 0.7).rotateZ((random() - 0.5) * 0.7).translate(x, y, z);
  });
}

/* ---- how it moves ---- */

/** What Greer and its helpers do in their attacks. The times are those of the log, where they are the same in every cast. */
const ACTS = new Map<number, Key[]>();
const act = (skills: number[], ...moves: Parameters<typeof inTurn>): void => skills.forEach((skill) => void ACTS.set(skill, inTurn(...moves)));
const { stomp, slam, windUp, swing, spin, spinEnd, aim, aimEnd, breathe, breatheEnd, heave, heaveFast, heaveEnd, throwStart, throwOne, throwEnd } = TITAN_MOVES;
/* Stomp the Growth: the hits are at 1.9, 2.9 and 5 s. */
act([74710, 75069, 75248], [0, stomp]);
/* Sweep the Mold */
act([74804, 75070, 75210], [0, slam]);
/* Rake the Rot */
act([75036, 75195, 75286], [0, windUp], [2.39, swing]);
/* Rot the World: it holds up its arms until its defiance bar is broken. */
act([75287, 75425], [0, heave]);
/* Rain of Spores: the orbs come out from between the raised hands from 2.3 s on. */
act([74679, 75289], [0, heaveFast], [6.5, heaveEnd]);
/* Enfeebling Miasma */
act([74851, 75288, 75702, 75749, 75919, 75994], [0, breathe], [5.75, breatheEnd]);
/* The orb of a helper that makes Greer stronger */
act([75154], [0, breathe], [2.75, breatheEnd]);
/* Eruption of Rot */
act([74976, 75037, 75182, 75414, 75532, 75607], [0, aim], [5.08, aimEnd]);
/* Cage of Decay: it lands as the second arrows come. */
act([74773, 74917, 75025, 75554, 75873], [0, spin], [2.84, spinEnd]);
/* Ripples of Rot: it waits before it strikes, and the vines start where the hand comes down at 3.9 s. */
act([75123, 75332, 75456, 75519], [1.55, slam]);
/* Blob of Blight: the blob appears under the hand. */
act([74881, 75089, 75294], [0, slam]);
/* Scattering Sporeblast: a throw every 0.5 s from 1.6 s on */
act([75330, 75262], [0, throwStart], ...[1.51, 2.02, 2.53, 3.04, 3.55].map((at): [number, Key[]] => [at, throwOne]), [4.15, throwEnd]);

/** The pose of TITAN_MOVES in which it stands */
const RESTING = [...JOINTS[-1][2], ...JOINTS[1][2], ...Array<number>(21).fill(0)];
/** Where in a pose the feet, the place of the body, and the turns of the hips and of the chest start */
const [FEET, BODY, HIPS, TURNED] = [6, 18, 21, 24];
/** The height of a hand that lies on the ground */
const GROUND = 1.5;
const isActing = ({ pose }: Moment) => ACTS.has(pose.action?.skill ?? 0);

/** How much knees and elbows go up for each meter that the body comes down */
const SUNK = 0.5;

/** The hips or the chest */
const bending = (now: number[], from: number): Motion => (part, { time }) => {
  part.rotation.set(now[from] + (from === TURNED ? Math.sin(time * 1.4) * 0.012 : 0), now[from + 1], now[from + 2], "YXZ");
  part.position.set(now[BODY], now[BODY + 1], now[BODY + 2]).multiplyScalar(METER);
};

/**
 * Bends an arm or a leg at its middle joint so that its end is at the goal, wherever the hips or the chest are that it is attached to. Their turn starts at `from`.
 * The middle joint stays on the side where it is while the body stands, and goes up where the body comes down, so that it does not get into the ground.
 */
function reaching(joints: Joints, now: number[], from: number, aimAt: (goal: Vector3, moment: Moment) => void): [upper: Motion, lower: Motion] {
  const [root, middle, end] = joints.map((place) => new Vector3(...place));
  const [upper, lower] = [middle.clone().sub(root), end.clone().sub(middle)];
  const [short, long] = [upper.length(), lower.length()];
  [upper, lower].forEach((bone) => bone.normalize());
  const [turned, bent, goal, out, fore, up, turn] = [new Quaternion(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Euler()];
  return [
    (part, moment) => {
      aimAt(goal, moment);
      turned.setFromEuler(turn.set(now[from], now[from + 1], now[from + 2], "YXZ"));
      const sunk = root.y - CHEST[1] - now[BODY + 1] - out.set(root.x - CHEST[0], root.y - CHEST[1], root.z - CHEST[2]).applyQuaternion(turned).y;
      up.set(0, Math.max(0, sunk) * SUNK, 0).applyQuaternion(turned.invert());
      goal.set(goal.x - CHEST[0] - now[BODY], goal.y - CHEST[1] - now[BODY + 1], goal.z - CHEST[2] - now[BODY + 2]).applyQuaternion(turned);
      goal.set(goal.x + CHEST[0] - root.x, goal.y + CHEST[1] - root.y, goal.z + CHEST[2] - root.z);
      const distance = MathUtils.clamp(goal.length(), Math.abs(long - short) + 0.1, long + short - 0.05);
      goal.normalize();
      out.copy(upper).add(up);
      out.addScaledVector(goal, -out.dot(goal)).normalize();
      const along = (short * short + distance * distance - long * long) / (2 * distance);
      out.multiplyScalar(Math.sqrt(Math.max(0, short * short - along * along))).addScaledVector(goal, along);
      fore.copy(goal).multiplyScalar(distance).sub(out).normalize();
      part.quaternion.setFromUnitVectors(upper, out.normalize());
      bent.setFromUnitVectors(lower, fore).premultiply(turned.copy(part.quaternion).invert());
    },
    (part) => void part.quaternion.copy(bent),
  ];
}

function arm(side: 1 | -1, now: number[]): [upper: Motion, lower: Motion] {
  const [x, , z] = JOINTS[side][0];
  const first = side < 0 ? 0 : 3;
  return reaching(JOINTS[side], now, TURNED, (goal, moment) => {
    const { time, stride, strike, pose } = moment;
    goal.fromArray(now, first);
    if (!isActing(moment)) {
      /* it swings with the steps, and other skills just lift the hands */
      const swing = side * Math.sin((stride * 0.8 + (side > 0 ? 1 : 0)) * Math.PI) * Math.min(1, pose.speed / 1.5) * 0.14;
      const [dx, dz] = [goal.x - x, goal.z - z];
      goal.set(x + dx * Math.cos(swing) + dz * Math.sin(swing), goal.y + strike * 4 + Math.sin(time * 1.3 + side) * 0.18, z + dz * Math.cos(swing) - dx * Math.sin(swing));
    }
    goal.y = Math.max(GROUND, goal.y);
  });
}

/** The leg of a spider, which lifts off the ground and reaches to the front. All of its feet are on the ground while it stands. */
function leg(name: Leg, now: number[]): [upper: Motion, lower: Motion] {
  const joints = LEG_JOINTS(name);
  const [hip, , foot] = joints.map((place) => new Vector3(...place));
  const first = FEET + LEG_NAMES.indexOf(name) * 3;
  const side = name.endsWith("Left") ? 1 : -1;
  const phase = (name.startsWith("front") ? 0 : Math.PI) + (side > 0 ? Math.PI : 0);
  const step = new Euler();
  return reaching(joints, now, HIPS, (goal, { stride, pose }) => {
    const angle = stride * Math.PI * 1.6 + phase;
    const share = Math.min(1, pose.speed / 1.5);
    goal.copy(foot).sub(hip).applyEuler(step.set(0, side * Math.sin(angle) * 0.2 * share, side * Math.max(0, Math.cos(angle)) * 0.14 * share)).add(hip);
    goal.set(goal.x + now[first], Math.max(foot.y, goal.y + now[first + 1]), goal.z + now[first + 2]);
  });
}

/** Leaves out the general strike during these attacks */
const unlessActing = (motion: Motion): Motion => (part, moment) => motion(part, isActing(moment) ? { ...moment, strike: 0 } : moment);

function titan(scale: number, skin: { surface: MeshStandardMaterial; shapes: BufferGeometry[] }, pieces: Partial<Record<Part, Pieces<Surface>>>, extras: Limb[] = []): Sculpture {
  const limb = jointed<Surface>({
    wood: painted({ roughness: 0.88 }, { contrast: 0.4, depth: 1.1 }),
    core: glowing(0xffb80c, 2.1),
    fungus: rough(0x94646c, { roughness: 0.6, emissive: 0x2a141c }, { contrast: 0.3 }),
  });
  const at = (place: Point): Point => [place[0] * METER, place[1] * METER, place[2] * METER];
  const small = (shapes: Pieces<Surface> = {}): Pieces<Surface> => { for (const shape of Object.values(shapes).flat()) shape.scale(METER, METER, METER); return shapes; };
  const now = [...RESTING];
  const jointedTwice = (upperName: Part, lowerName: Part, [root, middle]: Joints, [upper, lower]: [Motion, Motion]): Limb =>
    ({ ...limb(at(root), upper, small(pieces[upperName]), at(CHEST)), limbs: [limb(at(middle), lower, small(pieces[lowerName]), at(root))] });
  const hips = { ...limb(at(CHEST), all(acting(now, RESTING, ACTS, HIPS), bending(now, HIPS)), {}), limbs: LEG_NAMES.map((name) => jointedTwice(name, `${name}Lower`, LEG_JOINTS(name), leg(name, now))) };
  const chest = {
    ...limb(at(CHEST), bending(now, TURNED), small(pieces.chest)),
    limbs: [limb(at(NECK), unlessActing(nodding(0.22)), small(pieces.head), at(CHEST)), jointedTwice("rightUpper", "rightLower", JOINTS[-1], arm(-1, now)), jointedTwice("leftUpper", "leftLower", JOINTS[1], arm(1, now))],
  };
  /* the numbers of the limbs in HOLDS are those of this order */
  return new Sculpture({ height: HEIGHT * METER, limbs: [hips, chest, ...extras], skin }, scale);
}

export function greerTitan(scale: number): Sculpture {
  const boards = (planks: Plank[], seed: number) => ({ wood: planks.flatMap((piece, index) => bundle(piece, seed + index).map((splinter, number) => plank(splinter, seed + index * 31 + number, wooden, 7))) });
  const pieces: Partial<Record<Part, Pieces<Surface>>> = {};
  for (const [name, planks] of Object.entries(GREER_BARK) as [keyof typeof GREER_BARK, Plank[]][]) {
    if (!(name in LEGS)) { pieces[name] = boards(planks, planks.length); continue; }
    const leg = name as Leg;
    pieces[leg] = boards(planks.filter((piece) => !isBelowKnee(leg, piece)), planks.length);
    pieces[`${leg}Lower`] = boards(planks.filter((piece) => isBelowKnee(leg, piece)), planks.length + 100);
  }
  const more = (name: Part, ...others: Pieces<Surface>[]) => void (pieces[name] = collect(pieces[name] ?? {}, ...others));
  more("head", boards(mane(), 300), { wood: branches("head"), core: [ball(0.52, 3).scale(1, 1.05, 0.6).translate(...EYE)] });
  more("chest", boards(hump(), 400), { fungus: [...fungi([-0.1, 8.9, 2.1], [0.6, 7.6, 1.4], 1), ...fungi([2.1, 9, 1.7], [1.7, 7.4, 1.5], 2), ...fungi([0.1, 10.5, -2.4], [-0.7, 8.6, -2], 3)] });
  more("rightUpper", boards(UPPER_ARMS[-1], 440), { wood: branches("rightUpper") });
  more("leftUpper", boards(UPPER_ARMS[1], 480));
  more("rightLower", boards(HANDS[-1], 500), { fungus: fungi([-6.6, 6.1, 4.2], [-4.9, 5.8, 3.6], 4) });
  more("leftLower", boards(HANDS[1], 520), { wood: branches("leftLower"), fungus: fungi([5.2, 8.6, 2], [6.3, 8.9, 3], 5) });
  more("frontRight", { fungus: fungi([0, 6.1, 3], [-0.3, 4.9, 3.6], 6) });
  more("backLeftLower", { fungus: fungi([8.7, 7.4, -10.2], [9.1, 5.9, -10.9], 7) });
  more("backRightLower", { fungus: fungi([-10.3, 5, -8.8], [-11.6, 3.4, -9.9], 8) });

  const [purple, yellow] = [smooth(0x6a22a0, { emissive: 0x7a2ac0, emissiveIntensity: 0.55, roughness: 0.6 }), smooth(0xd8d020, { emissive: 0xd0c818, emissiveIntensity: 0.5, roughness: 0.6 })];
  /* the blight on the ground, like small flames of two colors */
  const blight = [purple, yellow].map((surface, kind): Limb => ({
    motion: waving("y", 0.12, 1.4, kind * 2),
    shapes: [[surface, ...around(kind ? 7 : 10, (angle, index) => pointTo(cone(0.025 + (index % 3) * 0.012, 0.11 + ((index * 5) % 4) * 0.045, 4), [Math.sin(index * 3) * 0.4, 1, Math.cos(index * 5) * 0.4]).translate(0.25 + ((index * 7) % 5) * 0.1, 0.045, 0).rotateY(angle + kind * 0.3))]],
  }));
  return titan(scale, { surface: shineWhereBright(painted({ roughness: 0.8 }, { contrast: 0.8, depth: 1 })), shapes: [insideSkin()] }, pieces, blight);
}

export const protoGreerling = (scale: number): Sculpture =>
  titan(scale, { surface: shineWhereBright(painted({ roughness: 0.6 }, { contrast: 0.4, depth: 0.6 })), shapes: [bareSkin()] }, {});
