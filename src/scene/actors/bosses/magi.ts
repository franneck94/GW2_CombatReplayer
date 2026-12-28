/* Ai, Arkk, Artsariiv, Ankka and Dagda, after the pictures in docs/bosses/real_boss_models */
import { pair, type Finish, type Part } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import type { Costume, LookTable, Move } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { belt, boots, face, gloves, sleeves, top, trousers } from "./clothes.ts";

/** Something with a color of its own */
const own = (bone: Part["bone"], tint: number, build: Part["build"], shine?: number): Part => ({ bone, finish: shine ? "glow" : "cloth", tint, shine, build });

/** A long panel of cloth that hangs from the belt, in front (1) or behind (-1) */
const panel = (width: number, length: number, side: number) => plate([[-width, 0], [width, 0], [width * 1.1, -length * 0.88], [0, -length], [-width * 1.1, -length * 0.88]], 0.01).rotateX(-0.12 * side).translate(0, 1.01, 0.172 * side);
/** From the hips to the chest, without anything on the shoulders */
const bodice = (finish: Finish): Part[] => [
  { bone: "spine002", finish, build: () => turned([[0.17, 0.97], [0.156, 1.06], [0.158, 1.16], [0.182, 1.26]], 16).scale(1, 1, 0.84) },
  { bone: "spine003", finish, build: () => join(turned([[0.158, 1.12], [0.17, 1.2], [0.19, 1.3], [0.194, 1.375]], 16).scale(1, 1, 0.8), ...both((side) => ball(0.082, 2).scale(1, 0.95, 0.75).translate(side * 0.078, 1.335, 0.11))) },
];
/** Hair or a cloth that ends above the brows and reaches down to the neck behind */
const crown = (thickness = 0) => bowl(0.146 + thickness, Math.PI * 0.56).rotateX(-0.62).scale(0.96, 1.06, 1.04).translate(0, 1.695, -0.014);
const pointedEars = () => join(...both((side) => cone(0.026, 0.13, 6).scale(1, 1, 0.45).rotateZ(-side * 0.75).rotateY(side * 0.5).translate(side * 0.15, 1.725, -0.02)));

/* ---------------------------------------------------------------- Ai */

