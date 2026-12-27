/* Nikare and Kenut after docs/bosses/real_pics/twin_lagos.png. The largos wear golden armor, and the fins of a manta ray spread from their shoulders like wings. */
import { pair, type Part } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { curved, mirrored, type Point } from "./bones.ts";

type Spot = [x: number, y: number];

/** The upper edge of a fin from the shoulder to its claw */
const ARM: Spot[] = [[0.05, 1.44], [0.24, 1.8], [0.48, 2.1], [0.74, 2.24], [0.98, 2.14], [1.14, 1.92]];
/** From the claw down to the hip, with pointed tails */
const HEM: Spot[] = [[1.1, 1.84], [1.02, 1.62], [0.95, 1.36], [0.96, 1.08], [1.08, 0.62], [0.9, 0.86], [0.84, 0.7], [0.82, 0.3], [0.68, 0.68], [0.6, 0.6], [0.52, 0.22], [0.42, 0.64], [0.36, 0.66], [0.27, 0.44], [0.22, 0.84], [0.08, 1.02]];
const RAYS = 10;
const DASHES = 8;

/** Spots at the tails */
const DOTS: [x: number, y: number, size: number][] = [[0.93, 1, 0.016], [0.98, 0.86, 0.013], [0.86, 1.06, 0.018], [0.8, 0.84, 0.015], [0.79, 0.66, 0.017], [0.8, 0.54, 0.011], [0.7, 0.86, 0.02], [0.6, 0.8, 0.015], [0.53, 0.62, 0.017], [0.52, 0.47, 0.012], [0.43, 0.8, 0.02], [0.33, 0.78, 0.016], [0.29, 0.62, 0.013], [0.2, 0.98, 0.018]];

/** Turned back a bit, and bent around the body */
const spread = (part: ReturnType<typeof join>, side: number) => part.scale(1.14, 0.96, 1).translate(0, 0.06, 0).rotateX(0.06).rotateY(side * 0.36).translate(0, 0, -0.15);

const fins = () => join(...both((side) => spread(plate([...ARM, ...HEM].map(([x, y]) => [x * side, y]), 0.004, 0.002), side)));

/* a thick upper edge that ends in a large curled claw */
const ridges = () => join(...both((side) => spread(join(
  tube(mirrored(ARM.map(([x, y]): Point => [x, y, 0]), side), [0.05, 0.07, 0.072, 0.066, 0.058, 0.048], 8),
  curved(mirrored([[1.12, 1.96, 0], [1.27, 1.8, 0.03], [1.27, 1.6, 0.08], [1.15, 1.5, 0.12]], side), 0.052, 7),
  curved(mirrored([[0.74, 2.24, 0], [0.82, 2.33, 0.01], [0.92, 2.34, 0.03], [1.0, 2.28, 0.05]], side), 0.03, 6),
), side)));

/** Rows of shining dashes from the upper edge down to the tails. They get smaller to their lower end. One of three bands of them, from the top. */
const dashes = (band: number) => () => join(...both((side) => spread(join(...Array.from({ length: RAYS }, (_, ray) => {
  const part = (ray + 0.7) / RAYS;
  const top: Spot = [0.1 + part * 0.86, 1.47 + Math.sin(part * 2.1) * 0.66];
  const low: Spot = [0.14 + part * 0.8, 0.98 - Math.sin(part * 9) * 0.12 - part * 0.1];
  return join(...Array.from({ length: DASHES }, (_, index) => index).filter((index) => bandOf(index) === band).map((index) => {
    const down = (index + 0.5) / DASHES;
    const [length, width] = [((top[1] - low[1]) / DASHES) * 0.92 * (1 - down * 0.2), 0.026 * (1 - down * 0.45) * (0.75 + part * 0.4)];
    const bend = Math.sin(down * Math.PI) * 0.035 * (1 - part * 0.4);
    return ball(1, 1).scale(width, length, 0.012).translate(side * (top[0] + (low[0] - top[0]) * down - bend), top[1] + (low[1] - top[1]) * down, 0);
  }));
}), ...(band === 2 ? DOTS.map(([x, y, size]) => ball(1, 1).scale(size, size * 1.2, 0.011).translate(side * x, y, 0)) : [])), side)));
const bandOf = (index: number) => (index < 3 ? 0 : index < 5 ? 1 : 2);

