/*
 * The Whispering Shadow: a hunched snake of black glass with blue ice in it, a small head with a crown of splinters that it carries low
 * in front of its hump, and a scepter with a black hole. After docs/bosses/real_pics/Whispering Shadow.png.
 */
import type { BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, cone, join, ring, rod, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { addAura, burning, glowing, metal, painted, smooth } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, striking, turning, waving, type Limb } from "../sculpture.ts";
import { mirrored, pointTo, type Point } from "./bones.ts";
import { frond, Spine } from "./serpent.ts";
import { jointed, vein, type Pieces } from "./traced.ts";

type Surface = "glass" | "ice" | "light" | "bronze" | "shell";

const ICE: Gradient = [[0, 0x0c1420], [0.55, 0x1d5fa8], [1, 0xb4ecff]];
const SHELL: [number, number] = [0x05070d, 0x31507c];

/** A splinter of ice that is bright at its tip */
const splinter = (at: Point, out: Point, length: number, radius: number) => pointTo(tinted(cone(radius, length, 5).translate(0, length * 0.42, 0), (_x, y) => [y / length, ICE]), out).translate(...at);

/** From the chest down over the thick belly, then back and around its left side */
const BODY = new Spine(
  [[0, 2.0, -0.3], [0, 1.72, -0.3], [0, 1.4, -0.2], [0, 1.08, -0.02], [0, 0.76, 0.16], [0, 0.48, 0.08], [0.08, 0.4, -0.34], [0.42, 0.36, -0.7], [0.86, 0.34, -0.62], [1.08, 0.3, -0.2], [0.98, 0.25, 0.24], [0.66, 0.19, 0.52], [0.28, 0.12, 0.62], [0, 0.05, 0.58]],
  [0.36, 0.38, 0.36, 0.42, 0.52, 0.52, 0.45, 0.4, 0.36, 0.31, 0.25, 0.19, 0.12, 0.004], [0, 0, -1],
);
/** The hump, from the back of the head to the shoulders */
const HUMP = new Spine([[0, 2.3, 0.52], [0, 2.36, 0.28], [0, 2.36, -0.02], [0, 2.22, -0.28], [0, 1.98, -0.36], [0, 1.74, -0.3]], [0.19, 0.31, 0.41, 0.46, 0.44, 0.37], [0, 1, 0], 0.92);

/** Broken shells that stand off from the body, all pointing to its end */
function shells(spine: Spine, count: number, seed: number, from: number, to: number, size: number): BufferGeometry[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const [part, angle] = [from + random() * (to - from), (random() - 0.5) * 4.6];
    const length = 0.05 + random() * 0.05;
    const points = [spine.place(part, angle, -0.03), spine.place(part + length, angle + (random() - 0.5) * 0.3, 0.03 * size), spine.place(part + length * 2, angle + (random() - 0.5) * 0.5, 0.075 * size)];
    return frond(points.map((point) => point.toArray() as Point), (0.12 + random() * 0.12) * size, spine.place(part, angle, 1).sub(spine.place(part, angle)).toArray() as Point, SHELL, { rows: 8, teeth: 2, depth: 0.3, fold: 0.22 });
  });
}

/** Lightning along the body at a side of it */
const lightning = (spine: Spine, from: number, to: number, angle: number, seed: number, thick = 0.013) =>
  vein(Array.from({ length: 7 }, (_, step): Point => spine.place(from + ((to - from) * step) / 6, angle + Math.sin(step * 2.3 + seed) * 0.35, 0.012).toArray() as Point), Array.from({ length: 7 }, () => 0.035), 0, seed, thick);

function snake(): Pieces<Surface> {
  const drops = both((side) => [0, 1, 2].map((index) => splinter(BODY.place(0.1 + index * 0.05, side * 1.1, -0.02).toArray() as Point, [side * 0.8, -0.8, -0.35], 0.24 - index * 0.04, 0.05))).flat();
  return {
    glass: [BODY.skin(20, 96)],
    shell: shells(BODY, 70, 270, 0.02, 0.92, 1),
    ice: drops,
    light: [
      ...both((side) => [lightning(BODY, 0.2, 0.42, side * 2.1, side + 2, 0.017), lightning(BODY, 0.12, 0.3, side * 1.4, side + 4), lightning(BODY, 0.44, 0.62, side * 1.5, side + 6)]).flat(),
      lightning(BODY, 0.16, 0.42, Math.PI, 8, 0.017), lightning(BODY, 0.6, 0.86, 0.4, 9), lightning(BODY, 0.42, 0.6, 0.5, 10),
    ],
  };
}

