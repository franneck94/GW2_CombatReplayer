/*
 * Greer, its helpers Reeg, Gree and Ereg, and the Proto-Greerlings, after measures and views of the game. All of them are the same lean body on four
 * bent legs, one skin of clay that bends with its joints. That of a Proto-Greerling is bare and glows, the others wear broken wood over it.
 */
import { Color, Euler, MathUtils, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { Clay, type Skin } from "../../figure/clay.ts";
import { ball, bowl, cone, tinted, tube } from "../../figure/geometry.ts";
import { glowing, painted, rough, shineWhereBright, smooth } from "../creature.ts";
import { all, around, nodding, Sculpture, waving, type Limb, type Motion } from "../sculpture.ts";
import { bundle, GREER_BARK, plank, type Paint, type Plank } from "./bark.ts";
import { pointTo, type Point } from "./bones.ts";
import { hung, type Hold } from "./hung.ts";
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
const CHEST: Point = bare([0.23, 3.94, 0.13]);
const NECK: Point = bare([-0.2, 7.05, 0.8]);
/** The shoulder, the elbow, and the place inside the fingers that touches the ground */
const JOINTS: Record<-1 | 1, [shoulder: Point, elbow: Point, hand: Point]> = {
  [-1]: [bare([-1.65, 6.38, 0.82]), bare([-2.8, 4.42, 0.42]), [-9.8, 6.5, 9.6]],
  1: [bare([1.31, 7.14, 0.74]), bare([2.28, 5.22, -0.11]), [8.9, 8.4, 8.4]],
};
/** In the order of the plan: the hips, the chest, the head, both arms from the shoulder on, and the legs */
const HOLDS: Hold[] = [
  { limb: 0, from: [0.25, 3.1, 0], to: [0.25, 3.7, 0.1], thick: 0.7, start: 0 },
  { limb: 1, from: [0.2, 4.5, 0.05], to: [-0.2, 6.7, 0], thick: 0.9, start: 0 },
  { limb: 2, from: [0.25, 7.15, 1.4], to: [0.55, 6.6, 2.3], thick: 0.45, start: 0 },
  { limb: 3, from: [-1.7, 6.3, 0.85], to: [-2.6, 4.8, 0.5], thick: 0.3, start: 0 },
  { limb: 4, from: [-3.05, 4.33, 0.8], to: [-5.9, 4, 5.4], thick: 0.3, start: 0 },
  { limb: 5, from: [1.4, 6.9, 0.7], to: [2.1, 5.55, 0.05], thick: 0.3, start: 0 },
  { limb: 6, from: [2.55, 5.17, 0.2], to: [5.1, 5, 4.9], thick: 0.3, start: 0 },
  ...Object.values(LEGS).flatMap((places, leg) => [[1, 2], [2, 4], [4, 6], [6, 8]].map(([from, to]) => ({ limb: 7 + leg, from: places[from], to: places[to], thick: 0.25, start: 0 }))),
];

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
type Part = keyof typeof GREER_BARK | "head";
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

/** The leg of a spider, which lifts off the ground and reaches to the front. All of its feet are on the ground while it stands. */
const crawling = (phase: number, side: 1 | -1): Motion => (part, { stride, pose }) => {
  const angle = stride * Math.PI * 1.6 + phase;
  const share = Math.min(1, pose.speed / 1.5);
  part.rotation.y = side * Math.sin(angle) * 0.2 * share;
  part.rotation.z = side * Math.max(0, Math.cos(angle)) * 0.14 * share;
};

/** A front leg that is lifted high and brought down hard, 0.9 s after it started to rise. See src/encounters/greer.ts for when. It comes on top of its crawling. */
const stomping = (side: 1 | -1): Motion => (part, { pose: { state } }) => {
  const since = state?.name === "stomp" ? state.since : Infinity;
  const lift = since < 0.65 ? Math.sin((since / 0.65) * (Math.PI / 2)) : since < 0.75 ? 1 : since < 0.9 ? 1 - ((since - 0.75) / 0.15) ** 2 : 0;
  part.rotation.x = -lift * 0.3;
  part.rotation.z += side * lift * 0.4;
};

/** Where a hand is, seen from its shoulder: turned to its own outside from straight ahead in radians, how far away, and how high above the ground. In meters of the game */
type Arm = [out: number, far: number, high: number];
/** Bent forward, turned to its left, and how far it goes down in meters of the game */
type Chest = [lean: number, turn: number, down: number];
type Stance = [...right: Arm, ...left: Arm, ...chest: Chest];
/** When it has reached each stance, in seconds after the cast started. It stays in the last one until the cast ends. */
type Keys = [at: number, stance: Stance][];

const idle = (side: 1 | -1): Arm => {
  const [[x, , z], , [handX, high, handZ]] = JOINTS[side];
  return [Math.atan2(side * (handX - x), handZ - z), Math.hypot(handX - x, handZ - z), high];
};
const [RIGHT, LEFT] = [idle(-1), idle(1)];
const RESTING: Stance = [...RIGHT, ...LEFT, 0, 0, 0];
const withBoth = (arm: Arm, ...chest: Chest): Stance => [...arm, ...arm, ...chest];
/** The height of a hand that lies on the ground */
const GROUND = 1.5;
const PLANTED = withBoth([0.15, 8.6, GROUND], 0.22, 0, 0.8);
const CROUCHED = withBoth([0.1, 9.4, GROUND], 0.4, 0, 1.2);
const POUNDING = withBoth([-0.05, 9, GROUND], 0.32, 0, 0.8);
const RAISED = withBoth([0.5, 4.5, 21], -0.15, 0, 0);
const SLAMMED: Stance = [0, 9.4, GROUND, ...LEFT, 0.32, 0.25, 0.8];

/** One arm is drawn back to its side and sweeps low over the ground to the other side. It is in front when it hits. */
function sweep(side: 1 | -1, hit: number): Keys {
  const stance = (out: number, far: number, high: number, turn: number): Stance => [...(side < 0 ? [out, far, high, ...LEFT] : [...RIGHT, out, far, high]) as [...Arm, ...Arm], 0.1, -side * turn, 0.4];
  return [[hit - 0.4, stance(1.75, 13, 5, -0.25)], [hit + 0.15, stance(-0.75, 10.4, 1.8, 0.4)], [hit + 0.35, stance(-0.85, 10.2, 2, 0.42)], [hit + 1.3, RESTING]];
}

/** What Greer and its helpers do with their arms. The times are those of the log, where they are the same in every cast. */
const ACTS = new Map<number, Keys>();
const act = (skills: number[], keys: Keys): void => skills.forEach((skill) => void ACTS.set(skill, keys));
/* Sweep the Mold and Rake the Rot */
act([74804, 75070, 75210], sweep(-1, 2.3));
act([75036, 75195, 75286], sweep(1, 3.2));
/* Rot the World: it stays down until its defiance bar is broken. */
act([75287, 75425], [[1.6, withBoth([1.3, 10, 14], -0.2, 0, 0)], [2.2, withBoth([1.3, 10, 15], -0.22, 0, 0)], [3.2, CROUCHED]]);
/* Enfeebling Miasma */
act([74851, 75288, 75702, 75749, 75919, 75994], [[1.5, PLANTED], [6, PLANTED], [6.7, RESTING]]);
/* Eruption of Rot */
act([74976, 75037, 75182, 75414, 75532, 75607], [[1.9, PLANTED], [5.3, PLANTED], [6.1, RESTING]]);
/* Cage of Decay: the arrows come at 0, 2 and 4 s, but the cast ends before the last ones. */
act([74773, 74917, 75025, 75554, 75873], [[0.4, POUNDING], [0.7, POUNDING], [1.6, RAISED], [2, POUNDING], [2.4, POUNDING], [3.3, RAISED], [3.7, POUNDING]]);
/* Ripples of Rot: the left arm points ahead until the right one comes down. */
const POINTING: Stance = [...RIGHT, 0.1, 13, 11.5, 0, -0.15, 0];
act([75123, 75332, 75456, 75519], [[0.7, POINTING], [2.8, POINTING], [3.5, [0.3, 4, 21.5, 0.2, 11, 9, -0.15, -0.3, 0]], [3.9, SLAMMED], [4.4, SLAMMED], [5.1, RESTING]]);
/* Rain of Spores */
act([74679, 75289], [[1.3, CROUCHED], [1.9, CROUCHED], [2.4, RAISED], [5.8, RAISED], [7, RESTING]]);
/* Blob of Blight: the blob appears under the right hand. */
const REARED: Stance = [0.5, 4, 21.5, ...LEFT, -0.15, -0.3, 0];
act([74881, 75089, 75294], [[1.5, REARED], [1.9, REARED], [2.3, SLAMMED], [2.8, SLAMMED], [3.7, RESTING]]);

function stanceAt(keys: Keys, since: number): Stance {
  let [from, last]: [number, Stance] = [0, RESTING];
  for (const [at, stance] of keys) {
    if (since < at) {
      const part = MathUtils.smoothstep(since, from, at);
      return last.map((value, index) => value + (stance[index] - value) * part) as Stance;
    }
    [from, last] = [at, stance];
  }
  return last;
}

/** Keeps the stance of a body up to date. Where a cast starts, ends or is interrupted, it goes on from the stance that it has. */
function acting(now: Stance): Motion {
  const rest = RESTING.map(() => 0);
  let [before, doing, done] = [0, 0, 0];
  return (_, { time, pose: { action } }) => {
    const keys = ACTS.get(action?.skill ?? 0);
    const [skill, since] = keys ? [action!.skill!, action!.since ?? 0] : [0, 0];
    const goal = keys ? stanceAt(keys, since) : RESTING;
    const fading = Math.exp((before - time) * 5);
    const isNew = skill !== doing || since < done;
    for (const index of now.keys()) {
      if (isNew) rest[index] = now[index] - goal[index];
      rest[index] *= fading;
      now[index] = goal[index] + rest[index];
    }
    [before, doing, done] = [time, skill, since];
  };
}
const bending = (now: Stance): Motion => (part, { time }) => {
  part.rotation.set(now[6] + Math.sin(time * 1.4) * 0.012, now[7], 0);
  part.position.y = -now[8] * METER;
};

/** Bends shoulder and elbow so that the hand is where the stance has it, wherever the chest is */
function reaching(side: 1 | -1, now: Stance): [upper: Motion, lower: Motion] {
  const [shoulder, elbow, hand] = JOINTS[side].map((place) => new Vector3(...place));
  const [upper, lower] = [elbow.clone().sub(shoulder), hand.clone().sub(elbow)];
  const [long, short] = [lower.length(), upper.length()];
  [upper, lower].forEach((bone) => bone.normalize());
  const chest = new Vector3(...CHEST);
  const [turned, bent, goal, out, fore, chestTurn] = [new Quaternion(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(), new Euler()];
  return [
    (part, { time, stride, strike, pose }) => {
      const isActing = ACTS.has(pose.action?.skill ?? 0);
      const [angle, far, high] = side < 0 ? now.slice(0, 3) : now.slice(3, 6);
      const swing = isActing ? 0 : Math.sin((stride * 0.8 + (side > 0 ? 1 : 0)) * Math.PI) * Math.min(1, pose.speed / 1.5) * 0.14;
      /* other skills just lift the hands */
      const lift = isActing ? 0 : strike * 4 + Math.sin(time * 1.3 + side) * 0.18;
      goal.set(shoulder.x + side * Math.sin(angle + swing) * far, high + lift, shoulder.z + Math.cos(angle + swing) * far);
      goal.y += now[8];
      goal.sub(chest).applyQuaternion(turned.setFromEuler(chestTurn.set(now[6], now[7], 0)).invert()).add(chest).sub(shoulder);
      const distance = MathUtils.clamp(goal.length(), long - short + 0.1, long + short - 0.05);
      goal.normalize();
      /* the elbow stays on the side where it is while the body stands */
      out.copy(upper).addScaledVector(goal, -upper.dot(goal)).normalize();
      const along = (short * short + distance * distance - long * long) / (2 * distance);
      out.multiplyScalar(Math.sqrt(Math.max(0, short * short - along * along))).addScaledVector(goal, along);
      fore.copy(goal).multiplyScalar(distance).sub(out).normalize();
      part.quaternion.setFromUnitVectors(upper, out.normalize());
      bent.setFromUnitVectors(lower, fore).premultiply(turned.copy(part.quaternion).invert());
    },
    (part) => void part.quaternion.copy(bent),
  ];
}

/** Leaves out the general strike during these attacks, so that only the arms move and the legs stay on the ground. */
const unlessActing = (motion: Motion): Motion => (part, moment) => motion(part, ACTS.has(moment.pose.action?.skill ?? 0) ? { ...moment, strike: 0 } : moment);

function titan(scale: number, skin: { surface: MeshStandardMaterial; shapes: BufferGeometry[] }, pieces: Partial<Record<Part, Pieces<Surface>>>, extras: Limb[] = []): Sculpture {
  const limb = jointed<Surface>({
    wood: painted({ roughness: 0.88 }, { contrast: 0.4, depth: 1.1 }),
    core: glowing(0xffb80c, 2.1),
    fungus: rough(0x94646c, { roughness: 0.6, emissive: 0x2a141c }, { contrast: 0.3 }),
  });
  const at = (place: Point): Point => [place[0] * METER, place[1] * METER, place[2] * METER];
  const small = (shapes: Pieces<Surface> = {}): Pieces<Surface> => { for (const shape of Object.values(shapes).flat()) shape.scale(METER, METER, METER); return shapes; };
  const now: Stance = [...RESTING];
  const arm = (side: 1 | -1): Limb => {
    const [upper, lower] = reaching(side, now);
    const [shoulder, elbow] = JOINTS[side];
    const hand = limb(at(elbow), lower, small(pieces[side < 0 ? "rightLower" : "leftLower"]), at(shoulder));
    return { ...limb(at(shoulder), upper, small(pieces[side < 0 ? "rightUpper" : "leftUpper"]), at(CHEST)), limbs: [hand] };
  };
  const legs = (Object.keys(LEGS) as (keyof typeof LEGS)[]).map((name): Limb => {
    const side = name.endsWith("Left") ? 1 : -1;
    const crawl = crawling((name.startsWith("front") ? 0 : Math.PI) + (side > 0 ? Math.PI : 0), side);
    return limb(at(bare(LEGS[name][0])), name === "frontLeft" ? all(crawl, stomping(side)) : crawl, small(pieces[name]));
  });
  const chest = { ...limb(at(CHEST), all(acting(now), bending(now)), small(pieces.chest)), limbs: [limb(at(NECK), unlessActing(nodding(0.22)), small(pieces.head), at(CHEST)), arm(-1), arm(1)] };
  /* the numbers of the limbs in HOLDS are those of this order */
  return new Sculpture({ height: HEIGHT * METER, limbs: [{ shapes: [] }, chest, ...legs, ...extras], skin }, scale);
}

export function greerTitan(scale: number): Sculpture {
  const boards = (planks: Plank[], seed: number) => ({ wood: planks.flatMap((piece, index) => bundle(piece, seed + index).map((splinter, number) => plank(splinter, seed + index * 31 + number, wooden, 7))) });
  const pieces: Partial<Record<Part, Pieces<Surface>>> = {};
  for (const [name, planks] of Object.entries(GREER_BARK) as [Part, Plank[]][]) pieces[name] = boards(planks, planks.length);
  const more = (name: Part, ...others: Pieces<Surface>[]) => void (pieces[name] = collect(pieces[name] ?? {}, ...others));
  more("head", boards(mane(), 300), { wood: branches("head"), core: [ball(0.52, 3).scale(1, 1.05, 0.6).translate(...EYE)] });
  more("chest", boards(hump(), 400), { fungus: [...fungi([-0.1, 8.9, 2.1], [0.6, 7.6, 1.4], 1), ...fungi([2.1, 9, 1.7], [1.7, 7.4, 1.5], 2), ...fungi([0.1, 10.5, -2.4], [-0.7, 8.6, -2], 3)] });
  more("rightUpper", boards(UPPER_ARMS[-1], 440), { wood: branches("rightUpper") });
  more("leftUpper", boards(UPPER_ARMS[1], 480));
  more("rightLower", boards(HANDS[-1], 500), { fungus: fungi([-6.6, 6.1, 4.2], [-4.9, 5.8, 3.6], 4) });
  more("leftLower", boards(HANDS[1], 520), { wood: branches("leftLower"), fungus: fungi([5.2, 8.6, 2], [6.3, 8.9, 3], 5) });
  more("frontRight", { fungus: fungi([0, 6.1, 3], [-0.3, 4.9, 3.6], 6) });
  more("backLeft", { fungus: fungi([8.7, 7.4, -10.2], [9.1, 5.9, -10.9], 7) });
  more("backRight", { fungus: fungi([-10.3, 5, -8.8], [-11.6, 3.4, -9.9], 8) });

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
