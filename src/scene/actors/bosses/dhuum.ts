/*
 * Dhuum: black steel full of thorns around a body of cold light, which shines between the plates of his chest, his arms and his hips.
 * Two tall horns bend towards each other above his helm. After docs/bosses/real_boss_models/dhuum.png.
 * Places are those of the rest pose of the figure. His scythe is the "Soulscythe" of the weapons.
 */
import { createRandom } from "../../arena/random.ts";
import { ball, bowl, box, cone, join, mirror, plate, ring, sheet, tube, turned } from "../../figure/geometry.ts";
import type { Bone, Part } from "../../figure/armor.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { aroundArm, aroundLeg, edge, line, near, own, owns, ribbon, skin, standing, wrap, type Surface } from "./shapes.ts";

const STEEL = 0x2c3539;
const EDGE = 0x6f8087;
const LIGHT = 0x3fe6cc;
const FLAME = 0x1ce0a4;
const CLOTH = 0x2f8c88;
const FADED = 0x3c5a60;

/** The body of light inside of the steel */
const SOUL = wrap([[1.0, 0.135, 0.125, 0.12], [1.12, 0.14, 0.13, 0.12], [1.25, 0.165, 0.14, 0.15], [1.38, 0.18, 0.14, 0.165], [1.5, 0.11, 0.1, 0.12], [1.56, 0.07, 0.07, 0.08]]);
const CHEST = wrap([[1.2, 0.168, 0.15, 0.15], [1.28, 0.196, 0.172, 0.17], [1.37, 0.212, 0.172, 0.182], [1.46, 0.19, 0.142, 0.17], [1.52, 0.13, 0.11, 0.14]], { swell: (angle, along) => 0.06 * Math.sin(along * Math.PI) * (near(angle, 0.55, 0.4) + near(angle, -0.55, 0.4)) });
const WAIST = wrap([[1.09, 0.158, 0.146, 0.132], [1.03, 0.176, 0.162, 0.156], [0.95, 0.196, 0.172, 0.176], [0.88, 0.2, 0.166, 0.176]], { end: (angle) => -0.05 * near(angle, 0, 0.5) + 0.03 * near(angle, Math.PI / 2, 0.5) + 0.03 * near(angle, -Math.PI / 2, 0.5) });
const UPPER = aroundArm([[0.074, 0.24], [0.076, 0.33], [0.066, 0.44]]);
const FOREARM = aroundArm([[0.062, 0.5], [0.08, 0.56], [0.072, 0.66], [0.056, 0.75]]);
const THIGH = aroundLeg([[0.112, 0.92], [0.116, 0.8], [0.1, 0.66], [0.082, 0.55]], (angle, along) => 0.05 * Math.sin(angle * 5 + along * 2));
const SHIN = aroundLeg([[0.078, 0.55], [0.09, 0.44], [0.08, 0.28], [0.068, 0.12]], (angle) => 0.05 * near(angle, 0, 0.3));

const plated = (bone: Bone, tint: number, build: Part["build"]): Part => ({ bone, finish: "armor", tint, build });
const steel = (bone: Bone, build: Part["build"]): Part => ({ bone, finish: "armor", build });
const steels = (bone: "upper_arm" | "forearm" | "thigh" | "shin" | "foot", build: Part["build"]): Part[] => [steel(`${bone}L`, build), steel(`${bone}R`, () => mirror(build()))];
const edges = (bone: "upper_arm" | "forearm" | "thigh" | "shin" | "foot", build: Part["build"]): Part[] => [plated(`${bone}L`, EDGE, build), plated(`${bone}R`, EDGE, () => mirror(build()))];

const thorn = (points: Point[], radius: number, sides = 6) => tube(points, [radius, radius * 0.82, radius * 0.5, 0.0015], sides);

