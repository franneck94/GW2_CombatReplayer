/*
 * Clothes and armor for the professions. All parts are placed on the figure in its rest pose:
 * it looks along +z, its arms point to the sides, its left side is at +x.
 */
import { DoubleSide, MeshStandardMaterial, type BufferGeometry, type Texture } from "three";
import { ball, bowl, box, cone, join, mirror, plate, ring, rod, turned } from "./geometry.ts";

export type Bone = "head" | "neck" | "spine003" | "spine002" | "hips" | "upper_armL" | "upper_armR" | "forearmL" | "forearmR" | "handL" | "handR" | "shinL" | "shinR" | "thighL" | "thighR" | "footL" | "footR";
export type Finish = "armor" | "cloth" | "accent" | "glow";
export interface Part {
  bone: Bone;
  finish: Finish;
  /** A color of its own instead of that of the finish, for eyes, lips or hair */
  tint?: number;
  /** How bright a color of its own shines */
  shine?: number;
  /** A picture on its surface, together with a tint. The shape needs texture coordinates for it. */
  picture?: { map: () => Texture; roughness: number };
  build: () => BufferGeometry;
}

export interface Palette {
  body: number;
  joints: number;
  armor: number;
  cloth: number;
  accent: number;
  /** Otherwise it is the accent. */
  glow?: number;
  /** How bright the glow is. With 0 it is only one more color. */
  shine?: number;
}

/** Colors in the style of the profession, the accent is the color that the interface uses for it. */
export const PALETTES: Record<string, Palette> = {
  Guardian: { body: 0x5d6570, joints: 0x23272e, armor: 0x8f9aa8, cloth: 0x274b66, accent: 0x72c1d9 },
  Warrior: { body: 0x5a4d42, joints: 0x2a211b, armor: 0x8c7352, cloth: 0x6d2f22, accent: 0xffd166 },
  Revenant: { body: 0x4a3f42, joints: 0x211a1d, armor: 0x6f4a46, cloth: 0x53201d, accent: 0xd16e5a },
  Engineer: { body: 0x5b4732, joints: 0x2a2118, armor: 0x7c6347, cloth: 0x5c4425, accent: 0xd09c59 },
  Ranger: { body: 0x4c4a33, joints: 0x232418, armor: 0x5f5a38, cloth: 0x35502c, accent: 0x8cdc82 },
  Thief: { body: 0x40393d, joints: 0x1b181a, armor: 0x52464b, cloth: 0x3c2a33, accent: 0xc08f95 },
  Elementalist: { body: 0x6b3a34, joints: 0x2b1a18, armor: 0x9a5b3f, cloth: 0x8c2f28, accent: 0xf68a87 },
  Mesmer: { body: 0x4b365c, joints: 0x21182a, armor: 0x765391, cloth: 0x573273, accent: 0xb679d5 },
  Necromancer: { body: 0x2f3b34, joints: 0x151b18, armor: 0x414f47, cloth: 0x1f3a2c, accent: 0x52a76f },
};

/** The same on both sides, given for the left one */
export function pair(bone: "upper_arm" | "forearm" | "shin" | "thigh" | "foot", finish: Finish, build: () => BufferGeometry): Part[] {
  return [{ bone: `${bone}L`, finish, build }, { bone: `${bone}R`, finish, build: () => mirror(build()) }];
}

/** Each half hangs on one leg, so that it swings with the steps. The halves overlap a little. */
export const skirt = (length: number, width: number): Part[] =>
  pair("thigh", "cloth", () => turned([[0.158, 1.02], [0.175, 0.94], [width * 0.78, 0.94 - length * 0.5], [width, 0.94 - length]], 14, -0.16, Math.PI + 0.32).scale(1, 1, 0.94));
const belt = () => ring(0.158, 0.022).scale(1, 0.82, 1.2).rotateX(Math.PI / 2).translate(0, 1.0, 0.01);
const hood = () => join(bowl(0.158, Math.PI * 0.62).rotateX(-0.42).scale(0.92, 1.1, 1.08).translate(0, 1.655, -0.015), turned([[0.12, 1.42], [0.16, 1.47], [0.1, 1.56]], 14));

