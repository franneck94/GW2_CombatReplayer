/* Mythwright Gambit: the largos twins, and Qadim with everything that he calls. The Conjured Amalgamate has its own file. */
import { pair } from "../../figure/armor.ts";
import { ball, boulder, bowl, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, rough, smooth } from "../creature.ts";
import type { Costume, LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, turning, waving, type Limb } from "../sculpture.ts";
import { conjuredShield, conjuredSword } from "./amalgamate.ts";
import { QADIM } from "./djinn.ts";
import { wyvern } from "./wyvern.ts";

type Spot = [x: number, y: number];

/** The fins of a manta ray, which hang from the shoulders */
const FIN: Spot[] = [[0.06, 1.5], [0.3, 1.78], [0.62, 1.95], [1.02, 1.9], [1.3, 1.62], [1.12, 1.52], [1.06, 1.24], [0.88, 0.98], [0.7, 0.62], [0.52, 0.86], [0.34, 0.74], [0.08, 1.06]];
const fins = () => join(...both((side) => plate(FIN.map(([x, y]) => [x * side, y]), 0.014).rotateY(side * 0.32).translate(0, 0, -0.17)));
/** Shining stripes that run from the edge of the fin to the shoulder */
const stripes = () => join(...both((side) => join(...[[0.36, 1.72, 0.98], [0.5, 1.82, 0.92], [0.64, 1.85, 0.84], [0.78, 1.84, 1.02], [0.92, 1.8, 1.2], [1.04, 1.72, 1.4]].map(([x, top, bottom]) => join(...[-1, 1].map((face) => tube([[x * side, top, 0], [(x - 0.03) * side, (top + bottom) / 2, 0], [(x - 0.12) * side, bottom, 0]], [0.012, 0.018, 0.004], 4).scale(1, 1, 0.6).translate(0, 0, face * 0.012))))).rotateY(side * 0.32).translate(0, 0, -0.17)));

