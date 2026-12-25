/* The strike missions of the Icebrood Saga, and Freezie */
import { pair } from "../../figure/armor.ts";
import { ball, boulder, bowl, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, rough, smooth } from "../creature.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, turning, waving, type Limb } from "../sculpture.ts";
import { belt, boots, eyes, gloves, sleeves, spikesOnShoulders, top, trousers } from "./clothes.ts";
import { elemental } from "./mythwright.ts";

/** A giant of ice that only comes out of the ground up to its hips. One of its hands is a huge block. */
function icebroodConstruct(scale: number): Sculpture {
  const [stone, ice, block, light] = [rough(0x4a5f80, { roughness: 0.6 }), rough(0xa8c6e2, { roughness: 0.35 }), smooth(0x2a6fd0, { emissive: 0x1a55c8, emissiveIntensity: 0.6, roughness: 0.25, opacity: 0.9 }), glowing(0x58b8ff, 1.7)];
  return new Sculpture({
    height: 2.7,
    motion: (part, { time }) => void (part.rotation.z = Math.sin(time * 0.7) * 0.03),
    limbs: [
      { shapes: [[ice, ...around(11, (angle, index) => shard(0.34, 0.7 + (index % 3) * 0.3, 0.26, 5).rotateX(0.5 + (index % 2) * 0.3).translate(0, 0.14, 0.86).rotateY(angle))], [stone, boulder(1.5, 0.9, 1.3, 401).translate(0, 0.2, -0.1), boulder(0.9, 0.9, 0.8, 402).translate(0, 0.82, 0), boulder(1.45, 0.86, 0.9, 403, 0.3).translate(0, 1.45, 0.05)], [light, box(0.07, 0.6, 0.06).rotateZ(0.3).translate(0.16, 1.34, 0.5), box(0.05, 0.44, 0.06).rotateZ(-0.5).translate(-0.18, 1.2, 0.48), ball(0.14, 1).translate(0, 1.5, 0.48)], [ice, ...[-0.5, -0.2, 0.2, 0.5].map((x, index) => shard(0.24, 0.8 + (index % 2) * 0.3, 0.2, 5).rotateX(-0.6).rotateZ(-x * 0.9).translate(x, 1.95, -0.26))]] },
      { at: [0, 1.82, 0.42], motion: nodding(0.3), shapes: [[stone, boulder(0.5, 0.46, 0.5, 411, 0.3).translate(0, 0.08, 0.05), plate([[-0.14, 0.02], [0.14, 0.02], [0, -0.32]], 0.14).translate(0, -0.1, 0.24)], [light, ...both((side) => box(0.13, 0.045, 0.05).rotateZ(side * 0.4).translate(side * 0.11, 0.1, 0.3)), box(0.04, 0.22, 0.05).translate(0, 0.26, 0.26)], [block, tube([[0.14, 0.22, 0], [0.24, 0.62, -0.06], [0.2, 1.02, -0.02], [0.28, 1.32, 0.12]], [0.19, 0.16, 0.1, 0.004], 5), tube([[-0.16, 0.2, -0.02], [-0.32, 0.5, -0.08], [-0.4, 0.8, -0.02]], [0.15, 0.11, 0.004], 5)]] },
      /* the arm with the hand */
      { at: [-0.72, 1.62, 0.1], motion: striking(-1, 0.8), shapes: [[stone, tube([[0, 0, 0], [-0.44, 0.02, 0.24], [-0.62, -0.66, 0.6], [-0.66, -1.32, 0.86]], [0.3, 0.22, 0.17, 0.2], 7), ...[-0.5, -0.17, 0.17, 0.5].map((angle) => tube([[0, 0, 0], [0, 0.12, 0.24], [0, -0.1, 0.48]], [0.09, 0.075, 0.01], 5).rotateY(angle).translate(-0.66, -1.46, 0.94))], [ice, shard(0.3, 0.62, 0.24, 5).rotateZ(0.6).translate(-0.16, 0.3, 0), shard(0.2, 0.5, 0.18, 5).rotateZ(1).translate(-0.6, -0.2, 0.3)], [light, box(0.04, 0.4, 0.05).rotateX(-0.5).translate(-0.62, -0.62, 0.78)]] },
      /* and the one with the block of ice */
      { at: [0.72, 1.62, 0.1], motion: striking(1, 0.8), shapes: [[stone, tube([[0, 0, 0], [0.46, 0, 0.26], [0.66, -0.56, 0.6]], [0.32, 0.26, 0.24], 7)], [ice, shard(0.3, 0.66, 0.24, 5).rotateZ(-0.6).translate(0.16, 0.3, 0)], [block, boulder(1.06, 0.86, 1.3, 415, 0.45).translate(0.78, -1.16, 1), ...around(7, (angle, index) => shard(0.32, 0.8 + (index % 3) * 0.2, 0.26, 4).rotateX(0.9).translate(0, 0, 0.42).rotateY(angle).translate(0.78, -1, 1))]] },
    ],
  }, scale);
}

