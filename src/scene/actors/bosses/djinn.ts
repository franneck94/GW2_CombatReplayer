/* The djinn: they hang in the air, with a mask, spikes on the shoulders and long clothes, but without legs. */
import { pair } from "../../figure/armor.ts";
import { ball, box, cone, join, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";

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
/** Hair like flames or smoke */
const plume = (height: number) => join(...Array.from({ length: 7 }, (_, index) => shard(0.075, height * (1 - Math.abs(index - 3) * 0.17), 0.05, 4).rotateZ((3 - index) * 0.16).rotateX(-0.15).translate((index - 3) * 0.026, 1.86 + height * 0.24 - Math.abs(index - 3) * 0.02, -0.03 + (index % 2) * 0.03)));
/** Given for the left side, from the thick to the thin end */
const spikes = (...curves: Curve[]) => join(...both((side) => join(...curves.map(([points, radius]) => tube(points.map(([x, y, z]) => [x * side, y, z]), [radius, radius * 0.9, radius * 0.6, 0.004], 5)))));
const robe = (width: number) => turned([[0.15, 1.08], [0.18, 0.96], [width * 0.6, 0.6], [width * 0.86, 0.26], [width, 0]], 13);
const claws = () => join(rod(0.062, 0.05, 0.22, 7).rotateZ(-Math.PI / 2).translate(0.61, 1.46, -0.02), ...[0, 1, 2].map((index) => cone(0.022, 0.16, 4).rotateZ(0.6).translate(0.52 + index * 0.07, 1.54, -0.02)));

const QADIM_PANELS: Panel[] = [[-0.42, 1.34, 0.3], [0.42, 1.34, 0.3], [1.35, 1.12, 0.3], [-1.35, 1.12, 0.3], [2.5, 1.28, 0.32], [-2.5, 1.28, 0.32], [Math.PI, 1.05, 0.3]];

/** A burning body with a golden crown */
export const QADIM: Costume = {
  colors: { body: 0x3a1c14, joints: 0x160c0a, armor: 0x231815, cloth: 0x2e2219, accent: 0xc8902e, glow: 0xff5a1c },
  proportions: { spine003: 1.1, head: 0.92 },
  floats: 0.5,
  parts: [
    { bone: "head", finish: "accent", build: () => join(mask(), ...[-2, -1, 0, 1, 2].map((index) => cone(0.026, 0.36 - Math.abs(index) * 0.07, 4).rotateZ(-index * 0.24).translate(index * 0.055, 1.94 - Math.abs(index) * 0.045, 0.075)), ring(0.128, 0.018).rotateX(Math.PI / 2 - 0.1).translate(0, 1.79, 0), ...both((side) => cone(0.022, 0.26, 4).rotateZ(-side * 1).translate(side * 0.17, 1.79, 0))) },
    { bone: "head", finish: "glow", build: eyes },
    { bone: "head", finish: "cloth", build: () => plume(0.5) },
    { bone: "spine003", finish: "accent", build: () => join(spikes([[[0.17, 1.5, 0], [0.42, 1.56, -0.02], [0.68, 1.68, -0.04], [0.84, 1.92, -0.05]], 0.05], [[[0.2, 1.46, 0.02], [0.4, 1.48, 0.02], [0.56, 1.56, 0.02], [0.66, 1.72, 0.02]], 0.036]), plate([[-0.16, 1.5], [0.16, 1.5], [0.1, 1.42], [0, 1.36], [-0.1, 1.42]], 0.02).translate(0, 0, 0.13), ...both((side) => tube([[side * 0.04, 1.36, 0.16], [side * 0.12, 1.26, 0.155], [side * 0.05, 1.12, 0.15]], [0.012, 0.012, 0.008], 4))) },
    { bone: "spine003", finish: "glow", build: () => join(...both((side) => join(...[[0.06, 1.33, 0.5], [0.13, 1.38, -0.5], [0.1, 1.24, 0.9], [0.05, 1.2, -0.3]].map(([x, y, angle]) => box(0.016, 0.085, 0.02).rotateZ(side * angle).translate(side * x, y, 0.142))))) },
    ...pair("forearm", "armor", claws),
    ...pair("forearm", "accent", () => join(ring(0.058, 0.012).rotateY(Math.PI / 2).translate(0.5, 1.46, -0.02), ring(0.052, 0.012).rotateY(Math.PI / 2).translate(0.72, 1.46, -0.02))),
    ...pair("upper_arm", "glow", () => join(box(0.12, 0.014, 0.02).rotateZ(0.3).translate(0.33, 1.46, 0.045), box(0.08, 0.014, 0.02).rotateZ(-0.5).translate(0.4, 1.47, 0.04))),
    { bone: "hips", finish: "cloth", build: () => join(panels(QADIM_PANELS), turned([[0.15, 1.08], [0.17, 0.95], [0.19, 0.62], [0.1, 0.3]], 10)) },
    { bone: "hips", finish: "accent", build: () => join(linesOn(QADIM_PANELS), ring(0.158, 0.026).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).translate(0, 1.03, 0.005), ball(0.05, 1).translate(0, 1.03, 0.16)) },
  ],
};

