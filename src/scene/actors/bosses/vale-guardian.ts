/* The Vale Guardian, the three guardians that it splits into, and the seekers that fly around it */
import { ball, join, plate, tube, turned } from "../../figure/geometry.ts";
import { glowing, smooth, starry } from "../creature.ts";
import { both, floating, nodding, Sculpture, stepping, striking, waving, type Limb } from "../sculpture.ts";

/** A thin blade that grows out of a joint, pointing away from the body */
const thorn = (side: number, points: [number, number][]) => plate(points.map(([x, y]) => [x * side, y]), 0.012, 0.016);

/** Slim and smooth like a human without a face, with a point like a flame on its head, and thorns at all joints */
const spirit = (skin: () => ReturnType<typeof smooth>, veins: () => ReturnType<typeof smooth>) => (scale: number) => {
  const [body, light] = [skin(), veins()];
  const arms = both((side): Limb => ({
    at: [side * 0.19, 1.57, -0.01], motion: striking(side, 1.5),
    shapes: [[
      body,
      tube([[-side * 0.03, 0.02, 0], [side * 0.055, -0.03, 0], [side * 0.12, -0.17, -0.01], [side * 0.18, -0.29, 0]], [0.066, 0.07, 0.05, 0.043], 10),
      thorn(side, [[-0.02, 0.05], [0.05, 0.17], [0.075, 0.02], [0.03, -0.06]]),
      thorn(side, [[0.075, -0.09], [0.185, -0.03], [0.15, -0.17]]),
    ]],
    limbs: [{
      at: [side * 0.18, -0.29, 0], motion: waving("x", 0.09, 1.1, side),
      shapes: [[
        body,
        tube([[0, 0.02, 0], [side * 0.045, -0.12, 0.025], [side * 0.092, -0.285, 0.056]], [0.042, 0.046, 0.024], 10),
        thorn(side, [[-0.02, -0.03], [0.07, 0.1], [0.085, -0.1], [0.04, -0.14]]),
        ball(0.04, 2).scale(0.6, 1.25, 0.95).translate(side * 0.1, -0.31, 0.06),
        ...[-0.03, -0.01, 0.012, 0.032].map((z, index) => tube([[side * 0.105, -0.34, 0.06 + z], [side * 0.12, -0.4, 0.065 + z * 1.2], [side * 0.112, -0.46 + Math.abs(index - 1.5) * 0.012, 0.075 + z * 1.3]], [0.013, 0.011, 0.002], 5)),
        tube([[side * 0.08, -0.3, 0.09], [side * 0.075, -0.36, 0.115]], [0.013, 0.004], 5),
      ]],
    }],
  }));
  const legs = both((side): Limb => ({
    at: [side * 0.09, 0.98, 0], motion: stepping(side > 0 ? 0 : 1, 0.4),
    shapes: [[
      body,
      tube([[0, 0.06, 0], [side * 0.012, -0.08, 0.012], [side * 0.012, -0.28, 0.015], [0, -0.46, 0.005]], [0.085, 0.094, 0.074, 0.054], 12),
      thorn(side, [[0.03, -0.2], [0.115, 0.02], [0.11, -0.12], [0.07, -0.34]]),
      thorn(side, [[0.045, 0.02], [0.085, 0.16], [0.105, 0.05]]),
    ]],
    limbs: [{
      at: [0, -0.46, 0], motion: (part, { stride }) => void (part.rotation.x = Math.max(0, Math.sin((stride + (side > 0 ? 0 : 1)) * Math.PI + 1.2)) * 0.4),
      shapes: [[
        body,
        tube([[0, 0.03, 0.005], [side * 0.012, -0.13, -0.022], [0, -0.3, -0.018], [0, -0.45, -0.01]], [0.053, 0.06, 0.038, 0.032], 12),
        thorn(side, [[0.02, -0.03], [0.125, 0.03], [0.095, -0.09], [0.04, -0.28]]),
        tube([[0, -0.47, -0.05], [0, -0.475, 0.03], [side * 0.012, -0.49, 0.15]], [0.03, 0.04, 0.02], 8),
      ]],
    }],
  }));
  const head: Limb = {
    at: [0, 1.66, 0.01], motion: nodding(0.25),
    shapes: [
      [
        body,
        tube([[0, -0.06, -0.01], [0, 0.04, 0], [0, 0.12, 0.01]], [0.06, 0.047, 0.05], 10),
        /* wide at the top and pointed above, like an onion */
        ball(0.105, 3).scale(1.02, 1.06, 1.04).translate(0, 0.25, -0.02),
        /* a long flat face with a sharp chin */
        tube([[0, 0.3, 0.005], [0, 0.2, 0.022], [0, 0.135, 0.05], [0, 0.1, 0.082]], [0.085, 0.082, 0.052, 0.012], 10),
        tube([[0, 0.3, 0.02], [0, 0.345, 0.0], [0, 0.4, 0.028], [0, 0.5, 0.045]], [0.07, 0.05, 0.022, 0.002], 8),
      ],
      /* it has no eyes, only lines on its forehead */
      [light, ...both((side) => tube([[side * 0.02, 0.33, 0.062], [side * 0.045, 0.285, 0.079], [side * 0.03, 0.235, 0.094]], [0.002, 0.006, 0.002], 4))],
    ],
  };
  return new Sculpture({
    height: 2.16,
    limbs: [
      {
        motion: floating(0, 0.012),
        shapes: [
          [
            body,
            turned([[0.02, 0.9], [0.11, 0.94], [0.155, 1.02], [0.15, 1.1], [0.118, 1.22], [0.122, 1.32], [0.158, 1.44], [0.185, 1.54], [0.15, 1.62], [0.055, 1.68]], 20).scale(1, 1, 0.68),
          ],
          [light, ...both((side) => join(
            tube([[side * 0.03, 1.6, 0.115], [side * 0.075, 1.555, 0.137], [side * 0.05, 1.47, 0.128], [side * 0.028, 1.36, 0.098]], [0.003, 0.008, 0.007, 0.002], 5),
            tube([[side * 0.12, 1.53, 0.105], [side * 0.105, 1.42, 0.095], [side * 0.07, 1.33, 0.084]], [0.002, 0.007, 0.002], 5),
          ))],
        ],
        limbs: [...arms, head],
      },
      ...legs,
    ],
  }, scale);
};

