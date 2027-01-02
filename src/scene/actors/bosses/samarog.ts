/* Samarog, built after his model in the game at its real size: a beast on four legs with four horns, a heavy tail, and two more arms that hold a spear each.
 * Everything is built in the pose in which all limbs are stretched out, and moves after the game. */
import { ExtrudeGeometry, Path, Shape, Vector3, type BufferGeometry } from "three";
import { carving, leather, metal } from "../../figure/garments.ts";
import { ball, mirror, ring, sheet, tube } from "../../figure/geometry.ts";
import { blend, curve, limit, lit, mix, once, painting, paintedWith, rgb, smooth, spots } from "../../figure/painting.ts";
import { glowing } from "../creature.ts";
import { around, Sculpture, type Motion } from "../sculpture.ts";
import { chain, pointTo, type Point } from "./bones.ts";
import { along, grown, husk, ramp, teeth, thorn, type Station } from "./husks.ts";
import { puppets, type Piece } from "./puppet.ts";
import { SAMAROG_JOINTS, SAMAROG_MOVES, type Bone } from "./samarog-moves.ts";

/* ---- what he looks like ---- */

const [COAL, EARTH, FLESH, BLUSH, TAN, HORN, PALE] = [0x241e1d, 0x45302a, 0x6e3f32, 0x97604a, 0x94704e, 0x94734a, 0xd9c3a0].map(rgb);
/** Skin with fine scales and folds. `dark` goes from its light flesh at 0 to its dark hide at 1. */
function skin(u: number, v: number, dark: number, columns: number, rows: number) {
  const patch = spots(u, v, 6, 3);
  const grain = spots(u * columns, v * rows, 60, 5) * 0.6 + spots(u * columns, v * rows, 120, 9) * 0.4;
  const fold = Math.abs(Math.sin((v * rows * 9 + spots(u, v, 9, 2) * 2.4) * Math.PI));
  const color = ramp([[0.1, BLUSH], [0.34, FLESH], [0.58, EARTH], [0.85, COAL]], limit(dark + (patch - 0.5) * 0.5 + (grain - 0.5) * 0.25));
  return { color: lit(color, 0.62 + grain * 0.5 + fold * 0.22), height: grain * 0.7 + fold * 0.5, rough: 0.66 };
}
/** v goes from his neck to the end of his tail, and the middle of u is his back. */
const hide = once(() => painting(768, 1536, (u, v) => skin(u, v, mix(1.1, 0.15, smooth(0.45, 0.95, Math.abs(u - 0.5) * 2)) + 0.25 * smooth(0.5, 1, v), 2, 4), 6));
/** v goes down a limb, whose hand or foot is dark */
const limb = once(() => painting(512, 768, (u, v) => skin(u, v, 0.82 - 0.55 * Math.abs(u - 0.5) * 2 + 0.55 * smooth(0.5, 0.85, v), 1, 2), 6));
const paw = once(() => painting(128, 128, (u, v) => skin(u, v, 0.9, 1, 1), 5));
const horn = once(() => painting(256, 768, (u, v) => {
  const wave = v * 34 + (spots(u, v, 5, 7) - 0.5) * 4;
  const ridge = Math.abs(Math.sin(wave * Math.PI)) ** 0.6;
  const streak = spots(u, v * 0.3, 44, 4);
  const color = blend(rgb(0x3d4442), HORN, smooth(0.02, 0.32, v + (streak - 0.5) * 0.2));
  return { color: lit(color, 0.5 + ridge * 0.35 + streak * 0.4), height: ridge + streak * 0.3, rough: 0.6 };
}, 7));
const claw = once(() => painting(32, 64, (u, v) => ({ color: lit(blend(rgb(0x2a2422), rgb(0x6a5f4e), smooth(0.3, 1, v)), 0.7 + 0.5 * spots(u, v * 0.3, 12)), rough: 0.4 }), 3));
const scute = once(() => painting(64, 64, (u, v) => ({ color: lit(TAN, 0.6 + 0.6 * spots(u, v, 9)), height: spots(u, v, 14) * 0.4, rough: 0.55 }), 3));
/** His brow is gray, and his muzzle is pale and bloody. */
const face = once(() => painting(384, 384, (u, v) => {
  const side = Math.abs(u - 0.5) * 2;
  const vein = spots(u, v, 34, 5) * 0.6 + spots(u, v, 70, 2) * 0.4;
  const color = ramp([[0.2, blend(rgb(0x3b4344), COAL, side)], [0.55, rgb(0x6b6460)], [0.75, rgb(0xa77468)], [1, rgb(0xc79888)]], v + (vein - 0.5) * 0.3 + side * 0.08);
  const fold = Math.abs(Math.sin(v * 46 + side * 3));
  return { color: lit(color, 0.55 + vein * 0.5 + fold * 0.15), height: vein * 0.8 + fold * 0.4, rough: 0.58 };
}, 6));
const iron = once(() => painting(256, 256, (u, v) => {
  const edge = smooth(0.84, 0.97, v) + smooth(0.1, 0.02, v);
  const dent = spots(u, v, 12, 3);
  return { color: lit(blend(rgb(0x37302e), rgb(0x918a86), limit(edge) * 0.9), 0.55 + dent * 0.65 + 0.3 * spots(u, v, 50, 6)), height: dent * 0.5 + edge * 0.6, rough: 0.46, metal: 0.55 };
}, 6));
const strap = once(() => painting(64, 64, (u, v) => leather(rgb(0x2c211d), u, v), 3));
const tooth = once(() => painting(16, 32, (_, v) => ({ color: blend(PALE, rgb(0x8f6a40), 1 - v), rough: 0.4 }), 2));
/** A gray stone like ice, with sharp edges */
const stone = once(() => painting(256, 384, (u, v) => {
  const vein = spots(u, v, 9, 4) * 0.55 + spots(u, v, 26, 6) * 0.45;
  return { color: lit(blend(rgb(0x6c7c86), rgb(0xbccdd6), smooth(0.3, 0.75, vein)), 0.72 + 0.4 * spots(u, v, 60, 2)), height: vein, rough: 0.5 };
}, 8));
const bronze = once(() => painting(384, 384, (u, v) => metal(rgb(0x5f4a2c), u, v, limit(carving((u * 4) % 1, (v * 4) % 1, 1, 3) * 0.95 + 0.05), { tarnish: 0.75, shine: 0.55 }), 8));
const shaft = once(() => painting(64, 512, (u, v) => ({ color: lit(blend(rgb(0x4d6e74), rgb(0x8ea6a6), spots(u, v * 6, 14, 3) ** 2), 0.55 + 0.6 * spots(u, v * 8, 30, 7)), height: spots(u, v * 8, 30) * 0.4, rough: 0.5, metal: 0.3 }), 3));

