/* Gorseval, after pictures of the fight and measures of the game, but a bit shorter and smaller than there: he crouches on his long arms, with his elbows far out and his hips low,
 * and carries his head in front of his chest. The skull is a fan of petals with a deep notch, and tongues hang out of a mouth without a lower jaw.
 * His body is a tangle of dark roots with blue light between them. On his back they are only a net, and the light of the souls is behind it.
 * The tentacles on his back and arms end in vertebrae. */
import { CatmullRomCurve3, Color, Vector3, type BufferGeometry } from "three";
import { createRandom, createSpaceNoise } from "../../arena/random.ts";
import { Clay, type Skin } from "../../figure/clay.ts";
import { ball, cone, mirror, surface, tinted, tube } from "../../figure/geometry.ts";
import { addAura, burning, glowing, painted, rough, shineWhereBright, smooth, veined } from "../creature.ts";
import { all, both, nodding, Sculpture, waving, type Moment, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";
import { jointed, type Pieces } from "./traced.ts";

/** An inch of the game at the scale 3.4. He is a bit smaller on purpose. */
const INCH = 1 / 134;
/** How far his middle is in front of his feet */
const MIDDLE = 160;
/** From inches to the left, above the ground and in front of his feet. All places are those in the whole body, and jointed() moves them to their joint. */
const at = (x: number, y: number, z: number): Point => [x * INCH, y * INCH, (z - MIDDLE) * INCH];
const inches = (...values: number[]) => values.map((value) => value * INCH);
/** The same for a whole shape that is built in inches */
const placed = (shape: BufferGeometry) => shape.translate(0, 0, -MIDDLE).scale(INCH, INCH, INCH);
/** His trunk is only this long, compared to the places below. What grows from it keeps its shape and moves along with it. */
const SHORT = 0.85;
const shorter = (z: number) => MIDDLE + (z - MIDDLE) * SHORT;
/** The origin of a limb that grows from this place of the trunk */
const grownAt = (z: number): Point => [0, 0, (z - shorter(z)) * INCH];

const NECK = at(0, 232, 362);
const SHOULDER: Point = [80, 250, 196];
const ELBOW: Point = [246, 262, 86];
const WRIST: Point = [268, 60, 206];

type Surface = "hide" | "bone" | "vein" | "vertebra" | "gum" | "tongue" | "tooth" | "souls";
type Shapes = Pieces<Surface>;

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const limit = (value: number) => Math.min(1, Math.max(0, value));
/** From 0 to 1 between two values, with a soft start and end */
const rise = (from: number, to: number, value: number) => ((part) => part * part * (3 - 2 * part))(limit((value - from) / (to - from)));
const between = (from: Point, to: Point, part: number, [x, y, z]: Point = [0, 0, 0]): Point => [mix(from[0], to[0], part) + x, mix(from[1], to[1], part) + y, mix(from[2], to[2], part) + z];
/** A value from a list at places with the same distance, by the part of its length */
const along = (values: number[], part: number) => {
  const place = limit(part) * (values.length - 1);
  const from = Math.min(values.length - 2, Math.floor(place));
  return mix(values[from], values[from + 1], place - from);
};

/* ---- the roots of his body ---- */

const GRAIN = createSpaceNoise(31, 5, 2);
const PATCHES = createSpaceNoise(8, 4, 1);
const [CLEFT, BARK, RIDGE, PLUM, PALE] = [0x050508, 0x3a3437, 0x8a7f79, 0x33272f, 0xa79c90].map((color) => new Color(color));
/** Brighter than white, so that it shines */
const LIGHT = new Color(0.04, 0.62, 2.1);

/** Bark that is dark between the roots and worn on them. The light deep in it is a number from 0 to 1 for each place. */
const bark = (lightAt: (x: number, y: number, z: number) => number) => ({ x, y, z, up, hollow }: Skin, color: Color) => {
  const patch = PATCHES(x / 210 + 0.3, y / 260, z / 210);
  const grain = GRAIN(x / 90, y / 190, z / 90);
  const height = limit(1 - hollow + (grain - 0.5) * 0.5);
  color.copy(CLEFT).lerp(BARK, rise(0.1, 0.52, height)).lerp(RIDGE, rise(0.5, 0.9, height) * 0.8);
  color.lerp(PLUM, rise(0.5, 0.64, patch) * 0.6).lerp(PALE, rise(0.62, 0.95, height) * rise(0.5, 0.36, patch) * 0.6);
  color.multiplyScalar(0.86 + up * 0.14);
  const region = GRAIN(x / 130 + 0.4, y / 170 + 0.2, z / 130);
  const light = rise(0.5, 0.72, hollow + (grain - 0.5) * 0.3) * rise(0.62, 0.72, region + lightAt(x, y, z) * 0.32);
  color.lerp(LIGHT, light);
};

/** Roots that wind around each other along a line. The radius is that of all of them together. */
function bundle(clay: Clay, points: Point[], radii: number[], { strands = 9, twist = 0.8, thick = 0.25, shift = 0 } = {}): void {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const rows = Math.max(4, Math.round(curve.getLength() / 13));
  const { normals, binormals } = curve.computeFrenetFrames(rows);
  const middles = Array.from({ length: rows + 1 }, (_, row) => curve.getPointAt(row / rows));
  const wide = middles.map((_, row) => along(radii, curve.getUtoTmapping(row / rows, 0)));
  clay.strand(middles.map((place) => place.toArray() as Point), wide.map((radius) => radius * 0.7), 1);
  for (let strand = 0; strand < strands; strand++) {
    const own = strand * 0.37 + shift;
    const places = middles.map((place, row): Point => {
      const down = row / rows;
      const angle = ((strand + down * twist) / strands + shift) * Math.PI * 2 + down * twist * 2 + (GRAIN(own, down * 0.9, shift) - 0.5) * 2;
      const out = wide[row] * (0.84 + (GRAIN(own + 0.5, down * 1.3 + shift, 0.3) - 0.5) * 0.5);
      return place.clone().addScaledVector(normals[row], Math.cos(angle) * out).addScaledVector(binormals[row], Math.sin(angle) * out).toArray() as Point;
    });
    /* a thick one next to a thin one */
    const ownThick = thick * [1.25, 0.75, 1.05, 0.62][strand % 4];
    clay.strand(places, wide.map((radius, row) => radius * ownThick * (0.6 + GRAIN(own + 0.2, (row / rows) * 1.6, shift + 0.6) * 0.8)), 1);
  }
}

/** A single root, for what is too thin for the others */
function root(points: Point[], radii: number[], { sides = 12, shift = 0 } = {}): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const length = curve.getLength();
  const rows = Math.min(60, Math.max(7, Math.round(length * 22)));
  const { normals, binormals } = curve.computeFrenetFrames(rows);
  const place = new Vector3();
  const color = new Color();
  return surface(sides, rows, (u, v) => {
    const row = Math.round(v * rows);
    const radius = along(radii, curve.getUtoTmapping(v, 0));
    const angle = (u === 1 ? 0 : u) * Math.PI * 2;
    const height = limit(Math.abs(Math.cos(angle * 1.5 + v * length * 0.6 + (GRAIN(shift, v * length * 0.5, 0.4) - 0.5) * 5)) * 0.7 + (GRAIN(Math.cos(angle) * 0.2 + shift, Math.sin(angle) * 0.2, v * length * 0.9) - 0.3) * 0.8);
    curve.getPointAt(v, place);
    const out = radius * (0.84 + height * 0.26);
    place.addScaledVector(normals[row], Math.cos(angle) * out).addScaledVector(binormals[row], Math.sin(angle) * out);
    color.copy(CLEFT).lerp(BARK, rise(0, 0.5, height)).lerp(RIDGE, rise(0.5, 1, height) * 0.75);
    return [place.toArray() as Point, color];
  });
}

