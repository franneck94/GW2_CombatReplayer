/* Cairn, Mursaat Overseer, Samarog, Deimos, and the prisoners with them */
import type { Group } from "three";
import { outfitOf } from "../../figure/armor.ts";
import { ring, rod, shard, tube } from "../../figure/geometry.ts";
import type { Body } from "../body.ts";
import { glowing, metal } from "../creature.ts";
import { colors, type Costume, type Look, type LookTable } from "../look.ts";
import { Sculpture } from "../sculpture.ts";
import { cairn, jadeScout } from "./cairn.ts";
import { DeimosBody } from "./deimos.ts";
import { overseer } from "./overseer.ts";
import { GULDHEM, RIGOM } from "./prisoners.ts";
import { samarog } from "./samarog.ts";

export const deimos = (scale: number): Body => new DeimosBody(scale);
/** In the Lonely Tower */
export const clawedDeimos = (scale: number): Body => new DeimosBody(scale, 0, 0, true);
/** Next to the platform in the last phase. His feet are below the ground. */
export const deimosGiant = (scale: number): Body => new DeimosBody(scale, 19.7, 0.1);

/** Holds one of the chains of the prisoner */
export function bond(scale: number): Sculpture {
  const [iron, light] = [metal(0x3c3a40), glowing(0x4ae4ff, 1.8)];
  const spin = (part: Group, time: number) => void (part.rotation.y = time * 0.9);
  return new Sculpture({
    height: 1.5,
    limbs: [
      { shapes: [[iron, rod(0.42, 0.3, 0.2, 6).translate(0, 0.1, 0), ...[0, 1, 2, 3].map((side) => tube([[0.34, 0.1, 0], [0.4, 0.55, 0], [0.16, 0.95, 0]], [0.07, 0.06, 0.01], 5).rotateY((side * Math.PI) / 2))]] },
      { at: [0, 0.72, 0], motion: (part, { time }) => spin(part, time), shapes: [[light, shard(0.34, 0.8, 0.34), ring(0.3, 0.025).rotateX(Math.PI / 2)]] },
    ],
  }, scale);
}

/** Greed and Pride, who walk to the prisoner in the middle: spirits of prisoners, violet with bright blue edges */
const SIN: Costume = {
  colors: { body: 0x7d6a86, joints: 0x6a5874, armor: 0x7d6a86, cloth: 0x6f5d78, accent: 0x8f7c98 },
  parts: outfitOf("Thief"), openHands: 0.6, aura: { color: 0x5cc8ff, shine: 1.6 },
};

export const SAUL: Look = { outfit: "Guardian", ...colors(0xe0d4b8, 0x5a4a34, 0xffd884), weapons: ["", ""], scale: 1.1 };

export const BASTION: LookTable = [
  [[17194], { build: cairn, scale: 1.9 }],
  [[17172], { build: overseer, scale: 2.55 }],
  [[17181], { build: jadeScout, scale: 1 }],
  [[17188], { build: samarog, scale: 1 }],
  [[17208], { costume: GULDHEM, weapons: ["Jotunsword", ""], scale: 3.33 }],
  [[17124], { costume: RIGOM, weapons: ["", ""], scale: 1.3 }],
  [[17154, 17133], { build: deimos, scale: 1 }],
  [[17126], SAUL],
  [[17206, 17335, 17163, 17161, 17355], { outfit: "Revenant", ...colors(0x5a2a30, 0x1e0f12, 0xff4a30), weapons: ["Sword", "Dagger"], scale: 2 }],
  [[17213, 17233], { costume: SIN, opacity: 0.6, scale: 1.05 }],
  [[17221], { kind: "hands", ...colors(0x0f0b0c, 0x050404, 0xff2a3c), scale: 1.15 }],
  [[17303], { kind: "orb", ...colors(0x3a1a40, 0x241028, 0xd050ff), scale: 1.1 }],
  [[17332, 17212], { kind: "none" }],
];