const NIKARE: Costume = {
  colors: { body: 0x4a5f78, joints: 0x1d2632, armor: 0x8f7440, cloth: 0x15213e, accent: 0xc49c50, glow: 0x2f9dff },
  proportions: { spine003: 1.08 },
  parts: [
    { bone: "head", finish: "armor", build: () => join(bowl(0.15, Math.PI * 0.62).rotateX(-0.35).scale(0.95, 1.12, 1.08).translate(0, 1.68, -0.012), plate([[-0.02, 0.1], [0.02, 0.1], [0.05, 0.02], [0.03, -0.12], [-0.03, -0.12], [-0.05, 0.02]], 0.014).translate(0, 1.7, 0.13), ...[0, 1, 2].map((index) => cone(0.03, 0.2 - index * 0.04, 4).rotateX(-0.9 - index * 0.35).translate(0, 1.86 - index * 0.07, -0.08 - index * 0.06))) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => box(0.04, 0.016, 0.02).rotateZ(side * 0.25).translate(side * 0.06, 1.7, 0.125))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.15, 1.12], [0.2, 1.3], [0.19, 1.42], [0.11, 1.49]], 12).scale(1, 1, 0.78), ...[1.18, 1.26, 1.34].map((y, index) => plate([[-0.13 - index * 0.015, 0.03], [0, 0], [0.13 + index * 0.015, 0.03], [0.1, 0.07], [0, 0.045], [-0.1, 0.07]], 0.012).translate(0, y, 0.14 + index * 0.006))) },
    ...pair("upper_arm", "armor", () => join(...[0, 1, 2].map((index) => plate([[0, -0.075], [0.13, -0.04], [0.19, 0.03], [0.05, 0.075]], 0.018).rotateX(-0.7).translate(0.17 + index * 0.06, 1.5 - index * 0.02, -0.02)))),
    { bone: "spine003", finish: "cloth", build: fins },
    { bone: "spine003", finish: "glow", build: stripes },
    ...pair("forearm", "armor", () => join(rod(0.062, 0.048, 0.22, 8).rotateZ(-Math.PI / 2).translate(0.61, 1.46, -0.02), plate([[-0.1, 0], [0.1, 0], [-0.12, 0.13]], 0.01).translate(0.6, 1.5, -0.02))),
    ...pair("shin", "armor", () => join(rod(0.054, 0.075, 0.32, 8).translate(0.098, 0.3, -0.005), plate([[0, 0.12], [0.12, 0.2], [0.02, -0.12]], 0.01).translate(0.14, 0.34, -0.02))),
    { bone: "hips", finish: "armor", build: () => join(...around(8, (angle) => plate([[-0.06, 0], [0.06, 0], [0.075, -0.24], [0, -0.36], [-0.075, -0.24]], 0.014).rotateX(-0.14).translate(0, 1, 0.15).rotateY(angle))) },
    { bone: "hips", finish: "accent", build: () => ring(0.16, 0.024).scale(1, 0.84, 1.2).rotateX(Math.PI / 2).translate(0, 1.01, 0.01) },
  ],
};
const KENUT: Costume = {
  colors: { body: 0xaec4a8, joints: 0x27303a, armor: 0xb88c3e, cloth: 0x101a38, accent: 0xe4ecdf, glow: 0x34f0b0 },
  proportions: { spine003: 0.95 },
  parts: [
    /* white hair and a golden mask at the side of the head */
    { bone: "head", finish: "accent", build: () => join(bowl(0.146, Math.PI * 0.55).rotateX(-0.3).scale(0.96, 1.06, 1.06).translate(0, 1.69, -0.012), ...[-0.06, 0, 0.06].map((x) => tube([[x, 1.78, -0.1], [x * 1.4, 1.6, -0.19], [x * 1.8, 1.4, -0.2]], [0.06, 0.05, 0.006], 5))) },
    { bone: "head", finish: "armor", build: () => join(...both((side) => plate([[0, 0], [0.12, 0.1], [0.22, 0.24], [0.06, 0.12]], 0.012).rotateY(side > 0 ? -1.2 : Math.PI + 1.2).translate(side * 0.11, 1.7, 0.04))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.125, 1.1], [0.135, 1.2], [0.17, 1.32], [0.12, 1.4]], 12).scale(1, 1, 0.84), ...[1.14, 1.2, 1.26].map((y) => plate([[-0.07, 0.025], [0, 0], [0.07, 0.025], [0, 0.045]], 0.014).translate(0, y, 0.13)), ring(0.075, 0.018).rotateX(Math.PI / 2).translate(0, 1.5, 0)) },
    { bone: "spine003", finish: "cloth", build: fins },
    { bone: "spine003", finish: "glow", build: stripes },
    ...pair("upper_arm", "armor", () => join(...[0.36, 0.42, 0.48].map((x) => ring(0.052, 0.012).rotateY(Math.PI / 2).translate(x, 1.46, -0.01)))),
    ...pair("forearm", "armor", () => rod(0.054, 0.042, 0.24, 8).rotateZ(-Math.PI / 2).translate(0.61, 1.46, -0.02)),
    { bone: "hips", finish: "cloth", build: () => turned([[0.135, 1.1], [0.165, 1], [0.17, 0.9], [0.1, 0.84]], 12).scale(1, 1, 0.92) },
    { bone: "hips", finish: "armor", build: () => join(ring(0.158, 0.02).scale(1, 0.84, 1.2).rotateX(Math.PI / 2).translate(0, 1.01, 0.01), plate([[-0.05, 0], [0.05, 0], [0, -0.16]], 0.014).translate(0, 1, 0.15)) },
    ...pair("shin", "armor", () => join(rod(0.05, 0.068, 0.36, 8).translate(0.098, 0.3, -0.005), cone(0.03, 0.14, 4).translate(0.098, 0.55, 0.04))),
    ...pair("thigh", "cloth", () => rod(0.082, 0.094, 0.2, 9).translate(0.098, 0.72, 0)),
  ],
};