/* ---- the tentacles ---- */

/** Vertebrae behind each other, with a thorn on the back and a short one on each side */
function vertebrae(points: Point[], from: number, to: number): BufferGeometry[] {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const count = Math.round(curve.getLength() / ((from + to) * 0.42));
  const line = curve.getSpacedPoints(count * 3).map((point) => point.toArray() as Point);
  const radii = line.map((_, index) => mix(from, to, (index / (count * 3)) ** 1.15) * [0.62, 1.05, 0.98][index % 3]);
  const spikes = Array.from({ length: count - 2 }, (_, index) => {
    const part = (index + 0.6) / count;
    const [place, ahead] = [curve.getPointAt(part), curve.getTangentAt(part)];
    const size = mix(from, to, part ** 1.15);
    /* on the outer side of the bend */
    const up = new Vector3(0, 1, -0.4).addScaledVector(ahead, -ahead.y + ahead.z * 0.4).normalize();
    const side = new Vector3().crossVectors(up, ahead);
    return [[up, 1.7], [side, 0.9], [side.clone().negate(), 0.9]].map(([away, long]) => {
      const lean = (away as Vector3).clone().addScaledVector(ahead, 0.5);
      const reach = size * (long as number);
      return pointTo(cone(size * 0.4, reach, 4).translate(0, size * 0.7 + reach * 0.4, 0), lean.toArray() as Point).translate(place.x, place.y, place.z);
    });
  }).flat();
  return [tube(line, radii, 7), ...spikes];
}

/** A dark root that ends in vertebrae. The share is that of the root. */
function tentacle(points: Point[], thick: number, shift: number, share = 0.5): Shapes {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const piece = (from: number, to: number) => Array.from({ length: 7 }, (_, index) => curve.getPointAt(mix(from, to, index / 6)).toArray() as Point);
  const radius = thick * INCH;
  return {
    hide: [root(piece(0, share + 0.03), [1.5, 1.1, 1, 0.92, 0.88, 0.84, 0.5].map((part) => part * radius), { shift })],
    vertebra: vertebrae(piece(share, 1), radius * 0.8, radius * 0.16),
  };
}

/* ---- the skull ---- */

/** Lines from the snout to the rim of the crest, from its middle to its side. They are for his left half. */
const RIBS: Point[][] = [
  [[6, 262, 466], [8, 288, 441], [10, 316, 421], [15, 344, 413], [20, 368, 411], [17, 390, 414]],
  [[14, 260, 463], [23, 288, 436], [31, 320, 414], [37, 352, 405], [40, 382, 405], [39, 406, 412]],
  [[20, 257, 459], [35, 285, 430], [48, 316, 406], [58, 346, 393], [65, 370, 389], [67, 388, 394]],
  [[27, 254, 451], [46, 280, 420], [62, 306, 396], [74, 332, 381], [80, 352, 374], [80, 366, 374]],
  [[32, 251, 444], [56, 273, 408], [76, 295, 382], [90, 315, 367], [97, 332, 360], [97, 342, 360]],
  [[36, 248, 438], [61, 266, 401], [83, 278, 376], [98, 288, 361], [105, 298, 354], [106, 304, 354]],
  [[37, 245, 434], [60, 260, 398], [82, 264, 376], [98, 265, 361], [103, 262, 356], [104, 262, 355]],
];
/** Each petal: between which of these lines it is, and how far it goes up at its inner side, in its middle and at its outer side */
const PETALS: [from: number, to: number, heights: number[]][] = [[0, 1.95, [0.9, 1, 1.02, 0.98, 0.86]], [2.72, 3.95, [1, 0.96, 0.88, 0.8]], [4.55, 6, [0.96, 0.98, 1]]];
const LINES = RIBS.map((line) => new CatmullRomCurve3(line.map((point) => new Vector3(...point))));
/** A place in the crest: on or between those lines, and how far up. It can be in front of the bone. */
const onCrest = (line: number, up: number, ahead = 0): Point => {
  const { x, y, z } = new CatmullRomCurve3(LINES.map((rib) => rib.getPoint(up))).getPoint(line / (RIBS.length - 1));
  return [x + ahead * line * 0.1, y, z + ahead];
};
/** Thin lines of light that run up the furrows: on which line of the crest they are, from where to where, and how thick */
const VEINS: [line: number, from: number, to: number, thick: number][] = [[0.42, 0.16, 0.72, 1.1], [1.12, 0.12, 0.9, 1.5], [1.62, 0.2, 0.7, 0.9], [3.3, 0.2, 0.8, 1.2], [5.1, 0.3, 0.86, 1]];
const veinLine = ([line, from, to]: (typeof VEINS)[number], ahead: number) => Array.from({ length: 15 }, (_, step) => {
  const up = mix(from, to, step / 14);
  return onCrest(line + Math.sin(up * 19 + line * 5) * 0.07, up, ahead);
});
/** Where light comes out between the petals */
const SLITS: [points: Point[], radii: number[]][] = [
  [[[72, 362, 386], [66, 338, 396], [55, 311, 410], [41, 285, 432], [30, 268, 450]], [7, 6.6, 5.6, 3.8, 1]],
  [[[98, 308, 366], [84, 294, 382], [66, 278, 404], [48, 264, 430]], [5.4, 4.6, 3.4, 1]],
];
const HOLES: [x: number, y: number, radius: number][] = [
  [21, 317, 4.4], [13, 298, 2.8], [23, 342, 3.4], [31, 364, 3.6], [25, 382, 2.8], [37, 333, 3], [31, 304, 2.6], [47, 356, 3.2], [45, 378, 2.8], [50, 332, 2.6], [73, 326, 2.6], [84, 308, 2.4],
];
const [IVORY, CREAM, HORN, STAIN, DUSK] = [0xbcae91, 0xd6c8a6, 0x8f816b, 0x483c2e, 0x0f0b0a].map((color) => new Color(color));
const FOLDS = createSpaceNoise(77, 6, 2);

