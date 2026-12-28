/* Sabetha, after docs/bosses/real_pics/Sabetha 2.png: long black waves, a red top under a laced corset, a black plate with golden edges on her right shoulder,
 * strapped sleeves and bracers, a red ball on a chain, boots up to over the knees, and a long leather coat that is open at the front and has a slit at the back. */
import { CatmullRomCurve3, Color, Vector3, type BufferGeometry } from "three";
import type { Bone, Part } from "../../figure/armor.ts";
import { ball, box, join, mirror, plate, ring, rod, surface, tinted, tube } from "../../figure/geometry.ts";
import { createRandom } from "../../arena/random.ts";
import type { Costume } from "../look.ts";
import { both } from "../sculpture.ts";
import { chain, type Point } from "./bones.ts";
import { face } from "./clothes.ts";

const [LEATHER, COAT, BORDER, BLACK, BELT, WINE, FLAME, OLIVE] = [0x37231a, 0x4c2418, 0x4e3d42, 0x120f0f, 0x4e2f1c, 0x4a1518, 0x7e2206, 0x3a2f1e];
const [GOLD, SILVER, CRIMSON] = [0xb98a45, 0xb9bdc2, 0x7a0a20];

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const limit = (value: number) => Math.min(1, Math.max(0, value));
const color = (hex: number, light = 1) => new Color(hex).multiplyScalar(light);
/** All of a shape in one color */
const dye = (geometry: BufferGeometry, hex: number) => tinted(geometry, () => [0, [[0, hex]]]);
/** A value along a line through pairs of a place and a value */
function along(line: [place: number, value: number][], place: number): number {
  const above = line.findIndex(([at]) => at >= place);
  if (above <= 0) return above === 0 ? line[0][1] : line[line.length - 1][1];
  const [[from, start], [to, end]] = [line[above - 1], line[above]];
  return mix(start, end, (place - from) / (to - from));
}
const FLAT = 0.84;
/** How far the middle of her body is from the axis at each height */
const SPINE: [number, number][] = [[0.9, -0.005], [1.0, -0.002], [1.1, 0.014], [1.2, 0.01], [1.3, -0.006], [1.4, -0.024], [1.5, -0.045], [1.57, -0.022]];
/** A place around her body: the angle is 0 at the front and grows to her left */
const about = (angle: number, radius: number, y: number, flat = FLAT): Point => [Math.sin(angle) * radius, y, Math.cos(angle) * radius * flat + along(SPINE, y)];
/** Something flat that looks to the front is put on her body, and looks away from it */
const put = (geometry: BufferGeometry, angle: number, radius: number, y: number, flat = FLAT) => geometry.rotateY(angle).translate(...about(angle, radius, y, flat));
/** Around her body, from a lower to an upper edge */
const wrap = (columns: number, rows: number, bottom: (angle: number) => number, top: (angle: number) => number, radius: (y: number, angle: number) => number, paint: (y: number, angle: number, up: number) => Color, flat = FLAT) =>
  surface(columns, rows, (u, v) => {
    const angle = (u - 0.5) * Math.PI * 2;
    const y = mix(bottom(angle), top(angle), v);
    return [about(angle, radius(y, angle), y, flat), paint(y, angle, v)];
  });

/** The frame of a buckle */
const frame = (width: number, height: number, thick: number) => join(
  ...both((side) => box(thick, height, thick).translate((side * width) / 2, 0, 0)), ...both((side) => box(width + thick, thick, thick).translate(0, (side * height) / 2, 0)),
);
const diamond = (size: number, thick = 0.008) => plate([[0, size], [size, 0], [0, -size], [-size, 0]], thick, 0.004);

/** The arms of the mannequin are a bit behind and below the places here. */
const onArm = (bone: Bone, geometry: BufferGeometry) => (bone.includes("arm") ? geometry.translate(0, -0.018, -0.055) : geometry);
/** Everything on one bone: cloth and leather, and metal */
function wear(bone: Bone, cloth: () => BufferGeometry[], metal?: () => BufferGeometry[]): Part[] {
  return [{ bone, finish: "cloth", build: () => onArm(bone, join(...cloth())) }, ...(metal ? [{ bone, finish: "armor", build: () => onArm(bone, join(...metal())) } satisfies Part] : [])];
}
/** The same on both arms or legs. It is built for the left one. */
function wearBoth(bone: "upper_arm" | "forearm" | "thigh" | "shin" | "foot", cloth: () => BufferGeometry[], metal?: () => BufferGeometry[]): Part[] {
  return [...wear(`${bone}L`, cloth, metal), ...wear(`${bone}R`, () => [mirrored(join(...cloth()))], metal && (() => [mirrored(join(...metal()))]))];
}
/** With its colors, which stay with their corners as mirror() swaps two of each face */
function mirrored(geometry: BufferGeometry): BufferGeometry {
  const other = mirror(geometry);
  const { array } = other.attributes.color;
  for (let index = 0; index < array.length; index += 9) for (let axis = 0; axis < 3; axis++) [array[index + 3 + axis], array[index + 6 + axis]] = [array[index + 6 + axis], array[index + 3 + axis]];
  return other;
}

