/* The strike missions of the Icebrood Saga, and Freezie */
import { ball, boulder, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, rough, smooth } from "../creature.ts";
import { colors, type LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, turning, type Limb, type Motion } from "../sculpture.ts";
import { boneskinner } from "./boneskinner.ts";
import { FRAENIR } from "./fraenir.ts";
import { icebroodConstruct } from "./icebrood-construct.ts";
import { elemental } from "./mythwright.ts";

/**
 * In seconds since the state began: a dive goes up, head first into the ground, stays below and comes out again. The states are set in
 * encounters/bjora.ts.
 */
const leaping: Motion = (body, { pose: { state } }) => {
  body.position.y = 0;
  const t = state?.since ?? 0;
  const share = (from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  if (state?.name === "hop") {
    const air = Math.sin(share(0, 0.9) * Math.PI);
    body.position.y = air * 0.9;
    body.rotation.x = -air * 0.35;
  } else if (state?.name === "dive") {
    const [up, down, out] = [share(0, 0.6), share(0.6, 1.2), share(1.8, 2.3)];
    body.position.y = (Math.sin((up * Math.PI) / 2) * 1.8 - down ** 2 * 5) * (1 - out);
    body.rotation.x = down * 2.4 * (out > 0 ? 0 : 1);
  }
};

/** A bear on two legs, whose fur is black and burning from the inside */
const fallenKodan = (hasHammer: boolean) => (scale: number): Sculpture => {
  const [fur, armor, light, metal] = [rough(0x2a2023), rough(0x1c181c, { metalness: 0.4, roughness: 0.6 }), glowing(0xff5a48, 1.5), rough(0x9aa6b2, { metalness: 0.5, roughness: 0.45 })];
  const cracks = (places: [x: number, y: number, z: number, length: number, angle: number][]) => join(...places.map(([x, y, z, length, angle]) => box(0.022, length, 0.03).rotateZ(angle).translate(x, y, z)));
  const weapon = hasHammer
    ? [rod(0.035, 0.035, 1.7, 7).rotateX(Math.PI / 2).translate(0, -0.86, 0.3), box(0.34, 0.34, 0.36).translate(0, -0.86, 1.1), box(0.4, 0.4, 0.08).translate(0, -0.86, 1.3)]
    : [rod(0.03, 0.03, 1.3, 7).rotateX(Math.PI / 2).translate(0, -0.86, 0.36), plate([[-0.05, -0.08], [0.36, -0.22], [0.42, 0.05], [0.32, 0.26], [-0.05, 0.1]], 0.05).rotateX(Math.PI / 2).translate(0, -0.86, 0.92)];
  return new Sculpture({
    height: 2.1,
    motion: leaping,
    limbs: [
      { shapes: [[fur, tube([[0, 0.55, 0], [0, 0.95, 0.06], [0, 1.4, 0], [0, 1.66, 0.04]], [0.36, 0.45, 0.42, 0.26], 10)], [armor, turned([[0.47, 0.98], [0.5, 0.84], [0.56, 0.5]], 11), ...both((side) => join(boulder(0.46, 0.3, 0.46, 421 + side).translate(side * 0.44, 1.62, 0), cone(0.07, 0.3, 5).rotateZ(-side * 0.6).translate(side * 0.52, 1.84, 0))), ring(0.45, 0.05).rotateX(Math.PI / 2).translate(0, 1.02, 0.03)], [light, cracks([[0.12, 1.3, 0.43, 0.3, 0.5], [-0.14, 1.36, 0.42, 0.26, -0.6], [0, 1.12, 0.5, 0.24, 0.1], [0.24, 0.72, 0.5, 0.36, 0.2], [-0.22, 0.7, 0.5, 0.34, -0.25], [0.02, 0.66, 0.54, 0.3, 0]])]] },
      { at: [0, 1.74, 0.1], motion: nodding(0.3), shapes: [[fur, ball(0.24, 2).scale(1, 0.92, 1).translate(0, 0.1, 0), rod(0.13, 0.09, 0.24, 8).rotateX(Math.PI / 2 + 0.1).translate(0, 0.03, 0.26), ...both((side) => ball(0.075, 1).scale(1, 1, 0.6).translate(side * 0.17, 0.3, -0.04))], [light, ...both((side) => ball(0.028).translate(side * 0.09, 0.14, 0.21)), cracks([[0.1, 0.26, 0.17, 0.12, 0.7], [-0.09, 0.26, 0.17, 0.12, -0.7]])], [armor, ball(0.045).translate(0, 0.08, 0.38)]] },
      ...both((side): Limb => ({ at: [side * 0.46, 1.5, 0.02], motion: striking(side, 1.5), shapes: [[fur, tube([[0, 0, 0], [side * 0.14, -0.34, 0.02], [side * 0.1, -0.72, 0.14]], [0.2, 0.19, 0.15], 8), ball(0.17, 1).translate(side * 0.08, -0.84, 0.18)], [armor, rod(0.2, 0.18, 0.24, 8).translate(side * 0.12, -0.56, 0.08)], [light, box(0.022, 0.3, 0.03).rotateZ(side * 0.3).translate(side * 0.15, -0.26, 0.2)], ...(side < 0 ? [[metal, ...weapon] as Limb["shapes"][number]] : [])] })),
      ...both((side): Limb => ({ at: [side * 0.22, 0.62, 0], motion: stepping(side > 0 ? 0 : 1, 0.5), shapes: [[fur, rod(0.16, 0.2, 0.46, 9).translate(0, -0.24, 0), box(0.26, 0.14, 0.38).translate(0, -0.54, 0.08)], [armor, rod(0.19, 0.17, 0.2, 9).translate(0, -0.36, 0)], [light, box(0.02, 0.24, 0.03).rotateZ(0.3).translate(0.04, -0.2, 0.18)]] })),
    ],
  }, scale);
};

/** Dark and cold smoke with a crown of light and a spear of ice */
function whisper(scale: number): Sculpture {
  const [smoke, ice, light, dark] = [burning(0x2c5cff, 0x0b0f28), rough(0xb8d6ee, { roughness: 0.3, emissive: 0x6aa8ff, emissiveIntensity: 0.25 }), glowing(0xa8d4ff, 1.8), rough(0x10152c)];
  const coil = (radius: number, y: number, thickness: number, phase: number) => tube(Array.from({ length: 9 }, (_, index): [number, number, number] => { const angle = phase + index * 0.72; return [Math.cos(angle) * radius * (1 - index * 0.03), y + index * 0.05, Math.sin(angle) * radius * (1 - index * 0.03)]; }), [0.01, thickness, thickness, thickness, 0.01], 6);
  return new Sculpture({
    height: 2.6,
    motion: (part, { time }) => void (part.position.y = Math.sin(time * 1.1) * 0.05),
    limbs: [
      { shapes: [[dark, turned([[0.6, 0], [0.46, 0.3], [0.3, 0.8], [0.26, 1.2], [0.34, 1.6], [0.16, 1.86]], 11)]] },
      { motion: turning(0.7), shapes: [[smoke, coil(0.62, 0.05, 0.16, 0), coil(0.52, 0.34, 0.15, 2), coil(0.4, 0.7, 0.13, 4)]] },
      { motion: turning(-0.5), shapes: [[smoke, coil(0.36, 1.05, 0.13, 1), coil(0.42, 1.36, 0.12, 3)]] },
      { at: [0, 1.9, 0.02], motion: nodding(0.3), shapes: [[dark, ball(0.2, 2).scale(0.9, 1.15, 1).translate(0, 0.1, 0)], [light, ...both((side) => ball(0.032).translate(side * 0.075, 0.14, 0.18)), ...[-2, -1, 0, 1, 2].map((index) => shard(0.05, 0.36 - Math.abs(index) * 0.06, 0.04, 4).rotateZ(-index * 0.35).translate(index * 0.09, 0.4 - Math.abs(index) * 0.04, 0))]] },
      ...both((side): Limb => ({ at: [side * 0.32, 1.62, 0], motion: striking(side, 1.1), shapes: [[smoke, tube([[0, 0, 0], [side * 0.26, -0.18, 0.08], [side * 0.44, -0.2, 0.4]], [0.14, 0.11, 0.07], 7)], ...(side < 0 ? [[ice, rod(0.03, 0.03, 2.3, 6).rotateZ(0.12).translate(side * 0.46, -0.3, 0.44), shard(0.2, 0.9, 0.12, 4).rotateZ(0.12).translate(side * 0.62, 1.05, 0.44)] as Limb["shapes"][number]] : [[ice, ...[-1, 0, 1].map((finger) => cone(0.025, 0.2, 4).rotateX(Math.PI / 2).translate(side * 0.44 + finger * 0.05, -0.2, 0.54))] as Limb["shapes"][number]])] })),
    ],
  }, scale);
}

/** A snowman with arms and legs of ice */
function freezie(scale: number): Sculpture {
  const [snow, ice, coal, carrot, scarf] = [rough(0xdfe8ee, { roughness: 0.95 }), rough(0x9ccbe0, { roughness: 0.3, emissive: 0x3a90b8, emissiveIntensity: 0.16 }), rough(0x1c1a1c), smooth(0xe07a1c), rough(0xa8201c)];
  const splinters = (count: number, size: number, seed: number) => around(count, (angle, index) => shard(size * 0.5, size * (0.9 + ((index + seed) % 3) * 0.25), size * 0.4, 4).rotateX(0.5).translate(0, 0, size * 0.22).rotateY(angle + seed));
  return new Sculpture({
    height: 2.5,
    limbs: [
      { shapes: [[ice, boulder(0.5, 0.42, 0.42, 431, 0.4).translate(0, 0.98, 0), boulder(0.94, 0.66, 0.6, 432, 0.4).translate(0, 1.42, 0), ...splinters(6, 0.42, 1).map((part) => part.translate(0, 1.5, 0))], [scarf, ring(0.24, 0.075).rotateX(Math.PI / 2 - 0.1).translate(0, 1.78, 0.04), box(0.15, 0.56, 0.06).rotateZ(0.08).translate(0.12, 1.46, 0.36)]] },
      { at: [0, 1.8, 0.04], motion: nodding(0.35), shapes: [[snow, ball(0.3, 3).translate(0, 0.24, 0)], [coal, ...both((side) => ball(0.042, 1).translate(side * 0.11, 0.32, 0.26)), ...[-2, -1, 0, 1, 2].map((index) => ball(0.022, 1).translate(index * 0.052, 0.1 + Math.abs(index) * 0.022, 0.275)), rod(0.25, 0.27, 0.16, 12).translate(0, 0.5, -0.02), ball(0.24, 2).scale(1, 0.6, 1).translate(0, 0.58, -0.03), ...both((side) => box(0.1, 0.26, 0.18).rotateZ(side * 0.2).translate(side * 0.29, 0.34, -0.03))], [carrot, cone(0.05, 0.36, 7).rotateX(Math.PI / 2 - 0.1).translate(0, 0.22, 0.44)]] },
      ...both((side): Limb => ({ at: [side * 0.56, 1.5, 0], motion: striking(side, 1.5), shapes: [[ice, ...splinters(5, 0.46, 2).map((part) => part.translate(side * 0.06, 0.06, 0)), shard(0.24, 0.7, 0.22, 5).rotateZ(side * 0.15).translate(side * 0.14, -0.42, 0.04), ...splinters(4, 0.36, 3).map((part) => part.translate(side * 0.18, -0.8, 0.1)), ...[-1, 0, 1].map((finger) => shard(0.07, 0.3, 0.06, 4).rotateX(Math.PI).translate(side * 0.18 + finger * 0.09, -1.02, 0.12))]] })),
      ...both((side): Limb => ({ at: [side * 0.24, 0.92, 0], motion: stepping(side > 0 ? 0 : 1, 0.45), shapes: [[ice, shard(0.26, 0.62, 0.24, 5).translate(side * 0.04, -0.24, 0), ...splinters(5, 0.34, 4).map((part) => part.translate(side * 0.06, -0.62, 0)), box(0.24, 0.14, 0.4).translate(side * 0.06, -0.84, 0.08)]] })),
    ],
  }, scale);
}

const COLD = 0x9fe4ff;
const wisp = colors(0x9fc3da, 0x4a6a82, 0xbfeaff);

/** A cluster of crystals around somebody who is caught in it */
export const prison = (color: number, light: number) => (scale: number): Sculpture => {
  const ice = smooth(color, { emissive: light, emissiveIntensity: 0.3, roughness: 0.2, opacity: 0.72 });
  return new Sculpture({ height: 1.8, limbs: [{ motion: all(floating(0, 0)), shapes: [[ice, ...around(6, (angle, index) => shard(0.5, 1.5 + (index % 3) * 0.4, 0.4, 5).rotateX(0.24).translate(0, 0.5, 0.28).rotateY(angle)), boulder(0.9, 0.8, 0.8, 441, 0.4).translate(0, 0.36, 0)]] }] }, scale);
};
/** Two legs are too few for some creatures of ice. */
function iceSpider(scale: number): Sculpture {
  const [ice, light] = [rough(0x8fb6d2, { roughness: 0.35 }), glowing(COLD, 1.7)];
  return new Sculpture({
    height: 1,
    limbs: [
      { shapes: [[ice, boulder(0.5, 0.4, 0.6, 451, 0.4).translate(0, 0.52, 0), ...around(6, (angle, index) => shard(0.16, 0.6 + (index % 2) * 0.2, 0.13, 4).rotateX(0.5).translate(0, 0.76, 0.16).rotateY(angle))], [light, ...both((side) => ball(0.04).translate(side * 0.1, 0.56, 0.29))]] },
      ...both((side) => [0, 1, 2].map((index): Limb => ({ at: [side * 0.2, 0.5, 0.2 - index * 0.2], motion: crawling(index * 2.1 + (side > 0 ? Math.PI : 0), side), shapes: [[ice, tube([[0, 0, 0], [side * 0.28, 0.2, 0], [side * 0.5, -0.5, 0]], [0.07, 0.06, 0.008], 5).rotateY(side * (index - 1) * 0.5)]] }))).flat(),
    ],
  }, scale);
}

export const STRIKES_NORTH: LookTable = [
  [[22154, 22436], { build: icebroodConstruct, scale: 3.4 }],
  [[22492], { costume: FRAENIR, scale: 1.6 }],
  [[22576], { build: elemental(0x8fb0c8, COLD), scale: 1.3 }],
  [[22521], { build: boneskinner, scale: 2.5 }],
  [[22538], { kind: "orb", ...wisp, scale: 0.8 }],
  [[22481], { build: fallenKodan(true), scale: 1.7 }],
  [[22343], { build: fallenKodan(false), scale: 1.7 }],
  [[22711], { build: whisper, scale: 2.8 }],
  [[21333], { build: freezie, scale: 2.1 }],
  [[21325, 21326], { build: elemental(0x8fb0c8, COLD), scale: 0.9 }],
  [[21337], { build: iceSpider, scale: 1.6 }],
];
