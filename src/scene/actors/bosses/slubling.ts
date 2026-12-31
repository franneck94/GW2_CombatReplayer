/* The slublings at Slothasor: orange hide that turns red at the head, and white stripes around the eyes */
import { Vector3, type BufferGeometry } from "three";
import { ball, cone, join, tinted, tube, type Gradient } from "../../figure/geometry.ts";
import { glowing, painted, smooth } from "../creature.ts";
import { both, nodding, Sculpture, stepping, type Limb } from "../sculpture.ts";

type Point = [x: number, y: number, z: number];

/** From the rear to the forehead */
const FUR: Gradient = [[0, 0x8a6a22], [0.4, 0x8c4a14], [0.7, 0x8a2e0c], [0.9, 0xae340c], [1, 0xc43c0e]];
const FACE: Gradient = [[0, 0xa87a2c], [0.3, 0x8a2810], [0.62, 0xc8380e], [1, 0x8a220a]];

const alongZ = (geometry: BufferGeometry, from: number, to: number, gradient: Gradient) => tinted(geometry, (_, __, z) => [(z - from) / (to - from), gradient]);
const alongY = (geometry: BufferGeometry, from: number, to: number, gradient: Gradient) => tinted(geometry, (_, y) => [(y - from) / (to - from), gradient]);

/** Three white lines above an eye and one below it, which follow the round head */
function stripes(side: number, reach: Vector3, middle: Vector3): BufferGeometry[] {
  const onHead = (across: number, up: number): Point => {
    const direction = new Vector3(Math.sin(across) * Math.cos(up) * side, Math.sin(up), Math.cos(across) * Math.cos(up)).multiply(reach).multiplyScalar(1.015).add(middle);
    return [direction.x, direction.y, direction.z];
  };
  return [[[0.1, -0.06], [0.42, 0.3], [0.95, 0.28]], [[0.05, 0.0], [0.2, 0.42], [0.42, 0.66]], [[0.26, -0.3], [0.62, -0.26], [1.02, 0.0]]]
    .map((line) => tube(line.map(([across, up]) => onHead(across, up)), [0.012, 0.021, 0.004], 5));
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