const nearTo = (lines: Point[][]) => {
  const places = lines.flatMap((line) => new CatmullRomCurve3(line.map((point) => new Vector3(...point))).getPoints(24));
  return (x: number, y: number, z: number) => Math.sqrt(places.reduce((least, place) => Math.min(least, (place.x - x) ** 2 + (place.y - y) ** 2 + (place.z - z) ** 2), Infinity));
};

function skull(): BufferGeometry {
  const clay = new Clay(2.5, 0.9);
  /* many thin ribs next to each other are a petal with a grain */
  const petals = PETALS.flatMap(([from, to, heights], petal): [points: Point[], radii: number[]][] => {
    const count = Math.round((to - from) * 6);
    const lines = Array.from({ length: count + 1 }, (_, index): [points: Point[], radii: number[]] => {
      const [line, part] = [mix(from, to, index / count), index / count];
      const grain = FOLDS(line * 0.31, petal * 0.3, 0.2) - 0.5;
      const top = along(heights, part) + grain * 0.09;
      const edge = Math.min(1, Math.min(part, 1 - part) * 5);
      const points = Array.from({ length: 9 }, (_, step): Point => {
        const up = (step / 8) * top;
        const [x, y, z] = onCrest(line, up);
        /* the edges bend back, and the ribs do not lie on one height */
        const back = (1 - edge) * 3 + Math.sin(line * 9 + up * 3) * 2.6 * rise(0.15, 0.5, up);
        return [x, y, z - back];
      });
      return [points, points.map((_, step) => mix(9.5, 6.8, step / 8) * mix(0.72, 1, edge) * (1 + grain * 0.5))];
    });
    /* the rim goes along their ends */
    const rim = lines.filter((_, index) => index % 2 === 0).map(([points]) => points[8]);
    return [...lines, [rim, rim.map(() => 6.2)]];
  });
  /* the round snout, and the bone above it that leads up to the notch */
  clay.strand([[0, 254, 436], [0, 249, 458], [0, 244, 470], [0, 236, 474]], [28, 31, 31.5, 27]).strand([[0, 264, 454], [0, 290, 430], [0, 314, 413], [0, 328, 407]], [20, 13, 9.5, 6.5]);
  /* small bumps in the middle of the snout */
  for (const [y, z] of [[258, 499], [247, 502], [236, 501]]) clay.ball([0, y, z], 2.6);
  for (const side of [1, -1]) {
    const on = ([x, y, z]: Point): Point => [x * side, y, z];
    for (const [points, radii] of petals) clay.strand(points.map(on), radii, 1);
    /* the arch above the hollow of the eye, and the cheek with the corner of the mouth below it */
    clay.strand(([[30, 238, 452], [38, 250, 440], [54, 260, 414], [72, 262, 392], [98, 264, 360]] as Point[]).map(on), [9, 8, 7.5, 7, 6]);
    clay.strand(([[24, 228, 462], [36, 226, 446], [47, 225, 432], [57, 220, 420], [62, 211, 412], [60, 204, 408]] as Point[]).map(on), [14, 11, 9.5, 8, 6.5, 3.5]);
    clay.strand(([[46, 228, 430], [60, 232, 414], [70, 226, 402]] as Point[]).map(on), [7, 5, 2]);
    clay.cut(([[40, 238, 462], [52, 243, 440], [66, 243, 420], [84, 238, 404]] as Point[]).map(on), [5, 10, 13, 14]);
    for (const [points, radii] of SLITS) clay.cut(points.map(on), radii, 5);
    for (const vein of VEINS) clay.cut(veinLine(vein, 10.5).map(on), [1, 3, 3.6, 3.6, 3.4, 3, 1].flatMap((radius) => [radius, radius]).concat(0.6), 1);
    for (const [x, y, radius] of HOLES) clay.dent(on([x, y, 520]), [0, 0, -1], radius, radius * 1.5);
    clay.dent(on([10, 226, 540]), [0, 0, -1], 2.4, 2.6).dent(on([15, 238, 540]), [0, 0, -1], 2, 2);
  }
  const toSlit = nearTo(SLITS.map(([points]) => points));
  const toVein = nearTo(VEINS.map((vein) => veinLine(vein, 8)));
  const toSocket = nearTo([[[44, 240, 456], [58, 244, 434], [74, 243, 412]]]);
  return placed(clay.build(({ x, y, z, up, hollow }, color) => {
    /* streaks that run away from the snout */
    const [turn, away] = [Math.atan2(y - 238, Math.abs(x) + 4), Math.hypot(x, y - 238)];
    const [grain, spots] = [FOLDS(turn * 1.1 + 0.5, away / 480, 0.3), FOLDS(x / 150 + 0.2, y / 150 + 0.4, z / 150)];
    const snout = 1 - rise(26, 74, Math.hypot(x * 0.8, y - 242, (z - 474) * 0.9));
    const rim = rise(330, 400, y + Math.abs(x) * 0.45);
    /* what faces to the back is in the shade of the crest */
    const behind = rise(408, 384, z + Math.max(0, y - 300) * 0.16 + Math.abs(x) * 0.42 - 18);
    color.copy(HORN).lerp(IVORY, rise(0.35, 0.65, spots) * 0.55 + 0.2).lerp(CREAM, snout);
    color.lerp(STAIN, rise(0.5, 0.6, grain) * (1 - snout) * 0.55).lerp(STAIN, rim * 0.2 + behind * 0.4);
    color.lerp(STAIN, rise(0.2, 0.42, hollow) * 0.85).lerp(DUSK, rise(0.4, 0.7, hollow)).multiplyScalar(0.9 + up * 0.1);
    /* below, where the flesh of the mouth begins */
    color.lerp(DUSK, rise(222, 208, y) * rise(60, 40, Math.abs(x)) * 0.55);
    color.lerp(DUSK, (1 - rise(2.5, 6.5, toVein(Math.abs(x), y, z))) * 0.85).lerp(DUSK, (1 - rise(9, 19, toSocket(Math.abs(x), y, z))) * 0.9);
    const slit = 1 - rise(3, 10, toSlit(Math.abs(x), y, z));
    color.lerp(DUSK, slit * 0.9).lerp(LIGHT, slit * rise(0.55, 0.85, hollow));
  }));
}

