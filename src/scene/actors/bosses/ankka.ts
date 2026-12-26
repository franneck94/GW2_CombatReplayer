/*
 * What Ankka calls up: the hallucinations of a krait, a lich and quaggans, the spiders, the bloated spites,
 * the hatred, the head of Zhaitan's Reach and the eye of the antipathy. The shapes follow their portraits.
 */
import { ball, boulder, bowl, cone, join, ring, rod, tube, turned } from "../../figure/geometry.ts";
import { glowing, metal, rough, smooth } from "../creature.ts";
import type { LookTable } from "../look.ts";
import { all, around, both, crawling, floating, nodding, Sculpture, stepping, striking, waving, type Limb, type Motion } from "../sculpture.ts";

const WAVE_OF_TORMENT = [64669, 67839];
const THRASH = [64805, 66861];
const SLAM = [66534, 66397];

/** A serpent that stands on its coiled tail, with long fangs */
function krait(scale: number): Sculpture {
  const [skin, belly, fang, eye] = [rough(0x3e5a48, { emissive: 0x2a5a42, emissiveIntensity: 0.25 }), rough(0x8a8a6a), smooth(0xe4dcc0, { roughness: 0.4 }), glowing(0xb8ff5a, 1.6)];
  const arms = both((side): Limb => ({
    at: [side * 0.2, 1.3, 0], motion: striking(side, 1.4),
    shapes: [[skin, tube([[0, 0, 0], [side * 0.26, -0.18, 0.02], [side * 0.3, -0.42, 0.24]], [0.09, 0.065, 0.04])], [fang, ...[-0.05, 0, 0.05].map((x) => cone(0.018, 0.18, 4).rotateX(2.3).translate(side * 0.3 + x, -0.48, 0.32))]],
  }));
  return new Sculpture({
    height: 2.2,
    limbs: [
      { shapes: [[skin, ring(0.48, 0.19).rotateX(Math.PI / 2).translate(0, 0.19, -0.1), ring(0.3, 0.17).rotateX(Math.PI / 2).translate(0, 0.46, -0.12)]] },
      { at: [0.45, 0.16, -0.35], motion: waving("y", 0.35, 1.6), shapes: [[skin, tube([[0, 0, 0], [0.3, -0.04, -0.3], [0.2, -0.08, -0.7], [0.45, -0.1, -1]], [0.16, 0.12, 0.07, 0.005], 8)]] },
      {
        at: [0, 0.5, -0.1], motion: all(waving("z", 0.09, 1.3), (part, { strike }) => void (part.rotation.x = strike * 0.3)),
        shapes: [
          [skin, tube([[0, 0, 0], [0, 0.35, -0.06], [0, 0.75, 0.04], [0, 1.05, 0.14]], [0.26, 0.22, 0.2, 0.13], 10)],
          [belly, tube([[0, 0.05, 0.16], [0, 0.4, 0.12], [0, 0.78, 0.17], [0, 1, 0.21]], [0.13, 0.13, 0.12, 0.07], 8)],
          [fang, ...[0.25, 0.45, 0.65, 0.85].map((y, index) => cone(0.035, 0.24, 4).rotateX(-1.3).translate(0, y, -0.24 + index * 0.03))],
        ],
        limbs: [{
          at: [0, 1.12, 0.18], motion: nodding(0.45),
          shapes: [
            [skin, ball(0.2, 2).scale(1.15, 0.85, 1.3), tube([[0, 0.02, 0.1], [0, -0.03, 0.34], [0, -0.07, 0.5]], [0.14, 0.09, 0.03], 8), tube([[0, -0.12, 0.05], [0, -0.22, 0.28], [0, -0.2, 0.42]], [0.09, 0.06, 0.01], 6), ...both((side) => tube([[side * 0.15, 0.08, -0.05], [side * 0.36, 0.2, -0.2], [side * 0.42, 0.36, -0.34]], [0.07, 0.04, 0.003], 5))],
            [fang, ...both((side) => tube([[side * 0.11, -0.05, 0.34], [side * 0.18, -0.2, 0.46], [side * 0.14, -0.4, 0.5]], [0.04, 0.028, 0.002], 5)), ...[-0.06, 0.06].map((x) => cone(0.016, 0.09, 4).rotateX(Math.PI).translate(x, -0.11, 0.44))],
            [eye, ...both((side) => ball(0.034, 1).translate(side * 0.14, 0.07, 0.18))],
          ],
        }],
      },
      ...arms,
    ],
  }, scale);
}

