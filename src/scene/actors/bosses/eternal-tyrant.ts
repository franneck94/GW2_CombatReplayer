/* The Eternal Tyrant: a tall wizard with skin like stone, in a long robe of purple and dark blue strips with golden borders and moons. After docs/bosses/real_pics/Eternal Tyrant.png. */
import { ball, box, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { both } from "../sculpture.ts";
import { face } from "./clothes.ts";
import { aroundArm, bareArms, edge, frame, laid, line, near, own, owns, skin, standing, star, wrap, type Place } from "./shapes.ts";

const SKIN = 0x6f8098;
const PURPLE = 0x3c1b52;
const BLUE = 0x17384c;
const GOLD = 0x9c7a30;
const BROWN = 0x54351a;
const INK = 0x1a3f66;
const PEARL = 0xd9d6da;
const MOON = 0x7d5c66;

const BUST = wrap([[1.16, 0.152, 0.14, 0.12], [1.21, 0.158, 0.144, 0.13], [1.28, 0.18, 0.15, 0.154], [1.34, 0.194, 0.151, 0.176], [1.4, 0.2, 0.14, 0.182], [1.47, 0.15, 0.108, 0.14]]);
const WAIST = wrap([[1.225, 0.156, 0.144, 0.13], [1.14, 0.146, 0.14, 0.112], [1.06, 0.156, 0.143, 0.126], [0.97, 0.18, 0.15, 0.154]]);
const SHAWL = wrap([[1.545, 0.1, 0.08, 0.115], [1.49, 0.19, 0.125, 0.172], [1.42, 0.218, 0.156, 0.194], [1.35, 0.212, 0.164, 0.194]], { end: (angle) => 0.04 * (near(angle, Math.PI / 2, 0.5) + near(angle, -Math.PI / 2, 0.5)) - 0.06 * near(angle, 0, 0.6) });
/** Up to the eyes, wide open to the front and bent to the outside at its top */
const COLLAR = wrap([[1.79, 0.15, 0.085, 0.158], [1.73, 0.14, 0.088, 0.15], [1.65, 0.112, 0.086, 0.13], [1.58, 0.096, 0.082, 0.124], [1.52, 0.135, 0.105, 0.168]], { start: (angle) => -0.09 * near(angle, 0, 0.75) - 0.02 * near(angle, Math.PI, 0.5) });
const OPEN = 0.5;
const BELT = wrap([[1.07, 0.164, 0.15, 0.134], [1.03, 0.17, 0.152, 0.142], [0.99, 0.182, 0.158, 0.158]]);
const ROBE = wrap([[1.0, 0.184, 0.156, 0.16], [0.8, 0.218, 0.194, 0.204], [0.5, 0.272, 0.248, 0.262], [0.2, 0.326, 0.3, 0.316], [0.03, 0.352, 0.326, 0.342]], { swell: (angle, along) => 0.018 * along * Math.sin(angle * 11) });
/** The coat over it is open in front and ends in points. */
const COAT = wrap([[1.08, 0.178, 0.16, 0.156], [0.9, 0.216, 0.196, 0.2], [0.6, 0.276, 0.254, 0.266], [0.3, 0.336, 0.312, 0.328], [0.1, 0.376, 0.348, 0.368]], { end: (angle) => 0.05 * Math.sin(angle * 7), swell: (angle, along) => 0.015 * along * Math.sin(angle * 9 + 1) });
const COATS: [from: number, to: number][] = [[0.74, 1.5], [1.56, 2.5], [2.56, 3.72], [3.78, 4.72], [4.78, 5.54]];
/** The strips in front: their middle, half of their width, and where they end */
const STRIPS: [middle: number, half: number, end: number][] = [[0, 0.13, 1], [0.38, 0.12, 0.97], [-0.38, 0.12, 0.97]];
const FOREARM = aroundArm([[0.056, 0.585], [0.062, 0.62], [0.058, 0.7], [0.062, 0.765]]);

/** On the forehead */
const onHead = (x: number, y: number, lift = 0.001): [number, number, number] => [x, y, -0.004 + (0.127 + lift) * Math.sqrt(Math.max(0, 1 - (x / 0.103) ** 2 - ((y - 1.692) / 0.157) ** 2))];
const mark = (places: [x: number, y: number][], radius: number) => tube(places.map(([x, y]) => onHead(x, y)), places.map((_, index) => (index === places.length - 1 ? 0.0006 : radius)), 5);
const circle = (size: number, depth = 0.003) => rod(size, size, depth, 24).rotateX(Math.PI / 2);
const arc = (size: number, from: number, length: number) => ring(size, 0.0034, length).rotateZ(from);

export const ETERNAL_TYRANT: Costume = {
  colors: { body: SKIN, joints: SKIN, armor: GOLD, cloth: PURPLE, accent: BLUE, glow: 0x3cc4ff, shine: 1.8 },
  narrow: 0.95, floats: 0.03, openHands: 0.25,
  dyes: [[/spine00[12]|spine$|hips/, BLUE], [/spine003|shoulder/, PURPLE]],
  parts: [
    /* a bald head with a hard face, eyes of light and paint on the forehead */
    ...face({ skin: SKIN, iris: 0xbfeaff, lips: 0x566880, brows: 0x4c5c74 }),
    own("head", 0x8fdcff, () => join(...both((side) => ball(0.0135, 2).scale(1.45, 0.62, 0.6).rotateZ(side * 0.12).translate(side * 0.034, 1.7, 0.1125))), 1.9),
    own("head", SKIN, () => join(
      ...both((side) => tube([[side * 0.006, 1.716, 0.119], [side * 0.034, 1.726, 0.118], [side * 0.07, 1.722, 0.094]], [0.009, 0.0115, 0.005], 7)), ...both((side) => tube([[side * 0.085, 1.69, 0.06], [side * 0.062, 1.675, 0.092], [side * 0.046, 1.65, 0.1]], [0.008, 0.014, 0.004], 7)),
      ball(0.05, 3).scale(1.05, 0.75, 0.9).translate(0, 1.612, 0.05), ...both((side) => tube([[side * 0.088, 1.65, 0.02], [side * 0.07, 1.61, 0.055], [side * 0.03, 1.585, 0.085]], [0.01, 0.016, 0.012], 7)), ...both((side) => ball(0.026, 2).scale(0.4, 1.15, 0.75).translate(side * 0.096, 1.69, -0.004)),
    )),
    own("head", INK, () => join(
      mark([[0, 1.73], [0, 1.765], [0, 1.79]], 0.0042), onForehead(ring(0.0085, 0.0026).scale(0.75, 1.2, 1), 0, 1.803), ...both((side) => [mark([[side * 0.002, 1.765], [side * 0.02, 1.775], [side * 0.033, 1.795], [side * 0.03, 1.812]], 0.003), mark([[side * 0.003, 1.752], [side * 0.024, 1.758], [side * 0.046, 1.778], [side * 0.05, 1.795]], 0.0028), mark([[side * 0.034, 1.686], [side * 0.04, 1.665], [side * 0.036, 1.64]], 0.0022)]).flat(), mark([[0, 1.612], [0, 1.6], [0, 1.588]], 0.004),
    )),
    own("head", 0xd8923a, () => onForehead(ball(0.0055, 2).scale(0.8, 1.4, 0.6), 0, 1.742), 0.35),

    /* the bodice with arches like a window */
    { bone: "spine003", finish: "cloth", build: () => skin(BUST, { columns: 56, rows: 16 }) }, { bone: "spine002", finish: "cloth", build: () => skin(WAIST, { columns: 48, rows: 12 }) },
    own("spine003", BLUE, () => join(...both((side) => skin(BUST, { from: Math.min(side * 0.55, side * 1.25), to: Math.max(side * 0.55, side * 1.25), columns: 12, rows: 12, lift: 0.004 })))), own("spine002", BLUE, () => join(...both((side) => skin(WAIST, { from: Math.min(side * 0.55, side * 1.25), to: Math.max(side * 0.55, side * 1.25), columns: 12, rows: 10, lift: 0.004 })))),
    { bone: "spine003", finish: "armor", build: () => join(...both((side) => [line(BUST, [[side * 0.55, 0], [side * 0.55, 0.4], [side * 0.5, 0.9]], 0.0045, 0.004), line(BUST, [[side * 0.16, 0], [side * 0.17, 0.2], [side * 0.1, 0.36], [0, 0.46]], 0.0036, 0.003), line(BUST, [[side * 0.36, 0], [side * 0.36, 0.14], [side * 0.27, 0.3], [side * 0.17, 0.32]], 0.0036, 0.003), line(BUST, [[side * 1.25, 0], [side * 1.2, 0.5], [side * 1.0, 0.9]], 0.0036, 0.004)]).flat()) },
    { bone: "spine002", finish: "armor", build: () => join(...both((side) => [line(WAIST, [[side * 0.55, 0.05], [side * 0.55, 0.5], [side * 0.5, 0.95]], 0.0045, 0.004), ...[0.16, 0.36].map((angle) => line(WAIST, [[side * angle, 0.05], [side * angle * 0.92, 0.5], [side * angle * 0.8, 0.95]], 0.0034, 0.003))]).flat()) },

    /* the shoulders and the high collar */
    { bone: "spine003", finish: "cloth", build: () => skin(SHAWL, { columns: 48, rows: 10 }) },
    own("spine003", BLUE, () => skin(COLLAR, { from: OPEN, to: Math.PI * 2 - OPEN, columns: 44, rows: 14 })), own("spine003", 0x6a7078, () => skin(COLLAR, { from: OPEN + 0.04, to: Math.PI * 2 - OPEN - 0.04, columns: 40, rows: 10, last: 0.72, lift: -0.006 })),
    { bone: "spine003", finish: "armor", build: () => join(
      edge(COLLAR, 0, 0.0065, { from: OPEN, to: Math.PI * 2 - OPEN, steps: 40 }), ...both((side) => line(COLLAR, [[side * OPEN, 0], [side * OPEN, 0.3], [side * OPEN, 0.65], [side * OPEN, 1]], 0.0065)), ...both((side) => [0.9, 1.4, 1.9, 2.4].map((angle, index) => line(COLLAR, [[side * angle, 0.5], [side * (angle + (index % 2 ? 0.4 : -0.25)), 0.75], [side * angle, 1]], 0.0028))).flat(),
      edge(SHAWL, 1, 0.006, { steps: 44 }), ...both((side) => [0.35, 0.8, 2.3].map((angle) => line(SHAWL, [[side * angle, 0.1], [side * angle, 0.5], [side * angle, 0.98]], 0.0045))).flat(),
      /* a broad necklace where the collar closes */
      ...both((side) => tube([[0, 1.43, 0.166], [side * 0.05, 1.462, 0.158], [side * 0.085, 1.51, 0.12], [side * 0.1, 1.55, 0.07]], [0.015, 0.014, 0.011, 0.006], 7)), standing(join(star(4, 0.036, 0.013, 0.01), ring(0.017, 0.005)), SHAWL, [0, 0.8], 0.02),
    ) },
    own("spine003", BROWN, () => join(...both((side) => turned([[0.001, 0.062], [0.045, 0.058], [0.088, 0.038], [0.115, 0.004], [0.118, -0.014]], 26).scale(1, 1, 1.05).rotateZ(side * -0.5).translate(side * 0.235, 1.488, -0.055)))),
    own("spine003", GOLD, () => join(...both((side) => join(ring(0.119, 0.0095).rotateX(Math.PI / 2).translate(0, -0.012, 0), ring(0.09, 0.0045).rotateX(Math.PI / 2).translate(0, 0.038, 0), ring(0.05, 0.004).rotateX(Math.PI / 2).translate(0, 0.057, 0), ...Array.from({ length: 16 }, (_, index) => box(0.007, 0.007, 0.026).translate(0, 0.022, 0.106).rotateY((index / 16) * Math.PI * 2))).scale(1, 1, 1.05).rotateZ(side * -0.5).translate(side * 0.235, 1.488, -0.055)))),

    /* bare arms with gold at the elbows and the wrists */
    ...bareArms(SKIN, 0.94),
    ...owns("forearm", BROWN, () => skin(FOREARM, { columns: 24 })),
    ...owns("forearm", GOLD, () => join(edge(FOREARM, 0, 0.0075), edge(FOREARM, 1, 0.0085), edge(FOREARM, 0.5, 0.004), ...[0.4, 1.7, 3.0, 4.3, 5.5].map((angle) => laid(frame([[0, 0.05], [0.022, 0], [0, -0.05], [-0.022, 0]], 0.0045), FOREARM, [angle, 0.5], 0, 0.003)), turned([[0.03, -0.075], [0.066, -0.05], [0.069, 0.04], [0.052, 0.07]], 18).rotateZ(Math.PI / 2).translate(0.475, 1.435, -0.068))),
    ...owns("forearm", PEARL, () => join(ball(0.027, 3).scale(1.2, 1, 0.6).translate(0.475, 1.435, -0.138), ball(0.018, 2).translate(0.505, 1.5, -0.075), ball(0.014, 2).scale(1, 0.6, 1).translate(0.68, 1.497, -0.068))),

    /* a belt with an eye of gold and a red stone */
    own("hips", BROWN, () => skin(BELT, { rows: 6, columns: 48, lift: 0.004 })),
    { bone: "hips", finish: "armor", build: () => join(edge(BELT, 0.04, 0.0065, { steps: 40, lift: 0.005 }), edge(BELT, 0.96, 0.0065, { steps: 40, lift: 0.005 }), standing(join(plate([[-0.092, 0], [-0.045, 0.034], [0, 0.046], [0.045, 0.034], [0.092, 0], [0.045, -0.034], [0, -0.046], [-0.045, -0.034]], 0.012), frame([[-0.098, 0], [-0.048, 0.038], [0, 0.05], [0.048, 0.038], [0.098, 0], [0.048, -0.038], [0, -0.05], [-0.048, -0.038]], 0.0055).translate(0, 0, 0.008), ring(0.02, 0.005).translate(0, 0, 0.012), ...both((side) => ring(0.0085, 0.003).translate(side * 0.046, 0, 0.012))), BELT, [0, 0.5], 0.014)) },
    own("hips", 0xd0202a, () => standing(ball(0.0145, 3).scale(1, 1, 0.6), BELT, [0, 0.5], 0.03), 0.5),

    /* the dark robe, with crossing lines near the ground */
    own("hips", BLUE, () => skin(ROBE, { columns: 88, rows: 24 })),
    { bone: "hips", finish: "armor", build: () => join(
      edge(ROBE, 0.995, 0.0062, { steps: 80, lift: 0.003 }), ...[0.93, 0.955].map((along) => edge(ROBE, along, 0.0028, { steps: 80, lift: 0.003 })), ...both((side) => [line(ROBE, [[side * 0.14, 0.62], [side * 0.26, 0.74], [side * 0.14, 0.86]], 0.003, 0.003), line(ROBE, [[side * 0.26, 0.56], [side * 0.14, 0.7], [side * 0.26, 0.82]], 0.003, 0.003), ...[0.62, 0.68, 0.76].map((along) => line(ROBE, [[side * 0.51, along], [side * 0.64, along - 0.008], [side * 0.8, along]], 0.003, 0.003))]).flat(),
    ) },
    { bone: "hips", finish: "cloth", build: () => join(...STRIPS.map(([middle, half, end]) => skin(ROBE, { from: middle - half, to: middle + half, last: end, columns: 6, rows: 20, lift: 0.011 })), ...COATS.map(([from, to]) => skin(COAT, { from, to, columns: 20, rows: 20 }))) },
    { bone: "hips", finish: "armor", build: () => join(
      ...STRIPS.flatMap(([middle, half, end]) => [...both((side) => line(ROBE, [0, 0.25, 0.5, 0.75, 1].map((part): Place => [middle + side * half, part * end]), 0.0052, 0.012)), edge(ROBE, end, 0.0052, { from: middle - half, to: middle + half, steps: 8, lift: 0.012 }), ...both((side) => line(ROBE, [[middle + side * half * 0.5, 0.02], [middle + side * half * 0.5, 0.2], [middle + side * half * 0.5, middle === 0 ? 0.84 : 0.34]], 0.0026, 0.013))]),
      ...[0.2, 0.29].map((along) => laid(ring(0.021, 0.0036), ROBE, [0, along], 0, 0.014)), line(ROBE, [[0, 0.02], [0, 0.18], [0, 0.4]], 0.0048, 0.013), ...[0.86, 0.9].map((along) => edge(ROBE, along, 0.003, { from: -0.12, to: 0.12, steps: 6, lift: 0.013 })), ...both((side) => laid(arc(0.034, side > 0 ? 1.6 : 0, 1.6), ROBE, [side * 0.03, 0.96], 0, 0.014)),
      ...COATS.flatMap(([from, to]) => [edge(COAT, 1, 0.0058, { from, to, steps: 20 }), ...[from, to].map((angle) => line(COAT, [0, 0.25, 0.5, 0.75, 1].map((along): Place => [angle, along]), 0.0058))]),
      /* the paths of the moons */
      ...COATS.flatMap(([from, to], index) => { const middle = (from + to) / 2; return [laid(arc(0.075, 0.6 + index, 2.4), COAT, [middle, 0.3], 0, 0.003), laid(arc(0.09, 3.4 + index, 2.2), COAT, [middle + 0.06, 0.52], 0, 0.003), laid(arc(0.07, index * 1.3, 3.2), COAT, [middle - 0.05, 0.8], 0, 0.003), line(COAT, [[from, 0.44], [middle, 0.4], [to, 0.47]], 0.003), line(COAT, [[from, 0.7], [middle, 0.66], [to, 0.62]], 0.003)]; }),
    ) },
    own("hips", MOON, () => join(...COATS.flatMap(([from, to], index) => { const middle = (from + to) / 2; return [laid(circle(0.045), COAT, [middle + 0.05, 0.24], 0, 0.002), laid(circle(0.028), COAT, [middle - 0.08, 0.55 + (index % 2) * 0.05], 0, 0.002), laid(circle(0.05), COAT, [middle + 0.04, 0.82], 0, 0.002)]; }))),
    /* a second circle leaves only a crescent of some of them */
    { bone: "hips", finish: "cloth", build: () => join(...COATS.map(([from, to], index) => laid(circle(0.025), COAT, [(from + to) / 2 - 0.045, 0.548 + (index % 2) * 0.05], 0, 0.0045))) },
  ],
};

/** Puts something flat onto the forehead. */
function onForehead<T extends ReturnType<typeof ball>>(shape: T, x: number, y: number): T {
  return shape.rotateX(-Math.asin(Math.min(1, (y - 1.692) / 0.157)) * 0.8).translate(...onHead(x, y)) as T;
}