const HEAVY: Part[] = [
  ...pair("upper_arm", "armor", () => join(bowl(0.125).scale(1.15, 0.95, 1.1).rotateZ(-0.35).translate(0.235, 1.455, -0.01), bowl(0.1).scale(1.1, 0.8, 1.05).rotateZ(-0.5).translate(0.31, 1.44, -0.01))),
  ...pair("upper_arm", "accent", () => ring(0.122, 0.011).rotateX(Math.PI / 2).scale(1.16, 1, 1.1).rotateZ(-0.35).translate(0.235, 1.458, -0.01)),
  ...pair("forearm", "armor", () => rod(0.062, 0.05, 0.2, 10).rotateZ(-Math.PI / 2).translate(0.62, 1.46, -0.02)),
  ...pair("shin", "armor", () => join(rod(0.056, 0.075, 0.3, 10).translate(0.098, 0.32, -0.005), ball(0.062, 1).scale(1, 1.1, 1).translate(0.098, 0.5, 0.03))),
  { bone: "spine003", finish: "armor", build: () => join(turned([[0.165, 1.2], [0.19, 1.3], [0.18, 1.4], [0.11, 1.47]], 14).scale(1, 1, 0.78), plate([[-0.1, 1.42], [0.1, 1.42], [0.07, 1.24], [0, 1.18], [-0.07, 1.24]], 0.02).translate(0, 0, 0.145)) },
  { bone: "hips", finish: "armor", build: () => join(...[-0.5, 0, 0.5, Math.PI - 0.5, Math.PI, Math.PI + 0.5].map((angle) => plate([[-0.055, 0], [0.055, 0], [0.065, -0.2], [0, -0.27], [-0.065, -0.2]], 0.014).rotateX(-0.12).translate(0, 0.99, 0.155).rotateY(angle))) },
  { bone: "hips", finish: "cloth", build: () => plate([[-0.075, 0], [0.075, 0], [0.09, -0.52], [-0.09, -0.52]], 0.008).translate(0, 0.99, 0.165) },
  { bone: "hips", finish: "accent", build: belt },
];

const MEDIUM: Part[] = [
  ...skirt(0.5, 0.27),
  { bone: "hips", finish: "accent", build: belt },
  { bone: "spine003", finish: "cloth", build: () => turned([[0.16, 1.14], [0.19, 1.3], [0.185, 1.41], [0.1, 1.48]], 14).scale(1, 1, 0.76) },
  { bone: "spine003", finish: "armor", build: () => box(0.045, 0.5, 0.02).rotateZ(0.62).translate(0, 1.3, 0.152) },
  ...pair("upper_arm", "armor", () => bowl(0.105).scale(1.1, 0.7, 1.05).rotateZ(-0.45).translate(0.25, 1.455, -0.01)),
  ...pair("forearm", "armor", () => rod(0.054, 0.045, 0.17, 10).rotateZ(-Math.PI / 2).translate(0.61, 1.46, -0.02)),
  ...pair("shin", "armor", () => rod(0.055, 0.07, 0.3, 10).translate(0.098, 0.3, -0.005)),
];

const LIGHT: Part[] = [
  ...skirt(0.8, 0.31),
  { bone: "hips", finish: "accent", build: belt },
  { bone: "hips", finish: "accent", build: () => plate([[-0.05, 0], [0.05, 0], [0.065, -0.7], [0, -0.76], [-0.065, -0.7]], 0.006).rotateX(-0.2).translate(0, 1.0, 0.17) },
  { bone: "spine003", finish: "cloth", build: () => turned([[0.155, 1.12], [0.18, 1.3], [0.175, 1.42], [0.09, 1.49]], 14).scale(1, 1, 0.74) },
  ...pair("forearm", "cloth", () => turned([[0.05, 0], [0.065, 0.1], [0.11, 0.26]], 12).rotateZ(-Math.PI / 2).translate(0.5, 1.46, -0.02)),
  ...pair("upper_arm", "accent", () => bowl(0.09).scale(1.15, 0.5, 1).rotateZ(-0.4).translate(0.235, 1.475, -0.01)),
];

