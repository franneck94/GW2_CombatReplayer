/* The strike missions of End of Dragons */
import { Color, type MeshStandardMaterial } from "three";
import { pair, skirt, type Part } from "../../figure/armor.ts";
import { ball, boulder, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { burning, cracked, glowing, metal, rough, smooth } from "../creature.ts";
import { colors, type Costume, type LookTable } from "../look.ts";
import { all, around, both, floating, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";
import { belt, boots, bun, cap, eyes, gloves, hem, lamellar, largeEars, longHair, petals, plumedHelmet, sleeves, spikesOnShoulders, top, trousers, wideHat, wideSleeves } from "./clothes.ts";
import { PEERLESS } from "./djinn.ts";
import { fleshGolem } from "./hall-of-chains.ts";
import { destroyerCrab } from "./mythwright.ts";
import { wyvern } from "./wyvern.ts";

const SKIN = { body: 0xd2a684, joints: 0x8e6a50 };
const BLACK_HAIR = { glow: 0x15131a, shine: 0 };

/** A blue captain's coat, light blue in the middle, with trims of bronze */
const MAI_TRIN: Costume = {
  colors: { ...SKIN, armor: 0x2a2426, cloth: 0x1d649c, accent: 0xb07c3c, glow: 0xa9d8ea, shine: 0.12 },
  parts: [
    { bone: "head", finish: "armor", build: bun }, eyes("armor"),
    ...top("cloth"), belt("accent"), ...sleeves("cloth"), ...gloves("armor"), ...trousers("armor"), ...boots("armor"),
    ...skirt(0.72, 0.27), ...hem("accent", 0.72, 0.27),
    { bone: "spine003", finish: "glow", build: () => plate([[-0.075, 1.47], [0.075, 1.47], [0.07, 1.04], [-0.07, 1.04]], 0.012).translate(0, 0, 0.148) },
    { bone: "hips", finish: "glow", build: () => plate([[-0.08, 0], [0.08, 0], [0.1, -0.56], [0, -0.62], [-0.1, -0.56]], 0.012).rotateX(-0.17).translate(0, 1.02, 0.17) },
    { bone: "spine003", finish: "cloth", build: () => join(turned([[0.13, 1.44], [0.15, 1.5], [0.1, 1.56]], 13), tube([[0.12, 1.5, 0.08], [0.02, 1.42, 0.17], [-0.1, 1.3, 0.16]], [0.05, 0.045, 0.02], 6)) },
    { bone: "spine003", finish: "accent", build: () => join(...both((side) => join(...[0, 1, 2].map((row) => plate([[-0.06, 0], [0.06, 0], [0.05, -0.06], [-0.05, -0.06]], 0.012).rotateX(-0.9).rotateY(side * Math.PI / 2).translate(side * (0.2 + row * 0.04), 1.54 - row * 0.02, -0.01)))), ...both((side) => box(0.012, 0.4, 0.014).translate(side * 0.08, 1.26, 0.156))) },
    ...pair("forearm", "accent", () => join(ring(0.06, 0.01).rotateY(Math.PI / 2).translate(0.54, 1.46, -0.02), ring(0.054, 0.01).rotateY(Math.PI / 2).translate(0.7, 1.46, -0.02))),
    ...pair("shin", "accent", () => ring(0.075, 0.012).rotateX(Math.PI / 2).translate(0.098, 0.5, 0)),
  ],
};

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

/** An asura in a dark blue suit with a hood */
const ANKKA: Costume = {
  colors: { body: 0xb9a49c, joints: 0x39343c, armor: 0xb9a49c, cloth: 0x1f2b49, accent: 0xd39a28, glow: 0xb884ff },
  proportions: { head: 1.85 },
  parts: [
    { bone: "head", finish: "armor", build: largeEars },
    { bone: "head", finish: "cloth", build: () => join(bowl(0.14, Math.PI * 0.6).rotateX(-0.5).scale(0.95, 1.06, 1.06).translate(0, 1.69, -0.012), plate([[-0.03, 0], [0.03, 0], [0, -0.09]], 0.01).rotateX(0.3).translate(0, 1.8, 0.105)) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => ball(0.026, 1).scale(1.1, 1, 0.6).translate(side * 0.048, 1.68, 0.112))) },
    ...top("cloth"), ...sleeves("cloth"), ...trousers("cloth"), ...boots("cloth"), ...gloves("cloth"), belt("accent", 0.016),
    { bone: "spine003", finish: "accent", build: () => join(...[1.4, 1.3, 1.2].map((y) => box(0.09, 0.02, 0.02).translate(0, y, 0.155)), ...both((side) => ball(0.04, 1).translate(side * 0.21, 1.51, 0.02))) },
    { bone: "spine003", finish: "cloth", build: () => turned([[0.12, 1.44], [0.17, 1.49], [0.12, 1.56]], 13) },
    { bone: "hips", finish: "cloth", build: () => petals(7, 0.28, 0.07) },
    ...pair("shin", "accent", () => join(box(0.05, 0.05, 0.03).translate(0.098, 0.46, 0.075), ring(0.076, 0.01).rotateX(Math.PI / 2).translate(0.098, 0.46, 0))),
  ],
};

