/* The Conjured Amalgamate: ruins held together by fire. Its arms reach over the platform as it was recorded. */
import { CatmullRomCurve3, Group, Matrix4, Quaternion, Vector3 } from "three";
import { ball, boulder, bowl, box, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, burning, Creature, glowing, rough } from "../creature.ts";
import { around, both, floating, nodding, Sculpture, type Limb } from "../sculpture.ts";

/** Everything here is in meters, as it has only one size. The platform is at the height 0. */
const BRONZE = 0x3f8076;
const ORNAMENT = 0x8d7a4c;
const FIRE = 0xff8a1e;

const smoothly = (progress: number) => { const t = Math.min(1, Math.max(0, progress)); return t * t * (3 - 2 * t); };
/** A piece of a column with grooves */
const drum = (radius: number, height: number) => join(rod(radius, radius * 0.94, height, 10), ...around(10, (angle) => box(radius * 0.22, height * 0.96, radius * 0.16).translate(0, 0, radius * 0.97).rotateY(angle)));
/** The scroll at the top of a column */
const scroll = (size: number) => tube(Array.from({ length: 9 }, (_, index): [number, number, number] => { const angle = index * 0.85; const radius = size * (1 - index * 0.095); return [Math.sin(angle) * radius, Math.cos(angle) * radius, 0]; }), Array.from({ length: 9 }, (_, index) => size * (0.26 - index * 0.018)), 6);

export function amalgamate(): Sculpture {
  const [bronze, ornament, dark, fire] = [rough(BRONZE, { metalness: 0.25 }), rough(ORNAMENT, { metalness: 0.35 }), rough(0x20393a), burning(FIRE, 0x3a1606, 7)];
  const chest = both((side): Limb => ({
    at: [side * 4.4, 9, 1.4], motion: floating(side, 0.14),
    shapes: [
      [bronze, plate([[-3.4, 2.4], [2.6, 3.1], [3.6, 0.6], [1.6, -3], [-2.2, -2.2]], 3.6, 0.3).scale(side, 1, 1), boulder(4.4, 3.4, 3.6, 83 + side).translate(side * 0.8, -4.2, -0.4)],
      [ornament, box(5, 0.5, 0.5).rotateZ(side * 0.1).translate(0, 2.4, 2.2), box(3.2, 0.5, 0.5).rotateZ(-side * 0.5).translate(side * 0.4, -1.8, 2.2), rod(0.9, 0.9, 0.5, 12).rotateX(Math.PI / 2).translate(side * 0.6, 0.6, 2.3)],
    ],
  }));
  const shoulders = both((side): Limb => ({
    at: [side * 9.4, 11.6, 0], motion: floating(side + 1, 0.16),
    shapes: [
      [bronze, drum(2.6, 3.4).rotateZ(Math.PI / 2 - side * 0.2), boulder(4.6, 3.6, 4.4, 87 + side).translate(side * 0.4, -1.6, 0), ...(side < 0 ? [drum(1.7, 5).rotateZ(0.12).translate(0, 5, 0), turned([[1.7, 0], [2.7, 1.2], [2.9, 1.9], [2.3, 1.9]], 12).rotateZ(0.12).translate(-0.3, 7.4, 0)] : [scroll(2.2).translate(0, 3.2, 1), box(3.6, 1.2, 3).rotateZ(-0.3).translate(0.6, 2, 0)])],
      [ornament, ring(2.7, 0.3).rotateY(Math.PI / 2 - side * 0.2).translate(side * 1.4, 0.3, 0), ...(side < 0 ? [ring(1.9, 0.26).rotateX(Math.PI / 2).rotateZ(0.12).translate(0, 3, 0)] : [])],
    ],
  }));
  const debris = Array.from({ length: 22 }, (_, index) => boulder(0.8 + (index % 4) * 0.5, 0.7 + (index % 3) * 0.5, 0.8, 100 + index).translate(Math.cos(index * 2.4) * (6 + (index % 5) * 1.6), -9 + ((index * 3.7) % 15), Math.sin(index * 2.4) * (4 + (index % 4))));
  return new Sculpture({
    height: 21,
    /* it sinks into the abyss at the end */
    motion: (part, { time, pose }) => {
      const isDead = pose.state?.name === "death";
      part.position.y = Math.sin(time * 0.8) * 0.25 - (isDead ? smoothly((pose.state!.since - 1) / 5) * 34 : 0);
      part.rotation.x = isDead ? smoothly(pose.state!.since / 3) * 0.35 : 0;
    },
    limbs: [
      { shapes: [[fire, tube([[0, -14, -1], [0.6, -4, 0], [-0.5, 3, 0.6], [0.4, 8.6, 1], [0, 13, 2.4]], [1.6, 2.4, 3, 3.6, 1.2], 9), ...both((side) => tube([[0, 9.6, 0.6], [side * 5, 10.4, 0.6], [side * 11, 11.4, 0]], [1.6, 0.9, 0.7], 6)), tube([[0.2, 9, 3], [2.6, 5, 4.2], [1.8, 0, 3.4]], [0.8, 1, 0.2], 6)]] },
      ...chest, ...shoulders,
      { at: [0, 1.6, 0.4], motion: floating(5, 0.2), shapes: [[bronze, ...around(6, (angle, index) => boulder(3.2, 2.2 + (index % 2), 2.2, 120 + index).translate(0, (index % 3) * 0.6, 3.6).rotateY(angle))], [ornament, ...around(3, (angle) => box(2.8, 0.5, 0.5).translate(0, 2.2, 4).rotateY(angle + 0.5))]] },
      { at: [0, -5, 0], motion: floating(7, 0.25), shapes: [[bronze, ...around(5, (angle, index) => boulder(2.6, 3.4, 2.2, 130 + index).translate(0, (index % 3) * 1.4, 2.8).rotateY(angle))], [dark, ...debris]] },
      {
        at: [0, 14.6, 2.6], motion: (part, moment) => { nodding(0.18)(part, moment); part.rotation.y *= 1.6; },
        shapes: [
          [bronze, turned([[1.3, -1.9], [1.9, -0.6], [2, 1], [1.5, 2.2]], 10).scale(1, 1, 1.05), box(2.7, 1.1, 2.7).translate(0, 2.7, 0), drum(1.5, 2.2).translate(0, 4.2, -0.2), box(3.4, 0.9, 3).translate(0, 5.6, -0.2), ...both((side) => scroll(1.5).rotateY(side * 0.35).translate(side * 2.7, 0.5, 0.4)), plate([[-1.1, 0.7], [1.1, 0.7], [0.8, -1.3], [0, -1.9], [-0.8, -1.3]], 0.5, 0.12).translate(0, -0.2, 2)],
          [ornament, box(2.9, 0.4, 0.6).translate(0, 1.5, 1.8), plate([[-0.22, 0.6], [0.22, 0.6], [0.3, -0.5], [-0.3, -0.5]], 0.3).translate(0, 0.1, 2.4), ring(1.6, 0.2).rotateX(Math.PI / 2).translate(0, 3.2, -0.2)],
          [fire, ...both((side) => box(0.75, 0.34, 0.3).rotateZ(side * 0.25).translate(side * 0.72, 0.55, 2.24)), ball(1.1, 1).translate(0, -2.2, 0.4)],
        ],
      },
    ],
  }, 1);
}

