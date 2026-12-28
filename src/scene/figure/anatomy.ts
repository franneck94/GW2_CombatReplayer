/*
 * The body of a human as smooth surfaces that bend with the bones of the mannequin, and the places on it for clothes that fit.
 * Everything is in meters in the rest pose: it looks along +z, its left arm points along +x.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3, type MeshStandardMaterial } from "three";
import { bump, curve, limit, mix, smooth } from "./painting.ts";

export type Point = [x: number, y: number, z: number];
type Side = "L" | "R";
const FINGERS = ["thumb", "f_index", "f_middle", "f_ring", "f_pinky"];
const onSide = (side: Side) => ["shoulder", "upper_arm", "forearm", "hand", "thigh", "shin", "foot", "toe", ...FINGERS.flatMap((finger) => ["01", "02", "03"].map((joint) => finger + joint))].map((bone) => bone + side);
/** What a surface can be bound to. The numbers in its corners are the places in this list. */
export const BONES = ["hips", "spine001", "spine002", "spine003", "neck", "head", ...onSide("L"), ...onSide("R")];
const NUMBERS = new Map(BONES.map((bone, index) => [bone, index]));

export type Weights = [bone: string, weight: number][];
export type Weigh = (x: number, y: number, z: number) => Weights;
/** Something that a figure wears or is made of. The geometry knows its bones. */
export interface Skin {
  build: () => BufferGeometry;
  material: () => MeshStandardMaterial;
}

/* ---- bones ---- */

/** From one bone to the next along a line, softly around each joint */
const chain = (place: number, joints: [bone: string, start: number, soft: number][]): Weights => joints.map(([bone, start, soft], index) => {
  const next = joints[index + 1];
  const begun = index === 0 ? 1 : smooth(start - soft, start + soft, place);
  return [bone, begun - (next ? smooth(next[1] - next[2], next[1] + next[2], place) : 0)];
});
const scaled = (weights: Weights, by: number): Weights => weights.map(([bone, weight]) => [bone, weight * by]);

export const ofTorso: Weigh = (x, y) => {
  const spine = chain(y, [["hips", 0, 0], ["spine001", 1.03, 0.05], ["spine002", 1.17, 0.06], ["spine003", 1.3, 0.06], ["neck", 1.5, 0.025], ["head", 1.585, 0.025]]);
  const side = x > 0 ? "L" : "R";
  /* the shoulders move with the arms, and the hips a bit with the legs */
  const shoulder = 0.55 * smooth(0.07, 0.16, Math.abs(x)) * smooth(1.34, 1.42, y);
  const arm = 0.6 * smooth(0.14, 0.21, Math.abs(x)) * smooth(1.33, 1.41, y);
  const leg = 0.5 * smooth(0.93, 0.83, y) * smooth(0.01, 0.07, Math.abs(x));
  return [...scaled(spine, (1 - shoulder) * (1 - arm) * (1 - leg)), [`shoulder${side}`, shoulder * (1 - arm)], [`upper_arm${side}`, arm], [`thigh${side}`, leg]];
};
export const ofArm: Weigh = (x) => chain(Math.abs(x), [["upper_arm", 0, 0], ["forearm", 0.466, 0.04], ["hand", 0.742, 0.02]]).map(([bone, weight]) => [bone + (x > 0 ? "L" : "R"), weight]);
export const ofLeg: Weigh = (x, y) => chain(-y, [["thigh", -2, 0.1], ["shin", -0.53, 0.05], ["foot", -0.105, 0.025]]).map(([bone, weight]) => [bone + (x > 0 ? "L" : "R"), weight]);
export const ofFoot: Weigh = (x, _, z) => chain(z, [["foot", -1, 0.1], ["toe", 0.1, 0.03]]).map(([bone, weight]) => [bone + (x > 0 ? "L" : "R"), weight]);
/** Cloth that hangs from the hips. The part says how much it follows the legs. */
export const ofSkirt = (part = 0.85): Weigh => (x, y) => {
  const legs = smooth(0.97, 0.62, y) * part;
  const left = smooth(-0.09, 0.09, x);
  return [["hips", 1 - legs], ["thighL", legs * left], ["thighR", legs * (1 - left)]];
};
export const ofBone = (bone: string): Weigh => () => [[bone, 1]];
/** A hard piece moves like the cloth at one place, so that it does not bend. */
export const pinned = (weigh: Weigh, [x, y, z]: Point): Weigh => { const weights = weigh(x, y, z); return () => weights; };