const veins = () => both((side) => VEINS.map((vein) => {
  const line = veinLine(vein, 7.6).map(([x, y, z]) => at(x * side, y, z));
  return tube(line, line.map((_, index) => vein[3] * INCH * (0.25 + Math.sin((index / 14) * Math.PI) * 0.75)), 5);
})).flat();

/** Along the lips, from the middle to a corner of the mouth */
const LIP: Point[] = [[0, 214, 488], [12, 214, 485], [22, 217, 474], [30, 222, 459], [39, 222, 445], [48, 217, 432], [56, 209, 420], [58, 205, 406]];

function mouth(): Shapes {
  const clay = new Clay(2.8, 1.4);
  clay.strand([[0, 220, 484], [0, 218, 458], [0, 214, 426], [0, 210, 392], [0, 212, 360]], [9, 13, 16, 18, 16]);
  for (const side of [1, -1]) {
    const on = ([x, y, z]: Point): Point => [x * side, y, z];
    clay.strand(LIP.map(on), [3.6, 3.6, 4, 4.4, 4.4, 4, 3.8, 3]);
    clay.strand(([[16, 219, 470], [28, 219, 446], [40, 213, 426], [44, 207, 400], [34, 208, 372]] as Point[]).map(on), [10, 12, 12, 12, 12]);
    /* folds of flesh behind the corners, and strings between them */
    for (let fold = 0; fold < 4; fold++) clay.strand(([[56 - fold * 3, 204 + fold * 2, 412 - fold * 10], [50 - fold * 3, 192 - fold, 404 - fold * 12], [30 - fold * 2, 190, 392 - fold * 10]] as Point[]).map(on), [3.6, 3, 4]);
  }
  const [flesh, dark, light] = [0x34182a, 0x0b050a, 0x5a2f47].map((color) => new Color(color));
  const gum = placed(clay.build(({ hollow, up, y }, color) => void color.copy(flesh).lerp(light, rise(0.35, 0.1, hollow) * 0.6 * rise(222, 206, y)).lerp(dark, Math.max(rise(0.35, 0.75, hollow), rise(-0.75, -1, up) * 0.35))));

  const line = new CatmullRomCurve3(LIP.map((point) => new Vector3(...point)));
  const teeth = both((side) => Array.from({ length: 13 }, (_, index) => {
    const part = 0.02 + (index / 12) * 0.95;
    const place = line.getPointAt(part);
    const long = (index % 3 === 1 ? 17 : 12) * (part > 0.4 && part < 0.55 ? 0.6 : 1);
    const lean = part * 5;
    return tube([at(side * place.x, place.y - 2, place.z), at(side * (place.x + lean * 0.4), place.y - 2 - long * 0.55, place.z + 1), at(side * (place.x + lean * 0.2), place.y - 2 - long, place.z - 2.5)], inches(3.1, 2.2, 0.25), 6);
  })).flat();
  /* a second row further back */
  const inner = both((side) => Array.from({ length: 6 }, (_, index) => pointTo(cone(2 * INCH, 9 * INCH, 5), [side * 0.25, -1, 0.1]).translate(...at(side * (26 + index * 2.4), 203 + (index % 2), 446 - index * 9)))).flat();
  return { gum: [gum], tooth: [...teeth, ...inner] };
}