/** A skeleton in torn robes that floats, with horns around its hood and light in its chest */
const lich = (robeColor: number, light: number, crowned: boolean) => (scale: number): Sculpture => {
  const [robe, bone, soul] = [rough(robeColor, { emissive: light, emissiveIntensity: 0.08 }), rough(0x9a9a7c), glowing(light, 1.6)];
  const arms = both((side): Limb => ({
    at: [side * 0.34, 1.5, 0], motion: all(striking(side, 1.7), waving("z", 0.12, 1.1, side)),
    shapes: [
      [robe, tube([[0, 0, 0], [side * 0.2, -0.22, -0.02], [side * 0.3, -0.45, 0.12]], [0.11, 0.1, 0.13], 7)],
      [bone, tube([[side * 0.3, -0.45, 0.12], [side * 0.34, -0.6, 0.3]], [0.035, 0.03], 5), ...[-0.06, -0.02, 0.02, 0.06].map((x) => cone(0.014, 0.22, 4).rotateX(1.9).translate(side * 0.34 + x, -0.66, 0.38))],
      [soul, ball(0.055, 1).translate(side * 0.34, -0.6, 0.32)],
    ],
  }));
  return new Sculpture({
    height: 2.4, motion: floating(0, 0.09),
    limbs: [
      { shapes: [
        [robe, turned([[0.2, 0.75], [0.3, 0.95], [0.25, 1.15], [0.34, 1.42], [0.24, 1.6], [0.1, 1.68]], 13).scale(1, 1, 0.75), ...around(9, (angle, index) => cone(0.11, 0.62 + (index % 3) * 0.14, 4).rotateX(Math.PI).translate(0, 0.52 - (index % 3) * 0.06, 0.18).rotateY(angle))],
        [bone, ...[1.2, 1.3, 1.4].map((y, index) => ring(0.22 + index * 0.03, 0.022, Math.PI).rotateX(Math.PI / 2).scale(1, 1, 0.75).translate(0, y, 0.04)), ...both((side) => join(...[0, 1, 2].map((index) => tube([[side * 0.3, 1.55, -0.05], [side * (0.5 + index * 0.08), 1.72 + index * 0.06, -0.1 - index * 0.08], [side * (0.55 + index * 0.1), 1.98 + index * 0.02, -0.12 - index * 0.1]], [0.045, 0.026, 0.002], 5))))],
        [soul, ball(0.11, 1).translate(0, 1.28, 0.16)],
      ] },
      ...arms,
      { at: [0, 1.82, 0.04], motion: nodding(0.3), shapes: [
        [bone, ball(0.15, 2).scale(0.95, 1.05, 0.95), rod(0.08, 0.11, 0.1, 8).translate(0, -0.14, 0.03)],
        [robe, bowl(0.2, Math.PI * 0.62).rotateX(-0.7).translate(0, 0.02, -0.03)],
        [bone, ...both((side) => tube([[side * 0.11, 0.1, 0], [side * 0.26, 0.2, -0.02], [side * 0.3, 0.42, 0]], [0.04, 0.026, 0.002], 5)), ...(crowned ? [-0.09, -0.045, 0, 0.045, 0.09].map((x) => cone(0.018, 0.24 - Math.abs(x), 4).translate(x, 0.24, 0.07)) : [])],
        [soul, ...both((side) => ball(0.032, 1).translate(side * 0.055, 0.02, 0.13)), ball(0.05, 0).scale(1.3, 0.35, 0.4).translate(0, -0.11, 0.12)],
      ] },
    ],
  }, scale);
};

