/* Artsariiv: a spirit one can almost see through, blindfolded under a hood, in rags and fur, with violet light on every edge. After docs/bosses/real_boss_models/artsariiv.png. */
import { ball, box, cone, join, mirror, plate, ring, sheet, tube } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { aroundArm, aroundLeg, bareArms, edge, frame, leaf, line, near, own, owns, ribbon, shell, shoe, skin, standing, wrap, type Place, type Surface } from "./shapes.ts";

const PLUM = 0x4a2c3c;
const NIGHT = 0x2a2148;
const MAROON = 0x5c2036;
const BLOOD = 0x7a2418;
const SILVER = 0xa79ad0;
const LIGHT = 0x5058ff;

const HOOD = shell([0, 1.692, -0.004], { side: 0.119, up: 0.166, down: 0.18, front: 0.138, back: 0.142 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.83 + 0.2 * near(angle, Math.PI / 2, 0.8) + 0.2 * near(angle, -Math.PI / 2, 0.8) + low * low * 0.1; },
  (angle, along) => 0.035 * Math.sin(angle * 9 + along * 5) * (0.3 + along) * 0.6);
const HOOD_BASE = wrap([[1.6, 0.11, 0.09, 0.13], [1.55, 0.118, 0.1, 0.142], [1.505, 0.165, 0.118, 0.165]], { swell: (angle, along) => 0.05 * Math.sin(angle * 8) * along, end: (angle) => -0.03 * near(angle, Math.PI, 0.8) });
const BANDAGE = wrap([[1.755, 0.091, 0.116, 0.112], [1.72, 0.096, 0.122, 0.116], [1.68, 0.094, 0.124, 0.114]]);
const CHEST = wrap([[1.195, 0.145, 0.124, 0.115], [1.26, 0.166, 0.134, 0.145], [1.33, 0.178, 0.138, 0.166], [1.405, 0.186, 0.128, 0.176]], {
  swell: (angle, along) => 0.2 * Math.exp(-(((along - 0.58) / 0.34) ** 2)) * (near(angle, 0.5, 0.42) + near(angle, -0.5, 0.42)),
  end: (angle) => 0.022 * (near(angle, 0.62, 0.35) + near(angle, -0.62, 0.35)) - 0.02 * near(angle, 0, 0.2) - 0.06 * near(angle, Math.PI, 1.1), start: (angle) => -0.02 * near(angle, 0, 0.3) + 0.03 * near(angle, Math.PI, 1),
});
const BELLY = wrap([[1.25, 0.155, 0.124, 0.122], [1.13, 0.125, 0.119, 0.094], [1.05, 0.139, 0.12, 0.112], [0.96, 0.174, 0.134, 0.146]], { swell: (angle, along) => 0.012 * near(angle, 0.3, 0.2) * Math.sin(along * 12) + 0.012 * near(angle, -0.3, 0.2) * Math.sin(along * 12) - 0.02 * near(angle, 0, 0.1) });
const HIPS = wrap([[1.0, 0.166, 0.128, 0.138], [0.92, 0.176, 0.13, 0.144], [0.85, 0.155, 0.104, 0.118], [0.81, 0.05, 0.04, 0.05]]);
const RAGS = wrap([[0.985, 0.174, 0.136, 0.148], [0.82, 0.222, 0.186, 0.204], [0.55, 0.268, 0.224, 0.256], [0.24, 0.31, 0.25, 0.3]], { swell: (angle, along) => 0.05 * along * Math.sin(angle * 9 + along * 3) });
const UPPER = aroundArm([[0.064, 0.24], [0.06, 0.34], [0.057, 0.44]]);
const WRIST = aroundArm([[0.054, 0.56], [0.044, 0.68], [0.041, 0.75]]);
const FUR = aroundLeg([[0.075, 0.45], [0.078, 0.36], [0.076, 0.26], [0.06, 0.15]]);
const ARM = aroundArm([[0.0525, 0.24], [0.0525, 0.3], [0.0475, 0.38], [0.045, 0.46]]);
const FOREARM = aroundArm([[0.0455, 0.48], [0.047, 0.53], [0.0412, 0.64], [0.0345, 0.74]]);
const THIGH = aroundLeg([[0.082, 0.86], [0.078, 0.76], [0.068, 0.62], [0.058, 0.53]]);
const CALF = aroundLeg([[0.056, 0.55], [0.062, 0.46], [0.05, 0.3], [0.036, 0.12]]);

