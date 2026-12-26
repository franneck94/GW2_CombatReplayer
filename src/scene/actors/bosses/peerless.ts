/* Qadim the Peerless: a djinn of violet light with four arms, plates of ivory, and wide ribbons that rise from his crown like horns */
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { ball, boulder, cone, join, plate, ring, shard, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough, starry } from "../creature.ts";
import { all, around, both, floating, nodding, Sculpture, waving, type Limb, type Motion } from "../sculpture.ts";
import { band, curved, mirrored, pointTo, type Point } from "./bones.ts";

/** Radius and height of the long skirt from its tip to the waist */
const SKIRT: [radius: number, height: number][] = [[0.02, 0.02], [0.08, 0.2], [0.19, 0.6], [0.265, 1.05], [0.25, 1.4], [0.165, 1.7]];

function reachOf(height: number): number {
  const above = Math.max(1, SKIRT.findIndex(([, own]) => own >= height));
  const [[lowRadius, low], [highRadius, high]] = [SKIRT[above - 1], SKIRT[above]];
  return lowRadius + (highRadius - lowRadius) * ((height - low) / (high - low));
}

/** A ribbon that winds down around the skirt */
const wound = (start: number, turn: number, width: number) =>
  band(Array.from({ length: 8 }, (_, index): Point => {
    const height = 1.7 - (index / 7) * 1.62;
    const [angle, radius] = [start + (index / 7) * turn, reachOf(height) + 0.012];
    return [Math.sin(angle) * radius, height, Math.cos(angle) * radius];
  }), [width * 0.5, width, width, width * 0.9, width * 0.7, width * 0.5, width * 0.3, 0.01], "outward", 0.016);

/** A bent plate like a leaf, from its foot to its tip */
export const leaf = (points: Point[], width: number, facing: Point) => band(points, [width * 0.5, width, width * 0.8, 0.012], facing, 0.026);

const HAND = [-0.075, -0.028, 0.02, 0.066];
/** An open hand that points along +y with its palm to the front */
const hand = () => join(
  boulder(0.17, 0.2, 0.09, 61, 0.15, 3).translate(0, 0.08, 0),
  ...HAND.map((x, index) => tube([[x, 0.15, 0], [x * 1.3, 0.27 + (index % 3) * 0.02, 0.012], [x * 1.45, 0.36 + (index % 3) * 0.02, 0.05], [x * 1.5, 0.43 + (index % 3) * 0.02, 0.11]], [0.028, 0.024, 0.018, 0.003], 5)),
  tube([[0.08, 0.05, 0.01], [0.14, 0.13, 0.03], [0.16, 0.22, 0.07]], [0.03, 0.024, 0.003], 5),
);

interface Arm {
  side: 1 | -1;
  /** The joint at the left shoulder, and from there the shoulder, the elbow and the hand */
  at: Point;
  bones: [Point, Point, Point];
  /** Where the hand points */
  wrist: Point;
  isStrong: boolean;
  motion: Motion;
  /** In the hand */
  held?: Limb["shapes"];
}

/** With plates on the forearm */
export function djinnArm({ side, at, bones, wrist, isStrong, motion, held = [] }: Arm, skin: MeshStandardMaterial, claws: MeshStandardMaterial, plates: MeshStandardMaterial): Limb {
  const [, elbow, end] = bones;
  const way: Point = [end[0] - elbow[0], end[1] - elbow[1], end[2] - elbow[2]];
  const spot = (part: number, away = 0): Point => [side * (elbow[0] + way[0] * part), elbow[1] + way[1] * part + away, elbow[2] + way[2] * part];
  return {
    at: [side * at[0], at[1], at[2]], motion,
    shapes: [
      [skin, tube(mirrored(bones, side), isStrong ? [0.115, 0.075, 0.05] : [0.09, 0.062, 0.045], 9), ball(isStrong ? 0.13 : 0.1, 3).scale(1, 0.95, 0.95)],
      [claws, pointTo(hand().scale(side, 1, 1), [side * wrist[0], wrist[1], wrist[2]]).translate(...spot(1))],
      [plates,
        ...[0.12, 0.38, 0.64].map((part, index) => leaf([spot(part), spot(part + 0.2, 0.06), spot(part + 0.12, 0.17), spot(part - 0.12, 0.27 - index * 0.04)], 0.17 - index * 0.025, [side * 0.4, 0.3, 1])),
        ...[0.3, 0.9].map((part) => pointTo(ring(0.07 - part * 0.014, 0.014).rotateX(Math.PI / 2), [side * way[0], way[1], way[2]]).translate(...spot(part)))],
    ],
    limbs: held.length > 0 ? [{ at: spot(1.1), shapes: held }] : [],
  };
}

