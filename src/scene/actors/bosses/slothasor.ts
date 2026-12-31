/* Slothasor, after measures and views of the game: head, hump and shoulders are one mass, with a flat face at its front. He walks on his fists, with the claws curled in,
 * and has a thorn at each elbow. His hide is one skin of clay that bends with his joints, maroon and brown above, ochre at the sides and pale below, with fine folds around trunk and limbs. */
import { BufferAttribute, Color, type BufferGeometry, type Group, type MeshStandardMaterial } from "three";
import { createSpaceNoise } from "../../arena/random.ts";
import { Clay, type Skin } from "../../figure/clay.ts";
import { ball, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { glowing, painted, smooth } from "../creature.ts";
import { both, Sculpture, type Moment, type Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { jointed, type Pieces } from "./traced.ts";

/** All places are in meters of the game, where he is three times as large as his model. */
const METER = 1 / 3;
const HEIGHT = 6.75;

const limit = (value: number) => Math.min(1, Math.max(0, value));
const rise = (from: number, to: number, value: number) => ((part) => part * part * (3 - 2 * part))(limit((value - from) / (to - from)));
/** 1 at a place, and less around it */
const spot = (away: number, size: number) => Math.exp(-((away / size) ** 2));

/* ---- the clay ---- */

/** What is in the middle, or the same on both sides */
const TRUNK: [points: Point[], radii: number[]][] = [
  /* from the face over the hump to the hips */
  [[[0.22, 5.72, 2.66], [0.26, 5.72, 2.42], [0.15, 5.66, 2.08], [0.16, 5.7, 1.6], [0.13, 5.58, 1], [0.22, 5.38, 0.4], [0.22, 5.12, -0.12], [0.18, 4.68, -0.62], [0.12, 4.22, -1.15], [0.12, 4, -1.7], [0.2, 3.76, -2.3], [0.14, 3.45, -2.78]], [0.42, 0.54, 0.78, 0.89, 1.08, 1.14, 1.14, 1.04, 0.92, 0.88, 0.76, 0.5]],
  /* chest and belly */
  [[[0.3, 4.35, 0.75], [0.25, 4.2, 0], [0.2, 3.85, -0.6], [0.2, 3.42, -1.15], [0.2, 3.3, -1.6], [0.2, 3.45, -2.1]], [0.6, 0.85, 1, 0.97, 0.92, 0.85]],
  /* the muscles of the chest below the throat */
  [[[0.12, 4.36, 0.98], [0.42, 4.4, 0.92], [0.8, 4.5, 0.75]], [0.36, 0.4, 0.4]],
  /* the bones of the hips stand out next to the back */
  [[[0.5, 4.1, -2.05], [0.62, 4.22, -2.5], [0.66, 3.7, -2.75]], [0.4, 0.38, 0.4]],
];
const FACE: [points: Point[], radii: number[]][] = [
  /* the forehead, and the cheeks beside it */
  [[[0.1, 5.66, 2.8], [0.32, 5.64, 2.64], [0.5, 5.58, 2.34]], [0.35, 0.36, 0.38]],
  /* the brow above the eye */
  [[[0.05, 5.5, 3.04], [0.3, 5.6, 2.96], [0.56, 5.66, 2.76], [0.78, 5.56, 2.48]], [0.09, 0.09, 0.1, 0.09]],
  [[[0.3, 5.22, 2.9], [0.6, 5.22, 2.66], [0.8, 5.36, 2.38]], [0.1, 0.12, 0.12]],
  /* the lips, up to the corner of the mouth */
  [[[0.05, 5.13, 3.05], [0.2, 5.13, 2.98], [0.36, 5.13, 2.8], [0.52, 5.16, 2.52]], [0.09, 0.09, 0.09, 0.09]],
  [[[0.02, 4.95, 2.98], [0.17, 4.95, 2.91], [0.32, 4.97, 2.66], [0.42, 4.98, 2.26]], [0.06, 0.06, 0.075, 0.12]],
];
const ARM: [points: Point[], radii: number[]][] = [
  /* the shoulder and the front of the arm down to the fist */
  [[[0.8, 5.28, 0.25], [1.2, 4.95, 0.45], [1.38, 4.4, 0.7], [1.4, 3.75, 0.72], [1.34, 3.2, 0.76], [1.24, 2.6, 0.92], [1.1, 2, 1.16], [0.98, 1.45, 1.42], [0.92, 1.05, 1.54], [0.92, 0.72, 1.58]], [0.62, 0.64, 0.61, 0.52, 0.5, 0.56, 0.54, 0.44, 0.39, 0.4]],
  [[[0.95, 4.9, -0.2], [1.2, 4.5, -0.05], [1.4, 3.9, 0.1], [1.5, 3.3, 0.3], [1.36, 2.7, 0.55], [1.18, 2.2, 0.82]], [0.62, 0.56, 0.42, 0.46, 0.42, 0.34]],
  /* out to the thorn */
  [[[1.4, 3.15, 0.5], [1.72, 3.05, 0.3], [1.92, 3.08, 0.08]], [0.4, 0.36, 0.3]],
  /* the fold of skin between arm and flank */
  [[[1.3, 4.05, -0.1], [1.05, 4.25, -0.5], [0.8, 4.3, -0.95]], [0.2, 0.2, 0.22]],
  [[[0.64, 0.74, 1.72], [0.92, 0.78, 1.78], [1.18, 0.72, 1.7]], [0.22, 0.22, 0.21]],
  /* knuckles, and fingers that are bent back below the hand */
  [[[1.2, 0.72, 1.62], [1.14, 0.32, 1.62], [1.04, 0.22, 1.3]], [0.21, 0.21, 0.16]],
  [[[0.7, 0.74, 1.66], [0.62, 0.34, 1.66], [0.6, 0.28, 1.32]], [0.23, 0.22, 0.15]],
];
const LEG: [points: Point[], radii: number[]][] = [
  [[[0.72, 3.7, -2.3], [0.9, 3.25, -2.12], [1.04, 2.7, -2.0], [1.13, 2.15, -2.06], [1.2, 1.78, -2.45], [1.24, 1.52, -2.88], [1.24, 1.3, -3.2]], [0.58, 0.58, 0.57, 0.5, 0.39, 0.32, 0.29]],
  [[[0.76, 3.6, -2.6], [0.94, 3, -2.52], [1.08, 2.45, -2.42]], [0.44, 0.44, 0.4]],
  /* from the heel, which is up in the air, to the ball of the foot */
  [[[1.24, 1.26, -3.24], [1.18, 0.9, -3.02], [1.16, 0.56, -2.7], [1.2, 0.36, -2.28], [1.26, 0.28, -1.98]], [0.29, 0.3, 0.28, 0.22, 0.17]],
  [[[1.1, 0.72, -3], [1.06, 0.34, -2.86], [1.1, 0.2, -2.4]], [0.26, 0.24, 0.15]],
  /* three toes */
  [[[1.24, 0.42, -2.2], [1.33, 0.38, -1.74], [1.36, 0.26, -1.48]], [0.16, 0.16, 0.11]],
  [[[1.34, 0.44, -2.5], [1.64, 0.36, -2.06], [1.84, 0.25, -1.72]], [0.16, 0.15, 0.1]],
  [[[1.32, 0.44, -2.8], [1.64, 0.32, -2.62], [1.82, 0.24, -2.44]], [0.16, 0.13, 0.09]],
];
const TAIL: Point[] = [[0, 3.85, -2.75], [0, 3.45, -3.25], [0, 2.95, -3.55], [0, 2.52, -3.7]];

function clay(cell: number): Clay {
  const body = new Clay(cell, 0.05).strand(TAIL, [0.34, 0.2, 0.13, 0.05]);
  /* the snout */
  body.strand([[0, 5.46, 2.94], [0, 5.28, 3.04], [0, 5.2, 3.09]], [0.12, 0.12, 0.1]).strand([[0, 5.06, 2.76], [0, 5.12, 2.3], [0, 5.26, 1.7]], [0.12, 0.22, 0.44]);
  for (const side of [1, -1]) {
    const on = ([x, y, z]: Point): Point => [x * side, y, z];
    for (const [points, radii] of [...TRUNK, ...FACE, ...ARM, ...LEG]) body.strand(points.map(on), radii);
    body.cut(([[0.22, 5.4, 3.14], [0.44, 5.42, 3.0], [0.66, 5.44, 2.76], [0.84, 5.46, 2.5]] as Point[]).map(on), [0.05, 0.1, 0.09, 0.04]);
    body.dent(on([0.065, 5.19, 4]), [0, 0, -1], 0.045, 0.06);
    /* creases: between neck and shoulder, behind the arm, and between belly and thigh */
    body.cut(([[0.86, 5.62, 1.98], [1.08, 5.42, 1.62], [1.1, 5, 1.42], [0.86, 4.66, 1.5]] as Point[]).map(on), [0.02, 0.05, 0.08, 0.04]);
    body.cut(([[1.62, 4.75, -0.62], [1.62, 4.3, -0.42], [1.72, 3.85, -0.28]] as Point[]).map(on), [0.03, 0.1, 0.12]);
    body.cut(([[1.12, 4.05, -1.42], [1.2, 3.4, -1.46], [1.12, 2.7, -1.42]] as Point[]).map(on), [0.04, 0.12, 0.08]);
    /* the bend of the elbow, the muscle above it, and the folds at the root of the thorn */
    body.cut(([[0.86, 3.3, 1.22], [1.22, 3.12, 1.4], [1.6, 3.2, 1.28]] as Point[]).map(on), [0.05, 0.11, 0.04]);
    body.cut(([[1.92, 4.5, 0.75], [2.02, 4.05, 0.5], [2.04, 3.6, 0.52]] as Point[]).map(on), [0.04, 0.1, 0.05]);
    body.cut(([[1.75, 3.52, 0.02], [1.98, 3.42, 0.3], [2.02, 3.04, 0.56], [1.84, 2.7, 0.44]] as Point[]).map(on), [0.03, 0.04, 0.05, 0.03]);
    /* the hollow of the knee, and the sinew above the heel */
    body.cut(([[0.92, 2.2, -2.86], [1.2, 2.12, -2.98], [1.5, 2.14, -2.84]] as Point[]).map(on), [0.06, 0.12, 0.06]);
    /* between the fingers and between the toes */
    body.cut(([[0.9, 0.5, 2.02], [0.88, 0.24, 1.88], [0.86, 0.1, 1.6], [0.84, 0.05, 1.3]] as Point[]).map(on), [0.04, 0.09, 0.12, 0.1]);
    body.cut(([[1.44, 0.62, -2.2], [1.56, 0.5, -1.9]] as Point[]).map(on), [0.03, 0.09]);
    /* the line of the mouth */
    body.cut(([[0, 5.035, 3.13], [0.2, 5.035, 3.06], [0.4, 5.045, 2.82], [0.54, 5.07, 2.5]] as Point[]).map(on), [0.055, 0.055, 0.05, 0.03]);
  }
  return body;
}

/* ---- its colors ---- */

const GRAIN = createSpaceNoise(41, 5, 3);
const PATCHES = createSpaceNoise(17, 4, 2);
const [BROWN, MAROON, RED, DUSK, OCHRE, PALE, FLESH, UMBER, SOOT, SCAR, CREAM, GOLD, EMBER, CHIN] = [
  0x4c260a, 0x5c2a17, 0xac3a0e, 0x34160a, 0x94702e, 0xcfb89a, 0xb48c64, 0x453019, 0x140a07, 0x2a130c, 0xf2e2c0, 0xc08824, 0x8c3c1a, 0xb8a052,
].map((color) => new Color(color));

/** The white stripes of one half of the face from the front: x, y and half of the width there */
const STRIPES: [x: number, y: number, wide: number][][] = [
  [[0, 5.32, -0.01], [0, 5.48, 0.016], [0, 5.6, 0.028], [0, 5.72, -0.01]],
  [[0.1, 5.39, 0], [0.14, 5.52, 0.018], [0.22, 5.67, 0.026], [0.32, 5.77, 0.01], [0.47, 5.83, -0.024]],
  [[0.24, 5.39, 0], [0.33, 5.52, 0.018], [0.46, 5.62, 0.028], [0.62, 5.68, 0.032], [0.78, 5.65, 0.02], [0.88, 5.57, -0.012]],
  [[0.34, 5.21, 0], [0.5, 5.23, 0.026], [0.66, 5.24, 0.03], [0.8, 5.33, 0.022], [0.88, 5.46, -0.014]],
];
/** How far away the edge of the closest stripe is, less than 0 inside of it */
function toStripe(x: number, y: number): number {
  let least = Infinity;
  for (const line of STRIPES) {
    for (let index = 1; index < line.length; index++) {
      const [[ax, ay, from], [bx, by, to]] = [line[index - 1], line[index]];
      const part = limit(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2));
      least = Math.min(least, Math.hypot(x - ax - (bx - ax) * part, y - ay - (by - ay) * part) - from - (to - from) * part);
    }
  }
  return least;
}

/** Where the hide has dark pits: on the shoulders, the back and the hips */
const PITS: [place: Point, size: number][] = [[[1.5, 5.05, -0.35], 0.42], [[1.65, 3.35, 0.85], 0.28], [[0.7, 5.1, -1], 0.36], [[0.85, 4.45, -2.35], 0.4], [[1.35, 3.8, -2.4], 0.3]];

function paint({ x: side, y, z, up, hollow }: Skin, color: Color): void {
  const x = Math.abs(side);
  const grain = GRAIN(side / 3, y / 3, z / 3) - 0.5;
  const patch = PATCHES(side / 7 + 0.4, y / 7, z / 7) - 0.5;
  /* streaks that run back over the head and down the shoulders */
  const streak = GRAIN(side / 1.4 + 0.2, y / 4.5, z / 4.5 + 0.6) - 0.5;
  const isArm = rise(0.72, 1.05, x + rise(3.6, 2.6, y)) * rise(-0.75, -0.2, z);
  const isLeg = rise(0.55, 0.9, x) * rise(-1.35, -1.75, z) * rise(4.3, 3.4, y) + rise(2.3, 2, y) * rise(-0.8, -1.2, z);

  /* the trunk: from the back down to the belly */
  const flank = up + rise(3.2, 5, y) * 0.9 - 0.3 + patch * 0.5;
  color.copy(OCHRE).lerp(MAROON, rise(0, 0.4, flank) * 0.85).lerp(BROWN, rise(0.35, 0.9, flank) * rise(-1.2, 0.6, z));
  const below = rise(0.15, -0.55, up + patch * 0.4) * rise(5.2, 4.6, y) * rise(-2.5, -1.7, z) + rise(0.2, 0.7, z) * rise(4.95, 4.7, y) * rise(1.05, 0.75, x);
  color.lerp(FLESH, limit(below * 1.8) * 0.5).lerp(PALE, rise(0.35, 0.85, below));
  /* the tail and what is below it are dark */
  color.lerp(BROWN, rise(-2.6, -3.1, z) * rise(2, 2.6, y) * 0.8);

  /* it is mottled everywhere */
  color.lerp(BROWN, rise(0.02, 0.3, grain) * rise(-0.2, 0.3, up) * 0.6);

  if (isArm > 0) {
    /* maroon in front, ochre outside and at the elbow, and pale at the inner side of the upper arm */
    const front = z - (y > 2.8 ? 0.95 : 0.95 + (2.8 - y) * 0.42) + patch * 0.8;
    const arm = new Color().copy(OCHRE).lerp(MAROON, limit(rise(-0.1, 0.35, front + streak * 0.5) + rise(4.2, 5, y) + rise(2.5, 1.4, y + patch) * 0.8));
    arm.lerp(EMBER, spot(y - 2.1, 0.8) * rise(0.95, 0.6, x) * 0.5).lerp(FLESH, spot(y - 3.4, 0.7) * rise(1.15, 0.85, x) * 0.8);
    arm.lerp(UMBER, rise(1.55, 0.95, y + patch * 0.5) * 0.92);
    color.lerp(arm.lerp(BROWN, rise(0, 0.3, grain) * 0.45), isArm);
  }
  if (isLeg > 0) {
    const leg = new Color().copy(OCHRE).lerp(MAROON, limit(spot(Math.hypot(y - 3.5, z + 2.2), 0.95) * 0.95 + rise(1.9, 1.35, y + patch * 0.6) * 0.7));
    leg.lerp(PALE, rise(1.02, 0.7, x) * spot(y - 2.2, 0.55) * rise(-2.6, -2, z) * 0.6).lerp(UMBER, rise(2.3, 1.2, y + patch * 0.4) * 0.9);
    color.lerp(leg.lerp(BROWN, rise(-0.02, 0.28, grain) * 0.55), limit(isLeg));
  }

  /* the head gets red to the front, with a dark wedge on the forehead */
  const ahead = rise(1.75, 2.6, z + patch * 0.8) * rise(4.3, 4.6, y);
  if (ahead > 0) {
    color.lerp(RED, ahead * rise(4.95, 5.2, y) * rise(6.5, 5.75, y + patch * 0.5 + streak * 0.9) * (0.88 + streak * 0.5));
    const wedge = 0.14 + rise(6.6, 5.75, y) * 0.42 + streak * 0.7;
    color.lerp(DUSK, ahead * rise(5.45, 5.6, y) * rise(wedge + 0.26, wedge - 0.16, x) * 0.88);
    color.lerp(CHIN, ahead * rise(5.08, 4.95, y - rise(0.3, 0.7, x) * 0.06 + patch * 0.1) * 0.85).lerp(PALE, ahead * rise(4.9, 4.75, y) * 0.5);
  }
  const face = rise(2.15, 2.5, z);
  if (face > 0 && y > 4.9) {
    color.lerp(DUSK, face * limit(1.5 * Math.exp(-(((x - 0.56) / 0.34) ** 2) - ((y - 5.44 - (x - 0.5) * 0.08) / 0.17) ** 2)) * 0.92);
    const away = toStripe(x, y) + grain * 0.03;
    color.lerp(DUSK, face * rise(0.14, 0.04, away) * rise(5.24, 5.36, y) * 0.85).lerp(GOLD, face * rise(0.035, 0.012, away)).lerp(CREAM, face * rise(0.008, -0.016, away));
    /* the light of the eye on its lids */
    color.lerp(RED, face * spot(Math.hypot(x - 0.44, y - 5.42), 0.075) * 0.8);
    /* the nose */
    color.lerp(SOOT, rise(2.95, 3.05, z) * limit(1.6 * Math.exp(-((x / 0.13) ** 2) - ((y - 5.2) / 0.085) ** 2)));
  }

  for (const [[px, py, pz], size] of PITS) {
    const away = Math.hypot(x - px, y - py, z - pz) / size;
    if (away < 1.3) color.lerp(SCAR, rise(1.2, 0.5, away) * rise(0.04, 0.16, Math.abs(GRAIN(side / 1.1, y / 1.1, z / 1.1) - 0.5) + 0.02) * 0.75);
  }
  color.multiplyScalar(Math.max(0.35, 1.04 + grain * 0.9 + streak * 0.8) * (0.93 + up * 0.07)).lerp(SOOT, rise(0.3, 0.85, hollow) * 0.55);
}

/* ---- how it hangs on the joints ---- */

const HEAD: Point = [0, 5.35, 1.5];
const CHEST: Point = [0, 4.2, -1.5];
const SHOULDER: Point = [1.25, 4.6, 0.4];
const ELBOW: Point = [1.4, 2.95, 0.62];
const WRIST: Point = [0.92, 1.15, 1.48];
const HIP: Point = [0.85, 3.45, -2.35];
const KNEE: Point = [1.18, 1.85, -2.2];
const HEEL: Point = [1.24, 1.22, -3.15];

/** Each limb with the line inside of it that holds the skin, how thick it is there, and how far its start is along the folds. The order is that of the plan below. */
interface Hold {
  from: Point;
  to: Point;
  thick: number;
  start: number;
}
const sided = ({ from, to, ...rest }: Hold, side: number): Hold => ({ from: [from[0] * side, from[1], from[2]], to: [to[0] * side, to[1], to[2]], ...rest });
const HOLDS: Hold[] = [
  { from: [0, 3.7, -2.7], to: [0, 3.85, -1.4], thick: 1, start: 0 },
  { from: [0, 4.4, -0.7], to: [0, 5.15, 0.75], thick: 1.15, start: 1.9 },
  { from: [0, 5.55, 2.1], to: [0, 5.5, 2.8], thick: 0.75, start: 4.6 },
  ...[1, -1].flatMap((side) => [
    sided({ from: [1.3, 4.5, 0.4], to: [1.42, 3.3, 0.5], thick: 0.62, start: 3 }, side),
    sided({ from: [1.38, 2.65, 0.78], to: [0.98, 1.45, 1.4], thick: 0.56, start: 4.9 }, side),
    sided({ from: [0.9, 0.95, 1.52], to: [0.88, 0.3, 1.45], thick: 0.48, start: 6.6 }, side),
  ]),
  ...[1, -1].flatMap((side) => [
    sided({ from: [0.88, 3.3, -2.3], to: [1.12, 2.2, -2.15], thick: 0.62, start: 0.8 }, side),
    sided({ from: [1.2, 1.7, -2.5], to: [1.24, 1.35, -3], thick: 0.4, start: 2.6 }, side),
    sided({ from: [1.18, 0.85, -2.95], to: [1.3, 0.3, -1.8], thick: 0.36, start: 3.6 }, side),
  ]),
  { from: [0, 3.35, -3.35], to: [0, 2.55, -3.7], thick: 0.14, start: 0.8 },
];
/** Over how many meters one limb goes over into the next one */
const SOFT = 0.17;

/** Tells each corner of the skin which limbs hold it. `fold` grows along the trunk and the limbs. */
function hung(skin: BufferGeometry): BufferGeometry {
  const { array, count } = skin.attributes.position;
  const [indices, weights, folds] = [new Uint16Array(count * 4), new Float32Array(count * 4), new Float32Array(count)];
  for (let corner = 0; corner < count; corner++) {
    const [x, y, z] = [array[corner * 3], array[corner * 3 + 1], array[corner * 3 + 2]];
    const near = HOLDS.map(({ from, to, thick, start }, limb) => {
      const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const length = Math.hypot(dx, dy, dz);
      const along = ((x - from[0]) * dx + (y - from[1]) * dy + (z - from[2]) * dz) / length;
      const part = limit(along / length);
      const away = Math.hypot(x - from[0] - dx * part, y - from[1] - dy * part, z - from[2] - dz * part) - thick;
      return { limb, weight: Math.exp(-away / SOFT), fold: start + along };
    }).sort((a, b) => b.weight - a.weight).slice(0, 4);
    const sum = near.reduce((all, { weight }) => all + weight, 0);
    near.forEach(({ limb, weight, fold }, index) => {
      indices[corner * 4 + index] = limb;
      weights[corner * 4 + index] = weight / sum;
      folds[corner] += (fold * weight) / sum;
    });
  }
  return skin.setAttribute("skinIndex", new BufferAttribute(indices, 4)).setAttribute("skinWeight", new BufferAttribute(weights, 4)).setAttribute("fold", new BufferAttribute(folds, 1));
}

/** The face needs smaller corners than the rest. Both parts are cut from the same clay, so they fit, and lie on each other for a bit. */
const FACE_FROM = { y: 4.55, z: 1.9 };
function skins(): BufferGeometry[] {
  const face = clay(0.03).build(paint, [[-1.5, FACE_FROM.y, FACE_FROM.z], [1.5, 7, 4]]);
  const rest = clay(0.06).build(paint);
  const { array } = rest.attributes.position;
  const isFace = (corner: number) => array[corner * 3 + 1] > FACE_FROM.y + 0.1 && array[corner * 3 + 2] > FACE_FROM.z + 0.1;
  const faces = Array.from(rest.index!.array);
  rest.setIndex(faces.filter((_, at) => { const first = at - (at % 3); return !(isFace(faces[first]) && isFace(faces[first + 1]) && isFace(faces[first + 2])); }));
  return [rest, face].map((skin) => hung(skin).scale(METER, METER, METER));
}

/** Fine folds that go around trunk and limbs. They fade out where they would be smaller than a pixel. */
function addFolds(material: MeshStandardMaterial): MeshStandardMaterial {
  const { onBeforeCompile } = material;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float fold;\nvarying float vFold;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFold = fold;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFold;").replace(
      "#include <normal_fragment_maps>",
      /* glsl */ `#include <normal_fragment_maps>
      float foldPlace = vFold * 12.0 + (reliefHuge.a - 0.5) * 5.0 + (reliefLarge.a - 0.5) * 2.4 + (reliefMiddle.a - 0.5) * 0.7;
      float foldWidth = fwidth(foldPlace);
      float foldDepth = (0.2 + smoothstep(0.4, 0.7, reliefMiddle.a * 0.6 + reliefLarge.a * 0.4)) * (1.0 - smoothstep(0.25, 0.6, foldWidth));
      float foldWave = sin(foldPlace * 6.2832);
      diffuseColor.rgb *= 1.0 - foldDepth * 0.2 * smoothstep(0.2, -1.0, foldWave);
      vec3 foldX = dFdx(vViewPosition), foldY = dFdy(vViewPosition);
      vec3 foldA = cross(foldY, normal), foldB = cross(normal, foldX);
      float foldArea = dot(foldX, foldA);
      vec3 foldAhead = (dFdx(vFold) * foldA + dFdy(vFold) * foldB) * sign(foldArea) / max(abs(foldArea), 1e-9);
      normal = normalize(normal - foldAhead / max(length(foldAhead), 1e-4) * cos(foldPlace * 6.2832) * foldDepth * 0.34);`,
    );
  };
  material.customProgramCacheKey = () => "folds";
  return material;
}

