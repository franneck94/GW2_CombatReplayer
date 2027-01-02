/* The Vale Guardian, the three guardians that it splits into, and the seekers that fly around it */
import { ball, join, ring, plate, tinted, tube, turned, type Gradient } from "../../figure/geometry.ts";
import { glowing, painted, smooth, starry } from "../creature.ts";
import { both, floating, nodding, Sculpture, stepping, striking, waving, type Limb, type Motion } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { vein } from "./traced.ts";

/** A thin blade that grows out of a joint, pointing away from the body */
const thorn = (side: number, points: [number, number][]) => plate(points.map(([x, y]) => [x * side, y]), 0.012, 0.016);

const TORSO: [number, number][] = [[0.02, 0.9], [0.11, 0.94], [0.155, 1.02], [0.15, 1.1], [0.118, 1.22], [0.122, 1.32], [0.158, 1.44], [0.185, 1.54], [0.15, 1.62], [0.055, 1.68]];
/** From the hips to the neck */
const CLOUDS: Gradient = [[0, 0x6ac0dc], [0.22, 0x2a6a9c], [0.45, 0x14406a], [0.66, 0x14685e], [0.84, 0x4aa8c4], [1, 0x8ad8ec]];

/** Magic Storm. It raises both arms and throws them down as the storm breaks loose, this many seconds after it started, as in the logs. */
const STORM = { skill: 31419, lands: 4.9 };
/** It draws its right arm back and drives it forward, and the hit lands after this. */
const PUNCH = { skill: 31442, lands: 0.6 };

const limit = (value: number) => Math.min(1, Math.max(0, value));

function guarding(side: 1 | -1): Motion {
  const usual = striking(side, 1.5);
  return (part, moment) => {
    const { action } = moment.pose;
    const since = action?.since ?? 0;
    if (action?.skill === STORM.skill) {
      const raised = limit(since / 1.2) * (1 - limit((since - STORM.lands + 0.25) / 0.25));
      part.rotation.x = -raised * 2.5;
      /* out to the sides, and it trembles with the power that it gathers */
      part.rotation.z = side * raised * (0.6 + Math.sin(moment.time * 23) * 0.04);
    } else if (action?.skill === PUNCH.skill && side < 0) {
      const drawn = limit(since / 0.4) * (1 - limit((since - PUNCH.lands + 0.2) / 0.2));
      const driven = limit((since - PUNCH.lands + 0.2) / 0.2) * (1 - limit((since - PUNCH.lands - 0.3) / 0.5));
      part.rotation.x = drawn * 0.7 - driven * 1.7;
      part.rotation.z = 0;
    } else usual(part, moment);
  };
}

/** A part of the body with lightning under its skin, at some sides of it */
const charged = (places: Point[], radii: number[], sides: number, angles: number[], seed: number) => ({
  flesh: tube(places, radii, sides),
  bolts: angles.map((angle, index) => vein(places, radii, angle, seed + index * 3.7, index ? 0.0045 : 0.007)),
});