/** What everybody from the ministries wears: a split coat, a sash, and plates of metal */
const ministry = (coat: number, metals: number, sash: number, head: Part[], other: Partial<Costume["colors"]>): Costume => ({
  colors: { ...SKIN, armor: metals, cloth: coat, accent: sash, ...other },
  parts: [
    ...lamellar("armor", "cloth"), ...wideSleeves("accent"), ...gloves("armor"), ...trousers("accent"), ...boots("cloth"), ...skirt(0.5, 0.31), ...hem("armor", 0.5, 0.31), belt("accent", 0.042),
    { bone: "hips", finish: "accent", build: () => join(ball(0.055, 1).scale(1.3, 1, 0.8).translate(0, 1.02, 0.17), ...both((side) => plate([[-0.03, 0], [0.03, 0], [0.04, -0.34], [-0.03, -0.3]], 0.01).rotateZ(side * 0.16).translate(side * 0.03, 1, 0.19))) },
    { bone: "hips", finish: "armor", build: () => petals(8, 0.2, 0.062) },
    ...head,
  ],
});
const faceMask = (): Part => ({ bone: "head", finish: "cloth", build: () => join(turned([[0.1, 1.54], [0.122, 1.6], [0.126, 1.67]], 13), plate([[-0.06, 0.05], [0.06, 0.05], [0.035, -0.06], [-0.035, -0.06]], 0.02).translate(0, 1.62, 0.105)) });
const hair = (): Part => ({ bone: "head", finish: "glow", build: bun });

const MINISTER_LI = ministry(0x24242d, 0xa07a34, 0xa81a1a, [hair(), { bone: "head", finish: "glow", build: () => join(plate([[-0.035, 0], [0.035, 0], [0.012, -0.1], [-0.012, -0.1]], 0.015).translate(0, 1.6, 0.105), ...both((side) => tube([[side * 0.01, 1.655, 0.12], [side * 0.04, 1.65, 0.115], [side * 0.052, 1.59, 0.105]], [0.008, 0.008, 0.003], 4))) }], BLACK_HAIR);
const MINDBLADE = ministry(0xb9bac8, 0xa07a34, 0xa81a1a, [{ bone: "head", finish: "armor", build: () => plumedHelmet(false) }, { bone: "head", finish: "accent", build: () => plumedHelmet(true) }, faceMask(), eyes("glow")], { glow: 0xb679ff });
const ENFORCER = ministry(0x6a7294, 0x959eb2, 0xb98f38, [{ bone: "head", finish: "armor", build: () => join(plumedHelmet(false), ...both((side) => cone(0.02, 0.3, 4).rotateZ(-side * 1.25).translate(side * 0.24, 1.76, 0.02))) }, faceMask(), eyes("glow")], { body: 0x5a607a, joints: 0x262a38, glow: 0x3cff7c });
const RITUALIST = ministry(0xc6c6cf, 0x6a5430, 0xa81a1a, [{ bone: "head", finish: "armor", build: wideHat }, { bone: "head", finish: "cloth", build: () => longHair(0.5) }, eyes("glow")], { body: 0x8d93aa, joints: 0x2b2e3a, glow: 0x3cffa0 });
const SNIPER = ministry(0x76141a, 0x8f6a2c, 0xbd8a28, [hair(), eyes("glow")], BLACK_HAIR);

