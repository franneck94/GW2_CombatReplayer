/* The crocodiles of Kela's fight, built after their model in the game at its real size: long animals on four legs with dark scales, an ochre belly, and thorns and quills on their back. */
import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, cone, mirror, sheet, tube } from "../../figure/geometry.ts";
import { blend, curve, lit, mix, once, painting, paintedWith, rgb, smooth, spots } from "../../figure/painting.ts";
import { glowing } from "../creature.ts";
import { pointTo, type Point } from "./bones.ts";
import { CROCODILE_JOINTS, CROCODILE_MOVES, type Bone } from "./crocodile-moves.ts";
import { puppets, type Piece, type PuppetPlan } from "./puppet.ts";

const [BACK, SIDE, BELLY, SEAM, BONE, HORN] = [0x443d3a, 0x6a5d50, 0xa5813f, 0x1c1715, 0xe4d2a0, 0x2c2523].map(rgb);

/** v goes along the body, and its back is in the middle of u. The belly has broad plates, the rest small scales. */
const hide = once(() => painting(512, 1024, (u, v) => {
  const side = Math.abs(u - 0.5) * 2;
  const under = smooth(0.56, 0.78, side + (spots(u, v, 9) - 0.5) * 0.25);
  const [columns, rows] = [40, 76];
  const row = Math.floor(v * rows);
  const [across, down] = [(u * columns + (row % 2) * 0.5) % 1, (v * rows) % 1];
  const scale = smooth(0.5, 0.36, Math.hypot(across - 0.5, (down - 0.5) * 0.9));
  const plate = 1 - smooth(0.84, 1, (v * 24) % 1);
  const back = lit(blend(BACK, SIDE, smooth(0.15, 0.6, side) * 0.8 + spots(u, v, 7) * 0.35), 0.72 + 0.55 * spots(u, v, 24));
  const belly = lit(BELLY, 0.65 + 0.5 * spots(u, v, 16));
  return { color: blend(blend(SEAM, back, 0.35 + 0.65 * scale), blend(lit(BELLY, 0.45), belly, plate), under), height: mix(scale, plate * 0.6, under), rough: 0.62 };
}, 5));
const bone = once(() => painting(32, 64, (u, v) => ({ color: lit(blend(blend(BONE, SIDE, 0.55), BONE, smooth(0, 0.5, v)), 0.85 + 0.2 * spots(u, v, 9)), rough: 0.45 }), 2));
const horn = once(() => painting(64, 64, (u, v) => ({ color: lit(blend(HORN, SIDE, smooth(0.5, 1, v) * 0.8), 0.8 + 0.4 * spots(u, v, 12)), height: spots(u, v * 0.3, 20), rough: 0.55 }), 3));
/** Quills are brown at their root and nearly white at their point. */
const quill = once(() => painting(16, 64, (_, v) => ({ color: blend(rgb(0x6d4630), rgb(0xe9dcc4), smooth(0.2, 0.7, v)), rough: 0.5 }), 1));
const mouth = once(() => painting(32, 32, (u, v) => ({ color: lit(rgb(0x8c3a34), 0.7 + 0.4 * spots(u, v, 6)), rough: 0.4 }), 2));

/** A place on the line of a limb, with half of its width and of its height there */
type Station = [x: number, y: number, z: number, wide: number, high: number];
function limb(stations: Station[], up: Point = [0, 1, 0], rows = 24, sides = 20): BufferGeometry {
  const path = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)));
  const [wide, high] = [3, 4].map((column) => curve(stations.map((station, index) => [index / (stations.length - 1), station[column]])));
  return sheet(sides, rows, (u, v) => {
    const [center, along] = [path.getPoint(v), path.getTangent(v)];
    const across = new Vector3(...up).cross(along).normalize();
    const angle = (u === 1 ? 0 : u) * Math.PI * 2 - Math.PI / 2;
    /* closed at both ends */
    const open = v === 0 || v === 1 ? 0.001 : 1;
    return center.addScaledVector(across, -Math.cos(angle) * wide(v) * open).addScaledVector(along.cross(across).normalize(), Math.sin(angle) * high(v) * open).toArray() as Point;
  });
}
const thorn = ([x, y, z]: Point, direction: Point, size: number, thick = 0.3): BufferGeometry => pointTo(cone(size * thick, size, 6).translate(0, size * 0.4, 0), direction).translate(x, y, z);

type Surface = "hide" | "bone" | "horn" | "quill" | "mouth" | "eye";
type Pieces = Piece<Bone, Surface>[];
/** In the names of the bones the letter of the side comes before the number. */
const other = (name: Bone): Bone => name.replace(/^(clavicle|shoulder|elbow|wrist|hip|knee|ankle|ball)l/, "$1r") as Bone;
const both = (pieces: Pieces): Pieces => pieces.flatMap(([bones, surface, shape]): Pieces => [[bones, surface, shape], [bones.map(other), surface, mirror(shape)]]);
const all = (bones: Bone[], surface: Surface, shapes: BufferGeometry[]): Pieces => shapes.map((shape) => [bones, surface, shape]);

