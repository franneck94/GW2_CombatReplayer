/* The djinn: they hang in the air, with a mask, spikes on the shoulders and long clothes, but without legs. */
import type { BufferGeometry } from "three";
import { pair } from "../../figure/armor.ts";
import { ball, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { both } from "../sculpture.ts";

type Panel = [angle: number, length: number, width: number];
type Curve = [points: [x: number, y: number, z: number][], radius: number];

/** Long pieces of cloth around the hips which end in a point */
const panels = (list: Panel[], lean = 0.14) => join(...list.map(([angle, length, width]) =>
  plate([[-width * 0.4, 0], [width * 0.4, 0], [width * 0.62, -length * 0.55], [width * 0.22, -length], [-width * 0.12, -length * 0.84], [-width * 0.52, -length * 0.62]], 0.01).rotateX(-lean).translate(0, 1.03, 0.14).rotateY(angle)));
/** The ornaments on them */
const linesOn = (list: Panel[], lean = 0.14) => join(...list.flatMap(([angle, length, width]) => [
  tube([[-width * 0.4, 0, 0], [-width * 0.52, -length * 0.62, 0], [width * 0.2, -length, 0], [width * 0.6, -length * 0.55, 0], [width * 0.4, 0, 0]], [0.012, 0.012, 0.014, 0.012, 0.012], 4),
  tube([[0, -0.04, 0.01], [width * 0.14, -length * 0.3, 0.01], [-width * 0.1, -length * 0.55, 0.01], [width * 0.1, -length * 0.8, 0.01]], [0.01, 0.014, 0.012, 0.004], 4),
].map((line) => line.rotateX(-lean).translate(0, 1.03, 0.145).rotateY(angle))));
const mask = () => plate([[-0.085, 0.1], [0, 0.14], [0.085, 0.1], [0.09, 0], [0.05, -0.12], [0, -0.16], [-0.05, -0.12], [-0.09, 0]], 0.03, 0.012).translate(0, 1.69, 0.112);
const eyes = () => join(...both((side) => box(0.045, 0.02, 0.02).rotateZ(side * 0.3).translate(side * 0.042, 1.705, 0.145)));
/** Given for the left side, from the thick to the thin end */
const spikes = (...curves: Curve[]) => join(...both((side) => join(...curves.map(([points, radius]) => tube(points.map(([x, y, z]) => [x * side, y, z]), [radius, radius * 0.9, radius * 0.6, 0.004], 5)))));

/* Qadim after docs/bosses/real_pics/qadim.png: black skin with cracks of lava, a golden skull with tall horns, golden thorns and four arms */

type Place = [x: number, y: number, z: number];

/** A glowing crack that runs in zigzag over the places */
const crack = (points: Place[], radius = 0.01) => tube(points.flatMap((point, index): Place[] => {
  const next = points[index + 1];
  if (!next) return [point];
  const bend = index % 2 ? 0.016 : -0.016;
  return [point, [(point[0] + next[0]) / 2 + bend, (point[1] + next[1]) / 2 - bend, (point[2] + next[2]) / 2]];
}), [radius, radius, radius * 0.5], 4);
/** A pointed thorn of metal, bent through its places */
const thorn = (points: Place[], radius: number) => tube(points, [radius, radius * 0.85, radius * 0.5, 0.003], 5);

const goldenSkull = () => join(
  plate([[-0.075, 0.1], [0, 0.13], [0.075, 0.1], [0.08, 0.02], [0.048, -0.045], [0.03, -0.105], [-0.03, -0.105], [-0.048, -0.045], [-0.08, 0.02]], 0.036, 0.012).translate(0, 1.69, 0.108),
  /* the two tall horns and the smaller ones between them */
  ...both((side) => [
    thorn([[side * 0.06, 1.76, 0.09], [side * 0.1, 1.92, 0.08], [side * 0.14, 2.1, 0.05], [side * 0.22, 2.34, 0.02]], 0.04),
    thorn([[side * 0.09, 1.84, 0.08], [side * 0.075, 2, 0.08], [side * 0.085, 2.14, 0.06], [side * 0.1, 2.24, 0.05]], 0.022),
    thorn([[side * 0.03, 1.79, 0.11], [side * 0.04, 1.9, 0.11], [side * 0.03, 1.98, 0.1], [side * 0.02, 2.05, 0.09]], 0.02),
    thorn([[side * 0.08, 1.72, 0.07], [side * 0.14, 1.74, 0.04], [side * 0.18, 1.82, 0.02], [side * 0.19, 1.9, 0]], 0.022),
  ]).flat(),
  ...[-0.028, -0.009, 0.009, 0.028].map((x) => cone(0.008, 0.04, 4).rotateX(Math.PI).translate(x, 1.585, 0.128)),
);
/** Its eyes, the hollow nose and the mouth */
const skullLight = () => join(
  ...both((side) => ball(0.02, 1).scale(1.5, 0.8, 0.7).rotateZ(side * 0.32).translate(side * 0.038, 1.702, 0.133)),
  box(0.05, 0.012, 0.012).translate(0, 1.615, 0.13),
);
const flames = () => join(
  shard(0.16, 0.42, 0.09, 4).translate(0.02, 1.94, -0.09),
  shard(0.11, 0.3, 0.07, 4).rotateZ(0.35).translate(-0.11, 1.88, -0.1),
  shard(0.09, 0.26, 0.06, 4).rotateZ(-0.3).translate(0.13, 2.02, -0.11),
);

const goldOnChest = () => join(
  /* a collar of thorns */
  ...both((side) => [
    thorn([[side * 0.03, 1.47, 0.14], [side * 0.1, 1.5, 0.15], [side * 0.14, 1.56, 0.13], [side * 0.15, 1.63, 0.1]], 0.026),
    thorn([[side * 0.08, 1.45, 0.15], [side * 0.18, 1.46, 0.14], [side * 0.22, 1.42, 0.13], [side * 0.24, 1.36, 0.12]], 0.024),
    /* the wings of the shoulders */
    thorn([[side * 0.13, 1.5, 0.02], [side * 0.32, 1.57, 0], [side * 0.48, 1.6, -0.01], [side * 0.68, 1.72, -0.03]], 0.07),
    thorn([[side * 0.16, 1.46, 0.05], [side * 0.3, 1.48, 0.06], [side * 0.42, 1.46, 0.05], [side * 0.54, 1.5, 0.03]], 0.04),
    thorn([[side * 0.3, 1.57, 0], [side * 0.36, 1.66, -0.02], [side * 0.36, 1.74, -0.04], [side * 0.32, 1.82, -0.05]], 0.028),
  ]).flat(),
  plate([[-0.035, 0], [0, 0.05], [0.035, 0], [0, -0.09]], 0.025).translate(0, 1.39, 0.17),
);
const lavaOnChest = () => join(...both((side) => [
  crack([[side * 0.03, 1.43, 0.155], [side * 0.1, 1.37, 0.165], [side * 0.16, 1.38, 0.13], [side * 0.19, 1.3, 0.1]]),
  crack([[side * 0.12, 1.26, 0.135], [side * 0.15, 1.18, 0.12], [side * 0.13, 1.1, 0.115]], 0.006),
]).flat(), crack([[0, 1.36, 0.175], [0.015, 1.27, 0.16], [-0.01, 1.18, 0.14]], 0.006));

/** Two more arms below the first ones, with bent elbows. One hand lies in front of the belly. */
const lowerArm = (side: number, wrist: Place): [skin: BufferGeometry, lava: BufferGeometry, gold: BufferGeometry] => {
  const [shoulder, elbow]: Place[] = [[side * 0.16, 1.28, -0.03], [side * 0.42, 1.08, 0]];
  const fingers = [-0.038, 0, 0.038].map((spread) => tube([wrist, [wrist[0] - side * 0.02 + spread, wrist[1] - 0.09, wrist[2] + 0.03], [wrist[0] - side * 0.035 + spread * 1.3, wrist[1] - 0.17, wrist[2] + 0.02]], [0.017, 0.012, 0.002], 4));
  return [
    join(tube([shoulder, elbow], [0.07, 0.048], 8), tube([elbow, wrist], [0.05, 0.034], 8), ball(0.034, 1).translate(...wrist), ...fingers),
    join(crack([[side * 0.2, 1.3, 0.04], [side * 0.31, 1.21, 0.045], [side * 0.4, 1.11, 0.042]]), crack([[side * 0.42, 1.1, 0.042], [(side * 0.42 + wrist[0]) / 2, (1.08 + wrist[1]) / 2 + 0.01, (wrist[2]) / 2 + 0.038]], 0.006)),
    ring(0.045, 0.012).rotateX(Math.PI / 2).translate(...elbow),
  ];
};
const lowerArms = () => [lowerArm(-1, [-0.05, 1.12, 0.24]), lowerArm(1, [0.4, 0.86, 0.06])];

/** Claws on the hands of the figure */
const talons = () => join(...[-0.035, 0, 0.035].map((z) => tube([[0.83, 1.455, z - 0.01], [0.93, 1.45, z - 0.012], [0.99, 1.41, z - 0.012], [1.02, 1.35, z - 0.012]], [0.018, 0.014, 0.008, 0.001], 4)));
const bracer = () => join(
  turned([[0.042, 0], [0.066, 0.05], [0.062, 0.18], [0.072, 0.23]], 10).rotateZ(-Math.PI / 2).translate(0.5, 1.458, -0.02),
  thorn([[0.56, 1.5, -0.02], [0.52, 1.58, -0.02], [0.45, 1.63, -0.02], [0.38, 1.66, -0.02]], 0.026),
  thorn([[0.66, 1.5, -0.02], [0.62, 1.57, -0.02], [0.57, 1.6, -0.02], [0.52, 1.65, -0.02]], 0.02),
);

/** The long tabard in front and the pointed tails at the sides and the back */
const QADIM_PANELS: Panel[] = [[-0.75, 1.02, 0.2], [0.75, 1.02, 0.2], [-1.75, 0.95, 0.26], [1.75, 0.95, 0.26], [2.6, 1.0, 0.3], [-2.6, 1.0, 0.3]];
const TABARD: [x: number, y: number][] = [[-0.11, 0], [0.11, 0], [0.135, -0.2], [0.155, -0.52], [0.075, -0.62], [0, -0.55], [-0.075, -0.62], [-0.155, -0.52], [-0.135, -0.2]];
const tabard = () => plate(TABARD, 0.014).rotateX(-0.13).translate(0, 1.0, 0.17);
/** The golden ornament on it, and the golden edges of everything */
const ornament = () => join(...[
  tube([...TABARD, TABARD[0]].map(([x, y]): Place => [x, y, 0.014]), [0.011, 0.011], 4),
  ...both((side) => [
    tube([[side * 0.09, -0.05, 0.016], [side * 0.1, -0.2, 0.016], [side * 0.03, -0.25, 0.016], [side * 0.11, -0.4, 0.016], [side * 0.05, -0.5, 0.016], [0, -0.45, 0.016]], [0.009, 0.008], 4),
    tube([[side * 0.02, -0.12, 0.016], [side * 0.06, -0.17, 0.016], [side * 0.02, -0.34, 0.016], [side * 0.08, -0.34, 0.016]], [0.008, 0.005], 4),
  ]).flat(),
  ball(0.022, 1).translate(0, -0.3, 0.018),
].map((line) => line.rotateX(-0.13).translate(0, 1.0, 0.17)));

/** A burning body with a golden skull */
export const QADIM: Costume = {
  colors: { body: 0x141318, joints: 0x0e0d10, armor: 0x17161a, cloth: 0x1c1410, accent: 0x7a4c18, glow: 0xff2600, shine: 1.05 },
  slim: 0.008,
  proportions: { spine003: 1.12, head: 0.95, handL: 1.3, handR: 1.3 },
  floats: 0.5,
  parts: [
    { bone: "head", finish: "accent", build: goldenSkull },
    { bone: "head", finish: "glow", build: () => join(skullLight(), flames()) },
    /* the mask catches the light of its own fire */
    { bone: "head", finish: "accent", tint: 0xd8801c, shine: 0.45, build: () => join(...both((side) => thorn([[side * 0.02, 1.74, 0.135], [side * 0.075, 1.76, 0.13], [side * 0.11, 1.83, 0.1], [side * 0.12, 1.93, 0.085]], 0.018))) },
    /* small fires that burn on its shoulders, its arms and the hems of its clothes */
    { bone: "spine003", finish: "glow", tint: 0xc01800, shine: 0.9, build: () => join(...both((side) => [[0.34, 1.64, 0.13], [0.5, 1.68, 0.1], [0.66, 1.78, 0.08]].map(([x, y, size]) => shard(size * 0.6, size * 1.7, size * 0.35, 4).rotateZ(-side * 0.3).translate(side * x, y, -0.04))).flat()) },
    ...pair("forearm", "glow", () => join(...[0.56, 0.68].map((x, index) => shard(0.035, 0.13 - index * 0.03, 0.025, 4).rotateZ(0.5).translate(x, 1.54, -0.03)))).map((part) => ({ ...part, tint: 0xc01800, shine: 0.9 })),
    { bone: "hips", finish: "glow", build: () => join(...QADIM_PANELS.map(([angle, length, width]) => tube([[-width * 0.52, -length * 0.62, 0], [-width * 0.12, -length * 0.84, 0.004], [width * 0.22, -length, 0], [width * 0.62, -length * 0.55, 0]], [0.004, 0.009, 0.011, 0.002], 4).rotateX(-0.16).translate(0, 1.03, 0.14).rotateY(angle))) },
    { bone: "spine003", finish: "accent", build: goldOnChest },
    { bone: "spine003", finish: "glow", build: () => join(lavaOnChest(), ...lowerArms().map(([, lava]) => lava)) },
    { bone: "spine003", finish: "armor", build: () => join(...lowerArms().map(([skin]) => skin)) },
    { bone: "spine003", finish: "accent", build: () => join(...lowerArms().map(([, , gold]) => gold)) },
    ...pair("upper_arm", "glow", () => join(crack([[0.2, 1.52, 0.02], [0.3, 1.5, 0.055], [0.42, 1.48, 0.052]]), crack([[0.26, 1.46, 0.07], [0.34, 1.43, 0.064], [0.44, 1.45, 0.056]], 0.009), crack([[0.18, 1.48, 0.085], [0.25, 1.53, 0.07], [0.33, 1.52, 0.06]], 0.008))),
    ...pair("forearm", "glow", () => crack([[0.46, 1.47, 0.052], [0.53, 1.45, 0.06]], 0.006)),
    ...pair("forearm", "accent", bracer),
    ...pair("forearm", "armor", talons),
    { bone: "hips", finish: "cloth", build: () => join(panels(QADIM_PANELS, 0.16), tabard(), turned([[0.15, 1.08], [0.165, 0.95], [0.15, 0.62], [0.06, 0.34]], 10)) },
    { bone: "hips", finish: "accent", build: () => join(
      linesOn(QADIM_PANELS, 0.16), ornament(), ring(0.16, 0.028).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).translate(0, 1.04, 0.005),
      /* the horseshoes of the belt */
      ...[[0.11, 1.05], [0.07, 1.0]].map(([radius, y]) => ring(radius, 0.018, Math.PI).rotateZ(Math.PI).translate(0, y, 0.18)),
      ...both((side) => thorn([[side * 0.16, 1.02, 0.04], [side * 0.3, 0.72, 0.08], [side * 0.34, 0.4, 0.1], [side * 0.27, 0.08, 0.12]], 0.024)),
    ) },
  ],
};

