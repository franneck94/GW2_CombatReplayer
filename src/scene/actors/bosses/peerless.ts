/*
 * Qadim the Peerless: a djinn of dark violet light with four raised arms, a golden mask below a crown of large bent horns, golden bars that
 * stand out from his shoulders, and a long robe of dark blue with golden blades. The places are traced from docs/bosses/real_pics/qadim_the_peerless.png.
 */
import type { BufferGeometry, MeshStandardMaterial } from "three";
import { ball, boulder, cone, plate, ring, shard, tube, turned } from "../../figure/geometry.ts";
import { glowing, rough, starry } from "../creature.ts";
import { all, both, floating, nodding, Sculpture, waving, type Motion } from "../sculpture.ts";
import { band, pointTo, type Point } from "./bones.ts";
import { jointed, picture, type Pieces } from "./traced.ts";

const PIXELS = 282;
const at = picture(PIXELS, 425, 1150);
/** A place on the other side of the body, if the side is 1. Its x is that of the left half of the picture. */
const sided = (side: number) => (x: number, y: number, z = 0): Point => at(side < 0 ? x : 850 - x, y, z);

type Surface = "flesh" | "gold" | "bright" | "cloth" | "light" | "star";

const line = (points: Point[], pixels: number[], sides = 8) => tube(points, pixels.map((pixel) => pixel / PIXELS), sides);
/** A flat blade of metal or cloth, with a width in pixels for each point. Its broad side looks to the front. */
const blade = (points: Point[], widths: number[], facing: Point = [0, 0, 1], thickness = 0.022) => band(points, widths.map((width) => width / PIXELS), facing, thickness);

/** A thorn that points from one place to another */
function thorn(from: Point, to: Point, pixels: number): BufferGeometry {
  const way: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const length = Math.hypot(...way);
  return pointTo(cone(pixels / PIXELS, length, 5), way).translate(from[0] + way[0] / 2, from[1] + way[1] / 2, from[2] + way[2] / 2);
}

/** An arm with a golden ring above the wrist and a hand with long pointed fingers. The fingers point in the direction of the last part. */
function arm(shoulder: Point, elbow: Point, wrist: Point, finger: [x: number, y: number]): Pieces<Surface> {
  const between = (part: number): Point => [elbow[0] + (wrist[0] - elbow[0]) * part, elbow[1] + (wrist[1] - elbow[1]) * part, elbow[2] + (wrist[2] - elbow[2]) * part];
  const [x, y, z] = wrist;
  const length = Math.hypot(...finger);
  const [ux, uy] = [finger[0] / length, finger[1] / length];
  const spot = (reach: number, spread: number, forward: number): Point => [x + ux * reach - uy * spread, y + uy * reach + ux * spread, z + forward];
  const along: Point = [wrist[0] - elbow[0], wrist[1] - elbow[1], wrist[2] - elbow[2]];
  const fingers = [-0.07, -0.024, 0.024, 0.07].map((spread, index) => line([spot(0.08, spread * 0.6, 0), spot(0.2 + (index % 3) * 0.02, spread * 1.3, 0.02), spot(0.3 + (index % 3) * 0.02, spread * 1.5, 0.09), spot(0.34, spread * 1.4, 0.17)], [8, 6.5, 4.5, 1], 5));
  return {
    flesh: [line([shoulder, elbow], [30, 19]), line([elbow, wrist], [20, 13]), ball(30 / PIXELS, 3).translate(...shoulder), boulder(0.14, 0.17, 0.09, 61, 0.15, 3).translate(...spot(0.06, 0, 0)), ...fingers, line([spot(0.03, 0.06, 0), spot(0.1, 0.15, 0.04), spot(0.17, 0.17, 0.1)], [9, 7, 1], 5)],
    gold: [
      pointTo(ring(23 / PIXELS, 0.022).rotateX(Math.PI / 2), along).translate(...between(0.6)),
      pointTo(ring(17 / PIXELS, 0.018).rotateX(Math.PI / 2), along).translate(...between(0.92)),
      thorn(elbow, [elbow[0] * 1.22, elbow[1] - 0.14, elbow[2] - 0.1], 11),
      ...[0.3, 0.55].map((part) => thorn(between(part), [between(part)[0] + Math.sign(x) * 0.16, between(part)[1] - 0.04, between(part)[2]], 7)),
    ],
  };
}