/** Their light fades from the upper edge to the tails into another color. */
const wings = (...shades: [top: number, middle: number, bottom: number]): Part[] => [
  { bone: "spine003", finish: "cloth", build: () => join(fins(), ridges()) },
  ...shades.map((tint, band): Part => ({ bone: "spine003", finish: "glow", tint, shine: [0.55, 0.6, 0.5][band], build: dashes(band) })),
];

/** Scales over each other, like on the belly of a snake */
const ribs = (from: number, to: number, count: number, width: number, depth: number) => Array.from({ length: count }, (_, index) => {
  const part = index / (count - 1);
  return plate([[-width * (0.62 + part * 0.38), 0.022], [0, -0.012], [width * (0.62 + part * 0.38), 0.022], [width * 0.5, 0.05], [0, 0.028], [-width * 0.5, 0.05]], 0.012).translate(0, from + (to - from) * part, depth + part * 0.02);
});
const armGuards = () => pair("forearm", "armor", () => join(
  rod(0.062, 0.043, 0.23, 9).rotateZ(-Math.PI / 2).translate(0.61, 1.46, -0.02), ...[0.53, 0.6, 0.67].map((x) => ring(0.055 - (x - 0.53) * 0.08, 0.01).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)),
  plate([[-0.1, 0], [0.1, 0], [-0.02, 0.05], [-0.16, 0.12]], 0.012).translate(0.6, 1.5, -0.02),
));
const boots = (height: number) => [
  ...pair("shin", "armor", () => join(rod(0.05, 0.072, height, 9).translate(0.098, 0.12 + height / 2, -0.005), ...[0.2, 0.32, 0.44].map((part) => ring(0.052 + part * 0.03, 0.01).rotateX(Math.PI / 2).translate(0.098, 0.12 + height * part, -0.005)), plate([[-0.05, -0.08], [0.05, -0.08], [0.062, 0.03], [0, 0.13], [-0.062, 0.03]], 0.03).rotateX(-0.12).translate(0.098, 0.12 + height, 0.055))),
  ...pair("foot", "armor", () => join(box(0.085, 0.05, 0.2).translate(0.098, 0.045, 0.045), cone(0.035, 0.1, 5).rotateX(Math.PI / 2 - 0.3).translate(0.098, 0.05, 0.17))),
];