function torso(): Pieces<Surface> {
  const spikes = [[0.36, 0.25, 0.24], [0.46, -0.3, 0.26], [0.56, 0.3, 0.22], [0.66, -0.2, 0.2], [0.3, -0.4, 0.16], [0.76, 0.25, 0.15]].map(([part, angle, length]) => splinter(HUMP.place(part, angle, -0.03).toArray() as Point, [angle * 1.2, 0.8 - part * 0.6, -0.4 - part], length, 0.042));
  return {
    glass: [HUMP.skin(20, 40), ...both((side) => ball(0.23, 3).scale(1, 0.95, 1).translate(side * 0.4, 2.12, -0.2)), ball(0.34, 3).scale(1.05, 0.8, 0.7).translate(0, 1.98, 0)],
    shell: shells(HUMP, 40, 271, 0.12, 0.85, 1),
    ice: spikes,
    light: [lightning(HUMP, 0.02, 0.5, 0, 11, 0.012), ...both((side) => [lightning(HUMP, 0.1, 0.6, side * 0.9, side + 13), lightning(HUMP, 0.3, 0.85, side * 1.9, side + 15)]).flat()],
  };
}

/** Small and flat, with a jaw that hangs down */
function head(): Pieces<Surface> {
  return {
    glass: [ball(0.17, 4).scale(0.92, 0.8, 1.05).translate(0, 2.37, 0.56), tube([[0, 2.38, 0.46], [0, 2.3, 0.64], [0, 2.2, 0.73]], [0.15, 0.115, 0.05], 10), tube([[0, 2.26, 0.42], [0, 2.14, 0.54], [0, 2.09, 0.66]], [0.15, 0.1, 0.03], 10)],
    ice: [
      ...both((side) => [splinter([side * 0.07, 2.47, 0.62], [side * 0.12, 1, 0.12], 0.32, 0.042), splinter([side * 0.13, 2.45, 0.5], [side * 0.35, 1, -0.05], 0.24, 0.042), splinter([side * 0.15, 2.36, 0.46], [side * 0.9, 0.55, -0.2], 0.17, 0.036), splinter([side * 0.04, 2.15, 0.69], [0, -0.5, 0.5], 0.07, 0.014)]).flat(),
      splinter([0, 2.48, 0.64], [0, 1, 0.25], 0.17, 0.034),
    ],
    light: [...both((side) => ball(0.036, 2).scale(1.35, 0.6, 0.7).rotateZ(side * 0.45).translate(side * 0.075, 2.37, 0.7)), ...both((side) => vein([[side * 0.08, 2.42, 0.62], [side * 0.12, 2.48, 0.46], [side * 0.1, 2.56, 0.3]], [0.02, 0.02, 0.02], 0, side + 17, 0.01))],
    shell: both((side) => frond([[side * 0.12, 2.3, 0.6], [side * 0.18, 2.2, 0.5], [side * 0.22, 2.08, 0.34]], 0.16, [side, 0, 0.4], SHELL, { rows: 8, teeth: 2 })),
  };
}

function arm(side: 1 | -1): Pieces<Surface> {
  const joints = mirrored(side < 0 ? [[0.42, 2.08, -0.2], [0.72, 1.7, -0.22], [0.66, 1.52, 0.28], [0.62, 1.52, 0.46]] : [[0.42, 2.08, -0.2], [0.74, 1.72, -0.3], [0.72, 1.36, 0.02], [0.68, 1.22, 0.16]], side);
  const [, elbow, , hand] = joints;
  const bone = new Spine(joints, [0.19, 0.13, 0.095, 0.08], [side, 0.2, -0.5]);
  const [hx, hy, hz] = hand;
  const claws = [0, 1, 2, 3].flatMap((index) => {
    const y = hy + 0.05 - index * 0.036;
    const root: Point = [hx + side * 0.02, y, hz + 0.05];
    const middle: Point = side < 0 ? [hx - side * 0.06, y, hz + 0.12] : [hx + side * (0.05 - index * 0.03), y - 0.07, hz + 0.09];
    const end: Point = side < 0 ? [hx - side * 0.09, y - 0.02, hz + 0.03] : [middle[0], middle[1] - 0.12, middle[2] - 0.02];
    return [tinted(tube([root, middle, end], [0.032, 0.028, 0.004], 6), () => [0.35 + index * 0.08, ICE])];
  });
  return {
    glass: [bone.skin(14, 28), ball(0.09, 3).translate(hx, hy, hz)],
    shell: shells(bone, 14, 273 + side, 0.05, 0.8, 0.8),
    ice: [...claws, splinter(elbow, [side * 0.7, -0.1, -0.9], 0.36, 0.075), splinter([elbow[0], elbow[1] - 0.12, elbow[2] + 0.03], [side * 0.6, -0.3, -0.8], 0.24, 0.05)],
    light: [lightning(bone, 0.1, 0.9, 0.7, side + 19, 0.01), lightning(bone, 0.3, 0.95, -0.9, side + 21, 0.009)],
  };
}

