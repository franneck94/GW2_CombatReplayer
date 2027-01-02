/* Kela, built after her model in the game at its real size: a queen of the sea with the body of a lobster, and her Executors of Waves, which are the same animal, small and green.
 * Pale shells with jagged red and orange edges grow over red flesh. Everything is built in the pose in which all limbs are stretched out, and moves after the game. */
import { CatmullRomCurve3, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom } from "../../arena/random.ts";
import { carving, metal } from "../../figure/garments.ts";
import { ball, cone, mirror, sheet, tube } from "../../figure/geometry.ts";
import { blend, bump, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb } from "../../figure/painting.ts";
import { addAura, glowing } from "../creature.ts";
import { around } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { KELA_JOINTS, KELA_MOVES, type Bone } from "./kela-moves.ts";
import { puppets, type Piece } from "./puppet.ts";

/* ---- what the shells look like ---- */

interface Dyes {
  /** From the light parts of a shell to its dark ones */
  pale: number; shade: number; deep: number;
  /** From where a shell grows out of the flesh to its edge */
  root: number; rim: number; tip: number;
  belly: number;
}
const KELA: Dyes = { pale: 0xbcc4de, shade: 0x8f97c6, deep: 0x77568f, root: 0xa83038, rim: 0xd8692c, tip: 0xeab23c, belly: 0x8f9282 };
const CRAB: Dyes = { pale: 0x7cc49a, shade: 0x3c9a78, deep: 0x1d6a5c, root: 0x8e2a24, rim: 0xd46a34, tip: 0xe2402a, belly: 0x5f8a6e };
const [DARK, BLOOD, FLESH, BLUSH] = [0x3a0c12, 0x9c2a2c, 0xd4675a, 0xf0aa94].map(rgb);
/** Colors from one to the next */
const ramp = (steps: [at: number, color: Rgb][], value: number): Rgb => {
  const next = steps.findIndex(([at]) => at > value);
  if (next === 0) return steps[0][1];
  if (next < 0) return steps[steps.length - 1][1];
  const [[from, before], [to, after]] = [steps[next - 1], steps[next]];
  return blend(before, after, (value - from) / (to - from));
};
/** The pictures of one kind. In each of them v goes from where a shell grows out to its end, and the middle of u is its back. */
function pictures(dyes: Dyes) {
  const [pale, shade, deep, root, rim, tip, belly] = [dyes.pale, dyes.shade, dyes.deep, dyes.root, dyes.rim, dyes.tip, dyes.belly].map(rgb);
  const blotched = (u: number, v: number, columns = 5) => { const value = spots(u, v, columns, 3) * 0.65 + spots(u, v, columns * 3, 8) * 0.35; return blend(blend(pale, shade, smooth(0.35, 0.62, value)), deep, 0.75 * smooth(0.56, 0.78, value)); };
  /** Claws and blades: scales that lie over each other and point to the tip, which gets red, orange and yellow */
  const claw = once(() => painting(768, 1024, (u, v) => {
    const side = Math.abs(u - 0.5) * 2;
    const rough = spots(u, v * 2, 9, 1);
    const row = v * 8 + 1.9 * side + (rough - 0.5) * 1.1;
    const part = row - Math.floor(row);
    const isScale = smooth(0.95, 0.66, v);
    /* the seams are red and wider here and there, with orange edges */
    const wide = mix(0.1, 0.34, smooth(0.4, 0.75, spots(u, v, 8, 6)));
    const seam = Math.max(smooth(1 - wide, 1 - wide * 0.3, part), smooth(wide * 0.5, 0, part)) * isScale;
    const streak = spots(u, v * 0.14, 64, 5) * 0.6 + spots(u, v * 0.5, 90, 2) * 0.4;
    const grain = spots(u, v, 110, 7);
    const at = v + (spots(u, v, 7, 2) - 0.5) * 0.34 + (streak - 0.5) * 0.16 + side * 0.1;
    const skin = ramp([[0.48, blotched(u, v)], [0.64, blend(deep, root, 0.45)], [0.74, blend(root, rim, 0.3)], [0.84, rim], [0.96, tip]], at);
    let color = lit(skin, 0.5 + streak * 0.5 + grain * 0.24 + 0.1 * (1 - part) * isScale);
    color = blend(color, lit(blend(root, DARK, 0.25), 0.7 + grain * 0.5), seam * 0.85);
    color = blend(color, rim, line(part - 1 + wide * 1.15, 0.07, 0.05) * isScale * 0.75 * smooth(0.35, 0.6, streak + rough * 0.3));
    /* warts where it gets red, and holes between them */
    const wart = smooth(0.66, 0.82, spots(u, v * 1.3, 46, 4));
    const pit = smooth(0.34, 0.2, spots(u, v * 1.3, 38, 9)) * smooth(0.35, 0.55, at);
    color = blend(blend(color, blend(rim, pale, 0.45), wart * 0.5), DARK, pit * 0.6);
    return { color, height: (1 - seam) * (0.4 + part * 0.6) * isScale + streak * 0.35 + grain * 0.16 + wart * 0.5 - pit * 0.6, rough: mix(0.56, 0.42, v), metal: 0 };
  }, 7));
  /** Plates of the back and the belly, which end with a jagged orange edge */
  const plate = once(() => painting(512, 192, (u, v) => {
    const jagged = v + 0.07 * Math.abs(Math.sin(u * 47)) + (spots(u, v, 20) - 0.5) * 0.12;
    const edge = smooth(0.9, 0.99, jagged);
    const streak = spots(u, v * 0.3, 60, 2);
    const color = lit(blend(root, blotched(u, v * 0.4, 7), smooth(0.16, 0.5, jagged)), 0.5 + streak * 0.45 + spots(u, v * 0.4, 110, 9) * 0.3);
    const grain = spots(u, v * 0.4, 90, 5);
    const pearl = smooth(0.7, 0.85, spots(u, v * 0.4, 56, 4));
    return { color: blend(blend(color, blend(rim, root, 0.35), edge * 0.7), pale, pearl * 0.45), height: streak * 0.35 + grain * 0.2 + edge * 0.4 + pearl * 0.5, rough: 0.52 };
  }, 7));
  /** The body under the plates: red flesh with rings, and the underside of a lobster */
  const body = once(() => painting(512, 1024, (u, v) => {
    const side = Math.abs(u - 0.5) * 2;
    const under = smooth(0.66, 0.74, side);
    const ringed = v * 17 + 0.9 * (1 - side);
    const fold = Math.abs(Math.sin(v * 110 + spots(u, v, 8) * 5));
    const flesh = blend(blend(BLOOD, FLESH, fold * 0.6 + 0.3 * spots(u, v, 9)), BLUSH, 0.3 * smooth(0.6, 0.9, spots(u, v, 14)));
    const part = ringed - Math.floor(ringed);
    const seam = Math.max(smooth(0.8, 1, part), line(side - 1, 0.02, 0.02) * 0.6);
    /* the tail has pale plates there too */
    const plates = blend(belly, blotched(u, v), smooth(0.42, 0.62, v));
    return { color: blend(flesh, blend(lit(plates, 0.55 + 0.35 * spots(u, v, 20) + 0.3 * spots(u, v, 90)), lit(root, 0.7), seam), under), height: mix(fold * 0.5, 0.3 + part * 0.5 - seam * 0.7, under), rough: 0.5 };
  }, 5));
  /** v goes from the brow to the rim of the shield, and the light middle of each half is smooth. */
  const shield = once(() => painting(1024, 768, (u, v) => {
    const side = Math.abs(u - 0.5) * 2;
    /* the veins spread like a fan */
    const vein = spots(u * 0.98 + 0.01, v * 0.14, 90, 6) * 0.6 + spots(u, v * 0.3, 40, 2) * 0.4;
    const out = Math.max(v * 0.9 - 0.06 * Math.sin(side * Math.PI), smooth(0.5, 1.08, side) * mix(1, 0.94, v)) + (vein - 0.5) * 0.42 + (spots(u, v, 6, 6) - 0.5) * 0.3;
    const grain = spots(u, v, 130, 7) * 0.6 + spots(u, v, 60, 3) * 0.4;
    const skin = ramp([[0.3, pale], [0.55, blend(pale, shade, 0.85)], [0.74, blend(deep, shade, 0.25)], [0.88, blend(deep, root, 0.7)], [0.98, rim]], out);
    const middle = line(side, 0.035, 0.05) * smooth(0.35, 0.7, v);
    const wart = smooth(0.68, 0.82, spots(u, v, 64, 4)) * smooth(0.35, 0.8, out);
    const color = blend(blend(lit(skin, 0.5 + vein * 0.46 + grain * 0.28), blend(root, rim, grain), middle * 0.6), blend(rim, pale, 0.4), wart * 0.55);
    return { color, height: vein * 0.6 + grain * 0.35 + wart * 0.6, rough: 0.52 };
  }, 7));
  /** The hollow side of it */
  const hollow = once(() => painting(512, 384, (u, v) => {
    const vein = spots(u, v * 0.2, 46, 3);
    return { color: lit(ramp([[0, DARK], [0.6, blend(belly, BLOOD, 0.45)], [0.85, belly], [1, rim]], v + (vein - 0.5) * 0.3), 0.5 + vein * 0.5), height: vein, rough: 0.65 };
  }, 4));
  const flesh = once(() => painting(384, 512, (u, v) => {
    const bent = u * 6 + Math.sin(v * 7 + u * Math.PI * 2) * 0.5 + (spots(u, v, 6) - 0.5) * 1.2;
    const sinew = Math.abs(Math.sin(bent * Math.PI));
    return { color: blend(blend(BLOOD, FLESH, 0.25 + 0.75 * sinew), BLUSH, 0.65 * smooth(0.55, 1, sinew) * (0.4 + 0.6 * spots(u, v, 12))), height: sinew * 0.8 + spots(u, v, 40) * 0.1, rough: 0.5 };
  }, 5));
  const spike = once(() => painting(32, 64, (u, v) => ({ color: lit(ramp([[0, root], [0.4, rim], [1, tip]], v), 0.8 + 0.35 * spots(u, v, 8)), height: spots(u, v, 16) * 0.3, rough: 0.5 }), 3));
  const pearl = once(() => painting(64, 64, (u, v) => ({ color: blend(rgb(0xd2781c), rgb(0xf4c65a), spots(u, v, 6)), rough: 0.45 }), 2));
  return { claw, plate, body, shield, hollow, flesh, spike, pearl };
}
/** Copper and gold, cast with curls */
const gold = once(() => painting(512, 512, (u, v) => metal(rgb(0xc4601c), u, v, limit(carving((u * 6) % 1, (v * 2) % 1, 1, 2) * 0.95 + 0.05), { tarnish: 0.6, shine: 0.55 }), 9));
const iron = once(() => painting(64, 64, (u, v) => ({ color: lit(rgb(0x2c2a2e), 0.7 + 0.5 * spots(u, v, 9)), height: spots(u, v, 14), rough: 0.55, metal: 0.5 }), 4));