function headPieces(): Pieces<Surface> {
  const [x, y] = at(425, 295);
  /* the large bent horns, from the temples out and up to their tips */
  const horns = both((side) => {
    const p = sided(side);
    return [
      blade([p(392, 270, 0.06), p(330, 232, 0.02), p(322, 180, -0.02), p(350, 150, -0.02), p(292, 136, 0)], [22, 34, 30, 22, 3], [0, 0, 1], 0.04),
      blade([p(390, 255, -0.02), p(360, 215, -0.08), p(372, 178, -0.1), p(398, 152, -0.1)], [20, 18, 12, 2], [0, 0, 1], 0.03),
      line([p(405, 262, 0.08), p(385, 215, 0.04), p(378, 165, 0)], [8, 6, 1], 5),
      line([p(398, 300, 0.08), p(352, 285, 0.06), p(318, 250, 0), p(305, 212, -0.04)], [9, 8, 5, 1], 5),
      thorn(p(400, 320, 0.1), p(345, 345, 0.14), 9),
    ];
  }).flat();
  return {
    flesh: [boulder(0.3, 0.3, 0.28, 62, 0.08, 4).translate(x, y, -0.04), line([at(425, 320, -0.02), at(425, 380, -0.04)], [30, 36])],
    gold: [
      ...horns,
      /* the mask: a brow, a long nose and a pointed chin */
      plate([[-0.13, 0.1], [-0.05, 0.15], [0, 0.1], [0.05, 0.15], [0.13, 0.1], [0.1, 0.02], [0.02, 0.045], [-0.02, 0.045], [-0.1, 0.02]], 0.05).translate(x, y, 0.1),
      plate([[-0.085, -0.02], [0, 0.04], [0.085, -0.02], [0.05, -0.1], [0, -0.19], [-0.05, -0.1]], 0.05).translate(x, y - 0.01, 0.11),
      ring(0.05, 0.016).translate(...at(425, 258, 0.15)),
      thorn(at(425, 270, 0.1), at(425, 205, 0.08), 8),
    ],
    light: [...both((side) => ball(0.026, 2).scale(1.9, 0.6, 0.6).rotateZ(side * 0.32).translate(x + side * 0.068, y - 0.012, 0.16)), ring(0.07, 0.012).translate(...at(425, 228, 0.06)), ...[-0.035, 0, 0.035].map((shift) => ball(0.012, 1).translate(x + shift, y - 0.095, 0.17))],
    star: [ball(0.026, 2).translate(...at(425, 258, 0.17))],
  };
}