/** Its middle is in the right hand, and it leans to the front. */
const HOLD: Point = [-0.62, 1.52, 0.5];
const TILT = 0.36;
/** The height of the black hole above the hand */
const HOLE = 0.72;

function scepter(): Pieces<Surface> {
  return {
    bronze: [join(
      rod(0.026, 0.03, 1.15, 10).translate(0, -0.18, 0), ...[-0.74, -0.45, -0.16, 0.12, 0.36].map((y) => turned([[0.028, -0.035], [0.05, 0], [0.028, 0.035]], 12).translate(0, y, 0)), turned([[0.03, 0.36], [0.085, 0.45], [0.05, 0.5]], 12), cone(0.03, 0.12, 6).rotateX(Math.PI).translate(0, -0.82, 0),
      ...around(6, (angle, index) => tube([[0.05, 0.42, 0], [0.15 + (index % 2) * 0.05, 0.45, 0], [0.2 + (index % 2) * 0.05, 0.56 - (index % 2) * 0.05, 0]], [0.028, 0.024, 0.003], 6).rotateY(angle)),
    )],
  };
}

export function whisperingShadow(scale: number): Sculpture {
  const glass = burning(0x0a78ff, 0x05060b, 1.5, 0.3);
  glass.emissiveIntensity = 0.75;
  glass.roughness = 0.16;
  glass.metalness = 0.35;
  addAura(glass, 0x2f7cff, 0.7);
  const part = jointed<Surface>({
    glass, shell: painted({ roughness: 0.2, metalness: 0.4 }, { contrast: 0.7, depth: 0.8 }), ice: painted({ roughness: 0.18, metalness: 0.1, emissive: 0x1d6fd0, emissiveIntensity: 0.55 }, { contrast: 0.4 }),
    light: glowing(0x8fe0ff, 1.9), bronze: metal(0x7a5c30),
  });
  const orbit = glowing(0x58c0ff, 1.6);
  const chest: Point = [0, 1.75, -0.28];
  const [hx, hy, hz] = [HOLD[0] + 0.42, HOLD[1] - 2.08, HOLD[2] + 0.2];
  const hole: Limb = {
    at: [0, HOLE, 0], motion: floating(1, 0.015), shapes: [[smooth(0x000000, { roughness: 1, metalness: 0 }), ball(0.066, 4)], [orbit, ring(0.085, 0.011)]],
    flames: [{ at: [0, -0.17, 0], width: 0.44, height: 0.62, colors: [0x8fe4ff, 0x1a4cff], opacity: 0.75, isFire: true }],
    limbs: [0.3, 1.35, 2.4].map((lean, index): Limb => ({ motion: turning(1.4 + index * 0.5), shapes: [[orbit, ring(0.17 + index * 0.02, 0.0055, Math.PI * 1.7).rotateX(lean).rotateZ(index)]] })),
  };
  const staff: Limb = { ...part([0, 0, 0], (group) => group.rotation.set(TILT, 0, 0.12), scepter()), at: [hx, hy, hz], limbs: [hole] };
  return new Sculpture({
    height: 2.95,
    limbs: [
      { ...part([0, 0, 0], undefined, snake()), flames: [[-0.5, 0.3], [0.5, -0.4], [0.1, -0.7]].map(([x, z]) => ({ at: [x, 0.1, z] as Point, width: 1.2, height: 1.7, colors: [0x1c34ff, 0x1c0a6a] as [number, number], opacity: 0.4, isFire: true })) },
      {
        at: chest, motion: all(waving("y", 0.05, 0.6), waving("x", 0.025, 0.9)), shapes: [], limbs: [
          { ...part([0, 2.1, -0.3], undefined, torso(), chest), flames: [{ at: [0, 0.1, -0.2], width: 1.5, height: 1.3, colors: [0x2440ff, 0x200c7a], opacity: 0.4, isFire: true }] },
          { ...part([0, 2.4, 0.42], nodding(0.25), head(), chest), flames: [{ at: [0, 0.05, 0.2], width: 0.4, height: 0.5, colors: [0xc8f4ff, 0x2a78ff], opacity: 0.4, isFire: true }] },
          part([0.42, 2.08, -0.2], striking(1, 1), arm(1), chest),
          { ...part([-0.42, 2.08, -0.2], striking(-1, 0.8), arm(-1), chest), limbs: [staff] },
        ],
      },
    ],
  }, scale);
}