/* ---- shapes ---- */

interface Husk { width: number[]; height: number[]; up?: Point; sides?: number; rows?: number; /** The part of the picture that it shows */ from?: number; to?: number; ripple?: (angle: number, v: number) => number }
/** A shell along a line, with a width and a height at each part of it. The middle of its picture is on its upper side. */
function husk(points: Point[], { width, height, up = [0, 1, 0], sides = 20, rows = 26, from = 0, to = 1, ripple = () => 0 }: Husk): BufferGeometry {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const [wide, high] = [width, height].map((values) => curve(values.map((value, index) => [index / (values.length - 1), value])));
  const steps = Array.from({ length: rows + 1 }, (_, row) => {
    const [center, along] = [path.getPoint(row / rows), path.getTangent(row / rows)];
    const across = new Vector3(...up).cross(along).normalize();
    return { center, across, out: along.clone().cross(across).normalize() };
  });
  return sheet(sides, rows, (u, v) => {
    const { center, across, out } = steps[Math.round(v * rows)];
    const angle = (u === 1 ? 0 : u) * Math.PI * 2 - Math.PI / 2;
    const more = 1 + ripple(angle, v);
    return center.clone().addScaledVector(across, -Math.cos(angle) * Math.max(0.001, wide(v)) * more).addScaledVector(out, Math.sin(angle) * Math.max(0.001, high(v)) * more).toArray() as Point;
  }, (u, v) => [u, mix(from, to, v)]);
}
/** Red flesh between the shells */
const muscle = (points: Point[], radii: number[]) => husk(points, { width: radii, height: radii, sides: 18, rows: 22, ripple: (angle, v) => 0.09 * Math.sin(angle * 5 + v * 5) + 0.05 * Math.sin(v * 21 + angle * 2) });
/** A thorn from a place into a direction */
const thorn = (at: Point, direction: Point, size: number, thick = 0.32): BufferGeometry => pointTo(cone(size * thick, size, 7).translate(0, size * 0.42, 0), direction).translate(...at);