/* ---- hair ---- */

/** Wavy locks from the parting on the right side of her head, over the back and the left shoulder */
function hair(): BufferGeometry[] {
  const random = createRandom(23);
  const lock = (line: Point[], thick: number) => {
    const curve = new CatmullRomCurve3(line.map((point) => new Vector3(...point)));
    const [phase, light] = [random() * 6, 0.75 + random() * 0.9];
    const count = 10;
    const points = Array.from({ length: count + 1 }, (_, index): Point => {
      const part = index / count;
      const { x, y, z } = curve.getPoint(part);
      const wave = Math.sin(part * 15 + phase) * 0.019 * limit(part * 2.5 - 0.6);
      return [x + wave, y, z + Math.cos(part * 13 + phase) * 0.008 * limit(part * 2.5 - 0.6)];
    });
    const radii = points.map((_, index) => thick * (index < 2 ? 0.6 + index * 0.2 : index > count - 4 ? [0.72, 0.45, 0.2, 0.03][index - count + 3] : 1));
    return tinted(tube(points, radii, 7), (x, y, z) => [Math.sin(y * 21 + phase) + Math.sin(x * 90 + z * 70) * 0.4, [[-1.2, color(0x0e0a09, light).getHex()], [0.5, color(0x18110e, light).getHex()], [1.3, color(0x2c201b, light).getHex()]]]);
  };
  const behind = Array.from({ length: 46 }, (_, index) => {
    const layer = index % 2;
    const angle = mix(0.36, 1.66, (index + random() * 0.6) / 46) * Math.PI;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const wide = 1 + layer * 0.12 + random() * 0.06;
    const end = 1.31 + random() * 0.09 + Math.abs(x) ** 3 * 0.09;
    /* below the neck they lie on the back or in front of the shoulder */
    const low = z > 0.12 && x > 0 ? 0.13 : -0.155 - layer * 0.03;
    return lock([
      [-0.03 + x * 0.01, 1.822 + layer * 0.006, 0.03 + z * 0.04], [x * 0.078 * wide - 0.004, 1.792, z * 0.09 * wide - 0.012], [x * 0.108 * wide, 1.71, z * 0.122 * wide - 0.018],
      [x * 0.126 * wide, 1.6, z * 0.12 * wide - 0.045], [x * 0.155, 1.5, mix(low, z * 0.14 - 0.05, 0.25)], [x * 0.15, mix(end, 1.5, 0.35), low], [x * 0.125 + (random() - 0.5) * 0.04, end, low],
    ], 0.027 + random() * 0.008);
  });
  /* from the parting over the forehead to her left, and a smaller part to the right */
  const left = Array.from({ length: 9 }, (_, index) => {
    const on = index / 8;
    return lock([
      [-0.035, 1.82, 0.062 - on * 0.04], [0.024, 1.803 + on * 0.024, 0.098 - on * 0.05], [0.08 + on * 0.012, 1.762 + on * 0.018, 0.094 - on * 0.045], [0.106 + on * 0.016, 1.69, 0.076 - on * 0.045], [0.118 + on * 0.024, 1.59, 0.07 - on * 0.03],
      [0.13 + on * 0.045, 1.49, 0.125 - on * 0.04], [0.105 + on * 0.07, 1.41, 0.15 - on * 0.03], [0.12 + on * 0.05, 1.33 + random() * 0.05, 0.165 - on * 0.02],
    ], 0.026 + on * 0.006);
  });
  const right = Array.from({ length: 6 }, (_, index) => {
    const on = index / 5;
    return lock([
      [-0.035, 1.82, 0.062 - on * 0.04], [-0.07 - on * 0.008, 1.79 + on * 0.008, 0.086 - on * 0.045], [-0.1 - on * 0.014, 1.71, 0.062 - on * 0.045], [-0.116 - on * 0.014, 1.6, 0.042 - on * 0.05],
      [-0.145 - on * 0.01, 1.53, 0.05 - on * 0.1], [-0.13, 1.45 + random() * 0.03, 0.09 - on * 0.2],
    ], 0.024 + on * 0.005);
  });
  const under = dye(ball(0.112, 3).scale(0.92, 1.08, 1.06).translate(0, 1.7, -0.014), 0x0b0807);
  const { position } = under.attributes;
  /* the ball below the locks leaves the face free */
  for (let index = 0; index < position.count; index++) if (position.getZ(index) > 0.01 && position.getY(index) < 1.79) position.setZ(index, 0.01);
  return [under, dye(tube([[0, 1.72, -0.07], [0, 1.58, -0.1], [0, 1.46, -0.16], [0, 1.36, -0.165]], [0.1, 0.105, 0.08, 0.03], 10).scale(1.15, 1, 1), 0x0b0807), ...behind, ...left, ...right];
}

