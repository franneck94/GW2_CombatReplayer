/* The large pets of players. Shapes and sizes were written down by hand after the models of the game (species 23549 and 1792). */
import { Quaternion, Vector3, type BufferGeometry } from "three";
import { ball, boulder, bowl, box, cone, join, plate, ring, rod, tube } from "../figure/geometry.ts";
import { glowing, metal, rough, smooth } from "./creature.ts";
import type { LookTable } from "./look.ts";
import { all, both, floating, nodding, Sculpture, striking, type Limb, type Motion } from "./sculpture.ts";

type Point = [x: number, y: number, z: number];

/** A straight rod with closed ends from one point to another */
function beam(from: Point, to: Point, radius: number, sides = 10): BufferGeometry {
  const along = new Vector3(...to).sub(new Vector3(...from));
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
  return rod(radius, radius, along.length(), sides).applyQuaternion(turn).translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
}

/** A leg of a heavy body. It only swings while it walks, so that it stands upright when it stops. */
const trudging = (phase: number, reach: number): Motion => (part, { stride, pose }) => {
  part.rotation.x = Math.sin((stride * 0.6 + phase) * Math.PI) * reach * Math.min(1, pose.speed / 1.5);
};
/** Leans forward with a skill. It sets the angle, as none of the other motions of a torso does that. */
const lunging = (reach: number): Motion => (part, { strike }) => void (part.rotation.x = strike * reach);

