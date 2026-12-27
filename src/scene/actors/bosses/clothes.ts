/* Pieces of clothes that several of the human bosses wear */
import { pair, type Finish, type Part } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { around, both } from "../sculpture.ts";

export const sleeves = (finish: Finish): Part[] => [
  ...pair("upper_arm", finish, () => rod(0.062, 0.056, 0.27, 9).rotateZ(Math.PI / 2).translate(0.32, 1.46, -0.01)),
  ...pair("forearm", finish, () => rod(0.056, 0.046, 0.25, 9).rotateZ(-Math.PI / 2).translate(0.58, 1.46, -0.02)),
];
/** Sleeves that become wide at the hands */
export const wideSleeves = (finish: Finish): Part[] => [
  ...pair("upper_arm", finish, () => rod(0.062, 0.06, 0.27, 9).rotateZ(Math.PI / 2).translate(0.32, 1.46, -0.01)),
  ...pair("forearm", finish, () => turned([[0.055, 0], [0.075, 0.12], [0.12, 0.25]], 12).rotateZ(-Math.PI / 2).translate(0.46, 1.45, -0.02)),
];
const hips = (finish: Finish): Part => ({ bone: "hips", finish, build: () => turned([[0.04, 0.83], [0.15, 0.86], [0.178, 0.95], [0.166, 1.06]], 14).scale(1, 1, 0.86) });
export const trousers = (finish: Finish): Part[] => [hips(finish), ...pair("thigh", finish, () => rod(0.072, 0.1, 0.46, 9).translate(0.098, 0.73, 0))];
export const boots = (finish: Finish): Part[] => [
  ...pair("shin", finish, () => rod(0.056, 0.076, 0.42, 9).translate(0.098, 0.3, -0.005)),
  ...pair("foot", finish, () => join(box(0.1, 0.075, 0.22).translate(0.1, 0.045, 0.03), ball(0.05, 1).scale(1, 0.72, 1).translate(0.1, 0.04, 0.14))),
];
export const gloves = (finish: Finish): Part[] => pair("forearm", finish, () => rod(0.062, 0.048, 0.18, 9).rotateZ(-Math.PI / 2).translate(0.62, 1.46, -0.02));
/** Closed, from the hips to the neck */
const waist = (finish: Finish): Part => ({ bone: "spine002", finish, build: () => turned([[0.17, 0.97], [0.162, 1.06], [0.164, 1.16], [0.182, 1.26]], 14).scale(1, 1, 0.84) });
export const top = (finish: Finish): Part[] => [waist(finish), { bone: "spine003", finish, build: () => turned([[0.15, 1.1], [0.166, 1.2], [0.194, 1.31], [0.19, 1.41], [0.09, 1.49]], 14).scale(1, 1, 0.8) }];
export const belt = (finish: Finish, height = 0.022): Part => ({ bone: "hips", finish, build: () => ring(0.16, height).scale(1, 0.84, 1.3).rotateX(Math.PI / 2).translate(0, 1.02, 0.008) });
/** The edge of a skirt of the same length and width */
export const hem = (finish: Finish, length: number, width: number): Part[] => pair("thigh", finish, () => turned([[width + 0.004, 0.94 - length + 0.035], [width + 0.01, 0.94 - length - 0.004]], 14, -0.16, Math.PI + 0.32).scale(1, 1, 0.94));
export const eyes = (finish: Finish, size = 1): Part => ({ bone: "head", finish, build: () => join(...both((side) => ball(0.017 * size, 1).scale(1.2, 0.9, 0.7).translate(side * 0.042, 1.7, 0.112))) });

/**
 * A face with the whites of the eyes, colored irises, lids, brows, a nose and lips.
 * Without it the head of the mannequin is blank.
 */
export function face({ skin, iris, lips, brows }: { skin: number; iris: number; lips: number; brows: number }): Part[] {
  const part = (tint: number, build: Part["build"]): Part => ({ bone: "head", finish: "cloth", tint, build });
  return [
    part(0xd9d2cc, () => join(...both((side) => ball(0.0125, 2).scale(1.35, 0.68, 0.6).translate(side * 0.034, 1.7, 0.111)))),
    part(iris, () => join(...both((side) => ball(0.0058, 2).scale(1, 1, 0.6).translate(side * 0.033, 1.7, 0.119)))),
    /* the upper lids and the brows */
    part(brows, () => join(...both((side) => join(
      tube([[side * 0.015, 1.704, 0.116], [side * 0.033, 1.71, 0.121], [side * 0.052, 1.705, 0.112]], [0.0018, 0.0028, 0.0012], 4),
      tube([[side * 0.012, 1.724, 0.118], [side * 0.034, 1.733, 0.122], [side * 0.06, 1.724, 0.108]], [0.0032, 0.0036, 0.0012], 4),
    )))),
    part(skin, () => join(tube([[0, 1.708, 0.113], [0, 1.678, 0.126], [0, 1.664, 0.13]], [0.006, 0.0075, 0.0095], 6), ...both((side) => ball(0.0065, 1).translate(side * 0.009, 1.664, 0.122)))),
    part(lips, () => join(tube([[-0.022, 1.636, 0.113], [-0.008, 1.64, 0.122], [0, 1.637, 0.123], [0.008, 1.64, 0.122], [0.022, 1.636, 0.113]], [0.0018, 0.0045, 0.0036, 0.0045, 0.0018], 5), tube([[-0.019, 1.634, 0.113], [0, 1.628, 0.121], [0.019, 1.634, 0.113]], [0.002, 0.0062, 0.002], 5))),
  ];
}

