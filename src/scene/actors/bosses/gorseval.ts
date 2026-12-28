/* Gorseval, after docs/bosses/real_pics/Gorseval 2.png: he leans on his long arms like an ape and carries his head low and far in front.
 * The ivory skull sweeps up into two tall lobes. His body is made of gray roots with cracks of blue light in them,
 * and dark tentacles and tails of vertebrae rise from his back. */
import { CatmullRomCurve3, Color, Vector3, type BufferGeometry } from "three";
import { ball, cone, surface, tinted, tube } from "../../figure/geometry.ts";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { glowing, painted, rough, smooth, veined } from "../creature.ts";
import { all, both, nodding, Sculpture, waving, type Moment, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { collect, jointed, type Pieces } from "./traced.ts";

/* All places are those in the whole body, and jointed() moves them to their joint. */
const HEAD: Point = [0, 1.74, 0.92];
const JAW: Point = [0, 1.6, 1.12];

type Surface = "hide" | "lit" | "tentacle" | "bone" | "vertebra" | "vein" | "gum" | "inside" | "tongue" | "tooth";
type Shapes = Pieces<Surface>;

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const limit = (value: number) => Math.min(1, Math.max(0, value));
/** From 0 to 1 between two values, with a soft start and end */
const rise = (from: number, to: number, value: number) => ((part) => part * part * (3 - 2 * part))(limit((value - from) / (to - from)));

/* ---- the roots of his body ---- */

const GRAIN = createSpaceNoise(31, 5, 2);
const PATCHES = createSpaceNoise(8, 4, 1);
const [CLEFT, SLATE, RIDGE, MUD, MOSS] = [0x070e22, 0x2c303a, 0x6d6967, 0x453730, 0x32402f].map((color) => new Color(color));

/** A limb like a twisted root: sinews run along it, with dark clefts between them. `depth` is how deep they are, as a part of its radius. */
function root(points: Point[], radii: number[], { depth = 0.46, sides = 22, twist = 0.35, shift = 0 } = {}): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const length = curve.getLength();
  const sinews = Math.max(3, Math.round(sides / 5));
  const rows = Math.min(70, Math.max(8, Math.round(length * 30)));
  const { normals, binormals } = curve.computeFrenetFrames(rows);
  const place = new Vector3();
  const color = new Color();
  return surface(sides, rows, (u, v) => {
    const row = Math.round(v * rows);
    const along = curve.getUtoTmapping(v, 0) * (radii.length - 1);
    const index = Math.min(radii.length - 2, Math.floor(along));
    const radius = mix(radii[index], radii[index + 1], along - index);
    const angle = (u === 1 ? 0 : u) * Math.PI * 2;
    const turn = angle + v * length * twist * 2;
    const wander = GRAIN(Math.cos(turn) * 0.15 + shift, Math.sin(turn) * 0.15 + shift * 0.7, v * length * 0.42 + shift);
    const knots = GRAIN(Math.cos(angle) * 0.2 + shift * 1.7, Math.sin(angle) * 0.2, v * length * 0.7 + shift * 0.3);
    /* 1 on the back of a sinew and 0 in a cleft */
    const height = limit(Math.abs(Math.cos((turn * sinews) / 2 + (wander - 0.5) * 6)) ** 0.75 * 0.95 + (knots - 0.5) * 0.9);
    const out = radius * (1 - depth * 0.5 + height * depth);
    curve.getPointAt(v, place);
    place.addScaledVector(normals[row], Math.cos(angle) * out).addScaledVector(binormals[row], Math.sin(angle) * out);
    const patch = PATCHES(place.x * 0.5 + 0.3, place.y * 0.45, place.z * 0.5);
    color.copy(CLEFT).lerp(SLATE, rise(0, 0.45, height)).lerp(RIDGE, rise(0.55, 1, height) * 0.7);
    color.lerp(MUD, rise(0.5, 0.68, patch) * 0.7 * height).lerp(MOSS, rise(0.5, 0.3, patch) * 0.55 * height);
    return [place.toArray() as Point, color];
  });
}
/** A spike of the same wood that bends from where it grows to its point */
const thorn = (from: Point, bend: Point, tip: Point, thick: number, shift = 0) => root([from, bend, tip], [thick, thick * 0.62, thick * 0.05], { sides: 9, depth: 0.3, shift });

/** Vertebrae behind each other, each with a small thorn on its upper side */
function vertebrae(points: Point[], from: number, to: number, count: number, thorns = 1): BufferGeometry[] {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const radii = Array.from({ length: count * 4 + 1 }, (_, index) => mix(from, to, index / (count * 4)) * [0.72, 1, 1.02, 0.94][index % 4]);
  const line = curve.getSpacedPoints(count).map((point) => point.toArray() as Point);
  const spikes = thorns === 0 ? [] : Array.from({ length: count - 2 }, (_, index) => {
    const part = (index + 1) / count;
    const [place, along] = [curve.getPointAt(part), curve.getTangentAt(part)];
    const size = mix(from, to, part);
    /* away from the middle of the bend, so that they stand on its outer side */
    const up = new Vector3(0, 1, -0.4).addScaledVector(along, -along.y + along.z * 0.4).normalize().addScaledVector(along, 0.45);
    const spike = pointTo(cone(size * 0.42, size * 1.5 * thorns, 5).translate(0, size * 1.3, 0), up.toArray() as Point);
    return spike.translate(place.x, place.y, place.z);
  });
  return [tube(line, radii, 9), ...spikes];
}