const PEERLESS_PANELS: Panel[] = [[0, 1.52, 0.24], [0.95, 1.2, 0.34], [-0.95, 1.2, 0.34], [2.2, 1.34, 0.34], [-2.2, 1.34, 0.34], [Math.PI, 1.46, 0.3]];

/** Qadim with four arms, a crown of horns, and a ring of light behind him */
export const PEERLESS: Costume = {
  colors: { body: 0x352c62, joints: 0x18142e, armor: 0x8a7862, cloth: 0x1b1e3e, accent: 0xa58c58, glow: 0xa860ff },
  proportions: { spine003: 1.06, head: 0.95 },
  floats: 0.62,
  parts: [
    { bone: "head", finish: "armor", build: () => join(mask(), spikes([[[0.05, 1.8, 0.03], [0.2, 1.92, 0], [0.26, 2.12, -0.02], [0.15, 2.32, 0]], 0.034], [[[0.09, 1.78, 0], [0.32, 1.84, -0.03], [0.46, 2, -0.05], [0.43, 2.22, -0.04]], 0.03], [[[0.1, 1.72, 0], [0.3, 1.7, -0.02], [0.42, 1.76, -0.04], [0.52, 1.88, -0.05]], 0.024]), cone(0.022, 0.32, 4).translate(0, 1.96, 0.06)) },
    { bone: "head", finish: "glow", build: () => join(eyes(), rod(0.05, 0.05, 0.1, 9).translate(0, 1.52, 0)) },
    { bone: "spine003", finish: "accent", build: () => join(spikes([[[0.15, 1.5, 0], [0.3, 1.58, -0.02], [0.42, 1.68, -0.05], [0.48, 1.82, -0.08]], 0.042]), plate([[-0.18, 1.5], [0.18, 1.5], [0.07, 1.26], [0, 1.1], [-0.07, 1.26]], 0.02).translate(0, 0, 0.12)) },
    { bone: "spine003", finish: "glow", build: () => join(shard(0.09, 0.2, 0.05).translate(0, 1.4, 0.16), ring(0.92, 0.009).translate(0, 1.62, -0.28), ring(0.84, 0.005).translate(0, 1.62, -0.28)) },
    /* the other two arms */
    { bone: "spine003", finish: "cloth", build: () => join(...both((side) => join(tube([[side * 0.15, 1.3, -0.04], [side * 0.36, 1.18, -0.02], [side * 0.56, 1.26, 0.06], [side * 0.68, 1.5, 0.12]], [0.055, 0.05, 0.042, 0.032], 7), ...[-1, 0, 1].map((finger) => cone(0.013, 0.14, 4).rotateZ(-side * finger * 0.35).translate(side * (0.69 + finger * 0.03), 1.59, 0.13))))) },
    { bone: "spine003", finish: "armor", build: () => join(...both((side) => rod(0.054, 0.044, 0.15, 7).rotateZ(-side * 0.45).translate(side * 0.63, 1.38, 0.09))) },
    ...pair("forearm", "armor", () => rod(0.058, 0.046, 0.2, 7).rotateZ(-Math.PI / 2).translate(0.62, 1.46, -0.02)),
    ...pair("forearm", "glow", () => ball(0.034).translate(0.86, 1.46, 0.02)),
    { bone: "hips", finish: "cloth", build: () => join(panels(PEERLESS_PANELS, 0.1), turned([[0.15, 1.08], [0.165, 0.95], [0.17, 0.5], [0.04, -0.1]], 9)) },
    { bone: "hips", finish: "accent", build: () => join(linesOn(PEERLESS_PANELS, 0.1), ring(0.158, 0.024).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).translate(0, 1.03, 0.005)) },
  ],
};