const SURFACES = {
  hide: paintedWith(hide), limb: paintedWith(limb), paw: paintedWith(paw), horn: paintedWith(horn), claw: paintedWith(claw), scute: paintedWith(scute), face: paintedWith(face), iron: paintedWith(iron), strap: paintedWith(strap), tooth: paintedWith(tooth),
  stone: () => Object.assign(paintedWith(stone)(), { flatShading: true }), bronze: paintedWith(bronze), shaft: paintedWith(shaft), eye: () => glowing(0xff7a1e, 2.2),
};
type Surface = keyof typeof SURFACES;
type Pieces = Piece<Bone, Surface>[];
const other = (bone: Bone): Bone => (bone.startsWith("tail") ? bone : bone.replace(/l(\d*)$/, "r$1")) as Bone;
const both = (pieces: Pieces): Pieces => pieces.flatMap(([bones, surface, shape]): Pieces => [[bones, surface, shape], [bones.map(other), surface, mirror(shape)]]);
const all = (bones: Bone[], surface: Surface, shapes: BufferGeometry[]): Pieces => shapes.map((shape) => [bones, surface, shape]);

/* ---- his spears ---- */

type Parts = [surface: Surface, shape: BufferGeometry][];
/** The flat head: a triangle with an eye in it, whose lower corners stick out. Upward, from the middle of its broadest part. */
function spearHead(): BufferGeometry[] {
  const half: [number, number][] = [[0.34, -0.72], [0.42, -0.45], [0.75, -0.22], [1.15, -0.02], [1.72, -0.12], [1.55, 0.16], [1.3, 0.55], [1.12, 0.95], [0.78, 1.1], [0.95, 1.22], [0.72, 1.62], [0.36, 2.3], [0.1, 2.85]];
  const outline = new Shape();
  [...half, ...half.map(([x, y]): [number, number] => [-x, y]).reverse()].forEach(([x, y], index) => (index ? outline.lineTo(x, y) : outline.moveTo(x, y)));
  const hole = (points: [number, number][]) => { const path = new Path(); points.forEach(([x, y], index) => (index ? path.lineTo(x, y) : path.moveTo(x, y))); outline.holes.push(path); };
  for (const side of [1, -1]) hole([[side * 0.34, 0.24], [side * 1.2, 0.26], [side * 0.82, 0.74]]);
  hole(around(14, (angle): [number, number] => [Math.cos(angle) * 0.42, 1.24 + Math.sin(angle) * 0.25 * Math.abs(Math.sin(angle)) ** 0.3]));
  hole([[-0.2, 1.78], [0.2, 1.78], [0, 2.42]]);
  const flat = new ExtrudeGeometry(outline, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.06, bevelSegments: 1 }).translate(0, 0, -0.08);
  /* a shorter blade crosses it, so that it has a body */
  const cross = new ExtrudeGeometry(new Shape(([[-0.3, -0.72], [0.3, -0.72], [0.95, 0], [0.5, 0.95], [-0.5, 0.95], [-0.95, 0]] as [number, number][]).reduce((points, [x, y]) => [...points, new Vector3(x, y) as never], [])), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 1 }).translate(0, 0, -0.15).rotateY(Math.PI / 2);
  return [flat, cross, ball(0.15, 2).translate(0, 1.24, 0)];
}
/** Upright, with the point at 0 and the head at 19.8 m */
function greatSpear(): Parts {
  const sleeve = (from: number, to: number, radius: number) => husk([[0, from, 0], [0, (from + to) / 2, 0], [0, to, 0]], { width: [radius, radius * 0.86, radius * 1.08], height: [radius, radius * 0.86, radius * 1.08], up: [0, 0, 1], sides: 14, rows: 14, ripple: (_, v) => 0.07 * Math.sin(v * 22) });
  /* flakes of stone that lie over each other, each with its own corners */
  const flakes = ([[1.1, 2.6, 0.3, 0.52], [2.1, 3.9, 0.42, 0.98], [3.3, 4.7, 0.62, 0.92], [4.3, 5.7, 0.55, 0.74]] as const).map(([from, to, low, high], flake) => husk([[0.05 * flake, from, 0], [0, mix(from, to, 0.6), 0.04 * flake], [0, to, 0]], { width: [low, high, high * 0.5], height: [low * 0.9, high * 0.92, high * 0.5], up: [0, 0, 1], sides: 11, rows: 7, ripple: (angle, v) => 0.17 * Math.sin(angle * 3 + flake * 2.1 + v * 4) + 0.1 * Math.sin(angle * 5 - v * 9 + flake) }));
  return [
    ["claw", husk([[0, 1.5, 0], [0, 0.8, 0], [0, 0, 0]], { width: [0.3, 0.2, 0.01], height: [0.3, 0.2, 0.01], up: [0, 0, 1], sides: 8, rows: 6 })], ...flakes.map((flake): Parts[number] => ["stone", flake]),
    ["bronze", sleeve(5.4, 7.4, 0.38)], ["bronze", sleeve(10.2, 11, 0.31)], ["bronze", sleeve(14.6, 16.3, 0.31)], ["shaft", tube([[0, 7, 0], [0, 11, 0], [0, 15, 0]], [0.27, 0.24, 0.25], 10)],
    ...spearHead().map((shape): Parts[number] => ["bronze", shape.translate(0, 16.95, 0)]),
  ];
}
/** Where the left one is in his hand, with its point to the front */
const held = (shape: BufferGeometry) => shape.rotateX(-Math.PI / 2).translate(6.99, 9.2, 9.6);