/** A dark smooth tentacle with long streaks of light on its upper side */
function tentacle(points: Point[], thick: number, shift: number): Shapes {
  const radii = points.map((_, index) => thick * (1 - (index / (points.length - 1)) ** 1.3 * 0.9));
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const streaks = [[0.08, 0.36], [0.42, 0.62], [0.68, 0.9]].map(([start, end], index) => {
    const line = Array.from({ length: 7 }, (_, step): Point => {
      const part = mix(start, end, step / 6);
      const [place, along] = [curve.getPointAt(part), curve.getTangentAt(part)];
      const side = new Vector3(0.7, 0.55, 0.5 + index * 0.2).addScaledVector(along, -along.dot(new Vector3(0.7, 0.55, 0.5 + index * 0.2))).normalize();
      return place.addScaledVector(side, thick * (1 - part ** 1.3 * 0.9) * (0.88 + Math.sin(step * 2.1 + shift * 9) * 0.05)).toArray() as Point;
    });
    return tube(line, [0.1, 0.24, 0.42, 0.3, 0.4, 0.2, 0.05].map((part) => part * thick * 0.5), 5);
  });
  return { tentacle: [root(points, radii, { depth: 0.2, sides: 14, twist: 0.25, shift })], vein: streaks };
}

/* ---- the skull ---- */

/** Lines from the upper lip over the skull to the rim of the crest: first the middle, last the side of the head. They are for its left half. */
const SKULL: Point[][] = [
  [[0, 1.63, 1.76], [0, 1.77, 1.84], [0, 1.96, 1.7], [0, 2.1, 1.46], [0, 2.23, 1.25], [0, 2.34, 1.14], [0, 2.43, 1.08]],
  [[0.08, 1.63, 1.74], [0.095, 1.77, 1.815], [0.095, 1.955, 1.675], [0.105, 2.115, 1.44], [0.115, 2.32, 1.24], [0.11, 2.54, 1.13], [0.1, 2.76, 1.05]],
  [[0.145, 1.63, 1.66], [0.172, 1.76, 1.71], [0.178, 1.935, 1.58], [0.195, 2.11, 1.38], [0.25, 2.36, 1.17], [0.285, 2.64, 1.04], [0.27, 2.9, 0.94]],
  [[0.185, 1.635, 1.5], [0.218, 1.76, 1.52], [0.225, 1.92, 1.37], [0.25, 2.07, 1.24], [0.36, 2.29, 1.06], [0.46, 2.53, 0.9], [0.48, 2.74, 0.78]],
  [[0.2, 1.65, 1.3], [0.235, 1.74, 1.3], [0.24, 1.86, 1.23], [0.28, 1.98, 1.11], [0.42, 2.13, 0.94], [0.56, 2.29, 0.78], [0.62, 2.43, 0.67]],
  [[0.2, 1.64, 1.16], [0.225, 1.69, 1.15], [0.235, 1.77, 1.09], [0.28, 1.86, 0.99], [0.42, 1.93, 0.84], [0.54, 1.99, 0.71], [0.6, 2.05, 0.62]],
];
const LINES = SKULL.map((line) => new CatmullRomCurve3(line.map((point) => new Vector3(...point))));

/** A place on the skull without its folds. u is 0 in the middle and 1 or -1 at a side, v goes from the lip to the rim. */
function onCurves(u: number, v: number): Vector3 {
  const across = LINES.map((line) => line.getPoint(limit(v)));
  /* the other side, so that the middle is round and has no edge */
  const row = [...across.slice(1).reverse().map(({ x, y, z }) => new Vector3(-x, y, z)), ...across];
  return new CatmullRomCurve3(row).getPoint((Math.max(-1, Math.min(1, u)) + 1) / 2);
}
function normalAt(u: number, v: number): Vector3 {
  const [left, right] = [onCurves(u - 0.015, v), onCurves(u + 0.015, v)];
  const [below, above] = [onCurves(u, Math.max(0, v - 0.015)), onCurves(u, Math.min(1, v + 0.015))];
  return right.sub(left).cross(above.sub(below)).normalize();
}

/** The furrows of the crest: where they are, from where to where they go, and how wide they are */
const FURROWS: [u: number, from: number, to: number, width: number][] = [
  [0, 0.7, 1.02, 0.05], [0.17, 0.62, 0.9, 0.02], [0.3, 0.5, 0.84, 0.026], [0.45, 0.44, 0.76, 0.018], [0.58, 0.46, 0.97, 0.042], [0.75, 0.5, 0.9, 0.02], [0.88, 0.42, 0.8, 0.024],
];
const FOLDS = createSpaceNoise(77, 6, 2);
const [IVORY, CREAM, STAIN, RUST, NIGHT, SOCKET] = [0xd9c9a0, 0xf0e4c4, 0x6d4c32, 0x4a2a18, 0x0b1440, 0x26130c].map((color) => new Color(color));