/** Three heads: fire in the middle, ice on its right, acid on its left */
function hydra(scale: number): Sculpture {
  const [red, pale, claw, fire, blue, white, green, yellow, light] = [rough(0x8a3a26), rough(0xb98a62), rough(0xd8c4a4), burning(0xff6a1c, 0x5a1c10), rough(0x4c84b0), rough(0xa8c4d2), rough(0x5a7a2a), rough(0xb8bc48), glowing(0xffd070, 1.6)];
  const head = (skin: typeof red, belly: typeof red, at: [number, number, number], size: number, phase: number, hasFins: boolean): Limb => ({
    at, motion: all(waving("y", 0.16, 0.9, phase), (part, { time, strike }) => void (part.rotation.x = Math.sin(time * 1.1 + phase) * 0.07 + strike * 0.5)),
    shapes: [
      [skin, tube([[0, 0, 0], [0, 0.08, 0.32], [0, 0, 0.6]], [0.17, 0.17, 0.09], 7).scale(size, size, size), tube([[0, -0.1, 0.06], [0, -0.2, 0.32], [0, -0.26, 0.52]], [0.1, 0.085, 0.04], 6).scale(size, size, size)],
      [belly, ...both((side) => tube([[side * 0.1, 0.1, 0], [side * 0.18, 0.24, -0.2], [side * 0.15, 0.32, -0.42]], [0.05, 0.04, 0.004], 5).scale(size, size, size)), ...both((side) => join(...[0.28, 0.4, 0.52].map((z) => cone(0.02, 0.1, 4).rotateX(Math.PI).translate(side * 0.07, -0.08 - z * 0.08, z))).scale(size, size, size))],
      [light, ...both((side) => ball(0.035 * size).translate(side * 0.14 * size, 0.1 * size, 0.2 * size))],
      ...(hasFins ? [[fire, ...both((side) => plate([[0, 0], [0.34, 0.4], [0.62, 0.34], [0.72, 0], [0.62, -0.42], [0.36, -0.3], [0.12, -0.16]].map(([x, y]): Spot => [x * side, y]), 0.02).rotateY(side * 0.5).translate(side * 0.1, 0.05, -0.04))] as Limb["shapes"][number]] : []),
    ],
  });
  return new Sculpture({
    height: 2.75,
    limbs: [
      { shapes: [[red, tube([[0, 0.42, -0.95], [0, 0.55, -0.4], [0, 0.78, 0.1], [0, 1.02, 0.3]], [0.3, 0.48, 0.52, 0.34], 9), ...both((side) => tube([[side * 0.34, 0.5, -0.6], [side * 0.62, 0.42, -0.36], [side * 0.6, 0.06, -0.3]], [0.22, 0.17, 0.12], 7))], [pale, tube([[0, 0.34, -0.7], [0, 0.42, -0.2], [0, 0.68, 0.34]], [0.24, 0.38, 0.4], 8), ...[-0.7, -0.4, -0.1].map((z, index) => cone(0.07, 0.3, 4).rotateX(-0.5).translate(0, 0.98 + index * 0.13, z))]] },
      ...both((side): Limb => ({
        at: [side * 0.42, 0.86, 0.26], motion: stepping(side > 0 ? 0 : 1, 0.3),
        shapes: [[red, tube([[0, 0, 0], [side * 0.36, -0.02, 0.12], [side * 0.46, -0.42, 0.26], [side * 0.44, -0.74, 0.3]], [0.26, 0.2, 0.14, 0.17], 7)], [claw, ...[-0.6, -0.2, 0.2, 0.6].map((angle) => cone(0.05, 0.32, 5).rotateX(Math.PI / 2 + 0.2).translate(0, -0.79, 0.24).rotateY(angle).translate(side * 0.44, 0, 0.26))]],
      })),
      { motion: waving("x", 0.04, 0.8), shapes: [[red, tube([[0, 0.9, 0.24], [0, 1.4, 0.3], [0, 1.85, 0.1], [0, 2.25, 0.2]], [0.3, 0.2, 0.17, 0.16], 8)], [pale, tube([[0, 0.92, 0.36], [0, 1.4, 0.42], [0, 1.85, 0.22]], [0.2, 0.14, 0.1], 6)]], limbs: [head(red, pale, [0, 2.32, 0.2], 1.05, 0, true)] },
      { motion: waving("x", 0.05, 0.9, 1), shapes: [[white, tube([[-0.24, 0.8, 0.2], [-0.62, 1.1, 0.2], [-0.72, 1.55, 0.1], [-0.92, 1.72, 0.3]], [0.24, 0.17, 0.14, 0.13], 7)]], limbs: [head(blue, white, [-0.96, 1.74, 0.36], 0.86, 2, false)] },
      { motion: waving("x", 0.05, 0.9, 2.4), shapes: [[green, tube([[0.24, 0.8, 0.2], [0.68, 0.95, 0.3], [0.86, 1.32, 0.24], [1.04, 1.44, 0.44]], [0.24, 0.17, 0.14, 0.13], 7)]], limbs: [head(yellow, green, [1.08, 1.46, 0.5], 0.86, 4, false)] },
      { at: [0, 0.42, -0.9], motion: waving("y", 0.2, 0.9), shapes: [[red, tube([[0, 0, 0.1], [0, -0.1, -0.6], [0, -0.26, -1.3], [0, -0.2, -1.9]], [0.28, 0.2, 0.1, 0.008], 7)]] },
    ],
  }, scale);
}

