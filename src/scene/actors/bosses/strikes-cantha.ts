/* The strike missions of End of Dragons */
import { Color, type MeshStandardMaterial } from "three";
import { pair } from "../../figure/armor.ts";
import { ball, boulder, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { burning, glowing, rough } from "../creature.ts";
import { type Costume, type LookTable } from "../look.ts";
import { all, around, both, Sculpture, waving, type Limb } from "../sculpture.ts";
import { belt, boots, cap, eyes, gloves, petals, sleeves, spikesOnShoulders, top, trousers } from "./clothes.ts";
import { canthanSpirit } from "./canthan-spirit.ts";
import { PEERLESS } from "./djinn.ts";
import { voidHeart } from "./dragonvoid.ts";
import { fleshGolem } from "./hall-of-chains.ts";
import { ministryMech } from "../jade-mech.ts";
import { MAI_TRIN } from "./mai-trin.ts";
import { ENFORCER, MINDBLADE, MINISTER_LI, RITUALIST, SNIPER } from "./ministry.ts";
import { destroyerCrab } from "./mythwright.ts";
import { wyvern } from "./wyvern.ts";

/** A sylvari with leaves as hair, and a huge glove full of machines */
const SCARLET: Costume = {
  colors: { body: 0x6c8f45, joints: 0x2c3a20, armor: 0x5a3426, cloth: 0x74141f, accent: 0xc2441c, glow: 0xff3a28 },
  proportions: { forearmR: 1.35 },
  parts: [
    { bone: "head", finish: "accent", build: () => join(cap()(), ...[-3, -2, -1, 0, 1, 2, 3].map((index) => plate([[-0.03, 0], [0.03, 0], [0.045, 0.14], [0, 0.34], [-0.045, 0.14]], 0.008).rotateX(-0.75 - Math.abs(index) * 0.12).rotateZ(-index * 0.34).translate(index * 0.032, 1.8 - Math.abs(index) * 0.03, -0.03))) },
    { bone: "head", finish: "cloth", build: () => join(...both((side) => plate([[0, 0], [side * 0.14, 0.12], [side * 0.05, -0.04]], 0.01).translate(side * 0.1, 1.69, 0))) },
    eyes("glow", 1.1), ...top("cloth"), belt("armor", 0.03), ...sleeves("cloth"), ...trousers("cloth"), ...boots("armor"),
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.155, 1.06], [0.162, 1.16], [0.186, 1.27]], 12).scale(1, 1, 0.8), turned([[0.13, 1.46], [0.2, 1.56], [0.23, 1.64]], 12, -2.2, 4.4).rotateY(Math.PI)) },
    { bone: "spine003", finish: "accent", build: () => spikesOnShoulders(4, 0.26) },
    { bone: "hips", finish: "armor", build: () => petals(9, 0.42, 0.06) },
    { bone: "forearmR", finish: "armor", build: () => join(rod(0.085, 0.07, 0.24, 8).rotateZ(Math.PI / 2).translate(-0.6, 1.46, -0.02), box(0.17, 0.13, 0.15).translate(-0.76, 1.46, -0.01), ...[-1, 0, 1].map((finger) => cone(0.02, 0.2, 4).rotateZ(Math.PI / 2).translate(-0.92, 1.46, finger * 0.045)), rod(0.03, 0.03, 0.22, 6).rotateZ(Math.PI / 2).translate(-0.6, 1.56, -0.02)) },
    { bone: "forearmR", finish: "glow", build: () => join(ball(0.045, 1).translate(-0.76, 1.53, 0), ...[-0.54, -0.6, -0.66].map((x) => ring(0.08, 0.009).rotateY(Math.PI / 2).translate(x, 1.46, -0.02))) },
  ],
};

/** Black, with cracks where the colors of the dragons shine through */
const voidOf = (light: number): [MeshStandardMaterial, MeshStandardMaterial] => [burning(new Color(light).multiplyScalar(0.45).getHex(), 0x100e17, 1.6, 0.14), glowing(light, 1.8)];

/** A heap of black matter with arms that reach for the players */
const voidHeap = (light: number) => (scale: number): Sculpture => {
  const [skin, eye] = voidOf(light);
  const dark = rough(0x121018);
  return new Sculpture({
    height: 1.9,
    motion: (part, { time }) => void part.scale.set(1 + Math.sin(time * 1.4) * 0.03, 1 - Math.sin(time * 1.4) * 0.04, 1 + Math.sin(time * 1.4) * 0.03),
    limbs: [
      { shapes: [[skin, boulder(1.5, 1.3, 1.4, 501, 0.3).translate(0, 0.72, 0), boulder(0.9, 0.8, 0.9, 502, 0.3).translate(0.2, 1.26, -0.1)], [dark, turned([[1.05, 0], [0.8, 0.14], [0.62, 0.4]], 12)], [eye, ...[[-0.24, 1.02, 0.66], [0.14, 0.86, 0.72], [0.4, 1.32, 0.34], [-0.04, 1.34, 0.36]].map(([x, y, z], index) => ball(0.05 + (index % 2) * 0.025, 1).translate(x, y, z))]] },
      ...around(7, (angle, index): Limb => ({ at: [Math.sin(angle) * 0.56, 0.6 + (index % 3) * 0.2, Math.cos(angle) * 0.56], motion: all(waving("x", 0.22, 1.1, index * 1.7), waving("z", 0.18, 0.9, index)), shapes: [[skin, tube([[0, 0, 0], [0, 0.34, 0.34], [0, 0.3, 0.72], [0, 0.66, 0.92]], [0.17, 0.12, 0.075, 0.005], 6).rotateY(angle)]] })),
    ],
  }, scale);
};