/** How deep a furrow is at a place, from 0 to 1 */
function furrowed(u: number, v: number): number {
  const bent = Math.abs(u) + Math.sin(v * 9) * 0.012;
  return Math.max(...FURROWS.map(([at, from, to, width]) => {
    const ends = Math.min(rise(from, from + 0.12, v), 1 - rise(to - 0.1, to, v));
    return ends * (1 - rise(width * 0.35, width * 1.25, Math.abs(bent - at)));
  }));
}
/** The hollow for the eye, from 0 to 1 */
const socketed = (u: number, v: number) => 1 - rise(0.45, 1, Math.hypot((Math.abs(u) - 0.8) / 0.12, (v - 0.29 + (Math.abs(u) - 0.8) * 0.5) / 0.09));
const nostrils: [u: number, v: number][] = [[0.09, 0.1], [0.05, 0.17], [0.16, 0.2], [0.13, 0.04]];

function onSkull(u: number, v: number, lift = 0): Vector3 {
  const crest = rise(0.35, 0.65, v);
  /* folds that run from the skull to the rim */
  const folds = Math.cos(Math.abs(u) * 34 + Math.sin(v * 7) * 0.7) * 0.012 * crest + (FOLDS(u * 0.9 + 1, v * 0.22, 0.3) - 0.5) * mix(0.018, 0.075, crest);
  const brow = rise(0.07, 0, Math.abs(v - 0.36 + (Math.abs(u) - 0.8) * 0.3)) * rise(0.5, 0.75, Math.abs(u)) * 0.028;
  return onCurves(u, v).addScaledVector(normalAt(u, v), folds + brow - furrowed(u, v) * 0.05 - socketed(u, v) * 0.07 + lift);
}