/** White metal with arms and blades of green jade */
function jadeMech(scale: number): Sculpture {
  const [shell, dark, jade, light] = [metal(0xb4bccc, { metalness: 0.5 }), metal(0x3c434f), smooth(0x27d85a, { emissive: 0x18c848, emissiveIntensity: 0.55, roughness: 0.15, opacity: 0.86 }), glowing(0x4aff84, 1.7)];
  const blade = (length: number, width: number) => plate([[0, 0], [width, length * 0.3], [width * 0.7, length * 0.8], [0, length], [width * 0.2, length * 0.5]], 0.05);
  return new Sculpture({
    height: 2.5,
    limbs: [
      { motion: floating(0, 0.015), shapes: [[shell, plate([[-0.36, 0.36], [0.36, 0.36], [0.44, 0.06], [0.22, -0.4], [-0.22, -0.4], [-0.44, 0.06]], 0.42, 0.08).translate(0, 1.66, 0), box(0.42, 0.24, 0.36).translate(0, 1.04, 0)], [dark, rod(0.15, 0.17, 0.34, 9).translate(0, 1.2, 0), ring(0.17, 0.045).translate(0, 1.7, 0.3)], [light, rod(0.12, 0.12, 0.08, 14).rotateX(Math.PI / 2).translate(0, 1.7, 0.3), ring(0.06, 0.014).translate(0, 1.7, 0.36)], [jade, ...both((side) => blade(0.5, 0.14 * side).rotateZ(-side * 0.7).translate(side * 0.2, 1.98, -0.18))]] },
      { at: [0, 2.1, 0.06], motion: nodding(0.15), shapes: [[shell, plate([[-0.15, 0], [0.15, 0], [0.19, 0.18], [0.09, 0.36], [-0.09, 0.36], [-0.19, 0.18]], 0.24, 0.04)], [dark, box(0.26, 0.07, 0.05).translate(0, 0.18, 0.17)], [light, box(0.2, 0.03, 0.06).translate(0, 0.18, 0.18)]] },
      ...both((side): Limb => ({
        at: [side * 0.62, 1.86, 0], motion: striking(side, 1.3),
        shapes: [
          [shell, plate([[-0.22, -0.2], [0.24, -0.26], [0.34, 0.06], [0.08, 0.3], [-0.2, 0.2]], 0.4, 0.06).scale(side, 1, 1), box(0.24, 0.5, 0.26).translate(side * 0.3, -0.92, 0.1), ...[-1, 0, 1].map((finger) => box(0.06, 0.2, 0.09).translate(side * 0.3 + finger * 0.08, -1.26, 0.12))],
          [dark, rod(0.08, 0.1, 0.4, 7).rotateZ(side * 0.4).translate(side * 0.2, -0.42, 0.04), ball(0.11, 1).translate(side * 0.28, -0.62, 0.06)],
          [jade, tube([[side * 0.12, -0.2, 0.06], [side * 0.3, -0.42, 0.12], [side * 0.3, -0.7, 0.16]], [0.13, 0.15, 0.08], 7), blade(0.8, 0.22 * side).rotateZ(Math.PI + side * 0.08).translate(side * 0.62, -0.5, 0.06), ...[0, 1].map((index) => blade(0.44, 0.13 * side).rotateZ(-side * (0.5 + index * 0.55)).translate(side * (0.2 + index * 0.12), 0.18 - index * 0.1, -0.08))],
        ],
      })),
      ...both((side): Limb => ({ at: [side * 0.25, 0.96, 0], motion: stepping(side > 0 ? 0 : 1, 0.45), shapes: [[shell, box(0.26, 0.34, 0.32).rotateX(0.2).translate(side * 0.05, -0.18, 0.04), box(0.22, 0.44, 0.24).translate(side * 0.08, -0.66, -0.02), box(0.26, 0.1, 0.46).translate(side * 0.08, -0.9, 0.08)], [dark, ball(0.1, 1).translate(side * 0.07, -0.42, 0.06)], [jade, plate([[-0.08, 0.12], [0.08, 0.12], [0.05, -0.2], [-0.05, -0.2]], 0.05).translate(side * 0.06, -0.2, 0.24)]] })),
    ],
  }, scale);
}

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