/* ---- his body ---- */

const SPINE: Bone[] = ["neck4", "neck1", "spine5", "spine2", "pelvis", "tail1", "tail2", "tail3", "tail5", "tail7"];
/** From the neck to the end of the tail: height, depth, half of the width, half of the height */
const TRUNK: [y: number, z: number, wide: number, high: number][] = [[6.8, 4.2, 0.95, 0.95], [7.2, 3.3, 1.4, 1.6], [7.5, 2.2, 1.65, 1.85], [7.55, 1.1, 1.85, 2.2], [7.55, -0.1, 1.95, 2.45], [7.45, -1.3, 1.85, 2.2], [7.25, -2.5, 1.65, 1.85], [6.95, -3.7, 1.55, 1.65], [6.6, -4.8, 1.45, 1.6], [6.5, -5.9, 1.3, 1.4], [6.4, -7, 1.18, 1.1], [6.35, -8.1, 0.98, 0.88], [6.38, -9.2, 0.78, 0.7], [6.4, -10.3, 0.6, 0.55], [6.42, -11.4, 0.44, 0.4], [6.45, -12.3, 0.26, 0.22], [6.48, -13.1, 0.02, 0.02]];
function trunk(): Pieces {
  const back: Station[] = TRUNK.map(([y, z, , high]) => [0, y, z, high]);
  const at = along(back);
  const top = (part: number, lift = 0.96): Point => { const { place, thick } = at(part); return [0, place.y + thick * lift, place.z]; };
  /* a row of teeth on the back of his tail, and pale scales before each of them */
  const ridge = Array.from({ length: 22 }, (_, index) => { const part = mix(0.5, 0.95, index / 21); return [part, 0.62 * (1.25 - part)] as const; });
  return [
    [SPINE, "hide", husk(TRUNK.map(([y, z]) => [0, y, z]), { width: TRUNK.map(([, , wide]) => wide), height: TRUNK.map(([, , , high]) => high), sides: 36, rows: 80, ripple: (angle, v) => 0.035 * Math.sin(angle * 4 + v * 30) * (1 - v) + 0.05 * Math.max(0, Math.sin(angle)) ** 8 })],
    ...all(SPINE, "hide", ridge.map(([part, size]) => thorn(top(part), [0, 0.8, -1], size * 1.3, 0.4))),
    ...both(all(SPINE, "scute", ridge.map(([part, size]) => { const [, y, z] = top(part, 0.88); return ball(size * 0.42, 1).scale(1, 0.5, 0.75).translate(size * 0.55, y, z); }))),
    ...both(all(["pelvis"], "hide", [thorn([1.35, 7.9, -3.1], [0.7, 0.7, -0.6], 0.8, 0.45), thorn([1.6, 7.5, -3.9], [1, 0.4, -0.6], 0.7, 0.45), thorn([1.55, 7, -4.7], [1, 0.2, -0.8], 0.6, 0.45)])),
  ];
}
/** Plates of iron over his neck and back, and the chains that hang from his collar */
function harness(): Pieces {
  const nape = SPINE.slice(0, 4);
  const lame = (z: number, y: number, wide: number, high: number, deep: number, reach: number): Pieces[number] => [nape, "iron", sheet(36, 5, (u, v) => {
    const angle = (u * 2 - 1) * reach;
    const out = 0.97 + 0.07 * v + 0.05 * Math.abs(Math.sin(angle * 3)) * v;
    return [Math.sin(angle) * wide * out, y + Math.cos(angle) * high * out, z + (v - 0.5) * deep + 0.35 * Math.cos(angle)];
  })];
  const collar = (size: number): Point[] => around(18, (angle): Point => [Math.sin(angle) * 1.72 * size, 7.35 + Math.cos(angle) * 1.95 * size, 2.35 + 0.35 * Math.cos(angle)]);
  const closed = (points: Point[]) => [...points, points[0]];
  const link = (radius: number, length: number, index: number) => ring(radius, radius * 0.34).scale(1, (length / radius) * 0.72, 1).rotateY((index * Math.PI) / 2);
  const hang = (x: number, z: number, low: number) => chain([[x, 5.7, z], [x, (5.7 + low) / 2, z], [x, low, z]], [0.1, 0.1], Math.round((5.7 - low) / 0.24), link);
  return [
    lame(3.5, 7.1, 1.5, 1.72, 0.9, 1.5), lame(2.75, 7.35, 1.66, 1.95, 0.9, 1.7), lame(1.95, 7.5, 1.8, 2.1, 1, 1.75), lame(1.05, 7.55, 1.92, 2.36, 1.1, 1.3), lame(0.1, 7.55, 2, 2.56, 1.1, 0.95),
    [nape, "strap", tube(closed(collar(1)), [0.16, 0.16], 7)], ...all(nape, "iron", collar(1.03).filter((_, index) => index % 2).map(([x, y, z]) => thorn([x, y, z], [x, y - 7.35, 0.4], 0.5, 0.3))),
    ...all(["chaine1"], "iron", [hang(0, 2.31, 3.6), hang(-0.2, 1.89, 4.4), hang(0.47, 2.53, 4.5), hang(-0.55, 2.62, 4.75)].flat()),
  ];
}