/** A place with the half of the thickness there */
type Station = [x: number, y: number, z: number, thick: number];
const placeOf = ([x, y, z]: Station): Point => [x, y, z];
/** A shell or a limb through stations, a bit narrower than it is high */
const grown = (stations: Station[], { flat = 0.8, ripple = () => 0, ...extra }: Partial<Husk> & { flat?: number } = {}) =>
  /* round where it begins */
  husk(stations.map(placeOf), { ripple: (angle, v) => (1 + ripple(angle, v)) * Math.sqrt(1 - Math.max(0, 1 - v / 0.12) ** 2) - 1, height: stations.map(([, , , thick]) => thick), width: stations.map(([, , , thick]) => thick * flat), ...extra });
const fleshed = (stations: Station[]) => muscle(stations.map(placeOf), stations.map(([, , , thick]) => thick));

/** A line through stations: where it is and how thick there */
function along(stations: Station[]): (part: number) => { place: Vector3; thick: number } {
  const path = new CatmullRomCurve3(stations.map((station) => new Vector3(...placeOf(station))));
  const thick = curve(stations.map(([, , , value], index) => [index / (stations.length - 1), value]));
  return (part) => ({ place: path.getPoint(part), thick: thick(part) });
}
/** A row of teeth on one side of a shell, smaller to its tip */
function teeth(stations: Station[], direction: Point, count: number, size: number, [from, to] = [0.3, 0.92]): BufferGeometry[] {
  const at = along(stations);
  const out = new Vector3(...direction).normalize();
  return Array.from({ length: count }, (_, index) => {
    const part = mix(from, to, index / (count - 1));
    const { place, thick } = at(part);
    return thorn(place.addScaledVector(out, thick * 0.72).toArray() as Point, direction, size * (1.15 - part * 0.75) * (index % 2 ? 0.75 : 1.1), 0.42);
  });
}
/** Plates that lie over each other on the back of a claw, each with a point at its end */
function scales(stations: Station[], up: Point, count: number, [from, to] = [0.02, 0.62]): BufferGeometry[] {
  const at = along(stations);
  const out = new Vector3(...up).normalize();
  return Array.from({ length: count }, (_, index) => {
    const start = mix(from, to, index / count);
    const { thick } = at(start + 0.1);
    const points = [0, 0.1, 0.25].map((more, step) => at(Math.min(1, start + more)).place.addScaledVector(out, thick * [0.1, 0.38, 0.95][step]).toArray() as Point);
    return husk(points, { width: [thick * 0.7, thick * 0.78, 0.03], height: [thick * 0.72, thick * 0.66, 0.03], up, rows: 10, sides: 14, from: start + 0.02, to: Math.min(1, start + 0.3) });
  });
}

/** The same piece with the bones of the other side */
const other = (bone: Bone): Bone => (bone === "tailclawa2" ? "tailclawb2" : bone.replace(/^(arm[ab]|leg[abc]|chain)l/, "$1r")) as Bone;
type Surface = keyof ReturnType<typeof pictures> | "gold" | "iron" | "gem";
type Pieces = Piece<Bone, Surface>[];
const both = (pieces: Pieces): Pieces => pieces.flatMap(([bones, surface, shape]): Pieces => [[bones, surface, shape], [bones.map(other), surface, mirror(shape)]]);
const all = (bones: Bone[], surface: Surface, shapes: BufferGeometry[]): Pieces => shapes.map((shape) => [bones, surface, shape]);

/* ---- her body and tail ---- */

const SPINE: Bone[] = ["spine3", "spine1", "pelvis", "tail1", "tail2", "tail3", "tail4", "tail5", "tail6", "tail7", "tail9"];
/** From the neck to the end of the tail: height, depth, half of the width, half of the height */
const TRUNK: [y: number, z: number, wide: number, high: number][] = [[4.3, 3.7, 1.4, 1.5], [4.6, 2.6, 1.95, 2.35], [4.9, 1.3, 2.05, 2.5], [4.8, 0, 2.05, 2.3], [4.5, -1.3, 1.85, 1.85], [3.95, -2.7, 1.6, 1.5], [3.25, -4.1, 1.35, 1.2], [2.5, -5.5, 1.08, 0.95], [1.8, -6.8, 0.85, 0.74], [1.35, -8, 0.68, 0.6], [1.02, -9.1, 0.52, 0.48], [0.74, -10.2, 0.42, 0.38]];