function skull(): Shapes {
  const color = new Color();
  const thickness = (u: number, v: number) => 0.03 + rise(0.4, 0.95, v) * 0.075 * (1 - Math.abs(u) * 0.45);
  /* the upper side goes around the rim and a bit back on the lower side */
  const [front, rim] = [54, 8];
  const outside = surface(104, front + rim, (column, row) => {
    const u = column * 2 - 1;
    const line = row * (front + rim);
    const around = Math.max(0, line - front) / rim;
    const v = Math.min(1, line / front);
    const place = onSkull(u, v);
    if (around > 0) {
      const thick = thickness(u, 1);
      const along = onCurves(u, 1).sub(onCurves(u, 0.96)).normalize();
      place.addScaledVector(along, Math.sin(around * Math.PI) * thick * 0.55).addScaledVector(normalAt(u, 1), -(1 - Math.cos(around * Math.PI)) * 0.5 * thick);
    }
    const [grain, spots] = [FOLDS(u * 1.7 + 2, v * 0.55, 0.7), FOLDS(u * 0.8 + 1, v * 1.5, 0.1)];
    const dark = furrowed(u, v);
    color.copy(IVORY).lerp(CREAM, rise(0.45, 0.65, spots) * 0.8);
    color.lerp(STAIN, rise(0.5, 0.62, grain) * rise(0.25, 0.55, v) * 0.9).lerp(STAIN, rise(0.5, 0.36, spots) * rise(0.62, 1, v) * 0.6);
    color.lerp(RUST, rise(0.86, 1, v + (spots - 0.5) * 0.16) * (0.45 + around * 0.4) * rise(0.1, 0.65, Math.abs(u) + around * 0.2));
    color.lerp(RUST, rise(0, 0.35, dark) * 0.75).lerp(NIGHT, rise(0.35, 0.8, dark));
    color.lerp(SOCKET, rise(0.15, 0.7, socketed(u, v))).lerp(STAIN, rise(0.05, 0, v) * 0.7);
    for (const [at, high] of nostrils) color.lerp(SOCKET, 1 - rise(0.012, 0.026, Math.hypot((Math.abs(u) - at) * 0.9, v - high)));
    return [place.toArray() as Point, color];
  });
  /* the lower side of the crest, violet and with ribs like the gills of a mushroom */
  const [flesh, shade] = [new Color(0x6a3550), new Color(0x1c1238)];
  const inside = surface(104, 24, (column, row) => {
    const u = column * 2 - 1;
    const v = mix(0.02, 1, row);
    const rib = Math.abs(Math.sin(Math.abs(u) * 40));
    const place = onCurves(u, v).addScaledVector(normalAt(u, v), -thickness(u, v) - rib * 0.022 * rise(0.2, 0.5, v) - socketed(u, v) * 0.09);
    color.copy(shade).lerp(flesh, rib * 0.8);
    return [place.toArray() as Point, color];
  });

  /** Light in a furrow, or a thin vein that winds over the folds */
  const vein = (places: [u: number, v: number][], thick: number, lift = 0.004) => {
    const line = new CatmullRomCurve3(places.map(([u, v]) => new Vector3(u, v, 0))).getPoints(places.length * 5);
    const count = line.length - 1;
    return tube(line.map(({ x, y }, index) => onSkull(x + Math.sin(index * 1.9) * 0.006, y, lift).toArray() as Point), line.map((_, index) => thick * (0.25 + Math.sin((index / count) * Math.PI) * 0.75)), 5);
  };
  const veins = both((side) => {
    const on = (...places: [number, number][]) => places.map(([u, v]): [number, number] => [u * side, v]);
    return [
      vein(on([0.44, 0.3], [0.5, 0.45], [0.55, 0.6], [0.585, 0.78], [0.59, 0.95]), 0.011), vein(on([0.55, 0.58], [0.6, 0.7], [0.57, 0.86]), 0.007),
      vein(on([0.33, 0.36], [0.4, 0.5], [0.42, 0.64], [0.4, 0.8], [0.42, 0.92]), 0.006), vein(on([0.42, 0.66], [0.47, 0.76], [0.48, 0.86]), 0.004),
      vein(on([0.56, 0.5], [0.67, 0.6], [0.75, 0.74], [0.77, 0.9]), 0.007), vein(on([0.7, 0.64], [0.82, 0.74], [0.88, 0.86]), 0.005), vein(on([0.74, 0.72], [0.7, 0.82], [0.7, 0.92]), 0.004),
      vein(on([0.17, 0.5], [0.175, 0.64], [0.17, 0.78], [0.18, 0.88]), 0.006), vein(on([0.04, 0.6], [0.05, 0.76], [0.03, 0.9]), 0.007), vein(on([0.24, 0.4], [0.29, 0.56], [0.3, 0.72], [0.29, 0.82]), 0.006),
    ];
  }).flat();

  /* the hooked bone below the eye */
  const ivory = (geometry: BufferGeometry) => tinted(geometry, (_, y) => [y, [[1.6, 0x8a6a48], [1.74, 0xe4d6b0]]]);
  const cheeks = both((side) => [
    tube([[side * 0.215, 1.69, 1.36], [side * 0.27, 1.7, 1.24], [side * 0.29, 1.77, 1.11], [side * 0.3, 1.86, 0.98]], [0.02, 0.042, 0.045, 0.02], 9),
    tube([[side * 0.28, 1.745, 1.13], [side * 0.315, 1.69, 1.07], [side * 0.305, 1.61, 1.09], [side * 0.29, 1.6, 1.15]], [0.045, 0.042, 0.03, 0.006], 9),
    tube([[side * 0.29, 1.76, 1.06], [side * 0.325, 1.72, 0.98], [side * 0.32, 1.65, 0.96]], [0.035, 0.028, 0.005], 7),
  ]).flat().map(ivory);

  const lip = (u: number, down: number, back: number) => onCurves(u, 0).add(new Vector3(-u * back * 0.6, -down, -back)).toArray() as Point;
  const row = Array.from({ length: 19 }, (_, index) => (index / 18) * 1.84 - 0.92);
  const teeth = Array.from({ length: 23 }, (_, index) => (index / 22) * 1.7 - 0.85).map((u, index) => {
    const [x, y, z] = lip(u, 0.07, 0.035);
    const long = 0.085 + ((index * 2) % 3) * 0.022;
    return pointTo(cone(0.023, long, 6), [u * 0.12, -1, 0.1]).translate(x, y, z);
  });
  return {
    bone: [outside, ...cheeks], inside: [inside], vein: veins, tooth: teeth,
    gum: [tube(row.map((u) => lip(u, 0.012, 0.03)), row.map((_, index) => 0.026 + (index % 2) * 0.005), 8), tube(row.map((u) => lip(u, 0.0, 0.1)), row.map(() => 0.05), 8)],
  };
}