/** Broad at its foot and flat like a blade, bent along its points */
function horn(points: [Point, Point, Point, Point], width: number, depth: number) {
  const rows = 14;
  return sheet(8, rows, (u, v) => {
    const at = v * 3;
    const index = Math.min(2, Math.floor(at));
    const t = at - index;
    const point = (offset: number) => points[Math.min(3, Math.max(0, index + offset))];
    const [a, b, c, d] = [point(-1), point(0), point(1), point(2)];
    const [x, y, z] = [0, 1, 2].map((axis) => b[axis] + 0.5 * t * (c[axis] - a[axis] + t * (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis] + t * (3 * (b[axis] - c[axis]) + d[axis] - a[axis]))));
    const size = (1 - v) ** 0.75;
    const angle = u * Math.PI * 2;
    return [x + Math.cos(angle) * width * size + 0.001, y + Math.cos(angle) * width * size * 0.3, z + Math.sin(angle) * depth * size];
  });
}

/** A strip of cloth that is torn at its end and at its sides, and drifts to one side */
function tatter(surface: Surface, angle: number, width: number, length: number, drift: number, seed: number) {
  const random = createRandom(seed);
  const teeth = Array.from({ length: 12 }, () => random());
  const [x, y, z] = surface(angle, 1, 0.012);
  return sheet(11, 18, (u, v) => {
    const torn = 0.56 + teeth[Math.min(11, Math.round(u * 11))] * 0.44;
    const down = v * torn;
    const reach = (u - 0.5) * width * (1 + down * 0.35) * (1 - 0.16 * Math.sin(v * 17 + seed) * down);
    const out = 0.05 * Math.sin(u * 8 + seed) * down + down * 0.1;
    const across = reach * Math.cos(angle) + drift * down ** 1.5;
    return [x + across + Math.sin(angle) * out, y - down * length, z - reach * Math.sin(angle) + Math.cos(angle) * out];
  });
}

const helm = () => join(
  turned([[0.088, 1.58], [0.112, 1.64], [0.124, 1.7], [0.118, 1.77], [0.09, 1.83], [0.04, 1.87], [0.002, 1.88]], 12),
  /* the brow over the eyes, which runs out into points at both sides */
  ...both((side) => [
    thorn([[side * 0.01, 1.735, 0.135], [side * 0.075, 1.752, 0.125], [side * 0.15, 1.762, 0.07], [side * 0.27, 1.768, 0.02]], 0.022),
    thorn([[side * 0.03, 1.655, 0.128], [side * 0.09, 1.65, 0.1], [side * 0.15, 1.63, 0.06], [side * 0.22, 1.625, 0.03]], 0.02),
    thorn([[side * 0.1, 1.69, 0.02], [side * 0.16, 1.7, 0], [side * 0.21, 1.72, -0.03], [side * 0.27, 1.71, -0.06]], 0.024),
    horn([[side * 0.075, 1.78, 0.01], [side * 0.2, 1.92, 0.01], [side * 0.19, 2.08, 0.03], [side * 0.045, 2.25, 0.05]], 0.05, 0.028),
    thorn([[side * 0.06, 1.8, 0.09], [side * 0.085, 1.85, 0.1], [side * 0.08, 1.89, 0.1], [side * 0.06, 1.93, 0.09]], 0.016),
  ]).flat(),
  thorn([[0, 1.75, 0.13], [0, 1.86, 0.115], [0, 1.97, 0.09], [0, 2.1, 0.07]], 0.024),
  /* the long beak of the visor */
  plate([[-0.03, 0.09], [0.03, 0.09], [0.04, 0.0], [0.014, -0.1], [0, -0.17], [-0.014, -0.1], [-0.04, 0.0]], 0.02).rotateX(0.08).translate(0, 1.64, 0.142),
);

const eyes = () => join(
  ...both((side) => plate([[side * 0.016, -0.012], [side * 0.05, 0.004], [side * 0.125, 0.04], [side * 0.1, 0.0], [side * 0.05, -0.026]], 0.012).translate(0, 1.7, 0.134)),
  /* the light flows out of them to the sides */
  ...both((side) => [0, 1, 2].map((index) => tube([[side * 0.09, 1.71 + index * 0.008, 0.11], [side * (0.14 + index * 0.012), 1.73 + index * 0.02, 0.07], [side * (0.19 + index * 0.02), 1.722 + index * 0.045, 0.02], [side * (0.22 + index * 0.035), 1.76 + index * 0.05, -0.03]], [0.011, 0.009, 0.005, 0.001], 5))).flat(),
);

