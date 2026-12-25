/* Two legs, a long tail and two large wings */
import { ball, cone, join, plate, tube } from "../../figure/geometry.ts";
import { glowing, rough, smooth } from "../creature.ts";
import { all, both, nodding, Sculpture, stepping, waving, type Limb, type Motion } from "../sculpture.ts";

type Spot = [x: number, y: number];

export interface WyvernLook {
  skin: number;
  belly: number;
  wing: number;
  horn: number;
  eyes: number;
  /** Curled to the sides like those of a ram, instead of long and upwards */
  isRam?: boolean;
  /** How deep the cuts in the wings are, from 0 to 1 */
  torn: number;
  /** It stays this high in the air, in meters at the scale 1. */
  flies?: number;
}

const ELBOW: Spot = [0.55, 0.72];
const WRIST: Spot = [1.25, 1.22];
const TIPS: Spot[] = [[2.75, 1.95], [3.2, 0.95], [2.75, -0.1], [1.6, -0.72]];

/** The skin hangs in a curve between the tips of two fingers. */
function outlineOf(torn: number): Spot[] {
  return [[0, 0], ELBOW, WRIST, ...TIPS.flatMap((tip, index): Spot[] => {
    const next = TIPS[index + 1] ?? [0.05, -0.62];
    return [tip, ...[0.18, 0.35, 0.5, 0.65, 0.82].map((part): Spot => {
      const pull = Math.sin(part * Math.PI) * (0.26 + torn * 0.42);
      const [x, y] = [tip[0] + (next[0] - tip[0]) * part, tip[1] + (next[1] - tip[1]) * part];
      return [x + (WRIST[0] - x) * pull, y + (WRIST[1] - y) * pull];
    })];
  }), [0.05, -0.62]];
}

const flapping = (side: 1 | -1, isFlying: boolean): Motion => (part, { time, strike }) => {
  part.rotation.z = side * (Math.sin(time * (isFlying ? 3.2 : 1.3)) * (isFlying ? 0.4 : 0.07) + strike * 0.35);
  part.rotation.y = side * (0.42 - strike * 0.3);
};
const across = (side: number, points: Spot[], radii: number[], depth = 0) => tube(points.map(([x, y]) => [x * side, y, depth]), radii, 6);