/** The lower jaw hangs wide open, with flesh between it and the skull */
function jaw(): Shapes {
  const edge = (part: number, rise = 0): Point => {
    const [side, front] = [Math.sin(part * Math.PI * 0.5), Math.cos(part * Math.PI * 0.5)];
    return [side * 0.17, mix(1.59, 1.26, front ** 0.75) + rise, mix(1.08, 1.56, front ** 0.8)];
  };
  const parts = Array.from({ length: 15 }, (_, index) => (index / 14) * 2 - 1);
  const teeth = Array.from({ length: 13 }, (_, index) => (index / 12) * 1.5 - 0.75).map((part, index) => {
    const [x, y, z] = edge(part, 0.075);
    return pointTo(cone(0.018, 0.1 + ((index * 2) % 3) * 0.02, 6), [part * 0.1, 1, 0.45]).translate(x, y, z);
  });
  /* frills behind the corner of the mouth, and strands that hold the jaw */
  const frills = both((side) => [
    tube([[side * 0.17, 1.62, 1.16], [side * 0.27, 1.6, 1.04], [side * 0.34, 1.62, 0.92], [side * 0.37, 1.55, 0.84]], [0.06, 0.055, 0.035, 0.005], 11),
    tube([[side * 0.18, 1.6, 1.12], [side * 0.29, 1.52, 1.0], [side * 0.35, 1.42, 0.92], [side * 0.33, 1.32, 0.92]], [0.055, 0.045, 0.03, 0.005], 11),
    tube([[side * 0.17, 1.55, 1.14], [side * 0.25, 1.44, 1.06], [side * 0.27, 1.32, 1.04], [side * 0.22, 1.24, 1.08]], [0.05, 0.036, 0.024, 0.005], 11),
    ...[0, 1, 2, 3].map((index) => tube([[side * (0.18 - index * 0.008), 1.66, 1.2 + index * 0.045], [side * 0.2, 1.57 - index * 0.02, 1.17 + index * 0.05], [side * (0.165 - index * 0.01), 1.5 - index * 0.045, 1.2 + index * 0.05]], [0.022, 0.012, 0.022], 6)),
  ]).flat();
  return {
    hide: [root(parts.map((part) => edge(part, -0.045)), parts.map((part) => 0.05 + (1 - Math.abs(part)) * 0.035), { sides: 12, shift: 0.4 }), root([[0, 1.55, 0.98], [0, 1.38, 1.16], [0, 1.22, 1.36]], [0.15, 0.13, 0.05], { sides: 14, shift: 0.7 }),
      ...both((side) => [thorn([side * 0.06, 1.23, 1.4], [side * 0.07, 1.14, 1.37], [side * 0.05, 1.08, 1.31], 0.035), thorn([side * 0.13, 1.36, 1.26], [side * 0.18, 1.25, 1.17], [side * 0.17, 1.17, 1.08], 0.04)]).flat()],
    gum: [tube(parts.map((part) => edge(part, 0.015)), parts.map(() => 0.036), 8), ball(0.12, 2).scale(1, 0.7, 1.5).rotateX(0.75).translate(0, 1.42, 1.24), ...frills],
    tooth: teeth,
  };
}

/* ---- how he moves ---- */

/** Ghastly Rampage. While his defiance bar is up, he stamps on the ground. */
const RAMPAGE = 31834;
/** For each leg, in a second */
const STAMPS = 1.5;

/** 1 while he stamps, with a soft start and end */
function rampaging({ pose }: Moment): number {
  const { action } = pose;
  return action?.skill === RAMPAGE ? Math.max(0, Math.min(1, action.progress * 8, (1 - action.progress) * 8)) : 0;
}

/** How high a limb is, from 0 on the ground to 1. It rises slowly and slams down. `phase` says which half of the beat it has. */
function stamp(moment: Moment, phase: number): number {
  const beat = (moment.time * STAMPS + phase) % 1;
  const height = beat < 0.7 ? Math.sin((beat / 0.7) * (Math.PI / 2)) : beat < 0.85 ? 1 - ((beat - 0.7) / 0.15) ** 2 : 0;
  return height * rampaging(moment);
}

/* A leg and the arm across from it go together. */
const stampingLeg = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0 : 0.5);
  part.position.y = height * 0.25;
  part.rotation.x -= height * 0.4;
};
/** Instead of the strike of a skill */
const stampingArm = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0.5 : 0);
  if (rampaging(moment) === 0) return;
  part.rotation.x = -height * 0.5;
  part.rotation.z += side * height * 0.2;
};
/** He leans on all four, so a hand or foot is only lifted off the ground while he walks, and is back on it when he stands. */
const walking = (phase: number, reach: number, strikes = 0): Motion => (part, { stride, strike, pose }) => {
  part.rotation.x = -Math.max(0, Math.sin((stride + phase) * Math.PI)) * reach * Math.min(1, pose.speed) - strike * strikes;
  part.rotation.z = 0;
};
/** The body drops a bit each time that a foot lands, and otherwise breathes. */
const shaking: Motion = (part, moment) => {
  const sinceLanding = ((moment.time * STAMPS + 0.15) % 0.5) / 0.5;
  part.position.y = -0.08 * Math.max(0, 1 - sinceLanding * 3) * rampaging(moment) + Math.sin(moment.time * 1.4) * 0.012;
};

/* ---- the whole body ---- */