/* ---- the upper body ---- */

const BUST: [number, number][] = [[1.2, 0.142], [1.26, 0.158], [1.32, 0.172], [1.38, 0.168], [1.44, 0.155]];
/** The gathered red top. Its folds meet in the middle. */
const top = () => wrap(96, 14, () => 1.23, (angle) => 1.42 + limit(Math.abs(angle) - 1.5) * 0.07, (y, angle) => {
  const swell = Math.exp(-(((Math.abs(angle) - 0.46) / 0.34) ** 2) - ((y - 1.315) / 0.058) ** 2) * 0.034;
  return along(BUST, y) + swell + limit(Math.abs(angle) - 1.2) * 0.024 + Math.cos(angle * 30 + (y - 1.3) * 30 * Math.sign(angle)) * 0.0022;
}, (y, angle) => color(FLAME, (0.25 + limit((y - 1.24) / 0.11) * 0.6) * (0.8 + Math.cos(angle * 30 + (y - 1.3) * 30 * Math.sign(angle)) * 0.25) * (Math.abs(angle) < 0.05 ? 0.5 : 1)));

/** The collar of dark leather that lies on her chest and shoulders */
const mantle = () => surface(64, 14, (u, v) => {
  const angle = (u - 0.5) * Math.PI * 2;
  const y = mix(1.42, 1.565, v);
  const seam = Math.abs(Math.sin(angle * 3.5 + (y - 1.42) * 9));
  const [x, , z] = about(angle, along([[1.42, 0.196], [1.45, 0.182], [1.485, 0.15], [1.515, 0.112], [1.565, 0.076]], y), y, 0.86);
  /* higher at the sides, where it lies on the shoulders */
  return [[x, y + (x / 0.19) ** 2 * 0.05, z], color(y > 1.515 ? 0x2c1312 : 0x471618, y < 1.432 ? 0.4 : 0.65 + limit(seam * 4) * 0.35)];
});

const CORSET: [number, number][] = [[0.93, 0.175], [0.98, 0.168], [1.05, 0.147], [1.11, 0.138], [1.17, 0.142], [1.23, 0.158], [1.28, 0.172]];
const STRAPS = [1.205, 1.14, 1.075];
const waist = (y: number) => along(CORSET, y);
function corset(): BufferGeometry[] {
  const body = wrap(72, 40, (angle) => 1.0 - 0.055 * limit(1 - Math.abs(angle) / 0.55), (angle) => 1.245 + 0.018 * limit(1 - Math.abs(Math.abs(angle) - 0.62) / 0.5) - 0.02 * limit(1 - Math.abs(angle) / 0.2), (y) => waist(y) + 0.004, (y, angle, up) => {
    const seam = [0.22, 0.95, 1.6, 2.3].some((at) => Math.abs(Math.abs(angle) - at) < 0.05);
    return color(LEATHER, up > 0.95 || up < 0.04 ? 1.7 : seam ? 0.55 : 0.85 + Math.sin(angle * 9 + y * 40) * 0.12);
  });
  const straps = STRAPS.map((y) => wrap(64, 3, () => y - 0.0135, () => y + 0.0135, (at) => waist(at) + 0.01, (_, __, up) => color(BLACK, up < 0.1 || up > 0.9 ? 2.2 : 1)));
  /* leaves of leather between the straps */
  const leaves = [1.24, ...STRAPS.map((y) => y - 0.032)].flatMap((y) => both((side) => dye(put(plate([[0, 0], [0.017, 0.012], [0.04, 0], [0.017, -0.012]].map(([x, up]): [number, number] => [x * side, up]), 0.004), side * 0.02, waist(y) + 0.007, y), 0x5a3a24)));
  /* the lacing at the back */
  const laces = Array.from({ length: 5 }, (_, index) => both((side) => {
    const y = 1.03 + index * 0.038;
    return dye(tube([about(Math.PI - side * 0.24, waist(y) + 0.013, y), about(Math.PI, waist(y) + 0.022, y + 0.019), about(Math.PI + side * 0.24, waist(y + 0.038) + 0.013, y + 0.038)], [0.0035, 0.0035, 0.0035], 5), 0x5a3a24);
  })).flat();
  const panel = dye(surface(8, 8, (u, v) => { const y = mix(1.02, 1.225, v); return [about(Math.PI + (u - 0.5) * 0.5, waist(y) + 0.009, y), color(BLACK)]; }), BLACK);
  return [body, ...straps, ...leaves, panel, ...laces];
}