export function wyvern({ skin, belly, wing, horn, eyes, isRam = false, torn, flies }: WyvernLook): (scale: number) => Sculpture {
  return (scale) => {
    const [hide, scales, membrane, bone, light] = [rough(skin), rough(belly), smooth(wing, { roughness: 0.85, metalness: 0.02 }), rough(horn), glowing(eyes, 1.8)];
    const wings = both((side): Limb => ({
      at: [side * 0.3, 1.5, 0.12], motion: flapping(side, flies !== undefined),
      shapes: [
        [hide, across(side, [[0, 0], ELBOW, WRIST], [0.14, 0.095, 0.075]), ...TIPS.map((tip) => across(side, [WRIST, [(WRIST[0] + tip[0]) / 2, (WRIST[1] + tip[1]) / 2 + 0.07], tip], [0.05, 0.035, 0.008]))],
        [membrane, plate(outlineOf(torn).map(([x, y]) => [x * side, y]), 0.012)],
        [bone, cone(0.05, 0.34, 5).rotateZ(-side * 0.25).translate(side * 1.3, 1.42, 0.02)],
      ],
    }));
    const legs = both((side): Limb => ({
      at: [side * 0.3, 0.98, -0.35], motion: flies === undefined ? stepping(side > 0 ? 0 : 1, 0.45) : (part) => void (part.rotation.x = 0.9),
      shapes: [
        [hide, tube([[0, 0.05, 0], [side * 0.06, -0.3, 0.2], [side * 0.05, -0.55, -0.04], [side * 0.05, -0.86, 0.02]], [0.2, 0.16, 0.085, 0.07], 7)],
        [bone, ...[-0.55, 0, 0.55].map((angle) => cone(0.045, 0.3, 5).rotateX(Math.PI / 2 + 0.16).translate(0, -0.92, 0.18).rotateY(angle).translate(side * 0.05, 0, 0))],
      ],
    }));
    const horns = isRam
      ? both((side) => tube([[side * 0.08, 0.12, -0.05], [side * 0.26, 0.2, -0.12], [side * 0.34, 0.04, -0.1], [side * 0.28, -0.1, 0.06], [side * 0.2, -0.04, 0.16]], [0.065, 0.06, 0.045, 0.03, 0.004], 6))
      : both((side) => tube([[side * 0.08, 0.1, -0.06], [side * 0.15, 0.42, -0.16], [side * 0.11, 0.72, -0.12], [side * 0.17, 0.98, 0.02]], [0.06, 0.05, 0.035, 0.004], 6));
    const neck: Limb = {
      at: [0, 1.5, 0.42], motion: nodding(0.45),
      shapes: [[hide, tube([[0, -0.12, -0.12], [0, 0.22, 0.12], [0, 0.55, 0.24], [0, 0.72, 0.42]], [0.27, 0.19, 0.14, 0.13], 8)], [bone, ...[0.1, 0.32, 0.54].map((y, index) => cone(0.045, 0.26, 4).rotateX(-0.8).translate(0, y + 0.18, -0.08 + index * 0.12))]],
      limbs: [{
        at: [0, 0.76, 0.46],
        shapes: [
          [hide, plate([[-0.14, -0.24], [0.14, -0.24], [0.15, 0.02], [0.065, 0.42], [-0.065, 0.42], [-0.15, 0.02]], 0.12, 0.04).rotateX(Math.PI / 2 + 0.2), plate([[-0.1, -0.16], [0.1, -0.16], [0.045, 0.36], [-0.045, 0.36]], 0.04).rotateX(Math.PI / 2 + 0.62).translate(0, -0.13, 0.02)],
          [bone, ...horns, ...both((side) => join(...[0, 1, 2, 3].map((index) => cone(0.03, 0.34 - index * 0.04, 4).rotateX(-1.1).rotateY(side * (0.35 + index * 0.35)).translate(side * (0.1 + index * 0.05), 0.06 - index * 0.05, -0.24)))), ...both((side) => join(...[0.1, 0.2, 0.3].map((z) => cone(0.016, 0.09, 4).rotateX(Math.PI).translate(side * 0.07, -0.13 - z * 0.18, z + 0.04))))],
          [light, ...both((side) => ball(0.032).translate(side * 0.125, 0.045, 0.06))],
        ],
      }],
    };
    const tail: Limb = {
      at: [0, 1.02, -0.5], motion: waving("y", 0.16, 0.9),
      shapes: [[hide, tube([[0, 0, 0.1], [0, -0.16, -0.5], [0, -0.42, -1.1]], [0.24, 0.16, 0.11], 7)], [bone, ...[0.1, 0.4, 0.7, 1].map((z) => cone(0.04, 0.2, 4).rotateX(-0.6).translate(0, 0.16 - z * 0.38, -z))]],
      limbs: [{ at: [0, -0.42, -1.1], motion: waving("y", 0.3, 0.9, -1), shapes: [[hide, tube([[0, 0, 0.02], [0, -0.2, -0.6], [0, -0.16, -1.25]], [0.11, 0.07, 0.01], 6)], [bone, plate([[0, 0.05], [0.16, -0.2], [0, -0.42], [-0.16, -0.2]], 0.03).rotateX(-Math.PI / 2).translate(0, -0.17, -1.05)]] }],
    };
    return new Sculpture({
      height: 2.7 + (flies ?? 0),
      motion: flies === undefined ? undefined : all((part, { time }) => { part.position.y = flies + Math.sin(time * 3.2 + 1.4) * 0.12; }),
      limbs: [{ shapes: [[hide, tube([[0, 1.02, -0.62], [0, 1.08, -0.2], [0, 1.36, 0.22], [0, 1.52, 0.48]], [0.24, 0.36, 0.42, 0.24], 9)], [scales, tube([[0, 0.92, -0.4], [0, 0.96, -0.05], [0, 1.2, 0.36], [0, 1.42, 0.58]], [0.18, 0.28, 0.32, 0.2], 8)], [bone, ...[-0.4, -0.12, 0.14].map((z, index) => cone(0.05, 0.28, 4).rotateX(-0.5).translate(0, 1.5 + index * 0.13, z))]] }, ...wings, ...legs, neck, tail],
    }, scale);
  };
}