export function bind(geometry: BufferGeometry, weigh: Weigh): BufferGeometry {
  const { position } = geometry.attributes;
  const [bones, weights] = [new Uint16Array(position.count * 4), new Float32Array(position.count * 4)];
  for (let index = 0; index < position.count; index++) {
    const strongest = weigh(position.getX(index), position.getY(index), position.getZ(index)).filter(([, weight]) => weight > 0.001).sort(([, a], [, b]) => b - a).slice(0, 4);
    const sum = strongest.reduce((total, [, weight]) => total + weight, 0);
    strongest.forEach(([bone, weight], slot) => {
      bones[index * 4 + slot] = NUMBERS.get(bone)!;
      weights[index * 4 + slot] = weight / sum;
    });
  }
  return geometry.setAttribute("skinIndex", new BufferAttribute(bones, 4)).setAttribute("skinWeight", new BufferAttribute(weights, 4));
}

/** The same for the right side. It takes what is bound to the left one. */
export function flipped(geometry: BufferGeometry): BufferGeometry {
  const other = geometry.clone();
  const { position, normal, skinIndex } = other.attributes;
  for (let index = 0; index < position.count; index++) {
    position.setX(index, -position.getX(index));
    normal.setX(index, -normal.getX(index));
    for (let slot = 0; skinIndex && slot < 4; slot++) {
      const bone = BONES[skinIndex.getComponent(index, slot)];
      skinIndex.setComponent(index, slot, NUMBERS.get(bone.replace(/L$/, "R")) ?? 0);
    }
  }
  const corners = other.index ? Array.from(other.index.array) : Array.from({ length: position.count }, (_, index) => index);
  for (let index = 0; index < corners.length; index += 3) [corners[index + 1], corners[index + 2]] = [corners[index + 2], corners[index + 1]];
  other.setIndex(corners);
  return other;
}