export const valeGuardian = spirit(() => starry(0xa9b1bd, 0xdce8ff, { stars: 0, shine: 0.5, emissive: 0x8fa3c4, emissiveIntensity: 0.16 }, { contrast: 0.3, depth: 0.25, grain: [1.6, 0.35, 1.6] }), () => glowing(0xe6eeff, 1.6));

/** They are made of light, brighter at their outlines. */
export const splitGuardian = (color: number, edge: number) => spirit(() => starry(color, edge, { stars: 0, shine: 1.5, emissive: color, emissiveIntensity: 0.55, opacity: 0.86 }, { contrast: 0.7, depth: 0.2, grain: [1.6, 0.35, 1.6] }), () => glowing(edge, 2.6));

/** A ball of red light, with small bolts that hang down from it */
export function seeker(scale: number): Sculpture {
  const [core, bolts] = [starry(0xd0142c, 0xff9ab0, { stars: 0, shine: 1.6, emissive: 0xff1c34, emissiveIntensity: 1.1 }), glowing(0xffc4d8, 2.4)];
  const arms = [0, 1, 2, 3, 4].map((index): Limb => {
    const [x, z, length] = [Math.cos(index * 1.26) * 0.2, Math.sin(index * 1.26) * 0.2, 0.6 + (index % 3) * 0.16];
    return { at: [x, 1.35, z], motion: waving(index % 2 ? "x" : "z", 0.35, 5 + index, index * 1.7), shapes: [[bolts, tube([[0, 0.05, 0], [x * 0.5, -length * 0.3, 0.06], [-x * 0.3, -length * 0.65, -0.07], [x, -length, 0]], [0.02, 0.016, 0.012, 0.002], 4)]] };
  });
  return new Sculpture({ height: 2.1, limbs: [{ motion: floating(0, 0.09), shapes: [[core, ball(0.42, 4).translate(0, 1.6, 0)]], limbs: arms }] }, scale);
}