type Place = [x: number, y: number, z: number];
/** Where a hand is, relative to its arm. The left one is given, the right one is on the other side. */
const REST: Place = [15.5, 7.4, -0.4];
/** Known from the places where the hands can be hit */
const HIT: Record<"left" | "right", Place> = { left: [0.1, 0.9, 34.6], right: [3.8, 0.9, 36.6] };
const RAISED: Place = [4, 19, 21];
const OUTSIDE: Place = [19, 1.4, 20];
const MIDDLE: Place = [-7, 1.6, 17];
const HIDDEN: Place = [6, -26, 4];
const PIECES = 7;

type Step = [at: number, place: Place];
/** Goes from one place to the next, given with the time when it is there. */
function along(steps: Step[], since: number): Place {
  const next = steps.findIndex(([at]) => at > since);
  if (next < 0) return steps.at(-1)![1];
  if (next === 0) return steps[0][1];
  const [[from, start], [to, end]] = [steps[next - 1], steps[next]];
  const part = smoothly((since - from) / (to - from));
  return start.map((value, axis) => value + (end[axis] - value) * part) as Place;
}

export class AmalgamateArm extends Creature {
  private readonly pieces: Group[];
  private readonly hand = new Group();
  private readonly side: 1 | -1;
  private readonly hit: Place;

