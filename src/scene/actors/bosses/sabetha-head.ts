/* The head of Sabetha: her face, and wavy hair in many flat locks. All places are in meters at the scale 1. */
import type { BufferGeometry } from "three";
import { cloth, type Point, type Skin } from "../../figure/anatomy.ts";
import { hairOf, headOf, lock, ofHair, strands } from "../../figure/face.ts";
import { limit, mix } from "../../figure/painting.ts";
import { createRandom } from "../../arena/random.ts";

function hair(): BufferGeometry[] {
  const random = createRandom(31);
  const locks: BufferGeometry[] = [];
  const add = (line: Point[], wide: number, place: number, wave = 0.007) => locks.push(lock(line, { wide: wide * (0.85 + random() * 0.3), phase: place * 2.2 + random() * 0.9, window: random(), wave: wave * 1.5 }));
  /* from the parting and the crown to the back and the sides, in three layers */
  for (const [layer, count] of [30, 30, 24].entries()) {
    for (let index = 0; index < count; index++) {
      const angle = mix(0.4, 1.62, (index + random() * 0.7) / count) * Math.PI;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      const more = layer * 0.0045 + random() * 0.003;
      const end = 1.42 + layer * 0.03 + random() * 0.05 + Math.abs(x) ** 4 * 0.06;
      const isFront = z > 0.05;
      /* over the shoulders they lie before or behind the body */
      const low = isFront ? 0.075 : -0.165 - more;
      add([
        [-0.028 + x * 0.004, 1.814, 0.014 + z * 0.036], [x * 0.05 - 0.012, 1.833 + more, z * 0.058 - 0.004], [x * (0.087 + more), 1.798, z * 0.09 - 0.01], [x * (0.103 + more), 1.725, z * 0.1 - 0.018],
        [x * (0.113 + more), 1.64, z * (z > 0 ? 0.07 : 0.106) - 0.03], [x * 0.121, 1.56, isFront ? mix(0.02, 0.05, z) : mix(-0.05, -0.142 - more, limit(-z * 1.6))], [x * 0.108, 1.48, mix(low, z * 0.1 - 0.06, 0.12)], [x * 0.1 + (random() - 0.5) * 0.02, end, low],
      ], 0.023, x * 0.8, 0.016);
    }
  }
  /* over the forehead to her left, down beside the face and onto the chest */
  for (let index = 0; index < 18; index++) {
    const on = (index + random() * 0.5) / 18;
    const up = Math.sin(on * Math.PI) * 0.007 + random() * 0.006;
    add([
      [-0.044, 1.776 + on * 0.041, 0.074 - on * 0.051], [-0.008 + on * 0.01, 1.788 + on * 0.044 + up, 0.092 - on * 0.055], [0.031 + on * 0.025, 1.768 + on * 0.045 + up, 0.094 - on * 0.055 + up], [0.053 + on * 0.037, 1.728 + on * 0.016, 0.082 - on * 0.045 + up],
      [0.062 + on * 0.045 + up * 0.5, 1.68, 0.07 - on * 0.045], [0.066 + on * 0.052, 1.61, 0.066 - on * 0.045], [0.072 + on * 0.045, 1.54, 0.085 - on * 0.04], [0.072 + on * 0.05, 1.46, 0.128 - on * 0.03], [0.07 + on * 0.045 + random() * 0.012, 1.375 + random() * 0.05, 0.138 - on * 0.025],
    ], 0.021, on * 1.6, 0.017);
  }
  /* to her right */
  for (let index = 0; index < 13; index++) {
    const on = (index + random() * 0.5) / 13;
    const up = random() * 0.007;
    add([
      [-0.012, 1.782 + on * 0.036, 0.08 - on * 0.056], [-0.045 - on * 0.013, 1.774 + on * 0.047 + up, 0.079 - on * 0.05], [-0.063 - on * 0.025 - up, 1.732 + on * 0.018, 0.07 - on * 0.045], [-0.07 - on * 0.036 - up, 1.68, 0.056 - on * 0.045],
      [-0.075 - on * 0.038, 1.61, 0.046 - on * 0.05], [-0.086 - on * 0.024, 1.55, 0.048 - on * 0.07], [-0.094 - on * 0.015, 1.485 + random() * 0.03, 0.062 - on * 0.1],
    ], 0.02, on * 1.6, 0.015);
  }
  /* what is seen between the locks */
  const under = cloth(28, 16, (u, v) => {
    const [angle, y] = [(u - 0.5) * Math.PI * 2, mix(1.6, 1.827, v)];
    const forward = Math.cos(angle);
    const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 1.72) / 0.108) ** 2.4));
    const front = y > 1.766 ? 0.088 : -0.005;
    return [Math.sin(angle) * 0.083 * round, y, forward > 0 ? forward * front * round : forward * 0.094 * round - 0.008];
  }, ofHair);
  const nape = cloth(16, 10, (u, v) => {
    const [side, y] = [u * 2 - 1, mix(1.42, 1.66, v)];
    return [side * mix(0.07, 0.085, v), y, mix(-0.158, -0.094, v) + side ** 2 * 0.03];
  }, ofHair);
  return [under, nape, ...locks];
}

export const SABETHA_HEAD: Skin[] = [
  ...headOf({ skin: 0xcd9676, lips: 0xb04446, iris: 0x4a6672, irisLight: 0x86a8b0, brows: 0x20130f, makeUp: [0x3a1c18, 0.7] }),
  hairOf(hair, strands(0x080606, 0x3a2b25, 0.52)),
];