/** A round quaggan that has been dead for a while. It swells before it bursts. */
function quaggan(scale: number): Sculpture {
  const [skin, dark, bone, eye] = [rough(0x86a890, { emissive: 0x3a8a5a, emissiveIntensity: 0.3 }), smooth(0x1c2a22), rough(0xc8c4a4), glowing(0x6affc0, 1.7)];
  const swelling: Motion = (part, { time, pose }) => {
    const progress = pose.action && WAVE_OF_TORMENT.includes(pose.action.skill ?? 0) ? pose.action.progress : 0;
    const size = 1 + progress * 0.45 + Math.sin(time * (6 + progress * 30)) * 0.015 * (1 + progress * 3);
    part.scale.setScalar(size);
  };
  return new Sculpture({
    height: 1.5, motion: swelling,
    limbs: [
      { shapes: [
        [skin, ball(0.52, 2).scale(1, 0.95, 1.05).translate(0, 0.68, -0.05), ball(0.38, 2).translate(0, 0.98, 0.18), tube([[0, 0.55, -0.45], [0, 0.45, -0.75], [0, 0.6, -1]], [0.2, 0.09, 0.02], 7)],
        [bone, ...[0.55, 0.72, 0.9].map((y) => ring(0.46, 0.022, Math.PI * 0.55).rotateX(Math.PI / 2).rotateY(-0.9).translate(0, y, -0.02)), ...[-0.3, -0.05, 0.2].map((z, index) => cone(0.05, 0.22, 4).rotateX(-0.6 - index * 0.2).translate(0, 1.28 - index * 0.06 - Math.abs(z) * 0.3, z - 0.15))],
        [dark, ball(0.2, 1).scale(1.3, 0.45, 0.5).translate(0, 0.86, 0.52)],
        [eye, ...both((side) => ball(0.05, 1).translate(side * 0.17, 1.12, 0.48))],
      ] },
      ...both((side): Limb => ({ at: [side * 0.45, 0.72, 0.12], motion: striking(side, 1), shapes: [[skin, tube([[0, 0, 0], [side * 0.2, -0.14, 0.08], [side * 0.24, -0.34, 0.18]], [0.14, 0.11, 0.08])], [bone, ...[-0.05, 0.05].map((x) => cone(0.022, 0.12, 4).rotateX(Math.PI).translate(side * 0.24 + x, -0.42, 0.2))]] })),
      ...both((side): Limb => ({ at: [side * 0.24, 0.34, 0], motion: stepping(side > 0 ? 0 : 1, 0.6), shapes: [[skin, rod(0.14, 0.17, 0.3, 8).translate(0, -0.14, 0), ball(0.17, 1).scale(1.1, 0.5, 1.5).translate(0, -0.28, 0.1)]] })),
    ],
  }, scale);
}

/** A black spider with a white light below its head */
function spider(scale: number): Sculpture {
  const [shell, leg, light] = [smooth(0x14161a, { roughness: 0.4, metalness: 0.3 }), smooth(0x23222c, { roughness: 0.5 }), glowing(0xd8f4ff, 1.5)];
  const legs = [0.55, 1.15, 1.85, 2.5].flatMap((turn, row) => both((side): Limb => {
    const [x, z] = [side * Math.sin(turn), Math.cos(turn)];
    return {
      at: [x * 0.12, 0.34, z * 0.12], motion: crawling(row * 1.7 + (side > 0 ? 0 : Math.PI), side),
      shapes: [[leg, tube([[0, 0, 0], [x * 0.28, 0.2, z * 0.28], [x * 0.46, 0.26, z * 0.46]], [0.045, 0.04, 0.05], 5), tube([[x * 0.46, 0.26, z * 0.46], [x * 0.68, 0.04, z * 0.68], [x * 0.86, -0.34, z * 0.86]], [0.052, 0.032, 0.003], 5)]],
    };
  }));
  return new Sculpture({
    height: 0.9,
    limbs: [
      { shapes: [[shell, ball(0.18, 1).scale(1, 0.75, 1.15).translate(0, 0.34, 0.1), ...both((side) => tube([[side * 0.06, 0.3, 0.26], [side * 0.09, 0.2, 0.38], [side * 0.03, 0.08, 0.4]], [0.035, 0.025, 0.003], 5))], [light, ball(0.07, 1).translate(0, 0.28, 0.27), ...both((side) => ball(0.022, 1).translate(side * 0.07, 0.42, 0.27))]] },
      { at: [0, 0.42, -0.1], motion: waving("x", 0.07, 2.2), shapes: [[shell, ball(0.28, 2).scale(1, 0.95, 1.2).translate(0, 0.08, -0.22)], [leg, ring(0.24, 0.018).rotateX(0.5).translate(0, 0.14, -0.18)]] },
      ...legs,
    ],
  }, scale);
}

