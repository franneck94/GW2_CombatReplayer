/* Vale Guardian, Gorseval, Sabetha, and those who are with them */
import { ball, bowl, box, cone, join, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { pair, skirt } from "../../figure/armor.ts";
import { glowing, rough } from "../creature.ts";
import { boots, eyes, top, trousers } from "./clothes.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { around, both, Sculpture } from "../sculpture.ts";
import { gorseval } from "./gorseval.ts";
import { seeker, splitGuardian, valeGuardian } from "./vale-guardian.ts";

/** Black hair, a red corset, a long coat of leather, and a flamethrower instead of a hand */
const SABETHA: Costume = {
  colors: { body: 0xc49a80, joints: 0x3a1a18, armor: 0x54545c, cloth: 0x33211b, accent: 0xa82226, glow: 0xff8a2a },
  parts: [
    { bone: "head", finish: "cloth", build: () => join(bowl(0.146, Math.PI * 0.55).rotateX(-0.24).scale(0.97, 1.06, 1.06).translate(0, 1.69, -0.012), tube([[0, 1.74, -0.09], [0, 1.52, -0.17], [0.03, 1.22, -0.2], [0, 1.02, -0.16]], [0.1, 0.12, 0.09, 0.02])) },
    { bone: "spine003", finish: "accent", build: () => turned([[0.15, 1.06], [0.158, 1.18], [0.188, 1.32], [0.17, 1.4]], 14).scale(1, 1, 0.8) },
    { bone: "spine003", finish: "armor", build: () => join(box(0.26, 0.34, 0.14).translate(0, 1.32, -0.2), ...[-1, 1].map((side) => box(0.035, 0.42, 0.02).rotateZ(side * 0.32).translate(side * 0.09, 1.3, 0.155))) },
    { bone: "spine003", finish: "glow", build: () => join(...[-1, 1].map((side) => rod(0.05, 0.05, 0.3, 10).translate(side * 0.08, 1.4, -0.3))) },
    ...skirt(0.84, 0.28), ...trousers("cloth"), { bone: "spine002", finish: "accent", build: () => turned([[0.17, 0.97], [0.16, 1.08], [0.166, 1.2]], 14).scale(1, 1, 0.84) },
    ...pair("upper_arm", "cloth", () => bowl(0.11).scale(1.2, 0.75, 1.1).rotateZ(-0.45).translate(0.25, 1.455, -0.01)),
    ...pair("shin", "accent", () => rod(0.055, 0.075, 0.36, 10).translate(0.098, 0.3, -0.005)),
    { bone: "hips", finish: "armor", build: () => ring(0.165, 0.028).scale(1, 0.82, 1.2).rotateX(Math.PI / 2).translate(0, 1.0, 0.01) },
    { bone: "forearmR", finish: "armor", build: () => join(rod(0.1, 0.13, 0.52, 10).rotateZ(Math.PI / 2).translate(-0.74, 1.46, 0), rod(0.13, 0.17, 0.16, 10).rotateZ(Math.PI / 2).translate(-1.06, 1.46, 0), ...[-0.58, -0.76, -0.94].map((x) => ring(0.135, 0.022).rotateY(Math.PI / 2).translate(x, 1.46, 0)), tube([[-0.5, 1.52, -0.06], [-0.62, 1.68, -0.04], [-0.95, 1.6, 0]], [0.03, 0.045, 0.03], 6)) },
    { bone: "forearmR", finish: "glow", build: () => join(ball(0.12, 1).translate(-1.1, 1.46, 0), rod(0.055, 0.055, 0.3, 8).rotateZ(Math.PI / 2).translate(-0.78, 1.62, 0)) },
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
