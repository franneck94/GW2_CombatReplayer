/* A body of old carved stones, held together by the magic of its color */
import { ball, box, cone, plate, ring, rod, shard } from "../../figure/geometry.ts";
import { glowing, rough } from "../creature.ts";
import { both, floating, nodding, Sculpture, stepping, striking, type Limb } from "../sculpture.ts";

/** A construct of old carved stones, held together by the magic of its color */
export const guardian = (color: number) => (scale: number) => {
  const [stone, shade, light] = [rough(0x7b808c), rough(0x40434d), glowing(color, 1.9)];
  const arms = both((side): Limb => ({
    at: [side * 0.68, 1.86, 0], motion: striking(side),
    shapes: [
      [stone, plate([[-0.22, -0.2], [0.2, -0.24], [0.3, 0.06], [0.12, 0.42], [-0.2, 0.2]], 0.34, 0.05).scale(side, 1, 1), rod(0.25, 0.16, 0.66, 5).translate(side * 0.1, -0.98, 0.04), box(0.32, 0.26, 0.36).translate(side * 0.1, -1.42, 0.06)],
      [shade, rod(0.1, 0.13, 0.42, 6).translate(side * 0.06, -0.42, 0), ...[-0.1, 0, 0.1].map((x) => box(0.075, 0.2, 0.1).translate(side * 0.1 + x, -1.6, 0.16))],
      [light, ball(0.09).translate(side * 0.08, -0.64, 0), box(0.02, 0.34, 0.02).translate(side * 0.1, -0.98, 0.26), box(0.2, 0.025, 0.02).translate(0, 0.02, 0.24)],
    ],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.24, 0.96, 0], motion: stepping(side > 0 ? 0 : 1),
    shapes: [
      [stone, rod(0.15, 0.2, 0.4, 5).translate(0, -0.2, 0), rod(0.24, 0.15, 0.42, 5).translate(side * 0.02, -0.7, 0), box(0.28, 0.12, 0.44).translate(side * 0.02, -0.9, 0.08)],
      [light, ball(0.075).translate(0, -0.45, 0)],
    ],
  }));
  return new Sculpture({
    height: 2.65,
    limbs: [
      {
        motion: floating(0, 0.025),
        shapes: [
          [stone, plate([[-0.44, 2.02], [0.44, 2.02], [0.54, 1.74], [0.28, 1.36], [-0.28, 1.36], [-0.54, 1.74]], 0.4, 0.06), plate([[-0.3, 1.14], [0.3, 1.14], [0.2, 0.88], [0, 0.74], [-0.2, 0.88]], 0.26, 0.05)],
          [shade, plate([[-0.24, 1.92], [0.24, 1.92], [0.28, 1.68], [0, 1.44], [-0.28, 1.68]], 0.05).translate(0, 0, 0.27), rod(0.13, 0.17, 0.3, 6).translate(0, 1.26, 0), ...[-0.3, 0.3].map((x) => cone(0.09, 0.5, 5).rotateX(-0.5).translate(x, 2.14, -0.18))],
          [light, shard(0.24, 0.46, 0.14).translate(0, 1.7, 0.31), ...[-1, 1].map((side) => box(0.24, 0.025, 0.02).rotateZ(side * 0.7).translate(side * 0.33, 1.62, 0.27)), ring(0.17, 0.02).rotateX(Math.PI / 2).translate(0, 1.26, 0)],
        ],
        limbs: [...arms, {
          at: [0, 2.08, 0.08], motion: nodding(0.2),
          shapes: [
            [stone, plate([[-0.15, 0], [0.15, 0], [0.2, 0.24], [0.1, 0.46], [0, 0.66], [-0.1, 0.46], [-0.2, 0.24]], 0.2, 0.04), ...[-1, 1].map((side) => cone(0.055, 0.34, 4).rotateZ(-side * 0.5).translate(side * 0.22, 0.42, 0))],
            [light, ...[-1, 1].map((side) => box(0.1, 0.035, 0.03).rotateZ(side * 0.3).translate(side * 0.075, 0.24, 0.16)), box(0.02, 0.2, 0.03).translate(0, 0.42, 0.15)],
          ],
        }],
      },
      ...legs,
    ],
  }, scale);
};
