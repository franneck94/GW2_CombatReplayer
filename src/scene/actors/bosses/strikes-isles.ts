/* The strike missions of Old Lion's Court, Secrets of the Obscure and Visions of Eternity */
import { pair } from "../../figure/armor.ts";
import { ball, boulder, bowl, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { glowing, metal, rough, smooth } from "../creature.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, turning, type Limb } from "../sculpture.ts";
import { belt, bladeFan, boots, eyes, gloves, petals, top, trousers } from "./clothes.ts";
import { fleshGolem } from "./hall-of-chains.ts";

/** A demon with black antlers, whose hands are claws as large as himself */
function cerus(scale: number): Sculpture {
  const [skin, horn, claw, cloth, light] = [rough(0x7d3b30), rough(0x17131a), rough(0x6a3a34, { roughness: 0.8 }), rough(0x1d1618), glowing(0xff6a2a, 1.6)];
  const antler = (side: 1 | -1) => join(
    tube([[side * 0.08, 0.2, 0.02], [side * 0.4, 0.3, 0], [side * 0.74, 0.28, 0.06], [side * 1, 0.5, 0.14], [side * 0.96, 0.78, 0.16]], [0.1, 0.12, 0.1, 0.07, 0.006], 6),
    ...[[0.2, 0.62, 0.16], [0.42, 0.72, 0.3], [0.64, 0.6, 0.36]].map(([x, y, out]) => tube([[side * x, 0.28, 0], [side * (x + out * 0.2), 0.28 + (y - 0.28) * 0.6, -0.04], [side * (x + out * 0.1), y, 0.04]], [0.08, 0.06, 0.005], 5)),
    ...[[0.5, -0.02], [0.8, 0.04]].map(([x, y]) => tube([[side * x, 0.28, 0.04], [side * (x + 0.08), 0.14, 0.12], [side * (x + 0.02), y, 0.2]], [0.06, 0.045, 0.005], 5)),
  );
  return new Sculpture({
    height: 2.4,
    limbs: [
      { shapes: [[skin, tube([[0, 0.98, -0.02], [0, 1.2, 0], [0, 1.5, 0.02], [0, 1.72, 0.04]], [0.2, 0.22, 0.33, 0.24], 10), ...both((side) => join(ball(0.2, 2).scale(1.1, 0.72, 0.6).translate(side * 0.15, 1.54, 0.24), ball(0.25, 2).scale(1.1, 0.9, 1).translate(side * 0.4, 1.66, 0), ...[1.34, 1.24, 1.14].map((y) => ball(0.075, 1).scale(1.1, 0.7, 0.6).translate(side * 0.075, y, 0.2))))], [cloth, turned([[0.24, 1.06], [0.27, 0.9], [0.3, 0.74]], 11), plate([[-0.1, 0], [0.1, 0], [0.06, -0.5], [-0.05, -0.42]], 0.02).translate(0, 1, 0.24)], [horn, ring(0.23, 0.04).rotateX(Math.PI / 2).translate(0, 1.05, 0), ...[1.66, 1.5, 1.34].map((y, index) => cone(0.05, 0.3, 4).rotateX(-1).translate(0, y, -0.34 + index * 0.04))]] },
      { at: [0, 1.76, 0.2], motion: nodding(0.35), shapes: [[skin, ball(0.17, 2).scale(0.9, 1.15, 1).translate(0, 0.06, 0.02), plate([[-0.08, 0.02], [0.08, 0.02], [0.04, -0.12], [-0.04, -0.12]], 0.08).translate(0, -0.06, 0.1)], [horn, ...both(antler), plate([[-0.12, 0.05], [0.12, 0.05], [0, -0.08]], 0.05).translate(0, 0.2, 0.13)], [light, ...both((side) => ball(0.027).translate(side * 0.065, 0.085, 0.17))]] },
      ...both((side): Limb => ({
        at: [side * 0.52, 1.64, 0], motion: striking(side, 1.5),
        shapes: [
          [skin, tube([[0, 0, 0], [side * 0.17, -0.24, -0.03], [side * 0.24, -0.5, 0.06]], [0.17, 0.15, 0.12], 8)],
          [claw, tube([[side * 0.2, -0.4, 0.04], [side * 0.36, -0.7, 0.12], [side * 0.36, -1.02, 0.2]], [0.16, 0.27, 0.25], 7), ...[[-0.17, 0.1], [-0.05, 0.24], [0.09, 0.24], [0.21, 0.1]].map(([x, z]) => tube([[side * 0.36 + x, -1.02, 0.14 + z], [side * 0.36 + x * 1.25, -1.28, 0.2 + z * 1.3], [side * 0.34 + x * 0.9, -1.58, 0.16 + z]], [0.085, 0.07, 0.008], 5)), ...[-0.5, -0.8].map((y) => tube([[side * 0.42, y, -0.04], [side * 0.62, y + 0.12, -0.12], [side * 0.72, y + 0.36, -0.12]], [0.08, 0.055, 0.005], 5))],
          [light, ...[-0.62, -0.78, -0.94].map((y, index) => box(0.02, 0.12, 0.03).rotateZ(index % 2 ? 0.5 : -0.4).translate(side * 0.34, y, 0.4))],
        ],
      })),
      ...both((side): Limb => ({ at: [side * 0.19, 0.94, 0], motion: stepping(side > 0 ? 0 : 1, 0.45), shapes: [[cloth, tube([[0, 0.02, 0], [side * 0.07, -0.3, 0.08], [side * 0.06, -0.6, -0.04], [side * 0.06, -0.82, 0]], [0.18, 0.16, 0.1, 0.08], 8)], [horn, box(0.15, 0.1, 0.24).translate(side * 0.06, -0.88, 0.04), ...[-0.3, 0, 0.3].map((angle) => cone(0.03, 0.18, 4).rotateX(Math.PI / 2 + 0.1).translate(0, -0.9, 0.22).rotateY(angle).translate(side * 0.06, 0, 0))]] })),
    ],
  }, scale);
}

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

const crystals = () => [smooth(0x2454c4, { emissive: 0x1a46d8, emissiveIntensity: 0.42, roughness: 0.18, metalness: 0.25 }), smooth(0x8a5cf0, { emissive: 0x5a34d0, emissiveIntensity: 0.4, roughness: 0.2 }), glowing(0x62e6ff, 1.7)] as const;

/** Of blue crystal, with the arms of an ape and a white mane */
function vloxx(scale: number): Sculpture {
  const [blue, violet, light] = crystals();
  const mane = rough(0xd8e4f4, { roughness: 0.6 });
  return new Sculpture({
    height: 2.5,
    limbs: [
      { motion: floating(0, 0.02), shapes: [[blue, boulder(1.02, 0.86, 0.7, 521, 0.4).translate(0, 1.6, 0), boulder(0.54, 0.56, 0.46, 522, 0.4).translate(0, 1.08, 0), ...both((side) => shard(0.3, 0.86, 0.24, 5).rotateZ(-side * 0.7).translate(side * 0.52, 2.06, -0.06))], [violet, ...both((side) => shard(0.18, 0.6, 0.16, 5).rotateZ(-side * 1.05).translate(side * 0.72, 1.9, -0.1)), ...[-0.3, 0, 0.3].map((x) => shard(0.18, 0.7, 0.14, 4).rotateX(-0.8).translate(x, 1.96, -0.36))], [light, ball(0.19, 2).translate(0, 1.56, 0.34), ring(0.27, 0.02).translate(0, 1.56, 0.38)]] },
      { at: [0, 2.02, 0.2], motion: nodding(0.3), shapes: [[blue, boulder(0.36, 0.42, 0.36, 525, 0.35).translate(0, 0.1, 0.02), shard(0.1, 0.42, 0.1, 4).translate(0, 0.42, 0)], [mane, ...Array.from({ length: 11 }, (_, index) => { const angle = (index - 5) * 0.42; return shard(0.13, 0.56 + (index % 2) * 0.14, 0.07, 4).translate(0, 0.34, 0).rotateX(-0.6).rotateZ(-angle).translate(0, 0.08, -0.08); })], [light, ...both((side) => box(0.075, 0.03, 0.04).rotateZ(side * 0.35).translate(side * 0.075, 0.13, 0.19))]] },
      ...both((side): Limb => ({ at: [side * 0.62, 1.78, 0], motion: striking(side, 1.4), shapes: [[blue, tube([[0, 0, 0], [side * 0.26, -0.36, -0.04], [side * 0.28, -0.72, 0.1]], [0.21, 0.16, 0.15], 6), boulder(0.44, 0.66, 0.44, 527 + side, 0.4).translate(side * 0.3, -1.04, 0.16), ...[-1, 0, 1].map((finger) => shard(0.13, 0.42, 0.13, 4).rotateX(Math.PI - 0.2).translate(side * 0.3 + finger * 0.14, -1.42, 0.24))], [violet, ...[0, 1, 2].map((index) => shard(0.13, 0.42, 0.1, 4).rotateZ(-side * 1).translate(side * (0.42 + index * 0.06), -0.5 - index * 0.24, 0))], [light, box(0.03, 0.4, 0.04).rotateZ(side * 0.15).translate(side * 0.3, -1, 0.39)]] })),
      ...both((side): Limb => ({ at: [side * 0.22, 0.94, 0], motion: stepping(side > 0 ? 0 : 1, 0.45), shapes: [[blue, shard(0.32, 0.66, 0.32, 5).translate(side * 0.05, -0.2, 0.03), shard(0.26, 0.62, 0.26, 5).translate(side * 0.07, -0.56, -0.02), boulder(0.32, 0.18, 0.46, 531, 0.35).translate(side * 0.07, -0.86, 0.06)], [light, ball(0.055, 1).translate(side * 0.06, -0.38, 0.14)]] })),
    ],
  }, scale);
}

/** Splinters of crystal in the shape of a body, which do not touch each other */
function cosmicBeing(scale: number): Sculpture {
  const [blue, violet, light] = crystals();
  return new Sculpture({
    height: 2.2,
    motion: (part, { time }) => void (part.position.y = Math.sin(time * 1.4) * 0.05),
    limbs: [
      { shapes: [[blue, shard(0.6, 0.9, 0.42, 6).rotateX(Math.PI).translate(0, 1.4, 0), shard(0.3, 0.6, 0.26, 5).rotateX(Math.PI).translate(0, 0.9, 0)], [violet, ...around(8, (angle, index) => shard(0.18, 0.62 + (index % 2) * 0.16, 0.12, 4).rotateX(0.95).translate(0, 1.66, 0.3).rotateY(angle))], [light, ball(0.11, 1).translate(0, 1.42, 0.2)]] },
      { at: [0, 1.78, 0.03], motion: nodding(0.3), shapes: [[blue, shard(0.24, 0.8, 0.22, 5).translate(0, 0.16, 0)], [violet, ...both((side) => shard(0.12, 0.42, 0.1, 4).rotateZ(-side * 0.6).translate(side * 0.14, 0.12, -0.04))], [light, ...both((side) => box(0.05, 0.022, 0.03).rotateZ(side * 0.4).translate(side * 0.05, 0.08, 0.1))]] },
      ...both((side): Limb => ({ at: [side * 0.44, 1.56, 0], motion: all(floating(side), striking(side, 1.4)), shapes: [[blue, shard(0.2, 0.52, 0.18, 5).rotateZ(side * 0.5).translate(side * 0.12, -0.14, 0), shard(0.2, 0.56, 0.18, 5).rotateX(Math.PI).translate(side * 0.24, -0.62, 0.06)], [violet, ...[-1, 0, 1].map((finger) => shard(0.08, 0.38, 0.07, 4).rotateX(Math.PI).rotateZ(finger * 0.25).translate(side * 0.24 + finger * 0.09, -0.98, 0.1))]] })),
      ...both((side): Limb => ({ at: [side * 0.18, 0.78, 0], motion: all(floating(side + 2, 0.02), stepping(side > 0 ? 0 : 1, 0.3)), shapes: [[blue, shard(0.2, 0.72, 0.18, 5).rotateX(Math.PI).translate(0, -0.36, 0)]] })),
    ],
  }, scale);
}

type Aspect = "staff" | "spear" | "sword";
/** A huge weapon that hangs in the air by itself */
const aspect = (weapon: Aspect) => (scale: number): Sculpture => {
  const [blue, , light] = crystals();
  const steel = metal(0x3d3a78, { emissive: 0x2a2470, emissiveIntensity: 0.25 });
  const scrolls = (y: number, size: number) => around(3, (angle) => tube([[0.03, y, 0], [size, y + size * 0.6, 0], [size * 0.7, y + size * 1.6, 0], [size * 0.2, y + size * 1.4, 0]], [0.035, 0.03, 0.022, 0.004], 5).rotateY(angle));
  const shapes: Record<Aspect, Limb["shapes"]> = {
    staff: [[steel, rod(0.05, 0.06, 2, 8).translate(0, 0.1, 0), ...scrolls(0.86, 0.26), ...scrolls(0.5, 0.14)], [blue, shard(0.2, 0.5, 0.2, 5).rotateX(Math.PI).translate(0, -1.02, 0)], [light, shard(0.34, 0.62, 0.34, 6).translate(0, 1.42, 0), ...around(4, (angle) => shard(0.07, 0.24, 0.05, 4).translate(0.42, 1.5, 0).rotateY(angle))]],
    spear: [[steel, rod(0.05, 0.05, 2.1, 8), ...scrolls(0.7, 0.16)], [blue, plate([[-0.1, 0], [0.1, 0], [0.26, 0.3], [0.1, 0.62], [0, 1.1], [-0.1, 0.62], [-0.26, 0.3]], 0.06).translate(0, 0.9, 0), shard(0.16, 0.5, 0.16, 5).rotateX(Math.PI).translate(0, -1.12, 0)], [light, plate([[-0.03, 0.1], [0.03, 0.1], [0.05, 0.5], [0, 0.95], [-0.05, 0.5]], 0.09).translate(0, 0.9, 0)]],
    sword: [[steel, rod(0.05, 0.05, 0.6, 8).translate(0, -0.86, 0), plate([[-0.55, 0.16], [-0.1, 0], [0.1, 0], [0.55, 0.16], [0.3, -0.1], [-0.3, -0.1]], 0.12).translate(0, -0.5, 0), ball(0.09, 1).translate(0, -1.2, 0)], [blue, plate([[-0.18, 0], [0.18, 0], [0.24, 0.6], [0.16, 1.4], [0, 1.95], [-0.16, 1.4], [-0.24, 0.6]], 0.06).translate(0, -0.44, 0)], [light, plate([[-0.03, 0.05], [0.03, 0.05], [0.045, 0.9], [0, 1.7], [-0.045, 0.9]], 0.09).translate(0, -0.44, 0), ball(0.075, 1).translate(0, -0.5, 0.08)]],
  };
  return new Sculpture({ height: 3, limbs: [{ at: [0, 1.6, 0], motion: all(turning(0.5), floating(0, 0.08), (part, { strike }) => void (part.rotation.x = strike * 0.8)), shapes: shapes[weapon] }] }, scale);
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
  [[25705], { costume: DAGDA, scale: 2.1 }],
  [[25829], { build: fleshGolem(0x3a2c44, 0x8a7a94, 0xff5ab0), scale: 0.95 }],
  [[26000], { build: fleshGolem(0x3a2c44, 0x8a7a94, 0xff5ab0), scale: 1.4 }],
  [[26069], { kind: "ghost", ...colors(0x3a2a5a, 0x1c142e, 0xc88aff), scale: 1.2 }],
  [[28106], { build: vloxx, scale: 3 }],
  [[28017], { build: aspect("staff"), scale: 2.2 }],
  [[28033], { build: aspect("spear"), scale: 2.2 }],
  [[28107], { build: aspect("sword"), scale: 2.2 }],
  [[27929, 28065], { build: cosmicBeing, scale: 1.3 }],
  [[27958, 27934, 27933], { build: cosmicBeing, scale: 1.8 }],
  [[25413, 25414], { costume: prototype(0xff3a2c), weapons: ["Greatsword", ""], scale: 2.3 }],
  [[25415, 25416], { costume: prototype(0x4aff5a), weapons: ["Sword", "Sword"], scale: 2.3 }],
  [[25419, 25423], { costume: prototype(0x4ae4ff), weapons: ["Spear", ""], scale: 2.3 }],
  [[27124], { build: kela, scale: 4 }],
];