/* ---- arms and legs ---- */

/** A toe or finger through points, with a dark claw at its end */
const digit = (bones: Bone[], points: Point[], thick: number, tip: Point, size: number): Pieces => [[bones, "paw", tube(points, [thick, thick * 1.05, thick * 0.85, thick * 0.55], 8)], [bones, "claw", thorn(points[points.length - 1], tip, size, 0.27)]];
/** Pale scales in rows on a limb */
const studs = (stations: Station[], direction: Point, count: number, size: number, [from, to]: [number, number]): BufferGeometry[] => {
  const at = along(stations);
  const out = new Vector3(...direction).normalize();
  const aside = new Vector3(...direction).cross(new Vector3(0, 1, 0)).normalize();
  return Array.from({ length: count * 2 }, (_, index) => {
    const { place, thick } = at(mix(from, to, Math.floor(index / 2) / (count - 1)));
    return pointTo(ball(size, 1).scale(0.95, 0.22, 0.8), direction).translate(...(place.addScaledVector(out, thick * 0.9).addScaledVector(aside, (index % 2 ? 1 : -1) * size * 1.15).toArray() as Point));
  });
};
/** A band of iron around a part of a limb, with thorns at its upper end */
function cuff(bone: Bone, stations: Station[], [from, to]: [number, number], more: number, thorns: number): Pieces {
  const at = along(stations);
  const parts = [from, (from + to) / 2, to].map((part) => at(part));
  const axis = parts[2].place.clone().sub(parts[0].place).normalize();
  const side = new Vector3(0, 0, 1).cross(axis).normalize();
  const front = axis.clone().cross(side);
  const radius = parts.map(({ thick }, index) => thick * (index === 1 ? 1 : 1.1) + more);
  return [
    [[bone], "iron", husk(parts.map(({ place }) => place.toArray() as Point), { width: radius, height: radius, up: [0, 0, 1], sides: 18, rows: 8, ripple: (angle) => 0.04 * Math.sin(angle * 6) })],
    ...all([bone], "claw", around(thorns, (angle, index) => { const out = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(front, Math.sin(angle)); return thorn(parts[index % 2 ? 0 : 2].place.clone().addScaledVector(out, radius[0] * 0.95).toArray() as Point, out.clone().addScaledVector(axis, -0.5).toArray() as Point, 0.6, 0.28); })),
  ];
}
function upperArms(): Pieces {
  const arm: Station[] = [[0.5, 8.6, -0.9, 0.9], [1.5, 8.75, -0.9, 1.15], [2.5, 8.62, -1, 0.95], [3.35, 8.62, -1.15, 0.8], [4, 8.8, -1, 0.82], [4.8, 9.15, -0.55, 0.74], [5.6, 9.35, -0.05, 0.6], [6.2, 9.42, 0.25, 0.52], [6.7, 9.45, 0.5, 0.48]];
  /* his shoulders carry three plates that lie over each other, and the highest one stands up like a wing */
  const pads = ([[[3.3, 9.25, -0.45], [2.5, 9.75, -0.85], [1.9, 9.95, -1.1]], [[2.9, 9.35, -0.6], [2, 10, -1.1], [1.35, 10.35, -1.35]], [[2.4, 9.4, -0.8], [1.5, 10.25, -1.3], [0.95, 10.95, -1.45]]] as Point[][]).map((points, index) => husk(points, { width: [0.35, 1.15, index === 2 ? 0.5 : 0.95], height: [0.1, 0.34, 0.08], up: [0.7, 1, 0.2], sides: 16, rows: 10 }));
  /* the fingers close around the shaft */
  const fingers = [0.1, 0.55, 1].flatMap((z) => digit(["wristupl"], [[6.95, 9.75, z], [7.45, 9.62, z], [7.55, 9.1, z], [7.2, 8.8, z]], 0.26, [-1, 0.1, 0], 0.55));
  return both([
    [["spine5", "clavicleupl", "shoulderupl", "elbowupl", "wristupl"], "limb", grown(arm, { flat: 1, sides: 22, rows: 40, ripple: (angle, v) => 0.05 * Math.sin(angle * 3 + v * 12) })],
    ...cuff("elbowupl", arm, [0.52, 0.72], 0.09, 7), ...all(["elbowupl"], "claw", [thorn([3.6, 8.3, -1.75], [0.1, -0.5, -1], 0.9, 0.4), thorn([3.95, 8.25, -1.55], [0.3, -0.8, -0.7], 0.7, 0.4)]),
    ...all(["clavicleupl"], "iron", pads), ...all(["clavicleupl"], "claw", [[3.25, 9.35, -0.9], [3.35, 9.3, -0.45], [3.1, 9.4, 0]].map((at) => thorn(at as Point, [1, 0.5, 0.1], 0.65, 0.3))),
    [["wristupl"], "paw", husk([[6.1, 9.42, 0.3], [6.65, 9.6, 0.5], [7.25, 9.68, 0.6]], { width: [0.5, 0.72, 0.6], height: [0.45, 0.42, 0.3], up: [0, 1, 0], sides: 14, rows: 8 })], ...fingers, ...digit(["wristupl"], [[6.35, 9.25, 0.95], [6.4, 8.9, 1.15], [6.75, 8.72, 1.2]], 0.25, [1, 0, 0.1], 0.5),
    ...greatSpear().map(([surface, shape]): Pieces[number] => [["spearl2"], surface, held(shape)]),
  ]);
}
function legs(): Pieces {
  const front: Station[] = [[0.6, 7, 0.5, 1.1], [1.5, 6.75, 0.5, 1.2], [2.25, 6.15, 0.1, 0.98], [3, 5.4, -0.55, 0.84], [3.42, 4.6, -0.5, 0.82], [3.45, 3.7, -0.36, 0.66], [3.4, 2.9, -0.25, 0.6], [3.5, 2.3, -0.24, 0.5], [3.62, 1.75, -0.25, 0.54], [3.72, 1.25, -0.25, 0.4]];
  const thigh: Station[] = [[0.7, 7.4, -3.9, 0.85], [1.05, 6.6, -3.95, 1.3], [1.2, 5.6, -3.8, 1.24], [1.32, 4.6, -3.45, 0.98], [1.42, 3.75, -3.2, 0.74], [1.42, 3.1, -3.1, 0.62], [1.42, 2.7, -3.1, 0.3]];
  const knee: Station[] = [[1.42, 3.2, -2.85, 0.5], [1.38, 3.1, -3.4, 0.62], [1.25, 3.1, -4.1, 0.6], [1.12, 3.1, -4.8, 0.6], [1.08, 3.15, -5.3, 0.3]];
  const shin: Station[] = [[1.08, 3.3, -5, 0.5], [1.14, 2.8, -4.95, 0.62], [1.2, 2.1, -4.72, 0.66], [1.24, 1.4, -4.55, 0.66], [1.3, 0.8, -4.25, 0.6], [1.35, 0.48, -3.7, 0.48], [1.38, 0.36, -3.25, 0.34]];
  const foot: [Point[], Point][] = [[[[1.05, 0.5, -3.7], [0.9, 0.52, -3.25], [0.78, 0.3, -2.85]], [-0.25, -0.25, 1]], [[[1.38, 0.55, -3.7], [1.5, 0.6, -3.1], [1.66, 0.33, -2.65]], [0.15, -0.25, 1]], [[[1.65, 0.45, -3.9], [2, 0.48, -3.55], [2.3, 0.28, -3.3]], [0.75, -0.25, 0.7]]];
  const toes: [Point[], Point][] = [[[[3.9, 1.5, -0.45], [4.25, 1.4, -0.52], [4.5, 1.1, -0.45]], [0.5, -1, 0.2]], [[[3.8, 1.3, -0.15], [4, 1.15, 0.12], [4.08, 0.85, 0.3]], [0.1, -1, 0.35]], [[[3.5, 1.3, -0.1], [3.52, 1.1, 0.18], [3.5, 0.82, 0.35]], [-0.1, -1, 0.35]], [[[3.25, 1.6, -0.3], [2.95, 1.45, -0.4], [2.8, 1.15, -0.45]], [-0.4, -1, -0.2]]];
  return both([
    [["spine5", "claviclel", "shoulderl", "elbowl", "wristl"], "limb", grown(front, { flat: 0.95, up: [0.5, 0.3, -1], sides: 22, rows: 44, ripple: (angle, v) => 0.05 * Math.sin(angle * 3 + v * 14) })],
    ...cuff("elbowl", front, [0.58, 0.72], 0.08, 6), ...all(["elbowl"], "claw", teeth(front, [0.4, 0.2, -1], 4, 0.85, [0.33, 0.55])), ...all(["elbowl"], "scute", studs(front, [0.4, 0.1, 1], 9, 0.17, [0.4, 0.58])),
    ...toes.flatMap(([points, tip]) => digit(["midclawoutl1"], points, 0.27, tip, 0.5)),
    [["pelvis", "hipl"], "limb", grown(thigh, { flat: 0.82, up: [0.3, 0, -1], sides: 24, rows: 30, to: 0.75, ripple: (angle, v) => 0.05 * Math.sin(angle * 3 + v * 10) })], [["kneel"], "paw", grown(knee, { flat: 0.95, sides: 16, rows: 16 })], [["anklel", "footl"], "paw", grown(shin, { flat: 1, up: [0, 0, -1], sides: 18, rows: 26 })],
    ...cuff("anklel", shin, [0.2, 0.52], 0.12, 4), [["anklel"], "iron", husk([[1.2, 3.1, -5.55], [1.2, 2.5, -5.5], [1.24, 1.7, -5.2]], { width: [0.5, 0.56, 0.35], height: [0.12, 0.16, 0.1], up: [0, 0.2, -1], sides: 12, rows: 8 })],
    ...all(["hipl"], "scute", studs(thigh, [0.5, 0, 1], 9, 0.2, [0.25, 0.68])), ...all(["footl"], "scute", studs(shin, [0, 0.8, 0.6], 4, 0.14, [0.66, 0.86])), ...foot.flatMap(([points, tip]) => digit(["footl"], points, 0.32, tip, 0.62)),
  ]);
}

