/* The smaller titans of Mount Balrior: fumarollers, ventshots and the beasts that make Greer stronger. Their limbs are not connected to them. */
import { Color, Euler, Quaternion, Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { Clay } from "../../figure/clay.ts";
import { ball } from "../../figure/geometry.ts";
import { glowing, painted } from "../creature.ts";
import { all, crawling, floating, nodding, Sculpture, stepping, striking, waving, type Motion } from "../sculpture.ts";
import { BEAST_BARK, plank, type Paint } from "./bark.ts";
import type { Point } from "./bones.ts";
import { BROWN, crusted, crustSurface, holeOf, rise, SULFUR, thorns, type Crater, type Strand, type ThornColors } from "./crust.ts";
import { BEAST_MOVES } from "./greer-moves.ts";
import { acting, inTurn, type Key } from "./moves.ts";
import { jointed } from "./traced.ts";
import { ROLLER_MOVES } from "./ura-moves.ts";

/* ---- fumaroller, in meters of the game ---- */

const hole = (bottom: Point, opensTo: Point, radius: number, depth: number): Crater => ({ bottom, opensTo: new Vector3(...opensTo).normalize().toArray(), radius, depth });
/** Kneaded only once for all of a kind. The clay is as fine as its cells are small, in meters. */
function kneaded<P extends string>(cell: number, craters: Crater[], parts: Record<P, Strand[]>, own: Parameters<typeof crusted>[1], { cuts = [], shallow = 0 }: { cuts?: Strand[]; shallow?: number } = {}): (part: P) => BufferGeometry {
  const done = new Map<P, BufferGeometry>();
  return (part) => {
    if (!done.has(part)) {
      const clay = new Clay(cell, cell * 0.3);
      for (const strand of parts[part]) clay.strand(...strand);
      for (const cut of [...craters.map(holeOf), ...cuts]) clay.cut(...cut);
      done.set(part, clay.build(crusted(craters, own, 0.45, shallow)));
    }
    return done.get(part)!.clone();
  };
}

const DARK_THORNS: ThornColors = [0x6a452c, 0x7a5840, 0xc8ac8c];
const PALE = new Color(0xe8c8a4);

const ROLLER_SPRINGS = [hole([-0.1, 4.3, -1.25], [0, 0.95, 0.15], 0.75, 1.1), hole([0.5, 4, -2.2], [0.15, 0.5, -0.85], 0.46, 0.8), hole([-2.05, 3.95, -0.7], [-0.2, 0.95, -0.25], 0.36, 0.6), hole([1.5, 4, -0.3], [0.3, 0.9, -0.1], 0.26, 0.4), hole([0.95, 4.2, 0.2], [0.1, 0.95, 0], 0.22, 0.35)];
type RollerPart = "body" | "tail" | "frontLeft" | "backLeft" | "frontRight" | "backRight";
const rollerPart = kneaded<RollerPart>(0.085, ROLLER_SPRINGS, {
  body: [
    [[[-0.05, 2.5, -1.7], [-0.05, 2.35, -0.5], [-0.05, 2.45, 0.8], [-0.1, 3.1, 2]], [1.65, 2.3, 2.3, 1.5]], [[[0, 1.3, 0.2], [0, 1, 1.3]], [1.3, 1.05]],
    /* the blunt snout, and the heavy lip below it */
    [[[-0.35, 4, 2.5], [-0.35, 3.7, 3.1], [-0.2, 3.1, 3.3]], [0.6, 0.66, 0.6]], [[[-1.5, 2.9, 2.3], [-0.3, 2.8, 2.9], [0.9, 2.9, 2.4]], [0.5, 0.55, 0.5]], [[[-1.35, 1.8, 2.1], [-0.4, 1.65, 2.75], [0.75, 1.75, 2.2]], [0.55, 0.62, 0.55]],
    /* the brows, and stones on its shoulders */
    [[[-1.1, 3.85, 2.5], [-1.85, 3.5, 1.2]], [0.55, 0.7]], [[[0.55, 3.85, 2.5], [1.65, 3.5, 1.2]], [0.55, 0.7]], [[[1.9, 3.1, -0.6], [1.8, 3, -1.8]], [0.95, 0.8]], [[[-1.9, 3, -0.6], [-1.7, 2.9, -1.8]], [0.9, 0.8]],
    /* the walls of its springs */
    [[[-0.1, 3.6, -1.3], [-0.1, 4.9, -1.2]], [1.35, 1.05]], [[[0.4, 3.6, -1.6], [0.55, 4.25, -2.5]], [0.9, 0.68]], [[[-1.9, 3.4, -0.6], [-2.1, 4.3, -0.75]], [0.7, 0.52]], [[[1.4, 3.6, -0.3], [1.55, 4.2, -0.3]], [0.5, 0.4]], [[[0.9, 3.8, 0.2], [0.97, 4.4, 0.2]], [0.45, 0.35]],
  ],
  tail: [[[[0, 2.3, -2.2], [0.05, 1.85, -3], [0.2, 1.45, -3.7], [0.35, 1.3, -4.2]], [1.1, 1.15, 1, 0.7]]],
  frontLeft: [[[[1.65, 1.35, 1.1], [2, 0.75, 1.45], [2.2, 0.36, 1.6]], [0.45, 0.58, 0.36]]],
  frontRight: [[[[-1.75, 1.4, 1.35], [-2.1, 0.8, 1.7], [-2.35, 0.36, 1.85]], [0.45, 0.58, 0.36]]],
  backLeft: [[[[1.15, 1.6, -1.8], [1.5, 1.1, -2.1]], [0.6, 0.55]], [[[1.95, 0.85, -2.4], [2.3, 0.4, -2.6]], [0.52, 0.38]]],
  backRight: [[[[-1.3, 1.8, -1.9], [-1.7, 1.3, -2.3]], [0.6, 0.5]], [[[-2.1, 0.9, -2.9], [-2.45, 0.4, -3.1]], [0.5, 0.36]]],
}, ({ x, y, z }, color, _, grain) => {
  /* dark below its thorns, sulfur around the springs, and the snout is pale */
  color.lerp(BROWN, Math.max(rise(-2.3, -3.2, z), rise(2.9, 3.6, y) * rise(0.2, 1, z), rise(2.5, 1.2, y) * rise(1, 2, z)) * 0.85).lerp(SULFUR, rise(4.6, 5.6, y + grain) * rise(0.6, -0.2, z) * 0.3);
  color.lerp(PALE, rise(1, 0.6, Math.hypot((x + 0.28) * 1.1, (y - 3.5) * 0.9, z - 3.6)) * 0.7);
}, { cuts: [[[[-1.5, 2.45, 2.6], [-0.3, 2.35, 3.5], [1, 2.45, 2.65]], [0.24, 0.26, 0.24]]] });

/** Thorns that lie back along a round body. They grow where `isBare` is false for a direction. */
function mane(count: number, seed: number, center: Point, reach: Point, length: number, isBare: (x: number, y: number, z: number) => boolean): [Point, Point, number][] {
  const random = createRandom(seed);
  const list: [Point, Point, number][] = [];
  while (list.length < count) {
    const [x, y, z] = new Vector3().setFromSphericalCoords(1, Math.acos(random() * 2 - 1), random() * Math.PI * 2).toArray();
    if (isBare(x, y, z)) continue;
    const own = length * (0.6 + random() * 0.7);
    const from: Point = [center[0] + x * reach[0], center[1] + y * reach[1], center[2] + z * reach[2]];
    /* the root is deep enough in the body to be hidden */
    list.push([[from[0] - x * 0.35, from[1] - y * 0.35, from[2] - z * 0.35], [from[0] + x * own * 0.75, from[1] + y * own * 0.75 + own * 0.1, from[2] + (z * 0.5 - 0.75) * own], own * 0.27]);
  }
  return list;
}

const ROLLER_ACTS = new Map<number, Key[]>([
  /* Mantle Grinder: it rolls over its side from 1 s on. Rock Smash hits with the head at 0.9 s. */
  [75078, ROLLER_MOVES.roll], [75108, ROLLER_MOVES.bite],
]);
/** Where in a pose of ROLLER_MOVES the feet, the body, its turn and that of the tail start */
const ROLLER_FEET: [name: RollerPart, first: number, joint: Point, phase: number, side: 1 | -1][] = [
  ["frontLeft", 0, [1.5, 1.6, 1.2], Math.PI, 1], ["backLeft", 3, [1, 1.7, -1.7], 0, 1], ["frontRight", 6, [-1.5, 1.6, 1.4], 0, -1], ["backRight", 9, [-1.1, 1.7, -1.8], Math.PI, -1],
];
const [ROLLER_BODY, ROLLER_TURN, ROLLER_TAIL] = [12, 15, 18];

/** A lump of rock with hot springs like chimneys on its back and a mane of thorns, on four loose stones */
export function fumaroller(scale: number): Sculpture {
  const METER = 1 / 4;
  const limb = jointed({ crust: crustSurface(), horn: painted({ roughness: 0.65 }, { depth: 0.8 }) });
  const at = ([x, y, z]: Point): Point => [x * METER, y * METER, z * METER];
  const small = (shapes: BufferGeometry[]) => shapes.map((shape) => shape.scale(METER, METER, METER));
  const now = Array<number>(21).fill(0);
  const isActing = (skill = 0) => ROLLER_ACTS.has(skill);
  const unlessActing = (motion: Motion): Motion => (part, moment) => motion(part, isActing(moment.pose.action?.skill) ? { ...moment, strike: 0 } : moment);
  const moved = (from: number): Motion => (part) => void part.position.set(now[from], now[from + 1], now[from + 2]).multiplyScalar(METER);
  const turned = (from: number): Motion => {
    const [angles, turn] = [new Euler(), new Quaternion()];
    return (part) => void part.quaternion.premultiply(turn.setFromEuler(angles.set(now[from], now[from + 1], now[from + 2], "YXZ")));
  };
  const straight: Motion = (part) => void part.rotation.set(0, 0, 0);
  const [body, tail]: [Point, Point] = [[-0.1, 2, -0.4], [0, 1.9, -2.5]];
  return new Sculpture({
    height: 5.8 * METER,
    limbs: [
      {
        motion: acting(now, now.map(() => 0), ROLLER_ACTS, ROLLER_TURN), shapes: [],
        limbs: [{
          ...limb(at(body), all(straight, unlessActing(nodding(0.3)), turned(ROLLER_TURN), moved(ROLLER_BODY)), {
            crust: small([rollerPart("body")]),
            /* around the head and on the shoulders, but not on the face, the belly and the springs */
            horn: small(thorns([...mane(44, 71, [-0.1, 2.6, 0.6], [2, 1.9, 2.1], 1.3, (x, y, z) => y < 0.1 || z < -0.35 || (z > 0.6 && Math.abs(x + 0.1) < 0.4) || z > 0.9), ...mane(12, 72, [0, 2.9, -1.2], [2.3, 1.2, 1], 1.1, (x, y, z) => Math.abs(x) < 0.75 || y < 0 || z > 0.5), ...mane(24, 74, [-0.15, 3.4, 1.7], [2.1, 0.95, 1.1], 1.1, (x, y, z) => y < 0.15 || Math.abs(x) < 0.2 || z > 0.85)], DARK_THORNS)),
          }),
          limbs: [limb(at(tail), all(straight, waving("y", 0.08, 1.1), turned(ROLLER_TAIL)), { crust: small([rollerPart("tail")]), horn: small(thorns(mane(60, 73, [0.15, 1.6, -3.1], [1, 0.95, 1.1], 0.9, (_, y, z) => z > 0.4 || y < -0.75), DARK_THORNS)) }, at(body))],
        }],
      },
      ...ROLLER_FEET.map(([name, first, joint, phase, side]) => limb(at(joint), all(straight, unlessActing(crawling(phase, side)), moved(first)), { crust: small([rollerPart(name)]) })),
    ],
  }, scale);
}

/* ---- ventshot, in meters of the game ---- */

const VENT_HOLES = [hole([-0.5, 8.8, 0], [-0.3, 0.85, -0.42], 1.35, 1.5), hole([0.65, 8.35, 1.7], [0.15, 0.1, 1], 0.66, 0.9), hole([-0.9, 7.15, 1.25], [-0.15, -0.3, 1], 0.72, 0.8), hole([0.35, 6.95, 1.2], [0.1, -0.35, 1], 0.55, 0.8), hole([0, 5.95, 0], [0, 0.2, 1], 0.8, 0.9), hole([-0.05, 4.75, -0.1], [0, 0.15, 1], 0.5, 0.6)];
type VentPart = "trunk" | "fist" | "hand" | "rightLeg" | "leftLeg";
const ventPart = kneaded<VentPart>(0.1, VENT_HOLES, {
  trunk: [
    /* the head is one large leaning crater with a pointed edge */
    [[[0.2, 8.1, -0.3], [0.1, 8.5, 0.5], [-0.1, 8.1, 1.3]], [2, 2.1, 1.65]], [[[-1, 9, -0.9], [0.2, 9.5, -1], [1.3, 9.2, 0]], [0.85, 0.95, 0.8]], [[[0.1, 9.4, 0.1], [0, 10.7, 0.1]], [0.8, 0.14]], [[[0, 9, 1.6], [-0.1, 10.5, 2.1]], [0.7, 0.12]],
    /* heavy brows, and the lower edge of its mouth */
    [[[-1.5, 8.5, 0.9], [-2, 8, 0.3]], [0.95, 0.85]], [[[1.5, 8.6, 0.5], [1.6, 8, -0.3]], [0.95, 0.9]], [[[1.2, 7, 1.3], [0, 6.65, 1.9], [-1.5, 7, 1.3]], [0.45, 0.34, 0.45]],
    /* the back and the edges of the open chest */
    [[[0, 6.9, -0.7], [0, 5.8, -0.75], [-0.1, 4.6, -0.8]], [1.2, 0.95, 0.95]], [[[1.25, 6.7, -0.1], [1, 5.6, 0], [0.3, 4.5, 0.1]], [0.5, 0.55, 0.45]], [[[-1.25, 6.7, -0.1], [-1, 5.6, 0], [-0.4, 4.5, 0.1]], [0.5, 0.55, 0.45]],
    [[[0.1, 4.1, -0.9], [0, 3.6, -0.9]], [0.9, 0.6]],
  ],
  /* the large stones around her right shoulder do not touch each other */
  fist: [
    [[[-2.2, 7.9, -0.1], [-2.6, 7.3, 0]], [1, 0.95]], [[[-2.5, 7.3, -2.7], [-2.9, 6.8, -2.6]], [0.9, 0.85]], [[[-2.7, 6.2, -0.4], [-3, 5.9, -0.5]], [0.62, 0.55]], [[[-3.3, 5.35, -0.6], [-3.4, 5.2, -0.6]], [0.5, 0.45]],
    [[[-3.9, 4.6, -0.9], [-4.1, 3.6, -0.7], [-4, 2.9, -0.5]], [0.85, 0.98, 0.65]], [[[-3.2, 4.1, 0.1], [-3.1, 3.5, 0.3]], [0.62, 0.5]], [[[-2.9, 5, 0.2], [-2.4, 5.3, 0.4]], [0.32, 0.2]],
  ],
  hand: [
    [[[1.9, 6.8, -0.1], [2.5, 6.4, -0.3]], [0.75, 0.8]], [[[2.8, 5.7, -0.5], [3, 5.3, -0.5]], [0.58, 0.52]], [[[3.15, 4.8, -0.4], [3.3, 4.5, -0.3]], [0.5, 0.42]], [[[3.6, 4, -0.1], [3.8, 3.3, 0.1], [3.9, 2.9, 0.1]], [0.72, 0.78, 0.55]],
  ],
  rightLeg: [[[[-0.9, 4.6, -0.1], [-1.3, 3.9, 0]], [0.75, 0.62]], [[[-1.6, 3.3, 0], [-2, 2.6, 0.1]], [0.52, 0.66]], [[[-2, 2.3, -0.1], [-2.2, 1.4, -0.9], [-2.3, 0.3, -2.1]], [0.5, 0.4, 0.1]]],
  leftLeg: [[[[0.8, 4.5, -0.3], [1, 4, 0.2]], [0.8, 0.66]], [[[1.3, 3.5, 0.5], [1.5, 2.9, 1]], [0.55, 0.62]], [[[1.6, 2.6, 1.1], [1.8, 1.4, 0.8], [2, 0.12, 0.3]], [0.55, 0.42, 0.1]]],
}, ({ x, y }, color, _, grain) => void color.lerp(BROWN, Math.max(rise(5.2, 3.4, y) * 0.75, rise(7.2, 6.4, y) * 0.35, rise(4.6, 3.8, y) * rise(2.4, 3, x) * 0.7)).lerp(SULFUR, rise(9.9, 11, y + grain * 0.6) * 0.5), { shallow: 0.6 });

/** Like a human of loose stones. Its head and its chest are open and full of green water. */
export function ventshot(scale: number): Sculpture {
  const METER = 1 / 5;
  const limb = jointed({ crust: crustSurface(), horn: painted({ roughness: 0.65 }, { depth: 0.8 }) });
  const at = ([x, y, z]: Point): Point => [x * METER, y * METER, z * METER];
  const part = (name: VentPart) => [ventPart(name).scale(METER, METER, METER)];
  const spikes = Array.from({ length: 20 }, (_, index): [Point, Point, number] => {
    const [turn, row] = [index * 2.4, index % 4];
    const from: Point = [3.85 + Math.cos(turn) * 0.5, 4.1 - row * 0.4, 0.1 + Math.sin(turn) * 0.5];
    return [from, [from[0] + 0.35 + Math.cos(turn) * 0.45, from[1] - 0.85, from[2] + Math.sin(turn) * 0.5], 0.24];
  });
  return new Sculpture({
    height: 10.9 * METER,
    limbs: [
      limb(at([-0.9, 4.6, -0.2]), stepping(1), { crust: part("rightLeg") }), limb(at([0.8, 4.6, -0.2]), stepping(0), { crust: part("leftLeg") }),
      {
        ...limb([0, 0, 0], floating(0, 0.02), { crust: part("trunk") }),
        limbs: [limb(at([-1.9, 7.6, -0.2]), striking(-1, 1.4), { crust: part("fist") }), limb(at([1.7, 7, 0]), striking(1, 1.4), { crust: part("hand"), horn: thorns(spikes, DARK_THORNS).map((shape) => shape.scale(METER, METER, METER)) })],
      },
    ],
  }, scale);
}

/* ---- the beasts of Greer ---- */

/** From a groove to a ridge of the bark of the beasts, near the root of a piece and at its tip */
const BLIGHTED: Paint = (ridge, along, own) => {
  const color = new Color(0x2a0716).lerp(new Color(0xa03458), ridge).lerp(new Color(0xc6586e), Math.max(0, ridge - 0.6));
  const tip = Math.min(1, Math.max(0, (along - 0.5 - own * 0.2) / 0.4)) * (0.35 + ridge * 0.65);
  return color.multiplyScalar(0.4 + Math.min(1, along * 1.6) * 0.6).lerp(new Color(0xc9b254), tip);
};
/** The face, where the bark of the head starts, in meters of the game */
const FACE: Point = [0.5, 4.52, 0.55];

/** What the beasts do: Blighting Stab hits at 1.5 s, and an orb flies to Greer at 6.3 s, as the beast drops down. */
const BEAST_ACTS = new Map<number, Key[]>([[74299, BEAST_MOVES.stab], [75046, inTurn([0, BEAST_MOVES.rise], [5.74, BEAST_MOVES.drop])]]);
/** Where in a pose of BEAST_MOVES the legs are, each with its top and its tip, and then the body, its turn and that of the head */
const BEAST_LEGS = { frontLeft: 0, backLeft: 6, frontRight: 12, backRight: 18 };
const [BEAST_BODY, BEAST_TURN, BEAST_HEAD] = [24, 27, 30];

/** A hunched body of splintered bark that opens around a glowing eye like a flower. It walks on four splinters that do not touch it. */
export function blightBeast(scale: number): Sculpture {
  const METER = 1 / 3.05;
  const limb = jointed({ bark: painted({ roughness: 0.85 }, { contrast: 0.4, depth: 1 }), eye: glowing(0xc8d020, 1.3) });
  const at = ([x, y, z]: Point): Point => [x * METER, y * METER, z * METER];
  const pieces = (name: keyof typeof BEAST_BARK, seed: number) => BEAST_BARK[name].map((piece, index) => plank(piece, seed + index, BLIGHTED).scale(METER, METER, METER));
  const now = Array<number>(33).fill(0);
  const isActing = (skill = 0) => BEAST_ACTS.has(skill);
  /* the general strike is left out during its own attacks */
  const unlessActing = (motion: Motion): Motion => (part, moment) => motion(part, isActing(moment.pose.action?.skill) ? { ...moment, strike: 0 } : moment);
  /** Moved to where its top is, and turned to where its tip is */
  const reaching = (from: number, long: Point): Motion => {
    const [rest, way, turn] = [new Vector3(...long).normalize(), new Vector3(), new Quaternion()];
    return (part) => {
      part.position.set(now[from], now[from + 1], now[from + 2]).multiplyScalar(METER);
      way.set(long[0] + now[from + 3] - now[from], long[1] + now[from + 4] - now[from + 1], long[2] + now[from + 5] - now[from + 2]).normalize();
      part.quaternion.premultiply(turn.setFromUnitVectors(rest, way));
    };
  };
  const turned = (from: number): Motion => {
    const [angles, turn] = [new Euler(), new Quaternion()];
    return (part) => void part.quaternion.premultiply(turn.setFromEuler(angles.set(now[from], now[from + 1], now[from + 2], "YXZ")));
  };
  const straight: Motion = (part) => void part.rotation.set(0, 0, 0);
  const leg = (name: keyof typeof BEAST_LEGS, joint: Point, tip: Point, phase: number, side: 1 | -1) =>
    limb(at(joint), all(straight, unlessActing(crawling(phase, side)), reaching(BEAST_LEGS[name], [tip[0] - joint[0], tip[1] - joint[1], tip[2] - joint[2]])), { bark: pieces(name, 700 + phase * 10 + side * 40) });
  const body: Point = [0.1, 3.9, -1.5];
  const neck: Point = [0.5, 4.8, -0.3];
  return new Sculpture({
    height: 2.3,
    limbs: [
      {
        motion: all(acting(now, now.map(() => 0), BEAST_ACTS, BEAST_TURN), floating(0, 0.03)), shapes: [],
        limbs: [{
          ...limb(at(body), all(straight, turned(BEAST_TURN), (part) => void part.position.set(now[BEAST_BODY], now[BEAST_BODY + 1], now[BEAST_BODY + 2]).multiplyScalar(METER)), { bark: pieces("trunk", 600) }),
          limbs: [limb(at(neck), all(straight, unlessActing(nodding(0.4)), turned(BEAST_HEAD)), { bark: pieces("head", 660), eye: [ball(0.34 * METER, 3).scale(1, 1, 0.5).translate(...at(FACE))] }, at(body))],
        }],
      },
      leg("frontLeft", [2.2, 3.4, 0.2], [1.6, 0.1, 1.4], Math.PI, 1), leg("backLeft", [1.6, 3, -3.6], [2.7, 0, -3.3], 0, 1), leg("frontRight", [-1.2, 3, 0.3], [-0.3, -0.2, 1.9], 0, -1), leg("backRight", [-1.4, 2.8, -2.5], [-2.5, 0, -1.7], Math.PI, -1),
    ],
  }, scale);
}