function trunk(): Pieces {
  const path = new CatmullRomCurve3(TRUNK.map(([y, z]) => new Vector3(0, y, z)));
  const [wide, high] = [2, 3].map((column) => curve(TRUNK.map((row, index) => [index / (TRUNK.length - 1), row[column]])));
  const count = 14;
  /* plates over the back, whose ends stand off to the sides like fins */
  const plates = Array.from({ length: count }, (_, index) => {
    const from = mix(0.1, 0.93, index / count);
    return sheet(44, 7, (u, v) => {
      const angle = (u * 2 - 1) * 1.95;
      const side = Math.abs(angle);
      const part = Math.min(1, from + v * 0.088 + 0.008 * v ** 2 * Math.abs(Math.sin(angle * 4.3)) + 0.01 * v * bump(side, 0, 0.3, 1));
      const [center, tangent] = [path.getPoint(part), path.getTangent(part)];
      const out = 1.01 + 0.15 * v ** 1.5 - 0.1 * smooth(0.8, 1, 1 - v) + 0.34 * bump(side - 1.72, 0, 0.3, 1) * smooth(0.1, 1, v);
      return [Math.sin(angle) * wide(part) * out, center.y - Math.cos(angle) * high(part) * out * tangent.z, center.z + Math.cos(angle) * high(part) * out * tangent.y];
    });
  });
  const ridge = Array.from({ length: count }, (_, index) => {
    const part = mix(0.1, 0.93, index / count) + 0.085;
    const [center, tangent] = [path.getPoint(part), path.getTangent(part)];
    return thorn([0, center.y - high(part) * 1.12 * tangent.z, center.z + high(part) * 1.12 * tangent.y], [0, 0.5, -1], 0.5 * high(part) ** 0.5, 0.3);
  });
  return [
    [SPINE, "body", husk(TRUNK.map(([y, z]) => [0, y, z]), { width: TRUNK.map(([, , value]) => value * 0.95), height: TRUNK.map(([, , , value]) => value * 0.95), sides: 32, rows: 90, ripple: (angle, v) => 0.025 * Math.sin(v * 210) * (Math.sin(angle) > -0.4 ? 1 : 0.3) })],
    ...all(SPINE, "plate", plates), ...all(SPINE, "spike", ridge),
  ];
}
/** Four large claws around the end of the tail, like the petals of a flower */
function tailClaws(): Pieces {
  const upper: Station[] = [[0, 0.95, -10.1, 0.3], [0, 1.2, -11.3, 0.66], [0, 1.2, -12.5, 0.74], [0, 1.12, -13.6, 0.62], [0, 0.95, -14.6, 0.42], [0, 0.5, -15.6, 0.01]];
  const lower: Station[] = [[0, 0.35, -10.1, 0.3], [0, -0.45, -11.1, 0.62], [0, -0.85, -11.9, 0.68], [0, -1.3, -12.6, 0.52], [0, -1.68, -13.3, 0.32], [0, -1.9, -14.2, 0.01]];
  const beside: Station[] = [[0.3, 0.5, -10.3, 0.25], [0.95, 0.28, -11.2, 0.46], [1.18, 0.14, -11.95, 0.54], [1.45, 0.02, -12.6, 0.44], [1.66, -0.15, -13.2, 0.28], [1.55, -0.32, -14, 0.01]];
  const edged = (stations: Station[], size: number) => [...teeth(stations, [1, 0, -0.9], 7, size, [0.25, 0.85]), ...teeth(stations, [-1, 0, -0.9], 7, size, [0.25, 0.85])];
  return [
    [["tailclawc2"], "claw", grown(upper, { flat: 0.95, from: 0.1 })], ...all(["tailclawc2"], "claw", scales(upper, [0, 1, 0.1], 5)), ...all(["tailclawc2"], "spike", edged(upper, 0.62)),
    [["tailclawd2"], "claw", grown(lower, { flat: 1.05, up: [0, -1, 0], from: 0.2 })], ...all(["tailclawd2"], "claw", scales(lower, [0, -1, 0.3], 4)), ...all(["tailclawd2"], "spike", edged(lower, 0.5)),
    ...both([[["tailclawa2"], "claw", grown(beside, { flat: 0.7, up: [0.8, 0.5, 0], from: 0.25 })], ...all(["tailclawa2"], "spike", teeth(beside, [1, 0.3, -0.5], 6, 0.42, [0.2, 0.8]))]),
  ];
}

/* ---- her arms and legs ---- */

