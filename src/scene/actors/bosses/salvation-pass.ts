/* Slothasor, Matthias, the bandits, and those who are with them */
import { ball, boulder, bowl, box, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { pair, skirt } from "../../figure/armor.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { around, Sculpture, turning, waving, type Limb } from "../sculpture.ts";
import { slothasor, slubling } from "./slothasor.ts";

/** Matthias as he turned into an abomination: red crystals grow out of his back and his left arm. */
const MATTHIAS: Costume = {
  colors: { body: 0x6a3e36, joints: 0x2c1412, armor: 0xb4b8c2, cloth: 0xd9d4c6, accent: 0x6a1a22, glow: 0xff2430 },
  proportions: { spine003: 1.34, head: 0.8, handL: 1.35, handR: 1.35 },
  parts: [
    { bone: "spine003", finish: "glow", build: () => join(...[[0.02, 1.68, -0.2, 0.62, 0.05], [0.2, 1.62, -0.16, 0.5, -0.5], [-0.17, 1.6, -0.18, 0.46, 0.45], [0.1, 1.48, -0.24, 0.4, -0.2], [-0.06, 1.42, -0.22, 0.34, 0.25], [0.3, 1.52, -0.05, 0.36, -0.9]].map(([x, y, z, size, lean]) => shard(size * 0.32, size, size * 0.3).rotateX(-0.35).rotateZ(lean).translate(x, y, z))) },
    { bone: "forearmL", finish: "glow", build: () => join(...[[0.5, 0.3, -0.3], [0.6, 0.36, -0.7], [0.68, 0.26, -1.1]].map(([x, size, lean]) => shard(size * 0.36, size, size * 0.34).rotateZ(lean).translate(x, 1.58, -0.03))) },
    { bone: "spine003", finish: "accent", build: () => join(turned([[0.165, 1.12], [0.19, 1.28], [0.2, 1.4], [0.12, 1.49]], 14).scale(1, 1, 0.82), ball(0.12, 1).translate(0.24, 1.47, -0.02)) },
    { bone: "spine003", finish: "armor", build: () => join(bowl(0.15).scale(1.1, 0.8, 1.1).rotateZ(0.5).translate(-0.27, 1.45, -0.01), ...[1.2, 1.28, 1.36].map((y) => box(0.2, 0.03, 0.02).translate(-0.06, y, 0.165))) },
    { bone: "forearmR", finish: "armor", build: () => join(rod(0.075, 0.062, 0.24, 10).rotateZ(Math.PI / 2).translate(-0.62, 1.46, -0.02), ring(0.08, 0.016).rotateY(Math.PI / 2).translate(-0.52, 1.46, -0.02)) },
    { bone: "head", finish: "cloth", build: () => join(plate([[-0.07, 0.05], [0, 0.1], [0.07, 0.05], [0.075, -0.02], [0.03, -0.09], [-0.03, -0.09], [-0.075, -0.02]], 0.02).translate(0, 1.69, 0.115), tube([[0.05, 1.72, 0.12], [0.12, 1.8, 0.06], [0.11, 1.88, -0.04]], [0.014, 0.018, 0.004], 5), tube([[-0.05, 1.72, 0.12], [-0.12, 1.8, 0.06], [-0.11, 1.88, -0.04]], [0.014, 0.018, 0.004], 5)) },
    { bone: "head", finish: "glow", build: () => join(...[-1, 1].map((side) => ball(0.016).translate(side * 0.035, 1.695, 0.14))) },
    ...skirt(0.62, 0.3),
    { bone: "hips", finish: "armor", build: () => join(ring(0.175, 0.032).scale(1, 0.85, 1.4).rotateX(Math.PI / 2).translate(0, 1.0, 0.01), ...[-0.55, 0, 0.55, Math.PI].map((angle) => plate([[-0.07, 0], [0.07, 0], [0.08, -0.24], [0, -0.32], [-0.08, -0.24]], 0.016).rotateX(-0.12).translate(0, 0.98, 0.18).rotateY(angle))) },
    ...pair("shin", "armor", () => rod(0.066, 0.085, 0.36, 10).translate(0.098, 0.28, -0.005)),
  ],
};

/** A flower with a thick stem that spits at everybody */
function plant(scale: number): Sculpture {
  const [stem, leaf, light] = [rough(0x55702a), rough(0x7a9a2e), glowing(0xd6ff5a, 1.6)];
  return new Sculpture({
    height: 1.6,
    limbs: [
      { shapes: [[leaf, ...[0, 1, 2, 3, 4].map((index) => plate([[0, 0], [0.16, 0.3], [0, 0.75], [-0.16, 0.3]], 0.02).rotateX(1.2).rotateY(index * 1.26))]] },
      { motion: waving("z", 0.1, 1.4), shapes: [[stem, tube([[0, 0, 0], [0.08, 0.5, 0], [0, 1.05, 0.1]], [0.16, 0.1, 0.14])], [leaf, bowl(0.34, Math.PI * 0.6).rotateX(Math.PI / 2 + 0.3).translate(0, 1.2, 0.12)], [light, ball(0.17, 1).translate(0, 1.2, 0.18)]] },
    ],
  }, scale);
}

/** Slippery ice on the floor */
function icyPatch(scale: number): Sculpture {
  const [ice, light] = [smooth(0x9fd4f2, { roughness: 0.12, metalness: 0.2, opacity: 0.6, depthWrite: false }), rough(0xd8f0fc, { roughness: 0.3 })];
  return new Sculpture({ height: 0.4, limbs: [{ shapes: [[ice, plate(around(17, (angle, index): [number, number] => { const radius = 0.86 + ((index * 7) % 5) * 0.05; return [Math.cos(angle) * radius, Math.sin(angle) * radius]; }), 0.02).rotateX(-Math.PI / 2).translate(0, 0.03, 0)], [light, ...around(9, (angle, index) => shard(0.07, 0.24 + (index % 3) * 0.1, 0.06, 4).rotateX(0.3).translate(0, 0.05, 0.68 + (index % 2) * 0.14).rotateY(angle))]] }] }, scale);
}
/** A dark cloud with lightning, a bit above the heads */
function stormCloud(scale: number): Sculpture {
  const [cloud, light] = [rough(0x4a4a58, { opacity: 0.85 }), glowing(0xb8c8ff, 1.8)];
  return new Sculpture({
    height: 2.4,
    limbs: [
      { at: [0, 1.9, 0], motion: turning(0.3), shapes: [[cloud, boulder(1.3, 0.5, 1, 611).translate(0, 0, 0), ...around(6, (angle, index) => boulder(0.6, 0.36, 0.5, 612 + index).translate(0, 0.06 + (index % 2) * 0.12, 0.6).rotateY(angle))]] },
      ...[0, 1, 2].map((index): Limb => ({ at: [Math.cos(index * 2.1) * 0.42, 1.7, Math.sin(index * 2.1) * 0.42], motion: (part, { time }) => void (part.visible = Math.sin(time * 9 + index * 2.4) > 0.55), shapes: [[light, box(0.03, 0.6, 0.03).rotateZ(0.4).translate(0, -0.25, 0), box(0.03, 0.6, 0.03).rotateZ(-0.4).translate(0.02, -0.75, 0), box(0.03, 0.5, 0.03).rotateZ(0.35).translate(0.02, -1.24, 0)]] })),
    ],
  }, scale);
}

export const SALVATION_PASS: LookTable = [
  [[16123], { build: slothasor, scale: 2.7 }],
  [[16071, 16104, 16077, 16064], { build: slubling, scale: 1.3 }],
  [[16088], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[16137], { outfit: "Ranger", weapons: ["Rifle", ""], scale: 1.4 }],
  [[16125], { outfit: "Elementalist", weapons: ["Torch", "Torch"], scale: 1.4 }],
  [[16115], { costume: MATTHIAS, weapons: ["", ""], scale: 1.9 }],
  [[16068], { kind: "tornado", ...colors(0xc2501c, 0x5a1c0c, 0xff8a2a), scale: 1.5 }],
  [[16139], { build: icyPatch, scale: 1.9 }],
  [[16108], { build: stormCloud, scale: 2 }],
  [[16097], { build: plant, scale: 1.2 }],
];