/** A plate that lies around the upper arm like the shell of a crab, and ends in a point */
interface Shell { start: number; long: number; point: number; radius: number; spread: number }
/** A place on it: across is from -1 to 1, and along goes from the shoulder to its end */
function onShell({ start, long, point, radius, spread }: Shell, across: number, part: number, lift = 0): Point {
  const reach = part * (long - point * Math.abs(across) ** 1.3);
  /* round where it covers the shoulder */
  const round = radius * Math.sqrt(Math.max(0.05, 1 - (1 - limit(reach / 0.09)) ** 2 * 0.95)) * (1 - part * 0.12) + lift;
  return [start + reach, 1.455 + Math.cos(across * spread) * round, -0.01 + Math.sin(across * spread) * round * 1.05];
}
const shell = (shape: Shell, paint: (edge: number) => Color) => surface(28, 22, (u, v) => [onShell(shape, u * 2 - 1, v), paint(Math.min((1 - Math.abs(u * 2 - 1)) * shape.spread * shape.radius, (1 - v) * shape.long))]);
const shellEdge = (shape: Shell) => dye(tube([...[0.35, 0.7].map((part) => onShell(shape, -1, part)), ...Array.from({ length: 9 }, (_, index) => onShell(shape, index / 4 - 1, 1)), ...[0.7, 0.35].map((part) => onShell(shape, 1, part))], Array.from({ length: 13 }, () => 0.0065), 6), GOLD);
const [CAP, PAULDRON, BELOW]: Shell[] = [
  { start: 0.125, long: 0.155, point: 0.05, radius: 0.088, spread: 1.75 }, { start: 0.12, long: 0.17, point: 0.05, radius: 0.106, spread: 1.7 }, { start: 0.17, long: 0.245, point: 0.13, radius: 0.09, spread: 1.5 },
];

/** The flared bracer. Two plates of its outer side stand out in points towards the elbow. */
const BRACER: [number, number][] = [[0.53, 0.068], [0.6, 0.058], [0.72, 0.048]];
/** Where it begins at each angle, which is 0 at the outer side of the arm */
const bracerStart = (angle: number) => 0.6 - 0.075 * limit(1 - Math.abs(Math.abs(angle) - 0.55) / 0.5) - 0.03 * limit(1 - Math.abs(Math.abs(angle) - 1.9) / 0.5);
const onBracer = (angle: number, x: number, lift = 0): Point => {
  const radius = along(BRACER, x) + lift + limit((0.6 - x) / 0.07) * 0.014;
  return [x, 1.455 + Math.cos(angle) * radius, -0.013 + Math.sin(angle) * radius];
};
const bracer = () => surface(48, 14, (u, v) => {
  const angle = (u - 0.5) * Math.PI * 2;
  return [onBracer(angle, mix(bracerStart(angle), 0.72, v)), color(0x161417, 0.8 + Math.sin(angle * 5) * 0.2)];
});
const bracerEdges = () => {
  const around = (count: number, at: (angle: number) => Point) => Array.from({ length: count + 1 }, (_, index) => at((index / count - 0.5) * Math.PI * 2));
  const line = (points: Point[], thick: number) => dye(tube(points, points.map(() => thick), 5), GOLD);
  return [
    line(around(30, (angle) => onBracer(angle, bracerStart(angle), 0.002)), 0.0048), line(around(30, (angle) => onBracer(angle, bracerStart(angle) + 0.055, 0.001)), 0.0035),
    line(around(16, (angle) => onBracer(angle, 0.722)), 0.0075), line(around(16, (angle) => onBracer(angle, 0.69)), 0.0035),
    ...both((side) => line([onBracer(side * 0.55, 0.6, 0.002), onBracer(side * 0.35, 0.65, 0.002), onBracer(side * 0.5, 0.72, 0.002)], 0.0035)),
    ...both((side) => { const [x, y, z] = onBracer(side * 0.55, 0.535); return dye(tube([[x + 0.03, y, z], [x, y + 0.012, z + side * 0.006], [x - 0.036, y + 0.026, z + side * 0.014]], [0.01, 0.008, 0.001], 5), GOLD); }),
  ];
};
/** The black and golden plate that hangs over the shoulder, before the chest and behind it */
const shield = () => {
  const outline: [number, number][] = [[-0.045, 0.085], [0.045, 0.09], [0.062, 0.05], [0.05, 0.0], [0.056, -0.055], [0.02, -0.075], [-0.02, -0.075], [-0.054, -0.055], [-0.046, 0.0], [-0.06, 0.05]];
  const edge = [...outline, outline[0]].map(([x, y]): Point => [x, y, 0.01]);
  return {
    cloth: [dye(plate(outline, 0.01), 0x1a1a1d), ...[-0.026, 0.004, 0.034].map((x, index) => dye(plate([[-0.012, 0.05], [0.012, 0.05], [0.012, -0.012], [0, -0.024], [-0.012, -0.012]], 0.006).scale(1, index === 1 ? 1.2 : 0.8, 1).translate(x, 0.022, 0.012), 0x5a3f28))],
    metal: [...edge.slice(1).map((to, index) => dye(tube([edge[index], to], [0.0055, 0.0055], 5), GOLD)), dye(diamond(0.018).scale(1.3, 0.8, 1).translate(0, -0.062, 0.012), GOLD), dye(frame(0.036, 0.03, 0.006).translate(0, 0.075, 0.016), GOLD)],
  };
};
const shieldAt = (geometry: BufferGeometry, atBack: boolean) => (atBack ? geometry.rotateX(0.12).rotateY(Math.PI + 0.25).translate(-0.135, 1.45, -0.175) : geometry.rotateX(-0.14).rotateY(-0.25).translate(-0.135, 1.45, 0.116));