/* ---- what is not hide ---- */

const HORN: Gradient = [[0, 0x6a2a14], [0.35, 0x4a180c], [0.7, 0x1c0a07], [1, 0x0c0605]];
const CLAW: Gradient = [[0, 0x4a3620], [0.6, 0x33251a], [1, 0x6a5a44]];
const IVORY: Gradient = [[0, 0x9a8050], [0.5, 0xe0d0a8], [1, 0xf4ead0]];
/** Pointed, and painted from its root to its tip */
function spike(points: Point[], radii: number[], gradient: Gradient, sides = 10): BufferGeometry {
  const [from, to] = [points[0], points[points.length - 1]];
  const far = Math.hypot(...to.map((value, axis) => value - from[axis]));
  return tinted(tube(points, radii, sides), (x, y, z) => [limit(Math.hypot(x - from[0], y - from[1], z - from[2]) / far), gradient]);
}
/** Thin dark hairs that hang down from a line, longer in its middle */
const hairs = (from: Point, to: Point, count: number, long: number, side: number): BufferGeometry[] => Array.from({ length: count }, (_, index) => {
  const part = (index + 0.5) / count;
  const chance = (seed: number) => ((Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453) % 1) * 0.5;
  const [x, y, z] = from.map((value, axis) => value + (to[axis] - value) * part + chance(axis + 1) * 0.12);
  const length = long * (0.6 + Math.sin(part * Math.PI) * 0.3 + chance(5) * 0.7);
  const bend = chance(7) * 0.22;
  return tube([[x * side, y, z], [(x + bend * 0.4) * side, y - length * 0.45, z + length * 0.12 + bend * 0.5], [(x + bend) * side, y - length * 0.9, z + length * 0.4 + bend]], [0.013, 0.01, 0.002], 4);
});