function arm(side: 1 | -1): Shapes {
  const at = (x: number, y: number, z: number): Point => [x * side, y, z];
  const shift = side > 0 ? 0.13 : 0.57;
  const wrist = at(1, 0.24, 0.98);
  /* the knuckles are high, and the claws reach the ground */
  const fingers = [-0.75, -0.2, 0.4, 1.05].map((turn, index) => {
    const [x, z] = [Math.sin(turn), Math.cos(turn)];
    const reach = [0.92, 1.08, 1.02, 0.86][index];
    const on = (away: number, y: number): Point => at(1.0 + x * away * reach, y, 1.02 + z * away * reach);
    return root([on(0, 0.17), on(0.17, 0.2), on(0.32, 0.17), on(0.43, 0.075), on(0.5, 0.0)], [0.085, 0.078, 0.066, 0.05, 0.008], { sides: 12, depth: 0.3, shift: shift + index * 0.21 });
  });
  const thumb = root([at(0.96, 0.2, 0.96), at(0.82, 0.17, 0.92), at(0.72, 0.1, 0.98), at(0.68, 0.0, 1.05)], [0.08, 0.06, 0.045, 0.008], { sides: 11, depth: 0.3, shift });
  return {
    hide: [
      root([at(0.2, 1.6, 0.26), at(0.5, 1.64, 0.2), at(0.8, 1.52, 0.12), at(1.04, 1.3, 0.12), at(1.12, 1.16, 0.18)], [0.26, 0.27, 0.21, 0.17, 0.14], { sides: 30, shift }),
      thorn(at(0.55, 1.78, 0.12), at(0.6, 1.94, 0.06), at(0.58, 2.02, -0.02), 0.09, 0.3), thorn(at(0.42, 1.8, 0.1), at(0.42, 1.94, 0), at(0.36, 2.04, -0.08), 0.08, 0.6),
      thorn(at(1.02, 1.36, 0.06), at(1.02, 1.6, -0.06), at(0.96, 1.72, -0.1), 0.075, 0.2),
      thorn(at(1.12, 1.18, 0.1), at(1.28, 1.16, -0.1), at(1.36, 1.0, -0.2), 0.085, 0.8), thorn(at(1.16, 0.98, 0.24), at(1.3, 1.0, 0.16), at(1.36, 1.1, 0.12), 0.06, 0.5),
      thorn(at(0.96, 0.92, 0.32), at(0.86, 0.94, 0.42), at(0.8, 1.06, 0.46), 0.06, 0.1),
    ],
    lit: [
      root([at(1.0, 1.36, 0.1), at(1.13, 1.18, 0.14), at(1.14, 0.94, 0.32), at(1.09, 0.6, 0.62), at(1.02, 0.34, 0.88), wrist], [0.13, 0.19, 0.225, 0.17, 0.125, 0.115], { sides: 36, twist: 0.2, shift: shift + 0.3 }),
      /* the long prong at the elbow, and a shorter one at the wrist */
      root([at(1.13, 1.12, 0.14), at(1.24, 1.42, 0.04), at(1.27, 1.7, 0.0), at(1.23, 1.94, -0.02)], [0.13, 0.09, 0.062, 0.02], { sides: 13, depth: 0.3, shift }),
      root([at(1.08, 0.24, 0.92), at(1.24, 0.46, 0.82), at(1.28, 0.68, 0.82), at(1.24, 0.8, 0.9)], [0.085, 0.06, 0.045, 0.015], { sides: 11, depth: 0.3, shift }),
      root([at(1, 0.26, 0.96), at(1, 0.14, 1.06), at(1, 0.08, 1.14)], [0.125, 0.13, 0.08], { sides: 16, shift }), ...fingers, thumb,
    ],
    vertebra: vertebrae([at(1.12, 0.8, 0.36), at(1.26, 0.64, 0.18), at(1.38, 0.5, 0.06), at(1.42, 0.34, 0.02)], 0.058, 0.012, 13, 0),
    vein: [[[1.13, 1.05, 0.47], [1.19, 0.92, 0.52], [1.13, 0.78, 0.66]], [[1.2, 0.74, 0.62], [1.14, 0.6, 0.77], [1.12, 0.48, 0.86]], [[0.98, 0.66, 0.7], [0.96, 0.52, 0.82], [0.94, 0.4, 0.92]]].map((line, index) =>
      tube(line.map(([x, y, z]) => at(x, y, z)), [0.006, 0.034 - index * 0.004, 0.006], 6)),
  };
}

function leg(side: 1 | -1): Shapes {
  const at = (x: number, y: number, z: number): Point => [x * side, y, z];
  const shift = side > 0 ? 0.74 : 0.21;
  const toes = [-0.8, -0.25, 0.3, 0.9].map((turn, index) => {
    const on = (away: number, y: number): Point => at(0.47 + Math.sin(turn) * away, y, -0.42 + Math.cos(turn) * away);
    return root([on(0, 0.12), on(0.13, 0.11), on(0.25, 0.06), on(0.34, 0)], [0.08, 0.064, 0.05, 0.008], { sides: 11, depth: 0.3, shift: shift + index * 0.17 });
  });
  return {
    hide: [
      /* the thigh leads to the front, the shin back to a high heel */
      root([at(0.12, 1.06, -0.36), at(0.3, 0.94, -0.22), at(0.4, 0.72, -0.02), at(0.42, 0.5, 0.08)], [0.2, 0.215, 0.165, 0.12], { sides: 26, shift }),
      root([at(0.42, 0.54, 0.09), at(0.43, 0.46, 0.02), at(0.44, 0.46, -0.28), at(0.45, 0.5, -0.56)], [0.1, 0.125, 0.105, 0.1], { sides: 20, shift: shift + 0.2 }),
      thorn(at(0.45, 0.5, -0.54), at(0.46, 0.58, -0.7), at(0.46, 0.7, -0.78), 0.075), thorn(at(0.42, 0.6, 0.08), at(0.46, 0.66, 0.2), at(0.46, 0.78, 0.24), 0.05),
    ],
    lit: [root([at(0.45, 0.53, -0.58), at(0.46, 0.4, -0.58), at(0.47, 0.22, -0.5), at(0.47, 0.08, -0.4)], [0.1, 0.1, 0.09, 0.115], { sides: 18, shift: shift + 0.4 }), ...toes, root([at(0.47, 0.13, -0.48), at(0.47, 0.06, -0.62), at(0.47, 0, -0.72)], [0.07, 0.05, 0.008], { sides: 10, shift })],
  };
}