/** Two broad plates that meet on the breastbone, open to the neck, over ribs that close around the belly */
const cuirass = () => join(
  ...both((side) => [
    skin(CHEST, { from: side > 0 ? 0.06 : -2.2, to: side > 0 ? 2.2 : -0.06, columns: 26, rows: 8, first: 0.02, last: 0.52 }),
    skin(CHEST, { from: side > 0 ? 0.62 : -2.2, to: side > 0 ? 2.2 : -0.62, columns: 20, rows: 8, first: 0.5, last: 1, lift: 0.003 }),
    /* points along its opening */
    ...[0, 1, 2, 3].map((index) => thorn([[side * (0.16 - index * 0.012), 1.5 - index * 0.045, 0.11 + index * 0.014], [side * (0.115 - index * 0.012), 1.485 - index * 0.045, 0.15 + index * 0.008], [side * (0.075 - index * 0.008), 1.475 - index * 0.045, 0.165 + index * 0.006], [side * (0.03 - index * 0.004), 1.47 - index * 0.05, 0.166 + index * 0.006]], 0.02)),
    ...[0, 1, 2, 3].map((index) => thorn([[side * 0.15, 1.2 - index * 0.042, -0.02], [side * (0.165 - index * 0.006), 1.185 - index * 0.042, 0.07], [side * 0.1, 1.165 - index * 0.042, 0.148], [side * (0.035 + index * 0.004), 1.175 - index * 0.042, 0.156]], 0.021)),
  ]).flat(),
);
const cuirassEdges = () => join(
  ...both((side) => [
    line(CHEST, [[side * 0.05, 0.5], [side * 0.07, 0.28], [side * 0.16, 0.06], [side * 0.7, 0.0], [side * 1.4, 0.04]], [0.003, 0.007, 0.007, 0.005, 0.001], 0.004),
    line(CHEST, [[side * 0.05, 0.52], [side * 0.4, 0.55], [side * 0.62, 0.66], [side * 0.66, 0.98]], [0.004, 0.008, 0.007, 0.002], 0.006),
    line(CHEST, [[side * 0.5, 0.45], [side * 0.9, 0.36], [side * 1.4, 0.44]], [0.001, 0.005, 0.001], 0.003),
  ]).flat(),
);

/** The steel along the spine, with a sharp ridge */
const back = () => join(
  ...[0, 1, 2, 3].map((row) => plate([[-0.1 + row * 0.012, 0.06], [0, 0.1], [0.1 - row * 0.012, 0.06], [0.085 - row * 0.012, -0.06], [0, -0.13], [-0.085 + row * 0.012, -0.06]], 0.02).rotateX(0.12 - row * 0.1).translate(0, 1.44 - row * 0.115, -0.19 + row * 0.014)),
  ...[0, 1, 2, 3, 4, 5].map((row) => cone(0.022, 0.09, 4).rotateX(-2.1).translate(0, 1.5 - row * 0.08, -0.215 + row * 0.012)),
  ...both((side) => [0, 1].map((row) => thorn([[side * 0.05, 1.42 - row * 0.1, -0.2], [side * 0.12, 1.45 - row * 0.1, -0.2], [side * 0.18, 1.42 - row * 0.1, -0.16], [side * 0.21, 1.36 - row * 0.1, -0.09]], 0.024))).flat(),
);

