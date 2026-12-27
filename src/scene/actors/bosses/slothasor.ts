/* Slothasor and the slublings: orange hide that turns red at the head, long yellow arms with a thorn at the elbow, and white stripes around the eyes */
import { Vector3, type BufferGeometry } from "three";
import { ball, cone, join, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { glowing, painted, smooth } from "../creature.ts";
import { both, nodding, Sculpture, stepping, striking, type Limb } from "../sculpture.ts";

type Point = [x: number, y: number, z: number];

/** From the ground to the shoulder */
const LIMB: Gradient = [[0, 0x4a3414], [0.16, 0x7c5a1c], [0.42, 0xb08a24], [0.64, 0xa06418], [1, 0x8a2e0e]];
/** From the rear to the forehead */
const FUR: Gradient = [[0, 0x8a6a22], [0.4, 0x8c4a14], [0.7, 0x8a2e0c], [0.9, 0xae340c], [1, 0xc43c0e]];
const BELLY: Gradient = [[0, 0xd8cfae], [1, 0xc0a472]];
const FACE: Gradient = [[0, 0xa87a2c], [0.3, 0x8a2810], [0.62, 0xc8380e], [1, 0x8a220a]];

const alongZ = (geometry: BufferGeometry, from: number, to: number, gradient: Gradient) => tinted(geometry, (_, __, z) => [(z - from) / (to - from), gradient]);
const alongY = (geometry: BufferGeometry, from: number, to: number, gradient: Gradient) => tinted(geometry, (_, y) => [(y - from) / (to - from), gradient]);

/** A claw from a place in a direction. It bends down at its end. */
function claw([x, y, z]: Point, turn: number, length: number, thick: number): BufferGeometry {
  const [side, front] = [Math.sin(turn), Math.cos(turn)];
  return tube([[x, y, z], [x + side * length * 0.55, y + length * 0.12, z + front * length * 0.55], [x + side * length, y - length * 0.22, z + front * length]], [thick, thick * 0.72, thick * 0.06], 6);
}

/** Three white lines above an eye and one below it, which follow the round head */
function stripes(side: number, reach: Vector3, middle: Vector3): BufferGeometry[] {
  const onHead = (across: number, up: number): Point => {
    const direction = new Vector3(Math.sin(across) * Math.cos(up) * side, Math.sin(up), Math.cos(across) * Math.cos(up)).multiply(reach).multiplyScalar(1.015).add(middle);
    return [direction.x, direction.y, direction.z];
  };
  return [[[0.1, -0.06], [0.42, 0.3], [0.95, 0.28]], [[0.05, 0.0], [0.2, 0.42], [0.42, 0.66]], [[0.26, -0.3], [0.62, -0.26], [1.02, 0.0]]]
    .map((line) => tube(line.map(([across, up]) => onHead(across, up)), [0.012, 0.021, 0.004], 5));
}

export function slothasor(scale: number): Sculpture {
  /* a wet hide with folds, not fur */
  const fur = painted({ roughness: 0.45 }, { contrast: 0.85, grain: [1.6, 1.6, 0.45] });
  const skin = painted({ roughness: 0.42 }, { contrast: 0.8, grain: [2.4, 0.5, 2.4] });
  const [dark, white, eyes] = [smooth(0x1a110d), smooth(0xe0d2b0), glowing(0xff2a14, 2)];

  const arms = both((side): Limb => ({
    at: [side * 0.4, 1.55, 0.36], motion: striking(side, 0.8),
    shapes: [
      [skin, alongY(join(
        ball(0.33, 3).scale(0.86, 1.2, 1.12),
        tube([[side * 0.02, 0.08, 0], [side * 0.13, -0.38, -0.05], [side * 0.17, -0.8, 0.04], [side * 0.14, -1.16, 0.12], [side * 0.1, -1.36, 0.14]], [0.27, 0.245, 0.215, 0.17, 0.15], 14),
        ball(0.19, 2).scale(0.95, 0.9, 1.1).translate(side * 0.1, -1.36, 0.17),
        ...[-0.1, 0.02, 0.13].map((x) => ball(0.085, 2).scale(0.9, 0.9, 1.5).translate(side * 0.1 + x, -1.44, 0.32)),
      ), -1.5, 0.35, LIMB)],
      [dark,
        ...[-0.11, 0.02, 0.14].map((x) => tube([[side * 0.1 + x, -1.44, 0.36], [side * 0.1 + x * 1.15, -1.53, 0.34], [side * 0.1 + x, -1.54, 0.14], [side * 0.1 + x * 0.8, -1.47, 0.04]], [0.062, 0.05, 0.034, 0.004], 7)),
        tube([[side * 0.2, -0.42, -0.1], [side * 0.36, -0.28, -0.3], [side * 0.48, -0.04, -0.4], [side * 0.55, 0.24, -0.42]], [0.13, 0.095, 0.055, 0.004], 8),
      ],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.3, 1.1, -0.56], motion: stepping(side > 0 ? 0 : 1, 0.4),
    shapes: [
      [skin, alongY(join(
        ball(0.31, 3).scale(0.84, 1.1, 1.05),
        tube([[side * 0.03, 0.02, 0], [side * 0.1, -0.36, 0.14], [side * 0.12, -0.58, -0.1], [side * 0.12, -0.82, -0.22], [side * 0.12, -0.98, -0.08]], [0.28, 0.22, 0.15, 0.115, 0.13], 12),
        ball(0.15, 2).scale(1.05, 0.6, 1.5).translate(side * 0.12, -1.0, 0.04),
      ), -1.1, 0.35, LIMB)],
      [dark, ...[-0.4, 0, 0.4].map((turn) => claw([side * 0.12 + Math.sin(turn) * 0.16, -1.02, 0.18], turn, 0.22, 0.045))],
    ],
  }));
  const [reach, middle] = [new Vector3(0.3, 0.27, 0.34), new Vector3(0, -0.2, 0.3)];
  return new Sculpture({
    height: 2.25,
    limbs: [
      {
        shapes: [
          [fur, alongZ(join(
            tube([[0, 1.42, -0.86], [0, 1.52, -0.56], [0, 1.68, -0.16], [0, 1.78, 0.24], [0, 1.72, 0.58], [0, 1.6, 0.78]], [0.18, 0.33, 0.41, 0.47, 0.4, 0.3], 18),
            tube([[0, 1.36, -0.82], [0, 1.24, -1.02], [0, 1.06, -1.14]], [0.13, 0.09, 0.03], 8),
          ), -1.1, 0.95, FUR)],
          [skin, alongZ(tube([[0, 1.3, -0.62], [0, 1.3, -0.2], [0, 1.42, 0.3], [0, 1.45, 0.62]], [0.26, 0.36, 0.38, 0.24], 14), -0.7, 0.6, BELLY)],
          /* scales with small thorns at the sides */
          [dark, ...both((side) => join(...[[0.3, 2.02, 0.2], [0.33, 1.86, -0.1], [0.34, 1.72, -0.34], [0.22, 1.98, -0.16]].map(([x, y, z]) => cone(0.035, 0.12, 5).rotateX(-0.7).rotateZ(side * -0.6).translate(side * x, y, z)))) ],
        ],
      },
      ...arms, ...legs,
      {
        at: [0, 1.62, 0.7], motion: nodding(0.22),
        shapes: [
          [fur, alongY(join(ball(0.3, 3).scale(1.02, 1.0, 1.05).translate(0, 0, 0.08), ball(1, 3).scale(reach.x, reach.y, reach.z).translate(middle.x, middle.y, middle.z), ball(0.15, 2).scale(1.15, 0.72, 1).translate(0, -0.33, 0.53)), -0.46, 0.2, FACE)],
          [white, ...both((side) => join(...stripes(side, reach, middle))), ...[[-0.11, 0.16], [-0.05, 0.09], [0.05, 0.09], [0.11, 0.16]].map(([x, size]) => cone(0.028, size, 6).rotateX(Math.PI).translate(x, -0.4 - size * 0.25, 0.63 - x * x * 5)), ...both((side) => tube([[side * 0.13, -0.33, 0.56], [side * 0.22, -0.4, 0.55], [side * 0.27, -0.33, 0.52]], [0.032, 0.022, 0.003], 6))],
          [dark, ...[-0.2, -0.16, -0.11, 0.12, 0.17, 0.21].map((x, index) => tube([[x, -0.36, 0.44], [x * 1.1, -0.56, 0.46], [x * 0.95, -0.76 - (index % 3) * 0.09, 0.42]], [0.016, 0.012, 0.002], 4))],
          [dark, ball(0.13, 2).scale(1.05, 0.26, 0.9).translate(0, -0.4, 0.56), ball(0.045, 1).scale(1.3, 0.8, 0.8).translate(0, -0.27, 0.655), ...both((side) => ball(0.055, 2).scale(1.4, 0.7, 0.5).translate(side * 0.14, -0.18, 0.585))],
          [eyes, ...both((side) => ball(0.015, 1).translate(side * 0.14, -0.18, 0.612))],
        ],
      },
    ],
  }, scale);
}

/** A long animal with a broad red face on thin legs. Players turn into it as well. */
export function slubling(scale: number): Sculpture {
  const fur = painted({}, { contrast: 0.9, grain: [1.6, 1.6, 0.5] });
  const [dark, limb, white, eyes] = [smooth(0x1a110d), smooth(0x4a2016), smooth(0xe0d2b0), glowing(0xff2a14, 1.6)];
  const legs = [0.42, 0.18].flatMap((z, row) => both((side): Limb => ({
    at: [side * 0.2, 0.62, z], motion: stepping((side > 0 ? 0 : 1) + row, 0.6),
    shapes: [[limb, tube([[0, 0.04, 0], [side * 0.12, -0.24, -0.03], [side * 0.12, -0.56, 0.05]], [0.08, 0.052, 0.038], 10)], [dark, tube([[side * 0.12, -0.5, 0.04], [side * 0.13, -0.6, 0.12]], [0.05, 0.01], 5), ball(0.062, 2).scale(1, 0.5, 1).translate(side * 0.115, -0.25, -0.025)]],
  })));
  const [reach, middle] = [new Vector3(0.36, 0.25, 0.3), new Vector3(0, 0, 0.1)];
  return new Sculpture({
    height: 1.05,
    limbs: [
      {
        shapes: [
          [fur, alongZ(tube([[0, 0.3, -1.1], [0, 0.5, -0.8], [0, 0.68, -0.35], [0, 0.78, 0.15], [0, 0.76, 0.5]], [0.03, 0.15, 0.24, 0.28, 0.26], 14), -1.1, 0.65, FUR)],
          [dark, ...[-0.8, -0.55, -0.3].flatMap((z) => both((side) => cone(0.03, 0.1, 5).rotateZ(side * -1.9).translate(side * 0.2, 0.52 + z * 0.12, z))), ...[-0.1, 0.12].map((z) => cone(0.03, 0.12, 5).rotateX(-0.6).translate(0, 1.06, z))],
        ],
      },
      ...legs,
      {
        at: [0, 0.76, 0.52], motion: nodding(0.25),
        shapes: [
          [fur, alongY(join(ball(1, 3).scale(reach.x, reach.y, reach.z).translate(0, 0, 0.1)), -0.25, 0.27, FACE)],
          [white, ...both((side) => join(...stripes(side, reach, middle))), ...[-0.1, -0.04, 0.04, 0.1].map((x) => cone(0.016, 0.06, 5).translate(x, -0.13, 0.35 - x * x * 3))],
          [dark, ball(0.045, 1).scale(1.3, 0.8, 0.8).translate(0, -0.05, 0.4), ...both((side) => ball(0.055, 2).scale(1.4, 0.65, 0.5).translate(side * 0.17, 0.01, 0.35))],
          [eyes, ...both((side) => ball(0.014, 1).translate(side * 0.17, 0.01, 0.377))],
        ],
      },
    ],
  }, scale);
}