/** A torn strip that hangs down and ends in a point */
const strip = (surface: Surface, angle: number, width: number, last: number, lift: number) => sheet(8, 16, (u, v) => surface(angle + (u - 0.5) * width * (1 - 0.92 * v ** 2.6) + 0.05 * Math.sin(v * 9 + angle * 5) * v, v * last, lift + 0.004 * Math.sin(u * 7)));
/** The next one of a row of numbers from 0 to 1 that looks like chance, but is always the same */
const chance = (seed: number) => { const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return value - Math.floor(value); };
/** A band that winds along a surface and gets wider and narrower, like the pattern of marble */
const vein = (surface: Surface, [angle, along]: Place, reach: number, width: number, seed: number, lift: number) => {
  const slope = (chance(seed) - 0.35) * 0.13;
  return ribbon(surface, Array.from({ length: 6 }, (_, index): Place => { const t = index / 5 - 0.5; return [angle + t * 2 * reach, along + t * slope + 0.01 * Math.sin(index * 1.15 + seed * 3)]; }), [0.001, width, width * (0.3 + chance(seed + 1)), width * (0.5 + 0.7 * chance(seed + 2)), 0.001], lift, 0.0012, 3);
};
/** Light runs across the strips, more of it further down */
const stripes = (angle: number, width: number, last: number, lift: number, count: number) => Array.from({ length: count }, (_, index) => {
  const seed = angle * 10 + index;
  const along = (0.2 + ((index + chance(seed) * 0.7) / count) ** 0.8 * 0.68) * last;
  const reach = width * 0.42 * (1 - 0.92 * (along / last) ** 2.6);
  return vein(RAGS, [angle + (chance(seed + 5) - 0.5) * reach * 0.7, along], reach * (0.55 + 0.4 * chance(seed + 3)), 0.006 + 0.014 * chance(seed + 4), seed, lift + 0.006);
});
/** Darker patches all over the skin */
const marbled = (surface: Surface, count: number, from = 0, to = 1) => join(...Array.from({ length: count }, (_, index) => vein(surface, [index * 2.4, from + ((index + 0.5) / count) * (to - from)], 0.5 + 0.5 * chance(index + 40), 0.012 + 0.018 * chance(index + 50), index + 60, 0.0012)));
const NIGHT_STRIPS = [[0.02, 0.5, 0.74], [1.15, 0.7, 0.7], [1.75, 0.8, 0.8], [2.6, 0.7, 0.86], [3.5, 0.75, 0.8], [4.3, 0.7, 0.66]] as const;
const RED_STRIPS = [[0.42, 0.42, 0.95], [-0.38, 0.3, 0.8], [2.2, 0.6, 1.0], [3.05, 0.7, 1.05], [3.95, 0.6, 0.94]] as const;