/** Where the tongues hang out of his mouth: how wide they are, and the way that they go */
const TONGUES: [wide: number, ...points: Point[]][] = [
  [15, [0, 212, 446], [1, 200, 470], [3, 174, 480], [5, 144, 474], [9, 114, 458]],
  [11.5, [-19, 212, 432], [-23, 198, 454], [-29, 174, 460], [-33, 150, 452], [-31, 130, 440]],
  [11, [20, 212, 430], [24, 198, 450], [28, 177, 454], [28, 156, 444], [23, 138, 432]],
  [9, [-10, 210, 404], [-13, 192, 416], [-17, 168, 416], [-15, 146, 404]],
  [9, [12, 210, 400], [16, 190, 412], [18, 164, 410], [14, 144, 398]],
];
/** Broad and flat, with a groove down its middle */
const tongue = ([wide, ...points]: (typeof TONGUES)[number]): Shapes => {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...at(...point))));
  const [root, flesh, tip] = [0x32182a, 0x85495f, 0xb07884].map((color) => new Color(color));
  const color = new Color();
  return {
    tongue: [surface(16, 22, (u, v) => {
      const angle = (u === 1 ? 0 : u) * Math.PI * 2;
      const size = wide * INCH * along([0.8, 1, 1.05, 1.05, 0.96, 0.72, 0.1], v);
      const ahead = curve.getTangentAt(v);
      const side = new Vector3(1, 0, 0).addScaledVector(ahead, -ahead.x).normalize();
      const front = new Vector3().crossVectors(ahead, side).multiplyScalar(-1);
      const groove = Math.max(0, Math.sin(angle)) ** 8 * 0.3;
      const place = curve.getPointAt(v).addScaledVector(side, Math.cos(angle) * size).addScaledVector(front, -(Math.sin(angle) * 0.52 - groove) * size);
      color.copy(root).lerp(flesh, rise(0.05, 0.4, v)).lerp(tip, rise(0.55, 1, v) * 0.7).lerp(root, groove * 2.2);
      return [place.toArray() as Point, color];
    })],
  };
};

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

/** Spectral Impact. He rears up on his legs and slams both arms down. */
const IMPACT = 31875;
/** When the blow lands, in seconds since the cast started, as in the logs */
const LANDS = 1.2;
/** How far he rears up, as an angle. Much higher, and the tentacles on his back go through the floor. */
const REAR = 0.5;
/** How far his arms swing up in front of him, on top of the rearing. It has to be seen from a camera right next to him. */
const RAISE = 1.7;
/** How far his trunk drops as the blow lands. Much further, and the roots below him go through the floor. */
const DROP = 0.2;
/** How far his arms are lifted halfway up and down, or their elbows and tentacles go through the floor there */
const LIFT = 0.5;
/** When the arms start to come down. A short fall looks hard. */
const FALLS = LANDS - 0.22;

/** The seconds since the cast started, and a share that goes to 0 before the cast ends, so that one that ends early leaves no jump */
function impact({ pose: { action } }: Moment): [since: number, share: number] {
  if (action?.skill !== IMPACT || !action.since) return [0, 0];
  const left = action.since / action.progress - action.since;
  return [action.since, rise(0, 0.2, left)];
}

/** How high he has reared up, from 0 to 1 */
function reared(moment: Moment): number {
  const [since, share] = impact(moment);
  return share * (since < FALLS ? rise(0, FALLS - 0.15, since) : 1 - rise(0, 1, limit((since - FALLS) / (LANDS - FALLS)) ** 2));
}

/** 1 as the blow lands, and back to 0 as he gets up again */
function landed(moment: Moment): number {
  const [since, share] = impact(moment);
  return share * rise(LANDS, LANDS + 0.08, since) * (1 - rise(LANDS, 2 * LANDS, since));
}

/** Wicked Swipe. He draws his left arm back and sweeps it across in front of him. Which arm it is, is a guess. */
const SWIPE = 31396;
/** When the blow lands, in seconds since the cast started, as in the logs */
const SWEPT = 1;
const SWIPE_LIFT = 0.35;

/** How far the arm is off the ground, and how far it has swung from behind to in front */
function swiping({ pose: { action } }: Moment): [lifted: number, swung: number] {
  if (action?.skill !== SWIPE || !action.since) return [0, 0];
  const { since } = action;
  return [rise(0, 0.5, since) * (1 - rise(SWEPT + 0.3, SWEPT + 0.9, since)), rise(SWEPT - 0.25, SWEPT + 0.1, since)];
}

/* A leg and the arm across from it go together. */
const stampingLeg = (side: 1 | -1): Motion => (part, moment) => {
  const height = stamp(moment, side > 0 ? 0 : 0.5);
  /* only the trunk drops as the blow lands, not his feet and hands */
  part.position.y = height * 0.25 + landed(moment) * DROP;
  /* his feet stay on the ground while the rest of him rears up around his hips */
  part.rotation.x += reared(moment) * REAR - height * 0.4;
};
/** Instead of the strike of a skill */
const stampingArm = (side: 1 | -1): Motion => (part, moment) => {
  const raised = reared(moment);
  part.position.y = landed(moment) * DROP + raised * (1 - raised) * LIFT;
  if (moment.pose.action?.skill === IMPACT) {
    part.rotation.x = -raised * RAISE;
    part.rotation.z = side * raised * 0.3;
    return;
  }
  const [lifted, swung] = side > 0 ? swiping(moment) : [0, 0];
  /* walking sets the angle to the front, and none of the motions the one to the side */
  part.rotation.y = side * lifted * (0.7 - 1.7 * swung);
  if (lifted > 0) {
    part.rotation.x = -lifted * 0.55;
    part.rotation.z += side * lifted * 0.35;
    /* the elbow is behind the shoulder, and would else go through the floor */
    part.position.y = lifted * SWIPE_LIFT;
    return;
  }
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
  part.position.y = -0.08 * Math.max(0, 1 - sinceLanding * 3) * rampaging(moment) + Math.sin(moment.time * 1.4) * 0.012 - landed(moment) * DROP;
  /* around his hips, which are this high and this far behind the middle */
  const angle = reared(moment) * REAR;
  const [high, behind] = inches(124, -18 - MIDDLE);
  part.rotation.x -= angle;
  part.position.y += high * (1 - Math.cos(angle)) - behind * Math.sin(angle);
  part.position.z = high * Math.sin(angle) + behind * (1 - Math.cos(angle));
};

/* ---- the whole body ---- */

/** Short roots that stand off his limbs, and are broken at their end */
const stub = (clay: Clay, points: Point[], thick: number) => clay.strand(points, points.map((_, index) => thick * (1 - (index / (points.length - 1)) * 0.42)));