/** A claw with two fingers that look to each other. `back` is the side with the scales, `inner` the way from the large finger to the small one. */
function pincer(large: [Bone, Station[]], small: [Bone, Station[]], back: Point, inner: Point): Pieces {
  const outer = inner.map((value) => -value) as Point;
  return [
    [[large[0]], "claw", grown(large[1], { up: back, rows: 40, sides: 24, ripple: (angle, v) => 0.05 * Math.sin(angle * 3 + v * 14) * (1 - v) })], ...all([large[0]], "claw", scales(large[1], back, 5)),
    ...all([large[0]], "spike", [...teeth(large[1], inner, 11, 0.62, [0.42, 0.93]), ...teeth(large[1], [inner[0] + 0.4 * back[0], inner[1] + 0.4 * back[1], inner[2] + 0.4 * back[2]], 8, 0.42, [0.45, 0.85]), ...teeth(large[1], back, 4, 0.7, [0.12, 0.5])]),
    [[small[0]], "claw", grown(small[1], { up: back, rows: 30, from: 0.3 })], ...all([small[0]], "claw", scales(small[1], outer.map((value, axis) => -value + back[axis] * 0.6) as Point, 3, [0.05, 0.4])),
    ...all([small[0]], "spike", teeth(small[1], outer, 8, 0.5, [0.35, 0.92])),
  ];
}
function arms(hasGold: boolean): Pieces {
  const upper: Station[] = [[7.75, 6.65, 1.35, 0.95], [8.5, 6.85, 1.6, 1.42], [9.5, 6.85, 2.45, 1.62], [10.45, 7, 3.6, 1.46], [11.4, 7.15, 4.85, 1], [12.5, 6.85, 5.95, 0.6], [13.75, 6.05, 6.95, 0.01]];
  const upperSmall: Station[] = [[9.9, 5.95, 1.7, 0.5], [10.86, 5.82, 2.38, 0.74], [11.58, 5.8, 3, 0.82], [12.31, 5.65, 3.6, 0.7], [13, 5.5, 4.3, 0.42], [13.65, 5.45, 5.2, 0.01]];
  const front: Station[] = [[5.5, 4.5, 3.9, 0.8], [6.1, 4.35, 4.1, 1.2], [7.1, 3.98, 4.62, 1.42], [8.26, 3.5, 5.14, 1.25], [9.44, 2.96, 5.65, 0.84], [10.45, 2.5, 6.6, 0.52], [11.3, 2.15, 8, 0.01]];
  const frontSmall: Station[] = [[6.7, 4.4, 5.3, 0.45], [7.38, 4.4, 6, 0.64], [8.06, 4.15, 6.5, 0.72], [8.62, 3.95, 7.07, 0.6], [9.26, 3.72, 7.56, 0.36], [10.05, 3.28, 7.95, 0.01]];
  const shoulder = grown([[1.5, 5.5, 2.4, 0.5], [2.3, 5.8, 1.8, 0.95], [3.2, 6, 1.35, 0.8], [3.9, 6.2, 1, 0.05]], { from: 0, to: 0.4 });
  const elbow = [grown([[4.6, 4.3, 3.1, 0.5], [5.3, 4.55, 3.4, 0.98], [6.2, 4.85, 3.9, 0.92], [6.9, 5.1, 4.3, 0.06]], { from: 0, to: 0.5, up: [0.2, 1, -0.4] }), grown([[5, 4.6, 4.9, 0.3], [5.75, 5.1, 4.9, 0.72], [6.6, 5.1, 4.6, 0.5], [7.1, 5.3, 4.4, 0.04]], { from: 0.3, to: 0.85 })];
  return both([
    [["spine3", "armbl1", "armbl2", "armbl3"], "flesh", fleshed([[1.3, 4.9, 2.3, 0.95], [2.3, 4.95, 1.75, 0.85], [3.44, 5.5, 1.19, 0.68], [4.5, 6, 0.65, 0.56], [5.4, 6.34, 0.64, 0.72], [6.4, 6.6, 1.2, 0.72], [7.5, 6.7, 1.45, 0.95]])],
    [["spine3"], "plate", shoulder],
    ...pincer(["armblclaw1", upper], ["armblclaw2", upperSmall], [-0.1, 1, 0.1], [0, -1, -0.3]),
    /* the hand before the claw */
    [["armbl3"], "claw", grown([[7.2, 6.65, 1.4, 1], [8.1, 6.65, 1.3, 1.25], [9, 6.6, 1.5, 1.35], [9.7, 6.4, 1.9, 0.9]], { flat: 1, from: 0.05, to: 0.4 })],
    [["spine3", "armal1", "armal3"], "flesh", fleshed([[1.1, 3.5, 2.4, 0.95], [2.2, 3.69, 3.2, 0.85], [3.3, 3.6, 3.4, 0.74], [4.3, 3.55, 3.55, 0.62], [5.3, 3.85, 3.75, 0.85], [6, 4.2, 4.2, 0.8]])],
    ...all(["armal3"], "claw", elbow),
    ...pincer(["armalclaw1", front], ["armalclaw2", frontSmall], [0.25, 0.9, -0.3], [0, 0.35, 1]),
    ...(hasGold ? jewels() : []),
  ]);
}
/** A leg of flesh that ends as a long blade with a crown of petals at its upper end */
function leg(bones: Bone[], limb: Station[], blade: Station[], petals: number): Pieces {
  const tip = bones[bones.length - 1];
  const at = along(blade);
  const [top, below] = [at(0).place, at(0.42)];
  const down = below.place.clone().sub(top).normalize();
  const [side, front] = [new Vector3(0, 0, 1).cross(down).normalize(), new Vector3()];
  front.copy(down).cross(side);
  const crown = around(petals, (angle, index): BufferGeometry => {
    const out = side.clone().multiplyScalar(Math.cos(angle + 0.4)).addScaledVector(front, Math.sin(angle + 0.4));
    const { thick } = below;
    const point = (step: number, away: number) => at(0.42).place.addScaledVector(down, -step * thick).addScaledVector(out, away * thick).toArray() as Point;
    return husk([point(-0.6, 0.45), point(0.5, 0.72), point(1.5 + (index % 2) * 0.35, 1.02)], { width: [thick * 0.3, thick * 0.56, 0.02], height: [thick * 0.2, thick * 0.24, 0.02], up: out.toArray() as Point, rows: 10, sides: 12, from: 0.52, to: 0.05 });
  });
  return both([
    [bones, "flesh", fleshed(limb)], [[tip], "claw", grown(blade, { up: [1, 0, 0.3], flat: 0.85 })], ...all([tip], "claw", [...crown, ...scales(blade, [1, 0.2, 0], 3, [0.22, 0.62])]),
    ...all([tip], "spike", [...teeth(blade, [-1, -0.1, 0.25], 9, 0.5, [0.4, 0.93]), ...teeth(blade, [-0.8, -0.1, -0.7], 7, 0.4, [0.45, 0.88])]),
  ]);
}
const legs = (): Pieces => [
  ...leg(["spine3", "legal1", "legal2", "legal3"], [[0.4, 3.5, 2.3, 0.75], [0.76, 2.65, 3, 0.68], [1.1, 1.9, 3.45, 0.5], [1.4, 1.45, 3.75, 0.42], [1.75, 1.9, 4.5, 0.44], [1.95, 2.1, 5, 0.4]], [[2.3, 2.7, 4.75, 0.3], [2.05, 2.1, 5.07, 0.68], [1.84, 1.54, 5.4, 0.66], [1.6, 0.98, 5.77, 0.46], [1.24, 0.42, 6.1, 0.24], [0.8, -0.18, 6.25, 0.01]], 5),
  ...leg(["spine1", "legbl1", "legbl2"], [[0.4, 2.65, 1.04, 0.55], [1.3, 2.95, 0.95, 0.68], [2.05, 3.35, 0.82, 0.55], [2.75, 3.65, 0.73, 0.44], [3.5, 4.1, 0.65, 0.54], [4.4, 4.2, 0.6, 0.6]], [[4.05, 5.1, 0.85, 0.4], [4.77, 3.95, 0.6, 1.12], [5.45, 3, 0.35, 1.02], [6.1, 2.1, 0.02, 0.68], [6.7, 1.1, -0.26, 0.42], [7.15, -0.05, -0.68, 0.01]], 6),
  ...leg(["pelvis", "legcl1", "legcl2"], [[0.4, 2.7, 0, 0.45], [1.07, 2.87, -0.52, 0.7], [1.7, 3.28, -0.92, 0.55], [2.32, 3.56, -1.33, 0.42], [2.9, 4.05, -1.8, 0.56], [3.7, 4.2, -2.3, 0.6]], [[3.35, 5.2, -1.95, 0.4], [3.93, 4.07, -2.6, 1.05], [4.38, 3.18, -3.25, 1], [4.98, 2.27, -3.78, 0.68], [5.45, 1.26, -4.25, 0.42], [5.95, -0.02, -4.52, 0.01]], 6),
];