/** Three layers of plates on the shoulder, and a crown of points on its outer end. For the left one. */
const pauldron = () => join(
  bowl(0.155).scale(1.05, 0.72, 1.1).rotateZ(-0.12).translate(0.225, 1.47, -0.05), bowl(0.14).scale(1.1, 0.72, 1.08).rotateZ(-0.45).translate(0.305, 1.45, -0.055), bowl(0.12).scale(1.05, 0.7, 1.05).rotateZ(-0.8).translate(0.38, 1.43, -0.06),
  horn([[0.32, 1.53, -0.05], [0.385, 1.62, -0.05], [0.395, 1.7, -0.05], [0.36, 1.81, -0.05]], 0.05, 0.03),
  thorn([[0.36, 1.52, 0.03], [0.42, 1.58, 0.05], [0.44, 1.64, 0.055], [0.425, 1.7, 0.05]], 0.028), thorn([[0.36, 1.51, -0.13], [0.42, 1.57, -0.16], [0.445, 1.63, -0.17], [0.44, 1.7, -0.165]], 0.028),
  thorn([[0.22, 1.57, 0.03], [0.225, 1.62, 0.055], [0.21, 1.66, 0.06], [0.18, 1.7, 0.05]], 0.022), thorn([[0.43, 1.49, -0.05], [0.49, 1.51, -0.05], [0.53, 1.55, -0.05], [0.55, 1.6, -0.05]], 0.026),
);
const pauldronEdges = () => join(
  ...([[0.155, 1.05, 1.1, -0.12, 0.225, 1.47], [0.14, 1.1, 1.08, -0.45, 0.305, 1.45], [0.12, 1.05, 1.05, -0.8, 0.38, 1.43]] as const).map(([size, wide, deep, lean, x, y]) => ring(size * 1.01, 0.0062).rotateX(Math.PI / 2).scale(wide, 1, deep).rotateZ(lean).translate(x, y, -0.053)),
);

const gauntlet = () => join(
  skin(FOREARM, { columns: 18, rows: 8 }),
  ...[0, 1, 2].map((index) => thorn([[0.62 + index * 0.045, 1.5, -0.07], [0.6 + index * 0.045, 1.56, -0.075], [0.565 + index * 0.045, 1.6, -0.08], [0.51 + index * 0.045, 1.625, -0.085]], 0.024, 5)),
  thorn([[0.6, 1.44, 0.0], [0.57, 1.47, 0.05], [0.53, 1.5, 0.07], [0.47, 1.52, 0.075]], 0.022, 5),
  ball(0.056, 2).scale(1.3, 0.8, 1.05).translate(0.79, 1.45, -0.06),
);

const greave = () => join(
  skin(SHIN, { columns: 20, rows: 10 }),
  /* a crescent of points around the knee */
  ...both((side) => thorn([[0.1, 0.5, 0.1], [0.1 + side * 0.06, 0.505, 0.09], [0.1 + side * 0.105, 0.55, 0.06], [0.1 + side * 0.125, 0.64, 0.05]], 0.03)),
  plate([[-0.045, 0.02], [0, 0.09], [0.045, 0.02], [0.034, -0.05], [0, -0.09], [-0.034, -0.05]], 0.025).translate(0.098, 0.53, 0.092),
  thorn([[0.17, 0.4, -0.04], [0.205, 0.45, -0.06], [0.22, 0.5, -0.075], [0.215, 0.57, -0.09]], 0.026),
);
const claws = () => join(
  box(0.15, 0.09, 0.2).translate(0.098, 0.062, 0.02), ball(0.075, 2).scale(1.1, 0.8, 1.3).translate(0.098, 0.075, 0.06),
  ...[-0.055, 0, 0.055].map((x) => thorn([[0.098 + x, 0.085, 0.1], [0.098 + x * 1.35, 0.085, 0.18], [0.098 + x * 1.55, 0.055, 0.24], [0.098 + x * 1.6, 0.004, 0.27]], 0.036)),
  thorn([[0.098, 0.12, -0.08], [0.098, 0.16, -0.12], [0.098, 0.2, -0.14], [0.098, 0.26, -0.15]], 0.026),
);

