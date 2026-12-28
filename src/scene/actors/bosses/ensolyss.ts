/*
 * Ensolyss of the Endless Torment: a snake of roots and scales with the chest and the arms of a man, a pale face like a skull, wings of
 * dead leaves and branches on its back, and a burning blade of green in each hand. After docs/bosses/real_boss_models/ensolyss.png.
 */
import type { BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { addAura, glowing, painted, rough } from "../creature.ts";
import { all, both, nodding, Sculpture, striking, waving, type Limb } from "../sculpture.ts";
import { mirrored, strands, type Point } from "./bones.ts";
import { frond, Spine } from "./serpent.ts";
import { jointed, vein, type Pieces } from "./traced.ts";

type Surface = "hide" | "leaves" | "light" | "core" | "blade" | "dark" | "sinew";

const SCALES = [0x5c6a48, 0x66744e, 0x4e5e44, 0x727c58, 0x48584a, 0x5a6c52];
const BARK: Gradient = [[-1, 0x3c4430], [0, 0x5c6848], [1, 0x7c8664]];
const LEAF: [number, number] = [0x24331f, 0x6c7c50];
const WITHERED: [number, number] = [0x1c2a1c, 0x4c5c3c];
const TWIG: Gradient = [[0, 0x3a3424], [1, 0x6a6448]];

const bark = (shape: BufferGeometry, middle = 1, size = 1) => tinted(shape, (_x, y) => [(y - middle) / size, BARK]);
const twig = (points: Point[], radius: number) => tinted(tube(points, points.map((_, index) => (index === points.length - 1 ? 0.002 : radius * (1 - (index / points.length) * 0.7))), 5), (_x, y) => [y - 2, TWIG]);

/** From the waist down and once around itself, with the tail raised at its right side */
const BODY = new Spine(
  [[0, 1.74, -0.03], [0, 1.3, 0], [0, 0.82, 0.14], [0, 0.4, 0.38], [0.36, 0.3, 0.36], [0.72, 0.29, 0.02], [0.6, 0.29, -0.42], [0.08, 0.28, -0.66], [-0.46, 0.26, -0.56], [-0.8, 0.23, -0.2], [-0.86, 0.4, 0.06], [-0.74, 0.76, 0.1], [-0.8, 1.04, 0.1], [-0.99, 1.09, 0.1], [-1.08, 1.0, 0.1]],
  [0.2, 0.33, 0.41, 0.43, 0.37, 0.32, 0.3, 0.27, 0.24, 0.21, 0.17, 0.12, 0.08, 0.05, 0.004], [0, 0, -1],
);

function snake(): Pieces<Surface> {
  const random = createRandom(31);
  /* ridges like roots that run down over the belly */
  const roots = Array.from({ length: 13 }, (_, index) => {
    const angle = Math.PI + (index / 12 - 0.5) * 1.5;
    return bark(tube(Array.from({ length: 9 }, (_, step): Point => BODY.place(0.005 + step * 0.043, Math.PI + (angle - Math.PI) * (0.4 + step * 0.09), 0.004 + (index % 2) * 0.012).toArray() as Point), [0.016, 0.03, 0.028, 0.03, 0.03, 0.03, 0.026, 0.02, 0.003], 5), 1, 0.8);
  });
  const thorns = Array.from({ length: 26 }, (_, index) => {
    const [part, angle] = [0.08 + (index / 26) * 0.86, (random() - 0.5) * 2.6];
    const [from, up] = [BODY.place(part, angle), BODY.place(part + 0.012, angle, 0.1 + random() * 0.1)];
    const tip = BODY.place(part + 0.035, angle * 1.1, 0.16 + random() * 0.12);
    return twig([from.toArray() as Point, up.toArray() as Point, tip.toArray() as Point], 0.016);
  });
  /* leaves that grow out of its sides */
  const leaves = ([[0.06, 1.7, 0.42], [0.05, -1.7, 0.4], [0.12, 1.2, 0.36], [0.13, -1.25, 0.34], [0.32, 0.5, 0.4], [0.45, -0.3, 0.34], [0.58, 0.4, 0.3], [0.19, 2.0, 0.26], [0.2, -2.0, 0.3]] as const).map(([part, angle, length], index) => {
    const [from, middle, end] = [BODY.place(part, angle, -0.02), BODY.place(part + 0.02, angle, length * 0.55), BODY.place(part - 0.01, angle + 0.2, length)];
    return frond([from, middle, end].map((point) => point.toArray() as Point), 0.2, BODY.frame(part).along.toArray() as Point, index % 2 ? LEAF : [0x1c5a40, 0x6c9c6c], { teeth: 5, depth: 0.4, rows: 14 });
  });
  const glow = ([[0.27, 2.55], [0.29, -2.5], [0.24, 2.2], [0.34, 1.9], [0.4, 2.3], [0.5, 1.8]] as const).map(([part, angle], index) => vein([0, 0.02, 0.04, 0.06, 0.075].map((step): Point => BODY.place(part + step, angle + Math.sin(step * 90 + index) * 0.16, 0.012).toArray() as Point), [0.02, 0.02, 0.02, 0.02, 0.02], 0, index + 3, 0.016));
  return {
    hide: [bark(BODY.skin(16, 90, -0.012), 0.7, 0.9), BODY.scales({ rows: 84, count: 17, colors: SCALES, reach: 2.45, lift: 0.024, seed: 32, from: 0.02, to: 0.97, long: 1.8 }), ...BODY.belly({ count: 46, from: 0.34, to: 0.95, color: 0x8a9470, dark: 0x343c2a }), ...roots],
    sinew: thorns, leaves, light: glow,
  };
}

function torso(): Pieces<Surface> {
  const chest = new Spine([[0, 1.5, -0.02], [0, 1.68, -0.02], [0, 1.88, 0.0], [0, 2.08, -0.02], [0, 2.24, -0.06]], [0.3, 0.335, 0.33, 0.36, 0.17], [0, 0, -1], 0.68);
  const creases = Array.from({ length: 15 }, (_, index) => {
    const angle = (index / 14 - 0.5) * Math.PI * 1.35;
    const out = (reach: number): Point => { const [x, y] = [Math.sin(angle) * reach, 1.74 + Math.cos(angle) * reach * 0.95]; return [x, y, 0.235 - x * x * 0.75 - Math.max(0, y - 2) * 0.35]; };
    return tinted(tube([out(0.03), out(0.14), out(0.26), out(0.36)], [0.012, 0.026, 0.036, 0.008], 5), () => [0, [[0, 0x4c4c44], [1, 0x5c5c50]]]);
  });
  return {
    hide: [bark(chest.skin(18, 20), 1.9, 0.4), chest.scales({ rows: 9, count: 13, colors: SCALES, reach: 1.7, lift: 0.03, seed: 33, long: -1.6 }), ...both((side) => bark(ball(0.17, 3).scale(1.15, 0.8, 0.62).translate(side * 0.165, 2.03, 0.13), 2, 0.2))],
    sinew: creases,
    light: both((side) => [
      vein([[side * 0.12, 2.2, 0.16], [side * 0.26, 2.16, 0.17], [side * 0.36, 2.06, 0.13], [side * 0.37, 1.92, 0.12]], [0.02, 0.02, 0.02, 0.02], 0, side + 7, 0.02), vein([[side * 0.3, 1.78, 0.12], [side * 0.27, 1.64, 0.17], [side * 0.3, 1.5, 0.18], [side * 0.26, 1.36, 0.22]], [0.02, 0.02, 0.02, 0.02], 0, side + 9, 0.022),
    ]).flat(),
    /* the light that drips from its jaw onto its chest */
    core: [tinted(tube([[0, 2.36, 0.15], [0, 2.26, 0.19], [0.005, 2.16, 0.215]], [0.03, 0.016, 0.009], 7), () => [0, [[0, 0xffffff], [1, 0xffffff]]]), tube([[-0.035, 2.4, 0.16], [-0.04, 2.31, 0.17], [-0.03, 2.22, 0.19]], [0.014, 0.01, 0.003], 6)].map((shape) => (shape.deleteAttribute("color"), shape)),
    /* a collar of short leaves */
    leaves: Array.from({ length: 16 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      return frond([[x * 0.13, 2.26, z * 0.1 - 0.03], [x * 0.24, 2.3, z * 0.17 - 0.03], [x * 0.33, 2.22 + (index % 3) * 0.05, z * 0.23 - 0.03]], 0.12, [0, 1, 0], [0x1f5a3c, 0x6c9c5c], { rows: 8, teeth: 3 });
    }),
  };
}

/** The wings: broad leaves with torn ends low at the sides, long ones above, and bare branches behind them */
function wing(side: 1 | -1): Pieces<Surface> {
  const random = createRandom(35 + side);
  const from: Point = [0.12, 2.16, -0.2];
  const leaves: BufferGeometry[] = [];
  for (let index = 0; index < 13; index++) {
    const turn = -0.55 + (index / 12) * 1.95;
    const length = 0.62 + random() * 0.24 + (index > 8 ? 0.12 : 0);
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    const depth = -0.12 - random() * 0.24;
    leaves.push(frond(mirrored([from, [from[0] + x * length * 0.45, from[1] + y * length * 0.45 + 0.04, from[2] + depth * 0.6], [from[0] + x * length * 0.85, from[1] + y * length * 0.85 + 0.07, from[2] + depth], [from[0] + x * length * 1.05 - y * 0.08, from[1] + y * length * 1.05 + 0.2, from[2] + depth]], side), 0.26 + random() * 0.1, [0.1 * side, 0.1, 1], index % 3 ? LEAF : WITHERED, { teeth: 6, depth: 0.55, rows: 26, blunt: 0.8 }));
  }
  const branches = Array.from({ length: 15 }, (_, index) => {
    const turn = 0.45 + (index / 14) * 1.0 + random() * 0.1;
    const length = 0.95 + random() * 0.45;
    const [x, y] = [Math.cos(turn) * length, Math.sin(turn) * length];
    const depth = -0.1 - random() * 0.35;
    const points: Point[] = [from, [from[0] + x * 0.35, from[1] + y * 0.32, from[2] + depth * 0.5], [from[0] + x * 0.7 + 0.03, from[1] + y * 0.68, from[2] + depth], [from[0] + x, from[1] + y + (random() - 0.5) * 0.1, from[2] + depth]];
    const [ax, ay, az] = points[2];
    return [twig(mirrored(points, side), 0.022), twig(mirrored([[ax, ay, az], [ax + 0.08 + random() * 0.1, ay + 0.1, az], [ax + 0.1 + random() * 0.16, ay + 0.24 + random() * 0.1, az - 0.03]], side), 0.01)];
  }).flat();
  return { leaves, sinew: branches };
}

/** A long pale face with a crown of small bumps and ears like leaves */
function head(): Pieces<Surface> {
  const pale: Gradient = [[2.3, 0x5c7048], [2.42, 0x8c9c54], [2.56, 0xd4dc98], [2.7, 0x98a860]];
  const paint = (shape: BufferGeometry) => tinted(shape, (_x, y) => [y, pale]);
  return {
    hide: [
      paint(tube([[0, 2.68, -0.02], [0, 2.6, 0.05], [0, 2.48, 0.09], [0, 2.36, 0.12], [0, 2.29, 0.12]], [0.075, 0.13, 0.112, 0.074, 0.03], 12)), paint(ball(0.13, 3).scale(1, 1, 1.1).translate(0, 2.55, -0.02)), bark(tube([[0, 2.16, -0.05], [0, 2.32, -0.02], [0, 2.44, 0.0]], [0.12, 0.09, 0.09], 10), 2.3, 0.2),
      ...both((side) => [paint(ball(0.05, 2).scale(0.9, 0.8, 0.8).translate(side * 0.082, 2.48, 0.1)), paint(tube([[side * 0.015, 2.6, 0.175], [side * 0.06, 2.61, 0.17], [side * 0.115, 2.57, 0.11]], [0.012, 0.022, 0.01], 6))]).flat(),
      ...[-0.07, -0.035, 0, 0.035, 0.07].map((x) => paint(ball(0.024, 1).scale(1, 1.4, 1).translate(x, 2.695 - Math.abs(x) * 0.5, 0.02))), paint(tube([[0, 2.6, 0.18], [0, 2.5, 0.2], [0, 2.44, 0.195]], [0.012, 0.018, 0.02], 6)),
    ],
    dark: both((side) => ball(0.052, 2).scale(1.15, 0.8, 0.6).rotateZ(side * 0.4).translate(side * 0.058, 2.545, 0.122)),
    light: both((side) => ball(0.026, 2).scale(1.35, 0.5, 0.5).rotateZ(side * 0.45).translate(side * 0.058, 2.545, 0.153)),
    leaves: both((side) => [frond([[side * 0.1, 2.56, -0.02], [side * 0.22, 2.64, -0.05], [side * 0.27, 2.78, -0.08]], 0.12, [0, 0, 1], [0x5c6a3c, 0xb8bc80], { rows: 10 }), ...[0, 1, 2].map((index) => frond([[side * 0.08, 2.6 - index * 0.04, -0.08], [side * (0.2 + index * 0.04), 2.8 - index * 0.1, -0.16], [side * (0.26 + index * 0.1), 3.05 - index * 0.17, -0.22]], 0.1, [0, 0, 1], LEAF, { rows: 12, teeth: 3 }))]).flat(),
    sinew: both((side) => [twig([[side * 0.05, 2.66, -0.04], [side * 0.1, 2.9, -0.1], [side * 0.08, 3.16, -0.14]], 0.014), twig([[side * 0.08, 2.64, -0.06], [side * 0.2, 2.86, -0.12], [side * 0.2, 3.2, -0.2]], 0.014)]).flat(),
  };
}

function arm(side: 1 | -1): Pieces<Surface> {
  const [shoulder, elbow, wrist, hand] = mirrored([[0.38, 2.08, -0.04], [0.62, 1.8, 0.0], [0.92, 1.62, 0.2], [1.0, 1.6, 0.27]], side);
  const flesh: Gradient = [[1.5, 0x8a8058], [1.8, 0x7c7850], [2.1, 0x56664a]];
  const paint = (shape: BufferGeometry) => tinted(shape, (_x, y) => [y, flesh]);
  const [hx, hy, hz] = hand;
  /* a blade that curves up and outwards, with teeth like flames */
  const line = mirrored([[1.0, 1.52, 0.27], [1.1, 1.72, 0.27], [1.24, 1.94, 0.24], [1.36, 2.2, 0.2], [1.38, 2.56, 0.14]], side);
  const flames = [0.14, 0.28, 0.42, 0.56, 0.7].map((part, index) => {
    const at = Math.floor(part * 4);
    const rest = part * 4 - at;
    const [x, y, z] = [0, 1, 2].map((axis) => line[at][axis] + (line[at + 1][axis] - line[at][axis]) * rest);
    return frond([[x, y, z], [x + side * 0.12, y + 0.02, z], [x + side * (0.19 - index * 0.012), y + 0.15, z]], 0.13, [0, 0, 1], [0x0c3004, 0x8ce020], { rows: 8 });
  });
  return {
    hide: [paint(tube([shoulder, elbow, wrist, hand], [0.15, 0.1, 0.07, 0.066], 10)), ...strands([shoulder, elbow], [0.15, 0.1], 36 + side, 5).map(paint), ...strands([elbow, wrist], [0.1, 0.066], 38 + side, 5).map(paint), paint(ball(0.17, 3).scale(1, 0.95, 0.9).translate(...shoulder)), paint(ball(0.075, 2).translate(hx, hy, hz)), ...[0, 1, 2, 3].map((finger) => paint(tube([[hx - side * 0.02, hy + 0.045 - finger * 0.03, hz + 0.05], [hx + side * 0.05, hy + 0.045 - finger * 0.03, hz + 0.07], [hx + side * 0.06, hy + 0.04 - finger * 0.03, hz + 0.0]], [0.022, 0.022, 0.014], 5)))],
    light: [vein([shoulder, [(shoulder[0] + elbow[0]) / 2, (shoulder[1] + elbow[1]) / 2, 0.02], elbow], [0.14, 0.12, 0.09], 0.2, side + 12, 0.016), ball(0.05, 2).translate(hx, hy - 0.07, hz)],
    blade: [frond(line, 0.24, [0, 0, 1], [0x0c3004, 0x9cf020], { rows: 30, teeth: 7, depth: 0.45, fold: 0.1 }), frond(line.map(([x, y, z]): Point => [x, y, z + 0.02]), 0.09, [0, 0, 1], [0x58c010, 0xd8ff60], { rows: 16, fold: 0.1 }), ...flames],
    leaves: [frond(mirrored([[0.98, 1.58, 0.27], [0.92, 1.44, 0.3], [0.96, 1.3, 0.3]], side), 0.12, [0, 0, 1], LEAF, { rows: 10, teeth: 4 }), frond(mirrored([[0.4, 2.12, -0.06], [0.56, 2.24, -0.08], [0.7, 2.22, -0.1]], side), 0.18, [0, 1, 0.4], [0x1f5a3c, 0x6c9c5c], { rows: 10, teeth: 4 })],
    dark: [tube(mirrored([[0.98, 1.5, 0.27], [1.0, 1.58, 0.27], [1.05, 1.68, 0.27]], side), [0.03, 0.026, 0.034], 7)],
  };
}

export function ensolyss(scale: number): Sculpture {
  const hide = painted({ roughness: 0.62, metalness: 0.12 }, { contrast: 0.8, depth: 1, grain: [1, 0.4, 1] });
  hide.color.set(0x8a948a);
  addAura(hide, 0x28d880, 0.12);
  const leaves = painted({ roughness: 0.7, emissive: 0x0a2c18, emissiveIntensity: 0.7 }, { contrast: 0.7, grain: [1, 0.3, 1] });
  leaves.color.set(0x7c8a78);
  const blade = painted({ roughness: 0.4, emissive: 0x50c808, emissiveIntensity: 0.2 }, { contrast: 1.2, depth: 1 });
  const part = jointed<Surface>({ hide, leaves, blade, sinew: painted({ roughness: 0.7 }, { contrast: 0.9 }), light: glowing(0x28f090, 1.7), core: glowing(0xd0ffd8, 2.4), dark: rough(0x0c140c, { roughness: 1 }) });
  const chest: Point = [0, 1.7, 0];
  return new Sculpture({
    height: 2.9,
    limbs: [
      part([0, 0, 0], undefined, snake()),
      {
        at: chest, motion: all(waving("y", 0.05, 0.7), waving("x", 0.025, 1.1)), shapes: [], limbs: [
          part([0, 1.72, 0], undefined, torso(), chest),
          { ...part([0, 2.3, 0], nodding(0.22), head(), chest), flames: [{ at: [0, 0.06, 0.02], width: 0.5, height: 0.75, colors: [0x5cffa8, 0x10a050], opacity: 0.3, isFire: true }] },
          ...both((side): Limb => part([side * 0.12, 2.16, -0.2], waving("y", 0.06, 1.1, side), wing(side), chest)),
          ...both((side): Limb => part([side * 0.38, 2.08, -0.04], striking(side, 1), arm(side), chest)),
        ],
      },
    ],
  }, scale);
}