/* ---- gold ---- */

/** A curl of metal: it winds around its middle, in the plane of two directions */
function curl(middle: Point, [acrossX, acrossY, acrossZ]: Point, [upX, upY, upZ]: Point, radius: number, thick: number, turns = 1.4, start = 0): BufferGeometry {
  const points = Array.from({ length: 8 }, (_, step): Point => {
    const [angle, away] = [start + (step / 7) * turns * Math.PI * 2, radius * (1 - step / 8.4)];
    const [side, up] = [Math.cos(angle) * away, Math.sin(angle) * away];
    return [middle[0] + acrossX * side + upX * up, middle[1] + acrossY * side + upY * up, middle[2] + acrossZ * side + upZ * up];
  });
  return tube(points, [thick * 0.7, thick, thick * 0.9, thick * 0.9, thick * 1.3], 5);
}
/** A broad bracelet, and on it a broken chain that floats upward. Its last links are black. */
function jewels(): Pieces {
  const [x, y, z] = [7.3, 6.68, 1.47];
  const band = sheet(64, 8, (u, v) => {
    const angle = u * Math.PI * 2;
    const out = 1.3 + 0.16 * Math.sin(v * Math.PI) ** 0.5 + 0.05 * Math.sin(angle * 12);
    return [x + (v - 0.5) * (1.25 + 0.16 * Math.abs(Math.sin(angle * 6)) + 0.35 * bump(Math.sin(angle) - 1, 0, 0.3, 1)), y + Math.sin(angle) * out * 1.02, z + Math.cos(angle) * out];
  }, (u, v) => [u * 2, v * 0.5]);
  const rims = [-0.62, 0.62].map((side) => tube(around(16, (angle): Point => [x + side, y + Math.sin(angle) * 1.33, z + Math.cos(angle) * 1.33]).concat([[x + side, y, z + 1.33]]), [0.13, 0.13], 6));
  const curls = around(9, (angle, index) => curl([x + (index % 2 ? 0.28 : -0.28), y + Math.sin(angle) * 1.47, z + Math.cos(angle) * 1.47], [1, 0, 0], [0, Math.cos(angle), -Math.sin(angle)], 0.34, 0.075, 1.3, index));
  const holder = [tube([[x - 0.55, y + 1.2, z], [x - 0.5, y + 1.75, z], [x, y + 2.05, z], [x + 0.5, y + 1.75, z], [x + 0.55, y + 1.2, z]], [0.16, 0.12, 0.13, 0.12, 0.16], 7), curl([x - 0.6, y + 1.75, z], [1, 0, 0], [0, 1, 0], 0.25, 0.07), curl([x + 0.6, y + 1.75, z], [-1, 0, 0], [0, 1, 0], 0.25, 0.07)];
  const links = Array.from({ length: 5 }, (_, index): Pieces => {
    const low = 8.35 + index * 1.5;
    /* each one is turned by a quarter against the one before it */
    const put = (side: number, up: number): Point => (index % 2 ? [x + side, low + up, z] : [x, low + up, z + side]);
    const across: Point = index % 2 ? [1, 0, 0] : [0, 0, 1];
    const shapes = [
      tube([put(-0.05, 0), put(0.3, 0.25), put(0.28, 0.62), put(-0.18, 0.95), put(-0.3, 1.3), put(0, 1.62), put(0.16, 1.5)], [0.09, 0.13, 0.15, 0.12, 0.13, 0.11, 0.08], 7),
      curl(put(-0.18, 0.4), across, [0, 1, 0], 0.3, 0.085, 1.5, 0.6), curl(put(0.2, 1.2), across, [0, 1, 0], 0.2, 0.07, 1.3, 3.4), ball(0.16, 1).scale(1, 1.4, 1).translate(...put(0.03, 0.82)),
    ];
    return all(["chainl1"], index < 3 ? "gold" : "iron", shapes);
  });
  return [...all(["armbl3"], "gold", [band, ...rims, ...curls, ...holder]), ...links.flat()];
}

