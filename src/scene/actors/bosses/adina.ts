/*
 * Cardinal Adina: a djinn with golden cracked skin wrapped in green cloth, four arms, fluted plates on the shoulders, a cream sash with clasps
 * of bronze and a torn robe over a brown one, without legs. The places are traced from the front view in
 * docs/bosses/real_boss_models/adina.png.
 */
import { Color, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, ring, surface, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { addAura, glowing, painted } from "../creature.ts";
import { all, both, floating, nodding, Sculpture, waving } from "../sculpture.ts";
import { mirrored, type Point } from "./bones.ts";
import { hand, robe } from "./cardinals.ts";
import { frond } from "./serpent.ts";
import { collect, jointed, picture, type Pieces } from "./traced.ts";

/** Pixels of the front view in one meter */
const PIXELS = 458;
const at = picture(PIXELS, 570, 1850);

type Surface = "skin" | "cloth" | "metal" | "eyes";

const SKIN: Gradient = [[1.8, 0x3c3016], [2.6, 0x5e4c26], [3.2, 0x7c6836], [3.7, 0xccb068]];
const STEEL: Gradient = [[0, 0x2c3028], [1, 0x4c5044]];
const RIM = 0x7c8a78;
const BRONZE = 0x6c5026;
const [TEAL, DEEP, CREAM, SHADE] = [0x445c4a, 0x1a2820, 0xb4a884, 0x5c523a];

const skin = (shape: BufferGeometry) => tinted(shape, (_x, y) => [y, SKIN]);
const plain = (shape: BufferGeometry, color: number) => tinted(shape, () => [0, [[0, color], [1, color]]]);

interface Sash { y: number; wide: number; deep: number; high: number; lean?: number; x?: number; z?: number; colors?: [dark: number, light: number]; folds?: number; seed?: number }

/** Cloth that is wound around something upright, with folds along it. The lean raises its left end. */
function sash({ y, wide, deep, high, lean = 0, x = 0, z = 0, colors = [SHADE, CREAM], folds = 3, seed = 1 }: Sash): BufferGeometry {
  const [dark, light] = colors.map((color) => new Color(color));
  return surface(44, 14, (u, v) => {
    const angle = u * Math.PI * 2;
    const [side, front] = [Math.sin(angle), Math.cos(angle)];
    const fold = Math.sin(v * Math.PI * folds * 2 + Math.sin(angle * 2 + seed) * 1.4) * 0.5 + 0.5;
    const out = 1 + (Math.sin(v * Math.PI) * 0.024 + fold * 0.02 * Math.sin(v * Math.PI)) / wide;
    const height = high * (1 + Math.sin(angle * 2 + seed * 2.3) * 0.18);
    return [[x + side * wide * out, y + (0.5 - v) * height + lean * side, z + front * deep * out], dark.clone().lerp(light, 0.25 + fold * 0.75)];
  });
}

/** A plate of the shoulder like a small roof: fluted in front and at the back, with a rim of steel. The corners are pixels of the front view. */
function plate(corners: [innerTop: [number, number], outerTop: [number, number], outerLow: [number, number], innerLow: [number, number]], front: number, back: number, flutes: number, colors: [number, number], side: 1 | -1): Pieces<Surface> {
  const [dark, light] = colors.map((color) => new Color(color));
  const [a, b, c, d] = corners;
  const place = (u: number, v: number, z: number): Point => {
    const spot = [0, 1].map((axis) => (a[axis] * (1 - u) + b[axis] * u) * (1 - v) + (d[axis] * (1 - u) + c[axis] * u) * v);
    const [x, y] = at(spot[0], spot[1]);
    /* the top leans to the middle, the outer end is narrower */
    return [-side * x, y, z * (1 - u * 0.45) * (0.72 + v * 0.28)];
  };
  const face = (z: number) => surface(flutes * 6, 5, (u, v) => {
    const wave = Math.abs(Math.sin(u * Math.PI * flutes));
    return [place(u, v, z + Math.sign(z) * wave * 0.014), dark.clone().lerp(light, wave ** 0.6 * (0.65 + v * 0.35))];
  });
  const roof = surface(10, 5, (u, v) => { const point = place(u, 0, front + (back - front) * v); point[1] += Math.sin(v * Math.PI) * 0.03; return [point, dark.clone().lerp(light, 0.3)]; });
  const edge = (z: number, radius: number) => tube([place(0.02, 1, z), place(0.5, 1.02, z * 1.04), place(1, 1, z), place(1.02, 0.4, z), place(1.05, -0.12, z)], [radius * 0.8, radius, radius, radius * 0.9, 0.006], 5);
  return {
    cloth: [face(front), face(back), roof],
    metal: [edge(front, 0.02), edge(back, 0.02), tube([place(1.03, 0.1, front), place(1.03, 0.05, (front + back) / 2), place(1.03, 0.1, back)], [0.014, 0.02, 0.014], 5), tube([place(0, 0, front), place(0.5, -0.02, front), place(1.04, -0.1, front)], [0.012, 0.012, 0.01], 4)].map((shape) => plain(shape, RIM)),
  };
}

function shoulder(side: 1 | -1): Pieces<Surface> {
  const steel: [number, number] = [0x20261f, 0x4a5248];
  const fan: [number, number] = [0x33241c, 0x86685a];
  return collect(
    plate([[430, 440], [222, 462], [236, 500], [462, 522]], 0.24, -0.26, 1, steel, side),
    plate([[405, 402], [172, 342], [282, 446], [444, 474]], 0.18, -0.22, 7, fan, side),
    plate([[400, 378], [292, 352], [338, 426], [412, 438]], 0.1, -0.14, 5, fan, side),
    { metal: [plain(ball(0.15, 3).scale(1.1, 0.8, 0.95).translate(-side * at(395, 0)[0], at(0, 470)[1], -0.02), 0x3c4038)] },
  );
}

/** The head: a golden skull with a band over its brow, one across it and a dark mask over its mouth */
function head(): Pieces<Surface> {
  const [x, y] = at(567, 262);
  const green: [number, number] = [0x28443c, 0x68887a];
  return {
    skin: [
      skin(ball(0.15, 4).scale(0.9, 1.36, 1.02).translate(x, y + 0.01, 0.02)), skin(tube([at(567, 340, 0.06), at(567, 366, 0.075)], [0.075, 0.045], 10)),
      skin(tube([[x, y + 0.02, 0.16], [x, y - 0.045, 0.19], [x, y - 0.065, 0.17]], [0.012, 0.02, 0.012], 6)), ...both((side) => skin(ball(0.032, 2).translate(x + side * 0.075, y - 0.05, 0.125))),
      /* cracks on the bald top */
      ...[-0.5, 0.15, 0.7].map((turn) => plain(tube([0.1, 0.45, 0.8].map((part, index): Point => [x + Math.sin(turn + part * 0.5) * part * 0.13 + (index % 2) * 0.012, y + 0.012 + Math.cos(part * 1.1) * 0.205, 0.022 + Math.cos(turn) * Math.sin(part * 1.1) * 0.155]), [0.004, 0.005, 0.002], 4), 0x6c4c18)),
    ],
    cloth: [
      sash({ x, y: y + 0.045, z: 0.022, wide: 0.13, deep: 0.148, high: 0.07, lean: -0.012, colors: green, folds: 1, seed: 2 }), sash({ x, y: y + 0.075, z: 0.02, wide: 0.127, deep: 0.147, high: 0.06, lean: 0.045, colors: green, folds: 1, seed: 4 }),
      sash({ x, y: y - 0.095, z: 0.02, wide: 0.122, deep: 0.147, high: 0.1, lean: 0.006, colors: [0x101a18, 0x2f423c], folds: 1, seed: 1 }), sash({ x, y: y - 0.13, z: 0.018, wide: 0.108, deep: 0.13, high: 0.07, lean: -0.01, colors: [0x141f1c, 0x3a5048], folds: 1, seed: 5 }),
      /* the neck is wound as well */
      ...[352, 378, 404, 428].map((height, index) => sash({ x, y: at(0, height)[1], z: -0.01, wide: 0.1 + index * 0.012, deep: 0.095 + index * 0.012, high: 0.075, lean: index % 2 ? 0.014 : -0.012, colors: [0x50503c, 0x9c9880], folds: 1, seed: index })),
    ],
    metal: both((side) => plain(tube([[x + side * 0.02, y + 0.008, 0.18], [x + side * 0.07, y + 0.028, 0.168], [x + side * 0.122, y + 0.03, 0.095]], [0.008, 0.016, 0.008], 5), 0x1c1a14)),
    eyes: both((side) => ball(0.019, 2).scale(1.6, 0.55, 0.6).rotateZ(side * 0.2).translate(x + side * 0.062, y - 0.004, 0.158)),
  };
}

/** Chest and waist: green cloth, a collar of stone with an open front, and the sash with its buckle */
function torso(): Pieces<Surface> {
  const profile = ([[1010, 0.4], [930, 0.375], [860, 0.315], [780, 0.272], [700, 0.265], [610, 0.3], [530, 0.335], [470, 0.3], [430, 0.17], [400, 0.1]] as const).map(([height, radius]): [number, number] => [radius, at(0, height)[1]]);
  const collar = surface(48, 8, (u, v) => {
    const angle = 0.32 + u * (Math.PI * 2 - 0.64);
    const [wide, high] = [0.13 + v ** 0.8 * 0.22, at(0, 372)[1] - v * 0.17 - Math.max(0, Math.cos(angle)) * v * 0.07];
    return [[Math.sin(angle) * wide, high, Math.cos(angle) * wide * 0.74 + 0.0], new Color(0x504c3c).lerp(new Color(0xa09a82), 0.35 + 0.65 * Math.abs(Math.sin(v * Math.PI * 3)))];
  });
  return {
    skin: [skin(sash({ y: at(0, 640)[1], wide: 0.285, deep: 0.2, high: 0.13, folds: 1, seed: 3 })), ...both((side) => skin(ball(0.14, 3).scale(1.05, 0.7, 0.5).translate(side * 0.13, at(0, 560)[1], 0.17)))],
    cloth: [
      tinted(turned(profile, 28).scale(1, 1, 0.7), (_x, y) => [y, [[1.8, 0x3e543e], [2.4, 0x425a48], [2.8, 0x283c32], [3.2, 0x1e2c24]]]), collar,
      sash({ y: at(0, 692)[1], wide: 0.278, deep: 0.2, high: 0.12, lean: -0.02, colors: [DEEP, TEAL], seed: 6 }),
      /* a broad strip of green over its left shoulder */
      ...both((side) => frond([at(570 + side * 160, 480, -0.08), at(570 + side * 100, 560, 0.24), at(570 - side * 20, 640, 0.25), at(570 - side * 110, 700, 0.12)], 0.17, [0, 0, 1], [0x26382c, 0x4a624e], { rows: 14 })),
      sash({ y: at(0, 742)[1], wide: 0.285, deep: 0.21, high: 0.13, lean: -0.05, seed: 2 }), sash({ y: at(0, 815)[1], wide: 0.3, deep: 0.225, high: 0.12, lean: 0.03, seed: 3 }), sash({ y: at(0, 872)[1], wide: 0.335, deep: 0.25, high: 0.11, lean: 0.11, seed: 4 }), sash({ y: at(0, 880)[1], wide: 0.34, deep: 0.252, high: 0.11, lean: -0.11, seed: 5 }),
      sash({ y: at(0, 975)[1], wide: 0.42, deep: 0.33, high: 0.13, lean: 0.02, seed: 7 }),
    ],
    metal: [
      ...both((side) => [
        plain(tube([at(570 + side * 50, 318, 0.1), at(570 + side * 44, 380, 0.13), at(570 + side * 24, 452, 0.24), at(570 + side * 90, 440, 0.25), at(570 + side * 160, 408, 0.15)], [0.01, 0.014, 0.016, 0.014, 0.006], 5), RIM),
        plain(tube([at(572, 470, 0.27), at(570 + side * 70, 474, 0.27), at(570 + side * 165, 440, 0.2)], [0.018, 0.02, 0.008], 6), RIM),
        /* the two clasps beside the buckle */
        plain(ring(0.066, 0.017).scale(1.25, 0.85, 1).rotateZ(side * -0.45).translate(...at(572 + side * 84, 962, 0.33)), BRONZE), plain(ball(0.05, 2).scale(1, 0.85, 0.7).translate(...at(572 + side * 84, 962, 0.32)), 0x3c3828),
        plain(tube([at(572 + side * 30, 918, 0.35), at(572 + side * 58, 948, 0.35), at(572 + side * 122, 1002, 0.29)], [0.024, 0.017, 0.004], 5), BRONZE),
      ]).flat(),
      plain(ring(0.095, 0.024, Math.PI * 1.15).rotateZ(-0.23).translate(...at(574, 925, 0.34)), BRONZE), plain(tube([at(552, 462, 0.28), at(566, 476, 0.3), at(580, 462, 0.28)], [0.008, 0.014, 0.006], 5), RIM),
    ],
  };
}

/** An arm of gold with cuffs and a gauntlet of bronze. The fingers bend towards the curl. */
function arm(line: [Point, Point, Point], thick: number, toward: Point, curl: Point): Pieces<Surface> {
  const [from, elbow, wrist] = line;
  const spot = (a: Point, b: Point, part: number) => a.map((value, axis) => value + (b[axis] - value) * part) as Point;
  const cuff = (a: Point, b: Point, start: number, end: number, first: number, last: number) => [
    tinted(tube([spot(a, b, start), spot(a, b, (start + end) / 2), spot(a, b, end)], [first, (first + last) / 2.08, last], 12), (_x, y) => [(y - 2) / 1.2, STEEL]),
    ...[[start, first], [end, last]].map(([part, radius]) => plain(tube([spot(a, b, part - 0.03), spot(a, b, part), spot(a, b, part + 0.03)], [radius * 1.06, radius * 1.14, radius * 1.06], 12), RIM)),
  ];
  const back = spot(from, wrist, 0.5).map((value, axis) => elbow[axis] - value) as Point;
  const spike = (up: number, reach: number) => plain(tube([elbow, [elbow[0] + back[0] * 0.35, elbow[1] + back[1] * 0.35 + up * 0.4, elbow[2] + back[2] * 0.35], [elbow[0] + back[0] * reach, elbow[1] + back[1] * reach + up, elbow[2] + back[2] * reach]], [thick * 0.8, thick * 0.6, 0.004], 6), BRONZE);
  return {
    skin: [skin(ball(thick * 1.35, 3).translate(...from)), skin(tube([from, spot(from, elbow, 0.5), elbow], [thick * 1.25, thick * 1.3, thick], 12)), skin(tube([elbow, spot(elbow, wrist, 0.4), wrist], [thick, thick * 1.08, thick * 0.7], 12))],
    metal: [...cuff(from, elbow, 0.42, 0.8, thick * 1.34, thick * 1.22), ...cuff(elbow, wrist, 0.4, 0.92, thick * 1.24, thick * 0.98), spike(0.02, 0.62), spike(0.1, 0.5), ...hand(wrist, toward, curl).map((shape) => tinted(shape.deleteAttribute("uv"), (_x, y) => [(y - 1.9) / 1.4, [[0, 0x2c2212], [1, 0x5c4a28]]]))],
  };
}

/** The robe: an outer one of green cloth in torn strips that turn to ochre, a brown one below it, and the wound legs in the open front */
function skirt(): Pieces<Surface> {
  const random = createRandom(61);
  const strips = (count: number, seed: number, low: [number, number], out: number) => Array.from({ length: count }, (_, index) => {
    const angle = 0.5 + ((index + 0.5) / count) * (Math.PI * 2 - 1.0) + (random() - 0.5) * 0.12;
    const [side, front] = [Math.sin(angle), Math.cos(angle)];
    const end = low[0] + random() * (low[1] - low[0]);
    const spot = (radius: number, y: number): Point => [side * radius, y, front * radius * 0.76];
    const drift = Math.sin(index * 2.1 + seed) * 0.05;
    return frond([spot(0.3 + out, 1.9), spot(0.375 + out, 1.7), spot(0.5 + out, 1.1), spot(0.58 + out, 0.5 + end * 0.5), spot(0.63 + out + drift, end)], 0.44, [side, 0, front], index % 3 ? [0x4a6048, 0x4c3e1c] : [0x3a4e3a, 0x3c321a], { rows: 30, teeth: 3, depth: 0.22, fold: 0.12, blunt: 0.4 });
  });
  return {
    cloth: [
      robe([[0.5, 0.34], [0.46, 0.8], [0.38, 1.4], [0.33, 1.9]], 9, 0.42, [[0, 0x3c2a20], [0.5, 0x5c4636], [0.75, 0x302a20], [1, 0x202c24]]),
      robe([[0.62, 0.16], [0.56, 0.7], [0.44, 1.4], [0.36, 1.9]], 10, 0.62, [[0, 0x443416], [0.3, 0x4e4824], [0.6, 0x42543a], [1, 0x445c46]], 0.42, Math.PI * 2 - 0.84),
      ...strips(15, 1, [0.02, 0.42], 0.03), ...strips(11, 4, [0.75, 1.15], 0.05),
      /* the wound legs */
      ...[1130, 1200, 1282].map((height, index) => sash({ y: at(0, height)[1], wide: 0.395 + index * 0.008, deep: 0.31 + index * 0.006, high: 0.12, lean: index % 2 ? 0.02 : -0.02, seed: index + 8, colors: index ? [SHADE, 0xb4ac8c] : [DEEP, 0x345044] })),
      /* what hangs down from the buckle */
      frond([at(572, 905, 0.36), at(530, 1080, 0.42), at(500, 1300, 0.47), at(498, 1480, 0.49), at(545, 1640, 0.5)], 0.2, [0, 0, 1], [CREAM, 0x56684c], { rows: 24, fold: 0.2, blunt: 0.5 }),
      frond([at(580, 900, 0.38), at(578, 1060, 0.46), at(560, 1200, 0.49), at(520, 1300, 0.5)], 0.25, [0, 0, 1], [0xc4b890, 0x948868], { rows: 22, fold: 0.24, blunt: 0.45 }),
      frond([at(590, 900, 0.36), at(592, 1080, 0.43), at(572, 1260, 0.46), at(556, 1392, 0.47)], 0.17, [0.2, 0, 1], [0xb8ac88, 0x8c8464], { rows: 20, fold: 0.2, blunt: 0.45 }),
    ],
  };
}

export function adina(scale: number): Sculpture {
  const cloth = painted({ roughness: 0.86 }, { contrast: 0.7, grain: [1, 0.3, 1] });
  const metal = painted({ roughness: 0.38, metalness: 0.55 }, { contrast: 0.6 });
  const gold = painted({ roughness: 0.42, metalness: 0.4 }, { contrast: 1.1, depth: 1.4 });
  addAura(gold, 0xffc860, 0.1);
  const part = jointed<Surface>({ cloth, metal, skin: gold, eyes: glowing(0x4ab0ff, 2.6) });
  const [chest, neck, crossed] = [at(570, 980), at(567, 380), at(570, 500)];
  /* the left arm lies below the right one, whose fist is at the other side */
  const right = arm([at(368, 505, -0.02), at(440, 625, 0.3), at(728, 536, 0.5)], 0.098, [0.98, 0.05, 0.05], [0, -0.35, -0.9]);
  const left = arm([at(762, 505, -0.02), at(716, 622, 0.26), at(548, 562, 0.36)], 0.095, [-0.95, 0.3, 0], [0, -0.2, -0.95]);
  const hips = both((side) => arm(mirrored([at(395, 625, -0.12), at(266, 676, -0.14), at(388, 800, 0.08)], -side as 1 | -1) as [Point, Point, Point], 0.08, [side * -0.35, -0.9, 0.2], [side * -0.6, 0.1, -0.5]));
  return new Sculpture({
    height: 3.7,
    limbs: [
      { ...part([0, 1.9, 0], all(waving("z", 0.025, 0.9), waving("x", 0.025, 0.7, 1)), skirt()), flames: [{ at: [0.1, -1.9, 0.1], width: 1.5, height: 0.5, colors: [0xb89870, 0x7c5c3c], opacity: 0.25, speed: 0.8 }] },
      {
        motion: all(floating(0, 0.02), waving("y", 0.05, 0.6)), shapes: [], limbs: [{
          ...part(chest, undefined, collect(torso(), ...hips, ...both(shoulder))),
          limbs: [
            /* the crossed arms swing forward together for an attack */
            part(crossed, (limb, { strike }) => void (limb.rotation.x = -strike * 0.6), collect(right, left), chest),
            { ...part(neck, nodding(0.18), head(), chest), flames: both((side) => ({ at: [side * 0.2, 0.02, -0.08] as Point, width: 0.6, height: 0.75, colors: [0x2c2c2c, 0x0c0c0c] as [number, number], opacity: 0.75, speed: 0.7 })) },
          ],
        }],
      },
    ],
  }, scale);
}