/** A thin beast with horns wide as a door, and green fire in its throat */
function boneskinner(scale: number): Sculpture {
  const [hide, bone, rot, light] = [rough(0x3a352e), rough(0x8d8064), burning(0x7aff3a, 0x1c2a10), glowing(0x9cff4a, 1.8)];
  const leg = (side: 1 | -1, isFront: boolean): Limb => ({
    at: [side * (isFront ? 0.32 : 0.26), isFront ? 1.32 : 1.18, isFront ? 0.36 : -0.8], motion: stepping((side > 0 ? 0 : 1) + (isFront ? 0 : 1), 0.4),
    shapes: [
      [hide, isFront ? tube([[0, 0, 0], [side * 0.24, -0.42, -0.1], [side * 0.26, -0.86, 0.12], [side * 0.26, -1.22, 0.16]], [0.2, 0.15, 0.09, 0.1], 6) : tube([[0, 0, 0], [side * 0.2, -0.36, 0.26], [side * 0.2, -0.76, -0.14], [side * 0.22, -1.08, 0]], [0.22, 0.15, 0.075, 0.085], 6)],
      [bone, ...[-0.4, 0, 0.4].map((angle) => cone(0.035, 0.28, 4).rotateX(Math.PI / 2 + 0.15).translate(0, isFront ? -1.25 : -1.12, isFront ? 0.32 : 0.16).rotateY(angle).translate(side * 0.24, 0, 0)), cone(0.05, 0.34, 4).rotateX(-1.9).translate(side * 0.22, isFront ? -0.44 : -0.76, isFront ? -0.24 : -0.26)],
    ],
  });
  return new Sculpture({
    height: 2.4,
    limbs: [
      { shapes: [[hide, tube([[0, 1.12, -1.06], [0, 1.36, -0.62], [0, 1.66, -0.02], [0, 1.44, 0.56]], [0.18, 0.27, 0.36, 0.3], 8)], [bone, ...[-0.8, -0.5, -0.2, 0.08, 0.34].map((z, index) => tube([[0, 1.5 + index * 0.09, z], [0, 1.8 + index * 0.09, z - 0.12], [0, 1.96 + index * 0.08, z - 0.34]], [0.05, 0.04, 0.004], 5)), ...both((side) => join(...[0, 1, 2, 3].map((index) => tube([[side * 0.05, 1.8 - index * 0.09, -0.05 - index * 0.16], [side * 0.38, 1.5 - index * 0.05, 0.06 - index * 0.16], [side * 0.16, 1.18, 0.1 - index * 0.16]], [0.03, 0.036, 0.02], 5))))], [rot, ball(0.24, 2).scale(1, 0.9, 1.5).translate(0, 1.42, 0.1)]] },
      leg(1, true), leg(-1, true), leg(1, false), leg(-1, false),
      {
        at: [0, 1.4, 0.66], motion: nodding(0.55),
        shapes: [
          [bone, plate([[-0.17, -0.2], [0.17, -0.2], [0.2, 0.04], [0.09, 0.5], [0.04, 0.72], [-0.04, 0.72], [-0.09, 0.5], [-0.2, 0.04]], 0.12, 0.05).rotateX(Math.PI / 2 + 0.55), ...both((side) => tube([[side * 0.14, 0.1, 0], [side * 0.56, 0.2, 0.04], [side * 0.86, 0.02, 0.36], [side * 0.72, -0.06, 0.78], [side * 0.5, 0.1, 0.94]], [0.12, 0.11, 0.085, 0.05, 0.004], 7)), ...both((side) => tube([[side * 0.1, 0.16, -0.06], [side * 0.3, 0.52, -0.16], [side * 0.26, 0.86, 0.02]], [0.08, 0.06, 0.004], 6)), ...both((side) => join(...[0.24, 0.38, 0.52].map((z) => cone(0.024, 0.15, 4).rotateX(Math.PI).translate(side * 0.085, -0.2 - z * 0.42, z)))), plate([[-0.1, 0], [0.1, 0], [0.04, 0.5], [-0.04, 0.5]], 0.05).rotateX(Math.PI / 2 + 0.95).translate(0, -0.24, 0)],
          [light, ...both((side) => ball(0.045).translate(side * 0.13, 0.02, 0.2)), ball(0.1, 1).scale(1, 0.7, 2).translate(0, -0.24, 0.26)],
          [hide, tube([[0, 0.02, -0.2], [0, -0.04, 0.04]], [0.26, 0.17], 7)],
        ],
      },
      { at: [0, 1.12, -1], motion: waving("y", 0.3, 1), shapes: [[hide, tube([[0, 0, 0.05], [0, -0.1, -0.4], [0, 0, -0.9]], [0.13, 0.07, 0.006], 6)]] },
    ],
  }, scale);
}