/** In full armor, with a crest on his helmet and shoulders like shells */
export const NIKARE: Costume = {
  colors: { body: 0x453418, joints: 0x1d1a14, armor: 0x8d6c30, cloth: 0x070b1a, accent: 0xb4d0dc, glow: 0x0a52f0, shine: 1.05 },
  proportions: { spine003: 1.08 },
  slim: 0.01,
  parts: [
    ...wings(0x30d8f0, 0x1c6cf0, 0x5424c8),
    /* a golden mask with a long nose guard, pale hair that falls back, and fins at the ears */
    { bone: "head", finish: "armor", build: () => join(
      plate([[-0.085, 0.09], [0, 0.11], [0.085, 0.09], [0.09, 0.01], [0.05, -0.07], [0.018, -0.14], [-0.018, -0.14], [-0.05, -0.07], [-0.09, 0.01]], 0.03, 0.012).translate(0, 1.69, 0.122),
      plate([[-0.012, 0.09], [0.012, 0.09], [0.018, -0.02], [0, -0.11], [-0.018, -0.02]], 0.014).translate(0, 1.69, 0.148),
    ) },
    { bone: "head", finish: "accent", build: () => join(
      bowl(0.15, Math.PI * 0.55).rotateX(-0.34).scale(0.97, 1.08, 1.08).translate(0, 1.695, -0.012),
      ...[-0.1, -0.05, 0, 0.05, 0.1].map((x, index) => tube([[x * 0.7, 1.83, 0.03], [x * 1.3, 1.74, -0.12], [x * 1.5, 1.55, -0.17], [x * 1.7, 1.36 - (index % 2) * 0.04, -0.16]], [0.045, 0.055, 0.04, 0.005], 6)),
      ...both((side) => tube([[side * 0.1, 1.8, 0.07], [side * 0.14, 1.68, 0.06], [side * 0.15, 1.56, 0.07], [side * 0.14, 1.46, 0.09]], [0.035, 0.032, 0.024, 0.004], 5)),
    ) },
    { bone: "head", finish: "cloth", build: () => join(...both((side) => plate([[side * 0.12, 0.02], [side * 0.2, 0.12], [side * 0.24, 0.2], [side * 0.17, 0.04], [side * 0.13, -0.04]], 0.01).translate(0, 1.7, -0.01))) },
    { bone: "head", finish: "glow", build: () => join(...both((side) => box(0.045, 0.015, 0.02).rotateZ(side * 0.25).translate(side * 0.045, 1.707, 0.152))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.165, 1.08], [0.19, 1.22], [0.23, 1.36], [0.19, 1.46], [0.11, 1.51]], 14).scale(1, 1, 0.86), ...ribs(1.12, 1.4, 5, 0.14, 0.172), turned([[0.09, 1.47], [0.12, 1.55], [0.1, 1.59]], 12), ...both((side) => tube([[side * 0.02, 1.36, 0.205], [side * 0.08, 1.42, 0.19], [side * 0.13, 1.37, 0.18], [side * 0.08, 1.32, 0.2]], [0.012, 0.016, 0.012, 0.006], 5))) },
    ...pair("upper_arm", "armor", () => join(...[0, 1, 2, 3].map((index) => bowl(0.15 - index * 0.016, Math.PI * 0.5).scale(1, 0.62, 1).rotateZ(-0.55 - index * 0.16).translate(0.2 + index * 0.05, 1.5 - index * 0.022, -0.01)), curved([[0.24, 1.58, -0.02], [0.32, 1.72, -0.05], [0.32, 1.84, -0.08]], 0.03, 5))),
    ...armGuards(), ...boots(0.44),
    ...pair("shin", "armor", () => rod(0.068, 0.096, 0.42, 10).translate(0.098, 0.34, -0.005)),
    ...pair("thigh", "armor", () => join(rod(0.092, 0.122, 0.44, 10).translate(0.098, 0.76, 0), ...[0, 1, 2].map((row) => plate([[-0.085, 0.05], [0.085, 0.05], [0.095, -0.05], [0, -0.13], [-0.095, -0.05]], 0.02).rotateX(-0.08).translate(0.1, 0.86 - row * 0.13, 0.11)))),
    { bone: "hips", finish: "armor", build: () => join(ring(0.165, 0.028).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).translate(0, 1.01, 0.01), ...around(9, (angle) => plate([[-0.055, 0], [0.055, 0], [0.066, -0.14], [0, -0.25], [-0.066, -0.14]], 0.014).rotateX(-0.2).translate(0, 1, 0.155).rotateY(angle))) },
    /* strips of pale cloth between the legs */
    { bone: "hips", finish: "accent", build: () => join(...[-0.09, -0.03, 0.03, 0.09].flatMap((x) => [plate([[x - 0.024, 0], [x + 0.024, 0], [x * 1.3 + 0.03, -0.56], [x * 1.3, -0.62], [x * 1.3 - 0.03, -0.56]], 0.008).rotateX(-0.05).translate(0, 0.98, 0.15), plate([[x - 0.024, 0], [x + 0.024, 0], [x * 1.3 + 0.03, -0.56], [x * 1.3 - 0.03, -0.56]], 0.008).rotateX(0.05).translate(0, 0.98, -0.15)])) },
  ],
};

