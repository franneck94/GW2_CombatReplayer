/* Vale Guardian, Gorseval, Sabetha, and those who are with them */
import { ball, box, cone, join, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { pair } from "../../figure/armor.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { boots, eyes, top, trousers } from "./clothes.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { around, both, Sculpture } from "../sculpture.ts";
import { gorseval } from "./gorseval.ts";
import { SABETHA, SABETHA_MOVES } from "./sabetha.ts";
import { seeker, splitGuardian, valeGuardian } from "./vale-guardian.ts";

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

/** How wide the egg is at a height, both in meters */
const EGG: [number, number][] = [[0.02, 0], [0.5, 0.08], [0.76, 0.36], [0.86, 0.8], [0.8, 1.35], [0.64, 1.82], [0.4, 2.18], [0.18, 2.36], [0.02, 2.42]];

/** The egg of spirits that Gorseval puts somebody into. They can be seen through its shell. */
export function spectralEgg(scale: number): Sculpture {
  const shell = smooth(0x3f9cff, { emissive: 0x1557c8, emissiveIntensity: 0.55, roughness: 0.15, opacity: 0.3, depthWrite: false });
  const light = glowing(0x7fd0ff, 1.6);
  /* veins of light that wind up over the shell */
  const veins = around(5, (angle) => tube(EGG.slice(1, -1).map(([x, y], index) => [Math.cos(angle + index * 0.22) * x * 1.01, y, Math.sin(angle + index * 0.22) * x * 1.01]), [0.012, 0.022, 0.012], 4));
  return new Sculpture({ height: 2.4, limbs: [{ shapes: [[shell, turned(EGG, 28)], [light, ...veins, ring(0.62, 0.035).rotateX(Math.PI / 2).translate(0, 0.14, 0)]] }] }, scale);
}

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
  [[15429], { build: gorseval, scale: 3.1 }],
  [[15434], { costume: CHARGED_SOUL, scale: 1.5, opacity: 0.85 }],
  [[16024, 16005, 15414, 15410, 15389, 15409, 15390, 15425], SPIRIT],
  [[15375], { costume: SABETHA, weapons: ["", ""], scale: 1.35, moves: SABETHA_MOVES }],
  [[15430], { outfit: "Engineer", weapons: ["Pistol", "Pistol"], scale: 1.2 }],
  [[15372], { ...BANDIT, scale: 1.2 }],
  [[15404], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[15400, 15397, 15421, 16065, 16117, 16138], BANDIT],
];
