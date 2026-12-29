/*
 * Siax the Corrupted: a swollen snake of red flesh with an open mouth full of fire, a dark crown of horns, and black scales on its
 * back and its tail with embers between them. After docs/bosses/real_pics/Siax the Corrupted.png.
 */
import { Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { ball, cone, ring, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { burning, glowing, painted } from "../creature.ts";
import { all, around, both, nodding, Sculpture, striking, waving, type Limb } from "../sculpture.ts";
import { mirrored, pointTo, type Point } from "./bones.ts";
import { frond, Spine } from "./serpent.ts";
import { jointed, vein, type Pieces } from "./traced.ts";

type Surface = "flesh" | "scale" | "lava" | "ember" | "fire" | "bone";

const SCALES = [0x151a2a, 0x1b2438, 0x10131d, 0x20304a, 0x181828];
const SPIKE: [number, number] = [0x0b0c12, 0x2a3650];
const FLESH: Gradient = [[-1, 0x2a080a], [-0.2, 0x581416], [0.5, 0x742622], [1, 0x84503e]];
const HORN: Gradient = [[0, 0x141826], [0.6, 0x24365c], [1, 0x101320]];
const IVORY: Gradient = [[0, 0x8a6c50], [1, 0xe0d0a8]];

/** With paler places, always the same ones */
const flesh = (shape: BufferGeometry, shade = 0) => tinted(shape, (x, y, z) => [Math.sin(x * 9 + z * 4) * Math.sin(y * 11 + x * 5) * 0.55 + shade, FLESH]);
/** A pointed thing that sits on a place and shows away from it */
const spike = (at: Point, out: Point, length: number, radius: number, colors = HORN) => {
  const thorn = tinted(cone(radius, length, 6).translate(0, length * 0.42, 0), (_x, y) => [y / length, colors]);
  return pointTo(thorn, out).translate(...at);
};

/** From the chest down to the ground, then back and around its left side. It lies on its belly. */
const BODY = new Spine(
  [[0, 2.18, -0.06], [0, 1.94, -0.02], [0, 1.68, 0.05], [0, 1.4, 0.04], [0, 1.06, 0], [0, 0.72, 0.1], [0, 0.4, 0.04], [0.08, 0.3, -0.32], [0.38, 0.28, -0.62], [0.78, 0.27, -0.54], [0.98, 0.25, -0.16], [0.9, 0.21, 0.24], [0.64, 0.16, 0.5], [0.3, 0.1, 0.62], [0.02, 0.05, 0.6]],
  [0.3, 0.38, 0.43, 0.4, 0.34, 0.34, 0.36, 0.33, 0.3, 0.28, 0.25, 0.21, 0.15, 0.08, 0.004], [0, 0, -1],
);
/** The back of the neck, up to the crown */
const NECK = new Spine([[0, 2.78, -0.1], [0, 2.56, -0.12], [0, 2.32, -0.12], [0, 2.08, -0.1]], [0.23, 0.27, 0.31, 0.36], [0, 0, -1]);
/** The scales begin at the hips. */
const HIPS = 0.2;

function snake(): Pieces<Surface> {
  const random = createRandom(170);
  const place = (part: number, angle: number, lift = 0) => BODY.place(part, angle, lift).toArray() as Point;
  /* dark plates that stand out from the hips and point down */
  const flaps = ([[0.2, 1.55, 0.62], [0.27, 1.75, 0.5], [0.33, 1.5, 0.42], [0.24, 0.9, 0.46], [0.31, 0.7, 0.4]] as const).flatMap(([part, angle, length]) => both((side) => {
    const own = angle * side;
    return frond([place(part - 0.05, own, 0), place(part + 0.01, own, 0.14), place(part + 0.06, own, 0.2 + length * 0.12), place(part + length * 0.17, own, 0.12 + length * 0.12)], 0.34, BODY.frame(part).side.clone().multiplyScalar(side).toArray() as Point, SPIKE, { rows: 14, blunt: 0.75, fold: 0.12 });
  }));
  const thorns = Array.from({ length: 22 }, (_, index) => {
    const [part, angle] = [0.05 + (index / 22) * 0.86, (index % 3 - 1) * 0.55 + (random() - 0.5) * 0.3];
    const out = new Vector3(...place(part + 0.02, angle, 0.3)).sub(new Vector3(...place(part, angle)));
    return spike(place(part, angle, -0.01), out.toArray() as Point, 0.12 + random() * 0.12, 0.035);
  });
  /* small black scales where the flesh ends */
  const spots = Array.from({ length: 90 }, () => {
    const [part, side] = [0.02 + random() * 0.44, random() < 0.5 ? -1 : 1];
    const size = 0.012 + random() * 0.024;
    return tinted(ball(size, 1).scale(1.2, 1.2, 0.8).translate(...place(part, side * (1.45 + random() * 0.55), 0.004)), () => [0, HORN]);
  });
  const glow = both((side) => [0, 1, 2].map((index) => vein(Array.from({ length: 6 }, (_, step) => place(HIPS + index * 0.1 + step * 0.026, side * (1.95 + Math.sin(step + index) * 0.12), 0.012)), [0.02, 0.02, 0.02, 0.02, 0.02, 0.02], 0, index + side + 4, 0.016))).flat();
  return {
    lava: [BODY.skin(18, 90, -0.004)],
    flesh: [
      ...BODY.belly({ count: 17, to: 0.4, color: 0x64181a, dark: 0x22080a, reach: 1.75, lift: 0.018 }),
      ...BODY.belly({ count: 26, from: 0.4, to: 0.95, color: 0xa08670, dark: 0x3c1a16, reach: 0.9, lift: 0.03 }),
    ],
    scale: [
      BODY.scales({ rows: 6, count: 7, colors: SCALES, from: 0.0, to: HIPS, reach: 1.15, lift: 0.03, seed: 171, long: 1.9 }),
      BODY.scales({ rows: 26, count: 8, colors: SCALES, from: HIPS, to: 0.97, reach: 2.05, lift: 0.045, seed: 172, long: 1.95 }),
      ...flaps, ...thorns, ...spots,
    ],
    ember: glow,
  };
}

/** A broad chest, and shoulders that are covered with black scales in embers */
function torso(): Pieces<Surface> {
  const random = createRandom(173);
  const plates = both((side) => Array.from({ length: 30 }, () => {
    const [turn, up] = [random() * Math.PI * 1.1 - 0.35, random() * 1.25];
    const out: Point = [Math.cos(up) * Math.cos(turn) * side, Math.sin(up), Math.cos(up) * Math.sin(turn)];
    const at = out.map((value, axis) => [side * 0.4, 2.1, -0.03][axis] + value * 0.205) as Point;
    return random() < 0.4 ? spike(at, [out[0], out[1] + 0.3, out[2]], 0.09 + random() * 0.1, 0.034) : tinted(ball(0.036 + random() * 0.018, 1).scale(1, 1, 1).translate(...at), () => [0.2, HORN]);
  })).flat();
  return {
    flesh: [
      ...both((side) => flesh(ball(0.23, 4).scale(1.15, 0.8, 0.5).rotateZ(side * -0.18).translate(side * 0.17, 1.98, 0.2), 0.2)),
      flesh(ball(0.36, 4).scale(1.12, 0.6, 0.85).translate(0, 2.14, -0.06), 0.1),
      ...both((side) => flesh(ball(0.19, 3).translate(side * 0.4, 2.1, -0.03), -0.2)),
    ],
    lava: both((side) => ball(0.204, 3).translate(side * 0.405, 2.105, -0.035)),
    scale: [...plates, ...both((side) => tinted(tube([[side * 0.46, 2.22, -0.08], [side * 0.56, 2.42, -0.1], [side * 0.56, 2.6, -0.08], [side * 0.5, 2.74, -0.05]], [0.075, 0.062, 0.036, 0.004], 7), (_x, y) => [(y - 2.2) / 0.5, HORN]))],
  };
}

/** The place of the mouth, and where it opens to */
const MOUTH: Point = [0, 2.66, 0.2];
const LOOK = -0.42;

/** Everything of the mouth is built around +z and then turned a bit upwards. */
const toMouth = (shape: BufferGeometry) => shape.rotateX(LOOK).translate(...MOUTH);

function head(): Pieces<Surface> {
  const skull = (shape: BufferGeometry) => tinted(shape, (_x, y) => [(y - 2.6) / 0.35, HORN]);
  const tooth = (angle: number, length: number, radius: number) => toMouth(pointTo(tinted(cone(radius, length, 6).translate(0, length * 0.4, 0), (_x, y) => [y / length, IVORY]), [-Math.sin(angle) * 0.8, -Math.cos(angle) * 0.8, 0.55]).translate(Math.sin(angle) * 0.2, Math.cos(angle) * 0.17, 0.05));
  return {
    flesh: [
      /* the throat hangs down like a sack */
      flesh(ball(0.29, 4).scale(1.02, 0.98, 0.9).translate(0, 2.42, 0.06), 0.35), flesh(NECK.skin(18, 20), -0.2),
      flesh(toMouth(ring(0.215, 0.062).scale(1.08, 0.86, 1)), 0.4), ...both((side) => flesh(toMouth(ball(0.085, 3).scale(0.8, 1.5, 1).translate(side * 0.235, -0.02, -0.02)), 0.6)),
      ...[2.3, 2.24, 2.18].map((y, index) => flesh(ring(0.27 + index * 0.025, 0.03).scale(1.05, 1, 1).rotateX(Math.PI / 2 - 0.2).translate(0, y, 0.0), -0.4)),
    ],
    fire: [toMouth(turned([[0, -0.2], [0.1, -0.17], [0.19, -0.05], [0.21, 0.02]], 22).rotateX(Math.PI / 2).scale(1.05, 0.84, 1))],
    ember: [
      ...[2.27, 2.21].map((y, index) => ring(0.287 + index * 0.025, 0.012, Math.PI).rotateX(Math.PI / 2 - 0.2).scale(1.05, 1, 1).translate(0, y, 0.005)),
      ...both((side) => [0, 1, 2, 3, 4, 5].map((index) => frond([[side * 0.24, 2.76 - index * 0.055, 0.1], [side * 0.33, 2.79 - index * 0.066, 0.05], [side * (0.42 - index * 0.012), 2.82 - index * 0.085, -0.02]], 0.075, [0, 0.4, 1], [0xffffff, 0xffffff], { rows: 6 })).map((shape) => (shape.deleteAttribute("color"), shape))).flat(),
      ...both((side) => ball(0.012, 1).translate(side * 0.03, 2.47, 0.375)),
    ],
    scale: [
      NECK.scales({ rows: 6, count: 9, colors: SCALES, reach: 1.75, lift: 0.035, seed: 174, long: 1.4 }),
      /* the upper jaw is a crown with a pair of small horns in front, and long ones that lie along both sides */
      skull(ball(0.25, 4).scale(1.12, 0.5, 0.95).translate(0, 2.83, -0.02)), skull(tube([[-0.24, 2.78, 0.16], [-0.13, 2.88, 0.24], [0, 2.92, 0.27], [0.13, 2.88, 0.24], [0.24, 2.78, 0.16]], [0.045, 0.065, 0.07, 0.065, 0.045], 8)),
      ...both((side) => [
        spike([side * 0.1, 2.93, 0.2], [side * 0.15, 1, 0.1], 0.19, 0.04), spike([side * 0.19, 2.9, 0.08], [side * 0.5, 1, -0.1], 0.13, 0.035),
        ...[0, 1, 2].map((index) => skull(tube([[side * 0.2, 2.86 - index * 0.07, -0.04 - index * 0.04], [side * (0.36 - index * 0.02), 2.86 - index * 0.1, -0.04 - index * 0.05], [side * (0.47 - index * 0.03), 2.74 - index * 0.13, -0.06 - index * 0.05]], [0.075 - index * 0.012, 0.05 - index * 0.008, 0.004], 6))),
        ...[0, 1, 2].map((index) => spike([side * (0.26 + index * 0.02), 2.5 - index * 0.11, -0.12], [side, 0.35, -0.5], 0.12, 0.034)),
        skull(tube([[side * 0.27, 2.74, 0.17], [side * 0.29, 2.62, 0.22], [side * 0.26, 2.52, 0.26]], [0.014, 0.03, 0.008], 6)),
      ]).flat(),
      /* something like the skull of a small animal below the mouth */
      skull(ball(0.068, 3).scale(1, 0.95, 0.7).translate(0, 2.485, 0.33)), ...both((side) => skull(ball(0.034, 2).scale(0.9, 1.3, 0.7).translate(side * 0.032, 2.455, 0.355))),
    ],
    bone: [
      tooth(-0.42, 0.17, 0.028), tooth(0.42, 0.17, 0.028), tooth(-0.13, 0.09, 0.024), tooth(0.13, 0.09, 0.024), tooth(-0.85, 0.09, 0.026), tooth(0.85, 0.09, 0.026),
      ...[-2, -1, 0, 1, 2].map((index) => tooth(Math.PI + index * 0.17, 0.075 - Math.abs(index) * 0.01, 0.022)),
    ],
  };
}

function arm(side: 1 | -1): Pieces<Surface> {
  const random = createRandom(175 + side);
  const [shoulder, elbow, wrist, palm] = mirrored([[0.44, 2.06, -0.03], [0.68, 1.68, 0], [0.88, 1.42, 0.24], [0.95, 1.33, 0.36]], side);
  const bone = new Spine([shoulder, elbow, wrist, palm], [0.17, 0.125, 0.105, 0.085], [side, 0.3, -0.6]);
  const fingers = around(4, (angle, index) => {
    const spread = (index - 1.5) * 0.055;
    const [x, y, z] = palm;
    const from: Point = index === 3 ? [x - side * 0.08, y + 0.02, z + 0.02] : [x + side * spread, y, z + 0.05];
    const middle: Point = index === 3 ? [x - side * 0.15, y - 0.06, z + 0.1] : [x + side * spread * 1.6, y - 0.03, z + 0.18];
    const end: Point = [middle[0] - side * 0.01, middle[1] - 0.12, middle[2] + 0.02];
    return { flesh: flesh(tube([from, middle, end], [0.045, 0.04, 0.026], 7), 0.2), claw: tinted(tube([end, [end[0], end[1] - 0.08, end[2] + 0.02], [end[0] - side * 0.01, end[1] - 0.17, end[2] - 0.05]], [0.032, 0.026, 0.002], 6), (_x, _y, _z) => [0.6 + Math.sin(angle) * 0.1, HORN]) };
  });
  /* the spikes on the back of the hand are larger at its left side, with a blade that hangs down */
  const size = side > 0 ? 1 : 0.6;
  const [wx, wy, wz] = wrist;
  const twigs = Array.from({ length: 7 }, (_, index) => {
    const turn = -0.6 + index * 0.42;
    const reach = (0.2 + random() * 0.16) * size;
    const tip: Point = [wx + side * Math.cos(turn) * reach, wy + Math.sin(turn) * reach, wz - 0.02 + random() * 0.1];
    return tinted(tube([[wx + side * 0.05, wy, wz + 0.02], [wx + side * Math.cos(turn + 0.4) * reach * 0.6, wy + Math.sin(turn + 0.4) * reach * 0.6, wz + 0.03], tip], [0.034, 0.024, 0.002], 5), () => [random() * 0.5, HORN]);
  });
  return {
    flesh: [flesh(bone.skin(12, 26)), flesh(ball(0.105, 3).scale(1, 0.8, 1.1).translate(...palm), 0.1), ...fingers.map((finger) => finger.flesh)],
    lava: [new Spine([elbow, wrist], [0.129, 0.109], [side, 0.3, -0.6]).skin(12, 10, -0.001)],
    scale: [
      bone.scales({ rows: 9, count: 5, colors: SCALES, from: 0.02, to: 0.42, reach: 1.15, lift: 0.03, seed: 176 + side, long: 1.3 }), bone.scales({ rows: 9, count: 7, colors: SCALES, from: 0.42, to: 0.9, reach: 1.7, lift: 0.03, seed: 178 + side, long: 1.3 }),
      ...fingers.map((finger) => finger.claw), ...twigs,
      frond([[wx + side * 0.06, wy + 0.04, wz], [wx + side * 0.16, wy - 0.1 * size, wz + 0.02], [wx + side * 0.15, wy - 0.36 * size, wz + 0.03], [wx + side * 0.05, wy - 0.66 * size, wz + 0.02]], 0.24 * size, [0, 0, 1], SPIKE, { rows: 20, teeth: 3, depth: 0.3 }),
    ],
    ember: [vein([elbow, [(elbow[0] + wrist[0]) / 2, (elbow[1] + wrist[1]) / 2, (elbow[2] + wrist[2]) / 2], wrist], [0.12, 0.11, 0.1], 0.6, side + 5, 0.012)],
  };
}

/** The colors of its light, and what its painted parts are multiplied with */
interface Light { lava: number; crust: number; ember: number; fire: [number, number]; flesh: number; tint: number }
const LAVA: Light = { lava: 0xff1c04, crust: 0x3a0806, ember: 0xff3410, fire: [0xffc04a, 0xff3a08], flesh: 0x3a0604, tint: 0xffffff };
const GHOST: Light = { lava: 0x18c8b0, crust: 0x04201f, ember: 0x4af0d0, fire: [0xb8fff0, 0x18a8a0], flesh: 0x0a4a48, tint: 0x5ce8e0 };

export const siax = (scale: number) => snakeOf(LAVA, scale);
export const echo = (scale: number) => snakeOf(GHOST, scale);
function snakeOf(light: Light, scale: number): Sculpture {
  const lava = burning(light.lava, light.crust, 0.6, 0.42);
  lava.emissiveIntensity = 0.8;
  const part = jointed<Surface>({
    flesh: painted({ roughness: 0.5, metalness: 0.05, color: light.tint, emissive: light.flesh, emissiveIntensity: 0.3 }, { contrast: 0.95, depth: 1.1, grain: [0.6, 1.3, 0.6] }),
    scale: painted({ color: light.tint, roughness: 0.42, metalness: 0.3 }, { contrast: 0.8, depth: 0.9 }),
    lava, ember: glowing(light.ember, 1.5), fire: burning(light.fire[0], light.fire[1], 0.8, 0.75), bone: painted({ color: light.tint, roughness: 0.5 }, { contrast: 0.4 }),
  });
  const chest: Point = [0, 1.9, 0];
  return new Sculpture({
    height: 3,
    limbs: [
      part([0, 0, 0], undefined, snake()),
      {
        at: chest, motion: all(waving("y", 0.05, 0.6), waving("x", 0.02, 1.0)), shapes: [], limbs: [
          part([0, 2, 0], undefined, torso(), chest),
          { ...part([0, 2.3, 0], nodding(0.3), head(), chest), flames: [{ at: [0, 0.36, 0.26], width: 0.34, height: 0.5, colors: light.fire, opacity: 0.55, isFire: true }] },
          ...both((side): Limb => part([side * 0.44, 2.08, -0.03], striking(side, 1.1), arm(side), chest)),
        ],
      },
    ],
  }, scale);
}