function torsoPieces(): Pieces<Surface> {
  const harness = both((side) => {
    const p = sided(side);
    return [
      /* the bars that stand out from the shoulders */
      blade([p(398, 372, 0.06), p(340, 345, 0.04), p(282, 316, 0), p(262, 298, 0)], [30, 24, 18, 3], [0, 0, 1], 0.035),
      blade([p(392, 392, 0.1), p(345, 385, 0.1), p(300, 368, 0.06)], [20, 15, 2]),
      thorn(p(390, 368, 0.14), p(372, 318, 0.16), 13),
      line([p(425, 455, 0.2), p(370, 420, 0.18), p(372, 372, 0.12)], [7, 7, 6], 5),
      /* bands that cross over the waist and end at the hips */
      line([p(428, 470, 0.2), p(385, 520, 0.19), p(355, 565, 0.12), p(345, 640, 0.14)], [6, 7, 6, 2], 5),
      line([p(380, 480, 0.12), p(432, 545, 0.2), p(470, 570, 0.15)], [6, 6, 4], 5),
      thorn(p(398, 408, 0.18), p(345, 418, 0.2), 8),
      ball(0.04, 2).translate(...p(365, 560, 0.16)),
    ];
  }).flat();
  return {
    flesh: [
      turned([[388, 0.12], [405, 0.26], [430, 0.25], [470, 0.16], [520, 0.11], [565, 0.14]].reverse().map(([height, radius]): [number, number] => [radius, at(0, height)[1]]), 20).scale(1, 1, 0.72),
      ...both((side) => ball(0.13, 3).scale(1.1, 0.75, 0.55).translate(side * 0.11, at(0, 410)[1], 0.12)),
    ],
    gold: [
      ...harness,
      ring(0.15, 0.026).scale(1, 0.8, 1).rotateX(Math.PI / 2).translate(...at(425, 565, 0)),
      /* the large pointed star on the chest and the long shield below it */
      plate([[0, 0.17], [0.045, 0.04], [0.14, 0], [0.045, -0.04], [0, -0.2], [-0.045, -0.04], [-0.14, 0], [-0.045, 0.04]], 0.03).translate(...at(425, 468, 0.23)),
      blade([at(425, 500, 0.22), at(425, 580, 0.24), at(428, 700, 0.27), at(432, 790, 0.27)], [72, 66, 44, 2], [0, 0.05, 1], 0.03),
    ],
    light: [shard(0.13, 0.26, 0.06).translate(...at(425, 405, 0.2)), ball(0.05, 2).translate(...at(425, 408, 0.22))],
    star: both((side) => [[392, 395], [458, 420], [405, 445], [480, 388]].map(([x, y], index) => ball(0.012, 1).translate(...sided(side)(x, y - index * 3, 0.19)))).flat(),
  };
}

/** The robe below the hips: pointed panels of dark cloth with golden edges, and a long golden blade in the middle */
function robePieces(): Pieces<Surface> {
  const cloth: BufferGeometry[] = [turned(([[565, 0.15], [660, 0.2], [800, 0.2], [930, 0.12], [1010, 0.05]] as const).map(([height, radius]): [number, number] => [radius, at(0, height)[1]]).reverse(), 18).scale(1, 1, 0.7)];
  const gold: BufferGeometry[] = [];
  const panel = (points: Point[], widths: number[], facing: Point) => {
    cloth.push(blade(points, widths, facing, 0.016));
    /* the golden edge, a bit in front of it */
    gold.push(tube(points.map(([x, y, z], index): Point => [x + Math.sign(x || 1) * (widths[index] / PIXELS) * 0.46, y, z + 0.02]), [0.012, 0.016, 0.012, 0.004], 4));
  };
  for (const side of [1, -1]) {
    const p = sided(side);
    panel([p(390, 575, 0.14), p(362, 700, 0.22), p(348, 850, 0.22), p(330, 990, 0.16)], [54, 74, 56, 3], [side * 0.3, 0, 1]);
    panel([p(365, 590, 0), p(322, 720, 0.04), p(318, 860, 0.02), p(294, 1045, -0.04)], [44, 60, 42, 2], [side, 0, 0.6]);
    panel([p(405, 600, -0.16), p(372, 760, -0.22), p(372, 900, -0.22), p(385, 1060, -0.18)], [60, 76, 50, 3], [side * 0.3, 0, -1]);
    panel([p(408, 620, 0.2), p(396, 750, 0.27), p(402, 880, 0.27), p(382, 940, 0.24)], [28, 36, 22, 2], [0, 0, 1]);
  }
  gold.push(
    blade([at(440, 720, 0.24), at(470, 850, 0.3), at(478, 990, 0.26), at(415, 1128, 0.18)], [30, 34, 46, 2], [0, 0, 1], 0.03),
    line([at(425, 640, 0.3), at(455, 800, 0.33), at(468, 920, 0.3)], [5, 6, 2], 4),
  );
  return { cloth, gold };
}