/** Slender, with long white hair and a mask in front of her mouth */
export const KENUT: Costume = {
  colors: { body: 0x9fc4bf, joints: 0x27303a, armor: 0xb8893a, cloth: 0x070b14, accent: 0xaed8d2, glow: 0x06c884, shine: 0.85 },
  proportions: { spine003: 0.95 },
  slim: 0.02,
  parts: [
    ...wings(0x60f090, 0x18c8a0, 0x14609c),
    { bone: "head", finish: "accent", build: () => join(
      bowl(0.146, Math.PI * 0.55).rotateX(-0.3).scale(0.96, 1.06, 1.06).translate(0, 1.69, -0.012),
      ...[-0.09, -0.045, 0, 0.045, 0.09].map((x, index) => tube([[x, 1.76, -0.08], [x * 1.3, 1.6, -0.17], [x * 1.6, 1.4, -0.2 - (index % 2) * 0.02], [x * 1.9 + 0.01, 1.2, -0.18]], [0.05, 0.048, 0.034, 0.005], 6)),
      ...both((side) => tube([[side * 0.12, 1.76, 0.05], [side * 0.15, 1.6, 0.08], [side * 0.13, 1.42, 0.12], [side * 0.15, 1.28, 0.13]], [0.028, 0.03, 0.022, 0.004], 5)),
    ) },
    { bone: "head", finish: "cloth", build: () => join(plate([[-0.07, 0.03], [0, 0.05], [0.07, 0.03], [0.05, -0.05], [0, -0.09], [-0.05, -0.05]], 0.03).translate(0, 1.63, 0.11), ...both((side) => ball(0.017, 1).scale(1.3, 0.7, 0.6).translate(side * 0.045, 1.71, 0.125))) },
    { bone: "spine003", finish: "armor", build: () => join(turned([[0.19, 0.98], [0.162, 1.08], [0.168, 1.18], [0.2, 1.31], [0.15, 1.42]], 16).scale(1, 1, 0.86), ...ribs(1.0, 1.24, 6, 0.09, 0.168), ...both((side) => ball(0.082, 2).scale(1, 0.95, 0.78).translate(side * 0.076, 1.33, 0.125)), turned([[0.066, 1.49], [0.08, 1.52], [0.07, 1.55]], 12)) },
    ...pair("upper_arm", "armor", () => join(...[0, 1, 2].map((index) => plate([[0, -0.06], [0.1, -0.03], [0.15, 0.04], [0.04, 0.065]], 0.016).rotateX(-0.75).translate(0.18 + index * 0.05, 1.5 - index * 0.018, -0.02)), ...[0.4, 0.45].map((x) => ring(0.05, 0.01).rotateY(Math.PI / 2).translate(x, 1.46, -0.01)))),
    { bone: "head", finish: "armor", build: () => join(...both((side) => ring(0.03, 0.007).scale(1.2, 0.85, 1).translate(side * 0.045, 1.71, 0.126))) },
    ...armGuards(), ...boots(0.46),
    ...pair("shin", "armor", () => join(rod(0.062, 0.088, 0.44, 10).translate(0.098, 0.34, -0.005), plate([[-0.055, -0.06], [0.055, -0.06], [0.07, 0.05], [0, 0.17], [-0.07, 0.05]], 0.02).rotateX(-0.1).translate(0.098, 0.56, 0.082))),
    /* dark scales at the hips and thighs */
    { bone: "hips", finish: "cloth", build: () => turned([[0.128, 1.1], [0.162, 1], [0.17, 0.92], [0.1, 0.84]], 14).scale(1, 1, 0.92) },
    { bone: "hips", finish: "armor", build: () => join(ring(0.158, 0.018).scale(1, 0.84, 1.2).rotateX(Math.PI / 2).translate(0, 1.02, 0.01), ...both((side) => plate([[side * 0.02, 0], [side * 0.14, 0.02], [side * 0.19, -0.1], [side * 0.16, -0.2], [side * 0.09, -0.1]], 0.014).rotateY(side * 0.3).translate(0, 1.01, 0.135))) },
    { bone: "hips", finish: "cloth", build: () => join(plate([[-0.06, 0], [0.06, 0], [0.075, -0.4], [0, -0.78], [-0.075, -0.4]], 0.01).rotateX(0.07).translate(0, 0.98, -0.16), plate([[-0.045, 0], [0.045, 0], [0, -0.3]], 0.01).translate(0, 0.98, 0.155)) },
    ...pair("thigh", "cloth", () => rod(0.076, 0.09, 0.16, 10).translate(0.098, 0.8, 0)),
  ],
};