/** His left arm, without the tentacles that trail behind it */
function arm(): BufferGeometry {
  const clay = new Clay(3.8, 0.8);
  /* the upper arm is rather smooth, with a few roots along it */
  bundle(clay, [[40, 226, 214], SHOULDER, between(SHOULDER, ELBOW, 0.3, [0, 7, 0]), between(SHOULDER, ELBOW, 0.65, [0, 9, 0]), ELBOW, between(SHOULDER, ELBOW, 1.08, [0, -10, 0])], [34, 40, 30, 28, 34, 24], { strands: 8, twist: 0.5, thick: 0.24, shift: 0.13 });
  bundle(clay, [between(SHOULDER, ELBOW, 0.92, [0, 10, 0]), [262, 214, 104], [272, 158, 138], [272, 106, 172], WRIST, [272, 40, 226]], [29, 38, 36, 30, 25, 25], { strands: 11, twist: 0.9, thick: 0.27, shift: 0.41 });
  /* roots that bridge the bend of the elbow */
  for (const [out, thick] of [[-8, 9], [10, 11], [24, 8]]) clay.strand([[186 + out, 246, 122], [220 + out, 232, 112], [246 + out, 196, 118], [256 + out, 150, 142]], [thick * 0.6, thick, thick, thick * 0.5]);
  /* three fingers with high knuckles, and a thumb */
  [[-0.72, 0.92], [0, 1.08], [0.66, 1], [-1.75, 0.66]].forEach(([turn, reach], index) => {
    const place = (away: number, y: number): Point => [270 + Math.sin(turn) * away * reach, y, 226 + Math.cos(turn) * away * reach];
    bundle(clay, [place(2, 34), place(34, 44), place(68, 40), place(96, 20), place(116, 4)], [18, 17, 14.5, 11, 4.5], { strands: 6, twist: 0.3, thick: 0.34, shift: index * 0.23 });
  });
  stub(clay, [[248, 284, 78], [262, 314, 62], [264, 350, 58]], 13);
  stub(clay, [[222, 284, 98], [206, 318, 82], [204, 342, 70]], 11);
  stub(clay, [[112, 278, 172], [104, 312, 146], [108, 342, 134]], 12);
  stub(clay, [[284, 226, 104], [314, 230, 88], [334, 248, 80]], 11);
  stub(clay, [[286, 96, 172], [308, 108, 154], [314, 138, 148]], 10);
  stub(clay, [[164, 246, 142], [160, 216, 150], [148, 190, 158]], 10);
  stub(clay, [[252, 140, 140], [228, 132, 122], [216, 112, 116]], 9);
  /* most of the light is in the hand and the elbow */
  return placed(clay.build(bark((x, y) => rise(180, 40, y) * 0.75 + rise(200, 250, x) * rise(200, 260, y) * 0.55)));
}

/** Those that trail behind an arm, each with its joint */
const armTentacles = (side: 1 | -1): [joint: Point, pieces: Shapes][] => {
  const on = (x: number, y: number, z: number): Point => at(x * side, y * (side > 0 ? 1 : 0.97), z);
  return [
    [on(236, 268, 74), tentacle([on(232, 270, 82), on(214, 268, 20), on(196, 236, -36), on(190, 184, -72), on(196, 132, -84), on(204, 90, -72)], 14, 0.2 + side * 0.1)],
    [on(284, 176, 122), tentacle([on(280, 176, 128), on(318, 196, 88), on(350, 180, 58), on(364, 136, 48), on(362, 92, 54)], 12, 0.6 + side * 0.1, 0.42)],
  ];
};

function leg(): BufferGeometry {
  const clay = new Clay(3.5, 0.8);
  /* the thigh leads far out to the knee, the shin back to a high heel */
  bundle(clay, [[14, 124, -26], [36, 122, -8], [60, 106, 18], [84, 86, 38]], [30, 31, 27, 19], { strands: 10, thick: 0.25, shift: 0.7 });
  bundle(clay, [[86, 92, 40], [80, 66, 16], [70, 44, -14], [66, 28, -22], [66, 20, 0], [67, 15, 20]], [19, 18, 15, 16, 17, 16], { strands: 7, thick: 0.32, shift: 0.2 });
  [-1, -0.6, -0.22, 0.16, 0.54, 0.95].forEach((turn, index) => {
    const reach = [0.84, 1, 1.1, 1.12, 1, 0.8][index];
    const place = (away: number, y: number, bend = 0): Point => [67 + Math.sin(turn + bend) * away * reach, y, 12 + Math.cos(turn + bend) * away * reach];
    clay.strand([place(0, 20), place(24, 19), place(46, 12, 0.05), place(66, 5, index % 2 ? 0.14 : -0.12)], [9, 9.5, 8, 4.5]).strand([place(26, 16), place(48, 9, -0.16), place(60, 4, -0.24)], [6, 5.5, 3]);
  });
  clay.strand([[66, 24, -24], [64, 12, -44], [62, 5, -58]], [11, 8, 4]);
  stub(clay, [[88, 92, 46], [104, 106, 52], [108, 124, 48]], 8);
  return placed(clay.build(bark((_, y) => rise(80, 10, y) * 0.7)));
}

/** The net on his back: the middle of the ball below it, and how large that is to each side */
const CAGE = { middle: [0, 244, 214] as Point, size: [70, 82, 96] };

/** Threads around cells of different sizes, like honeycombs that somebody has squeezed */
function net(): BufferGeometry[] {
  const random = createRandom(51);
  const [columns, rows] = [11, 8];
  const knots = Array.from({ length: columns + 1 }, (_, column) => Array.from({ length: rows + 1 }, (_, row): Point => {
    const ahead = mix(-0.95, 0.95, (column + (random() - 0.5) * 0.55) / columns);
    const turn = mix(-1.5, 1.5, (row + (random() - 0.5) * 0.5 + ((column + row) % 2 ? 0.14 : -0.14)) / rows);
    const wide = Math.sqrt(1 - Math.min(0.98, ahead * ahead));
    return at(CAGE.middle[0] + Math.sin(turn) * wide * CAGE.size[0], CAGE.middle[1] + Math.cos(turn) * wide * CAGE.size[1], CAGE.middle[2] + ahead * CAGE.size[2]);
  }));
  const thread = (from: Point, to: Point) => tinted(tube([from, to], inches(5, 2.8, 5), 6), (x, y, z) => [GRAIN(x, y, z), [[0.35, 0x14110f], [0.62, 0x4e453c]]]);
  return knots.flatMap((line, column) => line.flatMap((knot, row) => [
    ...(column < columns ? [thread(knot, knots[column + 1][row])] : []),
    ...(row < rows && (column + row) % 2 === 0 ? [thread(knot, line[row + 1])] : []),
  ]));
}

