/*
 * Dhuum after docs/bosses/real_pics/dhuum.png: black steel full of thorns, a helm with two tall curved horns, green light in his eyes
 * and as a vortex in his chest, chains across it, and green wisps that hang from him like torn cloth.
 * Places are those of the rest pose of the figure. His scythe is the "Soulscythe" of the weapons.
 */
import { pair } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";

type Place = [x: number, y: number, z: number];

const thorn = (points: Place[], radius: number, sides = 5) => tube(points, [radius, radius * 0.8, radius * 0.45, 0.002], sides);

/** Links along a line, each turned against the one before it */
function chain(points: Place[], links: number, size = 0.028) {
  return join(...Array.from({ length: links }, (_, index) => {
    const part = (index / (links - 1)) * (points.length - 1);
    const at = Math.min(points.length - 2, Math.floor(part));
    const [from, to, rest] = [points[at], points[at + 1], part - at];
    const lean = Math.atan2(to[1] - from[1], to[0] - from[0]);
    return ring(size, size * 0.3).scale(1.35, 0.85, 1).rotateX(index % 2 ? 1.25 : 0).rotateZ(lean)
      .translate(from[0] + (to[0] - from[0]) * rest, from[1] + (to[1] - from[1]) * rest, from[2] + (to[2] - from[2]) * rest);
  }));
}

/** A torn strip that hangs down and waves to the side */
const wisp = (x: number, y: number, z: number, length: number, width: number, drift: number) =>
  plate([[-width / 2, 0], [width / 2, 0], [width * 0.7 + drift * 0.4, -length * 0.4], [width * 0.15 + drift * 0.5, -length * 0.62], [drift + width * 0.2, -length], [drift * 0.5 - width * 0.3, -length * 0.66], [drift * 0.2 - width * 0.65, -length * 0.8], [-width * 0.55, -length * 0.35]], 0.004).translate(x, y, z);

const helm = () => join(
  turned([[0.12, 1.57], [0.142, 1.68], [0.12, 1.79], [0.06, 1.86], [0.01, 1.9]], 10),
  /* the two tall horns */
  ...both((side) => [
    thorn([[side * 0.09, 1.76, 0.02], [side * 0.21, 1.86, 0.02], [side * 0.23, 2.02, 0.03], [side * 0.13, 2.22, 0.05]], 0.055, 6),
    thorn([[side * 0.1, 1.7, -0.03], [side * 0.22, 1.73, -0.05], [side * 0.29, 1.81, -0.07], [side * 0.3, 1.93, -0.09]], 0.038),
    thorn([[side * 0.1, 1.64, 0.04], [side * 0.17, 1.62, 0.07], [side * 0.21, 1.66, 0.08], [side * 0.23, 1.73, 0.08]], 0.022),
  ]).flat(),
  thorn([[0, 1.83, 0.08], [0, 1.92, 0.09], [0, 2.0, 0.08], [0, 2.09, 0.05]], 0.028),
  ...both((side) => cone(0.018, 0.15, 4).rotateZ(-side * 0.35).translate(side * 0.055, 1.9, 0.06)),
  /* the beak of the visor */
  plate([[-0.045, 0.03], [0.045, 0.03], [0.012, -0.13], [0, -0.19], [-0.012, -0.13]], 0.025).rotateX(0.1).translate(0, 1.61, 0.135),
);

const eyes = () => join(
  ...both((side) => plate([[side * 0.014, -0.018], [side * 0.1, 0.035], [side * 0.085, -0.008], [side * 0.04, -0.028]], 0.014).translate(0, 1.695, 0.142)),
  plate([[-0.012, 0.05], [0.012, 0.05], [0, -0.04]], 0.01).translate(0, 1.72, 0.145),
  ...both((side) => tube([[side * 0.035, 1.64, 0.14], [side * 0.075, 1.6, 0.125]], [0.008, 0.002], 4)),
);

/** The vortex in his chest: arms of light around a bright middle */
const vortex = () => join(
  ball(0.042, 2).scale(1, 1, 0.45).translate(0, 1.33, 0.19),
  ...around(5, (angle) => tube(
    [0.2, 1.2, 2.2, 3.1].map((turn, index): Place => {
      const radius = 0.03 + index * 0.028;
      return [Math.cos(angle + turn) * radius, 1.33 + Math.sin(angle + turn) * radius, 0.198 - index * 0.006];
    }),
    [0.016, 0.012, 0.007, 0.001],
    4,
  )),
);