/* ---- her head ---- */

/** A shield that grows back over her head: from its lower to its upper end, how wide it is, how round, and how its upper edge goes */
interface Shield { from: [y: number, z: number]; to: [y: number, z: number]; half: (part: number) => number; round: number; rim: (side: number) => number; teeth: [count: number, size: number] }
const SHIELDS: Record<"kela" | "crab", [front: Shield, back: Shield]> = {
  kela: [
    { from: [3.35, 6.15], to: [8.45, 2.3], half: curve([[0, 0.95], [0.08, 1.75], [0.2, 2.65], [0.5, 4.05], [0.8, 4.5], [1, 4.45]]), round: 0.75, rim: (side) => 0.45 * bump(side - 0.95, 0, 0.3, 1) - 0.35 * bump(side - 0.38, 0, 0.3, 1) + 0.2 * bump(side, 0, 0.08, 1), teeth: [11, 0.75] },
    { from: [5.1, 4.1], to: [9.1, 0.4], half: curve([[0, 1.4], [0.3, 3.1], [0.55, 3.5], [0.8, 3], [1, 2.3]]), round: 0.5, rim: (side) => 0.35 * bump(side - 0.45, 0, 0.25, 1) - 1.5 * bump(side, 0, 0.26, 1) - 0.8 * smooth(0.6, 1, side), teeth: [8, 0.6] },
  ],
  crab: [
    { from: [3.35, 6.15], to: [8.1, 2.5], half: curve([[0, 0.9], [0.12, 2.1], [0.3, 3.4], [0.5, 3.95], [0.75, 3.75], [1, 2.9]]), round: 1.25, rim: (side) => 0.2 * bump(side - 0.75, 0, 0.3, 1) - 0.3 * bump(side - 0.3, 0, 0.15, 1), teeth: [5, 0.22] },
    { from: [4.9, 4.3], to: [9.2, 0.4], half: curve([[0, 1.9], [0.3, 3.7], [0.55, 4], [0.8, 3.3], [1, 2.2]]), round: 0.8, rim: (side) => 0.3 * bump(side - 0.5, 0, 0.25, 1) - 1.7 * bump(side, 0, 0.3, 1) - 0.5 * smooth(0.6, 1, side), teeth: [3, 0.12] },
  ],
};
/** On a shield: u is -1 at her right and 1 at her left side, v goes up, and the lift is away from it in meters */
function onShield({ from, to, half, round, rim, teeth: [count, size] }: Shield, u: number, v: number, lift = 0): Point {
  const side = Math.abs(u);
  const [up, back] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(up, back);
  /* jagged at its edges, each half with teeth of its own */
  const saw = (value: number) => { const part = value - Math.floor(value); return (part < 0.65 ? part / 0.65 : (1 - part) / 0.35) * (0.6 + 0.4 * Math.sin(Math.floor(value) * 2.3)); };
  const over = (rim(side) * v ** 2 + size * saw(side * count * 0.5 + 0.1) * v ** 9) / length;
  const pillow = round * Math.sin(Math.min(1, v * 1.1 + 0.08) * Math.PI) ** 0.7 * (1 - side ** 2.6) ** 0.6 - 0.3 * bump(side, 0, 0.1, 1) * v * round - 0.9 * side ** 3 * smooth(0, 0.5, v) + lift;
  const wide = half(v) + size * 0.5 * saw(v * count * 0.6) * side ** 12 * smooth(0.25, 0.5, v);
  return [u * wide, from[0] + up * (v + over) - (back / length) * pillow, from[1] + back * (v + over) + (up / length) * pillow];
}
function head(kind: "kela" | "crab"): Pieces {
  const random = createRandom(4);
  const [front, back] = SHIELDS[kind];
  const shield = (own: Shield): [BufferGeometry, BufferGeometry] => [sheet(100, 32, (u, v) => onShield(own, u * 2 - 1, v)), sheet(100, 12, (u, v) => onShield(own, u * 2 - 1, v, -0.3 * Math.min(1, (1 - v) * 6, (1 - Math.abs(u * 2 - 1)) * 8)))];
  const [[frontFace, frontHollow], [backFace, backHollow]] = [shield(front), shield(back)];
  const warts = kind === "crab" ? [] : Array.from({ length: 46 }, () => { const u = (random() > 0.5 ? 1 : -1) * mix(0.55, 0.97, random() ** 0.7); return thorn(onShield(front, u, mix(0.12, 0.9, random()), -0.04), [u * 0.9, 0.9, 0.4], 0.22 + random() * 0.22, 0.45); });
  /* bags of pearls as cheeks */
  const bag = along([[0.9, 2.95, 5.35, 0.32], [1.45, 3.25, 5.15, 0.46], [1.95, 3.7, 4.95, 0.44], [2.3, 4.2, 4.75, 0.25]]);
  const pearls = Array.from({ length: 110 }, (_, index) => { const { place, thick } = bag(random()); const out = new Vector3(random() * 2 - 1, random() * 2 - 1, random() * 1.6 - 0.5).normalize(); return ball(0.085 + ((index * 5) % 7) * 0.014, 1).translate(...(place.addScaledVector(out, thick).toArray() as Point)); });
  const mouth = Array.from({ length: 3 }, (_, index) => sheet(36, 5, (u, v) => {
    const side = u * 2 - 1;
    const wave = 0.09 * Math.sin(side * 15 + index) * v;
    return [side * (1.05 + 0.12 * v), 3.2 - index * 0.2 + wave - 0.25 * v - 0.12 * side * side, 6.35 - index * 0.12 - 1.1 * side * side + v * 0.32];
  }));
  return [
    [["head"], "shield", frontFace], [["head"], "hollow", frontHollow], [["neckplate"], "shield", backFace], [["neckplate"], "hollow", backHollow], ...all(["head"], "spike", warts),
    [["spine3", "head"], "flesh", fleshed([[0, 4.2, 3, 1.7], [0, 4, 4, 1.75], [0, 3.7, 4.9, 1.4], [0, 3.35, 5.7, 0.8]])],
    ...all(["head"], "pearl", mouth.slice(0, 2)), [["head"], "plate", mouth[2]], [["head"], "plate", husk([[0, 3.1, 4.6], [0, 2.85, 5.4], [0, 2.75, 6.1]], { width: [1.3, 1.2, 0.85], height: [0.35, 0.3, 0.06], rows: 10 })],
    ...both([...all(["head"], "pearl", pearls), [["head"], "pearl", tube([[0.72, 3.45, 5.7], [0.85, 3.4, 6.6], [1.1, 3.75, 7.35], [1.35, 4.5, 7.75]], [0.1, 0.075, 0.055, 0.015], 6)]]),
    ...(kind === "kela" ? ornament(front) : []),
  ];
}
/** The golden plaque on her brow, with a stone that shines blue */
function ornament(shield: Shield): Pieces {
  const on = (x: number, part: number, lift: number): Point => onShield(shield, x / shield.half(part), part, lift);
  const wide = curve([[0, 0.42], [0.14, 0.62], [0.36, 1.02], [0.52, 0.78], [0.66, 0.66], [0.84, 0.34], [1, 0.03]]);
  const leaf = sheet(40, 48, (u, v) => { const side = u * 2 - 1; const hole = bump(side * wide(v) * 3.2, v - 0.34, 1, 0.16); return on(side * wide(v) * (1 + 0.13 * Math.abs(Math.sin(v * 19))), -0.02 + v * 0.46, 0.05 + 0.2 * (1 - side ** 4) - 0.16 * hole); }, (u, v) => [u * 0.34, v * 0.5]);
  const scrolls: [x: number, part: number, size: number, turn: number][] = [[0.3, 0.02, 0.2, 2], [0.62, 0.08, 0.2, 0.5], [0.78, 0.16, 0.24, 4], [0.52, 0.155, 0.15, 1], [0.6, 0.235, 0.2, 5], [0.36, 0.265, 0.16, 2.5], [0.34, 0.325, 0.17, 4.5], [0.14, 0.375, 0.13, 1]];
  const length = Math.hypot(5.1, 3.85);
  const up: Point = [0, 5.1 / length, -3.85 / length];
  return [
    [["head"], "gold", leaf], ...both(all(["head"], "gold", scrolls.map(([x, part, size, turn]) => curl(on(x, part, 0.27), [1, 0, 0], up, size, 0.055, 1.3, turn)))),
    ...all(["head"], "gold", [-1, 1].map((side) => tube([on(side * 0.05, 0.05, 0.25), on(side * 0.27, 0.11, 0.3), on(side * 0.24, 0.2, 0.3), on(side * 0.02, 0.27, 0.27)], [0.05, 0.07, 0.07, 0.04], 6))),
    [["head"], "gem", pointTo(ball(1, 3).scale(0.2, 0.62, 0.14), up).translate(...on(0, 0.152, 0.27))],
  ];
}