/* ---- the lower body ---- */

/** One half of the coat, from the edge at the front to the slit at the back. The borders are as wide as in the picture, in meters. */
function coat(): { cloth: BufferGeometry; metal: BufferGeometry[] } {
  const radius = (y: number) => along([[0.13, 0.355], [0.35, 0.3], [0.6, 0.246], [0.85, 0.205], [0.95, 0.188], [1.02, 0.172]], y);
  const front = (y: number) => along([[0.13, 0.56], [0.6, 0.66], [0.9, 0.78], [1.02, 0.92]], y);
  const back = (y: number) => Math.PI - along([[0.13, 0.2], [0.4, 0.13], [0.66, 0.02], [0.68, 0], [1.02, 0]], y);
  /* where the color changes, from the front edge, and from the back edge */
  const strips: [width: number, hex: number, lift: number][] = [[0.026, BORDER, 0.005], [0.04, BLACK, 0], [0.016, BORDER, 0.005]];
  const columns: { at: (length: number) => number; hex: number; lift: number }[] = [];
  let start = 0;
  for (const [width, hex, lift] of strips) {
    const from = start;
    columns.push({ at: () => from + 0.0005, hex, lift }, { at: () => from + width - 0.0005, hex, lift });
    start += width;
  }
  const seam = 0.56;
  const field = (trim: (length: number) => [number, number]) => Array.from({ length: 12 }, (_, index) => ({ at: (length: number) => { const [first, last] = trim(length); return mix(first, last, index / 11); }, hex: COAT, lift: 0 }));
  columns.push(...field((length) => [start + 0.0005, length * seam - 0.0125]), { at: (length) => length * seam - 0.012, hex: BORDER, lift: 0.004 }, { at: (length) => length * seam + 0.012, hex: BORDER, lift: 0.004 },
    ...field((length) => [length * seam + 0.0125, length - 0.0255]), { at: (length) => length - 0.025, hex: BORDER, lift: 0.005 }, { at: (length) => length, hex: BORDER, lift: 0.005 });
  /* the same for the hem and the waist, from the bottom */
  const bands: [y: number, hex: number | undefined][] = [
    [0.13, BORDER], [0.16, BORDER], [0.161, OLIVE], [0.203, OLIVE], [0.204, BORDER], [0.219, BORDER], [0.22, undefined],
    ...Array.from({ length: 24 }, (_, index): [number, undefined] => [mix(0.24, 0.985, index / 23), undefined]), [0.986, BORDER], [1.02, BORDER],
  ];
  const cloth = surface(columns.length - 1, bands.length - 1, (u, v) => {
    const [column, [y, hex]] = [columns[Math.round(u * (columns.length - 1))], bands[Math.round(v * (bands.length - 1))]];
    const [from, to, size] = [front(y), back(y), radius(y)];
    const angle = from + column.at((to - from) * size) / size;
    const isBorder = column.hex === BORDER;
    /* soft folds that become deeper towards the hem */
    const fold = Math.sin(angle * 7 + 1) * 0.011 * limit((0.95 - y) / 0.7);
    const paint = isBorder || hex === undefined ? column.hex : hex;
    const light = paint === COAT ? 0.72 + limit((0.9 - y) / 0.7) * 0.3 + Math.sin(angle * 7 + 1) * 0.13 + (y > 0.9 ? -0.12 : 0) : 1;
    return [about(angle, size + fold + (isBorder || hex !== undefined ? 0.004 : column.lift), y, 0.86), color(paint, light)];
  });
  const rivets = Array.from({ length: 15 }, (_, index) => {
    const y = 0.26 + index * 0.05;
    const angle = front(y) + 0.046 / radius(y);
    return dye(put(ball(0.0085, 1).scale(0.75, 1.7, 0.6), angle, radius(y) + 0.004 + Math.sin(angle * 7 + 1) * 0.011 * limit((0.95 - y) / 0.7), y, 0.86), SILVER);
  });
  return { cloth, metal: rivets };
}