const EMBER = 0xff7a1c;
/** A destroyer on two legs, with blades for arms */
function emberknight(scale: number): Sculpture {
  const [rock, fire] = [rough(0x1f1715, { roughness: 0.85 }), burning(EMBER, 0x3a0f06)];
  return new Sculpture({
    height: 2.15,
    limbs: [
      { shapes: [[fire, ball(0.24, 2).scale(1, 1.3, 0.8).translate(0, 1.36, 0.08), rod(0.12, 0.15, 0.3, 8).translate(0, 1.04, 0.02)], [rock, ...both((side) => join(plate([[side * 0.06, 0.26], [side * 0.36, 0.2], [side * 0.3, -0.06], [side * 0.13, -0.24], [side * 0.16, 0]], 0.09).translate(0, 1.4, 0.16), boulder(0.42, 0.3, 0.4, 12 + side).translate(side * 0.36, 1.62, -0.02), ...[0, 1, 2].map((index) => cone(0.045, 0.34 - index * 0.06, 4).rotateZ(-side * (0.4 + index * 0.4)).translate(side * (0.32 + index * 0.1), 1.82 - index * 0.08, -0.08)))), plate([[-0.34, 0.3], [0.34, 0.3], [0.2, -0.3], [-0.2, -0.3]], 0.14).translate(0, 1.4, -0.14), boulder(0.44, 0.24, 0.32, 15).translate(0, 0.94, 0), ...[1.7, 1.5, 1.3].map((y, index) => cone(0.05, 0.34, 4).rotateX(-1).translate(0, y, -0.28 - index * 0.02))]] },
      { at: [0, 1.66, 0.12], motion: nodding(0.3), shapes: [[fire, ball(0.13, 2).scale(0.9, 1.1, 1).translate(0, 0.14, 0.03)], [rock, plate([[-0.13, 0.1], [0.13, 0.1], [0.05, 0.3], [-0.05, 0.3]], 0.12).translate(0, 0.02, -0.02), ...[-2, -1, 0, 1, 2].map((index) => cone(0.04, 0.5 - Math.abs(index) * 0.09, 4).rotateX(-0.75).rotateZ(-index * 0.3).translate(index * 0.07, 0.36 - Math.abs(index) * 0.04, -0.14)), plate([[-0.09, 0], [0.09, 0], [0, -0.13]], 0.05).translate(0, 0.06, 0.12)]] },
      ...both((side): Limb => ({ at: [side * 0.4, 1.56, 0], motion: striking(side, 1.4), shapes: [[rock, tube([[0, 0, 0], [side * 0.12, -0.24, -0.02], [side * 0.14, -0.46, 0.12]], [0.1, 0.09, 0.075], 6), plate([[-0.07, 0.1], [0.07, 0.12], [0.1, -0.4], [0.02, -0.92], [-0.05, -0.4]].map(([x, y]): Spot => [x * side, y]), 0.05).rotateX(-0.75).translate(side * 0.15, -0.5, 0.18)], [fire, box(0.03, 0.55, 0.05).rotateX(-0.75).translate(side * 0.16, -0.72, 0.36)]] })),
      ...both((side): Limb => ({ at: [side * 0.18, 0.94, 0], motion: stepping(side > 0 ? 0 : 1, 0.45), shapes: [[rock, tube([[0, 0, 0], [side * 0.08, -0.3, 0.14], [side * 0.08, -0.6, -0.08], [side * 0.09, -0.86, 0]], [0.15, 0.14, 0.09, 0.09], 6), ...[-0.35, 0.35].map((angle) => box(0.1, 0.1, 0.34).translate(0, -0.89, 0.12).rotateY(angle).translate(side * 0.09, 0, 0)), cone(0.05, 0.24, 4).rotateX(0.7).translate(side * 0.08, -0.22, 0.26)], [fire, ball(0.075).translate(side * 0.08, -0.46, 0.02)]] })),
    ],
  }, scale);
}