const HEADS: Record<string, Part[]> = {
  Guardian: [
    { bone: "head", finish: "armor", build: () => join(bowl(0.135, Math.PI * 0.58).scale(0.92, 1.15, 1.05).translate(0, 1.68, 0), plate([[-0.02, 0], [0.02, 0], [0.012, -0.14], [-0.012, -0.14]], 0.012).translate(0, 1.72, 0.14)) },
    { bone: "head", finish: "accent", build: () => join(plate([[0, 0], [0.05, 0.19], [0.1, 0.05]], 0.01).rotateY(Math.PI / 2).translate(0.125, 1.7, 0.02), plate([[0, 0], [0.05, 0.19], [0.1, 0.05]], 0.01).rotateY(Math.PI / 2).translate(-0.125, 1.7, 0.02)) },
  ],
  Warrior: [
    { bone: "head", finish: "armor", build: () => bowl(0.135, Math.PI * 0.6).scale(0.92, 1.12, 1.05).translate(0, 1.68, 0) },
    { bone: "head", finish: "accent", build: () => join(cone(0.032, 0.2).rotateZ(-0.7).translate(0.17, 1.79, 0), cone(0.032, 0.2).rotateZ(0.7).translate(-0.17, 1.79, 0)) },
  ],
  Revenant: [
    { bone: "head", finish: "armor", build: () => bowl(0.132, Math.PI * 0.5).scale(0.92, 1.1, 1.05).translate(0, 1.69, -0.01) },
    { bone: "head", finish: "glow", build: () => box(0.19, 0.03, 0.04).translate(0, 1.685, 0.105) },
    { bone: "head", finish: "cloth", build: () => join(...[-0.06, 0, 0.06].map((x) => cone(0.022, 0.16, 5).rotateX(-0.6).translate(x, 1.85, -0.05))) },
  ],
  Engineer: [
    { bone: "head", finish: "cloth", build: () => join(bowl(0.128, Math.PI * 0.5).scale(0.95, 1.05, 1.05).translate(0, 1.7, -0.01), ring(0.13, 0.018).rotateX(Math.PI / 2).translate(0, 1.7, -0.01)) },
    { bone: "head", finish: "glow", build: () => join(rod(0.032, 0.032, 0.03, 12).rotateX(Math.PI / 2).translate(0.045, 1.72, 0.125), rod(0.032, 0.032, 0.03, 12).rotateX(Math.PI / 2).translate(-0.045, 1.72, 0.125)) },
    { bone: "spine003", finish: "armor", build: () => join(box(0.26, 0.3, 0.12).translate(0, 1.32, -0.19), rod(0.03, 0.03, 0.24).translate(0.09, 1.5, -0.2)) },
  ],
  Ranger: [
    { bone: "head", finish: "cloth", build: hood },
    { bone: "spine003", finish: "armor", build: () => join(rod(0.05, 0.06, 0.46, 10).rotateZ(0.5).translate(0.02, 1.33, -0.18), ...[-0.02, 0.02].map((x) => cone(0.018, 0.1, 4).rotateZ(0.5).translate(-0.12 + x, 1.6, -0.18))) },
  ],
  Thief: [
    { bone: "head", finish: "cloth", build: hood },
    { bone: "head", finish: "accent", build: () => turned([[0.118, 1.53], [0.125, 1.6], [0.105, 1.63]], 14) },
  ],
  Elementalist: [
    { bone: "head", finish: "accent", build: () => join(ring(0.13, 0.012).rotateX(Math.PI / 2 - 0.15).translate(0, 1.74, 0), ...[-0.07, 0, 0.07].map((x) => cone(0.018, 0.13, 5).translate(x, 1.83, 0.09 - Math.abs(x) * 0.5))) },
    { bone: "head", finish: "cloth", build: () => bowl(0.13, Math.PI * 0.55).rotateX(-0.5).scale(0.95, 1.1, 1.1).translate(0, 1.68, -0.02) },
  ],
  Mesmer: [
    { bone: "head", finish: "cloth", build: () => join(turned([[0.02, 1.98], [0.09, 1.86], [0.125, 1.76]], 14), turned([[0.12, 1.765], [0.225, 1.745], [0.12, 1.755]], 20)) },
    { bone: "head", finish: "glow", build: () => plate([[-0.085, 0.02], [0.085, 0.02], [0.07, -0.03], [0.015, -0.015], [-0.015, -0.015], [-0.07, -0.03]], 0.008).translate(0, 1.69, 0.122) },
  ],
  Necromancer: [
    { bone: "head", finish: "cloth", build: hood },
    { bone: "head", finish: "glow", build: () => join(ball(0.014).translate(0.035, 1.685, 0.128), ball(0.014).translate(-0.035, 1.685, 0.128)) },
    { bone: "spine003", finish: "armor", build: () => join(...[-1, 1].flatMap((side) => [0, 1, 2].map((index) => cone(0.022, 0.2 - index * 0.04, 5).rotateZ(-side * (0.5 + index * 0.35)).translate(side * (0.16 + index * 0.05), 1.52 - index * 0.03, -0.04)))) },
  ],
};

const ARMOR_CLASSES: Record<string, Part[]> = {
  Guardian: HEAVY, Warrior: HEAVY, Revenant: HEAVY,
  Engineer: MEDIUM, Ranger: MEDIUM, Thief: MEDIUM,
  Elementalist: LIGHT, Mesmer: LIGHT, Necromancer: LIGHT,
};

export function outfitOf(profession: string): Part[] {
  return [...(ARMOR_CLASSES[profession] ?? MEDIUM), ...(HEADS[profession] ?? [])];
}

export function materialsOf(palette: Palette): Record<Finish, MeshStandardMaterial> {
  const glow = palette.glow ?? palette.accent;
  /* drawn once, see fade.ts */
  const sides = { side: DoubleSide, forceSinglePass: true };
  return {
    armor: new MeshStandardMaterial({ color: palette.armor, metalness: 0.55, roughness: 0.45, ...sides }),
    cloth: new MeshStandardMaterial({ color: palette.cloth, metalness: 0, roughness: 0.85, ...sides }),
    accent: new MeshStandardMaterial({ color: palette.accent, metalness: 0.4, roughness: 0.4, ...sides }),
    glow: new MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: palette.shine ?? 1.6, roughness: 0.4, ...sides }),
  };
}