/** Folds of dark red cloth with a hem of gray lace */
const skirt = () => wrap(120, 12, () => 0.79, () => 1.0, (y, angle) => along([[0.79, 0.186], [0.9, 0.176], [1.0, 0.158]], y) + Math.cos(angle * 26) * 0.005 * limit((1.0 - y) / 0.1), (_, angle, up) =>
  (up < 0.1 ? color(0x56524f, 0.75 + Math.cos(angle * 90) * 0.3) : color(0x6a1012, 0.5 + Math.cos(angle * 26) * 0.18)), 0.88);
/** A belt that hangs lower at one side */
const belt = (tilt: number, away: number) => wrap(64, 5, (angle) => 0.918 + Math.sin(angle) * tilt, (angle) => 0.962 + Math.sin(angle) * tilt, (y) => along([[0.86, 0.212], [1.02, 0.19]], y) + away, (_, angle, up) =>
  color(BELT, up < 0.1 || up > 0.9 ? 0.5 : 0.95 + Math.sin(angle * 11) * 0.12), 0.88);
const pouch = (side: 1 | -1) => {
  const at = (geometry: BufferGeometry) => geometry.rotateY((side * Math.PI) / 2).rotateZ(side * 0.1).translate(side * 0.246, 0.875, 0.0);
  const flap: [number, number][] = [[-0.062, 0.088], [0.062, 0.088], [0.064, 0.0], [0.035, -0.022], [-0.035, -0.022], [-0.064, 0.0]];
  return {
    cloth: [dye(at(plate([[-0.055, 0.085], [0.055, 0.085], [0.064, 0.07], [0.064, -0.072], [0.05, -0.088], [-0.05, -0.088], [-0.064, -0.072], [-0.064, 0.07]], 0.038, 0.012)), 0x3a2015), dye(at(plate(flap, 0.006, 0.004).translate(0, 0, 0.036)), 0x4c2c1b)],
    metal: [dye(at(frame(0.024, 0.03, 0.005).translate(0, -0.018, 0.046)), GOLD)],
  };
};
/** The ball in its golden sickle, and the chains that hold it */
function pendulum(): BufferGeometry[] {
  const links = (points: Point[], count: number) => chain(points, [1, 1], count, (_, length, index) => ring(length * 0.62, 0.0042).scale(0.72, 1, 1).rotateY(index % 2 ? 1.3 : 0.25)).map((link) => dye(link, SILVER));
  return [
    dye(ball(0.043, 3).translate(0.045, 0.80, 0.225), CRIMSON), dye(ring(0.05, 0.0085, Math.PI * 1.25).scale(1, 1, 1.3).rotateZ(Math.PI * 0.95).translate(0.045, 0.80, 0.228), GOLD), dye(rod(0.008, 0.011, 0.03, 8).translate(0.052, 0.855, 0.226), GOLD),
    ...links([[-0.078, 0.965, 0.185], [-0.075, 0.9, 0.215], [-0.035, 0.845, 0.225], [0.01, 0.815, 0.228]], 6), ...links([[0.055, 0.865, 0.225], [0.1, 0.885, 0.213], [0.145, 0.945, 0.17]], 5),
    dye(ball(0.012, 1).translate(-0.078, 0.972, 0.185), GOLD), dye(diamond(0.02).scale(0.45, 1.5, 1).rotateZ(-0.45).translate(-0.02, 0.965, 0.185), GOLD), dye(ball(0.011, 1).translate(0.147, 0.952, 0.17), GOLD),
  ];
}

/** A tight boot around a leg: red panels in frames of dark steel. Each panel has a height for its middle. */
const boot = (bottom: number, upper: number, girth: [number, number][], panels: [y: number, size: number, hex: number][]) => surface(56, 60, (u, v) => {
  const angle = (u - 0.5) * Math.PI * 2;
  const y = mix(bottom, upper, v);
  const nearest = panels.reduce((best, panel) => (Math.abs(panel[0] - y) / panel[1] < Math.abs(best[0] - y) / best[1] ? panel : best));
  const middle = Math.abs(angle) < Math.PI / 2 ? angle : Math.abs(angle) - Math.PI;
  /* a rounded diamond */
  const inside = 1 - Math.hypot(Math.abs(y - nearest[0]) / nearest[1], (Math.abs(middle) / 1.15) ** 1.4);
  const red = limit((inside - 0.16) * 16);
  const [middleX, middleZ] = [0.092, along([[0.15, -0.045], [0.25, -0.051], [0.35, -0.048], [0.45, -0.029], [0.55, 0.012], [0.75, 0.012]], y)];
  const radius = along(girth, y) + (red > 0 ? inside * 0.008 : 0.004) + (upper - y < 0.022 && upper > 0.6 ? 0.008 : 0);
  const paint = upper - y < 0.022 && upper > 0.6 ? color(0x6a6c70) : color(0x1c1b1e, inside > 0.0 && inside < 0.12 ? 2.4 : 1).lerp(color(nearest[2], 0.7 + inside * 0.6), red);
  return [[middleX + Math.sin(angle) * radius, y, Math.cos(angle) * radius + middleZ], paint];
});