type Surface = "horn" | "eye" | "hair";

/* ---- how he moves ---- */

/** Where he is in his gait, and how much of it there is: nothing while he stands */
const gait = ({ stride, pose }: Moment, phase: number) => {
  const angle = (stride * 1.25 + phase) * Math.PI;
  const share = Math.min(1, pose.speed / 1.5);
  return { swing: Math.sin(angle) * share, lift: Math.max(0, -Math.cos(angle)) * share };
};
/** For the joints of a limb: how far it swings, how much it bends while it is in the air, what it does in a strike, and how it stands */
const stepping = (phase: number, reach: number, bend: number, strikes = 0, stance = 0): Motion => (part, moment) => {
  const { swing, lift } = gait(moment, phase);
  part.rotation.x = stance + swing * reach + lift * bend + moment.strike * strikes;
};

/** Tantrum Start and Tantrum, in which he stamps with his forefeet */
const TANTRUMS = [34547, 34479];
/** Of each forefoot, in a second */
const STAMPS = 3;

/** In a tantrum, what a part does with a strike follows the stamping instead of the one slow strike of a skill. */
const inTantrum = (motion: Motion, strike: (time: number) => number): Motion => (part, moment) =>
  motion(part, TANTRUMS.includes(moment.pose.action?.skill ?? 0) ? { ...moment, strike: strike(moment.time) } : moment);