/** A destroyer like a crab, with two long curved pincers */
export const destroyerCrab = (stone: number, light: number) => (scale: number): Sculpture => {
  const [rock, fire, tip] = [rough(stone, { roughness: 0.8 }), burning(light, 0x3a0f06), glowing(light, 1.1)];
  return new Sculpture({
    height: 1.7,
    motion: (part, { time }) => void (part.position.y = Math.sin(time * 1.6) * 0.02),
    limbs: [
      { at: [0, 0.78, 0], motion: nodding(0.12), shapes: [[fire, ball(0.23, 2).scale(1, 1.15, 0.8).translate(0, 0.06, 0.1)], [rock, boulder(0.74, 0.5, 0.66, 31).translate(0, 0.02, -0.2), ...both((side) => plate([[side * 0.12, 0.42], [side * 0.34, 0.24], [side * 0.3, -0.16], [side * 0.13, -0.26], [side * 0.17, 0.06]], 0.12).translate(0, 0.06, 0.2)), ...[-2, -1, 0, 1, 2].map((index) => tube([[index * 0.12, 0.2, -0.16], [index * 0.2, 0.52, -0.24], [index * 0.21, 0.92 - Math.abs(index) * 0.14, -0.1]], [0.12, 0.09, 0.006], 5))], [tip, ...both((side) => ball(0.03).translate(side * 0.08, 0.14, 0.3))]] },
      ...both((side) => [0, 1, 2].map((index): Limb => ({ at: [side * 0.28, 0.74, 0.02 - index * 0.2], motion: crawling(index * 2.1 + (side > 0 ? Math.PI : 0), side), shapes: [[rock, tube([[0, 0, 0], [side * 0.36, 0.26, 0], [side * 0.6, -0.1, 0], [side * 0.72, -0.76, 0]], [0.08, 0.07, 0.06, 0.012], 5).rotateY(side * (index - 1) * 0.55)]] }))).flat(),
      ...both((side): Limb => ({ at: [side * 0.3, 0.68, 0.24], motion: (part, { time, strike }) => { part.rotation.y = -side * (0.12 + Math.sin(time * 1.2 + side) * 0.1 + strike * 0.4); part.rotation.x = -strike * 0.35; }, shapes: [[rock, tube([[0, 0, 0], [side * 0.36, -0.02, 0.2], [side * 0.6, -0.4, 0.5]], [0.1, 0.09, 0.11], 6), tube([[side * 0.6, -0.44, 0.44], [side * 0.8, -0.5, 0.86], [side * 0.62, -0.52, 1.24], [side * 0.22, -0.5, 1.32]], [0.13, 0.16, 0.12, 0.01], 6)], [tip, cone(0.05, 0.16, 5).rotateZ(side * 1.45).translate(side * 0.2, -0.5, 1.32)]] })),
    ],
  }, scale);
};

