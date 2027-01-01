/* The smaller titans of Mount Balrior: fumarollers, ventshots and the beasts that make Greer stronger. Their limbs are not connected to them. */
import { Color, Euler, Quaternion, Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, bowl, cone } from "../../figure/geometry.ts";
import { glowing, painted, rough } from "../creature.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, type Limb, type Motion } from "../sculpture.ts";
import { BEAST_BARK, plank, type Paint } from "./bark.ts";
import { curved, pointTo, type Point } from "./bones.ts";
import { BEAST_MOVES } from "./greer-moves.ts";
import { acting, inTurn, type Key } from "./moves.ts";
import { jointed } from "./traced.ts";
import { pebble, spring } from "./ura.ts";

const springStone = () => ({ skin: rough(0x8e5a3c, { roughness: 0.85 }), dark: rough(0x6a4a38, { roughness: 0.9 }), pale: rough(0xc9a06a, { roughness: 0.75 }), wet: painted({ roughness: 0.32 }, { depth: 1.6 }) });

/** Pointed horns that grow out of a round body to all sides */
function thorns(count: number, seed: number, center: Point, reach: Point, length: number, from: number, to: number): BufferGeometry[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const angle = from + random() * (to - from);
    const height = -0.1 + random() * 0.95;
    const flat = Math.sqrt(1 - height * height);
    const out: Point = [Math.sin(angle) * flat, height, Math.cos(angle) * flat];
    const own = length * (0.6 + random() * 0.7);
    return pointTo(curved([[0, -0.1, 0], [0, own * 0.35, 0], [own * 0.05, own * 0.7, 0], [own * 0.14, own, 0]], own * 0.17), [out[0], out[1] + 0.5, out[2]]).translate(center[0] + out[0] * reach[0], center[1] + out[1] * reach[1], center[2] + out[2] * reach[2]);
  });
}

/** A lump of rock with hot springs like chimneys on its back, full of thorns, on six loose stones */
export function fumaroller(scale: number): Sculpture {
  const { skin, dark, pale, wet } = springStone();
  const springs = ([[[0, 1.42, -0.12], [0, 1, 0.12], 0.27], [[0.44, 1.24, -0.3], [0.5, 1, -0.2], 0.19], [[-0.42, 1.24, 0.04], [-0.5, 1, 0.1], 0.17], [[0.04, 1.12, -0.74], [0, 0.8, -1], 0.21]] as [Point, Point, number][]).map(([at, opensTo, radius], index) => spring(radius, at, opensTo, 30 + index));
  return new Sculpture({
    height: 1.6,
    limbs: [
      {
        motion: floating(0, 0.025),
        shapes: [
          [skin, pebble(1.3, 1.05, 1.5, 361).translate(0, 0.74, -0.1), ...around(7, (angle, index) => pebble(0.62, 0.5, 0.6, 362 + index).translate(Math.sin(angle) * 0.44, 0.66 + (index % 3) * 0.12, Math.cos(angle) * 0.54 - 0.1)), ...springs.map(({ wall }) => wall)],
          [pale, ...springs.map(({ edge }) => edge)],
          [wet, ...springs.map(({ water }) => water)],
          [dark, ...thorns(20, 71, [0, 0.7, -0.08], [0.56, 0.44, 0.62], 0.56, -2.4, 2.4), ...thorns(9, 72, [0, 0.7, 0.16], [0.44, 0.34, 0.4], 0.4, -1, 1)],
        ],
        limbs: [{
          at: [0, 0.56, 0.62], motion: nodding(0.5),
          /* a snout with an open end */
          shapes: [[skin, pebble(0.5, 0.42, 0.5, 371)], [pale, bowl(0.2).rotateX(-Math.PI / 2 - 0.25).translate(0, -0.06, 0.32), ...both((side) => cone(0.05, 0.26, 5).rotateZ(-side * 0.6).translate(side * 0.2, 0.18, 0.06))]],
        }],
      },
      ...both((side) => [0.52, -0.06, -0.62].map((z, index): Limb => ({ at: [side * 0.62, 0.3, z], motion: crawling(index * Math.PI + (side > 0 ? Math.PI : 0), side), shapes: [[skin, pointTo(pebble(0.27, 0.5, 0.27, 374 + index * 2 + side), [-side * 0.35, 1, -0.2]).translate(0, -0.06, 0)]] }))).flat(),
    ],
  }, scale);
}

/** Like a human of brown stones. Its chest and its head are open and full of green water. */
export function ventshot(scale: number): Sculpture {
  const { skin, dark, pale, wet } = springStone();
  const [belly, face] = [spring(0.2, [0, 1.22, 0.18], [0, 0.15, 1], 41), spring(0.25, [0.06, 1.66, 0.31], [0.25, 0.35, 1], 42)];
  const arm = (side: 1 | -1): Limb => {
    const size = side > 0 ? 0.8 : 1.15;
    return {
      at: [side * 0.44, 1.66, 0], motion: striking(side, 1.4),
      shapes: [
        [skin, pebble(0.36 * size, 0.44 * size, 0.34 * size, 380 + side).translate(side * 0.04, -0.04, 0), pebble(0.22 * size, 0.34, 0.2 * size, 383 + side).translate(side * 0.1, -0.38, 0.02), pebble(0.32 * size, 0.44, 0.3 * size, 386 + side).translate(side * 0.18, -0.78, 0.1)],
        /* longer on the thin arm */
        [dark, ...[-2, -1, 0, 1, 2].map((index) => pointTo(cone(0.035, side > 0 ? 0.26 : 0.12, 5), [0.1 * index, -1, 0.3]).translate(side * 0.18 + index * 0.05, -1.02, 0.14))],
      ],
    };
  };
  return new Sculpture({
    height: 2,
    limbs: [
      ...both((side): Limb => ({
        at: [side * 0.16, 0.92, 0], motion: stepping(side > 0 ? 0 : 1),
        shapes: [[skin, pebble(0.25, 0.44, 0.26, 390 + side).translate(side * 0.02, -0.18, 0), pebble(0.18, 0.28, 0.2, 393 + side).translate(side * 0.05, -0.42, 0.02)], [dark, pointTo(cone(0.1, 0.56, 7), [0, -1, 0.05]).translate(side * 0.07, -0.66, 0.02)]],
      })),
      {
        motion: floating(0, 0.02),
        shapes: [
          [skin, pebble(0.36, 0.34, 0.32, 396).translate(0, 0.96, 0), pebble(0.56, 0.62, 0.42, 397).translate(0, 1.26, -0.1), pebble(0.82, 0.62, 0.6, 398).translate(0, 1.66, -0.08), pebble(0.5, 0.36, 0.44, 399).translate(-0.12, 1.92, -0.04), belly.wall, face.wall],
          [pale, belly.edge, face.edge, ...([[-0.1, 2.08], [0.16, 2.02], [0.02, 2.12]] as const).map(([x, y]) => cone(0.045, 0.22, 5).rotateZ(-x).translate(x, y, 0))],
          [wet, belly.water, face.water],
        ],
        limbs: both(arm),
      },
    ],
  }, scale);
}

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