const SPINE: Bone[] = ["neck2", "spine5", "cog", "tail2", "tail3", "tail4", "tail5"];
const TRUNK: Station[] = [[0, 1.45, 1.5, 0.28, 0.3], [0, 1.44, 1.2, 0.36, 0.4], [0, 1.36, 0.8, 0.46, 0.52], [0, 1.3, 0.35, 0.44, 0.53], [0, 1.3, -0.1, 0.4, 0.46], [0, 1.32, -0.6, 0.42, 0.46], [0, 1.37, -1.05, 0.31, 0.36], [0, 1.37, -1.55, 0.23, 0.27], [0, 1.36, -2.1, 0.17, 0.19], [0, 1.35, -2.6, 0.11, 0.12], [0, 1.34, -3, 0.04, 0.05]];

function body(): Pieces {
  const random = createRandom(7);
  const path = new CatmullRomCurve3(TRUNK.map(([x, y, z]) => new Vector3(x, y, z)));
  const [wide, high] = [3, 4].map((column) => curve(TRUNK.map((station, index) => [index / (TRUNK.length - 1), station[column]])));
  /** On its skin: the angle is 0 on the back and grows to its left side */
  const on = (part: number, angle: number, lift = 0): Point => { const { y, z } = path.getPoint(part); return [Math.sin(angle) * (wide(part) + lift), y + Math.cos(angle) * (high(part) + lift), z]; };
  const spines: BufferGeometry[] = [];
  for (let index = 0; index < 30; index++) {
    const part = mix(0.1, 0.9, index / 29);
    /* the largest ones over its shoulders */
    const size = 0.13 + 0.38 * Math.exp(-(((part - 0.24) / 0.07) ** 2)) + 0.05 * Math.sin(part * Math.PI);
    spines.push(thorn(on(part, 0, -0.03), [0, 1, -0.75], size, 0.32));
    for (const side of [-1, 1]) if (part < 0.85) spines.push(thorn(on(part + 0.01, side * 0.42, -0.02), [side * 0.45, 1, -0.9], 0.1 + size * 0.28, 0.36), thorn(on(part, side * 0.85, -0.02), [side, 0.8, -0.9], 0.07 + 0.08 * Math.sin(part * 6), 0.4));
  }
  const quills = Array.from({ length: 34 }, (_, index) => { const side = index % 2 ? 1 : -1; const angle = side * mix(0.25, 1.35, random()); return thorn(on(mix(0.07, 0.3, random()), angle, -0.02), [Math.sin(angle) * 0.9, Math.cos(angle) + 0.25, -0.75 - random() * 0.4], 0.3 + random() * 0.22, 0.035); });
  const tip = Array.from({ length: 12 }, (_, index) => { const part = mix(0.8, 0.985, index / 11); const side = index % 2 ? 1 : -1; return thorn(on(part, side * 0.75, -0.01), [side * 0.7, 0.75, -0.7], 0.16 + 0.13 * (index / 11), 0.18); });
  return [[SPINE, "hide", limb(TRUNK, [0, 1, 0], 76, 28)], ...all(SPINE, "horn", spines), ...all(SPINE, "quill", quills), ...all(SPINE, "bone", tip)];
}