/** Ribs of steel that close over the vortex from above and below */
const cuirass = () => join(
  turned([[0.16, 1.08], [0.18, 1.2], [0.215, 1.36], [0.215, 1.44], [0.13, 1.52]], 12).scale(1, 1, 0.82),
  ...both((side) => [
    thorn([[side * 0.02, 1.47, 0.18], [side * 0.11, 1.46, 0.19], [side * 0.16, 1.37, 0.18], [side * 0.13, 1.28, 0.18]], 0.036),
    thorn([[side * 0.2, 1.34, 0.11], [side * 0.14, 1.23, 0.17], [side * 0.07, 1.2, 0.2], [side * 0.02, 1.25, 0.21]], 0.03),
    thorn([[side * 0.16, 1.22, 0.1], [side * 0.11, 1.12, 0.15], [side * 0.05, 1.08, 0.17], [side * 0.01, 1.1, 0.18]], 0.024),
    thorn([[side * 0.1, 1.48, 0.12], [side * 0.16, 1.55, 0.13], [side * 0.17, 1.63, 0.1], [side * 0.14, 1.72, 0.06]], 0.028),
  ]).flat(),
  ...[0, 1, 2].map((row) => cone(0.045, 0.3, 4).rotateX(-0.9 - row * 0.3).translate(0, 1.54 - row * 0.13, -0.23)),
);

const chains = () => join(
  chain([[-0.27, 1.56, 0.1], [-0.12, 1.45, 0.22], [0.04, 1.3, 0.25], [0.2, 1.17, 0.17]], 19),
  chain([[0.25, 1.5, 0.14], [0.11, 1.39, 0.23], [-0.06, 1.22, 0.23], [-0.19, 1.14, 0.15]], 17, 0.024),
  chain([[0.015, 1.02, 0.23], [0.01, 0.62, 0.25]], 11, 0.022),
  ring(0.045, 0.012).translate(0.008, 0.57, 0.25),
);

/** Layers of steel plates on the shoulder, with thorns that point up and out. For the left one. */
const pauldron = () => join(
  bowl(0.17).scale(1.25, 0.95, 1.2).rotateZ(-0.4).translate(0.28, 1.48, -0.01),
  bowl(0.13).scale(1.2, 0.8, 1.15).rotateZ(-0.75).translate(0.4, 1.47, -0.01),
  thorn([[0.24, 1.59, -0.02], [0.33, 1.7, -0.03], [0.36, 1.8, -0.03], [0.34, 1.92, -0.03]], 0.05, 6),
  thorn([[0.34, 1.56, 0.02], [0.46, 1.64, 0.02], [0.53, 1.71, 0.02], [0.56, 1.8, 0.02]], 0.04),
  thorn([[0.4, 1.49, 0.07], [0.51, 1.5, 0.1], [0.59, 1.54, 0.11], [0.65, 1.61, 0.11]], 0.032),
  thorn([[0.2, 1.57, 0.08], [0.24, 1.66, 0.11], [0.24, 1.73, 0.11], [0.21, 1.8, 0.09]], 0.026),
  thorn([[0.3, 1.52, -0.12], [0.38, 1.58, -0.21], [0.45, 1.63, -0.26], [0.52, 1.72, -0.27]], 0.035),
);

/** A wide gauntlet and claws, for the left arm */
const gauntlet = () => join(
  rod(0.105, 0.07, 0.24, 8).rotateZ(-Math.PI / 2).translate(0.62, 1.46, -0.02),
  ...[0, 1, 2].map((index) => thorn([[0.55 + index * 0.06, 1.54, -0.03], [0.52 + index * 0.06, 1.61, -0.05], [0.47 + index * 0.06, 1.65, -0.06], [0.4 + index * 0.06, 1.67, -0.07]], 0.024, 4)),
  thorn([[0.5, 1.4, 0.02], [0.45, 1.33, 0.03], [0.39, 1.29, 0.03], [0.32, 1.28, 0.03]], 0.028, 4),
  ball(0.06, 1).scale(1.2, 0.9, 1.1).translate(0.76, 1.46, -0.01),
);

const tasset = () => join(
  rod(0.125, 0.115, 0.36, 8).translate(0.105, 0.76, 0),
  plate([[-0.09, 0.14], [0.09, 0.14], [0.11, -0.06], [0, -0.22], [-0.07, -0.06]], 0.03).rotateY(0.45).translate(0.15, 0.84, 0.11),
  thorn([[0.19, 0.9, 0.02], [0.29, 0.86, 0.03], [0.34, 0.9, 0.03], [0.37, 0.98, 0.03]], 0.04),
);