/* ---- all of it ---- */

/** What she does with each skill, and how much faster than in her model she does it in the fight. The Tantrum is her two stomps in turn; which of its skills is which side is not known. */
const ACTS: Record<number, [clip: keyof typeof KELA_MOVES, rate: number]> = {
  79486: ["slam", 1], 79481: ["shout", 1], 79431: ["toss", 1], 79407: ["slash", 1], 79456: ["stompLeft", 1], 79494: ["stompRight", 1], 79452: ["stompLeft", 1.97], 79398: ["stompRight", 1.97],
  79425: ["ambush", 1.5], 79545: ["ambush", 1.5], 79507: ["ambush", 1.5], 79472: ["burrow", 1.48], 79462: ["stepLeft", 1], 79515: ["stepRight", 1],
};
function animal(kind: "kela" | "crab", dyes: Dyes) {
  const made = pictures(dyes);
  /* wet shells shine a bit at their edges */
  const wet = (picture: Parameters<typeof paintedWith>[0]) => (): MeshStandardMaterial => { const material = paintedWith(picture)(); addAura(material, dyes.shade, 0.12); return material; };
  return puppets<Bone, Surface>({
    height: 9.5, joints: KELA_JOINTS, clips: KELA_MOVES, acts: ACTS, gaits: [[0.25, "walk", 6.47]],
    surfaces: { claw: wet(made.claw), plate: wet(made.plate), body: paintedWith(made.body), shield: wet(made.shield), hollow: paintedWith(made.hollow), flesh: paintedWith(made.flesh), spike: paintedWith(made.spike), pearl: paintedWith(made.pearl), gold: paintedWith(gold), iron: paintedWith(iron), gem: () => glowing(0x2a9cff, 2.2) },
    pieces: () => [...trunk(), ...tailClaws(), ...arms(kind === "kela"), ...legs(), ...head(kind)],
  });
}
export const kela = animal("kela", KELA);
export const executorOfWaves = animal("crab", CRAB);