const parts = (build: (side: 1 | -1) => { cloth: BufferGeometry[]; metal: BufferGeometry[] }) => ({ cloth: () => both(build).flatMap(({ cloth }) => cloth), metal: () => both(build).flatMap(({ metal }) => metal) });
const pouches = parts(pouch);

export const SABETHA: Costume = {
  colors: { body: 0xb98468, joints: 0xb98468, armor: 0xffffff, cloth: 0xffffff, accent: WINE, glow: GOLD, shine: 0.1 },
  painted: true,
  /* gloves, black sleeves and boots. What is below the corset can never be seen as skin. */
  dyes: [[/hand|f_|thumb/, 0x3a2417], [/forearm/, 0x151112], [/foot|toe/, 0x141212], [/shin/, 0x2a120e], [/spine003|breast/, 0x40100a], [/spine00[12]|hips|spine$/, 0x2a1a13]],
  proportions: { head: 1.02 },
  slim: 0.02,
  upright: 0.8,
  parts: [
    ...wear("head", hair),
    ...face({ skin: 0xb98468, iris: 0x4e6e86, lips: 0x93362f, brows: 0x1c100d }),
    ...wear("spine003", () => [
      top(), mantle(),
      wrap(64, 3, () => 1.4, () => 1.43, () => 0.18, (_, __, up) => color(0x1c1110, up < 0.15 || up > 0.85 ? 2 : 1)),
      /* a belt from the shoulder plate across her back */
      dye(tube([[-0.13, 1.44, -0.16], [0.0, 1.35, -0.168], [0.14, 1.27, -0.105]], [0.016, 0.016, 0.016], 6), BELT),
      ...[false, true].flatMap((atBack) => shield().cloth.map((geometry) => shieldAt(geometry, atBack))),
      dye(put(ball(0.02, 2).scale(1.25, 0.8, 0.4), 0, 0.15, 1.49, 0.88), 0x1a1012),
    ], () => [
      /* the brooch at her collar, three studs, and the buckle on her left */
      dye(put(ring(0.024, 0.0055).scale(1.35, 0.85, 1), 0, 0.158, 1.49, 0.88), GOLD),
      ...both((side) => dye(tube([[side * 0.004, 1.515, 0.068], [side * 0.022, 1.53, 0.06], [side * 0.034, 1.518, 0.06], [side * 0.05, 1.54, 0.05]], [0.004, 0.006, 0.005, 0.002], 5), GOLD)),
      ...[-0.32, 0, 0.32].map((angle) => dye(put(ball(0.0065, 1), angle, 0.186, 1.447, 0.88), 0xe0c88a)),
      dye(put(frame(0.03, 0.036, 0.006), 0.72, 0.188, 1.405), GOLD),
      ...[false, true].flatMap((atBack) => shield().metal.map((geometry) => shieldAt(geometry, atBack))),
    ]),
    ...wear("spine002", corset, () => [
      ...STRAPS.map((y) => dye(put(diamond(0.019), 0, waist(y) + 0.013, y), GOLD)), ...STRAPS.map((y) => dye(put(ball(0.006, 1), 0, waist(y) + 0.022, y), 0xe0c88a)),
      ...STRAPS.flatMap((y) => both((side) => dye(put(frame(0.026, 0.036, 0.0065), side * 0.85, waist(y) + 0.014, y), GOLD))),
      ...[1.24, ...STRAPS.map((y) => y - 0.032)].flatMap((y) => both((side) => dye(put(ball(0.0035, 1), side * 0.13, waist(y) + 0.012, y), GOLD))),
    ]),

    /* the shoulders: two layers of black and gold on the right one, a small cap of red leather on the left one */
    ...wear("upper_armL", () => [shell(CAP, (away) => color(0x4c1a1a, away < 0.008 ? 0.35 : away < 0.02 ? 0.7 : 1))]),
    ...wear("upper_armR", () => [mirrored(join(shell(PAULDRON, () => color(0x1b1b1e)), shell(BELOW, () => color(0x17171a)))), dye(plate([[-0.02, 0.026], [0.02, 0.026], [0.024, -0.012], [0, -0.034], [-0.024, -0.012]], 0.008).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-0.23, 1.562, -0.01), 0x5a3f28)],
      () => [mirrored(join(shellEdge(PAULDRON), shellEdge(BELOW)))]),
    ...wearBoth("upper_arm", () => [
      surface(24, 20, (u, v) => {
        const [angle, x] = [u * Math.PI * 2, mix(0.3, 0.435, v)];
        const strap = Math.abs(((v * 3) % 1) - 0.5) < 0.24;
        return [[x, 1.455 + Math.cos(angle) * (0.061 + (strap ? 0.004 : 0)), -0.01 + Math.sin(angle) * (0.061 + (strap ? 0.004 : 0))], strap ? color(0x131112) : color(0x5a3c26)];
      }),
    ], () => [dye(tube([[0.3, 1.505, 0.035], [0.37, 1.507, 0.036], [0.437, 1.503, 0.034]], [0.0065, 0.0055, 0.0065], 5), GOLD), dye(ring(0.062, 0.0045).rotateY(Math.PI / 2).translate(0.3, 1.455, -0.01), GOLD), dye(ball(0.012, 1).translate(0.45, 1.505, 0.02), GOLD)]),
    ...wearBoth("forearm", () => [
      dye(tube([[0.44, 1.5, 0.0], [0.5, 1.505, 0.0], [0.56, 1.505, 0]], [0.018, 0.018, 0.015], 6), 0x5a3c26),
      /* the black sleeve below, also around the elbow */
      dye(ball(0.057, 2).translate(0.452, 1.455, -0.012), 0x131112), dye(tube([[0.44, 1.455, -0.012], [0.5, 1.455, -0.014], [0.57, 1.455, -0.014]], [0.056, 0.054, 0.052], 14), 0x131112),
      dye(ring(0.052, 0.012).rotateY(Math.PI / 2).translate(0.53, 1.455, -0.015), WINE),
      bracer(),
      dye(rod(0.045, 0.05, 0.03, 14).rotateZ(Math.PI / 2).translate(0.73, 1.455, -0.012), 0x3a2417),
    ], bracerEdges),

    ...wear("hips", () => [skirt(), belt(0.052, 0.004), belt(-0.046, 0.009), ...pouches.cloth(), ...both((side) => (side > 0 ? coat().cloth : mirrored(join(coat().cloth))))],
      () => [...pouches.metal(), ...pendulum(), ...both((side) => (side > 0 ? join(...coat().metal) : mirrored(join(...coat().metal))))]),

    ...wearBoth("thigh", () => [boot(0.5, 0.735, [[0.5, 0.066], [0.6, 0.075], [0.735, 0.087]], [[0.67, 0.056, 0x541207], [0.55, 0.066, 0x661806]]), dye(ball(0.066, 2).translate(0.092, 0.5, -0.006), 0x1c1b1e)]),
    ...wearBoth("shin", () => [
      boot(0.17, 0.52, [[0.17, 0.05], [0.3, 0.062], [0.4, 0.069], [0.52, 0.067]], [[0.55, 0.066, 0x661806], [0.43, 0.054, 0x44140a], [0.33, 0.048, 0x4a2415], [0.235, 0.046, 0x3e2013]]),
      dye(rod(0.058, 0.066, 0.11, 16).translate(0.09, 0.15, -0.044), 0x17171a), dye(ring(0.064, 0.007).rotateX(Math.PI / 2).translate(0.09, 0.205, -0.046), 0x34363c),
    ]),
    ...wearBoth("foot", () => [
      /* pointed shoes with a heel */
      dye(tube([[0.1, 0.075, -0.075], [0.1, 0.068, -0.02], [0.1, 0.06, 0.06], [0.1, 0.045, 0.14], [0.1, 0.034, 0.2], [0.1, 0.028, 0.235]], [0.05, 0.062, 0.058, 0.052, 0.036, 0.006], 14), 0x141416),
      dye(box(0.074, 0.014, 0.15).translate(0.1, 0.012, 0.1), 0x0a0a0b), dye(rod(0.024, 0.036, 0.055, 10).translate(0.1, 0.026, -0.07), 0x0a0a0b),
      dye(tube([[0.045, 0.06, 0.0], [0.06, 0.112, 0.03], [0.1, 0.125, 0.045], [0.14, 0.112, 0.03], [0.155, 0.06, 0.0]], [0.01, 0.011, 0.011, 0.011, 0.01], 6), 0x3a2417),
    ], () => [dye(diamond(0.017).rotateX(-0.8).translate(0.1, 0.132, 0.06), GOLD)]),
  ],
};