function trunk(): Shapes {
  const random = createRandom(12);
  /* the ribs grow out of the spine and end at the knots in the middle of the chest */
  const ribs = both((side) => [0, 1, 2, 3, 4].map((index) => {
    const [y, z, wide] = [1.5 - index * 0.105, 0.6 - index * 0.12, 0.44 - Math.abs(index - 1) * 0.035];
    return root([[side * 0.05, y - 0.1, z + 0.02], [side * wide * 0.65, y - 0.09, z - 0.07], [side * wide, y + 0.04, z - 0.3], [side * wide * 0.7, y + 0.2, z - 0.5]], [0.04, 0.06, 0.056, 0.03], { sides: 11, shift: index * 0.19 + (side > 0 ? 0 : 0.5) });
  })).flat();
  const knots = [0, 1, 2, 3, 4].map((index) => root([[0.06 * (index % 2 ? 1 : -1), 1.47 - index * 0.105, 0.62 - index * 0.12], [0, 1.42 - index * 0.105, 0.66 - index * 0.125], [0.05 * (index % 2 ? -1 : 1), 1.37 - index * 0.105, 0.6 - index * 0.12]], [0.05, 0.085, 0.045], { sides: 11, shift: index * 0.31 }));
  /* cords from the shoulders over the chest to the neck */
  const cords = both((side) => [0, 1, 2].map((index) => root([[side * (0.44 - index * 0.06), 1.74 - index * 0.13, 0.3], [side * (0.3 - index * 0.03), 1.6 - index * 0.09, 0.56], [side * 0.15, 1.56 - index * 0.04, 0.74], [side * (0.1 + index * 0.03), 1.6 + index * 0.04, 0.96]], [0.07, 0.075, 0.06, 0.035], { sides: 11, shift: index * 0.23 + (side > 0 ? 0.1 : 0.6) }))).flat();
  /* a mane of spikes on the neck and the back */
  const mane = Array.from({ length: 34 }, (_, index) => {
    const part = index / 33;
    const angle = (random() - 0.5) * 2.3;
    const [y, z, away] = [mix(1.78, 1.5, part ** 1.6), mix(0.86, -0.22, part), mix(0.17, 0.27, Math.sin(part * Math.PI))];
    const long = 0.13 + random() * 0.13;
    const on = (distance: number, back: number): Point => [Math.sin(angle) * distance, y + Math.cos(angle) * distance, z - back];
    return thorn(on(away * 0.8, 0), on(away + long * 0.6, long * 0.35), on(away + long, long * 0.95), 0.05 + random() * 0.025, random());
  });
  const spine = Array.from({ length: 7 }, (_, index) => thorn([0, 1.34 - index * 0.05, -0.3 - index * 0.05], [0, 1.44 - index * 0.055, -0.42 - index * 0.05], [0, 1.48 - index * 0.06, -0.52 - index * 0.05], 0.045, index * 0.13));
  return {
    hide: [
      root([[0, 1.02, -0.56], [0, 1.06, -0.36], [0, 1.14, -0.14], [0, 1.34, 0.12], [0, 1.52, 0.36], [0, 1.64, 0.6]], [0.12, 0.23, 0.2, 0.36, 0.4, 0.2], { sides: 40, depth: 0.32 }),
      root([[0, 1.52, 0.4], [0, 1.64, 0.68], [0, 1.72, 0.94], [0, 1.74, 1.12]], [0.32, 0.24, 0.19, 0.13], { sides: 28, shift: 0.35 }),
      ...ribs, ...knots, ...cords, ...mane, ...spine,
    ],
    vein: [ball(0.075, 2).scale(1.2, 0.6, 0.5).translate(0.2, 1.52, 0.55), ball(0.05, 2).scale(1.1, 0.7, 0.5).translate(-0.2, 1.52, 0.55)],
  };
}