/** Narcolepsy, in which he lies on his belly, Halitosis, his breath of flames, and Spore Release */
const SLEEPING = 34515;
const HALITOSIS = 34516;
const SPORE_RELEASE = 34482;

/** 1 around a time, and 0 long before and after it */
const bump = (at: number, since: number) => rise(at - 0.15, at, since) * (1 - rise(at, at + 0.35, since));

/** How far he is in each pose, from 0 to 1. The times are those of the logs, in seconds since the cast started. */
function posed({ pose: { action } }: Moment) {
  const pose = { sleep: 0, inhale: 0, breathe: 0, swell: 0, heave: 0 };
  const since = action?.since ?? 0;
  if (!since) return pose;
  /* to 0 before the cast ends, so that one that ends early leaves no jump */
  const share = (fade: number) => limit((since / action!.progress - since) / fade);
  if (action!.skill === SLEEPING) pose.sleep = rise(0, 1.6, since) * rise(0, 1, share(0.8));
  if (action!.skill === HALITOSIS) {
    /* the breath starts after a second and ends after three, as it is drawn */
    pose.inhale = rise(0, 0.8, since) * (1 - rise(0.85, 1.1, since)) * share(0.3);
    pose.breathe = rise(0.85, 1.1, since) * (1 - rise(3, 3.7, since)) * share(0.3);
  }
  if (action!.skill === SPORE_RELEASE) {
    /* the spores fly in two volleys, after 2.6 and 3 seconds */
    pose.swell = rise(0, 2.3, since) * (1 - rise(2.45, 2.65, since)) * share(0.3);
    pose.heave = Math.max(bump(2.6, since), bump(3, since)) * share(0.3);
  }
  return pose;
}