/** From his hips to his throat: how wide he is, and where his back and his belly are */
const TRUNK = { from: -44, to: 356, wide: [24, 32, 41, 60, 82, 92, 84, 58, 34], back: [146, 160, 188, 226, 256, 268, 266, 258, 250], belly: [92, 94, 104, 112, 113, 112, 122, 152, 186] };
/** A place on his side. The turn goes from 0 at his back to 1 at his belly. */
const onTrunk = (side: number, ahead: number, turn: number, out = 0): Point => {
  const part = (ahead - TRUNK.from) / (TRUNK.to - TRUNK.from);
  const [wide, back, belly] = [along(TRUNK.wide, part), along(TRUNK.back, part), along(TRUNK.belly, part)];
  const angle = turn * Math.PI;
  /* he is widest at his shoulders */
  return [side * Math.sin(angle) ** 0.85 * (wide * (1.08 - turn * 0.34) + out), mix(belly, back, (Math.cos(angle) + 1) / 2) + Math.cos(angle) * out, ahead];
};

function trunk(): Shapes {
  const clay = new Clay(4.1, 0.9);
  const random = createRandom(12);
  const some = (reach: number) => (random() - 0.5) * 2 * reach;
  clay.strand([[0, 119, -38], [0, 127, 5], [0, 142, 60], [0, 156, 120], [0, 162, 180], [0, 163, 235], [0, 174, 290], [0, 200, 340], [0, 216, 388]], [23, 27, 30, 35, 40, 40, 34, 26, 21]);
  for (const side of [1, -1]) {
    clay.strand([[10 * side, 140, 0], [18 * side, 166, 60], [27 * side, 190, 120], [36 * side, 204, 180], [38 * side, 208, 235], [30 * side, 212, 290], [14 * side, 220, 344]], [20, 27, 34, 41, 41, 34, 23]);
    /* roots that grow from his back around his sides. Their ends hang down below him. */
    for (let index = 0; index < 19; index++) {
      const ahead = mix(-28, 340, index / 18) + some(7);
      const start = Math.abs(ahead - CAGE.middle[2]) < 84 ? 0.34 : 0.08;
      const drift = some(34) - 8;
      const bend = random() * 6;
      const line = Array.from({ length: 8 }, (_, step) => {
        const part = step / 7;
        return onTrunk(side, limit((ahead + drift * part + Math.sin(bend + part * 7) * 9 - TRUNK.from) / 400) * 400 + TRUNK.from, mix(start, 0.8 + random() * 0.04, part), 2 + some(4));
      });
      const [x, y, z] = line[7];
      const long = 14 + random() * 44;
      const thick = 7 + random() * 5.5;
      line.push([x * 0.9 + some(8), y - long * 0.55, z + some(9)], [x * 0.86 + some(14), y - long, z + some(14)]);
      clay.strand(line, line.map((_, step) => thick * [0.8, 1, 1.05, 1, 1, 0.95, 0.9, 0.8, 0.62, 0.4][step]), 2);
    }
    /* others that go along him, over and under those */
    for (let index = 0; index < 5; index++) {
      const turn = 0.38 + index * 0.11;
      const bend = random() * 6;
      const line = Array.from({ length: 13 }, (_, step) => onTrunk(side, mix(344, -36, step / 12), turn + Math.sin(bend + step * 1.1) * 0.045, 3 + Math.sin(bend * 2 + step * 1.7) * 7));
      clay.strand(line, line.map((_, step) => (4.5 + (index % 3) * 1.6) * (step === 0 || step === 12 ? 0.5 : 1)), 2);
    }
    /* the net hangs between two thick roots */
    clay.strand([[26 * side, 262, 112], [58 * side, 268, 160], [72 * side, 266, 214], [62 * side, 262, 270], [34 * side, 256, 318], [14 * side, 250, 352]], [11, 14, 15, 14, 12, 10]);
    /* cords over the throat, up to the skull and the corners of his mouth */
    for (let index = 0; index < 4; index++) clay.strand([[(62 - index * 14) * side, 178 - index * 8, 268], [(52 - index * 12) * side, 184 - index * 5, 316], [(42 - index * 9) * side, 198 - index * 2, 356], [(44 - index * 9) * side, 208, 392]], [11, 12, 9.5, 5]);
    clay.strand([[74 * side, 226, 250], [70 * side, 212, 306], [60 * side, 210, 354], [56 * side, 208, 398]], [16, 15, 11, 5]);
    stub(clay, [[40 * side, 262, 316], [56 * side, 292, 300], [62 * side, 318, 278]], 10);
    stub(clay, [[36 * side, 214, 96], [58 * side, 240, 70], [66 * side, 262, 40]], 10);
    stub(clay, [[20 * side, 160, 4], [36 * side, 182, -26], [40 * side, 196, -54]], 9);
  }
  /* roots that only hang down */
  for (let index = 0; index < 26; index++) {
    const ahead = mix(20, 330, random());
    const [x, y, z] = onTrunk(index % 2 ? 1 : -1, ahead, 0.82 + random() * 0.18);
    const long = 22 + random() * 38;
    clay.strand([[x, y + 14, z], [x + some(7), y - long * 0.35, z + some(8)], [x + some(12), y - long * 0.7, z + some(12)], [x + some(18), y - long, z + some(18)]], [7, 6, 4.6, 2.6].map((radius) => radius * (0.8 + random() * 0.6)));
  }
  /* the knots of his spine, from the net to his hips */
  for (let index = 0; index < 8; index++) clay.strand([onTrunk(1, 100 - index * 19, 0.1), [some(3), onTrunk(1, 96 - index * 19, 0)[1] + 13 - index * 0.6, 92 - index * 19], onTrunk(-1, 100 - index * 19, 0.1)], [6, 8 - index * 0.35, 6]);
  const short = (shape: BufferGeometry) => shape.scale(1, 1, SHORT);
  return {
    hide: [placed(clay.build(bark((_, y, z) => rise(190, 260, y) * 0.62 + rise(60, -30, z) * 0.35))), ...net()].map(short),
    souls: [short(ball(1, 3).scale(...(CAGE.size.map((size) => size * 0.88 * INCH) as Point)).translate(...at(...CAGE.middle)))],
  };
}