/** Violet silk with green edges, bare shoulders under a collar of feathers, and two swords */
function keeper(skin: number, hair: number, iris: number, silk: number, dark: number, edge: number, feathers: number, light: number): Costume {
  return {
    colors: { body: skin, joints: skin, armor: edge, cloth: silk, accent: dark, glow: light, shine: 1.2 },
    slim: 0.014, narrow: 0.92, upright: 0.35, openHands: 0.1,
    dyes: [[/thigh|shin/, dark], [/foot|toe/, silk]],
    parts: [
      ...face({ skin, iris, lips: 0x9a4a50, brows: hair }), own("head", skin, pointedEars),
      own("head", hair, () => join(crown(), ball(0.062, 2).scale(1, 0.85, 1).translate(0, 1.85, -0.1), ring(0.05, 0.016).rotateX(1.1).translate(0, 1.835, -0.085), ...both((side) => tube([[side * 0.07, 1.79, 0.09], [side * 0.122, 1.71, 0.075], [side * 0.116, 1.57, 0.07]], [0.026, 0.02, 0.003], 6)))),
      ...bodice("cloth"),
      /* the corset with its green edges */
      { bone: "spine002", finish: "accent", build: () => turned([[0.176, 0.96], [0.162, 1.06], [0.164, 1.15], [0.176, 1.2]], 16).scale(1, 1, 0.86) },
      { bone: "spine002", finish: "armor", build: () => join(ring(0.176, 0.008).scale(1, 0.86, 1).rotateX(Math.PI / 2).translate(0, 1.2, 0), ...both((side) => join(tube([[side * 0.13, 1.1, 0.105], [side * 0.07, 1.03, 0.15], [0, 0.94, 0.17]], [0.016, 0.02, 0.012], 5), tube([[side * 0.1, 1.17, 0.13], [side * 0.05, 1.19, 0.152], [0, 1.15, 0.158]], [0.008, 0.012, 0.008], 5), tube([[side * 0.12, 1.08, -0.11], [side * 0.06, 1.0, -0.15], [0, 0.95, -0.165]], [0.014, 0.018, 0.01], 5)))) },
      /* the collar: two rows of feathers below a high neck */
      own("spine003", feathers, () => join(...around(26, (angle, index) => plate([[-0.022, 0], [0.022, 0], [0.028, 0.09], [0, 0.15 + (index % 2) * 0.02], [-0.028, 0.09]], 0.008).rotateX(Math.PI / 2 + 0.42).translate(0, 1.49, 0.13).rotateY(angle).scale(1.16, 1, 0.82)))),
      { bone: "spine003", finish: "cloth", build: () => join(turned([[0.245, 1.47], [0.18, 1.505], [0.085, 1.515], [0.075, 1.58], [0.082, 1.6]], 20).scale(1.04, 1, 0.76)) },
      { bone: "spine003", finish: "armor", build: () => join(ring(0.246, 0.01).scale(1.04, 0.76, 1).rotateX(Math.PI / 2).translate(0, 1.472, 0), ring(0.082, 0.007).scale(1.04, 0.8, 1).rotateX(Math.PI / 2).translate(0, 1.6, 0), ...both((side) => tube([[side * 0.03, 1.57, 0.065], [side * 0.09, 1.51, 0.11], [side * 0.2, 1.49, 0.09]], [0.007, 0.01, 0.006], 5))) },
      /* the sleeves begin below the shoulders */
      ...pair("upper_arm", "cloth", () => turned([[0.066, 0], [0.09, 0.05], [0.086, 0.13], [0.062, 0.17]], 12).rotateZ(-Math.PI / 2).translate(0.27, 1.46, -0.01)),
      ...pair("upper_arm", "armor", () => join(...[0.275, 0.435].map((x) => ring(0.066, 0.008).rotateY(Math.PI / 2).translate(x, 1.46, -0.01)))),
      ...pair("forearm", "armor", () => join(rod(0.056, 0.047, 0.1, 9).rotateZ(-Math.PI / 2).translate(0.55, 1.46, -0.02), ring(0.055, 0.01).rotateY(Math.PI / 2).translate(0.69, 1.46, -0.02), tube([[0.58, 1.515, -0.02], [0.63, 1.52, -0.02], [0.69, 1.51, -0.02]], [0.02, 0.012, 0.008], 5))),
      ...pair("forearm", "cloth", () => ball(0.032, 2).scale(1.3, 0.5, 1).translate(0.55, 1.512, -0.02)),
      /* the skirt is open at the left leg and has a panel with a tassel */
      { bone: "hips", finish: "cloth", build: () => join(panel(0.09, 0.62, 1), panel(0.11, 0.6, -1)) },
      { bone: "hips", finish: "armor", build: () => join(...both((side) => tube([[side * 0.09, 1.0, 0.185], [side * 0.095, 0.72, 0.218], [side * 0.099, 0.47, 0.247]], [0.006, 0.006, 0.006], 4)), tube([[-0.09, 0.56, 0.244], [0, 0.52, 0.252], [0.09, 0.56, 0.244]], [0.012, 0.016, 0.012], 5), ball(0.024, 2).translate(0, 0.51, 0.255), cone(0.032, 0.13, 8).translate(0, 0.43, 0.258), ...both((side) => cone(0.015, 0.08, 6).translate(side * 0.12, 0.86, 0.17))) },
      /* a cloud and waves on the panel */
      { bone: "hips", finish: "accent", build: () => join(...[[0.02, 0.74, 0.05], [-0.045, 0.69, 0.04], [0.045, 0.65, 0.045], [-0.02, 0.62, 0.04]].map(([x, y, radius]) => join(ring(radius!, 0.006), ring(radius! * 0.5, 0.005)).rotateX(-0.12).translate(x!, y!, 0.212 + (0.74 - y!) * 0.12))) },
      ...pair("thigh", "accent", () => turned([[0.17, 1.0], [0.19, 0.86], [0.21, 0.62], [0.215, 0.46]], 14, 0.9, Math.PI - 0.75).scale(0.94, 1, 0.94)),
      belt("armor", 0.014), { bone: "hips", finish: "accent", build: () => turned([[0.04, 0.83], [0.15, 0.86], [0.176, 0.95], [0.168, 1.05]], 14).scale(1, 1, 0.86) },
      ...pair("thigh", "armor", () => tube([[0.172, 0.78, 0.02], [0.182, 0.66, 0.02], [0.165, 0.53, 0.01]], [0.006, 0.018, 0.005], 5)),
      ...pair("foot", "accent", () => join(box(0.09, 0.07, 0.2).translate(0.1, 0.045, 0.03), ball(0.045, 1).scale(1, 0.7, 1.2).translate(0.1, 0.04, 0.13))),
      ...pair("foot", "armor", () => join(box(0.096, 0.02, 0.27).translate(0.1, 0.012, 0.045), ring(0.056, 0.01).rotateX(Math.PI / 2).translate(0.1, 0.12, -0.01))),
      ...pair("shin", "cloth", () => join(...[0, 1, 2].map((step) => ball(0.026, 1).translate(0.155 - step * 0.004, 0.13 + step * 0.04, -0.03 - step * 0.01)))),
    ],
  };
}
const AI = keeper(0xd6ab8e, 0x191b22, 0x4a3a30, 0x48246a, 0x2c1636, 0x3f7d58, 0x8a7560, 0x9a5cff);
/** Her sorrow takes over: the same clothes almost in black, with pale skin and eyes that glow violet. */
const AI_DARK = keeper(0x8f86a0, 0x0d0c14, 0xd08aff, 0x25143c, 0x120c1c, 0x6a3ab0, 0x2e2638, 0xb06cff);

/* ---------------------------------------------------------------- the two asura */