/** A bear on two legs, whose fur is black and burning from the inside */
const fallenKodan = (hasHammer: boolean) => (scale: number): Sculpture => {
  const [fur, armor, light, metal] = [rough(0x2a2023), rough(0x1c181c, { metalness: 0.4, roughness: 0.6 }), glowing(0xff5a48, 1.5), rough(0x9aa6b2, { metalness: 0.5, roughness: 0.45 })];
  const cracks = (places: [x: number, y: number, z: number, length: number, angle: number][]) => join(...places.map(([x, y, z, length, angle]) => box(0.022, length, 0.03).rotateZ(angle).translate(x, y, z)));
  const weapon = hasHammer
    ? [rod(0.035, 0.035, 1.7, 7).rotateX(Math.PI / 2).translate(0, -0.86, 0.3), box(0.34, 0.34, 0.36).translate(0, -0.86, 1.1), box(0.4, 0.4, 0.08).translate(0, -0.86, 1.3)]
    : [rod(0.03, 0.03, 1.3, 7).rotateX(Math.PI / 2).translate(0, -0.86, 0.36), plate([[-0.05, -0.08], [0.36, -0.22], [0.42, 0.05], [0.32, 0.26], [-0.05, 0.1]], 0.05).rotateX(Math.PI / 2).translate(0, -0.86, 0.92)];
  return new Sculpture({
    height: 2.1,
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

/** The leader of the Sons of Svanir, with horns and skin of ice */
const FRAENIR: Costume = {
  colors: { body: 0x8fb0c8, joints: 0x2a3c4e, armor: 0x5f7f9c, cloth: 0x33465a, accent: 0xb8d8ee, glow: 0x86d8ff },
  proportions: { spine003: 1.14, forearmL: 1.12, forearmR: 1.12 },
  parts: [
    { bone: "head", finish: "armor", build: () => join(bowl(0.146, Math.PI * 0.56).scale(0.95, 1.08, 1.05).translate(0, 1.695, -0.005), plate([[-0.02, 0.06], [0.02, 0.06], [0.012, -0.08], [-0.012, -0.08]], 0.012).translate(0, 1.69, 0.13)) },
    { bone: "head", finish: "accent", build: () => join(...both((side) => tube([[side * 0.1, 1.78, 0], [side * 0.28, 1.86, 0.02], [side * 0.34, 2.02, 0.06], [side * 0.26, 2.16, 0.1]], [0.046, 0.042, 0.03, 0.004], 6)), plate([[-0.07, 0], [0.07, 0], [0.05, -0.2], [0, -0.28], [-0.05, -0.2]], 0.03).translate(0, 1.62, 0.09)) },
    eyes("glow", 1.2), ...top("armor"), ...trousers("cloth"), ...boots("cloth"), ...sleeves("cloth"), ...gloves("armor"), belt("accent"),
    { bone: "spine003", finish: "accent", build: () => spikesOnShoulders(4, 0.36) },
    { bone: "spine003", finish: "cloth", build: () => join(turned([[0.1, 1.5], [0.25, 1.48], [0.31, 1.4], [0.26, 1.34]], 13), plate([[-0.24, 1.42], [0.24, 1.42], [0.34, 0.5], [0.1, 0.3], [-0.06, 0.42], [-0.3, 0.34]], 0.02).rotateX(0.1).translate(0, 0, -0.32)) },
    { bone: "spine003", finish: "glow", build: () => shard(0.08, 0.16, 0.04).translate(0, 1.34, 0.16) },
    ...pair("shin", "armor", () => join(rod(0.062, 0.08, 0.24, 7).translate(0.098, 0.3, 0), cone(0.03, 0.16, 4).translate(0.098, 0.52, 0.05))),
  ],
};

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
  [[22492], { costume: FRAENIR, weapons: ["Hammer", ""], scale: 1.6 }],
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
