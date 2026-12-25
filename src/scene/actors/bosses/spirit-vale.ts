/* Vale Guardian, Gorseval, Sabetha, and those who are with them */
import { ball, bowl, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { pair, skirt } from "../../figure/armor.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { boots, eyes, top, trousers } from "./clothes.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { around, both, floating, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";

/** A construct of old carved stones, held together by the magic of its color */
export const guardian = (color: number) => (scale: number) => {
  const [stone, shade, light] = [rough(0x7b808c), rough(0x40434d), glowing(color, 1.9)];
  const arms = both((side): Limb => ({
    at: [side * 0.68, 1.86, 0], motion: striking(side),
    shapes: [
      [stone, plate([[-0.22, -0.2], [0.2, -0.24], [0.3, 0.06], [0.12, 0.42], [-0.2, 0.2]], 0.34, 0.05).scale(side, 1, 1), rod(0.25, 0.16, 0.66, 5).translate(side * 0.1, -0.98, 0.04), box(0.32, 0.26, 0.36).translate(side * 0.1, -1.42, 0.06)],
      [shade, rod(0.1, 0.13, 0.42, 6).translate(side * 0.06, -0.42, 0), ...[-0.1, 0, 0.1].map((x) => box(0.075, 0.2, 0.1).translate(side * 0.1 + x, -1.6, 0.16))],
      [light, ball(0.09).translate(side * 0.08, -0.64, 0), box(0.02, 0.34, 0.02).translate(side * 0.1, -0.98, 0.26), box(0.2, 0.025, 0.02).translate(0, 0.02, 0.24)],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.24, 0.96, 0], motion: stepping(side > 0 ? 0 : 1),
    shapes: [
      [stone, rod(0.15, 0.2, 0.4, 5).translate(0, -0.2, 0), rod(0.24, 0.15, 0.42, 5).translate(side * 0.02, -0.7, 0), box(0.28, 0.12, 0.44).translate(side * 0.02, -0.9, 0.08)],
      [light, ball(0.075).translate(0, -0.45, 0)],
    ],
  }));
  return new Sculpture({
    height: 2.65,
    limbs: [
      {
        motion: floating(0, 0.025),
        shapes: [
          [stone, plate([[-0.44, 2.02], [0.44, 2.02], [0.54, 1.74], [0.28, 1.36], [-0.28, 1.36], [-0.54, 1.74]], 0.4, 0.06), plate([[-0.3, 1.14], [0.3, 1.14], [0.2, 0.88], [0, 0.74], [-0.2, 0.88]], 0.26, 0.05)],
          [shade, plate([[-0.24, 1.92], [0.24, 1.92], [0.28, 1.68], [0, 1.44], [-0.28, 1.68]], 0.05).translate(0, 0, 0.27), rod(0.13, 0.17, 0.3, 6).translate(0, 1.26, 0), ...[-0.3, 0.3].map((x) => cone(0.09, 0.5, 5).rotateX(-0.5).translate(x, 2.14, -0.18))],
          [light, shard(0.24, 0.46, 0.14).translate(0, 1.7, 0.31), ...[-1, 1].map((side) => box(0.24, 0.025, 0.02).rotateZ(side * 0.7).translate(side * 0.33, 1.62, 0.27)), ring(0.17, 0.02).rotateX(Math.PI / 2).translate(0, 1.26, 0)],
        ],
        limbs: [...arms, {
          at: [0, 2.08, 0.08], motion: nodding(0.2),
          shapes: [
            [stone, plate([[-0.15, 0], [0.15, 0], [0.2, 0.24], [0.1, 0.46], [0, 0.66], [-0.1, 0.46], [-0.2, 0.24]], 0.2, 0.04), ...[-1, 1].map((side) => cone(0.055, 0.34, 4).rotateZ(-side * 0.5).translate(side * 0.22, 0.42, 0))],
            [light, ...[-1, 1].map((side) => box(0.1, 0.035, 0.03).rotateZ(side * 0.3).translate(side * 0.075, 0.24, 0.16)), box(0.02, 0.2, 0.03).translate(0, 0.42, 0.15)],
          ],
        }],
      },
      ...legs,
    ],
  }, scale);
};

/** Bones on a string, thick and thin in turns */
const vertebrae = (count: number, thick: number) => Array.from({ length: count }, (_, index) => (index % 2 ? 0.45 : 1) * thick * (1 - (index / count) * 0.85));

/** Bent over on long arms of twisted wood, with a mask of bone and tails of vertebrae */
function gorseval(scale: number): Sculpture {
  const [wood, bone, dark, tongue, light] = [rough(0x545674), rough(0xd6ccb8), rough(0x262838), smooth(0x9a2848, { roughness: 0.4 }), glowing(0x48e2ff, 2)];
  const ribs = [-1.05, -0.7, -0.36, 0, 0.36, 0.7, 1.05].map((angle, index) =>
    tube([[0, -0.34, 0.16], [Math.sin(angle) * 0.42, 0.06, 0.2 - Math.abs(angle) * 0.12], [Math.sin(angle) * 0.68, Math.cos(angle) * 0.7 + 0.02, -0.02 - Math.abs(angle) * 0.1], [Math.sin(angle) * (index % 2 ? 0.92 : 0.72), Math.cos(angle) * (index % 2 ? 1.12 : 0.86), -0.2]], [0.05, 0.13, 0.12, 0.02], 6));
  const arms = both((side): Limb => ({
    at: [side * 0.32, 1.42, 0.18], motion: striking(side, 0.7),
    shapes: [
      [wood, tube([[0, 0, 0], [side * 0.55, 0.12, 0.1], [side * 0.98, -0.16, 0.24], [side * 1.12, -0.75, 0.42], [side * 1.2, -1.3, 0.5]], [0.2, 0.17, 0.19, 0.13, 0.1]),
        tube([[side * 0.1, 0.12, -0.05], [side * 0.6, 0.02, 0.2], [side * 1.02, -0.4, 0.22], [side * 1.16, -1.1, 0.4]], [0.05, 0.07, 0.06, 0.03], 5),
        ...[-0.5, 0, 0.55].map((turn) => tube([[side * 1.2, -1.28, 0.5], [side * 1.2 + Math.sin(turn) * 0.22, -1.32, 0.5 + Math.cos(turn) * 0.24], [side * 1.2 + Math.sin(turn) * 0.34, -1.42, 0.5 + Math.cos(turn) * 0.42]], [0.07, 0.055, 0.01], 5)),
        cone(0.05, 0.4, 5).rotateZ(-side * 0.3).translate(side * 1.0, 0.12, 0.2)],
      [light, ...[[0.62, 0.06, 0.24], [1.08, -0.5, 0.42], [1.18, -1.02, 0.52]].map(([x, y, z]) => shard(0.07, 0.3, 0.05).rotateZ(-side * 0.4).translate(side * x, y, z))],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.2, 0.82, -0.42], motion: stepping(side > 0 ? 0 : 1, 0.35),
    shapes: [[wood, tube([[0, 0, 0], [side * 0.4, 0.06, 0.14], [side * 0.46, -0.42, 0.02], [side * 0.5, -0.8, 0.12]], [0.18, 0.15, 0.1, 0.07]), ...[-0.4, 0.1, 0.6].map((turn) => tube([[side * 0.5, -0.76, 0.12], [side * 0.5 + Math.sin(turn) * 0.2, -0.8, 0.12 + Math.cos(turn) * 0.24]], [0.05, 0.01], 5))]],
  }));
  const tails = [[-0.42, 1.0], [0.42, 1.25], [-0.2, 1.5], [0.24, 0.85], [0, 1.75]].map(([lean, length], index): Limb => ({
    at: [lean * 0.6, 1.12, -0.42], motion: waving(index % 2 ? "z" : "x", 0.16, 0.9 + index * 0.13, index * 1.3),
    shapes: [[bone, tube([[0, 0, 0], [lean * 1.1, 0.25, -0.4], [lean * 2, length * 0.62, -0.62], [lean * 2.5, length * 0.9, -0.3], [lean * 2.2, length * 0.92, 0.05]], vertebrae(17, 0.085), 6)]],
  }));
  return new Sculpture({
    height: 2.55,
    limbs: [
      { shapes: [[wood, tube([[0, 0.78, -0.62], [0, 1.02, -0.3], [0, 1.32, 0.1], [0, 1.46, 0.42]], [0.2, 0.32, 0.4, 0.2]), ...[-1, 1].flatMap((side) => [0, 1, 2].map((row) => tube([[side * 0.08, 1.46 - row * 0.16, 0.2 - row * 0.26], [side * 0.4, 1.3 - row * 0.14, 0.12 - row * 0.24], [side * 0.18, 0.98 - row * 0.1, 0.24 - row * 0.2]], [0.05, 0.07, 0.03], 5)))], [light, ball(0.19).translate(0, 1.06, 0.12)]] },
      ...arms, ...legs, ...tails,
      {
        at: [0, 1.62, 0.52], motion: nodding(0.3),
        shapes: [
          [bone, ...ribs, ball(0.2, 2).scale(0.9, 0.8, 0.9).translate(0, -0.2, 0.2), ...[-0.12, -0.06, 0, 0.06, 0.12].map((x) => cone(0.022, 0.13, 4).rotateX(Math.PI).translate(x, -0.38, 0.3 - Math.abs(x) * 0.6))],
          [dark, ball(0.17, 1).translate(0, -0.36, 0.1), ...[-1, 1].map((side) => ball(0.05).translate(side * 0.11, -0.18, 0.33))],
          [tongue, tube([[0, -0.36, 0.16], [0.02, -0.5, 0.34], [0, -0.78, 0.36], [0.05, -1, 0.28]], [0.09, 0.1, 0.08, 0.02], 6)],
          [light, ...[-1, 1].map((side) => ball(0.022).translate(side * 0.11, -0.17, 0.375))],
        ],
      },
    ],
  }, scale);
}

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
  [[15438], { build: guardian(0xe4ecff), scale: 1.9 }],
  [[15420], { build: guardian(0x3ce860), scale: 1.5 }],
  [[15431], { build: guardian(0x3a92ff), scale: 1.5 }],
  [[15433], { build: guardian(0xff3a2c), scale: 1.5 }],
  [[15426], { kind: "orb", ...colors(0x2a4a30, 0x1a2e1e, 0x6cff7a), scale: 1.2 }],
  [[15429], { build: gorseval, scale: 3.4 }],
  [[15434], { costume: CHARGED_SOUL, scale: 1.5, opacity: 0.85 }],
  [[16024, 16005, 15414, 15410, 15389, 15409, 15390, 15425], SPIRIT],
  [[15375], { costume: SABETHA, weapons: ["", ""], scale: 1.35 }],
  [[15430], { outfit: "Engineer", weapons: ["Pistol", "Pistol"], scale: 1.2 }],
  [[15372], { ...BANDIT, scale: 1.2 }],
  [[15404], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[15400, 15397, 15421, 16065, 16117, 16138], BANDIT],
];