export function gorseval(scale: number): Sculpture {
  const light = 0x0a78ff;
  const surfaces = {
    hide: veined(light, 0.5, { roughness: 0.62, metalness: 0.12 }, { contrast: 0.7, grain: [1.4, 0.5, 1.4] }),
    lit: veined(light, 0.95, { roughness: 0.58, metalness: 0.12 }, { contrast: 0.7, grain: [1.4, 0.5, 1.4] }),
    tentacle: veined(light, 0.3, { roughness: 0.4, metalness: 0.2 }, { contrast: 0.5, grain: [1, 0.5, 1] }),
    bone: painted({ roughness: 0.6 }, { contrast: 0.45, depth: 0.6, grain: [2, 0.7, 1] }),
    vertebra: rough(0x77736a, { roughness: 0.7 }, { contrast: 0.8 }),
    vein: glowing(0x0f84ff, 1.7),
    gum: smooth(0x4c1522, { roughness: 0.45 }),
    inside: painted({ roughness: 0.5 }, { contrast: 0.5 }),
    tongue: smooth(0x5e1a26, { roughness: 0.45 }),
    tooth: smooth(0x6e5136, { roughness: 0.4 }),
  };
  const limb = jointed(surfaces);
  const swaying = (joint: Point, speed: number, phase: number, axis: "x" | "z", pieces: Shapes) => limb(joint, waving(axis, 0.055, speed, phase), pieces);
  const tail = (points: Point[], from: number, to: number, count: number): Shapes => ({ vertebra: vertebrae(points, from, to, count) });
  /* the tentacles of one side, and the same ones a bit different on the other */
  const tentacles = both((side) => {
    const at = (x: number, y: number, z: number): Point => [x * side, y * (side > 0 ? 1 : 0.98), z + (side > 0 ? 0 : -0.08)];
    return [
      swaying(at(0.3, 1.62, 0.02), 0.8, side, "z", tentacle([at(0.28, 1.56, 0.06), at(0.38, 1.84, -0.12), at(0.56, 2.12, -0.3), at(0.62, 2.36, -0.56), at(0.72, 2.54, -0.7)], 0.095, side > 0 ? 0.1 : 0.4)),
      swaying(at(0.12, 1.66, -0.06), 0.65, side * 2, "x", tentacle([at(0.1, 1.64, 0), at(0.2, 1.8, -0.26), at(0.38, 2.12, -0.5), at(0.64, 2.02, -0.8), at(0.82, 1.62, -0.92), at(0.96, 1.34, -1.12), at(1.22, 1.12, -1.36)], 0.105, side > 0 ? 0.7 : 0.2)),
      swaying(at(0.2, 1.34, -0.2), 0.9, side * 3, "z", tentacle([at(0.16, 1.32, -0.16), at(0.36, 1.46, -0.5), at(0.6, 1.44, -0.82), at(0.72, 1.62, -1.12)], 0.08, side > 0 ? 0.35 : 0.9)),
      swaying(at(0.2, 0.98, -0.46), 0.75, side * 4, "x", collect(tentacle([at(0.18, 0.98, -0.4), at(0.4, 1.0, -0.76), at(0.62, 1.04, -1.02), at(0.76, 0.86, -1.18)], 0.07, 0.5),
        { vertebra: vertebrae([at(0.72, 0.93, -1.13), at(0.8, 0.74, -1.22), at(0.78, 0.5, -1.2), at(0.7, 0.34, -1.08)], 0.045, 0.01, 14, 0) })),
    ];
  }).flat();

  const tongue = tube([[0, 1.46, 1.14], [0, 1.45, 1.4], [0.02, 1.38, 1.6], [0.045, 1.22, 1.69], [0.03, 1.07, 1.68], [0.01, 0.98, 1.72]], [0.05, 0.058, 0.05, 0.038, 0.024, 0.005], 10).scale(1.15, 1, 1);
  const head = limb(HEAD, nodding(0.24), skull());
  head.limbs = [limb(JAW, (part, { time, strike }) => { part.rotation.x = Math.sin(time * 1.4) * 0.03 + strike * 0.18; }, jaw(), HEAD), limb([0, 1.45, 1.35], waving("z", 0.07, 1.7), { tongue: [tongue] }, HEAD)];

  return new Sculpture({
    height: 2.9,
    motion: shaking,
    limbs: [
      limb([0, 0, 0], undefined, trunk()), head,
      ...both((side) => limb([side * 0.42, 1.6, 0.22], all(walking(side > 0 ? 1 : 0, 0.35, side > 0 ? 0.5 : 0.38), stampingArm(side)), arm(side))),
      ...both((side) => limb([side * 0.2, 0.98, -0.32], all(walking(side > 0 ? 0 : 1, 0.3), stampingLeg(side)), leg(side))),
      ...tentacles,
      swaying([0, 1.7, -0.02], 0.6, 0.5, "z", tail([[0, 1.6, 0.04], [0, 1.98, -0.18], [0.02, 2.32, -0.5], [0.06, 2.42, -0.92], [0.12, 2.18, -1.3], [0.18, 1.94, -1.6], [0.26, 1.88, -2.0]], 0.085, 0.014, 40)),
      swaying([-0.16, 1.7, 0.06], 0.7, 2.5, "z", tail([[-0.14, 1.62, 0.1], [-0.24, 2.04, -0.02], [-0.36, 2.26, -0.26], [-0.44, 2.06, -0.52], [-0.5, 1.76, -0.66], [-0.62, 1.58, -0.92]], 0.066, 0.012, 32)),
      swaying([0, 0.98, -0.56], 0.55, 1.4, "x", tail([[0, 1.02, -0.52], [0, 0.72, -0.8], [0.04, 0.34, -1.04], [0.14, 0.12, -1.4], [0.3, 0.13, -1.82], [0.5, 0.26, -2.24]], 0.105, 0.014, 40)),
    ],
  }, scale);
}
