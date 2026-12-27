/* Vale Guardian, Gorseval, Sabetha, and those who are with them */
import { ball, bowl, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { pair } from "../../figure/armor.ts";
import { glowing, rough } from "../creature.ts";
import { boots, eyes, top, trousers } from "./clothes.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { around, both, Sculpture } from "../sculpture.ts";
import { gorseval } from "./gorseval.ts";
import { seeker, splitGuardian, valeGuardian } from "./vale-guardian.ts";

/** Edges of metal in the color of copper along something, at both sides */
const trims = (lines: [x: number, y: number, z: number][][], thick = 0.007) => join(...lines.map((line) => tube(line, line.map(() => thick), 5)));
/** One half of a long coat that is open at the front. The angles start at the front. */
const coat = (inner: number, outer: number, bottom: number) => turned([[inner, 1.02], [inner + 0.035, 0.86], [(inner + outer) / 2 + 0.02, 0.5], [outer, bottom]], 14, 0.5, Math.PI - 0.42).scale(1, 1, 0.92);
/** Places down the front edge of one half of the coat, a bit behind it by `inside` radians */
const coatEdge = (inner: number, outer: number, bottom: number, inside: number) => {
  const profile = [[1.02, inner], [0.86, inner + 0.035], [0.5, (inner + outer) / 2 + 0.02], [bottom, outer]];
  return Array.from({ length: 9 }, (_, index): [number, number, number] => {
    const y = 0.92 - (index / 8) * (0.92 - bottom - 0.05);
    const below = profile.findIndex(([height]) => height <= y);
    const [[top, from], [end, to]] = [profile[below - 1], profile[below]];
    const radius = from + ((top - y) / (top - end)) * (to - from) + 0.006;
    return [Math.sin(0.5 + inside) * radius, y, Math.cos(0.5 + inside) * radius * 0.92];
  });
};

/**
 * Long black hair, a red top under a laced corset of brown leather, a heavy plate on her right shoulder, a long brown coat that is open at the front,
 * a red ball on a chain at her hips, boots up to over the knees, and the flamethrower that she fights with.
 */
const SABETHA: Costume = {
  colors: { body: 0xc99a80, joints: 0x2a1614, armor: 0x46281f, cloth: 0x1f1716, accent: 0x8e2812, glow: 0xb8934e, shine: 0.18 },
  proportions: { upper_armL: 0.9, upper_armR: 0.9, head: 1.06 },
  parts: [
    {
      bone: "head", finish: "cloth", build: () => join(
        bowl(0.142, Math.PI * 0.5).rotateX(-0.45).scale(0.98, 1.08, 1.08).translate(0, 1.7, -0.016),
        /* thick waves down to her back and over her shoulders */
        tube([[0, 1.74, -0.08], [0, 1.58, -0.14], [0.02, 1.42, -0.15], [0, 1.28, -0.17]], [0.14, 0.15, 0.11, 0.02], 10),
        ...both((side) => join(
          tube([[side * 0.01, 1.83, 0.08], [side * 0.11, 1.77, 0.07], [side * 0.14, 1.65, 0.02], [side * 0.125, 1.54, 0.05], [side * 0.165, 1.43, 0.07], [side * 0.11, 1.33, 0.13]], [0.035, 0.055, 0.058, 0.05, 0.045, 0.004], 8),
          tube([[side * 0.1, 1.72, -0.06], [side * 0.17, 1.58, -0.07], [side * 0.15, 1.46, -0.06], [side * 0.19, 1.34, -0.04]], [0.06, 0.06, 0.045, 0.006], 7),
        )),
      ),
    },
    { bone: "head", finish: "accent", build: () => join(tube([[-0.022, 1.635, 0.116], [0, 1.632, 0.124], [0.022, 1.635, 0.116]], [0.003, 0.007, 0.003], 5)) },
    { bone: "head", finish: "cloth", build: () => join(...both((side) => join(ball(0.01, 1).scale(1.3, 0.8, 0.8).translate(side * 0.036, 1.7, 0.116), tube([[side * 0.015, 1.722, 0.118], [side * 0.04, 1.731, 0.12], [side * 0.062, 1.722, 0.11]], [0.003, 0.004, 0.002], 4)))) },
    /* the red top, with a collar of darker red over the chest */
    { bone: "spine003", finish: "accent", build: () => join(turned([[0.155, 1.16], [0.168, 1.24], [0.19, 1.33], [0.17, 1.4], [0.155, 1.43]], 18).scale(1, 1, 0.82), ...both((side) => ball(0.078, 2).scale(1, 0.92, 0.72).translate(side * 0.068, 1.315, 0.105))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.176, 1.41], [0.13, 1.47], [0.075, 1.53], [0.07, 1.57]], 18).scale(1, 1, 0.82), bowl(0.1).scale(1.15, 0.7, 1.1).rotateZ(-0.45).translate(0.23, 1.46, -0.01)) },
    { bone: "spine003", finish: "glow", build: () => join(
      shard(0.075, 0.07, 0.025, 4).rotateZ(Math.PI / 2).translate(0, 1.455, 0.135),
      trims([[[-0.1, 1.54, 0.05], [-0.06, 1.48, 0.1], [0, 1.455, 0.13], [0.06, 1.48, 0.1], [0.1, 1.54, 0.05]], [[-0.17, 1.41, 0.07], [-0.08, 1.4, 0.14], [0, 1.385, 0.155], [0.08, 1.4, 0.14], [0.17, 1.41, 0.07]]], 0.009),
    ) },
    /* the corset with its straps and buckles */
    { bone: "spine002", finish: "armor", build: () => turned([[0.176, 0.96], [0.152, 1.08], [0.158, 1.18], [0.172, 1.25]], 18).scale(1, 1, 0.88) },
    { bone: "spine002", finish: "cloth", build: () => join(...[1.02, 1.09, 1.16, 1.23].map((y, index) => ring([0.17, 0.157, 0.16, 0.17][index], 0.008).scale(1, 0.88, 1).rotateX(Math.PI / 2).translate(0, y, 0))) },
    { bone: "spine002", finish: "glow", build: () => join(...[1.02, 1.09, 1.16].map((y) => shard(0.04, 0.056, 0.016, 4).translate(0, y + 0.035, 0.145)), ...[1.02, 1.09, 1.16, 1.23].flatMap((y) => both((side) => ring(0.018, 0.005, Math.PI * 2).rotateY(side * 0.55).translate(side * 0.082, y, 0.132)))) },
    /* the plate on her right shoulder, in layers */
    { bone: "upper_armR", finish: "armor", build: () => join(bowl(0.13).scale(1.2, 0.9, 1.15).rotateZ(0.45).translate(-0.23, 1.48, -0.005), bowl(0.12).scale(1.15, 0.75, 1.12).rotateZ(0.75).translate(-0.3, 1.45, -0.005), plate([[-0.09, 0.05], [0.09, 0.05], [0.11, -0.07], [0, -0.13], [-0.11, -0.07]], 0.014).rotateX(-0.5).rotateY(-Math.PI / 2).translate(-0.37, 1.43, -0.005)) },
    { bone: "upper_armR", finish: "glow", build: () => trims([[[-0.11, 1.57, 0.1], [-0.26, 1.55, 0.15], [-0.36, 1.45, 0.13], [-0.4, 1.34, 0.08]], [[-0.13, 1.6, 0], [-0.27, 1.6, 0], [-0.38, 1.53, 0], [-0.43, 1.42, 0]], [[-0.21, 1.47, 0.15], [-0.31, 1.4, 0.135], [-0.37, 1.34, 0.09]]], 0.009) },
    /* tight black sleeves with leather straps, and long gloves */
    ...pair("upper_arm", "cloth", () => rod(0.06, 0.066, 0.2, 10).rotateZ(Math.PI / 2).translate(0.38, 1.46, -0.01)),
    ...pair("upper_arm", "armor", () => join(...[0.34, 0.41, 0.48].map((x) => rod(0.069, 0.069, 0.035, 10).rotateZ(Math.PI / 2).translate(x, 1.46, -0.01)))),
    ...pair("forearm", "cloth", () => rod(0.06, 0.062, 0.14, 10).rotateZ(Math.PI / 2).translate(0.53, 1.46, -0.02)),
    ...pair("forearm", "armor", () => turned([[0.05, 0], [0.056, 0.1], [0.082, 0.2]], 12).rotateZ(Math.PI / 2).translate(0.75, 1.46, -0.02)),
    ...pair("forearm", "glow", () => join(...[0.56, 0.66, 0.75].map((x, index) => ring([0.081, 0.063, 0.054][index], 0.008).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
    /* a short red skirt, a wide belt and the bags at her sides */
    { bone: "hips", finish: "accent", build: () => turned([[0.195, 0.76], [0.18, 0.88], [0.168, 1.0]], 18).scale(1, 1, 0.9) },
    { bone: "hips", finish: "armor", build: () => join(turned([[0.183, 0.92], [0.178, 1.0]], 18).scale(1, 1, 0.92), ...both((side) => box(0.07, 0.19, 0.13).rotateZ(side * 0.12).translate(side * 0.215, 0.89, 0.02))) },
    /* the red ball that hangs on a chain at the front */
    { bone: "hips", finish: "accent", build: () => ball(0.062, 2).translate(-0.015, 0.8, 0.2) },
    { bone: "hips", finish: "glow", build: () => ring(0.064, 0.009, Math.PI * 1.2).rotateZ(Math.PI * 0.9).translate(-0.015, 0.8, 0.205) },
    { bone: "hips", finish: "armor", build: () => join(...[0, 1, 2, 3, 4].map((index) => ring(0.022, 0.006).rotateY(index % 2 ? 0.9 : 0).rotateZ(0.6).translate(0.02 + index * 0.033, 0.855 + index * 0.028, 0.185))) },
    /* the coat: open at the front, down to her ankles, with a dark edge and rivets along the opening */
    ...pair("thigh", "armor", () => coat(0.182, 0.32, 0.12)),
    ...pair("thigh", "cloth", () => join(
      turned([[0.314, 0.2], [0.326, 0.12]], 14, 0.5, Math.PI - 0.42).scale(1, 1, 0.92),
      ...coatEdge(0.182, 0.32, 0.12, 0).map(([x, y, z]) => tube([[x, y + 0.03, z], [x, y - 0.03, z]], [0.014, 0.014], 5)),
    )),
    ...pair("thigh", "glow", () => join(...coatEdge(0.182, 0.32, 0.12, 0.035).map(([x, y, z]) => ball(0.009, 0).translate(x, y, z)))),
    /* the boots up to over her knees, red with dark bands */
    ...pair("thigh", "accent", () => rod(0.072, 0.092, 0.2, 10).translate(0.098, 0.59, 0)),
    ...pair("thigh", "cloth", () => join(...[0.69, 0.55].map((y) => rod(0.096, 0.092, 0.035, 10).translate(0.098, y, 0)))),
    ...pair("shin", "accent", () => rod(0.06, 0.082, 0.36, 10).translate(0.098, 0.33, -0.005)),
    ...pair("shin", "cloth", () => join(...[0.16, 0.31, 0.46].map((y, index) => rod(0.073 + index * 0.006, 0.075 + index * 0.006, 0.03, 10).translate(0.098, y, -0.004)), ball(0.075, 1).scale(1, 1.2, 0.8).translate(0.098, 0.5, 0.025))),
    ...pair("foot", "cloth", () => join(box(0.105, 0.085, 0.22).translate(0.1, 0.045, 0.03), ball(0.055, 2).scale(1, 0.75, 1.2).translate(0.1, 0.043, 0.14), rod(0.064, 0.068, 0.13, 10).translate(0.098, 0.12, -0.01))),
    {
      bone: "spine003", finish: "cloth", build: () => join(
        ...both((side) => rod(0.055, 0.055, 0.28, 12).translate(side * 0.07, 1.3, -0.24)), ...both((side) => bowl(0.055).translate(side * 0.07, 1.44, -0.24)), box(0.22, 0.14, 0.13).translate(0, 1.13, -0.22),
        ...both((side) => tube([[side * 0.07, 1.48, -0.24], [side * 0.11, 1.54, -0.22], [side * 0.14, 1.47, -0.15]], [0.014, 0.016, 0.012], 6)),
      ),
    },
    /* the flamethrower itself, with a hose to the tanks */
    { bone: "forearmR", finish: "accent", build: () => join(rod(0.045, 0.045, 0.46, 10).rotateZ(Math.PI / 2).translate(-0.86, 1.47, 0), rod(0.045, 0.075, 0.11, 10).rotateZ(Math.PI / 2).translate(-1.14, 1.47, 0), rod(0.032, 0.032, 0.2, 8).rotateZ(Math.PI / 2).translate(-0.78, 1.40, 0), box(0.045, 0.12, 0.035).translate(-0.74, 1.53, 0), tube([[-0.62, 1.47, -0.02], [-0.5, 1.28, -0.1], [-0.38, 1.34, -0.16]], [0.018, 0.02, 0.018], 6)) },
    { bone: "forearmR", finish: "glow", build: () => join(...[-0.7, -0.88, -1.06].map((x) => ring(0.05, 0.009).rotateY(Math.PI / 2).translate(x, 1.47, 0)), ball(0.042, 1).translate(-1.19, 1.47, 0)) },
  ],
};

/** Lost souls: rags around a cold light */
export const SPIRIT: Look = { kind: "ghost", ...colors(0x4a6a7c, 0x1d2c35, 0x8fe8ff) };
/** Somebody who died here, with a cold fire around the head */
const CHARGED_SOUL: Costume = {
  colors: { body: 0x16283e, joints: 0x0c1826, armor: 0x1c3450, cloth: 0x122338, accent: 0x2a5a86, glow: 0x46c8ff },
  parts: [
    ...top("armor"), ...trousers("cloth"), ...boots("armor"), eyes("glow", 1.4),
    { bone: "head", finish: "glow", build: () => join(...Array.from({ length: 7 }, (_, index) => shard(0.07, 0.34 - Math.abs(index - 3) * 0.05, 0.05, 4).rotateZ((3 - index) * 0.2).translate((index - 3) * 0.03, 1.88 - Math.abs(index - 3) * 0.015, -0.02))) },
    { bone: "spine003", finish: "glow", build: () => join(ball(0.06, 1).translate(0, 1.32, 0.13), ...both((side) => tube([[side * 0.02, 1.32, 0.15], [side * 0.12, 1.4, 0.13], [side * 0.18, 1.46, 0.04]], [0.012, 0.012, 0.006], 4))) },
    ...pair("forearm", "glow", () => join(...[0.52, 0.62, 0.72].map((x) => ring(0.052, 0.008).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
    ...pair("shin", "glow", () => ring(0.076, 0.009).rotateX(Math.PI / 2).translate(0.098, 0.5, 0)),
  ],
};
export const BANDIT: Look = { outfit: "Thief", ...colors(0x6e4a34, 0x2c1e16, 0xff9a4a), weapons: ["Rifle", ""] };

/** A wooden cannon on wheels, pointing up at the arena */
export function cannon(scale: number): Sculpture {
  const [wood, iron, light] = [rough(0x5e3c24), rough(0x3a3a40, { metalness: 0.5, roughness: 0.6 }), glowing(0xff7a1e, 2.2)];
  return new Sculpture({
    height: 1.9,
    limbs: [
      { shapes: [
        [wood, box(0.9, 0.22, 1.3).translate(0, 0.36, 0), ...both((side) => box(0.14, 0.7, 0.9).translate(side * 0.4, 0.66, 0)), ...[-0.42, 0.42].flatMap((z) => both((side) => rod(0.3, 0.3, 0.12, 12).rotateZ(Math.PI / 2).translate(side * 0.54, 0.3, z)))],
        [iron, ...[-0.42, 0.42].flatMap((z) => both((side) => ring(0.3, 0.035).rotateY(Math.PI / 2).translate(side * 0.6, 0.3, z)))],
      ] },
      {
        at: [0, 1, 0], motion: (part, { strike }) => void (part.position.z = -strike * 0.25),
        shapes: [
          [iron, turned([[0.02, -0.7], [0.34, -0.62], [0.4, -0.2], [0.3, 0.7], [0.28, 1.2], [0.36, 1.26], [0.36, 1.42], [0.24, 1.42]], 12).rotateX(Math.PI / 2 - 0.35), ...around(8, (angle) => cone(0.05, 0.3, 4).rotateX(Math.PI / 2).translate(Math.cos(angle) * 0.4, Math.sin(angle) * 0.4, 1.3).rotateX(-0.35))],
          [light, ball(0.22, 1).translate(0, 0, 1.28).rotateX(-0.35), ring(0.3, 0.02).translate(0, 0, 0.9).rotateX(-0.35)],
        ],
      },
    ],
  }, scale);
}

export const SPIRIT_VALE: LookTable = [
  [[15438], { build: valeGuardian, scale: 2.5 }],
  [[15420], { build: splitGuardian(0x2fd23a, 0xd6ff4a), scale: 1.95 }],
  [[15431], { build: splitGuardian(0x1f7cf0, 0x6adcff), scale: 1.95 }],
  [[15433], { build: splitGuardian(0xe0143c, 0xff7a9c), scale: 1.95 }],
  [[15426], { build: seeker, scale: 1 }],
  [[15429], { build: gorseval, scale: 3.4 }],
  [[15434], { costume: CHARGED_SOUL, scale: 1.5, opacity: 0.85 }],
  [[16024, 16005, 15414, 15410, 15389, 15409, 15390, 15425], SPIRIT],
  [[15375], { costume: SABETHA, weapons: ["", ""], scale: 1.35 }],
  [[15430], { outfit: "Engineer", weapons: ["Pistol", "Pistol"], scale: 1.2 }],
  [[15372], { ...BANDIT, scale: 1.2 }],
  [[15404], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[15400, 15397, 15421, 16065, 16117, 16138], BANDIT],
];