/** A surface from a formula. If it is closed, its first and its last column are at the same place, and the light has no seam there. */
export function cloth(columns: number, rows: number, at: (u: number, v: number) => Point, weigh: Weigh, isClosed = false): BufferGeometry {
  const [places, coordinates, faces]: [number[], number[], number[]] = [[], [], []];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      places.push(...at(column / columns, row / rows));
      coordinates.push(column / columns, row / rows);
      const index = row * (columns + 1) + column;
      if (row < rows && column < columns) faces.push(index, index + 1, index + columns + 2, index, index + columns + 2, index + columns + 1);
    }
  }
  const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(places), 3)).setAttribute("uv", new BufferAttribute(new Float32Array(coordinates), 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  if (isClosed) {
    const { normal } = geometry.attributes;
    const [first, last] = [new Vector3(), new Vector3()];
    for (let row = 0; row <= rows; row++) {
      const [start, end] = [row * (columns + 1), row * (columns + 1) + columns];
      first.fromBufferAttribute(normal, start).add(last.fromBufferAttribute(normal, end)).normalize();
      for (const index of [start, end]) normal.setXYZ(index, first.x, first.y, first.z);
    }
  }
  return bind(geometry, weigh);
}

/* ---- shapes ---- */

type Line = [place: number, value: number][];
export interface Build {
  /** Half the width, how far it reaches to the front and to the back, at each height */
  wide: (y: number) => number;
  front: (y: number) => number;
  back: (y: number) => number;
  /** Where the middle is */
  middle: (y: number) => number;
  /** What stands out from that at an angle: 0 is the front, and it grows to the left */
  torso: (angle: number, y: number) => number;
  arm: (x: number) => number;
  leg: (y: number) => number;
  hand: number;
}
const build = (wide: Line, front: Line, back: Line, torso: Build["torso"], arm: Line, leg: Line, hand: number): Build => ({
  wide: curve(wide), front: curve(front), back: curve(back), middle: curve([[0.85, -0.012], [1.0, -0.004], [1.12, 0.006], [1.3, -0.008], [1.4, -0.024], [1.5, -0.024], [1.57, -0.004], [1.66, 0.0]]), torso, arm: curve(arm), leg: curve(leg), hand,
});

export const WOMAN = build(
  [[0.8, 0.03], [0.83, 0.135], [0.88, 0.17], [0.92, 0.174], [0.97, 0.164], [1.03, 0.141], [1.09, 0.119], [1.13, 0.111], [1.19, 0.118], [1.26, 0.137], [1.33, 0.153], [1.39, 0.166], [1.43, 0.17], [1.455, 0.162], [1.474, 0.138], [1.492, 0.095], [1.512, 0.058], [1.55, 0.046], [1.6, 0.046], [1.66, 0.04]],
  [[0.8, 0.02], [0.83, 0.07], [0.9, 0.096], [0.98, 0.1], [1.08, 0.089], [1.13, 0.087], [1.2, 0.094], [1.3, 0.102], [1.38, 0.094], [1.44, 0.074], [1.48, 0.056], [1.52, 0.047], [1.6, 0.047]],
  [[0.8, 0.02], [0.83, 0.085], [0.87, 0.112], [0.92, 0.12], [0.98, 0.104], [1.06, 0.078], [1.13, 0.071], [1.22, 0.082], [1.32, 0.094], [1.4, 0.09], [1.46, 0.068], [1.5, 0.051], [1.54, 0.046], [1.6, 0.046]],
  (angle, y) => {
    const side = Math.abs(angle);
    const low = y < 1.318 ? 0.052 : 0.078;
    return 0.046 * Math.exp(-((Math.abs(side - 0.5) / 0.4) ** 2.4) - (Math.abs(y - 1.318) / low) ** 2.3) - 0.004 * bump(angle, y - 1.33, 0.12, 0.06) - 0.006 * bump(side - Math.PI, y - 1.25, 0.12, 0.2)
      + 0.004 * bump(side - 0.7, y - 1.462, 0.7, 0.008) - 0.0025 * bump(angle, y - 1.15, 0.09, 0.12);
  },
  [[0.168, 0.0], [0.174, 0.018], [0.187, 0.033], [0.21, 0.044], [0.245, 0.047], [0.3, 0.043], [0.36, 0.041], [0.42, 0.037], [0.466, 0.034], [0.5, 0.036], [0.54, 0.037], [0.6, 0.033], [0.67, 0.026], [0.72, 0.0225], [0.745, 0.023]],
  [[0.08, 0.034], [0.12, 0.033], [0.18, 0.036], [0.26, 0.045], [0.34, 0.054], [0.4, 0.056], [0.46, 0.051], [0.51, 0.051], [0.55, 0.055], [0.62, 0.063], [0.7, 0.073], [0.78, 0.082], [0.86, 0.086], [0.92, 0.076], [0.97, 0.045], [0.99, 0.01]],
  0.9,
);
export const MAN = build(
  [[0.8, 0.03], [0.83, 0.13], [0.88, 0.159], [0.93, 0.162], [1.0, 0.153], [1.08, 0.146], [1.15, 0.15], [1.22, 0.163], [1.3, 0.18], [1.37, 0.192], [1.42, 0.194], [1.452, 0.182], [1.477, 0.15], [1.497, 0.108], [1.515, 0.073], [1.55, 0.06], [1.6, 0.059], [1.66, 0.05]],
  [[0.8, 0.02], [0.83, 0.075], [0.9, 0.098], [0.98, 0.104], [1.08, 0.1], [1.16, 0.1], [1.24, 0.108], [1.33, 0.116], [1.4, 0.104], [1.45, 0.08], [1.49, 0.062], [1.53, 0.057], [1.6, 0.057]],
  [[0.8, 0.02], [0.83, 0.082], [0.88, 0.108], [0.93, 0.112], [1.0, 0.098], [1.08, 0.088], [1.16, 0.092], [1.26, 0.108], [1.36, 0.114], [1.43, 0.1], [1.47, 0.08], [1.51, 0.062], [1.55, 0.058], [1.6, 0.058]],
  (angle, y) => {
    const side = Math.abs(angle);
    return 0.017 * Math.exp(-(((side - 0.42) / 0.38) ** 2) - ((y - 1.355) / (y < 1.355 ? 0.042 : 0.06)) ** 2) - 0.005 * bump(angle, y - 1.33, 0.07, 0.08)
      + 0.004 * [1.1, 1.17, 1.235].reduce((sum, row) => sum + bump(side - 0.2, y - row, 0.15, 0.027), 0) - 0.003 * bump(angle, y - 1.16, 0.05, 0.13)
      + 0.01 * bump(side - 1.95, y - 1.31, 0.4, 0.08) + 0.012 * bump(side - 2.6, y - 1.38, 0.35, 0.07) - 0.008 * bump(side - Math.PI, y - 1.25, 0.12, 0.2) + 0.005 * bump(side - 0.75, y - 1.468, 0.7, 0.009);
  },
  [[0.16, 0.0], [0.167, 0.024], [0.182, 0.043], [0.208, 0.058], [0.24, 0.063], [0.28, 0.057], [0.34, 0.055], [0.4, 0.05], [0.45, 0.043], [0.48, 0.043], [0.52, 0.048], [0.57, 0.045], [0.64, 0.036], [0.71, 0.029], [0.745, 0.029]],
  [[0.08, 0.04], [0.12, 0.039], [0.18, 0.042], [0.26, 0.052], [0.34, 0.063], [0.4, 0.065], [0.46, 0.059], [0.51, 0.058], [0.55, 0.062], [0.62, 0.071], [0.7, 0.081], [0.78, 0.088], [0.86, 0.09], [0.92, 0.079], [0.97, 0.045], [0.99, 0.01]],
  1.08,
);

/** The arms and legs begin at their joints */
export const ARM: Point = [0.192, 1.441, -0.066];
export const LEG_X = 0.089;

/** A place on the body, or as far as the lift above it. The angle is 0 at the front and grows to the left. */
export function onTorso(shape: Build, angle: number, y: number, lift = 0): Point {
  const [side, forward] = [Math.sin(angle), Math.cos(angle)];
  const [wide, deep] = [shape.wide(y), forward > 0 ? shape.front(y) : shape.back(y)];
  /* a bit squarer than an ellipse */
  const radius = (Math.abs(side / wide) ** 2.25 + Math.abs(forward / deep) ** 2.25) ** (-1 / 2.25) + shape.torso(angle, y) + lift;
  return [side * radius, y, forward * radius + shape.middle(y)];
}
/** On the left arm. The angle is 0 at the side that is outside when the arm hangs down, and grows to the front. */
export function onArm(shape: Build, angle: number, x: number, lift = 0): Point {
  const [out, front] = [Math.cos(angle), Math.sin(angle)];
  const size = shape.arm(x);
  /* the muscle at the shoulder, in front of the upper arm and behind it, and those below the elbow */
  const muscle = size * (0.12 * bump(angle, x - 0.235, 1.1, 0.05) + 0.13 * bump(front - 1, x - 0.34, 0.5, 0.06) + 0.1 * bump(front + 1, x - 0.33, 0.5, 0.07) + 0.12 * bump(angle, x - 0.54, 1, 0.05) + 0.1 * bump(front + 1, x - 0.468, 0.35, 0.018));
  const flat = 1 - 0.2 * smooth(0.6, 0.73, x);
  return [x, ARM[1] - 0.012 * smooth(0.21, 0.15, x) + out * (size * flat + muscle + lift), ARM[2] + front * (size + muscle + lift) - 0.004 * bump(0, x - 0.46, 1, 0.08)];
}
/** On the left leg. The angle is 0 at the front and grows to the outside. */
export function onLeg(shape: Build, angle: number, y: number, lift = 0): Point {
  const [side, forward] = [Math.sin(angle), Math.cos(angle)];
  const size = shape.leg(y);
  const muscle = size * (0.24 * bump(forward + 1, y - 0.385, 0.8, 0.075) + 0.12 * bump(forward - 1, y - 0.53, 0.4, 0.03) + 0.1 * bump(forward - 1, y - 0.72, 0.7, 0.13) + 0.08 * bump(side - 1, y - 0.8, 0.6, 0.12) + 0.08 * bump(forward + 1, y - 0.7, 0.8, 0.12)) - size * 0.1 * bump(forward - 1, y - 0.33, 0.4, 0.13);
  const middle = mix(-0.034, 0.004, smooth(0.1, 0.5, y));
  return [LEG_X + side * (size + muscle + lift), y, middle + forward * (size + muscle + lift)];
}

const around = (u: number) => (u - 0.5) * Math.PI * 2;
export interface Cut {
  from: number;
  to: number;
  columns?: number;
  rows?: number;
  /** How far it is above the skin, for clothes with folds */
  lift?: number | ((angle: number, place: number) => number);
}
const liftOf = (lift: Cut["lift"], angle: number, place: number) => (typeof lift === "function" ? lift(angle, place) : (lift ?? 0));
/** Parts of the body. The front is in the middle of their pictures, and for arms the side that is outside. */
export const torso = (shape: Build, { from, to, columns = 72, rows = 60, lift }: Cut) => cloth(columns, rows, (u, v) => { const [angle, y] = [around(u), mix(from, to, v)]; return onTorso(shape, angle, y, liftOf(lift, angle, y)); }, ofTorso, true);
export const arm = (shape: Build, { from, to, columns = 32, rows = 44, lift }: Cut) => cloth(columns, rows, (u, v) => { const [angle, x] = [around(u), mix(from, to, v)]; return onArm(shape, angle, x, liftOf(lift, angle, x)); }, ofArm, true);
export const leg = (shape: Build, { from, to, columns = 36, rows = 48, lift }: Cut) => cloth(columns, rows, (u, v) => { const [angle, y] = [around(u), mix(from, to, v)]; return onLeg(shape, angle, y, liftOf(lift, angle, y)); }, ofLeg, true);

/* ---- hands and feet ---- */

const JOINTS: Record<string, Point[]> = {
  thumb: [[0.762, 1.422, -0.036], [0.8, 1.401, -0.016], [0.834, 1.381, 0.002], [0.858, 1.368, 0.012]],
  f_index: [[0.852, 1.44, -0.036], [0.9, 1.439, -0.035], [0.934, 1.438, -0.035], [0.96, 1.436, -0.035]],
  f_middle: [[0.855, 1.442, -0.06], [0.903, 1.441, -0.062], [0.937, 1.44, -0.064], [0.967, 1.438, -0.065]],
  f_ring: [[0.852, 1.442, -0.083], [0.897, 1.441, -0.084], [0.928, 1.44, -0.085], [0.955, 1.438, -0.086]],
  f_pinky: [[0.842, 1.44, -0.104], [0.887, 1.439, -0.108], [0.914, 1.438, -0.11], [0.937, 1.436, -0.112]],
};
/** The left hand with its fingers. More is added to its thickness for gloves. */
export function hand(shape: Build, more = 0): BufferGeometry[] {
  const size = shape.hand;
  const palm = cloth(20, 16, (u, v) => {
    const [angle, x] = [around(u), mix(0.728, 0.868, v)];
    const [wide, thick] = [curve([[0.728, 0.021], [0.76, 0.027], [0.8, 0.036], [0.845, 0.038], [0.862, 0.035], [0.868, 0.02]])(x) * size + more, curve([[0.728, 0.017], [0.77, 0.0165], [0.82, 0.0145], [0.855, 0.012], [0.868, 0.004]])(x) * size + more];
    /* the balls of the thumb and of the little finger, on the side of the palm */
    const ball = Math.max(0, -Math.cos(angle)) * (0.006 * bump(Math.sin(angle) - 0.5, x - 0.775, 0.5, 0.025) + 0.003 * bump(Math.sin(angle) + 0.6, x - 0.785, 0.4, 0.03));
    return [x, 1.44 + Math.cos(angle) * (thick + ball), mix(-0.066, -0.07, v) + Math.sin(angle) * wide];
  }, (x) => ofArm(x, 0, 0), true);
  const fingers = Object.entries(JOINTS).map(([name, joints]) => {
    const path = new CatmullRomCurve3(joints.map((joint) => new Vector3(...joint)));
    const thick = (name === "thumb" ? 0.0112 : name === "f_pinky" ? 0.0076 : 0.0088) * size + more;
    return cloth(10, 20, (u, v) => {
      const [center, along] = [path.getPoint(v), path.getTangent(v)];
      const side = new Vector3().crossVectors(new Vector3(0, 1, 0), along).normalize();
      const up = new Vector3().crossVectors(along, side);
      /* thicker at the joints, and round at the tip */
      const radius = thick * (mix(1.05, 0.8, v) + 0.07 * bump(0, v - 0.34, 1, 0.06) + 0.05 * bump(0, v - 0.67, 1, 0.05)) * Math.sqrt(Math.max(0.0004, 1 - smooth(0.88, 1, v) ** 2));
      const angle = around(u);
      return [center.x + (side.x * Math.sin(angle) + up.x * Math.cos(angle)) * radius, center.y + (side.y * Math.sin(angle) + up.y * Math.cos(angle)) * radius, center.z + (side.z * Math.sin(angle) + up.z * Math.cos(angle)) * radius];
    }, (x) => {
      const [first, second, third] = joints;
      return [["handL", 1 - smooth(first[0] - 0.006, first[0] + 0.012, x)], ...chain(x, [[`${name}01L`, 0, 0], [`${name}02L`, second[0], 0.007], [`${name}03L`, third[0], 0.006]]).map(([bone, weight]): [string, number] => [bone, weight * smooth(first[0] - 0.006, first[0] + 0.012, x)])];
    }, true);
  });
  return [palm, ...fingers];
}

/** A shoe on the left foot. The heel is its height in meters, and wide is how much wider than a small foot it is. */
export function shoe({ heel = 0.012, wide = 1, toe = 0.172 }: { heel?: number; wide?: number; toe?: number } = {}): BufferGeometry[] {
  const top = curve([[-0.096, 0.055], [-0.085, 0.098], [-0.05, 0.128], [0.0, 0.118], [0.05, 0.083], [0.1, 0.056], [0.145, 0.042], [toe, 0.022]]);
  const half = curve([[-0.096, 0.012], [-0.085, 0.026], [-0.05, 0.034], [0.0, 0.034], [0.06, 0.042], [0.1, 0.044], [0.14, 0.034], [toe, 0.008]]);
  /* a high heel lifts the back of the foot, but the toes stay on the ground */
  const sole = (z: number) => 0.008 + heel * smooth(0.075, -0.04, z);
  const upper = cloth(28, 40, (u, v) => {
    /* the first and the last rows close it */
    const inner = Math.min(1, v * 40, (1 - v) * 40);
    const [angle, z] = [around(u), mix(-0.096, toe, limit((v * 40 - 1) / 38))];
    const [low, high] = [sole(z), Math.max(sole(z) + 0.012, top(z) + heel * 0.2)];
    const [side, up] = [Math.sin(angle), Math.cos(angle)];
    /* flat below, round above */
    const width = inner * half(z) * wide * (up > 0 ? Math.sqrt(1 - up ** 2.6) : Math.min(1, Math.abs(side) * 1.6));
    return [LEG_X + 0.004 * smooth(0, 0.12, z) + Math.sign(side) * width, mix(low + 0.012, up > 0 ? mix(low + 0.012, high, up) : mix(low + 0.012, low, Math.min(1, -up * 3)), inner), z];
  }, ofFoot, true);
  const block = cloth(20, 4, (u, v) => {
    const angle = around(u);
    return [LEG_X + Math.sin(angle) * 0.026 * wide * mix(0.85, 1.05, v), mix(0, sole(-0.06) + 0.006, v), -0.058 + Math.cos(angle) * 0.034 * mix(0.8, 1.02, v)];
  }, ofFoot, true);
  const ground = cloth(28, 3, (u, v) => {
    const angle = around(u);
    const z = mix(0.036, 0.05, 0.5) + Math.cos(angle) * 0.132;
    return [LEG_X + 0.004 + Math.sign(Math.sin(angle)) * half(z) * wide * 1.08 * Math.min(1, Math.abs(Math.sin(angle)) * 1.8), mix(sole(z) - 0.008, sole(z) + 0.006, v), z];
  }, ofFoot, true);
  return heel > 0.014 ? [upper, block, ground] : [upper, ground];
}