/** How far the front of his trunk leans down */
const lean = ({ sleep, inhale, breathe, swell, heave }: ReturnType<typeof posed>) => sleep * 0.3 - inhale * 0.2 + breathe * 0.15 + swell * 0.12 - heave * 0.24;
/** How far his trunk drops between his limbs, in meters of the game */
const crouch = ({ inhale, breathe, swell, heave }: ReturnType<typeof posed>) => swell * 0.52 + inhale * 0.1 + breathe * 0.2 - heave * 0.38;

/** A pose of a skill on top of what a part does anyway, without the strike that every skill has otherwise */
const during = (motion: Motion, extra?: (part: Group, pose: ReturnType<typeof posed>, moment: Moment) => void): Motion => (part, moment) => {
  const isOwn = [SLEEPING, HALITOSIS, SPORE_RELEASE].includes(moment.pose.action?.skill ?? 0);
  motion(part, isOwn ? { ...moment, strike: 0 } : moment);
  extra?.(part, posed(moment), moment);
};

export function slothasor(scale: number): Sculpture {
  const horn = painted({ roughness: 0.38 }, { contrast: 0.35, depth: 0.35 });
  const limb = jointed<Surface>({ horn, eye: glowing(0xe00808, 1.1), hair: smooth(0x2a1c0c, { roughness: 0.9 }) });
  const small = (pieces: Pieces<Surface>): Pieces<Surface> => { for (const shapes of Object.values(pieces)) for (const shape of shapes) shape.scale(METER, METER, METER); return pieces; };
  const at = ([x, y, z]: Point, side = 1): Point => [x * side * METER, y * METER, z * METER];
  const on = (side: number, points: Point[]): Point[] => points.map(([x, y, z]) => [x * side, y, z]);
  const none: Pieces<Surface> = {};

  const head = limb(at(HEAD), during((part, { time, strike }) => {
    part.rotation.x = Math.sin(time * 1.1) * 0.025 + strike * 0.12;
    part.rotation.y = Math.sin(time * 0.6) * 0.07;
  }, (part, { sleep, inhale, breathe, swell, heave }, { time }) => {
    part.rotation.x += sleep * 0.3 - inhale * 0.45 + breathe * 0.1 + swell * 0.22 - heave * 0.38;
    part.rotation.y *= 1 - sleep;
    /* asleep his head lies a little to one side, and it shakes while he breathes fire */
    part.rotation.z = sleep * 0.16 + breathe * Math.sin(time * 31) * 0.02;
  }), small({
    horn: both((side) => [
      /* the lower ones stand up in front of the lip, the upper ones hang down behind them */
      spike(on(side, [[0.13, 4.95, 2.96], [0.14, 4.97, 3.11], [0.115, 5.09, 3.23]]), [0.058, 0.046, 0.004], IVORY),
      spike(on(side, [[0.35, 5.1, 2.84], [0.38, 5, 2.88], [0.37, 4.88, 2.82]]), [0.055, 0.042, 0.004], IVORY),
    ]).flat(),
    eye: both((side) => ball(0.036, 2).scale(1.3, 0.8, 0.8).translate(side * 0.43, 5.42, 2.9)),
    hair: both((side) => [...hairs([0.86, 5.3, 2.45], [0.95, 5.2, 1.75], 11, 0.95, side), ...hairs([0.68, 5.05, 2.3], [0.72, 5, 1.8], 6, 0.8, side)]).flat(),
  }), at(CHEST));

  const arms = both((side) => {
    const phase = side > 0 ? 0 : 1;
    /* one foot is up while the other one is down */
    const stamping = (motion: Motion) => inTantrum(motion, (time) => Math.max(0, side * Math.sin(time * STAMPS * Math.PI * 2)) * 0.8);
    const arm = limb(at(SHOULDER, side), during(stamping(stepping(phase, 0.3, -0.1, -0.75, side * -0.11)), (part, pose) => {
      /* asleep he stretches his arms out to the front, otherwise his fists stay on the ground while his trunk moves */
      part.rotation.x -= pose.sleep * (1.35 - side * 0.11) + lean(pose) * (1 - pose.sleep);
      part.rotation.z = side * pose.sleep * 0.2;
      part.position.y = (lean(pose) * 1.9 + crouch(pose)) * (1 - pose.sleep) * METER;
    }), none, at(CHEST));
    const lower = limb(at(ELBOW, side), during(stamping(stepping(phase, 0.05, -0.45, -0.35, side * 0.05))), small({
      horn: [spike(on(side, [[1.72, 3.04, 0.22], [2.02, 3.14, -0.08], [2.32, 3.55, -0.45], [2.48, 4.08, -0.68], [2.53, 4.62, -0.78]]), [0.34, 0.3, 0.2, 0.11, 0.006], HORN, 14)],
      hair: hairs([1.5, 2.5, 0.3], [1.2, 2.1, 0.62], 7, 0.5, side),
    }), at(SHOULDER, side));
    const hand = limb(at(WRIST, side), during(stamping(stepping(phase, -0.2, 0.7, 0.5, side * 0.06)), (part, { sleep }) => void (part.rotation.x += sleep * 0.6)), small({
      horn: [
        spike(on(side, [[1.02, 0.24, 1.36], [1.02, 0.22, 1.04], [1.0, 0.44, 0.78], [0.99, 0.84, 0.7], [1.0, 1.26, 0.85]]), [0.19, 0.18, 0.15, 0.1, 0.006], CLAW, 12),
        spike(on(side, [[0.6, 0.32, 1.34], [0.57, 0.34, 1.08], [0.6, 0.55, 1.02], [0.68, 0.7, 1.14]]), [0.16, 0.14, 0.09, 0.006], CLAW),
      ],
    }), at(ELBOW, side));
    lower.limbs = [hand];
    arm.limbs = [lower];
    return arm;
  });

  const legs = both((side) => {
    const phase = side > 0 ? 1 : 0;
    const leg = limb(at(HIP, side), during(stepping(phase, 0.28, -0.12, 0, side * 0.09), (part, { sleep }) => {
      /* asleep they are folded below him, with the knees to the front and a little apart */
      part.rotation.x -= sleep * 0.9;
      part.rotation.z = side * sleep * 0.25;
    }), none);
    const lower = limb(at(KNEE, side), during(stepping(phase, 0.05, 0.5, 0, side * -0.05), (part, { sleep }) => void (part.rotation.x += sleep * 1.9)), none, at(HIP, side));
    const claw = (points: Point[]) => spike(on(side, points), [0.13, 0.11, 0.07, 0.005], CLAW);
    const foot = limb(at(HEEL, side), during(stepping(phase, -0.24, 0.1, 0, side * -0.04), (part, { sleep }) => void (part.rotation.x -= sleep)), small({
      horn: [
        claw([[1.36, 0.32, -1.62], [1.38, 0.31, -1.42], [1.4, 0.22, -1.22], [1.41, 0.08, -1.05]]),
        claw([[1.74, 0.31, -1.84], [1.86, 0.29, -1.65], [1.95, 0.2, -1.48], [1.98, 0.07, -1.34]]),
        claw([[1.72, 0.29, -2.42], [1.84, 0.27, -2.3], [1.93, 0.19, -2.17], [1.95, 0.07, -2.05]]),
      ],
    }), at(KNEE, side));
    lower.limbs = [foot];
    leg.limbs = [lower];
    return leg;
  });

  /* a little raised, so that his forefeet have room */
  const chest = limb(at(CHEST), during(inTantrum((part, { time, strike }) => void (part.rotation.x = Math.sin(time * 1.4) * 0.012 - strike * 0.16), () => 0.3), (part, pose, { time }) => {
    /* he breathes slowly and deeply while he sleeps, and trembles before the spores burst out of him */
    part.rotation.x += lean(pose) + pose.sleep * Math.sin(time * 1.6) * 0.02;
    part.rotation.z = pose.swell * Math.sin(time * 37) * 0.018;
    part.position.y = -crouch(pose) * METER;
  }), none);
  chest.limbs = [head, ...arms];
  const tail = limb(at(TAIL[1]), (part, { time }) => void (part.rotation.z = Math.sin(time * 1.2) * 0.12), none);

  return new Sculpture({
    height: HEIGHT * METER,
    /* he lies down on his belly to sleep */
    motion: (body, moment) => void (body.position.y = -posed(moment).sleep * 1.9 * METER),
    limbs: [{ shapes: [] }, chest, ...legs, tail],
    skin: { surface: addFolds(painted({ roughness: 0.8, metalness: 0 }, { contrast: 0.75, depth: 0.6 })), shapes: skins() },
  }, scale);
}