const greave = () => join(
  rod(0.09, 0.125, 0.42, 8).translate(0.098, 0.3, -0.005),
  thorn([[0.1, 0.5, 0.08], [0.11, 0.58, 0.15], [0.12, 0.66, 0.16], [0.13, 0.74, 0.14]], 0.055, 6),
  thorn([[0.17, 0.3, 0], [0.24, 0.34, -0.02], [0.28, 0.4, -0.04], [0.29, 0.48, -0.05]], 0.035),
);

const talons = () => join(
  box(0.17, 0.11, 0.2).translate(0.098, 0.065, 0.03),
  ...[-0.06, 0, 0.06].map((x) => thorn([[0.098 + x, 0.09, 0.11], [0.098 + x * 1.4, 0.07, 0.19], [0.098 + x * 1.6, 0.04, 0.23], [0.098 + x * 1.7, 0.005, 0.25]], 0.034)),
  thorn([[0.17, 0.07, -0.02], [0.23, 0.06, -0.03], [0.26, 0.03, -0.04], [0.28, 0.005, -0.04]], 0.03, 4),
);

/** Bright edges where the light falls on the steel */
const edges = () => join(
  ...both((side) => [
    tube([[side * 0.03, 1.49, 0.21], [side * 0.13, 1.475, 0.215], [side * 0.19, 1.38, 0.2], [side * 0.15, 1.28, 0.205]], [0.008, 0.003], 4),
    tube([[side * 0.2, 1.36, 0.14], [side * 0.14, 1.25, 0.2], [side * 0.06, 1.22, 0.235]], [0.007, 0.002], 4),
  ]).flat(),
);

export const DHUUM: Costume = {
  colors: { body: 0x111a1d, joints: 0x06090a, armor: 0x3a4c50, cloth: 0x1c8a7c, accent: 0x8aa3a4, glow: 0x14e89a, shine: 0.8 },
  proportions: { spine003: 1.2, head: 0.98, handL: 1.55, handR: 1.55, footL: 1.15, footR: 1.15 },
  parts: [
    { bone: "head", finish: "armor", build: helm },
    { bone: "head", finish: "glow", build: eyes },
    { bone: "spine003", finish: "armor", build: cuirass },
    { bone: "spine003", finish: "accent", build: () => join(chains(), edges()) },
    { bone: "spine003", finish: "glow", build: vortex },
    { bone: "spine003", finish: "cloth", build: () => join(...both((side) => [wisp(side * 0.34, 1.52, -0.16, 0.5, 0.14, side * 0.16), wisp(side * 0.14, 1.5, -0.24, 0.66, 0.18, side * 0.05)]).flat()) },
    ...pair("upper_arm", "armor", () => join(pauldron(), rod(0.085, 0.078, 0.2, 8).rotateZ(-Math.PI / 2).translate(0.39, 1.46, -0.02))),
    ...pair("forearm", "armor", gauntlet),
    ...pair("forearm", "cloth", () => wisp(0.58, 1.4, -0.07, 0.34, 0.12, 0.05)),
    ...pair("thigh", "armor", tasset),
    ...pair("thigh", "cloth", () => join(wisp(0.14, 0.98, -0.2, 0.82, 0.22, 0.14), wisp(0.25, 0.92, -0.07, 0.56, 0.12, 0.13))),
    ...pair("shin", "armor", greave),
    ...pair("foot", "armor", talons),
    { bone: "hips", finish: "armor", build: () => join(
      ring(0.19, 0.045).scale(1, 0.85, 1.3).rotateX(Math.PI / 2).translate(0, 1.02, 0.01),
      plate([[-0.085, 0], [0.085, 0], [0.065, -0.2], [0.085, -0.3], [0, -0.44], [-0.085, -0.3], [-0.065, -0.2]], 0.025).rotateX(-0.08).translate(0, 1, 0.19),
      ...[-0.8, 0.8].map((angle) => plate([[-0.08, 0], [0.08, 0], [0.07, -0.22], [0, -0.34], [-0.07, -0.22]], 0.025).rotateX(-0.2).translate(0, 1, 0.2).rotateY(angle)),
    ) },
    { bone: "hips", finish: "cloth", build: () => join(
      wisp(0, 0.84, 0.17, 0.62, 0.14, 0.03),
      wisp(0, 1, -0.19, 0.88, 0.3, -0.04),
    ) },
    { bone: "hips", finish: "accent", build: () => join(ball(0.045, 0).translate(0, 0.94, 0.22), tube([[-0.06, 0.98, 0.215], [0, 0.72, 0.235], [0.06, 0.98, 0.215]], [0.008, 0.008], 4)) },
  ],
};