  constructor(name: "left" | "right") {
    super(20, 1);
    this.side = name === "left" ? 1 : -1;
    /* the places of the right hand are written down for the other side */
    this.hit = name === "left" ? HIT.left : [-HIT.right[0], HIT.right[1], HIT.right[2]];
    const [bronze, ornament, fire, light] = [rough(BRONZE, { metalness: 0.25 }), rough(ORNAMENT, { metalness: 0.35 }), burning(FIRE, 0x3a1606, 7), glowing(FIRE, 1.2)];
    this.use(bronze, ornament, fire, light);
    this.pieces = Array.from({ length: PIECES }, (_, index) => {
      const piece = new Group();
      const size = 1 - Math.abs(index - 2.5) * 0.05;
      add(piece, index % 2 === 0 ? drum(1.9 * size, 3.2) : join(boulder(4 * size, 3.4, 3.8 * size, 140 + index), box(2.6, 0.9, 4.2).translate(0, 1.2, 0)), bronze);
      add(piece, index % 2 === 0 ? join(ring(1.95 * size, 0.24).rotateX(Math.PI / 2).translate(0, 1.4, 0), ring(1.95 * size, 0.24).rotateX(Math.PI / 2).translate(0, -1.4, 0)) : box(2.9 * size, 0.4, 3.9 * size).translate(0, -0.4, 0), ornament);
      add(piece, tube([[0, -2.7, 0], [0.4, 0, 0.3], [0, 2.7, 0]], [0.45, 0.8, 0.45], 6), fire);
      this.body.add(piece);
      return piece;
    });
    /* the palm looks down, and the fingers point along +z */
    add(this.hand, join(box(4.4, 1.7, 4.2), boulder(4.2, 2, 3, 151).translate(0, 0.6, -1.6), ...[-1.65, -0.55, 0.55, 1.65].flatMap((x, index) => [box(0.95, 1.1, 2).rotateX(0.12).translate(x, 0.1, 3.2 - Math.abs(index - 1.5) * 0.25), box(0.85, 0.95, 1.7).rotateX(0.45).translate(x, -0.4, 5.1 - Math.abs(index - 1.5) * 0.4)]), box(1.1, 1.1, 2.2).rotateY(this.side * 0.9).translate(-this.side * 2.9, -0.2, 0.9)), bronze);
    add(this.hand, join(box(4.6, 0.4, 0.6).translate(0, 0.9, 1.4), rod(1, 1, 0.4, 12).translate(0, 1, -0.4), ...[-1.65, -0.55, 0.55, 1.65].map((x) => box(1.05, 0.3, 0.4).translate(x, 0.75, 3))), ornament);
    add(this.hand, join(ball(0.7, 1).translate(0, 1.1, -0.4), ...[-1.65, -0.55, 0.55, 1.65].map((x) => ball(0.42, 1).translate(x, 0, 4.2))), light);
    this.body.add(this.hand);
  }

  private placeOf(time: number, state: ActorPose["state"]): Place {
    const rest: Place = [REST[0] + Math.sin(time * 0.7) * 0.5, REST[1] + Math.sin(time * 0.9 + this.side) * 0.6, REST[2]];
    if (!state) return rest;
    const { name, since } = state;
    if (name.startsWith("smash")) {
      if (name.endsWith("08")) return this.hit;
      return name.endsWith("12") ? along([[0, this.hit], [1.4, rest]], since) : along([[0, rest], [1.2, RAISED], [2.15, RAISED], [2.5, this.hit]], since);
    }
    if (name.startsWith("armlost")) return name.endsWith("08") ? HIDDEN : along([[0.2, rest], [1, HIDDEN]], since);
    if (name.startsWith("armback")) return along([[0.4, HIDDEN], [2.6, RAISED], [3.4, rest]], since);
    if (name === "clap") return along([[0, rest], [1.4, OUTSIDE], [2.9, OUTSIDE], [3.3, MIDDLE], [4, MIDDLE], [5.4, rest]], since);
    if (name === "throw") return along([[0, rest], [1.6, [7, 22, 2]], [2.6, [7, 22, 0]], [3, [6, 12, 24]], [5.7, rest]], since);
    if (name.startsWith("absorb")) return name.endsWith("12") ? along([[0, [6, 15, 12]], [1.4, rest]], since) : along([[0, rest], [1.2, [6, 15, 12]]], name.endsWith("08") ? 9 : since);
    if (name === "death") return along([[0.6, rest], [2.4, [12, 1.4, 14]], [6, HIDDEN]], since);
    return name === "offngone" ? HIDDEN : rest;
  }

  protected animate(time: number, _stride: number, { state }: ActorPose): void {
    const place = this.placeOf(time, state);
    const hand = new Vector3(this.side * place[0], place[1], place[2]);
    const shoulder = new Vector3(-this.side * 1.6, 10.8, 0);
    const elbow = shoulder.clone().lerp(hand, 0.5).add(new Vector3(this.side * 3.4, 4.8, -1));
    const curve = new CatmullRomCurve3([shoulder, elbow, hand]);
    const up = new Vector3(0, 1, 0);
    this.pieces.forEach((piece, index) => {
      const part = (index + 0.35) / (PIECES + 0.4);
      piece.position.copy(curve.getPoint(part)).y += Math.sin(time * 1.3 + index * 1.7) * 0.16;
      piece.quaternion.setFromUnitVectors(up, curve.getTangent(part)).multiply(new Quaternion().setFromAxisAngle(up, index * 1.1));
    });
    this.hand.position.copy(hand);
    /* flat on the ground, and else hanging down a bit */
    const forward = hand.clone().sub(elbow).setY(0).normalize();
    const lean = Math.min(1, Math.max(0, (hand.y - 1) / 8)) * 0.55;
    forward.multiplyScalar(Math.cos(lean)).y = -Math.sin(lean);
    const right = new Vector3().crossVectors(up, forward).normalize();
    this.hand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, new Vector3().crossVectors(forward, right), forward));
    this.body.visible = place !== HIDDEN;
  }
}

