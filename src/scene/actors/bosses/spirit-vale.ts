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

/** Long black hair, dark red leather with edges of copper, a heavy plate on one shoulder, an open black coat, and the tanks of her flamethrower on her back */
const SABETHA: Costume = {
  colors: { body: 0xb98a6c, joints: 0x2a1614, armor: 0x8d99a6, cloth: 0x1d181b, accent: 0x5c1d18, glow: 0xb06a2a, shine: 0.35 },
  parts: [
    {
      bone: "head", finish: "cloth", build: () => join(
        bowl(0.142, Math.PI * 0.5).rotateX(-0.42).scale(0.96, 1.05, 1.06).translate(0, 1.7, -0.014),
        tube([[0, 1.72, -0.08], [0, 1.56, -0.13], [0, 1.36, -0.16]], [0.13, 0.125, 0.03], 10),
        ...both((side) => tube([[side * 0.03, 1.82, 0.07], [side * 0.115, 1.74, 0.07], [side * 0.13, 1.6, 0.045], [side * 0.12, 1.46, 0.07], [side * 0.1, 1.34, 0.1]], [0.03, 0.045, 0.042, 0.036, 0.004], 7)),
      ),
    },
    { bone: "head", finish: "accent", build: () => join(tube([[-0.024, 1.63, 0.118], [0, 1.627, 0.126], [0.024, 1.63, 0.118]], [0.003, 0.008, 0.003], 5)) },
    { bone: "head", finish: "cloth", build: () => join(...both((side) => join(ball(0.011, 1).translate(side * 0.036, 1.7, 0.118), box(0.045, 0.008, 0.012).rotateZ(side * 0.3).translate(side * 0.038, 1.725, 0.12)))) },
    { bone: "spine003", finish: "accent", build: () => join(turned([[0.155, 1.12], [0.166, 1.22], [0.184, 1.32], [0.172, 1.41], [0.1, 1.48]], 16).scale(1, 1, 0.8), ...both((side) => ball(0.075, 2).scale(1, 0.9, 0.75).translate(side * 0.07, 1.33, 0.1))) },
    { bone: "spine002", finish: "cloth", build: () => join(turned([[0.172, 0.97], [0.15, 1.08], [0.158, 1.2]], 16).scale(1, 1, 0.86), ...[1.02, 1.09, 1.16].map((y) => ring(0.156, 0.012).scale(1, 0.86, 1).rotateX(Math.PI / 2).translate(0, y, 0))) },
    { bone: "spine002", finish: "glow", build: () => join(...[1.02, 1.09, 1.16].map((y) => shard(0.035, 0.05, 0.014, 4).translate(0, y, 0.142)), ...[1.02, 1.09, 1.16].flatMap((y) => both((side) => box(0.03, 0.024, 0.01).rotateY(side * 0.5).translate(side * 0.075, y, 0.125)))) },
    /* the plate on her right shoulder, and what holds it */
    { bone: "upper_armR", finish: "cloth", build: () => join(bowl(0.135).scale(1.25, 0.85, 1.15).rotateZ(0.5).translate(-0.235, 1.46, -0.005), plate([[-0.1, 0.04], [0.1, 0.04], [0.12, -0.1], [0, -0.16], [-0.12, -0.1]], 0.014).rotateX(-0.45).rotateY(-Math.PI / 2).translate(-0.36, 1.44, -0.005)) },
    { bone: "upper_armR", finish: "glow", build: () => trims([[[-0.12, 1.56, 0.1], [-0.28, 1.5, 0.15], [-0.38, 1.38, 0.1], [-0.42, 1.3, 0], [-0.38, 1.38, -0.11], [-0.28, 1.5, -0.16]], [[-0.18, 1.585, 0.02], [-0.3, 1.54, 0.02], [-0.375, 1.46, 0.01]]]) },
    { bone: "spine003", finish: "glow", build: () => trims([[[-0.14, 1.46, 0.08], [-0.02, 1.36, 0.165], [0.13, 1.23, 0.12]], [[-0.12, 1.43, 0.1], [0, 1.455, 0.115], [0.12, 1.43, 0.1]]]) },
    ...pair("upper_arm", "cloth", () => join(...[0.33, 0.4].map((x) => rod(0.06, 0.06, 0.045, 10).rotateZ(Math.PI / 2).translate(x, 1.46, -0.01)))),
    ...pair("forearm", "cloth", () => join(rod(0.046, 0.066, 0.23, 10).rotateZ(Math.PI / 2).translate(0.6, 1.46, -0.02), ...[0.52, 0.58, 0.64].map((x) => cone(0.02, 0.09, 4).rotateZ(0.75).translate(x, 1.525, -0.03)))),
    ...pair("forearm", "glow", () => join(...[0.5, 0.57, 0.64, 0.71].map((x) => ring(0.064 - (x - 0.5) * 0.06, 0.006).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
    { bone: "hips", finish: "accent", build: () => join(turned([[0.185, 0.8], [0.172, 0.92], [0.165, 1.02]], 16).scale(1, 1, 0.9), ...both((side) => box(0.07, 0.17, 0.13).rotateZ(side * 0.12).translate(side * 0.21, 0.9, 0)), box(0.13, 0.13, 0.06).translate(0.06, 0.9, -0.18)) },
    { bone: "hips", finish: "glow", build: () => join(...[0, 1, 2, 3, 4].map((index) => ring(0.02, 0.006).rotateY(index % 2 ? 0.8 : 0).translate(-0.1 + index * 0.045, 0.96 - Math.sin((index / 4) * Math.PI) * 0.05, 0.168)), ring(0.045, 0.01).translate(0.11, 0.86, 0.165)) },
    ...pair("thigh", "cloth", () => coat(0.172, 0.36, 0.14)),
    ...pair("thigh", "accent", () => rod(0.066, 0.084, 0.2, 10).translate(0.098, 0.6, 0)),
    ...pair("shin", "accent", () => rod(0.054, 0.07, 0.34, 10).translate(0.098, 0.33, -0.005)),
    ...pair("shin", "cloth", () => join(...[0.18, 0.29, 0.4, 0.5].map((y) => rod(0.066, 0.071, 0.035, 10).translate(0.098, y, -0.004)))),
    ...pair("foot", "cloth", () => join(box(0.112, 0.085, 0.24).translate(0.1, 0.045, 0.035), ball(0.057, 2).scale(1, 0.75, 1.1).translate(0.1, 0.043, 0.15), rod(0.062, 0.066, 0.13, 10).translate(0.098, 0.12, -0.01))),
    {
      bone: "spine003", finish: "armor", build: () => join(
        ...both((side) => rod(0.06, 0.06, 0.3, 12).translate(side * 0.075, 1.34, -0.25)), ...both((side) => bowl(0.06).translate(side * 0.075, 1.49, -0.25)), box(0.24, 0.17, 0.16).translate(0, 1.14, -0.23), box(0.25, 0.05, 0.12).translate(0, 1.44, -0.24),
        ...both((side) => tube([[side * 0.075, 1.53, -0.25], [side * 0.12, 1.6, -0.23], [side * 0.15, 1.52, -0.16]], [0.016, 0.018, 0.014], 6)),
      ),
    },
    /* the flamethrower itself, with a hose to the tanks */
    { bone: "forearmR", finish: "armor", build: () => join(rod(0.05, 0.05, 0.5, 10).rotateZ(Math.PI / 2).translate(-0.86, 1.4, 0), rod(0.05, 0.085, 0.12, 10).rotateZ(Math.PI / 2).translate(-1.16, 1.4, 0), rod(0.036, 0.036, 0.22, 8).rotateZ(Math.PI / 2).translate(-0.78, 1.32, 0), box(0.05, 0.14, 0.04).translate(-0.74, 1.46, 0), tube([[-0.62, 1.4, -0.02], [-0.5, 1.3, -0.1], [-0.38, 1.36, -0.16]], [0.02, 0.022, 0.02], 6)) },
    { bone: "forearmR", finish: "glow", build: () => join(...[-0.7, -0.88, -1.06].map((x) => ring(0.056, 0.01).rotateY(Math.PI / 2).translate(x, 1.4, 0)), ball(0.05, 1).translate(-1.22, 1.4, 0)) },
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