/** The mech of a mechanist: bronze plates over jade, four pipes on the back, horns of jade on the shoulders and legs that bend backwards */
export function playerMech(scale: number): Sculpture {
  const bronze = metal(0xa08e48, { metalness: 0.55, roughness: 0.4 });
  const shade = metal(0x534a2a, { metalness: 0.6 });
  const jade = smooth(0x1c7c40, { emissive: 0x109044, emissiveIntensity: 0.2, roughness: 0.18, metalness: 0.1 });
  const light = glowing(0x58ff96, 1.8);

  const torso: Limb = {
    motion: all(floating(0, 0.018), lunging(0.16)),
    shapes: [
      [
        bronze,
        /* the armor like a drop, narrow at the top */
        tube([[0, 2.02, -0.02], [0, 2.3, 0], [0, 2.6, 0.02], [0, 2.95, 0], [0, 3.27, -0.04]], [0.24, 0.44, 0.42, 0.29, 0.1], 14).scale(1.08, 1, 0.92),
        ...both((side) => tube([[side * 0.09, 3.2, 0.14], [side * 0.19, 2.85, 0.33], [side * 0.3, 2.45, 0.4], [side * 0.22, 2.06, 0.36]], [0.035, 0.065, 0.075, 0.03], 7)),
        ring(0.21, 0.06).translate(0, 2.0, 0.4),
      ],
      [
        shade,
        box(0.2, 0.46, 0.1).translate(0, 2.74, 0.36),
        ...both((side) => box(0.035, 0.24, 0.05).rotateZ(side * 0.3).translate(side * 0.05, 2.99, 0.33)),
        rod(0.19, 0.19, 0.1, 16).rotateX(Math.PI / 2).translate(0, 2.0, 0.38),
        ...both((side) => ball(0.11, 1).translate(side * 0.2, 2.58, -0.4)),
        rod(0.17, 0.2, 0.36, 9).translate(0, 1.86, -0.03),
      ],
      [light, ball(0.055, 1).translate(0, 2.76, 0.43), ball(0.085, 2).scale(1, 1, 0.6).translate(0, 2.0, 0.43), ring(0.13, 0.016).translate(0, 2.0, 0.44)],
      [bronze, ring(0.095, 0.028).translate(0, 2.76, 0.41)],
      [
        jade,
        ball(0.25, 2).scale(1, 1, 0.85).translate(0, 1.88, -0.18),
        ...both((side) => join(beam([side * 0.2, 2.72, -0.38], [side * 0.5, 3.34, -0.96], 0.075), beam([side * 0.24, 2.5, -0.42], [side * 0.46, 2.86, -0.92], 0.06))),
      ],
    ],
  };
  const hips: Limb = {
    shapes: [
      [bronze, ball(0.21, 2).scale(1, 1.25, 0.95).translate(0, 1.4, -0.08), ...both((side) => plate([[-0.06, -0.12], [0.07, -0.1], [0.05, 0.2], [-0.02, 0.26]], 0.05).scale(side, 1, 1).rotateZ(-side * 0.55).translate(side * 0.24, 1.56, -0.06))],
      [shade, ring(0.09, 0.03).translate(0, 1.42, 0.12), rod(0.09, 0.09, 0.82, 10).rotateZ(Math.PI / 2).translate(0, 1.48, -0.14), rod(0.08, 0.12, 0.22, 9).translate(0, 1.66, -0.08)],
      [light, ball(0.045, 1).translate(0, 1.42, 0.13)],
    ],
  };
  const shoulders = both((side): Limb => ({
    at: [side * 0.8, 2.55, -0.02],
    motion: floating(side, 0.022),
    shapes: [
      [bronze, bowl(0.42, Math.PI * 0.52).scale(1.25, 0.85, 1.05).rotateZ(-side * 0.42).translate(side * 0.06, -0.02, 0), bowl(0.34, Math.PI * 0.5).scale(1.2, 0.7, 1).rotateZ(-side * 0.75).translate(side * 0.22, -0.17, 0)],
      [shade, ring(0.17, 0.04).rotateY(Math.PI / 2).translate(side * -0.14, -0.1, 0)],
      [
        jade,
        tube([[side * 0.02, 0.3, 0], [side * 0.4, 0.52, 0.02], [side * 0.82, 0.38, 0.03], [side * 0.98, -0.02, 0.03]], [0.12, 0.17, 0.11, 0.004], 8),
        tube([[side * 0.55, 0.45, 0], [side * 0.66, 0.66, 0], [side * 0.86, 0.62, 0]], [0.09, 0.06, 0.004], 6),
        boulder(0.12, 0.2, 0.12, 801).rotateZ(-side * 0.5).translate(side * 1.04, 0.56, 0),
      ],
    ],
    limbs: [
      {
        motion: striking(side, 1.1),
        shapes: [
          /* the upper arm and fist of jade, floating beside the plate of the forearm */
          [jade, tube([[side * 0.1, -0.26, 0], [side * 0.13, -0.5, 0.02], [side * 0.16, -0.72, 0.05], [side * 0.17, -0.98, 0.08]], [0.14, 0.12, 0.2, 0.09], 10), ...[-0.42, -0.62].map((y) => beam([side * 0.66, y, 0.06], [side * 0.86, y + 0.05, 0.08], 0.032))],
          [bronze, plate([[-0.2, 0.34], [0.2, 0.36], [0.15, -0.4], [-0.15, -0.38]], 0.1, 0.035).rotateY(Math.PI / 2).rotateZ(side * 0.14).translate(side * 0.55, -0.52, 0.07), ring(0.17, 0.035).rotateX(Math.PI / 2).translate(side * 0.14, -0.55, 0.03)],
          [shade, box(0.06, 0.44, 0.14).rotateZ(side * 0.14).translate(side * 0.63, -0.52, 0.07), ball(0.09, 1).translate(side * 0.1, -0.24, 0)],
        ],
      },
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.42, 1.48, -0.14],
    motion: trudging(side > 0 ? 0 : 1, 0.36),
    shapes: [
      /* forward to the knee, with a large shell in front */
      [bronze, tube([[side * 0.02, 0.1, -0.04], [side * 0.06, -0.14, 0.24], [side * 0.05, -0.44, 0.42], [side * 0.02, -0.7, 0.44]], [0.07, 0.2, 0.17, 0.05], 10)],
      [jade, tube([[side * -0.06, -0.02, -0.04], [side * -0.05, -0.28, 0.15], [0, -0.6, 0.38]], [0.11, 0.17, 0.09], 10)],
      [light, ...[0, 1, 2].map((index) => box(0.03, 0.045, 0.045).translate(side * 0.235, -0.3 - index * 0.085, 0.24 + index * 0.055))],
    ],
    limbs: [
      {
        at: [0, -0.66, 0.44],
        shapes: [
          [jade, tube([[0, -0.02, -0.04], [0, -0.22, -0.24], [0, -0.44, -0.46]], [0.09, 0.15, 0.08], 10)],
          [bronze, tube([[side * 0.07, 0.04, 0.08], [side * 0.09, -0.12, -0.02], [side * 0.08, -0.34, -0.22]], [0.06, 0.09, 0.03], 7), tube([[0, -0.02, 0.12], [0, -0.2, 0.02], [0, -0.3, -0.12]], [0.05, 0.05, 0.015], 6)],
          [shade, ball(0.1, 1)],
        ],
        limbs: [
          {
            at: [0, -0.46, -0.48],
            shapes: [
              [bronze, beam([0, 0, 0], [0, -0.3, 0.22], 0.085), ...[-0.08, 0.08].map((x) => box(0.11, 0.09, 0.3).translate(x, -0.31, 0.3))],
              [shade, rod(0.11, 0.11, 0.22, 12).rotateZ(Math.PI / 2), rod(0.075, 0.075, 0.24, 10).rotateZ(Math.PI / 2).translate(0, -0.26, 0.19)],
            ],
          },
        ],
      },
    ],
  }));
  return new Sculpture({ height: 3.36, limbs: [torso, hips, ...shoulders, ...legs] }, scale);
}