const BANDAGES = [[1.12, 0.12], [1.17, -0.1], [1.22, 0.16], [1.27, -0.08]];
/** Folded cloth around the chest and the arms */
const bandages = () => join(...BANDAGES.map(([y, angle]) => ring(0.152, 0.03).scale(1, 0.8, 1.1).rotateX(Math.PI / 2).rotateZ(angle).translate(0, y, 0.005)), box(0.06, 0.42, 0.03).rotateZ(0.6).translate(0.03, 1.36, 0.13), box(0.06, 0.42, 0.03).rotateZ(-0.6).translate(-0.03, 1.36, 0.14));
const wrapped = () => join(...[0.52, 0.58, 0.64, 0.7].map((x, index) => ring(0.05, 0.017).rotateY(Math.PI / 2 + (index % 2 ? 0.2 : -0.2)).translate(x, 1.46, -0.02)));
const SHOULDER_SPIKES: Curve[] = [
  [[[0.14, 1.5, -0.02], [0.34, 1.6, -0.03], [0.5, 1.72, -0.05], [0.58, 1.9, -0.08]], 0.07],
  [[[0.2, 1.47, 0.02], [0.42, 1.54, 0.02], [0.6, 1.58, 0], [0.76, 1.68, -0.02]], 0.06],
  [[[0.18, 1.44, 0.07], [0.32, 1.48, 0.13], [0.46, 1.47, 0.18], [0.56, 1.5, 0.22]], 0.045],
  [[[0.16, 1.46, -0.1], [0.3, 1.54, -0.18], [0.42, 1.58, -0.26], [0.5, 1.7, -0.32]], 0.05],
];

/** Of stone and sand */
export const ADINA: Costume = {
  colors: { body: 0xb3a78e, joints: 0x574d40, armor: 0x3d352c, cloth: 0x7f765c, accent: 0xcabfa4, glow: 0x241d16 },
  floats: 0.12,
  parts: [
    { bone: "head", finish: "accent", build: mask },
    { bone: "head", finish: "armor", build: () => join(eyes(), plume(0.46), plate([[-0.03, 0.01], [0.03, 0.01], [0.02, -0.012], [-0.02, -0.012]], 0.012).translate(0, 1.605, 0.128)) },
    { bone: "spine003", finish: "armor", build: () => spikes(...SHOULDER_SPIKES) },
    { bone: "spine003", finish: "accent", build: bandages },
    ...pair("forearm", "accent", wrapped),
    ...pair("upper_arm", "armor", () => ring(0.066, 0.018).rotateY(Math.PI / 2).translate(0.34, 1.46, -0.01)),
    { bone: "hips", finish: "cloth", build: () => join(robe(0.4), panels([[0.5, 1, 0.3], [-0.6, 1.02, 0.3], [2.2, 1, 0.34], [-2.2, 1, 0.34]], 0.3)) },
    { bone: "hips", finish: "accent", build: () => join(ring(0.165, 0.034).scale(1, 0.84, 1.4).rotateX(Math.PI / 2).translate(0, 1.04, 0.005), plate([[-0.05, 0], [0.05, 0], [0.075, -0.6], [0.02, -0.72], [-0.06, -0.62]], 0.012).rotateX(-0.22).translate(0.02, 1.02, 0.18)) },
  ],
};

/** Of wind and lightning, with two curved blades */
export const SABIR: Costume = {
  colors: { body: 0xbccae2, joints: 0x4f5d78, armor: 0xe4e8f2, cloth: 0x8ea4d2, accent: 0xc09a48, glow: 0x6fb2ff },
  floats: 0.3,
  parts: [
    { bone: "head", finish: "armor", build: mask },
    { bone: "head", finish: "glow", build: () => join(eyes(), plume(0.36)) },
    { bone: "spine003", finish: "armor", build: () => spikes(...SHOULDER_SPIKES) },
    { bone: "spine003", finish: "accent", build: () => join(plate([[-0.17, 1.48], [0.17, 1.48], [0.09, 1.38], [0, 1.3], [-0.09, 1.38]], 0.018).translate(0, 0, 0.135), ...both((side) => ring(0.07, 0.014).rotateY(Math.PI / 2 - side * 0.5).translate(side * 0.24, 1.5, 0.02))) },
    { bone: "spine003", finish: "cloth", build: () => join(...BANDAGES.map(([y, angle]) => ring(0.148, 0.026).scale(1, 0.8, 1.1).rotateX(Math.PI / 2).rotateZ(angle).translate(0, y, 0.005))) },
    ...pair("forearm", "accent", () => join(rod(0.056, 0.046, 0.18, 9).rotateZ(-Math.PI / 2).translate(0.62, 1.46, -0.02), ring(0.058, 0.014).rotateY(Math.PI / 2).translate(0.53, 1.46, -0.02))),
    { bone: "hips", finish: "cloth", build: () => join(turned([[0.15, 1.08], [0.17, 0.96], [0.22, 0.5], [0.12, 0.12]], 12), panels([[0.35, 1.1, 0.24], [-0.35, 1.14, 0.24], [1.2, 0.98, 0.26], [-1.2, 0.98, 0.26], [2.3, 1.12, 0.28], [-2.3, 1.12, 0.28], [Math.PI, 1.16, 0.26]], 0.16)) },
    { bone: "hips", finish: "accent", build: () => join(ring(0.158, 0.024).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).translate(0, 1.03, 0.005), plate([[-0.035, 0], [0.035, 0], [0.045, -0.5], [0, -0.62], [-0.045, -0.5]], 0.012).rotateX(-0.16).translate(0, 1.02, 0.17)) },
    { bone: "hips", finish: "glow", build: () => join(...around(5, (angle) => tube([[0.06, 0.5, 0], [0.13, 0.24, 0.03], [0.05, -0.02, 0], [0.12, -0.24, -0.03]], [0.02, 0.04, 0.03, 0.004], 5).rotateY(angle))) },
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