/** Stones around a burning or frozen core, which hang in the air */
export const elemental = (stone: number, light: number) => (scale: number): Sculpture => {
  const [rock, core, eye] = [rough(stone), burning(light, 0x2a1410), glowing(light, 1.8)];
  return new Sculpture({
    height: 1.7,
    motion: (part, { time }) => void (part.position.y = Math.sin(time * 1.5) * 0.05),
    limbs: [
      { shapes: [[core, tube([[0, 0.12, 0], [0.06, 0.5, 0.02], [-0.03, 0.9, 0], [0, 1.25, 0.04]], [0.05, 0.17, 0.2, 0.16], 8)]] },
      { at: [0, 1.38, 0.06], motion: nodding(0.3), shapes: [[rock, boulder(0.42, 0.34, 0.4, 41), ...both((side) => cone(0.07, 0.26, 4).rotateZ(-side * 0.5).translate(side * 0.16, 0.22, -0.04))], [eye, ...both((side) => box(0.08, 0.035, 0.04).rotateZ(side * 0.3).translate(side * 0.085, 0.02, 0.2))]] },
      ...both((side): Limb => ({ at: [side * 0.34, 1.12, 0], motion: striking(side, 1.4), shapes: [[rock, boulder(0.34, 0.3, 0.34, 43 + side), boulder(0.2, 0.26, 0.22, 45 + side).translate(side * 0.16, -0.32, 0.06), boulder(0.32, 0.36, 0.34, 47 + side).translate(side * 0.2, -0.66, 0.14)]] })),
      { motion: turning(0.8), shapes: [[rock, ...around(5, (angle, index) => boulder(0.26, 0.22 + (index % 2) * 0.1, 0.2, 50 + index).translate(0, 0.66 + (index % 3) * 0.12, 0.27).rotateY(angle))]] },
      { motion: turning(-1.1), shapes: [[rock, ...around(4, (angle, index) => boulder(0.17, 0.16, 0.15, 60 + index).translate(0, 0.3 + (index % 2) * 0.12, 0.17).rotateY(angle))]] },
    ],
  }, scale);
};

/** Flames that turn around a white-hot ball */
function greatFire(scale: number): Sculpture {
  const [flame, bright, white] = [burning(0xff8a1c, 0x9a2c08, 1.6, 0.72), glowing(0xffa838, 1.5), glowing(0xffe8c0, 2.4)];
  /** Tongues of fire around a circle. They lean outwards at first and meet again at the top. */
  const flames = (count: number, radius: number, height: number, thickness: number) => around(count, (angle, index) => {
    const top = height * (0.8 + ((index * 3) % 5) * 0.1);
    return tube([[0, 0, radius], [thickness * 0.8, top * 0.36, radius * 1.3], [-thickness * 0.6, top * 0.7, radius * 0.85], [thickness * 0.5, top, radius * 0.35]], [thickness * 0.8, thickness, thickness * 0.6, 0.004], 5).rotateY(angle);
  });
  const flickering = (phase: number): Limb["motion"] => (part, { time }) => {
    part.rotation.y = time * (phase % 2 ? 0.9 : -0.7);
    part.scale.y = 1 + Math.sin(time * 5.3 + phase) * 0.07 + Math.sin(time * 8.1 + phase * 2) * 0.04;
  };
  return new Sculpture({
    height: 2,
    limbs: [
      { motion: flickering(1), shapes: [[flame, ...flames(8, 0.3, 1.35, 0.17)]] },
      { motion: flickering(2), shapes: [[flame, ...flames(9, 0.46, 0.7, 0.13)]] },
      { motion: flickering(3), shapes: [[bright, ...flames(6, 0.16, 2, 0.085)]] },
      { at: [0, 1.36, 0.12], motion: floating(0, 0.07), shapes: [[white, ball(0.21, 2)]] },
      { at: [0, 1.36, 0], motion: turning(3), shapes: [[flame, ...around(3, (angle) => tube([[0.3, -0.1, 0], [0.2, 0.16, 0.34], [-0.2, 0.34, 0.34], [-0.42, 0.62, 0]], [0.05, 0.1, 0.07, 0.004], 5).rotateY(angle))]] },
    ],
  }, scale);
}