/* ---- his head ---- */

function head(): Pieces {
  /* one of the lower and one of the upper horns wear a dark cap that ends in a point, and the others are worn off */
  const ram: Station[] = [[0.35, 7, 4.9, 0.36], [0.9, 7.6, 4.5, 0.52], [1.5, 7.9, 3.9, 0.55], [2.05, 7.6, 3.3, 0.52], [2.35, 6.9, 3, 0.47], [2.2, 6.25, 3.2, 0.41], [1.8, 5.95, 3.7, 0.37], [1.5, 5.97, 4.05, 0.33], [1.47, 5.98, 4.1, 0.05]];
  const upright: Station[] = [[0.18, 7, 4.9, 0.28], [0.34, 7.6, 4.85, 0.36], [0.72, 8.15, 4.5, 0.39], [1.2, 8.7, 4.15, 0.35], [1.22, 9.15, 4.2, 0.24], [0.8, 9.6, 4.65, 0.02]];
  const caps = [grown([[1.95, 6, 3.5, 0.41], [1.5, 5.86, 3.95, 0.41], [1.3, 5.95, 4.3, 0.33], [1.55, 6.2, 4.5, 0.2], [1.95, 6.55, 4.45, 0.02]], { flat: 0.85, sides: 10, rows: 14 }), mirror(grown([[1.15, 8.6, 4.2, 0.4], [1.24, 9.05, 4.16, 0.35], [1, 9.6, 4.4, 0.23], [0.5, 10.1, 4.85, 0.02]], { flat: 0.85, sides: 10, rows: 14 }))];
  const skull = curve([[0, 0.9], [0.3, 0.74], [0.55, 0.46], [0.8, 0.27], [1, 0.16]]);
  const fang = (x: number, y: number, z: number, size: number, up = false) => thorn([x, y, z], [0, up ? 1 : -1, 0.15], size, 0.17);
  return [
    [["neck4", "head"], "face", husk([[0, 6.75, 3.4], [0, 6.72, 4.2], [0, 6.5, 4.85], [0, 6.22, 5.4], [0, 6.05, 5.75]], { width: [0, 0.25, 0.5, 0.75, 1].map(skull), height: [0.9, 0.78, 0.58, 0.36, 0.16], sides: 32, rows: 24, ripple: (angle, v) => 0.04 * Math.sin(angle * 5 + v * 9) + 0.16 * Math.max(0, Math.sin(angle)) ** 14 - 0.1 * Math.max(0, Math.cos(angle * 2)) ** 3 })],
    ...all(["head"], "claw", caps),
    [["jaw"], "face", husk([[0, 6.15, 3.6], [0, 5.85, 4.3], [0, 5.55, 4.8], [0, 5.25, 5.02], [0, 4.65, 5.22]], { width: [0.62, 0.52, 0.36, 0.22, 0.02], height: [0.3, 0.26, 0.2, 0.16, 0.02], sides: 16, rows: 18, from: 0.2 })],
    ...both([
      [["head"], "horn", grown(ram, { flat: 0.85, up: [1, 0, 0], sides: 16, rows: 60, ripple: (_, v) => 0.04 * Math.sin(v * 215) })], [["head"], "horn", grown(upright, { flat: 0.85, up: [1, 0, 0], sides: 14, rows: 48, ripple: (_, v) => 0.04 * Math.sin(v * 160) })],
      /* spikes at his cheeks and under his jaw */
      ...all(["head"], "horn", [thorn([0.68, 6.75, 4.55], [1, 0.1, -0.2], 0.6, 0.35), thorn([0.72, 6.45, 4.35], [1, -0.1, -0.3], 0.7, 0.35), thorn([0.66, 6.15, 4.2], [0.9, -0.4, -0.3], 0.6, 0.35)]), ...all(["jaw"], "claw", [thorn([0.42, 5.7, 4.4], [0.8, -0.7, 0], 0.55, 0.3), thorn([0.3, 5.4, 4.8], [0.7, -0.9, 0.1], 0.45, 0.3)]),
      /* brows that frown over his eyes, cheekbones below them, and the wings of his nose */
      [["head"], "face", husk([[0.02, 6.5, 5.32], [0.3, 6.66, 5.06], [0.7, 7, 4.65]], { width: [0.13, 0.2, 0.2], height: [0.12, 0.17, 0.2], sides: 10, rows: 8, to: 0.35 })], [["head"], "face", husk([[0.14, 6.1, 5.6], [0.34, 6.16, 5.15], [0.66, 6.3, 4.55]], { width: [0.07, 0.11, 0.15], height: [0.07, 0.1, 0.15], sides: 10, rows: 8, from: 0.6 })],
      [["head"], "eye", ball(0.085, 2).translate(0.35, 6.42, 5.07)], [["head"], "paw", ball(0.045, 1).translate(0.09, 6.1, 5.74)],
      ...all(["head"], "tooth", [fang(0.08, 5.92, 5.72, 0.24), fang(0.2, 5.92, 5.6, 0.42), fang(0.27, 5.98, 5.4, 0.28), fang(0.33, 6.02, 5.2, 0.24)]), ...all(["jaw"], "tooth", [fang(0.1, 5.48, 5.12, 0.28, true), fang(0.2, 5.55, 5, 0.42, true), fang(0.28, 5.68, 4.8, 0.24, true)]),
    ]),
  ];
}

