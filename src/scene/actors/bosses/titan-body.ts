/* The body of the titans of Mount Balrior that Greer and Ura share: a trunk on four bent legs with two long arms, and the movements of its attacks. */
import { Euler, MathUtils, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { all, nodding, Sculpture, type Limb, type Moment, type Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { acting, type Key } from "./moves.ts";
import { jointed, type Pieces } from "./traced.ts";

/** The places of Greer and Ura are in meters of the game, where the body is almost six times as large as at the scale 1. */
export const METER = 1 / 5.82;
/** The places of the bare body are in meters of a Proto-Greerling, which is so much smaller. */
export const BARE = 1 / 0.6;

/** From meters of a Proto-Greerling to those of Greer */
export const bare = ([x, y, z]: Point): Point => [x * BARE, y * BARE, z * BARE];
/** Around it both the hips and the chest turn. */
export const CHEST: Point = bare([0.23, 3.94, 0.13]);
const NECK: Point = bare([-0.2, 7.05, 0.8]);
type Joints = [root: Point, middle: Point, end: Point];
/** The shoulder, the elbow, and the place inside the fingers that touches the ground */
const JOINTS: Record<-1 | 1, Joints> = {
  [-1]: [bare([-1.65, 6.38, 0.82]), bare([-2.8, 4.42, 0.42]), [-9.8, 6.5, 9.6]],
  1: [bare([1.31, 7.14, 0.74]), bare([2.28, 5.22, -0.11]), [8.9, 8.4, 8.4]],
};
/** The hip, the knee and the foot */
const LEG_JOINTS = {
  frontLeft: [bare([0.88, 3.55, -0.1]), bare([3.76, 2.94, 2.75]), bare([4.72, 0.06, 3.55])],
  backLeft: [bare([0.3, 3.35, -0.55]), bare([2.37, 5.35, -3.96]), bare([5.45, 0.06, -6.45])],
  frontRight: [bare([0.02, 3.52, 0.7]), bare([-2.01, 2.43, 4.58]), bare([-3.65, 0.06, 5.95])],
  backRight: [bare([-0.45, 3.3, 0.15]), bare([-3.41, 3.98, -2.16]), bare([-7.7, 0.06, -5.8])],
} satisfies Record<string, Joints>;
export type Leg = keyof typeof LEG_JOINTS;
const LEG_NAMES = Object.keys(LEG_JOINTS) as Leg[];
/** What the limbs wear */
export type Part = "chest" | "head" | "rightUpper" | "rightLower" | "leftUpper" | "leftLower" | Leg | `${Leg}Lower`;

/** The pose of TITAN_MOVES in which it stands */
const RESTING = [...JOINTS[-1][2], ...JOINTS[1][2], ...Array<number>(21).fill(0)];
/** Where in a pose the feet, the place of the body, and the turns of the hips and of the chest start */
const [FEET, BODY, HIPS, TURNED] = [6, 18, 21, 24];
/** The height of a hand that lies on the ground */
const GROUND = 1.5;

type Check = (moment: Moment) => boolean;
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

function arm(side: 1 | -1, now: number[], isActing: Check, isUnder: Check): [upper: Motion, lower: Motion] {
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
    if (!isUnder(moment)) goal.y = Math.max(GROUND, goal.y);
  });
}

/** The leg of a spider, which lifts off the ground and reaches to the front. All of its feet are on the ground while it stands. */
function leg(name: Leg, now: number[], isUnder: Check): [upper: Motion, lower: Motion] {
  const joints = LEG_JOINTS[name];
  const [hip, , foot] = joints.map((place) => new Vector3(...place));
  const first = FEET + LEG_NAMES.indexOf(name) * 3;
  const side = name.endsWith("Left") ? 1 : -1;
  const phase = (name.startsWith("front") ? 0 : Math.PI) + (side > 0 ? Math.PI : 0);
  const step = new Euler();
  return reaching(joints, now, HIPS, (goal, moment) => {
    const { stride, pose } = moment;
    const angle = stride * Math.PI * 1.6 + phase;
    const share = Math.min(1, pose.speed / 1.5);
    goal.copy(foot).sub(hip).applyEuler(step.set(0, side * Math.sin(angle) * 0.2 * share, side * Math.max(0, Math.cos(angle)) * 0.14 * share)).add(hip);
    goal.set(goal.x + now[first], isUnder(moment) ? goal.y + now[first + 1] : Math.max(foot.y, goal.y + now[first + 1]), goal.z + now[first + 2]);
  });
}

export interface TitanPlan<S extends string> {
  /** In meters of the game */
  height: number;
  /** One skin for all limbs. In the numbers of the limbs the hips are 0, the upper and lower part of each leg 1 to 8 in the order of `Leg`, the chest 9, the head 10, the right arm 11 and 12, the left arm 13 and 14. */
  skin: { surface: MeshStandardMaterial; shapes: BufferGeometry[] };
  surfaces: Record<S, MeshStandardMaterial>;
  pieces: Partial<Record<Part, Pieces<S>>>;
  /** What it does in its attacks, as poses of TITAN_MOVES */
  acts: Map<number, Key[]>;
  /** The attacks in which it goes below the ground */
  below?: ReadonlySet<number>;
  /** How much of a bow of the chest the head turns back, so that a low head stays above the ground */
  looksUp?: number;
  extras?: Limb[];
}

export function titanBody<S extends string>({ height, skin, surfaces, pieces, acts, below, looksUp = 0, extras = [] }: TitanPlan<S>, scale: number): Sculpture {
  const limb = jointed<S>(surfaces);
  const isActing: Check = ({ pose }) => acts.has(pose.action?.skill ?? 0);
  const isUnder: Check = ({ pose }) => below?.has(pose.action?.skill ?? 0) ?? false;
  /* leaves out the general strike during these attacks */
  const unlessActing = (motion: Motion): Motion => (part, moment) => motion(part, isActing(moment) ? { ...moment, strike: 0 } : moment);
  const at = (place: Point): Point => [place[0] * METER, place[1] * METER, place[2] * METER];
  const small = (shapes: Pieces<S> = {}): Pieces<S> => { for (const shape of Object.values<BufferGeometry[] | undefined>(shapes)) shape?.forEach((part) => part.scale(METER, METER, METER)); return shapes; };
  const now = [...RESTING];
  const jointedTwice = (upperName: Part, lowerName: Part, [root, middle]: Joints, [upper, lower]: [Motion, Motion]): Limb =>
    ({ ...limb(at(root), upper, small(pieces[upperName]), at(CHEST)), limbs: [limb(at(middle), lower, small(pieces[lowerName]), at(root))] });
  const hips = { ...limb(at(CHEST), all(acting(now, RESTING, acts, HIPS), bending(now, HIPS)), {}), limbs: LEG_NAMES.map((name) => jointedTwice(name, `${name}Lower`, LEG_JOINTS[name], leg(name, now, isUnder))) };
  const chest = {
    ...limb(at(CHEST), bending(now, TURNED), small(pieces.chest)),
    limbs: [limb(at(NECK), all(unlessActing(nodding(0.22)), (part) => void (part.rotation.x -= Math.max(0, now[TURNED]) * looksUp)), small(pieces.head), at(CHEST)), jointedTwice("rightUpper", "rightLower", JOINTS[-1], arm(-1, now, isActing, isUnder)), jointedTwice("leftUpper", "leftLower", JOINTS[1], arm(1, now, isActing, isUnder))],
  };
  return new Sculpture({ height: height * METER, limbs: [hips, chest, ...extras], skin }, scale);
}
