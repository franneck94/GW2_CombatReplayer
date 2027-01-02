/* The strike missions of Old Lion's Court, Secrets of the Obscure and Visions of Eternity */
import { pair } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, rod, shard, turned } from "../../figure/geometry.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { cerus } from "./cerus.ts";
import { crocodile, downedCrocodile } from "./crocodile.ts";
import { belt, bladeFan, petals, top, trousers } from "./clothes.ts";
import { fleshGolem } from "./hall-of-chains.ts";
import { executorOfWaves, kela } from "./kela.ts";
import { aspect, cosmic, vloxx } from "./vloxx.ts";

/** A watchknight: a thin woman of metal with a fan of blades on her back */
const prototype = (light: number): Costume => ({
  colors: { body: 0x8d8674, joints: 0x24252c, armor: 0xa3977a, cloth: 0x3d3d48, accent: 0xb9ac8a, glow: light },
  proportions: { spine003: 0.96 },
  parts: [
    { bone: "head", finish: "armor", build: () => join(bowl(0.138, Math.PI * 0.62).scale(0.9, 1.16, 1.05).translate(0, 1.68, 0), plate([[-0.05, 0.02], [0.05, 0.02], [0.035, -0.1], [0, -0.13], [-0.035, -0.1]], 0.02).translate(0, 1.64, 0.105), ...[-1, 0, 1].map((index) => cone(0.022, index === 0 ? 0.32 : 0.22, 4).rotateX(-0.25).rotateZ(-index * 0.4).translate(index * 0.07, 1.92, -0.01))) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => box(0.045, 0.014, 0.02).rotateZ(side * 0.3).translate(side * 0.04, 1.7, 0.122))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.125, 1.08], [0.13, 1.18], [0.175, 1.31], [0.17, 1.41], [0.08, 1.48]], 12).scale(1, 1, 0.82), ...both((side) => ball(0.075, 2).scale(1, 0.95, 0.7).translate(side * 0.075, 1.34, 0.11))) },
    { bone: "spine003", finish: "accent", build: () => bladeFan(9, 0.95, false) },
    { bone: "spine003", finish: "glow", build: () => join(bladeFan(9, 0.98, true), ball(0.04, 1).translate(0, 1.24, 0.13)) },
    ...pair("upper_arm", "armor", () => join(bowl(0.105).scale(1.1, 0.9, 1.05).rotateZ(-0.5).translate(0.23, 1.46, -0.01), plate([[0, -0.06], [0.16, 0.02], [0.05, 0.07]], 0.012).translate(0.24, 1.56, -0.02))),
    ...pair("forearm", "armor", () => rod(0.056, 0.042, 0.22, 8).rotateZ(-Math.PI / 2).translate(0.6, 1.46, -0.02)),
    ...pair("forearm", "glow", () => box(0.16, 0.012, 0.02).translate(0.6, 1.51, -0.02)),
    { bone: "hips", finish: "cloth", build: () => petals(9, 0.36, 0.05) }, belt("accent", 0.02), ...trousers("cloth").slice(0, 1), ...top("cloth").slice(0, 1),
    { bone: "hips", finish: "glow", build: () => join(...around(9, (angle) => shard(0.022, 0.1, 0.02, 4).translate(0, 0.66, 0.245).rotateY(angle))) },
    ...pair("shin", "armor", () => join(rod(0.044, 0.07, 0.38, 8).translate(0.098, 0.3, -0.005), cone(0.03, 0.18, 4).translate(0.098, 0.56, 0.05))),
    ...pair("foot", "armor", () => join(box(0.075, 0.06, 0.2).translate(0.1, 0.045, 0.04), cone(0.035, 0.12, 4).rotateX(Math.PI / 2).translate(0.1, 0.04, 0.19))),
    ...pair("thigh", "armor", () => rod(0.066, 0.088, 0.3, 8).translate(0.098, 0.76, 0)),
  ],
});

export const STRIKES_ISLES: LookTable = [
  [[25989], { build: cerus, scale: 3 }],
  [[25967, 26049, 26034, 25677, 25700, 25686, 25979], { build: cerus, scale: 2.55 }],
  /* Malicious Shadow */
  [[25747], { kind: "ghost", ...colors(0x2a1a24, 0x120a10, 0xff3a4c), scale: 1.5 }],
  [[25829], { build: fleshGolem(0x3a2c44, 0x8a7a94, 0xff5ab0), scale: 0.95 }],
  [[26000], { build: fleshGolem(0x3a2c44, 0x8a7a94, 0xff5ab0), scale: 1.4 }],
  [[26069], { kind: "ghost", ...colors(0x3a2a5a, 0x1c142e, 0xc88aff), scale: 1.2 }],
  [[28106], { build: vloxx, scale: 3.05 }],
  [[28017], { build: aspect("staff"), scale: 2.2 }],
  [[28033], { build: aspect("spear"), scale: 2.2 }],
  [[28107], { build: aspect("sword"), scale: 2.2 }],
  [[27929], { build: cosmic("piercer"), scale: 1.3 }],
  [[28065], { build: cosmic("bulwark"), scale: 1.3 }],
  [[27958], { build: cosmic("piercer"), scale: 1.8 }],
  /* invisible in the game too */
  [[28056], { kind: "none" }],
  [[27934], { build: cosmic("bulwark"), scale: 1.8 }],
  [[27933], { build: cosmic("sunderer"), scale: 1.8 }],
  [[25413, 25414], { costume: prototype(0xff3a2c), weapons: ["Greatsword", ""], scale: 2.3 }],
  [[25415, 25416], { costume: prototype(0x4aff5a), weapons: ["Sword", "Sword"], scale: 2.3 }],
  [[25419, 25423], { costume: prototype(0x4ae4ff), weapons: ["Spear", ""], scale: 2.3 }],
  [[27124], { build: kela, scale: 1 }],
  [[27651], { build: executorOfWaves, scale: 0.3 }],
  [[27655, 27667], { build: crocodile, scale: 1 }],
  [[27658], { build: downedCrocodile, scale: 1 }],
  /* the water spouts, and the invisible helpers that make the sand and the waves */
  [[27654], { kind: "tornado", ...colors(0xc8e4ea, 0x7fb4c4, 0x4e5c62), scale: 4.5 }],
  [[27665, 27670], { kind: "none" }],
];
