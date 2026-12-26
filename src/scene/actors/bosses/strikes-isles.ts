/* The strike missions of Old Lion's Court, Secrets of the Obscure and Visions of Eternity */
import { pair } from "../../figure/armor.ts";
import { ball, boulder, bowl, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { around, both, crawling, Sculpture, type Limb } from "../sculpture.ts";
import { cerus } from "./cerus.ts";
import { belt, bladeFan, boots, eyes, gloves, petals, top, trousers } from "./clothes.ts";
import { fleshGolem } from "./hall-of-chains.ts";
import { aspect, cosmic, vloxx } from "./vloxx.ts";

/** A wizard with blue skin, in a dark dress with silver */
const DAGDA: Costume = {
  colors: { body: 0x7ba3cf, joints: 0x3a5678, armor: 0xbcc3d8, cloth: 0x222a55, accent: 0x9aa6cc, glow: 0x14121a, shine: 0 },
  parts: [
    { bone: "head", finish: "glow", build: () => join(...[0, 1, 2, 3, 4].map((index) => plate([[-0.03, 0], [0.03, 0], [0.022, 0.13 - index * 0.012], [-0.022, 0.13 - index * 0.012]], 0.05).rotateX(-index * 0.45).translate(0, 1.8 - index * 0.025, 0.07 - index * 0.055))) }, eyes("glow"),
    ...top("cloth"), belt("armor", 0.018), ...boots("cloth"), ...gloves("accent"),
    ...pair("thigh", "cloth", () => turned([[0.16, 1.02], [0.18, 0.92], [0.25, 0.66], [0.3, 0.42]], 13, 0.5, Math.PI - 0.34).scale(1, 1, 0.96)),
    ...pair("thigh", "accent", () => turned([[0.297, 0.45], [0.306, 0.415]], 13, 0.5, Math.PI - 0.34).scale(1, 1, 0.96)),
    { bone: "spine003", finish: "armor", build: () => join(plate([[0, 0.06], [0.02, 0.02], [0.06, 0], [0.02, -0.02], [0, -0.06], [-0.02, -0.02], [-0.06, 0], [-0.02, 0.02]], 0.012).translate(0, 1.33, 0.16), ...both((side) => tube([[side * 0.03, 1.12, 0.14], [side * 0.12, 1.26, 0.14], [side * 0.15, 1.42, 0.1]], [0.01, 0.012, 0.006], 4)), turned([[0.09, 1.49], [0.1, 1.55], [0.12, 1.57]], 13)) },
    ...pair("upper_arm", "armor", () => join(...[0, 1, 2].map((row) => plate([[-0.07, 0], [0, 0.05], [0.07, 0], [0.05, -0.07], [-0.05, -0.07]], 0.012).rotateX(-0.9 + row * 0.2).rotateY(Math.PI / 2).translate(0.2 + row * 0.04, 1.54 - row * 0.02, -0.01)), cone(0.02, 0.18, 4).rotateZ(-0.7).translate(0.24, 1.6, 0))),
    ...pair("upper_arm", "accent", () => join(...[0.34, 0.39].map((x) => ring(0.056, 0.009).rotateY(Math.PI / 2).translate(x, 1.46, -0.01)))),
    ...pair("forearm", "armor", () => join(...[0.54, 0.62, 0.7].map((x) => ring(0.058, 0.009).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
  ],
};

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

/** A giant crab with a crown of shell */
function kela(scale: number): Sculpture {
  const [shell, edge, pale, gem] = [rough(0x5560b0, { roughness: 0.5 }), rough(0xe0702c, { roughness: 0.55 }), rough(0xc8b8c8), glowing(0x3a9cff, 1.6)];
  return new Sculpture({
    height: 1.75,
    limbs: [
      { shapes: [[shell, ball(0.74, 3).scale(1.15, 0.6, 0.85).translate(0, 0.86, -0.1), ...around(7, (angle, index) => boulder(0.42, 0.24, 0.34, 541 + index).translate(0, 1.06, 0.4).rotateY(((angle / Math.PI) - 1) * 2)).map((part) => part.translate(0, 0, -0.16))], [edge, ...Array.from({ length: 9 }, (_, index) => { const angle = (index - 4) * 0.3; return shard(0.16, 0.56 - Math.abs(index - 4) * 0.05, 0.1, 4).rotateX(-0.25).rotateZ(-angle).translate(Math.sin(angle) * 0.66, 1.3 + Math.cos(angle) * 0.12, -0.02); }), ring(0.76, 0.06).scale(1.12, 0.82, 1).rotateX(Math.PI / 2).translate(0, 0.78, -0.08)], [pale, ball(0.5, 2).scale(1.1, 0.5, 0.8).translate(0, 0.66, 0.1)], [gem, shard(0.18, 0.3, 0.1, 6).translate(0, 0.98, 0.56), ...both((side) => ball(0.045, 1).translate(side * 0.18, 0.84, 0.56))]] },
      ...both((side) => [0, 1, 2].map((index): Limb => ({ at: [side * 0.56, 0.72, -0.02 - index * 0.24], motion: crawling(index * 2.1 + (side > 0 ? Math.PI : 0), side), shapes: [[shell, tube([[0, 0, 0], [side * 0.4, 0.26, 0], [side * 0.68, -0.08, 0]], [0.12, 0.11, 0.09], 6).rotateY(side * (index - 0.6) * 0.45)], [edge, tube([[side * 0.66, -0.04, 0], [side * 0.8, -0.36, 0], [side * 0.82, -0.72, 0]], [0.1, 0.075, 0.01], 6).rotateY(side * (index - 0.6) * 0.45)]] }))).flat(),
      ...both((side): Limb => ({ at: [side * 0.52, 0.76, 0.34], motion: (part, { time, strike }) => { part.rotation.y = -side * (0.1 + Math.sin(time * 1.1 + side) * 0.12 + strike * 0.5); part.rotation.x = -strike * 0.6; }, shapes: [[shell, tube([[0, 0, 0], [side * 0.4, 0.06, 0.22], [side * 0.5, -0.1, 0.52]], [0.15, 0.15, 0.17], 7), ball(0.3, 2).scale(0.85, 0.8, 1.2).translate(side * 0.5, -0.16, 0.78)], [edge, tube([[side * 0.6, -0.1, 1], [side * 0.66, -0.12, 1.3], [side * 0.44, -0.14, 1.58]], [0.16, 0.12, 0.008], 6), tube([[side * 0.36, -0.16, 1], [side * 0.26, -0.16, 1.24], [side * 0.36, -0.16, 1.48]], [0.12, 0.09, 0.008], 6), ...[0, 1, 2].map((index) => cone(0.05, 0.2, 4).rotateZ(-side * 1).translate(side * 0.78, 0, 0.6 + index * 0.18))]] })),
    ],
  }, scale);
}

export const STRIKES_ISLES: LookTable = [
  [[25989], { build: cerus, scale: 3 }],
  [[25967, 26049, 26034, 25677, 25700, 25686, 25979], { build: cerus, scale: 1.7 }],
  /* Malicious Shadow */
  [[25747], { kind: "ghost", ...colors(0x2a1a24, 0x120a10, 0xff3a4c), scale: 1.5 }],
  [[25705], { costume: DAGDA, scale: 2.1 }],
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
  [[27124], { build: kela, scale: 4 }],
];