/** On his back, from where they grow to their ends, and how thick they are */
const TENTACLES: [thick: number, ...points: Point[]][] = [
  [17, [30, 256, 268], [46, 328, 222], [82, 384, 164], [134, 394, 102], [180, 360, 50], [198, 304, 22]],
  [17, [-32, 256, 284], [-60, 330, 236], [-108, 380, 184], [-164, 380, 130], [-206, 338, 92], [-216, 282, 78]],
  [14, [10, 262, 126], [8, 340, 92], [-10, 396, 34], [-40, 408, -34], [-62, 376, -90]],
  [14, [-44, 250, 160], [-72, 322, 108], [-114, 356, 42], [-154, 342, -20], [-172, 292, -60]],
  [13, [48, 244, 138], [84, 304, 84], [116, 322, 18], [130, 296, -46], [120, 244, -90]],
  [12, [24, 196, 62], [46, 232, 4], [56, 222, -62], [48, 176, -112], [40, 124, -140]],
  [12, [-26, 190, 54], [-60, 216, -10], [-88, 194, -70], [-98, 148, -108], [-92, 104, -128]],
  [13, [0, 150, -34], [-4, 172, -86], [2, 154, -138], [12, 106, -170], [18, 58, -204], [20, 40, -250]],
];

export function gorseval(scale: number): Sculpture {
  const light = 0x0a78ff;
  const surfaces = {
    hide: shineWhereBright(veined(light, 0.22, { roughness: 0.62, metalness: 0.08 }, { contrast: 0.9, depth: 1.1, grain: [1.8, 0.45, 1.8] })),
    bone: shineWhereBright(painted({ roughness: 0.66 }, { contrast: 0.5, depth: 0.6, grain: [2, 0.7, 1] })),
    vein: glowing(0x0f84ff, 1.5),
    vertebra: rough(0xa5977b, { roughness: 0.68 }, { contrast: 0.7, depth: 0.6 }),
    gum: painted({ roughness: 0.36 }, { contrast: 0.4, depth: 0.4 }),
    tongue: painted({ roughness: 0.3 }, { contrast: 0.35, depth: 0.35 }),
    tooth: smooth(0xb5a47c, { roughness: 0.4 }),
    souls: burning(0x1a9dff, 0x052038, 1.1, 0.75),
  };
  /* the light of the souls around him on the edges of his body */
  addAura(surfaces.hide, 0x2f8dff, 0.5);
  addAura(surfaces.bone, 0x4a9cff, 0.1);
  const limb = jointed(surfaces);
  const [ownArm, ownLeg] = [arm(), leg()];
  const onSide = (side: 1 | -1, shape: BufferGeometry) => (side > 0 ? shape.clone() : mirror(shape));

  /* the cords of the throat end at the corners of the mouth */
  const head = limb(NECK, nodding(0.24), { ...mouth(), bone: [skull()], vein: veins() }, grownAt(390));
  head.limbs = TONGUES.map((plan, index) => limb(at(...plan[1]), waving(index % 2 ? "x" : "z", 0.09, 1.3 + index * 0.17, index * 1.9), tongue(plan), NECK));
  /* the souls that leak out of him */
  const wisp = (x: number, y: number, z: number, size: number) => ({ at: at(x, y, shorter(z)), width: size, height: size * 1.5, colors: [0x2f9dff, 0x0c4fb0] as [number, number], opacity: 0.2, speed: 0.6, isFire: true });

  return new Sculpture({
    height: 3,
    motion: shaking,
    limbs: [
      { ...limb([0, 0, 0], undefined, trunk()), flames: [wisp(-30, 290, 190, 0.8), wisp(34, 286, 240, 0.7), wisp(84, 236, 220, 0.5), wisp(-84, 236, 220, 0.5)] }, head,
      ...both((side) => {
        const joint = at(SHOULDER[0] * side, SHOULDER[1], SHOULDER[2]);
        const whole = limb(joint, all(walking(side > 0 ? 1 : 0, 0.3, side > 0 ? 0.5 : 0.38), stampingArm(side)), { hide: [onSide(side, ownArm)] }, grownAt(SHOULDER[2]));
        whole.limbs = armTentacles(side).map(([place, pieces], index) => limb(place, waving(index ? "z" : "x", 0.07, 0.7 + index * 0.2, side + index * 2), pieces, joint));
        return whole;
      }),
      ...both((side) => limb(at(side * 26, 124, -18), all(walking(side > 0 ? 0 : 1, 0.3), stampingLeg(side)), { hide: [onSide(side, ownLeg)] }, grownAt(-18))),
      ...TENTACLES.map(([thick, ...points], index) => {
        const wave = waving(index % 2 ? "x" : "z", 0.06, 0.55 + (index % 4) * 0.11, index * 1.3);
        /* the one that grows behind his hips would go through the floor as he rears up, so it stays level */
        const level: Motion = (part, moment) => void (part.rotation.x += reared(moment) * REAR);
        return limb(at(...points[0]), points[0][2] < 0 ? all(wave, level) : wave, tentacle(points.map((point) => at(...point)), thick, index * 0.13), grownAt(points[0][2]));
      }),
    ],
  }, scale);
}