/** A bloated hulk of flesh with golden plates, and bones that stand out of its back like wings */
function spite(scale: number): Sculpture {
  const [flesh, bone, gold, eye] = [rough(0x7a4a48, { roughness: 0.6 }, { contrast: 1 }), rough(0x8a94a0), metal(0x9a7a32), glowing(0xff7a5a, 1.5)];
  const wings = both((side): Limb => ({
    at: [side * 0.26, 1.7, -0.3], motion: waving("y", 0.12, 1.4, side),
    shapes: [[bone, ...[0, 1, 2, 3, 4].map((index) => tube([[0, -index * 0.09, 0], [side * (0.34 + index * 0.06), 0.3 - index * 0.14, -0.2], [side * (0.5 + index * 0.12), 0.82 - index * 0.28, -0.28]], [0.05, 0.035, 0.003], 5))]],
  }));
  return new Sculpture({
    height: 2.4,
    limbs: [
      { motion: waving("z", 0.03, 1), shapes: [
        [flesh, ball(0.56, 2).scale(1.1, 0.9, 0.9).translate(0, 1.18, 0), ball(0.46, 2).translate(0, 1.62, -0.04), ...both((side) => ball(0.27, 1).translate(side * 0.5, 1.72, -0.02))],
        [gold, ball(0.2, 1).scale(1.7, 0.55, 0.45).translate(0, 1.62, 0.37), ...[1.3, 1.12, 0.94].map((y) => ball(0.12, 0).scale(1, 0.75, 0.35).translate(0, y, 0.5)), ring(0.52, 0.06).rotateX(Math.PI / 2).scale(1.1, 1, 0.88).translate(0, 0.82, 0)],
      ] },
      { at: [0, 1.92, 0.24], motion: nodding(0.35), shapes: [[flesh, ball(0.19, 1).scale(1, 0.9, 1.05)], [bone, ...both((side) => cone(0.04, 0.2, 4).rotateZ(-side * 0.7).translate(side * 0.14, 0.18, 0))], [eye, ...both((side) => ball(0.03, 1).translate(side * 0.07, 0.02, 0.18))]] },
      ...wings,
      ...both((side): Limb => ({ at: [side * 0.66, 1.66, 0], motion: striking(side, 1.4), shapes: [[flesh, tube([[0, 0, 0], [side * 0.22, -0.42, -0.02], [side * 0.24, -0.82, 0.14], [side * 0.22, -1.06, 0.24]], [0.2, 0.14, 0.18, 0.11], 8)], [gold, ring(0.17, 0.035).rotateX(1.3).translate(side * 0.24, -0.72, 0.1)], [bone, ...[-0.07, 0, 0.07].map((x) => cone(0.035, 0.2, 4).rotateX(2.6).translate(side * 0.22 + x, -1.2, 0.3))]] })),
      ...both((side): Limb => ({ at: [side * 0.28, 0.85, 0], motion: stepping(side > 0 ? 0 : 1, 0.5), shapes: [[flesh, tube([[0, 0, 0], [side * 0.05, -0.42, 0.1], [side * 0.05, -0.8, 0.02]], [0.22, 0.15, 0.13], 8), ball(0.16, 1).scale(1, 0.55, 1.4).translate(side * 0.05, -0.8, 0.1)]] })),
    ],
  }, scale);
}