/** The lamp above the platforms of Qadim */
export function lamp(scale: number): Sculpture {
  const [gold, light, dark] = [rough(0xb0862f, { metalness: 0.6, roughness: 0.4 }), glowing(0xffa84a, 1.5), smooth(0x3a2a18)];
  return new Sculpture({ height: 2, limbs: [{ at: [0, 1, 0], motion: all(turning(0.3), floating(0, 0.06)), shapes: [[gold, turned([[0.02, -0.6], [0.2, -0.5], [0.09, -0.36], [0.42, -0.1], [0.46, 0.08], [0.26, 0.3], [0.12, 0.36], [0.16, 0.5], [0.02, 0.8]], 12), tube([[0.4, 0, 0], [0.8, 0.06, 0], [1.02, 0.34, 0]], [0.13, 0.08, 0.05], 7), tube([[-0.4, 0.12, 0], [-0.8, 0.28, 0], [-0.72, -0.18, 0], [-0.38, -0.12, 0]], [0.03, 0.035, 0.03, 0.03], 6)], [dark, ring(0.43, 0.03).rotateX(Math.PI / 2)], [light, shard(0.16, 0.5, 0.16).translate(1.06, 0.6, 0)]] }] }, scale);
}

const ZOMMOROS: Costume = { ...QADIM, colors: { body: 0x4a6f86, joints: 0x1d2c36, armor: 0x2b3f4a, cloth: 0x1f4a52, accent: 0xd0a24a, glow: 0x6ae0ff } };

export const MYTHWRIGHT: LookTable = [
  [[21255], { build: conjuredSword, scale: 1.7 }],
  [[21170], { build: conjuredShield, scale: 1.7 }],
  [[21105], { costume: NIKARE, weapons: ["Sword", "Sword"], scale: 1.9 }],
  [[21089], { costume: KENUT, weapons: ["Dagger", "Dagger"], scale: 1.8 }],
  [[20934], { costume: QADIM, scale: 4.2 }],
  [[20961, 21118], { costume: ZOMMOROS, scale: 3 }],
  [[21285], { build: hydra, scale: 2.7 }],
  [[21073], { build: emberknight, scale: 3.4 }],
  [[20997], { build: wyvern({ skin: 0x4c4552, belly: 0x7d7078, wing: 0x8f8698, horn: 0x5c5058, eyes: 0xb68cff, torn: 0.85 }), scale: 2.6 }],
  [[21183], { build: wyvern({ skin: 0x5a3a26, belly: 0x8a6a48, wing: 0x9a4c28, horn: 0x3a2c22, eyes: 0xffa03a, isRam: true, torn: 0.15 }), scale: 2.6 }],
  [[21050], { build: greatFire, scale: 3 }],
  [[21218], { build: destroyerCrab(0x2c2a2e, EMBER), scale: 2.6 }],
  [[21078, 21236, 21221], { build: elemental(0x3a2620, EMBER), scale: 1.5 }],
  [[21150, 21223], { build: elemental(0x2a1c1a, EMBER), scale: 2.4 }],
  [[21049], { build: elemental(0x7d9ab0, 0x9fe4ff), scale: 1.7 }],
  [[21163], { build: hydra, scale: 1.5 }],
];