export const ARTSARIIV: Costume = {
  colors: { body: PLUM, joints: 0x3c2440, armor: SILVER, cloth: NIGHT, accent: MAROON, glow: LIGHT, shine: 0.75 },
  slim: 0.011, narrow: 0.93, openHands: 0.05, aura: { color: LIGHT, shine: 1.05 },
  dyes: [[/thigh/, 0x543a3c], [/shin/, 0x4c2034], [/foot|toe/, 0x1a1626], [/forearm/, 0x5c4048], [/hand|f_|thumb/, 0x6e4c52], [/spine00[12]|spine$|hips/, 0x5c4040], [/upper_arm|shoulder/, 0x48222f]],
  parts: [
    /* the face below the bandage */
    own("head", 0x4a3036, () => join(tube([[0, 1.708, 0.113], [0, 1.678, 0.127], [0, 1.662, 0.132]], [0.006, 0.0085, 0.011], 7), ...both((side) => ball(0.0075, 1).translate(side * 0.01, 1.662, 0.123)))),
    own("head", 0x8a4454, () => join(tube([[-0.024, 1.636, 0.112], [-0.008, 1.641, 0.123], [0, 1.638, 0.124], [0.008, 1.641, 0.123], [0.024, 1.636, 0.112]], [0.0018, 0.005, 0.004, 0.005, 0.0018], 6), tube([[-0.02, 1.633, 0.113], [0, 1.626, 0.122], [0.02, 1.633, 0.113]], [0.002, 0.007, 0.002], 6))),
    own("head", 0x6e2c3a, () => join(skin(BANDAGE, { rows: 6, columns: 36 }), ...[[0.1, 0.3], [0.42, 0.2], [0.8, 0.62]].map(([from, to]) => ribbon(BANDAGE, around(17, (angle): Place => [(angle * 17) / 16, from! + (to! - from!) * (0.5 - 0.5 * Math.cos(angle * 1.06))]), 0.022, 0.002, 0.003)))),
    own("head", 0x4c1c2a, () => join(...[0.18, 0.5, 0.74, 0.95].map((along, index) => line(BANDAGE, [[-1.5, along + 0.1], [-0.5, along - 0.05], [0.4, along + (index % 2 ? 0.08 : -0.08)], [1.5, along]], [0.0012, 0.0022, 0.0022, 0.0012], 0.0045)))),
    /* red hair, over the forehead and down the back */
    own("head", BLOOD, () => join(
      ...[-0.07, -0.045, -0.02, 0.012, 0.04, 0.066].map((x, index) => tube([[x * 0.4 + 0.02, 1.835, 0.07], [x * 0.8 + 0.01, 1.812, 0.108], [x, 1.775 - (index % 2) * 0.012, 0.117 - Math.abs(x) * 0.25]], [0.014, 0.015, 0.002], 7)),
    )),
    own("spine003", 0x5e1828, () => join(...Array.from({ length: 11 }, (_, index) => { const x = (index - 5) * 0.017; const end = 1.33 - ((index * 7) % 5) * 0.026 + Math.abs(x) * 0.5; return tube([[x * 0.8, 1.61, -0.132], [x * 1.15, 1.52, -0.176 + Math.abs(x) * 0.2 - (index % 2) * 0.008], [x * 1.2 + 0.006 * Math.sin(index * 4), (1.52 + end) / 2, -0.2 + Math.abs(x) * 0.22 - (index % 2) * 0.01], [x * 0.85 + (chance(index) - 0.5) * 0.03, end, -0.19]], [0.012, 0.019, 0.015, 0.0008], 6); }))),
    { bone: "head", finish: "cloth", build: () => skin(HOOD, { columns: 60, rows: 20 }) },
    { bone: "spine003", finish: "cloth", build: () => skin(HOOD_BASE, { columns: 56, rows: 10, from: 0.25, to: Math.PI * 2 - 0.25 }) },
    { bone: "head", finish: "glow", build: () => join(edge(HOOD, 0, 0.0058, { steps: 48 }), ...Array.from({ length: 13 }, (_, index) => { const angle = (index - 6) * 0.42; return line(HOOD, [[angle, 0.12 + (index % 3) * 0.08], [angle + 0.12, 0.3 + (index % 3) * 0.08], [angle - 0.05, 0.46 + (index % 2) * 0.12]], [0.001, 0.0035, 0.0008], 0.001); })) },
    { bone: "spine003", finish: "glow", build: () => join(edge(HOOD_BASE, 1, 0.0045, { from: 0.25, to: Math.PI * 2 - 0.25, steps: 48 }), ...both((side) => line(HOOD_BASE, [[side * 0.25, 0], [side * 0.25, 1]], 0.0045))) },

    /* a laced top with straps that cross behind */
    { bone: "spine003", finish: "accent", build: () => join(skin(CHEST, { columns: 64, rows: 16 }), ...both((side) => [
      tube([[side * 0.115, 1.4, 0.128], [side * 0.14, 1.49, 0.062], [side * 0.142, 1.525, -0.03], [side * 0.1, 1.47, -0.15], [side * 0.03, 1.36, -0.182]], [0.013, 0.011, 0.011, 0.01, 0.01], 7),
      ...[0.35, 0.16].map((angle) => standing(leaf(0.03, 0.075, 0.004), CHEST, [side * angle, 0.05], 0.004)),
    ]).flat()) },
    { bone: "spine003", finish: "glow", build: () => join(edge(CHEST, 1, 0.0045, { steps: 60 }), edge(CHEST, 0, 0.005, { steps: 60 }), ribbon(CHEST, [[0, 0.02], [0, 0.5], [0, 0.98]], 0.013, 0.006, 0.005), ...both((side) => line(CHEST, [[side * 0.95, 0.95], [side * 1.0, 0.5], [side * 0.7, 0.12], [side * 0.15, 0.04]], [0.002, 0.0045, 0.0045, 0.002], 0.003)), ...both((side) => line(CHEST, [[Math.PI - side * 0.9, 0.3], [Math.PI, 0.55], [Math.PI + side * 0.9, 0.85]], 0.004))) },
    own("spine003", 0x4c1428, () => join(...both((side) => [0.3, 0.5, 0.7].map((along, index) => line(CHEST, [[side * 0.12, along], [side * 0.45, along + 0.07 - index * 0.05], [side * 0.85, along + 0.02]], [0.0014, 0.003, 0.001], 0.001))).flat())),

    /* the waist */
    own("spine002", 0x5c4040, () => skin(BELLY, { columns: 40, rows: 12 })), own("spine002", 0x33222a, () => join(...both((side) => [0.3, 0.42, 0.54, 0.66].map((along, index) => ribbon(BELLY, [[side * 1.5, along - 0.08], [side * 0.95, along], [side * (0.3 + (index % 2) * 0.12), along - 0.05]], [0.002, 0.012, 0.001], 0.0004, 0.0006, 2))).flat())),

    /* rags, and a sash of leather over her right hip */
    { bone: "hips", finish: "cloth", build: () => join(skin(HIPS, { rows: 10 }), ...NIGHT_STRIPS.map(([angle, width, last]) => strip(RAGS, angle, width, last, 0.004))) },
    own("hips", 0x4c2a34, () => join(...RED_STRIPS.map(([angle, width, last]) => strip(RAGS, angle, width, last, -0.006)))),
    { bone: "hips", finish: "glow", build: () => join(...NIGHT_STRIPS.flatMap(([angle, width, last]) => stripes(angle, width, last, 0.004, 8)), ...RED_STRIPS.flatMap(([angle, width, last]) => stripes(angle, width * 0.9, last, -0.006, 6))) },
    own("hips", 0x2c1c22, () => join(...[0, 0.075, 0.15].map((down, index) => ribbon(RAGS, [[-0.15 - index * 0.1, 0.02 + down * 0.4], [-0.9, 0.12 + down], [-1.6, 0.26 + down], [-2.1, 0.3 + down], [-2.9, 0.1 + down * 0.6]], [0.03, 0.05, 0.056, 0.05, 0.03], 0.016 - index * 0.003, 0.007)))),
    own("hips", 0x7c6050, () => ribbon(RAGS, [[0.25, 0.03], [0.9, 0.12], [1.7, 0.14], [2.6, 0.08], [3.2, 0.04]], 0.026, 0.012, 0.004)),
    { bone: "hips", finish: "armor", build: () => join(
      ...around(14, (angle) => (Math.abs(Math.sin(angle / 2)) < 0.3 ? [] : [standing(frame([[-0.016, 0.022], [0.016, 0.022], [0.025, 0], [0.012, -0.024], [-0.012, -0.024], [-0.025, 0]], 0.0048), RAGS, [angle, 0.04], 0.014)])).flat(),
      ...both((side) => standing(tube([[side * 0.006, 0.03, 0], [side * 0.05, 0.026, 0], [side * 0.062, -0.012, 0], [side * 0.036, -0.056, 0], [side * 0.006, -0.05, 0], [side * 0.004, 0.0, 0]], [0.005, 0.0065, 0.0065, 0.0065, 0.0055, 0.004], 7), RAGS, [0, 0.04], 0.018)),
      ...([[-0.52, 0.19], [-0.68, 0.26]] as const).flatMap(([angle, along]) => [0.026, 0.014].map((size) => standing(ring(size, 0.0045), RAGS, [angle, along], 0.026))),
    ) },

    /* bare limbs with the pattern of marble */
    ...bareArms(0x5c4048, 0.82), ...owns("thigh", 0x5a4040, () => join(skin(THIGH), ball(0.058, 3).translate(0.094, 0.53, 0.004))),
    ...owns("upper_arm", 0x33222a, () => marbled(ARM, 7)), ...owns("forearm", 0x33222a, () => marbled(FOREARM, 8, 0, 0.75)), ...owns("thigh", 0x33222a, () => marbled(THIGH, 11)),

    /* bands with blades on the arms, rings on the wrists */
    ...owns("upper_arm", 0x35182a, () => ribbon(UPPER, around(13, (angle): Place => [(angle * 13) / 12, 0.62]), 0.068, 0.003, 0.004)),
    own("upper_armL", 0x4a2030, () => join(...[-0.45, 0.35, 1.1].map((turn, index) => standing(plate([[-0.016, 0], [0.016, 0], [0.012, 0.06], [0.026 - index * 0.02, 0.15 - index * 0.02], [-0.01, 0.075]], 0.008).rotateX(1.05).rotateZ(-turn * 0.8), UPPER, [Math.PI / 2 + turn * 0.7, 0.5 + index * 0.1], 0.004)))),
    own("upper_armR", 0x4a2030, () => mirror(join(...[0, 0.8].map((turn, index) => standing(plate([[-0.014, 0], [0.014, 0], [0.01, 0.05], [0.018, 0.11 - index * 0.02], [-0.01, 0.06]], 0.008).rotateX(1.05).rotateZ(-turn), UPPER, [Math.PI / 2 + turn * 0.7, 0.55 + index * 0.1], 0.004))))),
    ...owns("forearm", SILVER, () => join(...[0.62, 0.76, 0.9].map((along) => edge(WRIST, along, 0.006, { lift: 0.007, steps: 20 })))),

    /* boots of fur below a rolled edge, and a skull on the right one */
    ...owns("shin", 0x481c2c, () => skin(CALF, { columns: 20 })),
    ...([0x2a1018, 0x4a1e26] as const).flatMap((tint, shade) => owns("shin", tint, () => join(...Array.from({ length: 6 }, (_, row) => around(19, (angle, index) => ((row + index) % 2 === shade ? [standing(leaf(0.028, 0.11 + ((index * 5 + row) % 4) * 0.012, 0.004, 0.012).rotateX(-0.05).rotateZ(((index * 3 + row) % 5 - 2) * 0.07), FUR, [angle + row * 0.21, 0.02 + row * 0.13], 0.002)] : [])).flat()).flat()))),
    ...owns("shin", 0x5a2a3c, () => edge(FUR, 0, 0.0145, { steps: 22, sides: 9, lift: 0.004 })), ...owns("shin", SILVER, () => join(...[-1.1, 0.9, 2.2, 3.6].map((angle) => standing(cone(0.01, 0.05, 5).rotateX(0.5), FUR, [angle, 0], 0.018)))),
    own("shinR", 0x7a5470, () => mirror(join(standing(plate([[-0.05, 0.05], [-0.03, 0.036], [0, 0.06], [0.03, 0.036], [0.05, 0.05], [0.046, -0.01], [0.022, -0.045], [0, -0.09], [-0.022, -0.045], [-0.046, -0.01]], 0.018), FUR, [0, 0.02], 0.028), ...both((side) => standing(ring(0.0155, 0.0055), FUR, [side * 0.26, 0.0], 0.046)), ...both((side) => standing(tube([[side * 0.04, 0.02, 0], [side * 0.075, 0.045, 0], [side * 0.085, 0.09, 0]], [0.013, 0.01, 0.001], 6), FUR, [0, 0.04], 0.03))))),
    ...owns("foot", 0x1b1728, () => shoe(0.13)), ...owns("foot", 0x4a3868, () => ring(0.047, 0.0075).rotateX(Math.PI / 2 + 0.15).translate(0.092, 0.115, -0.032)),

    /* small lights that hang in the air around her */
    own("spine002", 0xe8dcff, () => join(...([[-0.16, 1.6, 0.2, 1], [0.27, 1.44, 0.16, 0.9], [0.46, 0.86, -0.12, 0.5], [-0.46, 0.9, -0.05, 0.6], [0.4, 1.72, -0.16, 0.5], [-0.4, 1.36, -0.16, 0.45]] as [...Point, number][]).map(([x, y, z, size]) => join(ball(0.01 * size, 1), box(0.085 * size, 0.0032, 0.0032), box(0.0032, 0.085 * size, 0.0032), box(0.045 * size, 0.0025, 0.0025).rotateZ(Math.PI / 4), box(0.045 * size, 0.0025, 0.0025).rotateZ(-Math.PI / 4)).translate(x, y, z))), 1.6),
  ],
};