export function peerless(scale: number): Sculpture {
  const surfaces: Record<Surface, MeshStandardMaterial> = {
    flesh: starry(0x100c40, 0x7440e8, { stars: 0, shine: 0.5, roughness: 0.4, emissive: 0x0a0530, emissiveIntensity: 0.55 }, { contrast: 1.1 }),
    gold: rough(0x9c8456, { roughness: 0.34, metalness: 0.7 }, { contrast: 0.4, depth: 0.4 }),
    bright: rough(0xc8ae74, { roughness: 0.3, metalness: 0.7 }),
    cloth: rough(0x171c44, { roughness: 0.82 }, { contrast: 0.55, grain: [1, 0.2, 1] }),
    light: glowing(0xf0a8ff, 1.7),
    star: glowing(0xffffff, 1.5),
  };
  const part = jointed(surfaces);
  const hips = at(425, 570);
  const neck = at(425, 340);
  const reach = (side: number, amount: number): Motion => all(waving("z", 0.05, 0.8, side), (limb, { strike }) => void (limb.rotation.x = -strike * amount));
  const arms: [joint: Point, side: number, amount: number, pieces: Pieces<Surface>][] = [
    [at(355, 395), -1, 0.7, arm(at(360, 398, -0.04), at(268, 362, 0.08), at(258, 298, 0.26), [-0.15, 1])],
    [at(495, 395), 1, 0.7, arm(at(490, 398, -0.04), at(578, 345, 0.06), at(614, 222, 0.2), [0.25, 1])],
    [at(362, 440), -2, 0.45, arm(at(368, 442, 0), at(292, 490, 0.18), at(306, 558, 0.36), [0.15, -1])],
    [at(488, 440), 2, 0.45, arm(at(482, 442, 0), at(584, 468, 0.14), at(636, 402, 0.32), [0.2, 1])],
  ];
  return new Sculpture({
    height: 3.6,
    limbs: [
      { motion: all(waving("z", 0.03, 0.9), waving("x", 0.03, 0.7, 1)), shapes: part([0, 0, 0], undefined, robePieces()).shapes },
      /* the thin tail with a tip like an arrow */
      part(at(500, 620, -0.2), waving("z", 0.09, 1.1), { flesh: [line([at(500, 620, -0.2), at(560, 720, -0.3), at(590, 830, -0.28), at(612, 915, -0.2)], [12, 9, 6, 4], 6)], gold: [thorn(at(612, 905, -0.2), at(622, 945, -0.19), 14)] }),
      {
        motion: all(floating(0, 0.02), waving("y", 0.07, 0.6)), shapes: [], limbs: [{
          ...part(hips, undefined, torsoPieces()),
          flames: [
            { at: [0, 0.2, -0.3], width: 1.8, height: 1.7, colors: [0xffa0ff, 0x8038ff], opacity: 0.34, isFire: true },
            { at: [0.4, 0.4, -0.34], width: 1, height: 1.2, colors: [0xff90ff, 0x6a28f0], opacity: 0.24, isFire: true },
            { at: [-0.4, 0.4, -0.34], width: 1, height: 1.2, colors: [0xff90ff, 0x6a28f0], opacity: 0.24, isFire: true },
          ],
          limbs: [
            ...arms.map(([joint, side, amount, pieces]) => part(joint, reach(side, amount), pieces, hips)),
            {
              ...part(neck, nodding(0.2), headPieces(), hips),
              flames: [{ at: [0, 0.55, -0.06], width: 0.38, height: 0.72, colors: [0xb070d0, 0x240a30], opacity: 0.75, speed: 1.2 }],
            },
          ],
        }],
      },
    ],
  }, scale);
}
