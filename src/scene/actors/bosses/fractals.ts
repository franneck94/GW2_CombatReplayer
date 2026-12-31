/* Bosses of the fractals and those who fight beside them. Ai, Arkk and Artsariiv are in magi.ts. */
import { ball, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { around, both, floating, nodding, Sculpture, stepping, striking, type Limb } from "../sculpture.ts";
import type { Body } from "../body.ts";
import { clawedDeimos } from "./bastion.ts";
import { cerus } from "./cerus.ts";
import { ensolyss } from "./ensolyss.ts";
import { eparch } from "./eparch.ts";
import { ETERNAL_TYRANT } from "./eternal-tyrant.ts";
import { KANAXAI } from "./kanaxai.ts";
import { cruelty, judgment, spite } from "./kryptis.ts";
import { mama } from "./mama.ts";
import { edge, line, own, owns, ribbon, aroundLeg, skin, standing, wrap, type Place } from "./shapes.ts";
import { echo, siax } from "./siax.ts";
import { SKORVALD } from "./skorvald.ts";
import { whisperingShadow } from "./whispering-shadow.ts";

const CORSET = wrap([[1.42, 0.17, 0.12, 0.15], [1.33, 0.178, 0.15, 0.158], [1.22, 0.145, 0.132, 0.12], [1.1, 0.118, 0.11, 0.094], [0.98, 0.16, 0.135, 0.14]]);
const GREAVE = aroundLeg([[0.075, 0.54], [0.068, 0.44], [0.062, 0.3], [0.05, 0.12]]);

/** The clockwork knights of Scarlet that MAMA calls: slim machines of dark bronze with ribs like wings and a light in their middle */
const knight = (light: number): Costume => ({
  colors: { body: 0x2b2420, joints: 0x15110f, armor: 0x5c452c, cloth: 0x1f1a18, accent: light, glow: light, shine: 1.4 },
  slim: 0.014, narrow: 0.88, upright: 0.4,
  parts: [
    { bone: "head", finish: "armor", build: () => join(turned([[0.02, 1.86], [0.08, 1.82], [0.108, 1.74], [0.1, 1.64], [0.05, 1.575]], 16).translate(0, 0, 0.008), ...[-2, -1, 0, 1, 2].map((index) => cone(0.017, 0.17 - Math.abs(index) * 0.03, 4).rotateZ(index * -0.36).translate(index * 0.045, 1.9 - Math.abs(index) * 0.025, 0))) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => box(0.032, 0.009, 0.014).rotateZ(side * 0.25).translate(side * 0.036, 1.71, 0.112))) },
    { bone: "spine003", finish: "armor", build: () => join(skin(CORSET, { last: 0.52, rows: 8 }), ...both((side) => line(CORSET, [[side * 0.3, 0.05], [side * 0.5, 0.35], [side * 0.15, 0.6]], 0.006, 0.004)), ring(0.075, 0.012).rotateX(Math.PI / 2).translate(0, 1.5, -0.01)) },
    { bone: "spine002", finish: "armor", build: () => join(...[0.62, 0.7, 0.78, 0.86, 0.94].map((along) => edge(CORSET, along, 0.0075, { steps: 32, lift: 0.004 })), ...around(6, (angle) => ribbon(CORSET, [[angle + 0.3, 0.55], [angle + 0.3, 0.75], [angle + 0.3, 0.98]] as Place[], 0.02, 0.004))) },
    { bone: "spine002", finish: "glow", build: () => standing(ball(0.05, 3).scale(1, 1.1, 0.6), CORSET, [0, 0.74], 0.01) },
    /* ribs that open behind the shoulders */
    { bone: "spine003", finish: "armor", build: () => join(...both((side) => [0, 1, 2, 3, 4].map((index) => { const [x, y] = [Math.cos(1.25 - index * 0.42), Math.sin(1.25 - index * 0.42)]; const far = 0.86 - index * 0.07; return join(tube([[side * 0.05, 1.36 - index * 0.03, -0.14], [side * x * far * 0.55, 1.42 + y * far * 0.62, -0.26], [side * x * far, 1.38 + y * far, -0.2]], [0.02, 0.017, 0.008], 6), plate([[-0.03, 0], [0.03, 0], [0.045, 0.09], [0, 0.2], [-0.045, 0.09]], 0.012).rotateZ(-side * (Math.PI / 2 - Math.atan2(y, x))).translate(side * x * far * 0.94, 1.38 + y * far * 0.94, -0.2)); })).flat()) },
    ...owns("upper_arm", 0x5c452c, () => join(ball(0.082, 3).scale(1.2, 0.95, 1).translate(0.215, 1.455, -0.06), cone(0.028, 0.14, 5).rotateZ(-0.5).translate(0.26, 1.56, -0.06))),
    ...owns("forearm", 0x5c452c, () => join(rod(0.062, 0.046, 0.23, 10).rotateZ(-Math.PI / 2).translate(0.6, 1.435, -0.068), ...[0.5, 0.6, 0.7].map((x) => ring(0.058, 0.007).rotateY(Math.PI / 2).translate(x, 1.435, -0.068)))),
    { bone: "hips", finish: "armor", build: () => join(...around(7, (angle) => plate([[-0.045, 0], [0.045, 0], [0.05, -0.16], [0, -0.26], [-0.05, -0.16]], 0.01).rotateX(-0.16).translate(0, 0.99, 0.142).rotateY(angle))) },
    ...owns("shin", 0x5c452c, () => join(skin(GREAVE), cone(0.032, 0.12, 5).translate(0.094, 0.58, 0.06))),
    own("spine003", light, () => join(...both((side) => line(CORSET, [[Math.PI - side * 0.2, 0.05], [Math.PI - side * 0.12, 0.5]], 0.006, 0.006))), 0.8),
  ],
});