/** Hair that lies on the head, with a free forehead */
export const cap = (thickness = 0): Part["build"] => () => bowl(0.146 + thickness, Math.PI * 0.55).rotateX(-0.24).scale(0.96, 1.06, 1.06).translate(0, 1.69, -0.012);
export const bun = () => join(cap()(), ball(0.05, 1).translate(0, 1.87, -0.07));
export const longHair = (length: number) => join(cap(0.008)(), ...[-0.07, 0, 0.07].map((x) => tube([[x, 1.76, -0.09], [x * 1.3, 1.58, -0.17], [x * 1.4, 1.7 - length, -0.16]], [0.062, 0.055, 0.008], 6)));
/** Long pointed ears of the asura */
export const largeEars = () => join(...both((side) => plate([[0, 0.05], [side * 0.12, 0.09], [side * 0.29, 0.02], [side * 0.2, -0.05], [side * 0.06, -0.06]], 0.012).rotateY(side * 0.35).translate(side * 0.1, 1.7, 0.01)));

/** The armor of the Canthan ministries: plates of metal on the chest and in rows on the shoulders */
export const lamellar = (finish: Finish, below: Finish): Part[] => [
  waist(below),
  { bone: "spine003", finish, build: () => join(turned([[0.168, 1.12], [0.182, 1.2], [0.2, 1.32], [0.192, 1.42], [0.11, 1.48]], 12).scale(1, 1, 0.8), ...[1.18, 1.25, 1.32].map((y) => ring(0.19, 0.008).scale(1, 0.8, 1).rotateX(Math.PI / 2).translate(0, y, 0))) },
  ...pair("upper_arm", finish, () => join(...[0, 1, 2, 3].map((row) => plate([[-0.075, 0], [0.075, 0], [0.085, -0.07], [-0.085, -0.07]], 0.012).rotateX(-0.95 + row * 0.25).rotateY(Math.PI / 2).translate(0.21 + row * 0.042, 1.535 - row * 0.018, -0.01)))),
];
/** A flat hat with a wide brim */
export const wideHat = () => join(turned([[0.29, 1.77], [0.13, 1.8], [0.115, 1.86], [0.02, 1.88]], 18), ring(0.29, 0.008).rotateX(Math.PI / 2).translate(0, 1.77, 0));
/** With a high bunch of feathers */
export const plumedHelmet = (feathers: boolean) => (feathers
  ? join(...[0, 1, 2, 3].map((index) => plate([[-0.02, 0], [0.02, 0], [0.045, 0.16], [0, 0.32], [-0.045, 0.16]], 0.008).rotateX(-0.12 * index).translate(0, 1.86, 0.01 - index * 0.02)))
  : join(bowl(0.14, Math.PI * 0.5).scale(0.95, 1.05, 1.05).translate(0, 1.71, -0.005), turned([[0.138, 1.715], [0.21, 1.67], [0.205, 1.66]], 16, 1.2, Math.PI * 2 - 2.4).rotateY(Math.PI), ...both((side) => tube([[side * 0.05, 1.8, 0.12], [side * 0.14, 1.88, 0.12], [side * 0.2, 1.98, 0.08]], [0.016, 0.014, 0.003], 5))));

/** Many thin blades that stand behind the back like the feathers of a bird */
export const bladeFan = (count: number, length: number, isLight: boolean) => join(...Array.from({ length: count }, (_, index) => {
  const angle = (index / (count - 1) - 0.5) * Math.PI * 1.25;
  const blade = isLight ? plate([[-0.012, 0.42 * length], [0.012, 0.42 * length], [0.02, 0.8 * length], [0, length], [-0.02, 0.8 * length]], 0.014) : plate([[-0.012, 0.1], [0.012, 0.1], [0.032, 0.5 * length], [0.02, 0.98 * length], [-0.032, 0.5 * length]], 0.008);
  return blade.rotateZ(-angle).rotateX(-0.25).translate(0, 1.38, -0.17);
}));
export const spikesOnShoulders = (count: number, length: number) => join(...both((side) => join(...Array.from({ length: count }, (_, index) => cone(0.022, length * (1 - index * 0.16), 5).rotateZ(-side * (0.35 + index * 0.45)).translate(side * (0.2 + index * 0.05), 1.55 - index * 0.025, -0.02)))));
export const petals = (count: number, length: number, width: number) => join(...around(count, (angle) => plate([[-width, 0], [width, 0], [width * 1.25, -length * 0.62], [0, -length], [-width * 1.25, -length * 0.62]], 0.012).rotateX(-0.2).translate(0, 1.01, 0.155).rotateY(angle)));