/* ---- all of it ---- */

/** What he does with each skill, and how fast. The names are those of `samarog` in the encounters. 37812 and 38008 are chosen by their length: how he flinches, and how he hangs his head while his helpers fight. */
export const samarog = puppets<Bone, Surface>({
  height: 9.5, joints: SAMAROG_JOINTS, clips: SAMAROG_MOVES, surfaces: SURFACES, gaits: [[0.25, "walk", 7.75], [8.5, "run", 10.5]],
  acts: { 37843: ["claw", 1], 38168: ["sweep", 1], 38305: ["bludgeon", 1], 38136: ["jump", 2.03], 38013: ["stomp", 1], stagger: ["stagger", 1.17], 37797: ["leap", 1.05], 37847: ["summon", 1], 37812: ["flinch", 1], 38008: ["dazed", 1, true] },
  pieces: () => [...trunk(), ...harness(), ...upperArms(), ...legs(), ...head()],
});

/** One that he threw: it sticks in the ground until the others of them come back to him. */
export function spear(scale: number): Sculpture {
  /* on its way back it lies in the air, with the head ahead */
  const flying: Motion = (part, { pose }) => {
    const share = pose.state?.name === "recalled" ? Math.min(1, pose.state.since / 0.3) : 0;
    part.rotation.set(share * 1.45, 0, 0.06 * (1 - share));
  };
  const parts = greatSpear();
  const shapes = [...new Set(parts.map(([surface]) => surface))].map((surface) => [SURFACES[surface](), ...parts.filter(([own]) => own === surface).map(([, shape]) => shape.translate(0, -2.6, 0))] as [ReturnType<typeof SURFACES[Surface]>, ...BufferGeometry[]]);
  return new Sculpture({ height: 17.2, limbs: [{ motion: flying, shapes }] }, scale);
}
