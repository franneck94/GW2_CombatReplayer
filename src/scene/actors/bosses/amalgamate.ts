/* The Conjured Amalgamate: ruins of a palace held together by fire. Its arms reach over the platform as it was recorded. */
import { CatmullRomCurve3, Group, Matrix4, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { ball, boulder, box, join, plate, ring, rod, soften, tube, turned } from "../../figure/geometry.ts";
import type { ActorPose } from "../body.ts";
import { add, burning, cracked, Creature, rough } from "../creature.ts";
import { both, floating, nodding, Sculpture, type Limb } from "../sculpture.ts";

/** Everything here is in meters, as it has only one size. The platform is at the height 0. */
const FIRE = 0xff8a1e;

/** Pale green stone, the turquoise and gold tiles on it, brown rock, and the black rock below that glows in its cracks */
const materials = () => ({
  stone: rough(0x86b3a4, { metalness: 0.1 }), tiles: rough(0x2f8f86, { metalness: 0.2 }), gold: rough(0xa8894a, { metalness: 0.35 }), rock: rough(0x7c6647),
  core: cracked(0xff3a14, 0x241613, 24), fire: burning(FIRE, 0x3a1606, 7),
});
type Materials = ReturnType<typeof materials>;

const smoothly = (progress: number) => { const t = Math.min(1, Math.max(0, progress)); return t * t * (3 - 2 * t); };
const dice = (seed: number) => { const value = Math.sin(seed * 12.9898) * 43758.5453; return value - Math.floor(value); };

/** A wall of triangles, some of them golden and some broken off. It looks along +z. */
function mosaic(width: number, height: number, seed: number, size = 1.15): Record<"tiles" | "gold", BufferGeometry> {
  const parts: Record<"tiles" | "gold", BufferGeometry[]> = { tiles: [], gold: [] };
  const rise = size * 0.87;
  for (let row = 0; row * rise < height; row++) {
    for (let index = 0; index * size * 0.5 < width; index++) {
      const value = dice(seed + row * 37 + index * 11);
      if (value < 0.12) continue;
      const turned = (row + index) % 2 === 0 ? 1 : -1;
      const half = size * 0.46;
      const tile = plate([[-half, -turned * rise * 0.42], [half, -turned * rise * 0.42], [0, turned * rise * 0.42]], 0.16, 0.05);
      parts[value > 0.72 ? "gold" : "tiles"].push(tile.translate(index * size * 0.5 - width / 2, row * rise - height / 2, value * 0.12));
    }
  }
  return { tiles: join(...parts.tiles), gold: join(...parts.gold) };
}

/** A block with sharp edges that becomes thinner to its end, like a broken pillar or a finger. It points down. */
const blade = (width: number, length: number, depth: number, lean = 0.3) => soften(plate([[-width * 0.5, length * 0.44], [width * 0.42, length * 0.5], [width * 0.5, length * 0.05], [width * lean, -length * 0.5], [-width * 0.12, -length * 0.36], [-width * 0.46, -length * 0.02]], depth, depth * 0.16));
/** The foot of a column, with its rims */
const cuff = (radius: number, length: number) => join(turned([[0.7, -0.5], [0.82, -0.5], [0.84, -0.38], [0.74, -0.32], [0.76, -0.16], [0.92, -0.08], [0.94, 0.04], [0.86, 0.1], [0.9, 0.3], [1.02, 0.36], [1.04, 0.46], [0.92, 0.5], [0, 0.44]].map(([x, y]): [number, number] => [x * radius, y * length]), 18), rod(radius * 0.72, radius * 0.72, length * 0.94, 12));
/** The pattern of crossed lines on a band around a column */
const lattice = (radius: number, height: number, count = 16) => join(...Array.from({ length: count }, (_, index) => { const angle = (index / count) * Math.PI * 2; return join(box(radius * 0.05, height * 1.3, 0.12).rotateZ(0.7), box(radius * 0.05, height * 1.3, 0.12).rotateZ(-0.7)).translate(0, 0, radius).rotateY(angle); }), ring(radius, 0.1).rotateX(Math.PI / 2).translate(0, height * 0.5, 0), ring(radius, 0.1).rotateX(Math.PI / 2).translate(0, -height * 0.5, 0));

export function amalgamate(): Sculpture {
  const m = materials();
  const tiled = (geometry: Record<"tiles" | "gold", BufferGeometry>, place: (part: BufferGeometry) => BufferGeometry): [MeshStandardMaterial, BufferGeometry][] => [[m.tiles, place(geometry.tiles)], [m.gold, place(geometry.gold)]];
  const onChest = (side: number) => (part: BufferGeometry) => part.rotateX(-0.16).rotateY(side * 0.42).translate(side * 0.2, 0.3, 2.35);
  const chest = both((side): Limb => ({
    at: [side * 3.5, 10.6, 1.2], motion: floating(side, 0.14),
    shapes: [
      [m.stone, plate([[-2.7, 3], [2.4, 3.6], [3.4, 1], [2.2, -3.2], [-1.4, -3.8], [-2.8, -1]], 2.6, 0.35).scale(side, 1, 1).rotateY(side * 0.42)],
      ...tiled(mosaic(4.6, 5.8, 40 + side * 7), onChest(side)),
      [m.rock, boulder(4.6, 4.4, 4, 83 + side).translate(side * 0.6, -3.6, -1.2)],
    ],
  }));
  const shoulders = both((side): Limb => ({
    at: [side * 8.2, 12.4, 0.2], motion: floating(side + 1, 0.16),
    shapes: [
      [m.stone, boulder(3.6, 3.2, 4, 87 + side).translate(0, 0.8, 0), blade(2, 5, 1.6).rotateZ(side * 0.9).translate(side * 1.6, 1.6, 1.4), box(4.4, 1, 2.6).rotateZ(-side * 0.35).translate(-side * 1.2, 2.6, 0.6)],
      [m.gold, box(4.5, 0.3, 2.7).rotateZ(-side * 0.35).translate(-side * 1.3, 2.4, 0.6)],
      [m.core, boulder(3, 2.6, 2.8, 91 + side).translate(-side * 1.4, -1.2, -0.4)],
    ],
  }));
  const arch = (side: number, turn: number, size: number) => plate([...Array.from({ length: 9 }, (_, index): [number, number] => { const angle = -0.5 + index * 0.24; return [Math.cos(angle) * size, Math.sin(angle) * size]; }), ...Array.from({ length: 9 }, (_, index): [number, number] => { const angle = 1.42 - index * 0.24; return [Math.cos(angle) * size * 0.76, Math.sin(angle) * size * 0.76]; })], 1.5, 0.2).scale(side, 1, 1).rotateY(side * turn);
  const hips = both((side): Limb => ({
    at: [side * 2.6, 2.6, 1.6], motion: floating(side + 4, 0.2),
    shapes: [[m.stone, blade(3.4, side > 0 ? 8 : 6.4, 2.4, -0.1).translate(side * 0.8, 0, 0.6), arch(side, 0.5, 5.2).translate(-side * 1.2, 1.4, 1.4)], [m.gold, box(3.2, 0.4, 2.6).translate(side * 0.7, 2, 0.6)]],
  }));
  const debris = Array.from({ length: 16 }, (_, index) => blade(1 + dice(index) * 1.1, 1.8 + dice(index + 9) * 2.4, 1 + dice(index + 5) * 0.8).rotateZ(index * 1.3).rotateY(index).translate(Math.cos(index * 2.4) * (6 + (index % 5) * 1.4), -8 + ((index * 3.7) % 13), Math.sin(index * 2.4) * (3 + (index % 4))));
  return new Sculpture({
    height: 26,
    /* it sinks into the abyss at the end */
    motion: (part, { time, pose }) => {
      const isDead = pose.state?.name === "death";
      part.position.y = Math.sin(time * 0.8) * 0.25 - (isDead ? smoothly((pose.state!.since - 1) / 5) * 40 : 0);
      part.rotation.x = isDead ? smoothly(pose.state!.since / 3) * 0.35 : 0;
    },
    limbs: [
      { shapes: [
        [m.fire, tube([[0, -14, -1], [0.6, -4, 0], [-0.5, 3, 0.6], [0.4, 8.6, 0.6], [0, 13, 1.4]], [1.4, 2, 2.4, 2.6, 1], 9), ...both((side) => tube([[0, 11.6, 0.4], [side * 5, 12.6, 0.4], [side * 10, 11.8, 0]], [1.5, 0.9, 0.6], 6)), tube([[0.2, 14, 2.6], [0.4, 8, 3.4], [0, 2, 3]], [0.4, 0.7, 0.2], 6)],
        [m.core, boulder(6.4, 9, 5, 96).translate(0, 9.4, -0.8), boulder(4.6, 6, 4, 97).translate(0, 3, -0.6), boulder(3.2, 4.4, 3, 98).translate(0, 14.4, 0.4), boulder(3.4, 7, 3, 99).translate(0, -4, -0.8)],
      ] },
      ...chest, ...shoulders, ...hips,
      { at: [0, -5, 0], motion: floating(7, 0.25), shapes: [[m.stone, ...debris.filter((_, index) => index % 3 > 0)], [m.rock, ...debris.filter((_, index) => index % 3 === 0)]] },
      { at: [0, 17.4, 1.8], motion: (part, moment) => { nodding(0.18)(part, moment); part.rotation.y *= 1.6; }, shapes: head(m) },
    ],
  }, 1);
}

/** The gate of a palace as a face: two eyes below an arch, a mouth of columns, and a crown with a horn on each side */
function head(m: Materials): Limb["shapes"] {
  const horn = (side: number) => tube([[side * 2.5, 2.2, 0], [side * 3.5, 4.2, 0], [side * 3.4, 6.4, 0], [side * 2.3, 7.8, 0]], [0.7, 0.75, 0.6, 0.12], 5);
  return [
    [m.stone, box(4.8, 3.2, 3.8).translate(0, 2.6, -0.4), box(5.6, 0.7, 4.6).translate(0, 4.3, -0.2), box(4, 0.8, 4).translate(0, -1.6, 0), ...both((side) => box(1.1, 4.8, 3.8).rotateZ(side * 0.08).translate(side * 2.3, 0.6, -0.2)), ...both((side) => plate([[-0.95, -0.2], [0.95, 0.5], [0.95, 1], [-0.95, 0.6]], 0.8, 0.1).scale(side, 1, 1).translate(side * 1.1, 1, 1.9)), ...both(horn), box(0.8, 2, 0.9).translate(0, 0.5, 2), ...[-1.3, -0.45, 0.45, 1.3].map((x) => rod(0.22, 0.26, 1.7, 6).translate(x, -0.7, 1.9))],
    [m.gold, box(5.7, 0.35, 4.7).translate(0, 3.7, -0.2), box(4.1, 0.35, 4.1).translate(0, -1.1, 0), ...[-1.6, -0.8, 0, 0.8, 1.6].map((x) => blade(0.7, 1.6 - Math.abs(x) * 0.3, 0.4).rotateZ(Math.PI).translate(x, 5.2, 1.6)), ...both((side) => ring(3.1, 0.18).scale(0.35, 1, 1).translate(side * 2.95, 5, 0))],
    [m.tiles, box(3.6, 0.9, 0.3).translate(0, 2.9, 1.6)],
    [m.core, box(3.8, 3.4, 2.8).translate(0, 0.4, -0.2)],
    [m.fire, ...both((side) => box(1.15, 0.6, 0.4).rotateZ(side * 0.3).translate(side * 1.05, 0.72, 1.5)), ball(1.2, 1).scale(1.2, 0.6, 0.6).translate(0, -0.7, 1)],
  ];
}

type Place = [x: number, y: number, z: number];
/** How high the middle of the hand is when it lies on the ground */
const HAND_HEIGHT = 1.9;
/** Where a hand is, relative to its arm. The left one is given, the right one is on the other side. */
const REST: Place = [15.5, 7.4, -0.4];
/** Known from the places where the hands can be hit */
const HIT: Record<"left" | "right", Place> = { left: [0.1, HAND_HEIGHT, 34.6], right: [3.8, HAND_HEIGHT, 36.6] };
/** When the hand hits the ground, in seconds */
const SMASH_HIT = 1.72;
const RAISED: Place = [4, 19, 21];
const OUTSIDE: Place = [19, 2.4, 20];
const MIDDLE: Place = [-6, 2.6, 17];
const HIDDEN: Place = [6, -26, 4];

type Shapes = [MeshStandardMaterial, BufferGeometry][];

/** From the shoulder to the hand. Each one goes along +y. */
function armPieces(m: Materials): Shapes[] {
  const flame = tube([[0, -3, 0], [0.4, 0, 0.3], [0, 3, 0]], [0.5, 0.9, 0.5], 6);
  const tiles = (radius: number, height: number, seed: number) => {
    const sides = Array.from({ length: 8 }, (_, index) => mosaic(radius * 0.74, height, seed + index, 1.1)).map((side, index) => ({ tiles: side.tiles.translate(0, 0, radius).rotateY((index / 8) * Math.PI * 2), gold: side.gold.translate(0, 0, radius).rotateY((index / 8) * Math.PI * 2) }));
    return [[m.tiles, join(...sides.map((side) => side.tiles))], [m.gold, join(...sides.map((side) => side.gold))]] as Shapes;
  };
  return [
    [[m.stone, join(boulder(3.4, 3, 3.2, 140), blade(1.8, 4.6, 1.5).rotateZ(0.5).translate(1.8, 0, 0.8))], [m.fire, flame.clone()]],
    /* the drum of the upper arm */
    [[m.rock, rod(3, 3, 5.4, 8)], [m.stone, join(ring(3.1, 0.42).rotateX(Math.PI / 2).translate(0, 2.7, 0), ring(3.1, 0.34).rotateX(Math.PI / 2).translate(0, -2.7, 0))], ...tiles(2.95, 3.6, 300), [m.core, rod(2, 2.4, 7, 7)]],
    [[m.core, boulder(3, 3.6, 3, 142)], [m.stone, join(blade(1.6, 4.4, 1.6).translate(-1.9, 0.4, 0.4), blade(1.3, 3.6, 1.2).rotateZ(2.8).translate(1.6, 0.4, -1))], [m.fire, flame.clone()]],
    [[m.stone, join(box(2.2, 6, 2).translate(0.5, 0, 0.4), box(1.4, 4.6, 1.5).rotateZ(0.12).translate(-1.5, 0.4, -0.7))], [m.gold, join(box(2.35, 0.4, 2.15).translate(0.5, 1.9, 0.4), box(2.35, 0.4, 2.15).translate(0.5, -1.9, 0.4))], [m.fire, flame.clone()]],
    [[m.rock, boulder(3.4, 3.2, 3.2, 144)], [m.stone, join(box(1.7, 2.6, 1.9).rotateY(0.6).rotateZ(0.4).translate(1.8, 0.6, 1), blade(1.4, 3.4, 1.3).rotateZ(-0.6).translate(-1.7, -0.4, -1))], [m.fire, flame]],
  ];
}

/** The palm looks down, and the fingers point along +z, bent down to the ground. The cuff of a column is its wrist. */
function handShapes(m: Materials, side: 1 | -1): Shapes {
  /* where each finger starts, how far it is turned, and its size */
  const fingers = [[-1.95, -0.16, 0.92], [0.05, 0.02, 1.08], [2, 0.18, 0.96]] as const;
  const onFinger = (part: BufferGeometry, [x, turn, size]: (typeof fingers)[number]) => part.scale(1, 1, size).rotateY(side * turn).translate(x * side, 0, 2);
  const along = (part: BufferGeometry) => part.rotateX(Math.PI / 2).translate(0, 0.5, -4.4);
  const thumb = (part: BufferGeometry) => part.rotateY(-side * 0.75).translate(-side * 2.6, -0.2, -0.6);
  return [
    [m.stone, join(
      along(cuff(3, 3.6)),
      ...fingers.map((finger, index) => onFinger(join(
        box(1.55, 1.9, 2.3).rotateZ((index - 1) * 0.1).translate(0, 0.9, 1),
        box(1.35, 1.55, 2).rotateX(0.32).rotateZ(0.12 - index * 0.1).translate(0.08, 0.55, 3.35),
        blade(1.45, 4, 1.35, 0.05).rotateX(-Math.PI / 2 + 0.62).translate(0, -0.55, 6.1),
      ), finger)),
      thumb(join(box(1.4, 1.6, 2.2).translate(0, 0.3, 1.2), blade(1.35, 3.6, 1.25, 0).rotateX(-Math.PI / 2 + 0.45).translate(0, -0.4, 4))),
      box(2.6, 0.8, 1.7).rotateZ(side * 0.14).translate(side * 1.1, 1.9, -0.9), box(1.5, 0.9, 1.4).rotateY(0.5).translate(-side * 1.6, 1.7, -1.6),
    )],
    [m.rock, join(boulder(5.6, 3.4, 5, 151).translate(0, 0.1, -0.5), boulder(2.8, 2.2, 3, 152).translate(side * 1.8, 0.6, -1.8))],
    [m.gold, join(along(lattice(2.72, 0.9)), ...fingers.map((finger) => onFinger(join(box(1.65, 0.28, 0.35).translate(0, 1.85, 0.35), box(1.65, 0.28, 0.35).translate(0, 1.85, 1.7), box(1.45, 0.26, 0.3).rotateX(0.32).translate(0.08, 1.2, 4)), finger)))],
    [m.tiles, join(...fingers.map((finger) => onFinger(box(1.25, 0.2, 0.9).translate(0, 1.86, 1.02), finger)), box(2.1, 0.2, 1.2).rotateZ(side * 0.14).translate(side * 1.05, 2.32, -0.9))],
    [m.fire, join(ball(1.1, 1).translate(0, 0.2, -6.4), ...fingers.map((finger) => onFinger(join(ball(0.62, 1).translate(0, 0.75, 2.3), ball(0.52, 1).translate(0, 0.1, 4.5)), finger)), thumb(ball(0.5, 1).translate(0, 0.1, 2.4)))],
  ];
}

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
    const m = materials();
    this.use(...Object.values(m));
    this.pieces = armPieces(m).map((shapes) => {
      const piece = new Group();
      for (const [material, geometry] of shapes) add(piece, geometry, material);
      this.body.add(piece);
      return piece;
    });
    for (const [material, geometry] of handShapes(m, this.side)) add(this.hand, geometry, material);
    this.body.add(this.hand);
  }

  private placeOf(time: number, state: ActorPose["state"]): Place {
    const rest: Place = [REST[0] + Math.sin(time * 0.7) * 0.5, REST[1] + Math.sin(time * 0.9 + this.side) * 0.6, REST[2]];
    if (!state) return rest;
    const { name, since } = state;
    if (name.startsWith("smash")) {
      if (name.endsWith("08")) return this.hit;
      return name.endsWith("12") ? along([[0, this.hit], [1.4, rest]], since) : along([[0, rest], [0.95, RAISED], [1.42, RAISED], [SMASH_HIT, this.hit]], since);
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
    const shoulder = new Vector3(-this.side * 1.2, 12, 0);
    const elbow = shoulder.clone().lerp(hand, 0.5).add(new Vector3(this.side * 3.4, 4.8, -1));
    const curve = new CatmullRomCurve3([shoulder, elbow, hand]);
    const up = new Vector3(0, 1, 0);
    this.pieces.forEach((piece, index) => {
      const part = (index + 0.4) / (this.pieces.length + 0.9);
      piece.position.copy(curve.getPoint(part)).y += Math.sin(time * 1.3 + index * 1.7) * 0.16;
      piece.quaternion.setFromUnitVectors(up, curve.getTangent(part)).multiply(new Quaternion().setFromAxisAngle(up, index * 1.1));
    });
    this.hand.position.copy(hand);
    /* flat on the ground, and else hanging down a bit */
    const forward = hand.clone().sub(elbow).setY(0).normalize();
    const lean = Math.min(1, Math.max(0, (hand.y - HAND_HEIGHT) / 8)) * 0.55;
    forward.multiplyScalar(Math.cos(lean)).y = -Math.sin(lean);
    const right = new Vector3().crossVectors(up, forward).normalize();
    this.hand.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, new Vector3().crossVectors(forward, right), forward));
    this.body.visible = place !== HIDDEN;
  }
}