/** Pale stones in the shape of a giant, with golden light between them */
function construct(scale: number): Body {
  const [stone, light] = [rough(0x9d9484, { roughness: 0.85 }, { contrast: 0.9 }), glowing(0xffc23c, 1.2)];
  const piece = (at: [number, number, number], profile: [number, number][], phase: number): Limb => ({ at, motion: floating(phase, 0.018), shapes: [[stone, turned(profile, 9)], [light, ball(profile[0][0] * 0.7, 2).translate(0, profile[0][1], 0)]] });
  const limb = (at: [number, number, number], motion: Limb["motion"], ...limbs: Limb[]): Limb => ({ at, motion, shapes: [], limbs });
  return new Sculpture({
    height: 2.4, limbs: [
      { motion: floating(0, 0.02), shapes: [[stone, turned([[0.12, 1.98], [0.42, 1.92], [0.5, 1.72], [0.4, 1.42], [0.24, 1.26], [0.05, 1.22]], 12).scale(1, 1, 0.68), ring(0.27, 0.05).rotateX(Math.PI / 2).translate(0, 1.98, 0), turned([[0.2, 1.14], [0.24, 1.08], [0.17, 0.92], [0.02, 0.84]], 9).scale(1, 1, 0.75)], [light, ball(0.13, 2).translate(0, 1.18, 0)]] },
      { at: [0, 2.12, 0.05], motion: nodding(0.2), shapes: [[stone, turned([[0.02, 0.24], [0.15, 0.17], [0.17, 0.02], [0.1, -0.05]], 10)], [light, ...both((side) => ball(0.026, 2).translate(side * 0.055, 0.08, 0.145)), box(0.012, 0.1, 0.02).translate(0, 0.04, 0.155)]] },
      ...both((side) => limb([side * 0.62, 1.78, 0], striking(side, 1.2), piece([0, 0, 0], [[0.06, 0.2], [0.21, 0.02], [0.15, -0.12], [0.1, -0.34]], 2 + side), piece([side * 0.1, -0.66, 0.06], [[0.13, 0.18], [0.17, 0], [0.14, -0.24], [0.05, -0.36]], 4 + side), ...[-0.07, 0.07].map((x) => piece([side * 0.1 + x, -1.12, 0.1], [[0.04, 0.05], [0.05, -0.02], [0.004, -0.16]], 6 + side + x * 9)))),
      ...both((side) => limb([side * 0.22, 0.86, 0], stepping(side > 0 ? 0 : 1, 0.4), piece([0, -0.1, 0], [[0.1, 0.1], [0.14, 0], [0.1, -0.22], [0.03, -0.3]], 8 + side), piece([side * 0.03, -0.52, 0], [[0.09, 0.1], [0.12, 0], [0.09, -0.18], [0.03, -0.24]], 10 + side), piece([side * 0.03, -0.8, 0.04], [[0.06, 0.03], [0.1, -0.01], [0.09, -0.06]], 12 + side))),
    ],
  }, scale);
}

export const FRACTALS: LookTable = [
  /* Nightmare: MAMA with her green, red and blue knight, Siax with his echoes, Ensolyss */
  [[17021], { build: mama, scale: 2.3 }],
  [[16906], { costume: knight(0x58f060), weapons: ["Hammer", ""], scale: 1.9 }],
  [[16974], { costume: knight(0xff4028), weapons: ["Hammer", ""], scale: 1.9 }],
  [[16899], { costume: knight(0x4a90ff), weapons: ["Hammer", ""], scale: 1.9 }],
  [[17028], { build: siax, scale: 3 }],
  [[17068], { build: echo, scale: 1.5, opacity: 0.6 }],
  [[16948], { build: ensolyss, scale: 3 }],
  /* Shattered Observatory: Skorvald, and the Archdiviner, the Brazen Gladiator and the anomaly of Arkk */
  [[17632], { costume: SKORVALD, weapons: ["Dwarfstaff", ""], scale: 2.6 }],
  [[17893], { outfit: "Thief", ...colors(0x5a1a24, 0x14111c, 0x4a5cff), weapons: ["Hammer", ""], scale: 1.7 }],
  [[17730], { outfit: "Warrior", ...colors(0x232036, 0x0e0c18, 0x7a5cff), weapons: ["Axe", "Axe"], scale: 2 }],
  [[17720], { kind: "orb", ...colors(0x2a1c4c, 0x120c22, 0x9a6cff), scale: 2 }],
  /* Silent Surf and Kinfall */
  [[25577], { costume: KANAXAI, weapons: ["Emberaxe", "Emberaxe"], scale: 3 }],
  [[27010], { build: whisperingShadow, scale: 3 }],
  /* Lonely Tower: Cerus and Deimos, and Eparch with his incarnations of cruelty, judgment and spite */
  [[26257], { build: cerus, scale: 2.6 }],
  [[26226], { build: clawedDeimos, scale: 0.75 }],
  [[26231], { build: eparch, scale: 2.4 }],
  [[26270], { build: cruelty, scale: 1.8 }],
  [[26260], { build: judgment, scale: 1.8 }],
  [[26268], { build: spite, scale: 1.8 }],
  /* Solitary Throne: the Eternal Tyrant and his construct */
  [[28051], { costume: ETERNAL_TYRANT, weapons: ["Stormspear", ""], scale: 2.4 }],
  [[28108], { build: construct, scale: 2 }],
];