/** One long arm that comes out of the ground */
const tentacle = (skinColor: number, light: number) => (scale: number): Sculpture => {
  const [skin, dark, glow] = [rough(skinColor), rough(0x2a2420), glowing(light, 1.5)];
  const part = (length: number, bottom: number, end: number, seed: number, limbs: Limb[]): Limb => ({
    at: [0, seed === 0 ? 0 : length, 0], motion: all(waving("x", 0.16, 1.1, seed), waving("z", 0.13, 0.8, seed * 1.4), (joint, { strike }) => void (joint.rotation.x += strike * 0.5)),
    shapes: [[skin, rod(bottom, end, length * 1.06, 8).translate(0, length / 2, 0)], [glow, ...[0.25, 0.6].map((height, index) => ball(0.045, 1).translate((index - 0.5) * bottom, length * height, bottom * 0.86))], [dark, ...[0.3, 0.7].map((height, index) => cone(0.04, 0.2, 4).rotateX(-1).translate((index - 0.5) * 0.12, length * height, -bottom * 0.95))]], limbs,
  });
  const claw: Limb = { at: [0, 0.6, 0], motion: nodding(0.5), shapes: [[dark, ...around(3, (angle) => tube([[0, 0, 0.06], [0, 0.2, 0.2], [0, 0.44, 0.12]], [0.07, 0.055, 0.005], 5).rotateY(angle))]] };
  return new Sculpture({ height: 2.4, limbs: [{ shapes: [[dark, ...around(8, (angle, index) => boulder(0.34, 0.2, 0.26, 510 + index).translate(0, 0.05, 0.4).rotateY(angle))]] }, part(0.6, 0.3, 0.24, 0, [part(0.6, 0.24, 0.18, 1, [part(0.6, 0.18, 0.12, 2, [claw])])])] }, scale);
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

/** How the Dragonvoid shines in the shape of each of the dragons */
const DRAGONS: Record<string, number> = { jormag: 0x5ab8ff, primordus: 0xff7a24, kralkatorrik: 0xb45cff, mordremoth: 0x6be03a, zhaitan: 0xa8d84a, "soo-won": 0x3ce0d8 };

/** How far the dragons are behind the edge of the platform, for a scale of 1 */
const BEHIND = 1;
const WHITE = new Color(0xffffff);

/** The head and the claws of a dragon that looks over the edge of the platform */
export class DragonHead extends Sculpture {
  private readonly surfaces: [surface: MeshStandardMaterial, part: number, white: number][];

  constructor(scale: number) {
    const [skin, light, horn] = [cracked(DRAGONS.jormag, 0x12131f, 3), glowing(DRAGONS.jormag, 2), rough(0x20202e)];
    const spine = [[0, -1.6, -1.1], [0, -0.4, -1], [0, 0.6, -0.5], [0, 1.4, 0]] as [number, number, number][];
    super({
      height: 2.6,
      motion: (part, { time, pose }) => {
        const isUp = pose.state && pose.state.name !== "gone";
        const progress = Math.min(1, (pose.state?.since ?? 0) / 1.6);
        part.position.y = (isUp ? progress - 1 : -progress) * 4 + Math.sin(time * 0.8) * 0.05;
        part.visible = part.position.y > -3.95;
      },
      limbs: [{ at: [0, 0, -BEHIND], shapes: [], limbs: [
        { motion: waving("z", 0.05, 0.7), shapes: [[skin, tube(spine, [0.75, 0.66, 0.5, 0.36], 9)], [horn, ...[0, 1, 2, 3].map((index) => tube([[0, -0.1 + index * 0.42, -1.2 + index * 0.24], [0, 0.3 + index * 0.42, -1.6 + index * 0.24], [0, 0.6 + index * 0.4, -1.66 + index * 0.26]], [0.16, 0.1, 0.006], 5))]] },
        {
          at: [0, 1.5, 0.1], motion: nodding(0.4),
          shapes: [
            [skin, plate([[-0.34, -0.36], [0.34, -0.36], [0.4, 0.04], [0.2, 0.66], [0.1, 1.06], [-0.1, 1.06], [-0.2, 0.66], [-0.4, 0.04]], 0.26, 0.08).rotateX(Math.PI / 2 + 0.24), plate([[-0.24, -0.2], [0.24, -0.2], [0.12, 0.84], [-0.12, 0.84]], 0.1, 0.04).rotateX(Math.PI / 2 + 0.6).translate(0, -0.26, 0)],
            [horn, ...both((side) => join(tube([[side * 0.24, 0.16, -0.2], [side * 0.62, 0.52, -0.46], [side * 0.86, 1, -0.3], [side * 0.7, 1.4, 0.02]], [0.15, 0.13, 0.08, 0.006], 6), tube([[side * 0.32, 0.02, -0.16], [side * 0.8, 0.1, -0.4], [side * 1.1, 0.44, -0.3]], [0.12, 0.09, 0.006], 6), tube([[side * 0.1, 0.22, -0.2], [side * 0.22, 0.7, -0.5], [side * 0.16, 1.1, -0.42]], [0.1, 0.08, 0.006], 5))), ...both((side) => join(...[0.3, 0.5, 0.7, 0.9].map((z) => cone(0.036, 0.24, 4).rotateX(Math.PI).translate(side * (0.3 - z * 0.2), -0.22 - z * 0.2, z))))],
            [light, ...both((side) => ball(0.085, 1).scale(1.3, 0.8, 1).translate(side * 0.26, 0.14, 0.34)), ball(0.2, 2).scale(1, 0.5, 1.8).translate(0, -0.26, 0.2)],
          ],
        },
        ...both((side): Limb => ({ at: [side * 1.25, -0.1, 0.1], motion: (part, { time, strike }) => void (part.rotation.x = Math.sin(time * 0.9 + side) * 0.05 - strike * 0.7), shapes: [[skin, tube([[side * -0.5, -0.9, -0.6], [side * 0.06, 0.16, -0.2], [0, 0.14, 0.44], [side * -0.04, -0.2, 0.72]], [0.36, 0.28, 0.2, 0.22], 8)], [horn, ...[-0.5, -0.17, 0.17, 0.5].map((angle) => tube([[0, 0, 0], [0, 0.1, 0.3], [0, -0.2, 0.56]], [0.1, 0.085, 0.008], 5).rotateY(angle).translate(side * -0.04, -0.22, 0.8))], [light, box(0.05, 0.4, 0.06).rotateX(1.4).translate(side * 0.02, 0.34, 0.1)]] })),
      ] }],
    }, scale);
    this.surfaces = [[skin, 0.6, 0], [light, 0.85, 0.35]];
  }

  override update(...[pose, elapsed]: Parameters<Sculpture["update"]>): void {
    const color = new Color(DRAGONS[pose.state?.name ?? ""] ?? DRAGONS.jormag);
    if (pose.state?.name !== "gone") for (const [surface, part, white] of this.surfaces) surface.emissive.copy(color).lerp(WHITE, white).multiplyScalar(part);
    super.update(pose, elapsed);
  }
}

const VOID_GREEN = 0x5affa0;
const VOID_PURPLE = 0xb46cff;
const VOID_BLUE = 0x58a8ff;
const timeCaster: Costume = { ...PEERLESS, colors: { body: 0x16141d, joints: 0x0c0a12, armor: 0x2b2638, cloth: 0x14121b, accent: 0x3a3350, glow: VOID_BLUE } };

export const STRIKES_CANTHA: LookTable = [
  [[24033, 23826], { costume: MAI_TRIN, weapons: ["Sword", "Pistol"], scale: 1.2 }],
  [[24768, 25247], { costume: SCARLET, scale: 3.2 }],
  [[24431, 23656, 24396, 25262], { costume: SCARLET, scale: 1.5, opacity: 0.8 }],
  [[24404], { costume: SCARLET, scale: 1.1, opacity: 0.6 }],
  [[23957, 24634], { costume: ANKKA, weapons: ["Staff", ""], scale: 0.95 }],
  [[24258, 24158, 24969], { costume: voidArmor(VOID_PURPLE), scale: 1.2, opacity: 0.7 }],
  [[23839], { build: tentacle(0x4a4a34, 0xa8d84a), scale: 1.5 }],
  [[24485, 24266], { costume: MINISTER_LI, weapons: ["Sword", ""], scale: 1.7 }],
  [[24254, 25280], { costume: MINDBLADE, weapons: ["Sword", "Sword"], scale: 2.3 }],
  [[24261, 25236], { costume: ENFORCER, weapons: ["Greatsword", ""], scale: 2.3 }],
  [[23618, 25242], { costume: RITUALIST, weapons: ["Staff", ""], scale: 2.3 }],
  [[23612, 25259], { costume: SNIPER, weapons: ["Rifle", ""], scale: 2.3 }],
  [[24660, 25271], { build: jadeMech, scale: 2.2 }],
  [[23793], { kind: "ghost", ...colors(0x1c4a3a, 0x0d231c, 0x5affa0), scale: 2 }],
  /* The enemies of the void */
  [[24375], { build: voidHeap(VOID_PURPLE), scale: 1.8 }],
  [[23956], { build: voidHeap(VOID_GREEN), scale: 3.2 }],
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