/** Wide ears that point to the side and hang down at the tip. `droop` is how far, in meters. */
const asuraEars = (reach: number, droop: number) => join(...both((side) => tube([[side * 0.1, 1.71, -0.01], [side * (0.1 + reach * 0.5), 1.75, -0.03], [side * (0.1 + reach * 0.92), 1.72 - droop * 0.35, -0.04], [side * (0.1 + reach), 1.7 - droop, -0.02]], [0.05, 0.068, 0.045, 0.004], 9).scale(1, 1, 0.6)));
/** The large flat head of an asura: big eyes far apart, a flat nose and a wide mouth */
const asuraFace = (skin: number, iris: [number, number], shine: number): Part[] => [
  own("head", skin, () => join(ball(0.128, 3).scale(1.12, 0.92, 0.96).translate(0, 1.685, 0.004), ball(0.022, 2).scale(1.25, 0.7, 0.8).translate(0, 1.652, 0.126))),
  own("head", 0xe8e2dc, () => join(...both((side) => ball(0.026, 2).scale(1.2, 0.85, 0.5).rotateY(side * 0.4).translate(side * 0.058, 1.69, 0.108)))),
  ...iris.map((tint, index) => { const side = index ? 1 : -1; return own("head", tint, () => ball(0.021, 2).scale(1, 1.05, 0.5).rotateY(side * 0.4).translate(side * 0.06, 1.69, 0.117), shine); }),
  own("head", 0x120c10, () => join(...both((side) => ball(0.008, 1).scale(0.8, 1.4, 0.6).translate(side * 0.063, 1.69, 0.127)))),
  own("head", 0x8a6664, () => tube([[-0.05, 1.616, 0.098], [0, 1.622, 0.117], [0.05, 1.616, 0.098]], [0.003, 0.005, 0.003], 5)),
];
const asuraFeet = (tint: number): Part[] => both((side) => own(side > 0 ? "footL" : "footR", tint, () => join(box(0.1, 0.07, 0.17).translate(side * 0.1, 0.045, 0.02), ...[-0.038, 0, 0.038].map((x) => ball(0.026, 1).scale(1, 0.95, 1.7).translate(side * 0.1 + x, 0.032, 0.12)))));

/* ---------------------------------------------------------------- Arkk */

/** Pale, with dark red hair, a black shirt without sleeves and plates of red metal on the gloves and the boots */
const ARKK: Costume = {
  colors: { body: 0xcfc4c0, joints: 0xcfc4c0, armor: 0xc05a50, cloth: 0x12141f, accent: 0x3a1216, glow: 0xbfe4ff, shine: 1.2 },
  proportions: { head: 1.8, thighL: 0.74, thighR: 0.74, footL: 1.6, footR: 1.6, handL: 1.2, handR: 1.2 },
  dyes: [[/thigh|shin|hips/, 0x3a1216], [/foot|toe|hand|f_|thumb/, 0x15121a], [/spine/, 0x12141f]],
  parts: [
    ...asuraFace(0xd4cac6, [0xff2a1c, 0xff2a1c], 1.6), own("head", 0xd4cac6, () => asuraEars(0.15, 0.03)),
    /* the hair is short behind and hangs in strands beside the face */
    own("head", 0x3a1018, () => join(crown(0.012), ball(0.125, 2).scale(1.1, 1.05, 0.7).translate(0, 1.69, -0.065), ...both((side) => join(tube([[side * 0.03, 1.82, 0.07], [side * 0.1, 1.79, 0.1], [side * 0.132, 1.7, 0.085], [side * 0.112, 1.57, 0.08]], [0.03, 0.036, 0.028, 0.003], 6), tube([[side * 0.02, 1.83, 0.06], [side * 0.07, 1.8, 0.115], [side * 0.098, 1.73, 0.118]], [0.028, 0.024, 0.003], 6))))),
    own("head", 0x5c2430, () => join(...[-0.02, 0.012].map((x) => tube([[x * 0.6, 1.835, 0.05], [x, 1.8, 0.115], [x * 1.6, 1.72, 0.134]], [0.012, 0.009, 0.002], 5)), ...[-0.07, -0.025, 0.025, 0.07].map((x) => tube([[x * 0.5, 1.85, 0.02], [x, 1.852, -0.05], [x * 1.25, 1.76, -0.145]], [0.004, 0.013, 0.004], 5)))),
    ...bodice("cloth").slice(0, 1),
    { bone: "spine003", finish: "cloth", build: () => join(turned([[0.158, 1.1], [0.17, 1.2], [0.196, 1.31], [0.19, 1.4], [0.13, 1.45]], 16).scale(1, 1, 0.82), ...both((side) => tube([[side * 0.12, 1.42, 0.1], [side * 0.13, 1.505, 0], [side * 0.12, 1.42, -0.11]], [0.034, 0.03, 0.034], 6))) },
    ...trousers("accent"), ...pair("shin", "accent", () => rod(0.085, 0.074, 0.3, 10).translate(0.098, 0.37, 0)), belt("armor", 0.015),
    /* the gloves: the right one is long and has the larger plates */
    ...gloves("cloth"),
    { bone: "forearmR", finish: "cloth", build: () => turned([[0.06, 0], [0.07, 0.12], [0.092, 0.24]], 12).rotateZ(-Math.PI / 2).translate(-0.73, 1.46, -0.02) },
    own("forearmR", 0xd8ccb0, () => ring(0.092, 0.014).rotateY(Math.PI / 2).translate(-0.49, 1.46, -0.02)),
    { bone: "forearmR", finish: "armor", build: () => join(plate([[0, 0.075], [0.055, 0.03], [0.04, -0.05], [0, -0.09], [-0.04, -0.05], [-0.055, 0.03]], 0.03).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-0.58, 1.555, -0.02), ...[-0.52, -0.66].map((x) => ring(0.084, 0.012).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)), box(0.09, 0.02, 0.05).translate(-0.72, 1.535, -0.02), cone(0.03, 0.09, 4).translate(-0.5, 1.6, -0.02)) },
    { bone: "forearmR", finish: "glow", build: () => ball(0.018, 1).scale(1, 0.6, 1).translate(-0.58, 1.575, -0.02) },
    { bone: "forearmL", finish: "armor", build: () => join(ring(0.066, 0.013).rotateY(Math.PI / 2).translate(0.62, 1.46, -0.02), plate([[0, 0.05], [0.04, 0], [0, -0.05], [-0.04, 0]], 0.025).rotateX(-Math.PI / 2).translate(0.63, 1.53, -0.02)) },
    { bone: "forearmL", finish: "glow", build: () => ball(0.014, 1).translate(0.63, 1.546, -0.02) },
    /* the boots */
    ...asuraFeet(0x1a1519),
    ...pair("shin", "cloth", () => turned([[0.085, 0.1], [0.1, 0.16], [0.108, 0.23]], 12).translate(0.098, 0, 0)),
    ...pair("shin", "armor", () => join(ring(0.106, 0.014).rotateX(Math.PI / 2).translate(0.098, 0.19, 0), plate([[-0.075, -0.05], [0.075, -0.05], [0, 0.08]], 0.025).rotateX(-0.35).translate(0.098, 0.19, 0.115), box(0.16, 0.022, 0.03).translate(0.098, 0.12, 0.13))),
    ...pair("shin", "glow", () => join(...[-0.026, 0, 0.026].map((x) => ball(0.011, 1).translate(0.098 + x, 0.175 + (x ? 0 : 0.026), 0.137)))),
  ],
};