/** The scepters around the platform, which the players use against it */
export function scepter(scale: number): Sculpture {
  const [gold, light] = [rough(0xb08a3a, { metalness: 0.6, roughness: 0.4 }), glowing(0xffb03a, 1.4)];
  return new Sculpture({
    height: 2.1,
    limbs: [
      { shapes: [[gold, rod(0.5, 0.36, 0.16, 8).translate(0, 0.08, 0), rod(0.3, 0.2, 0.2, 8).translate(0, 0.24, 0)]] },
      { at: [0, 1.25, 0], motion: floating(0, 0.07), shapes: [[gold, rod(0.03, 0.045, 1.3, 8), bowl(0.13).rotateX(Math.PI).translate(0, 0.72, 0), ...around(4, (angle) => tube([[0.05, 0.6, 0], [0.2, 0.78, 0], [0.13, 1, 0], [0.02, 1.08, 0]], [0.03, 0.03, 0.025, 0.004], 5).rotateY(angle))], [light, ball(0.11, 1).translate(0, 0.82, 0)]] },
    ],
  }, scale);
}

/** A sword that fights without anybody holding it */
export function conjuredSword(scale: number): Sculpture {
  const [gold, blade, light] = [rough(0xb8923c, { metalness: 0.6, roughness: 0.4 }), rough(0xd8c48a, { metalness: 0.7, roughness: 0.3 }), glowing(0xffb84a, 1.3)];
  return new Sculpture({
    height: 2.4,
    limbs: [{
      at: [0, 1.5, 0], motion: (part, { time, strike }) => { part.position.y = Math.sin(time * 1.6) * 0.08; part.rotation.x = 0.35 + strike * 1.5; },
      shapes: [
        [blade, plate([[-0.13, -0.3], [0.13, -0.3], [0.17, 0.2], [0.12, 0.7], [0, 1.1], [-0.12, 0.7], [-0.17, 0.2]], 0.04)],
        [gold, plate([[-0.42, -0.24], [-0.1, -0.34], [0.1, -0.34], [0.42, -0.24], [0.2, -0.46], [-0.2, -0.46]], 0.07), rod(0.035, 0.035, 0.5, 8).translate(0, -0.66, 0), ball(0.075).translate(0, -0.95, 0), plate([[-0.035, -0.3], [0.035, -0.3], [0.02, 0.7], [-0.02, 0.7]], 0.075)],
        [light, ball(0.07).scale(1, 1, 0.9).translate(0, -0.38, 0.05)],
      ],
    }],
  }, scale);
}

/** Round, with a deep notch at one side */
export function conjuredShield(scale: number): Sculpture {
  const [gold, dark, light] = [rough(0xa07a34, { metalness: 0.6, roughness: 0.42 }), rough(0x4a3c22, { metalness: 0.4 }), glowing(0x4aa8ff, 1.2)];
  const disc = (radius: number, notch: number): [number, number][] => [[0.08, 0], ...Array.from({ length: 23 }, (_, index): [number, number] => { const angle = notch + (index / 22) * (Math.PI * 2 - notch * 2); return [Math.cos(angle) * radius, Math.sin(angle) * radius]; })];
  return new Sculpture({
    height: 1.9,
    limbs: [{ at: [0, 1.05, 0], motion: (part, { time }) => { part.position.y = Math.sin(time * 1.4) * 0.06; part.rotation.y = Math.sin(time * 0.7) * 0.2; }, shapes: [[gold, plate(disc(0.82, 0.32), 0.08), ring(0.78, 0.045, Math.PI * 1.8).rotateZ(Math.PI * 0.1).translate(0, 0, 0.08)], [dark, plate(disc(0.62, 0.4), 0.05).translate(0, 0, 0.09), plate(disc(0.36, 0.5), 0.05).translate(0, 0, 0.13)], [light, ...around(9, (angle) => ball(0.035).translate(Math.cos(angle + 0.35) * 0.71, Math.sin(angle + 0.35) * 0.71, 0.1))]] }],
  }, scale);
}