export function peerless(scale: number): Sculpture {
  const flesh = starry(0x3c2390, 0xc47cff, { stars: 0, shine: 0.75, roughness: 0.4, emissive: 0x3a12a4, emissiveIntensity: 0.55 }, { contrast: 0.9 });
  const claws = starry(0x15123c, 0x7a4cff, { stars: 0, shine: 0.6, roughness: 0.4 }, { contrast: 0.7 });
  const ivory = rough(0xd2c4a8, { roughness: 0.46, metalness: 0.28 }, { contrast: 0.26, depth: 0.28 });
  const cloth = rough(0x262c4c, { roughness: 0.85 }, { contrast: 0.6, grain: [1, 0.2, 1] });
  const light = glowing(0xe6a4ff, 1.5);

  const ribbons = both((side): BufferGeometry[] => [
    /* one goes up and back down to the shoulder, one ends high above, and two bend to the side */
    band(mirrored([[0.06, 0.2, 0.1], [0.17, 0.52, 0.02], [0.42, 0.86, -0.06], [0.68, 0.78, -0.12], [0.66, 0.44, -0.14], [0.46, 0.2, -0.12], [0.3, 0.02, -0.06]], side), [0.09, 0.2, 0.26, 0.24, 0.2, 0.14, 0.03], [side * 0.25, -0.1, 1], 0.03),
    band(mirrored([[0.04, 0.22, 0.12], [0.12, 0.6, 0.08], [0.2, 0.92, 0], [0.36, 1.22, -0.1]], side), [0.08, 0.17, 0.15, 0.01], [side * -0.35, 0, 1], 0.028),
    band(mirrored([[0.12, 0.12, 0.04], [0.42, 0.2, 0], [0.76, 0.12, -0.04], [0.96, 0.26, -0.08], [0.94, 0.46, -0.1]], side), [0.08, 0.15, 0.13, 0.08, 0.01], [0, 0.5, 1], 0.026),
    band(mirrored([[0.1, 0.04, 0.02], [0.32, 0.02, -0.02], [0.56, -0.1, -0.04], [0.72, -0.04, -0.06]], side), [0.07, 0.12, 0.09, 0.01], [0, 0.7, 1], 0.024),
  ]).flat();

  return new Sculpture({
    height: 3.5,
    limbs: [
      { motion: all(waving("z", 0.035, 0.9), waving("x", 0.03, 0.7, 1)), shapes: [
        [cloth, turned(SKIRT, 18), ...around(4, (angle) => plate([[-0.05, 0.5], [0.06, 0.5], [0.09, 0.2], [0.03, -0.12], [-0.05, 0.16]], 0.012).rotateX(-0.12).translate(0, 0.05, 0.1).rotateY(angle + 0.4))],
        [ivory, ...around(4, (angle) => wound(angle, 1.7, 0.1)), ...around(4, (angle) => wound(angle + 0.5, -1.7, 0.075)), ring(0.175, 0.03).scale(1, 0.9, 1.4).rotateX(Math.PI / 2).translate(0, 1.68, 0), ...around(8, (angle) => leaf([[0, 1.68, 0.17], [0, 1.6, 0.25], [0, 1.44, 0.3], [0, 1.26, 0.27]], 0.13, [0, 0.2, 1]).rotateY(angle))],
      ] },
      {
        at: [0, 1.7, 0], motion: all(floating(0, 0.02), waving("y", 0.09, 0.6)),
        flames: [
          { at: [0, -0.35, -0.16], width: 1.9, height: 2, colors: [0xffa0ff, 0x8038ff], opacity: 0.36, isFire: true },
          { at: [0.35, -0.1, -0.2], width: 1.2, height: 1.5, colors: [0xff90ff, 0x6a28f0], opacity: 0.26, isFire: true },
          { at: [-0.35, -0.1, -0.2], width: 1.2, height: 1.5, colors: [0xff90ff, 0x6a28f0], opacity: 0.26, isFire: true },
        ],
        shapes: [
          [flesh, turned([[0.12, -0.06], [0.135, 0.06], [0.15, 0.2], [0.23, 0.42], [0.27, 0.56], [0.2, 0.7], [0.08, 0.76], [0.07, 0.9]], 20).scale(1, 1, 0.74), ...both((side) => ball(0.13, 3).scale(1, 0.8, 0.6).translate(side * 0.11, 0.52, 0.12)), ...both((side) => [0.12, 0.24, 0.35].map((y) => ball(0.055, 2).scale(1, 0.8, 0.6).translate(side * 0.05, y, 0.1 + y * 0.09))).flat()],
          /* plates on the shoulders and a collar */
          [ivory, ...both((side) => [
            leaf([[side * 0.12, 0.72, 0.06], [side * 0.36, 0.8, 0.08], [side * 0.6, 0.76, 0.06], [side * 0.86, 0.9, 0]], 0.24, [0, 0.8, 1]),
            leaf([[side * 0.14, 0.66, 0.1], [side * 0.36, 0.7, 0.14], [side * 0.56, 0.6, 0.12], [side * 0.74, 0.62, 0.08]], 0.2, [0, 0.6, 1]),
            leaf([[side * 0.14, 0.76, -0.06], [side * 0.34, 0.94, -0.1], [side * 0.52, 1.02, -0.16], [side * 0.66, 1.24, -0.26]], 0.2, [0, 0.4, 1]),
            leaf([[side * 0.05, 0.68, 0.16], [side * 0.14, 0.56, 0.22], [side * 0.12, 0.42, 0.22], [side * 0.03, 0.26, 0.17]], 0.1, [side * 0.3, 0, 1]),
          ]).flat(), turned([[0.13, 0.66], [0.17, 0.74], [0.14, 0.86], [0.1, 0.9]], 14).scale(1, 1, 0.85)],
          [light, shard(0.07, 0.16, 0.05).translate(0, 0.62, 0.2)],
        ],
        limbs: [
          ...both((side) => djinnArm({ side, at: [0.32, 0.62, 0], bones: [[0, 0, 0], [0.38, -0.2, 0.06], [0.62, 0.22, 0.3]], wrist: [0.35, 1, 0.25], isStrong: true, motion: all(waving("z", 0.07, 0.8, side), (part, { strike }) => void (part.rotation.x = -strike * 0.8)) }, flesh, claws, ivory)),
          ...both((side) => djinnArm({ side, at: [0.24, 0.36, 0.05], bones: [[0, 0, 0], [0.26, -0.26, 0.14], [0.06, -0.12, 0.5]], wrist: [-0.6, 0.35, 0.75], isStrong: false, motion: all(waving("y", 0.1, 1, side * 2), (part, { strike }) => void (part.rotation.x = -strike * 0.4)) }, flesh, claws, ivory)),
          {
            at: [0, 0.98, 0.02], motion: nodding(0.2),
            shapes: [
              [ivory, boulder(0.23, 0.32, 0.25, 62, 0.1, 5).translate(0, 0.03, 0.02), plate([[-0.07, 0.03], [0.07, 0.03], [0.05, -0.1], [0, -0.24], [-0.05, -0.1]], 0.03).rotateX(0.12).translate(0, -0.05, 0.12), curved([[0, 0.02, 0.14], [0, -0.03, 0.17], [0, -0.07, 0.15]], 0.02, 5), turned([[0.13, 0.12], [0.15, 0.16], [0.1, 0.24], [0.05, 0.36], [0.004, 0.46]], 10), ...around(7, (angle) => cone(0.02, 0.14, 4).rotateX(0.35).translate(0, 0.24, 0.14).rotateY(angle)), ...both((side) => curved([[side * 0.07, -0.12, 0.1], [side * 0.1, -0.24, 0.12], [side * 0.05, -0.34, 0.16]], 0.02, 5)), ...ribbons],
              [light, ...both((side) => ball(0.026, 2).scale(1.5, 0.6, 0.6).rotateZ(side * 0.3).translate(side * 0.052, 0.05, 0.142))],
            ],
            flames: [{ at: [0, 0.42, 0.02], width: 0.22, height: 0.42, colors: [0xffd070, 0xff5a10], opacity: 0.8, isFire: true }],
          },
        ],
      },
    ],
  }, scale);
}