/** The head of a great serpent on its neck, which comes out of the ground */
function reach(scale: number): Sculpture {
  const [skin, hide, tooth, eye] = [rough(0x4c5240), rough(0x2a2a20), smooth(0xd8d4b4, { roughness: 0.45 }), glowing(0x9aff5a, 1.8)];
  const sweeping: Motion = (part, { pose }) => {
    const action = pose.action;
    const [progress, skill] = [action?.progress ?? 0, action?.skill ?? 0];
    part.rotation.y = THRASH.includes(skill) ? Math.sin(Math.min(1, progress * 1.4) * Math.PI * 2) * 1.1 : 0;
    part.rotation.x = SLAM.includes(skill) ? Math.sin(Math.min(1, progress) * Math.PI) * 1.1 : 0;
  };
  const neck = (length: number, bottom: number, top: number, phase: number, limbs: Limb[]): Limb => ({
    at: [0, phase === 0 ? 0 : length, 0], motion: all(waving("x", 0.09, 1.1, phase), waving("z", 0.11, 0.8, phase * 1.4)),
    shapes: [[skin, tube([[0, 0, 0], [0, length * 0.5, phase === 2 ? 0.1 : -0.05], [0, length * 1.04, 0]], [bottom, (bottom + top) / 2, top], 9)], [hide, ...[0.2, 0.5, 0.8].map((height) => cone(0.07, 0.34, 4).rotateX(-1.15).translate(0, length * height, -(bottom + top) / 2 - 0.08))]],
    limbs,
  });
  const head: Limb = {
    at: [0, 0.75, 0], motion: nodding(0.6),
    shapes: [
      [skin, ball(0.3, 2).scale(1.1, 0.95, 1.1).translate(0, 0.08, 0.08), tube([[0, 0.14, 0.2], [0, 0.12, 0.62], [0, 0.02, 0.98]], [0.24, 0.16, 0.06], 8), tube([[0, -0.14, 0.12], [0, -0.34, 0.45], [0, -0.38, 0.78]], [0.17, 0.11, 0.03], 7)],
      [hide, ...both((side) => tube([[side * 0.2, 0.26, 0], [side * 0.42, 0.45, -0.22], [side * 0.46, 0.6, -0.5]], [0.1, 0.06, 0.004], 5)), tube([[0, 0.34, 0.08], [0, 0.55, -0.12], [0, 0.66, -0.42]], [0.1, 0.06, 0.004], 5)],
      [tooth, ...both((side) => tube([[side * 0.14, 0.05, 0.76], [side * 0.22, -0.16, 0.9], [side * 0.15, -0.36, 0.88]], [0.05, 0.035, 0.002], 5)), ...[0.4, 0.52, 0.64].flatMap((z) => both((side) => cone(0.025, 0.14, 4).rotateX(Math.PI).translate(side * 0.11, -0.05, z))), ...[0.45, 0.58, 0.7].flatMap((z) => both((side) => cone(0.022, 0.12, 4).translate(side * 0.09, -0.24, z)))],
      [eye, ...both((side) => ball(0.075, 1).scale(0.6, 1, 1).translate(side * 0.29, 0.18, 0.26)), ball(0.11, 1).scale(1.2, 0.5, 2).translate(0, -0.2, 0.3)],
    ],
  };
  return new Sculpture({
    height: 3,
    limbs: [
      { shapes: [[hide, ...around(9, (angle, index) => boulder(0.42, 0.26, 0.32, 820 + index).translate(0, 0.06, 0.52).rotateY(angle))]] },
      { motion: sweeping, shapes: [], limbs: [neck(0.8, 0.38, 0.29, 0, [neck(0.75, 0.29, 0.23, 1, [neck(0.75, 0.23, 0.2, 2, [head])])])] },
    ],
  }, scale);
}

/** A large red eye in a nest of bones */
function antipathy(scale: number): Sculpture {
  const [white, iris, pupil, bone] = [smooth(0xd89a94, { roughness: 0.3 }), glowing(0xff3a2a, 0.9), smooth(0x0c0606), rough(0x5a5648)];
  return new Sculpture({
    height: 2.2, motion: floating(0, 0.07),
    limbs: [
      { at: [0, 1.3, 0], motion: nodding(0.2), shapes: [[white, ball(0.55, 3)], [iris, rod(0.24, 0.24, 0.05, 18).rotateX(Math.PI / 2).translate(0, 0, 0.51)], [pupil, ball(0.1, 1).scale(1, 1.6, 0.4).translate(0, 0, 0.56)]] },
      { at: [0, 1.3, 0], shapes: [[bone, ring(0.64, 0.09).translate(0, 0, -0.2), ...around(10, (angle, index) => tube([[0, 0.6, -0.2], [0, 0.85 + (index % 3) * 0.14, -0.32], [0.14, 1.05 + (index % 3) * 0.2, -0.2]], [0.07, 0.045, 0.004], 5).rotateZ(angle))]] },
    ],
  }, scale);
}

export const ANKKA_ADDS: LookTable = [
  [[24258], { build: krait, scale: 2.5, opacity: 0.8 }],
  [[24158], { build: lich(0x1c3a2c, 0x5aff8a, false), scale: 2.4, opacity: 0.82 }],
  [[24969, 25289], { build: quaggan, scale: 1.3, opacity: 0.8 }],
  [[24976, 24171], { build: spider, scale: 1.2 }],
  [[24348], { build: spite, scale: 1.6 }],
  [[23673], { build: lich(0x2a241c, 0x35ff9a, true), scale: 1.6 }],
  [[24827], { build: antipathy, scale: 1.6 }],
  [[23839], { build: reach, scale: 1.3 }],
];
