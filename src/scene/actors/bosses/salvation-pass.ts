/* Slothasor, Matthias, the bandits, and those who are with them */
import { ball, boulder, bowl, box, plate, shard, tube } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { colors, type LookTable } from "../look.ts";
import { around, Sculpture, turning, waving, type Limb } from "../sculpture.ts";
import { Matthias } from "./matthias.ts";
import { slothasor } from "./slothasor.ts";
import { slubling } from "./slubling.ts";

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
  /* 15 % smaller than in the game, where his scale is 3: at full size he looks too tall here */
  [[16123], { build: slothasor, scale: 2.55 }],
  [[16071, 16104, 16077, 16064], { build: slubling, scale: 1.3 }],
  [[16088], { outfit: "Warrior", weapons: ["Hammer", ""], scale: 1.6 }],
  [[16137], { outfit: "Ranger", weapons: ["Rifle", ""], scale: 1.4 }],
  [[16125], { outfit: "Elementalist", weapons: ["Torch", "Torch"], scale: 1.4 }],
  [[16115], { build: (scale, model) => new Matthias(scale, model), scale: 1.9 }],
  [[16068], { kind: "tornado", ...colors(0xc2501c, 0x5a1c0c, 0xff8a2a), scale: 1.5 }],
  [[16139], { build: icyPatch, scale: 1.9 }],
  [[16108], { build: stormCloud, scale: 2 }],
  [[16097], { build: plant, scale: 1.2 }],
];