/** Slim and smooth like a human without a face, with a point like a flame on its head, and thorns at all joints */
const spirit = (skin: () => ReturnType<typeof smooth>, veins: () => ReturnType<typeof smooth>, clouds?: () => ReturnType<typeof smooth>, patches = 0x10486a) => (scale: number) => {
  const [body, light] = [skin(), veins()];
  const arms = both((side): Limb => {
    const upper = charged([[-side * 0.03, 0.02, 0], [side * 0.055, -0.03, 0], [side * 0.12, -0.17, -0.01], [side * 0.18, -0.29, 0]], [0.066, 0.07, 0.05, 0.043], 10, [side * 0.5], 3 + side);
    const lower = charged([[0, 0.02, 0], [side * 0.045, -0.12, 0.025], [side * 0.092, -0.285, 0.056]], [0.042, 0.046, 0.024], 10, [side * 0.2, side * 1.5], 9 + side);
    return {
    at: [side * 0.19, 1.57, -0.01], motion: guarding(side),
    shapes: [[
      body,
      upper.flesh,
      thorn(side, [[-0.02, 0.05], [0.05, 0.17], [0.075, 0.02], [0.03, -0.06]]),
      thorn(side, [[0.075, -0.09], [0.185, -0.03], [0.15, -0.17]]),
    ], [light, ...upper.bolts]],
    limbs: [{
      at: [side * 0.18, -0.29, 0], motion: waving("x", 0.09, 1.1, side),
      shapes: [[
        body,
        lower.flesh,
        thorn(side, [[-0.02, -0.03], [0.07, 0.1], [0.085, -0.1], [0.04, -0.14]]),
        ball(0.04, 2).scale(0.6, 1.25, 0.95).translate(side * 0.1, -0.31, 0.06),
        ...[-0.03, -0.01, 0.012, 0.032].map((z, index) => tube([[side * 0.105, -0.34, 0.06 + z], [side * 0.12, -0.4, 0.065 + z * 1.2], [side * 0.112, -0.46 + Math.abs(index - 1.5) * 0.012, 0.075 + z * 1.3]], [0.013, 0.011, 0.002], 5)),
        tube([[side * 0.08, -0.3, 0.09], [side * 0.075, -0.36, 0.115]], [0.013, 0.004], 5),
      ], [light, ...lower.bolts]],
    }],
    };
  });
  const legs = both((side): Limb => {
    const upper = charged([[0, 0.06, 0], [side * 0.012, -0.08, 0.012], [side * 0.012, -0.28, 0.015], [0, -0.46, 0.005]], [0.085, 0.094, 0.074, 0.054], 12, [side * 0.1, side * 0.9, -side * 0.6], 15 + side);
    const lower = charged([[0, 0.03, 0.005], [side * 0.012, -0.13, -0.022], [0, -0.3, -0.018], [0, -0.45, -0.01]], [0.053, 0.06, 0.038, 0.032], 12, [side * 0.2, -side * 0.8, side * 1.4], 21 + side);
    return {
    at: [side * 0.09, 0.98, 0], motion: stepping(side > 0 ? 0 : 1, 0.4),
    shapes: [[
      body,
      upper.flesh,
      thorn(side, [[0.03, -0.2], [0.115, 0.02], [0.11, -0.12], [0.07, -0.34]]),
      thorn(side, [[0.045, 0.02], [0.085, 0.16], [0.105, 0.05]]),
    ], [light, ...upper.bolts]],
    limbs: [{
      at: [0, -0.46, 0], motion: (part, { stride }) => void (part.rotation.x = Math.max(0, Math.sin((stride + (side > 0 ? 0 : 1)) * Math.PI + 1.2)) * 0.4),
      shapes: [[
        body,
        lower.flesh,
        thorn(side, [[0.02, -0.03], [0.125, 0.03], [0.095, -0.09], [0.04, -0.28]]),
        tube([[0, -0.47, -0.05], [0, -0.475, 0.03], [side * 0.012, -0.49, 0.15]], [0.03, 0.04, 0.02], 8),
      ], [light, ...lower.bolts]],
    }],
    };
  });
  const deep = smooth(clouds ? 0x10486a : patches, { roughness: 0.3 });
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
      /* one round eye like a lens in the middle of its face */
      [light, ring(0.042, 0.006).translate(0, 0.255, 0.092), ball(0.014, 1).translate(0, 0.255, 0.092), ...both((side) => tube([[side * 0.02, 0.33, 0.062], [side * 0.055, 0.29, 0.072], [side * 0.075, 0.23, 0.05]], [0.002, 0.005, 0.002], 4))],
      [deep, ball(0.036, 2).scale(1, 1, 0.45).translate(0, 0.255, 0.086)],
    ],
  };
  return new Sculpture({
    height: 2.16,
    limbs: [
      {
        motion: floating(0, 0.012),
        shapes: [
          /* dark clouds in its chest and belly, that fade into the light of the rest */
          clouds
            ? [clouds(), tinted(turned(TORSO, 20).scale(1, 1, 0.68), (_, y) => [(y - 0.9) / 0.78, CLOUDS])]
            : [body, turned(TORSO, 20).scale(1, 1, 0.68)],
          /* the bolt that runs across its chest */
          [light, vein([[-0.07, 1.47, 0], [0.01, 1.36, 0], [0.04, 1.25, 0], [0.15, 1.3, 0]], [0.135, 0.105, 0.09, 0.1], 0, 5, 0.009)],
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

/** Like clear blue glass full of clouds and lightning */
export const valeGuardian = spirit(() => starry(0x2a86b8, 0xc4f4ff, { stars: 0, shine: 1.1, emissive: 0x1a5c88, emissiveIntensity: 0.42 }, { contrast: 1.15, depth: 0.25, grain: [1.6, 0.7, 1.6] }), () => glowing(0xd8f6ff, 2), () => painted({ roughness: 0.4, emissive: 0x0a3048, emissiveIntensity: 0.7 }, { contrast: 0.9, depth: 0.25, grain: [1.8, 0.8, 1.8] }));

/** They are made of light, brighter at their outlines. */
export const splitGuardian = (color: number, edge: number) => spirit(() => starry(color, edge, { stars: 0, shine: 1.5, emissive: color, emissiveIntensity: 0.55, opacity: 0.86 }, { contrast: 0.7, depth: 0.2, grain: [1.6, 0.35, 1.6] }), () => glowing(edge, 2.6), undefined, color);

/** A ball of red light, with small bolts that hang down from it */
export function seeker(scale: number): Sculpture {
  const [core, bolts] = [starry(0xd0142c, 0xff9ab0, { stars: 0, shine: 1.6, emissive: 0xff1c34, emissiveIntensity: 1.1 }), glowing(0xffc4d8, 2.4)];
  const arms = [0, 1, 2, 3, 4].map((index): Limb => {
    const [x, z, length] = [Math.cos(index * 1.26) * 0.2, Math.sin(index * 1.26) * 0.2, 0.6 + (index % 3) * 0.16];
    return { at: [x, 1.35, z], motion: waving(index % 2 ? "x" : "z", 0.35, 5 + index, index * 1.7), shapes: [[bolts, tube([[0, 0.05, 0], [x * 0.5, -length * 0.3, 0.06], [-x * 0.3, -length * 0.65, -0.07], [x, -length, 0]], [0.02, 0.016, 0.012, 0.002], 4)]] };
  });
  return new Sculpture({ height: 2.1, limbs: [{ motion: floating(0, 0.09), shapes: [[core, ball(0.42, 4).translate(0, 1.6, 0)]], limbs: arms }] }, scale);
}