const voidArmor = (light: number): Costume => ({
  colors: { body: 0x16141d, joints: 0x0c0a12, armor: 0x1f1c29, cloth: 0x14121b, accent: 0x2b2638, glow: light, shine: 1.2 },
  parts: [
    ...top("armor"), ...sleeves("cloth"), ...trousers("cloth"), ...boots("armor"), ...gloves("armor"), { bone: "hips", finish: "cloth", build: () => petals(8, 0.4, 0.07) },
    { bone: "head", finish: "armor", build: () => join(cap(0.02)(), ...both((side) => tube([[side * 0.08, 1.8, 0], [side * 0.2, 1.92, -0.02], [side * 0.2, 2.08, 0.02]], [0.034, 0.028, 0.004], 5))) },
    { bone: "spine003", finish: "accent", build: () => spikesOnShoulders(4, 0.3) },
    eyes("glow", 1.3),
    { bone: "spine003", finish: "glow", build: () => join(...[[0.07, 1.36, 0.6], [-0.09, 1.3, -0.5], [0.05, 1.2, -0.7], [-0.03, 1.4, 0.9]].map(([x, y, angle]) => box(0.016, 0.12, 0.016).rotateZ(angle).translate(x, y, 0.152))) },
    ...pair("upper_arm", "glow", () => box(0.13, 0.014, 0.02).rotateZ(0.2).translate(0.32, 1.47, 0.055)),
    ...pair("shin", "glow", () => box(0.014, 0.2, 0.02).rotateZ(0.15).translate(0.1, 0.32, 0.07)),
  ],
});

const VOID_GREEN = 0x5affa0;
const VOID_PURPLE = 0xb46cff;
const VOID_BLUE = 0x58a8ff;
const timeCaster: Costume = { ...PEERLESS, colors: { body: 0x16141d, joints: 0x0c0a12, armor: 0x2b2638, cloth: 0x14121b, accent: 0x3a3350, glow: VOID_BLUE } };

export const STRIKES_CANTHA: LookTable = [
  [[24033, 23826], { costume: MAI_TRIN, weapons: ["Rapier", "Sidearm"], scale: 1.2 }],
  [[24768, 25247], { costume: SCARLET, scale: 3.2 }],
  [[24431, 23656, 24396, 25262], { costume: SCARLET, scale: 1.5, opacity: 0.8 }],
  [[24404], { costume: SCARLET, scale: 1.1, opacity: 0.6 }],
  [[24485, 24266], { costume: MINISTER_LI, weapons: ["Gunsaber", ""], scale: 1.7 }],
  [[24254, 25280], { costume: MINDBLADE, weapons: ["Jadesaber", "Jadesaber"], scale: 2.3 }],
  [[24261, 25236], { costume: ENFORCER, weapons: ["Jadesword", ""], scale: 2.3 }],
  [[23618, 25242], { costume: RITUALIST, weapons: ["Dragonstaff", ""], scale: 2.3 }],
  [[23612, 25259], { costume: SNIPER, weapons: ["Jaderifle", ""], scale: 2.3 }],
  [[24660, 25271], { build: ministryMech, scale: 3 }],
  [[23793], { build: canthanSpirit("pain"), scale: 3 }],
  [[23961], { build: canthanSpirit("destruction"), scale: 3 }],
  /* The enemies of the void */
  [[24375], { build: voidHeap(VOID_PURPLE), scale: 1.8 }],
  /* the last orb, which has to be defeated */
  [[23956], { build: voidHeart, scale: 1.5 }],
  [[24223, 25177, 24677, 23945], { costume: voidArmor(VOID_BLUE), weapons: ["Staff", ""], scale: 1.3 }],
  [[24129, 24855], { costume: voidArmor(0xff7a3a), weapons: ["Hammer", ""], scale: 1.6 }],
  [[25138], { costume: voidArmor(VOID_GREEN), scale: 1.6 }],
  [[24783], { build: wyvern({ skin: 0x1a1626, belly: 0x2a2340, wing: 0x4a2f7a, horn: 0x2b2638, eyes: VOID_PURPLE, torn: 0.6, flies: 1.1 }), scale: 1.5 }],
  [[23846], { build: wyvern({ skin: 0x100e16, belly: 0x1c1a26, wing: 0x15131f, horn: 0x26222e, eyes: VOID_GREEN, torn: 0.4, flies: 1.2 }), scale: 2.8 }],
  [[25025], { costume: timeCaster, scale: 2.1 }],
  [[24450], { build: fleshGolem(0x1a1722, 0x37304a, VOID_PURPLE), scale: 2.8 }],
  [[23936], { build: fleshGolem(0x1c1826, 0x37304a, VOID_GREEN), scale: 1.9 }],
  [[23995], { build: destroyerCrab(0x14121b, VOID_GREEN), scale: 3 }],
  /* they only mark places */
  [[23747, 24541, 21941], { kind: "none" }],
];