/* ---------------------------------------------------------------- Artsariiv */

const RIM = 0x7a6cff;
/** A body one can see through, dark red with violet light on its edges, blindfolded and in rags */
const ARTSARIIV: Costume = {
  colors: { body: 0x5c3f74, joints: 0x4a3568, armor: 0x8a7ad8, cloth: 0x3c2a5e, accent: 0x5a2a44, glow: RIM, shine: 0.9 },
  slim: 0.012, narrow: 0.95,
  dyes: [[/shin|foot|toe/, 0x3c2438], [/forearm|hand|f_|thumb/, 0x5a3a72]],
  parts: [
    /* a cloth around the head, red hair below it and a band over the eyes */
    { bone: "head", finish: "cloth", build: () => join(crown(0.012), tube([[0, 1.78, -0.1], [0, 1.62, -0.14], [0, 1.45, -0.15]], [0.11, 0.09, 0.02], 8)) },
    { bone: "head", finish: "glow", build: () => ring(0.134, 0.007, Math.PI * 1.3).rotateZ(-Math.PI * 0.15).scale(0.92, 1.12, 1).rotateX(-0.12).translate(0, 1.7, 0.055) },
    own("head", 0x9a2c20, () => join(tube([[-0.09, 1.775, 0.09], [0, 1.805, 0.115], [0.09, 1.77, 0.09]], [0.014, 0.024, 0.012], 6), tube([[0, 1.62, -0.13], [0.02, 1.48, -0.175], [0, 1.32, -0.17]], [0.05, 0.05, 0.004], 6))),
    { bone: "head", finish: "accent", build: () => join(ring(0.13, 0.024).scale(0.92, 1, 1).rotateX(Math.PI / 2).translate(0, 1.708, -0.004), tube([[0, 1.675, 0.118], [0, 1.664, 0.128]], [0.006, 0.01], 5), tube([[-0.022, 1.632, 0.112], [0, 1.632, 0.122], [0.022, 1.632, 0.112]], [0.003, 0.007, 0.003], 5)) },
    /* a band around the chest, laced in front */
    { bone: "spine003", finish: "accent", build: () => join(turned([[0.18, 1.24], [0.195, 1.31], [0.192, 1.39]], 16).scale(1, 1, 0.8), ...both((side) => join(ball(0.084, 2).scale(1, 0.95, 0.78).translate(side * 0.08, 1.33, 0.11), tube([[side * 0.1, 1.38, 0.12], [side * 0.13, 1.5, 0.03], [side * 0.1, 1.4, -0.12]], [0.012, 0.012, 0.012], 5)))) },
    { bone: "spine003", finish: "glow", build: () => join(ring(0.186, 0.007).scale(1, 0.82, 1).rotateX(Math.PI / 2).translate(0, 1.245, 0), tube([[0, 1.4, 0.14], [0, 1.33, 0.162], [0, 1.26, 0.155]], [0.008, 0.008, 0.008], 5)) },
    /* the left arm has a band with spikes, both wrists have rings */
    { bone: "upper_armL", finish: "accent", build: () => join(ring(0.062, 0.018).rotateY(Math.PI / 2).translate(0.32, 1.46, -0.01), ...[-0.4, 0.4].map((turn) => cone(0.022, 0.15, 5).rotateZ(-0.5).rotateY(turn).translate(0.35, 1.545, -0.01 - turn * 0.06))) },
    { bone: "upper_armR", finish: "accent", build: () => join(ring(0.062, 0.018).rotateY(Math.PI / 2).translate(-0.32, 1.46, -0.01), cone(0.022, 0.14, 5).rotateZ(0.5).translate(-0.35, 1.545, -0.01)) },
    ...pair("forearm", "armor", () => join(...[0.64, 0.67, 0.7].map((x) => ring(0.05, 0.008).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
    /* the belt of rings and the rags below it */
    { bone: "hips", finish: "cloth", build: () => turned([[0.04, 0.82], [0.15, 0.85], [0.182, 0.95], [0.172, 1.04]], 16).scale(1, 1, 0.88) },
    { bone: "hips", finish: "armor", build: () => join(...around(12, (angle) => ring(0.034, 0.007).translate(0, 1.0, 0.187).rotateY(angle).scale(1, 1, 0.88)), ring(0.055, 0.008).translate(-0.09, 0.93, 0.175), ring(0.045, 0.008).translate(0.02, 0.945, 0.185)) },
    { bone: "hips", finish: "cloth", build: () => join(...[1.0, 1.35, 1.75, 2.15, 2.6, 3.05, 3.5, 3.95, 4.4, 4.85, 5.25].map((angle, index) => plate([[-0.062, 0], [0.062, 0], [0.075, -0.4], [0.03, -0.52 - (index % 3) * 0.06], [0, -0.44], [-0.04, -0.6 + (index % 2) * 0.1], [-0.075, -0.36]], 0.008).rotateX(-0.2).translate(0, 1.0, 0.165).rotateY(angle))) },
    { bone: "hips", finish: "glow", build: () => join(...[1.17, 1.95, 2.82, 3.72, 4.62].map((angle, index) => tube([[0, 0, 0.012], [0.02, -0.24, 0.012], [-0.01, -0.46 - (index % 2) * 0.06, 0.012]], [0.003, 0.008, 0.002], 4).rotateX(-0.2).translate(0, 0.98, 0.172).rotateY(angle))) },
    /* boots with fur */
    ...pair("shin", "accent", () => join(rod(0.066, 0.06, 0.3, 9).translate(0.098, 0.28, 0), ...around(11, (angle, index) => cone(0.024, 0.2 + (index % 3) * 0.025, 4).rotateX(Math.PI - 0.1).translate(0, 0.31, 0.074).rotateY(angle).translate(0.098, 0, 0)))),
    ...pair("shin", "glow", () => ring(0.082, 0.009).rotateX(Math.PI / 2).translate(0.098, 0.42, 0)),
    ...pair("foot", "accent", () => join(box(0.075, 0.06, 0.2).translate(0.1, 0.045, 0.03), cone(0.038, 0.12, 6).rotateX(Math.PI / 2).translate(0.1, 0.035, 0.18))),
    /* a few sparks */
    own("spine002", 0xe8d8ff, () => join(...([[-0.12, 1.6, 0.2], [0.22, 1.42, 0.2], [0.42, 0.95, -0.1], [-0.44, 1.0, -0.1], [0.34, 1.68, -0.1]] as const).map(([x, y, z]) => join(ball(0.011, 1), box(0.06, 0.004, 0.004), box(0.004, 0.06, 0.004)).translate(x, y, z))), 1.8),
  ],
};
/* ---------------------------------------------------------------- Ankka */

const BRONZE = 0x6e543c;
/** Four short arms around a middle, the sign that glows on her armor */
const sign = (size: number) => join(box(size * 2, size * 0.7, 0.014).rotateZ(Math.PI / 4), box(size * 2, size * 0.7, 0.014).rotateZ(-Math.PI / 4));
/** A blue hood, one blue eye and one violet eye, and bronze with orange lights on the left shoulder, the arms and the knees */
const ANKKA: Costume = {
  colors: { body: 0xd8ccc4, joints: 0x1d2a42, armor: BRONZE, cloth: 0x1f2d48, accent: 0x211b1c, glow: 0xffa01c, shine: 1.5 },
  proportions: { head: 1.8, thighL: 0.74, thighR: 0.74, footL: 1.6, footR: 1.6, handL: 1.15, handR: 1.15 },
  dyes: [[/hand|f_|thumb|foot|toe/, 0xd8ccc4], [/./, 0x1f2d48]],
  parts: [
    ...asuraFace(0xdcd0c8, [0x3a7ad8, 0xc45ae0], 0.7), own("head", 0xdcd0c8, () => asuraEars(0.13, 0.15)),
    { bone: "head", finish: "cloth", build: () => join(bowl(0.156, Math.PI * 0.58).rotateX(-0.66).scale(1, 1.06, 1.04).translate(0, 1.685, -0.016), tube([[0, 1.76, -0.09], [0, 1.6, -0.12], [0, 1.5, -0.1]], [0.12, 0.115, 0.1], 10)) },
    own("head", 0x3a5580, () => join(...both((side) => tube([[0, 1.79, 0.122], [side * 0.08, 1.815, 0.085], [side * 0.142, 1.745, 0.02]], [0.006, 0.006, 0.005], 5)), tube([[0, 1.8, 0.118], [0, 1.85, 0.06], [0, 1.86, -0.03]], [0.004, 0.006, 0.004], 5))),
    ...top("cloth"), ...sleeves("cloth"), ...trousers("cloth"),
    /* the collar of the hood with open corners in front */
    { bone: "spine003", finish: "cloth", build: () => join(turned([[0.23, 1.4], [0.2, 1.49], [0.13, 1.56], [0.12, 1.6]], 20, 0.42, Math.PI * 2 - 0.84).scale(1, 1, 0.8), ...both((side) => plate([[0, 0], [side * 0.1, 0.03], [side * 0.09, 0.15], [side * 0.03, 0.12]], 0.014).translate(side * 0.015, 1.41, 0.155))) },
    /* belts across the chest and a wide one with a bag */
    { bone: "spine003", finish: "accent", build: () => join(...both((side) => join(tube([[side * 0.15, 1.42, 0.09], [side * 0.08, 1.33, 0.158], [-side * 0.05, 1.2, 0.15]], [0.016, 0.016, 0.016], 4), tube([[side * 0.15, 1.42, -0.09], [0, 1.28, -0.165], [-side * 0.12, 1.16, -0.12]], [0.016, 0.016, 0.016], 4))), ...[1.2, 1.15].map((y) => box(0.16, 0.025, 0.02).translate(0, y, 0.148))) },
    belt("accent", 0.04), { bone: "hips", finish: "accent", build: () => join(box(0.06, 0.1, 0.1).translate(0.19, 0.98, 0.03), box(0.05, 0.08, 0.08).translate(-0.19, 0.98, 0.02)) },
    { bone: "hips", finish: "armor", build: () => join(ball(0.032, 2).scale(1.3, 0.9, 0.5).translate(-0.05, 1.02, 0.18), ...around(12, (angle) => ball(0.009, 1).translate(0, 1.02, 0.196).rotateY(angle).scale(1.02, 1, 0.92))) },
    { bone: "hips", finish: "glow", build: () => ball(0.018, 1).scale(1.3, 0.9, 0.6).translate(-0.05, 1.02, 0.195) },
    /* the shoulder with three vials */
    { bone: "upper_armL", finish: "armor", build: () => join(bowl(0.125, Math.PI * 0.55).scale(1.1, 1, 1.1).rotateZ(-0.55).translate(0.25, 1.47, -0.01), ring(0.122, 0.014).scale(1.1, 1.1, 1).rotateX(Math.PI / 2).rotateZ(-0.55).translate(0.25, 1.465, -0.01)) },
    { bone: "upper_armL", finish: "glow", build: () => join(...[-0.07, 0, 0.07].map((z) => rod(0.018, 0.018, 0.09, 8).rotateX(z * 5).rotateZ(-0.5).translate(0.315, 1.6 - Math.abs(z) * 0.2, z - 0.01))) },
    /* bracers and knees */
    ...pair("forearm", "accent", () => rod(0.074, 0.06, 0.19, 10).rotateZ(-Math.PI / 2).translate(0.59, 1.46, -0.02)),
    ...pair("forearm", "armor", () => join(...[0.49, 0.69].map((x) => ring(x < 0.6 ? 0.074 : 0.066, 0.016).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)), ball(0.05, 2).scale(1.25, 0.35, 1).translate(0.59, 1.53, -0.02), cone(0.035, 0.12, 4).rotateZ(0.45).translate(0.485, 1.57, -0.02))),
    ...pair("forearm", "glow", () => sign(0.024).rotateX(-Math.PI / 2).translate(0.59, 1.551, -0.02)),
    ...pair("thigh", "accent", () => ring(0.094, 0.014).rotateX(Math.PI / 2 - 0.2).translate(0.098, 0.76, 0)),
    ...pair("shin", "armor", () => join(ring(0.078, 0.013).rotateX(Math.PI / 2).translate(0.098, 0.47, 0), plate([[0, 0.085], [0.062, 0.045], [0.045, -0.03], [0, -0.065], [-0.045, -0.03], [-0.062, 0.045]], 0.026).translate(0.098, 0.48, 0.085))),
    ...pair("shin", "glow", () => sign(0.026).translate(0.098, 0.492, 0.122)),
    ...pair("shin", "cloth", () => turned([[0.105, 0.09], [0.088, 0.2], [0.074, 0.45]], 12).translate(0.098, 0, 0)),
    ...asuraFeet(0x2a2624), ...pair("foot", "accent", () => join(box(0.105, 0.05, 0.12).translate(0.1, 0.065, 0.02))),
    ...both((side) => own(side > 0 ? "footL" : "footR", 0xe0dad4, () => join(...[-0.038, 0, 0.038].map((x) => cone(0.017, 0.06, 5).rotateX(Math.PI / 2).translate(side * 0.1 + x, 0.026, 0.18))))),
  ],
};

/* ---------------------------------------------------------------- Dagda */

/** A strong wizard with blue skin and black hair that stands up, in dark blue with silver, and with a large golden glaive on her back */
const DAGDA: Costume = {
  colors: { body: 0x79b9e0, joints: 0x79b9e0, armor: 0xc4cad8, cloth: 0x272a56, accent: 0x2b4a80, glow: 0xffd24a, shine: 1.6 },
  proportions: { head: 0.95 }, upright: 0.3, openHands: 0.1,
  dyes: [[/thigh/, 0x2b4a80], [/shin|foot|toe/, 0x272a56]],
  parts: [
    ...face({ skin: 0x79b9e0, iris: 0xd8ecff, lips: 0x56789c, brows: 0x14121a }),
    own("head", 0x14121a, () => join(...[0, 1, 2, 3, 4, 5].map((index) => ball(0.042, 2).scale(0.95, 1.25 - index * 0.09, 1).translate(0, 0.15, 0).rotateX(0.42 - index * 0.36).translate(0, 1.69, -0.012)))),
    ...bodice("cloth"),
    { bone: "spine003", finish: "accent", build: () => join(...both((side) => tube([[side * 0.02, 1.29, 0.17], [side * 0.08, 1.36, 0.178], [side * 0.15, 1.38, 0.12]], [0.008, 0.012, 0.006], 5))) },
    /* the straps and the high collar, open in front */
    { bone: "spine003", finish: "cloth", build: () => join(turned([[0.165, 1.46], [0.1, 1.51], [0.09, 1.61], [0.1, 1.625]], 20, 0.35, Math.PI * 2 - 0.7).scale(1.05, 1, 0.85), ...both((side) => tube([[side * 0.13, 1.37, 0.12], [side * 0.135, 1.5, 0.02], [side * 0.12, 1.38, -0.13]], [0.034, 0.036, 0.034], 6))) },
    { bone: "spine003", finish: "armor", build: () => join(
      ring(0.1, 0.007, Math.PI * 1.8).rotateZ(-Math.PI * 1.4).scale(1.05, 0.85, 1).rotateX(Math.PI / 2).translate(0, 1.625, 0),
      ...both((side) => tube([[side * 0.16, 1.36, 0.115], [side * 0.08, 1.405, 0.165], [0, 1.335, 0.175]], [0.006, 0.008, 0.008], 5)),
      /* a sun below the chest and a star at the neck */
      ball(0.026, 2).scale(1, 1, 0.5).translate(0, 1.27, 0.17), ...Array.from({ length: 10 }, (_, index) => cone(0.008, 0.045, 4).translate(0, 0.04, 0).rotateZ((index / 10) * Math.PI * 2).translate(0, 1.27, 0.165)),
      ...[0, 1, 2, 3].map((index) => cone(0.009, 0.045, 4).translate(0, 0.018, 0).rotateZ((index * Math.PI) / 2).translate(0, 1.47, 0.115)),
    ) },
    /* silver crescents and layers of cloth on the left shoulder only */
    { bone: "upper_armL", finish: "cloth", build: () => join(...[0, 1, 2].map((row) => turned([[0.075 + row * 0.006, 0], [0.098, 0.07]], 14).rotateZ(-Math.PI / 2).translate(0.2 + row * 0.055, 1.46, -0.01))) },
    { bone: "upper_armL", finish: "armor", build: () => join(...[0, 1, 2].map((row) => ring(0.099, 0.007).rotateY(Math.PI / 2).translate(0.27 + row * 0.055, 1.46, -0.01)), ...[0.075, 0.055].map((radius, index) => ring(radius, 0.014, Math.PI * 1.4).rotateZ(-0.6 + index).rotateY(0.3).translate(0.23 + index * 0.05, 1.57, 0.03 - index * 0.09)), tube([[0.2, 1.58, 0], [0.27, 1.7, -0.02], [0.2, 1.76, -0.04]], [0.014, 0.012, 0.003], 5)) },
    /* the painted lines on the arms */
    ...pair("forearm", "accent", () => join(...[0.5, 0.525, 0.62, 0.65, 0.68].map((x) => ring(0.043, 0.005).rotateY(Math.PI / 2).translate(x, 1.452, -0.025)))),
    { bone: "upper_armR", finish: "accent", build: () => join(...[-0.27, -0.33, -0.42].map((x) => ring(0.05, 0.005).rotateY(Math.PI / 2).translate(x, 1.452, -0.02))) },
    /* the skirt: longer on her right side, open above the left leg, with silver edges */
    { bone: "hips", finish: "accent", build: () => turned([[0.04, 0.83], [0.15, 0.86], [0.18, 0.95], [0.17, 1.05]], 14).scale(1, 1, 0.86) },
    { bone: "hips", finish: "cloth", build: () => join(panel(0.09, 0.6, 1).translate(-0.09, 0, 0), panel(0.12, 0.42, -1), panel(0.05, 0.4, 1).translate(0.16, 0, -0.03)) },
    { bone: "hips", finish: "armor", build: () => join(ring(0.18, 0.009).scale(1, 0.88, 1).rotateX(Math.PI / 2 + 0.1).translate(0, 1.0, 0), ring(0.178, 0.009).scale(1, 0.88, 1).rotateX(Math.PI / 2 - 0.12).translate(0, 1.04, 0), ring(0.036, 0.009).translate(0, 1.02, 0.18), ...Array.from({ length: 8 }, (_, index) => cone(0.011, 0.055, 4).translate(0, 0.058, 0).rotateZ((index / 8) * Math.PI * 2).translate(0, 1.02, 0.176)),
      tube([[-0.19, 0.48, 0.237], [-0.09, 0.41, 0.248], [0.01, 0.48, 0.24], [0.0, 1.0, 0.178]], [0.007, 0.009, 0.009, 0.006], 5)) },
    own("hips", 0x9fd4ff, () => ball(0.024, 2).scale(1, 1, 0.5).translate(0, 1.02, 0.182), 1),
    { bone: "thighR", finish: "cloth", build: () => turned([[0.17, 1.0], [0.2, 0.84], [0.24, 0.62], [0.25, 0.5]], 14, 0.15 + Math.PI, Math.PI - 0.3).scale(1, 1, 0.94) },
    { bone: "thighR", finish: "armor", build: () => turned([[0.249, 0.525], [0.256, 0.495]], 14, 0.15 + Math.PI, Math.PI - 0.3).scale(1, 1, 0.94) },
    { bone: "thighL", finish: "cloth", build: () => turned([[0.17, 1.0], [0.2, 0.86], [0.23, 0.66]], 14, 1.25, Math.PI - 1.4).scale(1, 1, 0.94) },
    { bone: "thighL", finish: "armor", build: () => turned([[0.227, 0.69], [0.236, 0.655]], 14, 1.25, Math.PI - 1.4).scale(1, 1, 0.94) },
    ...boots("cloth"),
    ...pair("shin", "armor", () => join(tube([[0.06, 0.52, 0.066], [0.1, 0.42, 0.082], [0.13, 0.28, 0.072], [0.1, 0.14, 0.072]], [0.004, 0.007, 0.006, 0.003], 5), plate([[0, 0.06], [0.04, 0.02], [0, -0.05], [-0.04, 0.02]], 0.014).translate(0.098, 0.52, 0.076))),
    ...pair("foot", "armor", () => ball(0.044, 1).scale(1, 0.6, 1.1).translate(0.1, 0.035, 0.155)),
    /* the glaive: the light is above her right shoulder, the blade beside her left knee */
    own("spine003", 0xa88430, () => join(rod(0.018, 0.018, 1.05, 8).translate(0, 0.28, 0), ...[0, 1, 2, 3, 4, 5].map((step) => cone(0.034, 0.05, 6).translate(0, 0.42 + step * 0.075, 0)), box(0.11, 0.05, 0.04).translate(0, -0.25, 0), plate([[-0.05, -0.26], [0.05, -0.26], [0.1, -0.5], [0.09, -0.75], [-0.03, -1.02], [-0.05, -0.75], [-0.085, -0.5]], 0.022), ...[0, 1].map((turn) => ring(0.07, 0.009).rotateY((turn * Math.PI) / 2).translate(0, 0.88, 0))).rotateZ(0.52).translate(0, 1.27, -0.23)),
    { bone: "spine003", finish: "glow", build: () => ball(0.058, 2).translate(0, 0.88, 0).rotateZ(0.52).translate(0, 1.27, -0.23) },
  ],
};

/** Grasping Horror, Death's Hand, also on her way, Death's Embrace, the Necrotic Ritual and her arrival at the last place */
const ANKKA_MOVES: Record<number, Move> = {
  66246: { bends: 0.35, during: [0.3, 1], upper: "Spell_Simple_Shoot" },
  66564: { rises: 0.25, trembles: true, upper: "Spell_Simple_Idle_Loop" },
  66728: { trembles: true, upper: "Spell_Simple_Idle_Loop" },
  67160: { rises: 0.9, trembles: true, upper: "Spell_Simple_Idle_Loop" },
  65449: { rises: 1.1, trembles: true, upper: "Spell_Simple_Idle_Loop" },
  64754: { turns: 1, rises: 0.5 },
};

export const MAGI: LookTable = [
  [[23254], { costume: AI, weapons: ["Sword", "Sword"], scale: 1.5 }],
  [[23256], { costume: AI_DARK, weapons: ["Sword", "Sword"], scale: 1.5 }],
  [[17759], { costume: ARKK, scale: 1.9 }],
  [[17949], { costume: ARTSARIIV, weapons: ["Scythe", ""], scale: 2.6, opacity: 0.88 }],
  [[23957, 24634], { costume: ANKKA, weapons: ["Staff", ""], scale: 0.95, moves: ANKKA_MOVES }],
  [[25705], { costume: DAGDA, scale: 2.1 }],
];