/** The plate in front of his hips, with ridges and a chain with a ring */
const tasset = () => join(
  plate([[-0.105, 0.03], [0.105, 0.03], [0.112, -0.2], [0.085, -0.31], [0, -0.35], [-0.085, -0.31], [-0.112, -0.2]], 0.024).translate(0, 0.95, 0.19),
  ...[-0.055, 0, 0.055].map((x) => tube([[x, 0.97, 0.208], [x * 0.9, 0.8, 0.214], [x * 0.7, 0.62, 0.21]], [0.012, 0.012, 0.003], 5)),
);
const chain = () => join(
  ...Array.from({ length: 13 }, (_, index) => {
    const part = index / 12;
    return ring(0.013, 0.0045).scale(1.3, 0.9, 1).rotateX(index % 2 ? 1.3 : 0).rotateZ((part - 0.5) * 1.6).translate(-0.095 + part * 0.19, 0.64 - Math.sin(part * Math.PI) * 0.07, 0.224);
  }),
  ring(0.034, 0.009).translate(0, 0.525, 0.222), ball(0.024, 1).translate(0, 0.585, 0.224),
);

export const DHUUM: Costume = {
  colors: { body: 0x0c1113, joints: 0x06090a, armor: STEEL, cloth: CLOTH, accent: EDGE, glow: FLAME, shine: 0.8 },
  proportions: { spine003: 1.16, head: 0.96, handL: 1.45, handR: 1.45, footL: 1.1, footR: 1.1 },
  dyes: [[/thigh|shin|foot|toe/, 0x121618]],
  parts: [
    steel("head", helm), { bone: "head", finish: "glow", build: eyes },
    plated("head", EDGE, () => join(...both((side) => [tube([[side * 0.028, 1.73, 0.152], [side * 0.036, 1.64, 0.16], [side * 0.012, 1.54, 0.158], [0, 1.475, 0.152]], [0.004, 0.005, 0.004, 0.001], 5), tube([[side * 0.12, 1.8, 0.02], [side * 0.245, 1.93, 0.02], [side * 0.232, 2.08, 0.04], [side * 0.055, 2.24, 0.055]], [0.006, 0.008, 0.006, 0.001], 5)]).flat())),

    own("spine003", LIGHT, () => skin(SOUL, { columns: 28, rows: 14, first: 0.36, last: 1 }), 0.6), own("spine002", LIGHT, () => skin(SOUL, { columns: 28, rows: 8, first: 0, last: 0.5 }), 0.6),
    /* the light is not even: brighter flames rise in it */
    own("spine003", 0xb8fff0, () => join(...[-0.3, -0.1, 0.12, 0.3].map((angle, index) => ribbon(SOUL, [[angle, 0.5], [angle * 0.5 + 0.06 * (index % 2 ? 1 : -1), 0.66], [angle * 1.2, 0.78], [angle * 0.8, 0.9]], [0.01, 0.024, 0.016, 0.002], 0.003))), 0.5),
    steel("spine003", cuirass), plated("spine003", EDGE, cuirassEdges), steel("spine003", back),

    ...steels("upper_arm", () => join(pauldron(), skin(UPPER, { from: -0.9, to: 3.6, columns: 18, rows: 6 }))), ...edges("upper_arm", pauldronEdges),
    ...owns("upper_arm", LIGHT, () => join(skin(UPPER, { from: 3.6, to: 5.4, columns: 8, rows: 6, lift: -0.004 })), 0.55),
    ...owns("forearm", LIGHT, () => join(ball(0.066, 3).scale(1.15, 1, 1).translate(0.485, 1.435, -0.068), ...[0, 1, 2].map((index) => tube([[0.5, 1.49, -0.07 + index * 0.02], [0.47, 1.55, -0.09], [0.5 - index * 0.03, 1.6, -0.1], [0.46 - index * 0.04, 1.66 + index * 0.02, -0.12]], [0.016, 0.012, 0.007, 0.001], 5))), 0.6),
    ...steels("forearm", gauntlet), ...edges("forearm", () => join(edge(FOREARM, 0.04, 0.007), edge(FOREARM, 0.94, 0.006), line(FOREARM, [[0.8, 0.1], [1.4, 0.45], [0.9, 0.85]], 0.005, 0.003))),

    steel("hips", () => join(skin(WAIST, { columns: 40, rows: 8 }), tasset(),
      /* points that stand up around his waist */
      ...[-1.0, -0.55, 0.55, 1.0].map((angle) => standing(plate([[-0.035, -0.05], [0.035, -0.05], [0.03, 0.04], [0, 0.12], [-0.03, 0.04]], 0.014).rotateX(0.25), WAIST, [angle, 0.12], 0.012)),
      ...both((side) => thorn([[side * 0.17, 1.03, 0.06], [side * 0.23, 1.06, 0.07], [side * 0.26, 1.1, 0.07], [side * 0.27, 1.16, 0.06]], 0.026)))),
    plated("hips", EDGE, () => join(edge(WAIST, 0.06, 0.007), edge(WAIST, 1, 0.006), chain(), tube([[-0.112, 0.97, 0.205], [-0.12, 0.76, 0.205], [-0.09, 0.638, 0.205], [0, 0.598, 0.205], [0.09, 0.638, 0.205], [0.12, 0.76, 0.205], [0.112, 0.97, 0.205]], [0.006, 0.006, 0.006, 0.006, 0.006, 0.006, 0.006], 5),
      ...both((side) => tube([[side * 0.02, 0.95, 0.212], [side * 0.07, 1.02, 0.19], [side * 0.05, 1.09, 0.165], [side * 0.1, 1.12, 0.14]], [0.006, 0.01, 0.008, 0.001], 5)))),
    ...owns("thigh", LIGHT, () => join(skin(THIGH, { from: -0.55, to: 0.25, columns: 6, rows: 4, first: 0.02, last: 0.26, lift: 0.004 }), skin(THIGH, { from: 2.3, to: 3.0, columns: 6, rows: 4, first: 0.02, last: 0.3, lift: 0.004 })), 0.55),
    ...steels("thigh", () => join(skin(THIGH, { columns: 24, rows: 10, last: 1 }), standing(plate([[-0.075, 0.1], [0.075, 0.1], [0.088, -0.06], [0, -0.22], [-0.07, -0.06]], 0.022), THIGH, [0.95, 0.3], 0.016), thorn([[0.2, 0.86, 0.02], [0.255, 0.86, 0.02], [0.28, 0.9, 0.01], [0.29, 0.97, 0]], 0.034))),
    ...edges("thigh", () => join(line(THIGH, [[0.3, 0.3], [0.1, 0.55], [0.35, 0.85], [0.9, 0.98]], [0.002, 0.007, 0.006, 0.002], 0.004), standing(tube([[-0.08, 0.1, 0.02], [-0.076, -0.06, 0.02], [0, -0.23, 0.02], [0.092, -0.06, 0.02], [0.08, 0.1, 0.02]], [0.005, 0.005, 0.005, 0.005, 0.005], 5), THIGH, [0.95, 0.3], 0.012))),
    ...steels("shin", greave), ...edges("shin", () => join(edge(SHIN, 0.18, 0.006), edge(SHIN, 0.94, 0.007), line(SHIN, [[0, 0.24], [0.02, 0.6], [0, 0.92]], [0.002, 0.007, 0.003], 0.003))),
    ...steels("foot", claws),

    /* torn cloth that hangs from his hips, grey above and full of light below */
    own("hips", FADED, () => skin(WAIST, { from: Math.PI - 1.15, to: Math.PI + 1.15, columns: 16, rows: 4, first: 0.75, last: 1, lift: 0.014 })),
    own("hips", CLOTH, () => join(tatter(WAIST, 0.0, 0.2, 0.62, 0.03, 11), tatter(WAIST, 0.5, 0.13, 0.52, 0.05, 12), tatter(WAIST, Math.PI, 0.3, 0.76, -0.06, 13), tatter(WAIST, Math.PI + 0.7, 0.24, 0.72, -0.2, 14), tatter(WAIST, Math.PI + 1.2, 0.2, 0.6, -0.34, 15), tatter(WAIST, Math.PI - 0.75, 0.22, 0.66, 0.06, 16)), 0.32),
    { bone: "spine003", finish: "accent", build: () => join(...around(5, (_, index) => ball(0.012, 0).translate((index - 2) * 0.05, 1.52, -0.17))) },
  ],
};
