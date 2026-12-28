/*
 * Eparch: a tall gaunt demon of violet flesh and bone, with horns like torn wings, a spine that shows between its ribs and its hips, a skirt
 * of pleated skin and a sword made of a backbone. The places are read off the front view in docs/bosses/real_boss_models/eparch.png.
 */
import type { BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, surface, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { Color } from "three";
import { addAura, glowing, painted, rough } from "../creature.ts";
import { both, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";
import { mirrored, strands, type Point } from "./bones.ts";
import { frond } from "./serpent.ts";
import { jointed, type Pieces } from "./traced.ts";

type Surface = "flesh" | "bone" | "horn" | "skirt" | "dark" | "eyes" | "blade";

const FLESH: Gradient = [[0, 0x30182c], [0.35, 0x4c2644], [0.65, 0x6c3c68], [0.85, 0x8a5a90], [1, 0xb898cc]];
const HORN: [number, number] = [0x7a5490, 0x0c0914];

/** Lighter further up, as if the light came from there */
const flesh = (shape: BufferGeometry, from = 0, to = 3.1) => tinted(shape, (_x, y) => [(y - from) / (to - from), FLESH]);
const bone = (shape: BufferGeometry) => tinted(shape, (_x, y) => [y, [[0, 0x4a3054], [1.6, 0x705484], [2.4, 0x9478a8], [3, 0xccbcdc]]]);
const sinews = (points: Point[], radii: number[], seed: number, count = 5) => [flesh(tube(points, radii.map((radius) => radius * 0.72), 8)), ...strands(points, radii, seed, count).map((shape) => flesh(shape))];
/** Dark at its tip */
const claw = (points: Point[], radius: number) => {
  const [first, last] = [points[0], points.at(-1)!];
  const length = Math.hypot(...first.map((value, axis) => value - last[axis])) || 1;
  return tinted(tube(points, points.map((_, index) => (index === points.length - 1 ? 0.002 : radius * (1 - (index / points.length) * 0.6))), 6), (x, y, z) => [Math.hypot(x - first[0], y - first[1], z - first[2]) / length, [[0, 0x74507e], [0.4, 0x30203c], [0.75, 0x0e0a14]]]);
};
const ends = (points: Point[], width: number, facing: Point, teeth = 0, colors = HORN) => frond(points, width, facing, colors, { teeth, depth: 0.5, rows: 24, fold: 0.16, blunt: 0.72 });

function chest(): Pieces<Surface> {
  const ribs = both((side) => [0, 1, 2, 3, 4].map((index) => {
    const [y, wide] = [2.56 - index * 0.085, 0.27 - index * 0.022 - (index === 4 ? 0.03 : 0)];
    return bone(tube([[side * 0.03, y + 0.05, -0.15], [side * wide * 0.85, y + 0.04, -0.1], [side * wide, y - 0.02, 0.05], [side * wide * 0.62, y - 0.1, 0.17], [side * 0.05, y - 0.07 - index * 0.012, 0.2]], [0.026, 0.033, 0.033, 0.03, 0.018], 6));
  })).flat();
  const spine = Array.from({ length: 12 }, (_, index) => bone(ball(0.05, 1).scale(1.3, 0.75, 1.1).translate(0, 1.86 + index * 0.075, -0.06 - Math.sin((index / 11) * Math.PI) * 0.05 - (index > 5 ? 0.05 : 0))));
  return {
    flesh: [
      flesh(tube([[0, 1.9, -0.03], [0, 2.12, -0.03], [0, 2.32, -0.02], [0, 2.54, -0.02], [0, 2.7, -0.05]], [0.09, 0.07, 0.15, 0.2, 0.1], 12)),
      /* two muscles over the ribs, and cords that hold the neck */
      ...both((side) => [...strands([[side * 0.32, 2.62, 0.03], [side * 0.2, 2.5, 0.16], [side * 0.05, 2.4, 0.19]], [0.09, 0.09, 0.04], 41 + side, 6).map((shape) => flesh(shape, 1.2)), flesh(ball(0.13, 3).scale(1.1, 0.8, 0.7).translate(side * 0.15, 2.52, 0.1), 1.2)]).flat(),
      ...both((side) => [0, 1, 2].map((index) => flesh(tube([[side * (0.05 + index * 0.025), 2.9, 0.03 - index * 0.04], [side * (0.08 + index * 0.045), 2.76, 0.06 - index * 0.05], [side * (0.07 + index * 0.09), 2.6, 0.1 - index * 0.07]], [0.018, 0.016, 0.026], 5)))).flat(), flesh(tube([[0, 2.94, -0.02], [0, 2.78, -0.02], [0, 2.64, -0.02]], [0.065, 0.06, 0.09], 9)),
      ...both((side) => [0, 1, 2].map((index) => flesh(tube([[side * (0.06 + index * 0.03), 2.24, 0.1 - index * 0.06], [side * (0.045 + index * 0.02), 2.06, 0.05 - index * 0.04], [side * (0.08 + index * 0.05), 1.9, 0.08 - index * 0.06]], [0.024, 0.018, 0.026], 5)))).flat(),
    ],
    bone: [
      ...ribs, ...spine, ...both((side) => bone(tube([[side * 0.02, 2.62, 0.17], [side * 0.18, 2.68, 0.13], [side * 0.36, 2.72, 0.0]], [0.022, 0.03, 0.036], 6))), bone(tube([[0, 2.62, 0.18], [0, 2.46, 0.22], [0, 2.32, 0.2]], [0.026, 0.034, 0.008], 6)),
      /* the hips flare out like wings */
      ...both((side) => [bone(tube([[side * 0.03, 1.86, 0.1], [side * 0.17, 1.96, 0.11], [side * 0.32, 2.04, 0.04], [side * 0.4, 2.0, -0.04]], [0.04, 0.055, 0.045, 0.012], 7)), bone(tube([[side * 0.03, 1.88, -0.1], [side * 0.2, 1.98, -0.12], [side * 0.36, 1.99, -0.05]], [0.04, 0.05, 0.03], 7))]).flat(),
    ],
    horn: [
      ...both((side) => [claw([[side * 0.3, 2.04, 0.05], [side * 0.42, 2.12, 0.05], [side * 0.45, 2.22, 0.03]], 0.035), claw([[side * 0.36, 2.0, -0.03], [side * 0.48, 2.02, -0.04], [side * 0.54, 2.1, -0.05]], 0.03), claw([[side * 0.26, 2.36, 0.06], [side * 0.34, 2.32, 0.1], [side * 0.36, 2.24, 0.12]], 0.026)]).flat(),
      ...Array.from({ length: 9 }, (_, index) => claw([[0, 2.68 - index * 0.09, -0.16], [0, 2.71 - index * 0.09, -0.25], [0, 2.67 - index * 0.09, -0.33]], 0.026)),
    ],
    /* the hollow below the ribs */
    dark: [ball(0.1, 2).scale(0.95, 1.1, 0.7).translate(0, 2.2, 0.06)],
  };
}

function head(): Pieces<Surface> {
  return {
    bone: [
      bone(ball(0.115, 3).scale(0.95, 1.05, 1.1).translate(0, 3.06, 0.02)), bone(tube([[0, 3.04, 0.11], [0, 2.95, 0.12], [0, 2.87, 0.11]], [0.075, 0.056, 0.03], 9)),
      ...both((side) => [bone(tube([[side * 0.012, 3.06, 0.135], [side * 0.055, 3.075, 0.13], [side * 0.105, 3.12, 0.07]], [0.014, 0.024, 0.02], 6)), bone(ball(0.034, 2).translate(side * 0.066, 2.98, 0.098)), ...[0, 1].map((row) => bone(tube([[side * 0.03, 3.11 + row * 0.035, 0.13 - row * 0.03], [side * 0.07, 3.13 + row * 0.04, 0.09 - row * 0.03], [side * 0.12, 3.17 + row * 0.03, 0.02 - row * 0.03]], [0.01, 0.015, 0.012], 5)))]).flat(),
      ...[-2, -1, 0, 1, 2].map((index) => bone(ball(0.0085, 1).scale(1, 1.7, 1).translate(index * 0.014, 2.918, 0.17 - Math.abs(index) * 0.006))),
    ],
    dark: [...both((side) => ball(0.027, 2).scale(1.2, 0.8, 0.6).translate(side * 0.043, 3.032, 0.128)), ball(0.02, 1).scale(1.7, 0.45, 0.6).translate(0, 2.9, 0.15)],
    eyes: both((side) => ball(0.009, 1).translate(side * 0.043, 3.03, 0.145)),
    flesh: both((side) => [0, 1].map((index) => flesh(tube([[side * 0.08, 2.98, 0.04], [side * (0.15 + index * 0.03), 2.92 - index * 0.04, 0.0], [side * (0.13 + index * 0.05), 2.78, -0.02]], [0.026, 0.016, 0.02], 5)))).flat(),
    horn: both((side) => [
      /* a broad one like a torn wing, a thin one inside of it and thorns below them */
      ends(mirrored([[0.07, 3.08, -0.01], [0.24, 3.22, -0.03], [0.44, 3.46, -0.05], [0.84, 3.7, -0.08]], side), 0.3, [0, 0, 1], 7), ends(mirrored([[0.05, 3.1, 0.02], [0.2, 3.2, 0.0], [0.4, 3.42, -0.03]], side), 0.16, [0, 0.2, 1], 0, [0xb8a4cc, 0x2c1c3c]),
      claw(mirrored([[0.05, 3.14, 0.02], [0.13, 3.28, 0.02], [0.13, 3.42, 0.02], [0.07, 3.6, 0.02]], side), 0.04), claw(mirrored([[0.12, 3.04, -0.02], [0.28, 3.06, -0.05], [0.4, 3.08, -0.06], [0.5, 3.2, -0.07]], side), 0.045), claw(mirrored([[0.11, 2.98, -0.02], [0.22, 2.94, -0.04], [0.33, 2.98, -0.05]], side), 0.034),
      ...[0, 1, 2].map((index) => claw(mirrored([[0.36 + index * 0.12, 3.32 + index * 0.1, -0.04], [0.46 + index * 0.12, 3.3 + index * 0.1, -0.05], [0.53 + index * 0.12, 3.34 + index * 0.1, -0.06]], side), 0.022)),
    ]).flat(),
  };
}

/** The shoulder with a fan of dark blades: to the side on the right, high up on the left */
function shoulder(side: 1 | -1): Pieces<Surface> {
  const [x, y, z]: Point = [side * 0.42, 2.66, -0.02];
  const turns = side < 0 ? [-0.35, -0.1, 0.16, 0.42, 0.75, 1.15] : [0.2, 0.42, 0.62, 0.82, 1.02, 1.3];
  return {
    flesh: [flesh(ball(0.13, 3).scale(1.2, 0.9, 1).translate(x, y, z)), ...[-0.12, -0.04, 0.04, 0.12].map((back) => flesh(tube([[x - side * 0.2, y + 0.05, z + back * 0.8], [x, y + 0.14, z + back * 1.1], [x + side * 0.14, y + 0.04, z + back * 1.2], [x + side * 0.1, y - 0.16, z + back * 0.8]], [0.02, 0.046, 0.046, 0.012], 6))), ...turns.map((turn) => flesh(tube([[x - side * 0.08, y, z + 0.1], [x + side * Math.cos(turn) * 0.16, y + Math.sin(turn) * 0.16 + 0.03, z + 0.12], [x + side * Math.cos(turn) * 0.34, y + Math.sin(turn) * 0.34, z + 0.03]], [0.02, 0.036, 0.006], 5), 1.2))],
    horn: [
      ...turns.map((turn, index) => {
        const length = (side < 0 ? 0.62 - index * 0.05 : 0.38 + index * 0.055) + (index % 2) * 0.05;
        const [dx, dy] = [side * Math.cos(turn), Math.sin(turn)];
        return ends([[x, y, z + 0.02], [x + dx * length * 0.5, y + dy * length * 0.5 + 0.05, z], [x + dx * length, y + dy * length + 0.02, z - 0.04]], 0.2, [0, 0.3, 1], 4);
      }),
      claw([[x + side * 0.05, y + 0.12, z], [x + side * 0.1, y + 0.24, z + 0.02], [x + side * 0.02, y + 0.36, z + 0.03]], 0.034), claw([[x - side * 0.05, y + 0.12, z + 0.02], [x - side * 0.06, y + 0.22, z + 0.03], [x - side * 0.1, y + 0.3, z + 0.03]], 0.026),
    ],
  };
}

/** A hand with thin fingers and long nails */
function hand([x, y, z]: Point, reach: Point): Pieces<Surface> {
  const fingers = [-1.5, -0.5, 0.5, 1.5].map((index): Point[] => [[x + index * 0.014, y, z + index * 0.018], [x + index * 0.024 + reach[0] * 0.09, y + reach[1] * 0.09, z + index * 0.03 + reach[2] * 0.09], [x + index * 0.026 + reach[0] * 0.17, y + reach[1] * 0.17, z + index * 0.034 + reach[2] * 0.17]]);
  return { flesh: [flesh(ball(0.05, 2).scale(1, 1.2, 1.1).translate(x, y, z), 0.6, 2.4), ...fingers.map((points) => flesh(tube(points, [0.02, 0.018, 0.014], 5), 0.6, 2.4))], horn: fingers.map(([, middle, end]) => claw([end, [end[0] + reach[0] * 0.06, end[1] + reach[1] * 0.06, end[2] + reach[2] * 0.06 + 0.01], [end[0] * 2 - middle[0] + reach[0] * 0.03, end[1] * 2 - middle[1], end[2] * 2 - middle[2] + 0.02]], 0.015)) };
}

function arm(side: 1 | -1): Pieces<Surface>[] {
  const line: Point[] = side < 0 ? [[-0.43, 2.62, -0.02], [-0.5, 2.02, -0.05], [-0.54, 1.52, 0.18]] : [[0.43, 2.6, -0.02], [0.8, 2.1, -0.08], [0.44, 1.74, 0.16]];
  const [from, elbow, wrist] = line;
  const spur = (out: Point, radius: number) => claw([elbow, [elbow[0] + out[0] * 0.5, elbow[1] + out[1] * 0.4, elbow[2] + out[2] * 0.5], [elbow[0] + out[0], elbow[1] + out[1], elbow[2] + out[2]]], radius);
  return [
    { flesh: [...sinews([from, elbow], [0.085, 0.055], 50 + side, 6), ...sinews([elbow, wrist], [0.062, 0.038], 52 + side, 5)], bone: [bone(tube([[elbow[0] + side * 0.03, elbow[1] + 0.02, elbow[2] - 0.03], [(elbow[0] + wrist[0]) / 2 + side * 0.04, (elbow[1] + wrist[1]) / 2, (elbow[2] + wrist[2]) / 2 - 0.02], [wrist[0], wrist[1] + 0.03, wrist[2]]], [0.03, 0.03, 0.012], 6))], horn: [spur([side * 0.14, 0.2, -0.05], 0.045), spur([side * 0.18, 0.05, -0.04], 0.038), spur([side * 0.12, -0.08, -0.06], 0.03), spur([-side * 0.06, 0.14, -0.13], 0.03)] },
    hand(wrist, side < 0 ? [-0.1, -0.7, 0.4] : [-0.45, -0.8, 0.2]),
  ];
}

/** A backbone as a sword: the edge has thorns on both sides, and its guard are the wings of a hip */
function sword(): Pieces<Surface> {
  const [hx, hy, hz]: Point = [-0.55, 1.42, 0.24];
  const [dx, dy, dz] = [-0.62, -0.26, 0.74];
  const at = (far: number, up = 0, aside = 0): Point => [hx + dx * far + aside * 0.77, hy + dy * far + up * 0.96, hz + dz * far + up * 0.25 + aside * 0.64];
  const paint = (shape: BufferGeometry) => tinted(shape, (x, _y, z) => [Math.hypot(x - hx, z - hz), [[0, 0x5c3448], [0.4, 0x7c5c98], [1.1, 0x5c4490], [1.7, 0x30247c]]]);
  return {
    blade: [
      paint(tube([at(-0.16), at(0.1), at(0.2)], [0.022, 0.024, 0.04], 7)), paint(tube([at(0.16), at(0.34), at(0.8), at(1.3), at(1.62), at(1.72)], [0.05, 0.075, 0.062, 0.05, 0.05, 0.02], 6)),
      ...Array.from({ length: 15 }, (_, index) => paint(tube([at(0.32 + index * 0.092, 0.095 - index * 0.002, 0.012), at(0.3 + index * 0.092, 0, 0.055), at(0.32 + index * 0.092, -0.095 + index * 0.002, 0.012)], [0.016, 0.03, 0.016], 5))),
    ],
    horn: [
      ...both((side) => [0, 1, 2].map((index) => claw([at(0.24, side * 0.04), at(0.2 + index * 0.05, side * (0.13 + index * 0.02)), at(0.06 + index * 0.11, side * (0.24 - index * 0.02))], 0.036))).flat(),
      ...both((side) => Array.from({ length: 7 }, (_, index) => claw([at(0.42 + index * 0.18, side * 0.06), at(0.47 + index * 0.18, side * 0.12), at(0.54 + index * 0.18, side * (0.18 + (index % 2) * 0.05))], 0.028))).flat(), claw([at(1.6, 0.03), at(1.75, 0.07), at(1.86, 0.17)], 0.034), claw([at(1.62, -0.02), at(1.76, -0.05), at(1.88, -0.12)], 0.034), claw([at(1.66), at(1.8, 0.01), at(1.94, 0.02)], 0.03),
    ],
  };
}

/** Pleated skin that hangs from the hip to the ground and ends in points */
function drape(side: 1 | -1, from: Point, to: Point, wide: [top: number, bottom: number], turn: number, seed: number, colors: [number, number]): BufferGeometry {
  const random = createRandom(seed);
  const [low, high] = [new Color(colors[1]), new Color(colors[0])];
  const teeth = Array.from({ length: 10 }, () => random());
  return surface(36, 22, (u, v) => {
    const torn = 1 - 0.2 * teeth[Math.min(9, Math.floor(u * 10))] * Math.abs(Math.sin(u * Math.PI * 10)) - (1 - u) * 0.2;
    const down = v * torn;
    const bow = Math.sin(down * Math.PI) * 0.12;
    const width = wide[0] + (wide[1] - wide[0]) * down ** 0.8;
    const across = (u - 0.35) * width;
    const pleat = Math.sin(u * 34) * 0.022 * (0.4 + down) + Math.sin(u * Math.PI) * 0.09 * down;
    const [x, y, z] = [0, 1, 2].map((axis) => from[axis] + (to[axis] - from[axis]) * down);
    const place: Point = [x + side * (Math.cos(turn) * across + Math.sin(turn) * pleat + bow), y, z - Math.sin(turn) * across + Math.cos(turn) * pleat];
    return [place, high.clone().lerp(low, down ** 1.2).multiplyScalar(0.82 + 0.26 * Math.sin(u * 34))];
  });
}

/** The plate of bones that hangs down between the legs, with thorns at its sides and two long ones at its end */
function apron(): Pieces<Surface> {
  const at = (part: number): Point => [0, 1.86 - part * 1.24, 0.17 + Math.sin(part * 2) * 0.06];
  return {
    bone: Array.from({ length: 13 }, (_, index) => { const [, y, z] = at(index / 13); const wide = 0.13 - index * 0.0035; return bone(tube([[-wide, y + 0.045, z - 0.03], [-wide * 0.5, y - 0.015, z + 0.02], [0, y - 0.045, z + 0.04], [wide * 0.5, y - 0.015, z + 0.02], [wide, y + 0.045, z - 0.03]], [0.014, 0.04, 0.05, 0.04, 0.014], 6)); }),
    flesh: [flesh(tube([at(0), at(0.3), at(0.7), at(1)], [0.09, 0.075, 0.065, 0.04], 8))],
    horn: [
      ...both((side) => [0, 1, 2, 3, 4, 5, 6].map((index) => { const [, y, z] = at(0.32 + index * 0.1); return claw([[side * 0.08, y, z], [side * 0.15, y - 0.005, z], [side * 0.21, y + 0.02 * (index % 2), z]], 0.026); })).flat(),
      ...both((side) => claw([[side * 0.05, 0.66, 0.22], [side * 0.065, 0.52, 0.23], [side * 0.06, 0.32, 0.22]], 0.032)),
    ],
  };
}

function leg(side: 1 | -1): Pieces<Surface> {
  const [hip, knee, ankle] = mirrored([[0.17, 1.88, 0], [0.27, 1.12, 0.1], [0.4, 0.22, -0.06]], side);
  const [x, y, z] = ankle;
  const toes = [-0.65, -0.1, 0.45, 0.95].map((turn) => {
    const [dx, dz] = [Math.sin(turn * side + side * 0.15), Math.cos(turn)];
    const points: Point[] = [[x, y - 0.06, z + 0.02], [x + dx * 0.11, y - 0.1, z + dz * 0.13], [x + dx * 0.19, y - 0.18, z + dz * 0.23]];
    return { flesh: flesh(tube(points, [0.05, 0.036, 0.027], 6), -0.4, 1.6), horn: claw([points[2], [points[2][0] + dx * 0.06, 0.06, points[2][2] + dz * 0.07], [points[2][0] + dx * 0.1, 0.0, points[2][2] + dz * 0.12]], 0.024) };
  });
  return {
    flesh: [...sinews([hip, mid(hip, knee, 0.03), knee], [0.12, 0.1, 0.066], 60 + side, 7), ...sinews([knee, mid(knee, ankle, -0.05), ankle], [0.066, 0.075, 0.042], 62 + side, 6), flesh(ball(0.07, 2).translate(x, y - 0.06, z)), ...toes.map((toe) => toe.flesh)],
    bone: [bone(ball(0.066, 2).scale(1, 1.3, 0.8).translate(knee[0], knee[1] + 0.02, knee[2] + 0.045)), bone(tube([[knee[0], knee[1] - 0.04, knee[2] + 0.06], [(knee[0] + x) / 2, (knee[1] + y) / 2, (knee[2] + z) / 2 + 0.07], [x, y + 0.04, z + 0.045]], [0.02, 0.028, 0.012], 6))],
    horn: [...toes.map((toe) => toe.horn), claw([[knee[0], knee[1] + 0.06, knee[2] + 0.08], [knee[0] + side * 0.01, knee[1] + 0.14, knee[2] + 0.16], [knee[0] + side * 0.02, knee[1] + 0.25, knee[2] + 0.17]], 0.03), claw([[x, y + 0.06, z - 0.03], [x, y + 0.1, z - 0.12], [x, y + 0.2, z - 0.17]], 0.028), ...[0, 1, 2].map((index) => claw([[x - side * (0.04 - index * 0.004), 0.42 + index * 0.16, 0], [x - side * 0.1, 0.44 + index * 0.16, 0], [x - side * 0.13, 0.5 + index * 0.16, 0]], 0.016))],
  };
}
const mid = (a: Point, b: Point, forward: number): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + forward];

export function eparch(scale: number): Sculpture {
  const skin = { contrast: 0.9, depth: 1.1, grain: [1, 0.35, 1] as Point };
  const materials = {
    flesh: painted({ roughness: 0.45, metalness: 0.12 }, skin), bone: painted({ roughness: 0.5 }, { contrast: 0.8, depth: 1 }), horn: painted({ roughness: 0.42, metalness: 0.15 }, { contrast: 0.8, grain: [1, 0.4, 1] }),
    skirt: painted({ roughness: 0.6 }, { contrast: 0.5, grain: [1, 0.12, 1] }), blade: painted({ roughness: 0.4, emissive: 0x2a10a0, emissiveIntensity: 0.22 }, { contrast: 0.8 }), dark: rough(0x22091a, { roughness: 0.7 }), eyes: glowing(0xffd8f0, 1.8),
  };
  for (const material of [materials.flesh, materials.bone, materials.horn, materials.blade]) {
    material.color.set(material === materials.bone ? 0xe0d4e4 : 0x9c8ca8);
    addAura(material, 0x6a48d8, 0.16);
  }
  materials.skirt.color.set(0xb0a0b4);
  const part = jointed<Surface>(materials);
  const waist: Point = [0, 2, 0];
  const [pale, violet]: [number, number][] = [[0x7c6878, 0xb0a4ac], [0x84687c, 0x4e3058]];
  return new Sculpture({
    height: 3.4,
    limbs: [
      ...both((side): Limb => part([side * 0.17, 1.88, 0], stepping(side > 0 ? 0 : 1, 0.3), leg(side))),
      part([0, 1.86, 0.17], (limb, { time, stride }) => void (limb.rotation.x = -0.02 + Math.sin(time * 1.1) * 0.02 - Math.abs(Math.sin(stride * Math.PI)) * 0.1), apron()),
      ...both((side): Limb => part([side * 0.26, 1.96, 0], waving("z", 0.02, 0.9, side), { skirt: [drape(side, [side * 0.24, 1.98, 0.07], [side * 0.66, 0.06, 0.2], [0.24, 0.62], 0.75, 70 + side, violet), drape(side, [side * 0.2, 1.96, -0.1], [side * 0.36, 0.3, -0.36], [0.26, 0.56], 2.6, 72 + side, pale)] })),
      {
        at: waist, motion: waving("y", 0.04, 0.8), shapes: [], limbs: [
          part([0, 2.1, 0], waving("x", 0.02, 1.2), chest(), waist),
          part([0, 2.86, 0], nodding(0.25), head(), waist),
          ...both((side): Limb => {
            const joint: Point = [side * 0.43, 2.62, -0.02];
            return { ...part(joint, undefined, shoulder(side), waist), limbs: [{ at: [0, 0, 0], motion: striking(side, side < 0 ? 1.3 : 0.6), shapes: [...arm(side), ...(side < 0 ? [sword()] : [])].flatMap((pieces) => part(joint, undefined, pieces).shapes) }] };
          }),
        ],
      },
    ],
  }, scale);
}