function head(): Pieces {
  /* open a bit, so that its teeth are seen */
  const skull: Station[] = [[0, 1.5, 1.15, 0.28, 0.25], [0, 1.48, 1.42, 0.3, 0.22], [0, 1.43, 1.68, 0.24, 0.16], [0, 1.36, 1.95, 0.19, 0.11], [0, 1.3, 2.22, 0.18, 0.1], [0, 1.25, 2.48, 0.17, 0.12], [0, 1.2, 2.64, 0.09, 0.06]];
  const jaw: Station[] = [[0, 1.24, 1.2, 0.27, 0.16], [0, 1.18, 1.5, 0.28, 0.12], [0, 1.12, 1.8, 0.23, 0.085], [0, 1.05, 2.1, 0.18, 0.075], [0, 0.99, 2.38, 0.17, 0.075], [0, 0.96, 2.52, 0.08, 0.04]];
  const at = (stations: Station[], part: number) => { const path = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z))); return { place: path.getPoint(part), wide: curve(stations.map((station, index) => [index / (stations.length - 1), station[3]]))(part), high: curve(stations.map((station, index) => [index / (stations.length - 1), station[4]]))(part) }; };
  const teeth = (stations: Station[], down: 1 | -1, count: number) => Array.from({ length: count }, (_, index) => {
    const { place, wide, high } = at(stations, mix(0.42, 0.96, index / (count - 1)));
    const size = 0.045 + 0.045 * Math.abs(Math.sin(index * 1.9));
    return thorn([wide * 0.9, place.y - down * high * 0.45, place.z], [0.25, -down, 0.1], size, 0.36);
  });
  const brow = tube([[0.16, 1.66, 1.38], [0.21, 1.66, 1.55], [0.17, 1.58, 1.72]], [0.05, 0.065, 0.03], 7);
  return [
    [["head"], "hide", limb(skull, [0, 1, 0], 34, 24)], [["jaw"], "hide", limb(jaw, [0, 1, 0], 30, 22)],
    [["jaw"], "mouth", limb(jaw.map(([x, y, z, wide, high]): Station => [x, y + high * 0.55, z, wide * 0.8, high * 0.6]), [0, 1, 0], 16, 12)],
    ...both([
      ...all(["head"], "bone", teeth(skull, 1, 13)), ...all(["jaw"], "bone", teeth(jaw, -1, 12)),
      ...all(["jaw"], "bone", Array.from({ length: 7 }, (_, index) => { const { place, wide } = at(jaw, 0.25 + index * 0.1); return thorn([wide * 0.92, place.y - 0.03, place.z], [1, -0.35, -0.5], 0.07, 0.4); })),
      [["head"], "horn", brow], [["head"], "horn", ball(0.055, 1).scale(1, 0.7, 1.4).translate(0.065, 1.35, 2.46)], [["head"], "eye", ball(0.028, 2).translate(0.228, 1.58, 1.58)],
    ]),
  ];
}

function legs(): Pieces {
  const claws = (bone: Bone, [x, y, z]: Point, count: number): Pieces => Array.from({ length: count }, (_, index): Pieces => {
    const turn = (index / (count - 1) - 0.5) * 1.1;
    const [out, front] = [Math.sin(turn), Math.cos(turn)];
    const toe = (reach: number, up: number): Point => [x + out * reach, y + up, z + front * reach];
    return [[[bone], "hide", tube([toe(0, 0.03), toe(0.14, 0.03), toe(0.27, -0.01)], [0.075, 0.07, 0.045], 8)], [[bone], "bone", tube([toe(0.25, 0), toe(0.34, 0.015), toe(0.43, -0.06)], [0.04, 0.032, 0.004], 6)]];
  }).flat();
  const spurs = (bones: Bone[], points: Point[], size: number) => all(bones, "horn", points.map((point) => thorn(point, [0.35, 0.35, -1], size, 0.4)));
  return both([
    [["spine5", "claviclel2", "shoulderl", "elbowl", "wristl"], "hide", limb([[0.28, 1.3, 0.55, 0.12, 0.22], [0.33, 1.05, 0.58, 0.19, 0.27], [0.3, 0.75, 0.56, 0.17, 0.2], [0.27, 0.45, 0.62, 0.13, 0.15], [0.26, 0.22, 0.65, 0.12, 0.13], [0.26, 0.06, 0.7, 0.13, 0.12]], [0, 0, 1], 30, 16)],
    ...claws("wristl", [0.26, 0.05, 0.7], 4), ...spurs(["elbowl"], [[0.28, 0.5, 0.48], [0.28, 0.4, 0.49], [0.28, 0.3, 0.52], [0.28, 0.2, 0.53]], 0.13),
    [["cog", "hipl2", "kneel", "anklel"], "hide", limb([[0.22, 1.4, -0.62, 0.14, 0.24], [0.3, 1.15, -0.68, 0.2, 0.31], [0.25, 0.85, -0.74, 0.16, 0.24], [0.21, 0.6, -0.88, 0.11, 0.15], [0.2, 0.36, -0.96, 0.095, 0.105], [0.2, 0.14, -0.95, 0.11, 0.1], [0.2, 0.05, -0.88, 0.1, 0.06]], [0, 0, 1], 32, 16)],
    ...claws("balll", [0.2, 0.05, -0.86], 4), ...spurs(["anklel"], [[0.22, 0.5, -1.04], [0.22, 0.4, -1.06], [0.22, 0.3, -1.05]], 0.12),
  ]);
}

const PLAN: PuppetPlan<Bone, Surface> = {
  height: 2.1, joints: CROCODILE_JOINTS, clips: CROCODILE_MOVES,
  acts: { 79443: ["tackle", 1], 79454: ["bite", 1] },
  gaits: [[0.25, "walk", 2.03], [3, "run", 9.03]],
  surfaces: { hide: paintedWith(hide), bone: paintedWith(bone), horn: paintedWith(horn), quill: paintedWith(quill), mouth: paintedWith(mouth), eye: () => glowing(0xd8a020, 0.9) },
  pieces: () => [...body(), ...head(), ...legs()],
};
export const crocodile = puppets(PLAN);
/** It was beaten and lies on the ground until somebody finishes it. */
export const downedCrocodile = puppets(PLAN, true);