/** The points of the arched back of the flesh golem, from the waist over the shoulders to the head */
const BACK: Point[] = [[0, 1.82, -0.36], [0, 2.02, -0.52], [0, 2.34, -0.55], [0, 2.64, -0.42], [0, 2.85, -0.18], [0, 2.92, 0.12], [0, 2.84, 0.4], [0, 2.74, 0.56]];
const BACK_WIDTH = [0.12, 0.23, 0.3, 0.31, 0.28, 0.24, 0.2, 0.16];

/** The flesh golem of a necromancer: thin legs, long arms with clubs of bone, and a shell that arches over its head with one horn */
export function playerGolem(scale: number): Sculpture {
  const skin = rough(0x54231d, {}, { contrast: 0.9 });
  const shell = rough(0x742f24, { roughness: 0.7 });
  const pale = rough(0x8f7256, { roughness: 0.75 });
  const hand = rough(0x9c6a48, { roughness: 0.8 });
  const horn = rough(0xcdb586, { roughness: 0.6 });
  const dark = smooth(0x2a1a12, { roughness: 0.5 });

  const at = (index: number) => new Vector3(...BACK[index]);
  /* pale stripes around the shell, halfway between its points */
  const bands = BACK.slice(1).map((_, index) => {
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), at(index + 1).sub(at(index)).normalize());
    const middle = at(index).add(at(index + 1)).multiplyScalar(0.5);
    return ring((BACK_WIDTH[index] + BACK_WIDTH[index + 1]) / 2, 0.024).applyQuaternion(turn).scale(1.18, 1, 1).translate(middle.x, middle.y, middle.z);
  });
  /* the ridge lies on the outside of the arch, seen from a point in the middle of it */
  const ridge = BACK.map(([, y, z], index): Point => {
    const out = new Vector3(0, y - 2.2, z - 0.05).normalize().multiplyScalar(BACK_WIDTH[index]);
    return [0, y + out.y, z + out.z];
  });

  const body: Limb = {
    motion: all((part, { time }) => void (part.position.y = Math.sin(time * 1.4) * 0.012), lunging(0.2)),
    shapes: [
      [
        skin,
        tube([[0, 1.45, -0.08], [0, 1.72, -0.1], [0, 2.08, -0.08], [0, 2.4, -0.1]], [0.19, 0.21, 0.4, 0.24], 12).scale(1.15, 1, 0.78),
        ...both((side) => boulder(0.34, 0.3, 0.24, 811 + side).translate(side * 0.2, 2.14, 0.14)),
        boulder(0.5, 0.36, 0.36, 813).translate(0, 1.42, -0.08),
        tube([[0, 2.2, -0.2], [0, 2.55, 0], [0, 2.7, 0.42]], [0.24, 0.18, 0.13], 9),
      ],
      [shell, tube(BACK, BACK_WIDTH, 12).scale(1.18, 1, 1)],
      [pale, ...bands, tube(ridge, BACK_WIDTH.map((width) => width * 0.3), 6), tube([[0, 1.8, -0.45], [0, 1.6, -0.34], [0, 1.4, -0.27]], [0.06, 0.05, 0.02], 6)],
    ],
    limbs: [
      {
        at: [0, 2.74, 0.56],
        motion: nodding(0.3),
        shapes: [
          [shell, boulder(0.34, 0.36, 0.34, 815).translate(0, -0.02, 0.05), ...both((side) => cone(0.07, 0.24, 5).rotateX(-0.6).rotateZ(-side * 0.5).translate(side * 0.15, 0.14, -0.05))],
          [skin, boulder(0.24, 0.14, 0.26, 816).translate(0, -0.23, 0.08)],
          [
            horn,
            tube([[0, 0.01, 0.2], [0, -0.04, 0.44], [0, -0.07, 0.74]], [0.11, 0.075, 0.004], 8),
            ...[0.26, 0.35, 0.44, 0.52].map((z, index) => ring(0.1 - index * 0.016, 0.012).translate(0, -0.012 * index - 0.01, z)),
            cone(0.05, 0.24, 5).rotateX(-0.5).translate(0, 0.24, -0.02),
            ...[-0.1, -0.05, 0, 0.05, 0.1].map((x) => cone(0.018, 0.11, 4).rotateX(Math.PI).translate(x, -0.21, 0.18 - Math.abs(x) * 0.4)),
          ],
          [dark, ...both((side) => ball(0.028).translate(side * 0.14, 0.03, 0.19))],
        ],
      },
    ],
  };
  const arms = both((side): Limb => ({
    at: [side * 0.46, 2.18, -0.08],
    motion: striking(side, 1.4),
    shapes: [
      [skin, ball(0.19, 1), tube([[0, 0, 0], [side * 0.17, -0.3, -0.09], [side * 0.22, -0.55, -0.08], [side * 0.27, -0.78, -0.02]], [0.17, 0.14, 0.12, 0.09], 9), cone(0.06, 0.3, 4).rotateX(-2.2).translate(side * 0.24, -0.74, -0.13)],
      /* the clubs of bone and their claws */
      [hand, tube([[side * 0.27, -0.74, -0.02], [side * 0.33, -1.0, 0.05], [side * 0.38, -1.3, 0.11], [side * 0.39, -1.55, 0.13]], [0.09, 0.17, 0.19, 0.08], 9).scale(0.92, 1, 1), ...[-1.12, -1.32].map((y) => cone(0.05, 0.16, 4).rotateZ(-side * 1.7).translate(side * 0.53, y, 0.1))],
      [pale, ...[-1.05, -1.2, -1.36].map((y) => boulder(0.09, 0.09, 0.09, 820).translate(side * 0.26, y, 0.22))],
      [dark, tube([[side * 0.39, -1.52, 0.13], [side * 0.4, -1.76, 0.2], [side * 0.36, -1.94, 0.34]], [0.085, 0.05, 0.004], 7)],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.2, 1.4, -0.08],
    motion: trudging(side > 0 ? 0 : 1, 0.48),
    shapes: [[skin, tube([[0, 0.04, 0], [side * 0.04, -0.26, 0.12], [side * 0.05, -0.52, 0.2]], [0.17, 0.15, 0.09], 9)]],
    limbs: [
      {
        at: [side * 0.05, -0.52, 0.2],
        shapes: [
          [skin, ball(0.095, 1), tube([[0, 0, 0], [0, -0.2, -0.2], [0, -0.48, -0.34]], [0.09, 0.11, 0.065], 8)],
          [skin, tube([[0, -0.48, -0.34], [0, -0.68, -0.24], [0, -0.81, -0.1]], [0.065, 0.06, 0.075], 8)],
          [hand, ...[-0.065, 0.065].map((x) => tube([[x * 0.4, -0.8, -0.12], [x, -0.84, 0.04], [x * 1.3, -0.875, 0.16]], [0.065, 0.055, 0.008], 6))],
        ],
      },
    ],
  }));
  return new Sculpture({ height: 3.05, limbs: [body, ...arms, ...legs] }, scale);
}

export const PETS: LookTable = [
  [[23549], { build: playerMech, scale: 1 }],
  [[1792], { build: playerGolem, scale: 1 }],
];
