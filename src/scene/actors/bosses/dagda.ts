/* Dagda: a strong wizard with blue skin and painted arms, in dark blue with the sun, the moon and the stars in silver, and a golden glaive on her back. After docs/bosses/real_boss_models/dagda.png. */
import { ball, box, join, mirror, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { aroundArm, aroundLeg, edge, frame, laid, line, near, own, owns, ribbon, shell, shoe, skin, standing, star, wrap, type Place } from "./shapes.ts";

const SKIN = 0x6fb4dc;
const CLOTH = 0x25244c;
const LEGGINGS = 0x1f3f70;
const SILVER = 0xc9cbd2;
const INK = 0x1c4a70;
const BLACK = 0x111017;
const GOLD = 0xa07c28;

const BUST = wrap([[1.16, 0.146, 0.137, 0.112], [1.21, 0.152, 0.142, 0.126], [1.28, 0.176, 0.147, 0.152], [1.34, 0.19, 0.148, 0.174], [1.4, 0.196, 0.134, 0.18]], {
  swell: (angle, along) => 0.24 * Math.exp(-(((along - 0.66) / 0.32) ** 2)) * (near(angle, 0.5, 0.42) + near(angle, -0.5, 0.42)) + 0.012 * Math.cos(angle * 30) * near(angle, 0, 0.9),
  end: (angle) => 0.026 * (near(angle, 0.55, 0.36) + near(angle, -0.55, 0.36)) - 0.03 * near(angle, 0, 0.2) - 0.05 * near(angle, Math.PI, 0.7),
});
const WAIST = wrap([[1.225, 0.152, 0.141, 0.126], [1.14, 0.142, 0.137, 0.106], [1.06, 0.152, 0.14, 0.122], [0.97, 0.178, 0.148, 0.152]]);
/** A short jacket whose collar stands up and opens to the front */
const COLLAR = wrap([[1.668, 0.128, 0.094, 0.13], [1.63, 0.106, 0.08, 0.116], [1.575, 0.09, 0.07, 0.106], [1.55, 0.13, 0.096, 0.138], [1.532, 0.2, 0.128, 0.172], [1.46, 0.232, 0.156, 0.194], [1.4, 0.22, 0.166, 0.196]], { start: (angle) => -0.045 * near(angle, 0, 0.8), end: (angle) => 0.05 * (near(angle, Math.PI / 2, 0.6) + near(angle, -Math.PI / 2, 0.6)) });
const OPEN = 0.52;
const BELT = wrap([[1.06, 0.158, 0.146, 0.13], [0.99, 0.18, 0.156, 0.158], [0.93, 0.198, 0.17, 0.178]]);
const SKIRT = wrap([[0.985, 0.178, 0.148, 0.154], [0.86, 0.214, 0.186, 0.198], [0.68, 0.256, 0.218, 0.23], [0.5, 0.288, 0.246, 0.25]], {
  end: (angle) => -0.12 * near(angle, -0.12, 0.3) + 0.03 * near(angle, -0.75, 0.25) - 0.09 * near(angle, -1.35, 0.28) + 0.13 * near(angle, Math.PI, 0.75) - 0.07 * near(angle, 1.35, 0.24),
  swell: (angle, along) => 0.02 * along * Math.sin(angle * 8),
});
/** It is open above the left leg. */
const [FROM, TO] = [1.05 - Math.PI * 2, 0.14];
const UPPER = aroundArm([[0.063, 0.22], [0.0615, 0.3], [0.0585, 0.4], [0.0575, 0.47]]);
const FOREARM = aroundArm([[0.058, 0.48], [0.0605, 0.56], [0.054, 0.64], [0.0455, 0.74]]);
const SHOULDER = aroundArm([[0.07, 0.165], [0.103, 0.195], [0.112, 0.26], [0.118, 0.32]]);
const LOWER = aroundArm([[0.082, 0.28], [0.092, 0.34], [0.104, 0.4], [0.11, 0.43]], (angle, along) => 0.05 * along * Math.cos(angle * 6));
const THIGH = aroundLeg([[0.092, 0.92], [0.088, 0.78], [0.078, 0.64], [0.07, 0.54]]);
const BOOT = aroundLeg([[0.072, 0.55], [0.066, 0.49], [0.071, 0.4], [0.062, 0.27], [0.046, 0.13]]);
const SHAVED = shell([0, 1.692, -0.004], { side: 0.102, up: 0.156, down: 0.15, front: 0.127, back: 0.13 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.72 + low * 0.9 + low * low * 0.5; });

const zigzag = (from: number, to: number, first: number, last: number, count: number): Place[] => Array.from({ length: count * 2 + 1 }, (_, index) => [from + ((to - from) * index) / (count * 2), index % 2 ? last : first]);
const crescent = (size: number) => tube(Array.from({ length: 13 }, (_, index): [number, number, number] => { const angle = -0.95 + (index / 12) * (Math.PI + 1.9); return [Math.cos(angle) * size, Math.sin(angle) * size, 0]; }), Array.from({ length: 13 }, (_, index) => 0.001 + Math.sin((index / 12) * Math.PI) * size * 0.2), 8);
/** Along the glaive, with its light at the top. Turned so that it lies across the back. */
const onBack = <T extends ReturnType<typeof ball>>(shape: T): T => shape.rotateZ(0.55).translate(-0.02, 1.27, -0.245) as T;

export const DAGDA: Costume = {
  colors: { body: SKIN, joints: SKIN, armor: SILVER, cloth: CLOTH, accent: LEGGINGS, glow: 0xffd23c, shine: 1.7 },
  upright: 0.4, openHands: 0.75,
  dyes: [[/thigh/, LEGGINGS], [/shin|foot|toe/, CLOTH], [/spine00[12]|spine$|hips/, CLOTH]],
  parts: [
    /* a broad flat face: small eyes under one heavy brow, a wide nose and mouth, and hair only along the middle */
    own("head", SKIN, () => join(
      ball(0.066, 3).scale(1.25, 0.82, 0.96).translate(0, 1.628, 0.024),
      tube([[0, 1.708, 0.11], [0, 1.682, 0.115], [0, 1.668, 0.118]], [0.007, 0.012, 0.015], 7), ball(0.017, 3).scale(1.55, 0.7, 0.6).translate(0, 1.665, 0.113),
      ...both((side) => ball(0.026, 2).scale(0.4, 1.1, 0.75).translate(side * 0.094, 1.69, -0.004)),
    )),
    own("head", 0xb8b4b8, () => join(...both((side) => ball(0.009, 2).scale(1.5, 0.55, 0.5).translate(side * 0.034, 1.699, 0.111)))),
    own("head", 0x3a2a44, () => join(...both((side) => ball(0.0048, 2).scale(1, 1, 0.5).translate(side * 0.034, 1.699, 0.115)))),
    own("head", 0x0f0e14, () => join(...both((side) => join(
      tube([[side * 0.018, 1.702, 0.115], [side * 0.034, 1.7055, 0.117], [side * 0.05, 1.702, 0.11]], [0.0012, 0.0018, 0.001], 4),
      tube([[side * 0.01, 1.729, 0.121], [side * 0.036, 1.735, 0.123], [side * 0.066, 1.73, 0.101]], [0.004, 0.0052, 0.0018], 6),
    )))),
    own("head", 0x4a7fa4, () => join(
      tube([[-0.033, 1.634, 0.108], [-0.014, 1.638, 0.12], [0, 1.6365, 0.122], [0.014, 1.638, 0.12], [0.033, 1.634, 0.108]], [0.0014, 0.0036, 0.0034, 0.0036, 0.0014], 5),
      tube([[-0.024, 1.63, 0.11], [0, 1.626, 0.119], [0.024, 1.63, 0.11]], [0.0016, 0.0044, 0.0016], 5),
    )),
    own("head", 0x35627e, () => skin(SHAVED, { columns: 40, rows: 12 })),
    own("head", 0x0f0e14, () => join(
      tube([[0, 1.805, 0.1], [0, 1.838, 0.096], [0, 1.855, 0.045], [0, 1.846, -0.03], [0, 1.806, -0.095], [0, 1.732, -0.12], [0, 1.655, -0.11]], [0.018, 0.028, 0.033, 0.032, 0.028, 0.022, 0.004], 12),
      ...[-1, 0, 1].flatMap((side) => [0, 1].map((row) => tube([[side * 0.016, 1.808, 0.108], [side * 0.026, 1.85 + row * 0.005, 0.105 - row * 0.02], [side * 0.014, 1.884 - row * 0.004, 0.056 - row * 0.03], [side * 0.019, 1.871 - row * 0.01, -0.02 - row * 0.02], [side * 0.013, 1.81, -0.11]], [0.004, 0.009, 0.009, 0.008, 0.003], 7))),
    )),

    /* the bodice, gathered at a sun */
    { bone: "spine003", finish: "cloth", build: () => skin(BUST, { columns: 84, rows: 18 }) },
    { bone: "spine002", finish: "cloth", build: () => skin(WAIST, { columns: 48, rows: 14 }) },
    own("spine003", 0x15142e, () => join(...both((side) => [0.35, 0.62, 0.9, 1.2, 1.5].map((angle, index) => line(BUST, [[side * 0.08, 0.36], [side * angle * 0.6, 0.42 + index * 0.02], [side * angle, 0.3 + (4 - index) * 0.15]], [0.001, 0.0038, 0.001], 0.0005))).flat())),
    { bone: "spine003", finish: "armor", build: () => join(
      edge(BUST, 1, 0.0058, { steps: 70 }), edge(BUST, 0.94, 0.0024, { steps: 70, from: -1.4, to: 1.4 }),
      standing(join(ball(0.022, 3).scale(1, 1, 0.55), ring(0.024, 0.0035), star(12, 0.056, 0.024, 0.004), star(12, 0.042, 0.024, 0.004).rotateZ(Math.PI / 12)), BUST, [0, 0.36], 0.012),
      ...both((side) => line(BUST, [[side * 0.18, 0.32], [side * 0.6, 0.12], [side * 1.2, 0.06], [side * 1.9, 0.25], [side * 2.5, 0.75]], [0.003, 0.0038, 0.0038, 0.0038, 0.003], 0.003)),
      ...both((side) => line(BUST, [[Math.PI - side * 0.34, 0.02], [Math.PI - side * 0.26, 0.5], [Math.PI - side * 0.34, 0.96]], 0.0042, 0.003)),
    ) },
    own("spine003", SKIN, () => skin(BUST, { from: Math.PI - 0.3, to: Math.PI + 0.3, columns: 8, rows: 8, lift: 0.003 })),
    own("spine003", 0x18183a, () => join(...Array.from({ length: 6 }, (_, index) => both((side) => line(BUST, [[Math.PI - side * 0.3, 0.06 + index * 0.15], [Math.PI + side * 0.3, 0.2 + index * 0.15]], 0.0032, 0.007))).flat())),
    { bone: "spine002", finish: "armor", build: () => join(...both((side) => [line(WAIST, [[side * 0.1, 0.1], [side * 0.3, 0.45], [side * 0.8, 0.75], [side * 1.5, 0.9]], [0.002, 0.0035, 0.0035, 0.002], 0.002), line(WAIST, [[side * 1.5, 0.05], [side * 1.2, 0.4], [side * 0.6, 0.85]], 0.0025, 0.002)]).flat()) },

    /* the jacket with a high collar, black inside, and a star at the neck */
    { bone: "spine003", finish: "cloth", build: () => skin(COLLAR, { from: OPEN, to: Math.PI * 2 - OPEN, columns: 56, rows: 22 }) },
    own("spine003", BLACK, () => join(skin(COLLAR, { from: OPEN, to: Math.PI * 2 - OPEN, columns: 40, rows: 10, last: 0.45, lift: -0.007 }), turned([[0.083, 1.51], [0.071, 1.535], [0.069, 1.565]], 24).translate(0, 0, -0.008))),
    { bone: "spine003", finish: "armor", build: () => join(
      edge(COLLAR, 0, 0.0058, { from: OPEN, to: Math.PI * 2 - OPEN, steps: 40 }), edge(COLLAR, 1, 0.0055, { from: OPEN, to: Math.PI * 2 - OPEN, steps: 40 }), ...both((side) => line(COLLAR, [[side * OPEN, 0], [side * OPEN, 0.3], [side * OPEN, 0.6], [side * OPEN, 1]], 0.0055)),
      ...both((side) => line(COLLAR, [[side * 0.75, 0.55], [side * 1.1, 0.7], [side * 1.0, 0.98]], 0.003)), line(COLLAR, [[Math.PI, 0.2], [Math.PI, 0.6], [Math.PI, 0.98]], 0.0025), standing(join(ring(0.014, 0.004), shard(0.018, 0.05, 0.01, 4).translate(0, -0.035, 0)), COLLAR, [Math.PI, 0.72], 0.008),
      join(star(4, 0.032, 0.007, 0.005), star(4, 0.02, 0.006, 0.005).rotateZ(Math.PI / 4), ...both((side) => tube([[0, 0.012, 0], [side * 0.03, 0.034, -0.006], [side * 0.06, 0.046, -0.026]], [0.003, 0.003, 0.003], 5))).translate(0, 1.492, 0.108),
    ) },

    /* moons over the left shoulder, on cloth in two layers */
    own("upper_armL", CLOTH, () => join(skin(LOWER, { columns: 48 }), skin(SHOULDER, { columns: 32 }))),
    { bone: "upper_armL", finish: "armor", build: () => join(
      edge(LOWER, 1, 0.0055, { steps: 40 }), edge(SHOULDER, 1, 0.0065), edge(SHOULDER, 0.62, 0.003), ...[0.4, 1.3, 2.2, 3.0].flatMap((angle, index) => [laid(ring(0.017, 0.0024, Math.PI * 1.5).rotateZ(index), LOWER, [angle, 0.68], 0, 0.003), line(LOWER, [[angle + 0.3, 0.45], [angle + 0.55, 0.7], [angle + 0.4, 0.95]], 0.0022)]),
      standing(crescent(0.056).rotateZ(-Math.PI / 2 + 0.3), SHOULDER, [Math.PI / 2 - 0.55, 0.5], 0.026), standing(crescent(0.04).rotateZ(Math.PI / 2), SHOULDER, [Math.PI / 2 + 0.75, 0.5], 0.02), standing(join(ball(0.02, 2).scale(1, 1, 0.6), ring(0.026, 0.004)), SHOULDER, [Math.PI / 2 - 0.55, 0.5], 0.02),
      /* thin arcs that stand off like the orbits of planets */
      ring(0.1, 0.0034, Math.PI * 1.1).rotateY(0.5).rotateZ(-0.35).translate(0.24, 1.545, -0.05), ring(0.082, 0.003, Math.PI * 1.2).rotateY(-0.6).rotateZ(0.2).translate(0.25, 1.53, -0.09),
    ) },
    /* the paint on her arms */
    ...owns("forearm", INK, () => join(...[0.1, 0.2, 0.46, 0.58, 0.68, 0.94].map((along, index) => ribbon(FOREARM, around(17, (angle): Place => [(angle * 17) / 16, along]), index % 3 === 1 ? 0.013 : 0.005, 0.0002, 0.0008, 2)), ...[0.4, 1.2, 2.0].map((angle, index) => laid(ring(0.009, 0.0022), FOREARM, [angle, 0.32 + index * 0.02], 0, 0)))),
    own("upper_armR", INK, () => mirror(join(...[0.52, 0.6, 0.92].map((along, index) => ribbon(UPPER, around(17, (angle): Place => [(angle * 17) / 16, along]), index === 1 ? 0.01 : 0.004, 0.0002, 0.0008, 2)), laid(ring(0.034, 0.0045), UPPER, [Math.PI / 2 - 0.2, 0.26], 0, 0), laid(ring(0.02, 0.0035), UPPER, [Math.PI / 2 - 0.2, 0.26], 0, 0), line(UPPER, [[0.2, 0.75], [1.0, 0.68], [1.8, 0.78], [2.6, 0.72]], 0.0022, 0)))),

    /* cords of silver that hang loosely, and a star with a blue stone as a buckle */
    { bone: "hips", finish: "cloth", build: () => skin(BELT, { rows: 8, columns: 48 }) },
    { bone: "hips", finish: "armor", build: () => join(
      ...[0.12, 0.24, 0.36, 0.52, 0.66].map((along, index) => line(BELT, around(33, (angle): Place => [(angle * 33) / 32, along + (index % 2 ? 0.16 : -0.1) * Math.cos((angle * 33) / 32 - 1) + 0.12]), 0.0042, 0.004)),
      standing(join(star(4, 0.095, 0.016, 0.008), star(4, 0.062, 0.018, 0.008).rotateZ(Math.PI / 4), ring(0.03, 0.007).translate(0, 0, 0.006), ...both((side) => tube([[side * 0.04, 0.006, 0], [side * 0.075, 0.026, 0], [side * 0.115, 0.004, -0.004], [side * 0.14, 0.024, -0.02]], [0.006, 0.006, 0.005, 0.001], 6))), BELT, [-0.02, 0.45], 0.014),
      /* an instrument for the stars on her left hip */
      standing(join(ring(0.042, 0.0055), ring(0.028, 0.004), ring(0.04, 0.0035).rotateY(1.0), box(0.08, 0.005, 0.005).rotateZ(0.6), star(8, 0.02, 0.007, 0.006)), BELT, [0.92, 0.35], 0.034),
      ...[-1.35, -1.65].map((angle, index) => standing(join(ring(0.019, 0.004), ring(0.019, 0.004).translate(0, 0, 0.05)), BELT, [angle, 0.25 + index * 0.45], 0.012)),
    ) },
    own("hips", 0x6ab8ff, () => standing(ball(0.024, 3).scale(1, 1, 0.55), BELT, [-0.02, 0.45], 0.024), 0.9),
    own("hips", BLACK, () => join(standing(box(0.036, 0.15, 0.024).translate(0, -0.045, 0), BELT, [1.12, 0.35], 0.016), standing(box(0.09, 0.02, 0.014), BELT, [0.55, 0.1], 0.008), ...[-1.35, -1.65].map((angle, index) => standing(rod(0.0165, 0.0165, 0.07, 14).rotateX(Math.PI / 2).translate(0, 0, 0.03), BELT, [angle, 0.25 + index * 0.45], 0.004)))),
    own("hips", 0x7fe0e8, () => join(...[-1.35, -1.65].map((angle, index) => standing(ball(0.0125, 2).scale(1, 1, 0.5).translate(0, 0, 0.066), BELT, [angle, 0.25 + index * 0.45], 0.004))), 1),

    /* the skirt hangs down in points, with a border of silver and the orbits of planets */
    { bone: "hips", finish: "cloth", build: () => skin(SKIRT, { from: FROM, to: TO, columns: 100, rows: 18 }) },
    own("hips", BLACK, () => join(ribbon(SKIRT, [[TO - 0.03, 0.0], [TO - 0.035, 0.3], [TO - 0.04, 0.65], [TO - 0.045, 0.97]], 0.026, 0.002, 0.001), ribbon(SKIRT, [[FROM + 0.04, 0.0], [FROM + 0.045, 0.5], [FROM + 0.05, 0.97]], 0.024, 0.002, 0.001), ribbon(SKIRT, Array.from({ length: 41 }, (_, index): Place => [FROM + ((TO - FROM) * index) / 40, 0.955]), 0.026, 0.002, 0.001))),
    { bone: "hips", finish: "armor", build: () => join(
      edge(SKIRT, 1, 0.0058, { from: FROM, to: TO, steps: 90 }), edge(SKIRT, 0.91, 0.003, { from: FROM, to: TO, steps: 90, lift: 0.004 }), line(SKIRT, zigzag(FROM, TO, 0.93, 0.98, 60), 0.0018, 0.005, 3),
      ...[TO, TO - 0.075, FROM, FROM + 0.09].map((angle, index) => line(SKIRT, [[angle, 0], [angle, 0.35], [angle, 0.7], [angle, index % 2 ? 0.91 : 1]], index % 2 ? 0.0028 : 0.0055, 0.003)), line(SKIRT, Array.from({ length: 41 }, (_, index): Place => [TO - 0.018 - (index % 2) * 0.04, 0.02 + index * 0.0225]), 0.0018, 0.005, 3),
      ...([[-0.3, -0.62, -0.95], [-0.9, -1.0, -1.35], [-1.7, -1.45, -1.05], [-2.3, -2.0, -1.5], [2.1 - 6.28, 2.5 - 6.28, 3.1 - 6.28]] as const).map(([a, b, c]) => line(SKIRT, [[a, 0.05], [b, 0.45], [c, 0.9]], 0.0028, 0.002)),
      ...([[-1.32, 0.8], [1.36 - Math.PI * 2, 0.8]] as const).map(([angle, along]) => laid(star(8, 0.026, 0.006, 0.003), SKIRT, [angle, along], 0, 0.003)), standing(star(7, 0.05, 0.02, 0.004), SKIRT, [-0.12, 0.9], 0.006),
    ) },
    own("hips", 0x55609c, () => join(...([[-0.42, 0.68, 0.058], [-0.42, 0.68, 0.042], [-0.42, 0.68, 0.024], [-0.34, 0.34, 0.044], [-0.34, 0.34, 0.03], [-2.5, 0.6, 0.06], [-2.5, 0.6, 0.044], [-2.5, 0.6, 0.026]] as const).map(([angle, along, size]) => laid(ring(size, 0.0026), SKIRT, [angle, along], 0, 0.002)), ...([[-0.3, 0.52], [-0.55, 0.56], [-0.22, 0.22], [-0.5, 0.42], [-2.3, 0.45], [-2.7, 0.75]] as const).map(([angle, along]) => laid(ball(0.0075, 2).scale(1, 1, 0.5), SKIRT, [angle, along], 0, 0.002)))),

    /* leggings with a black garter, and high boots */
    ...owns("thigh", LEGGINGS, () => skin(THIGH)), ...owns("thigh", BLACK, () => ribbon(THIGH, around(17, (angle): Place => [(angle * 17) / 16, 0.62]), 0.05, 0.002, 0.002)),
    ...owns("thigh", SILVER, () => join(line(THIGH, zigzag(0, Math.PI * 2, 0.68, 0.78, 6), 0.0036, 0.005), edge(THIGH, 0.54, 0.003, { lift: 0.004 }))),
    ...owns("shin", CLOTH, () => skin(BOOT, { rows: 20 })), ...owns("shin", LEGGINGS, () => join(...[0.03, 0.08, 0.13].flatMap((along, index) => both((side) => line(BOOT, [[Math.PI - side * 1.2, along], [Math.PI, along + 0.025], [Math.PI + side * 1.2, along + 0.05], [Math.PI + side * 2.4, along + 0.02 * index]], 0.0045, 0.002))))),
    ...owns("shin", SILVER, () => join(...both((side) => line(BOOT, [[side * 0.2, 0.16], [side * 0.9, 0.36], [side * 1.2, 0.62], [side * 0.7, 0.92]], [0.002, 0.0038, 0.0034, 0.0015], 0.002)), ...both((side) => line(BOOT, [[Math.PI + side * 0.5, 0.3], [Math.PI + side * 0.8, 0.6], [Math.PI + side * 0.4, 0.95]], 0.002)))),
    { bone: "shinL", finish: "armor", build: () => join(standing(frame([[0, 0.034], [0.017, 0.006], [0, -0.03], [-0.017, 0.006]], 0.0052), BOOT, [0.25, 0.2], 0.008), standing(shard(0.012, 0.05, 0.008, 4).translate(0, -0.052, 0), BOOT, [0.25, 0.2], 0.008), line(BOOT, [[0.25, 0.1], [0.55, 0.04], [0.75, 0.1]], [0.004, 0.0045, 0.001], 0.006)) },
    ...owns("foot", LEGGINGS, () => shoe(0.14)), ...owns("foot", SILVER, () => join(ball(0.044, 3).scale(0.95, 0.72, 1.05).translate(0.102, 0.04, 0.168), ...[0.0, 0.04].map((z) => ring(0.053, 0.0045, Math.PI).rotateX(-0.35).translate(0.098, 0.052, z + 0.02)), ring(0.05, 0.005).rotateX(Math.PI / 2).translate(0.092, 0.135, -0.034))),

    /* the glaive: a light in a cage above her right shoulder, a carved pole and a broad curved blade behind the left leg */
    own("spine003", GOLD, () => onBack(join(
      rod(0.017, 0.017, 0.62, 10).translate(0, 0.5, 0), ...[0, 1, 2, 3, 4, 5, 6].map((step) => shard(0.05, 0.1, 0.05, 6).translate(0, 0.27 + step * 0.082, 0)), ...[0, 1, 2, 3, 4, 5, 6].flatMap((step) => around(4, (angle) => shard(0.014, 0.03, 0.014, 4).translate(0.027, 0.276 + step * 0.082, 0).rotateY(angle))),
      ...[0, 1, 2].map((turn) => ring(0.064, 0.0065).rotateY((turn * Math.PI) / 3).translate(0, 0.885, 0)), rod(0.03, 0.046, 0.035, 8).translate(0, 0.82, 0),
      shard(0.075, 0.14, 0.055, 6).rotateX(Math.PI).translate(0, -0.2, 0),
      plate([[-0.026, -0.2], [0.026, -0.2], [0.062, -0.27], [0.04, -0.33], [0.082, -0.37], [0.066, -0.46], [0.1, -0.52], [0.09, -0.62], [0.05, -0.68], [-0.05, -0.68], [-0.09, -0.62], [-0.07, -0.52], [-0.082, -0.45], [-0.05, -0.38], [-0.07, -0.32], [-0.04, -0.27]], 0.03, 0.01),
    ))),
    own("spine003", 0xb39a4a, () => onBack(plate([[-0.085, -0.6], [0.095, -0.6], [0.15, -0.66], [0.14, -0.76], [0.16, -0.82], [0.13, -0.95], [0.06, -1.07], [-0.05, -1.17], [-0.2, -1.24], [-0.13, -1.12], [-0.1, -0.98], [-0.105, -0.86], [-0.125, -0.78], [-0.1, -0.7]], 0.012, 0.01))),
    own("spine003", 0x4e3c1a, () => onBack(join(...both((side) => frame([[0, -0.46], [0.045, -0.54], [0, -0.62], [-0.045, -0.54]], 0.007).translate(0, 0, side * 0.027)), ...both((side) => plate([[0, -0.5], [0.024, -0.54], [0, -0.58], [-0.024, -0.54]], 0.006).translate(0, 0, side * 0.026)), ...both((side) => tube([[-0.02, -0.25, side * 0.024], [0.02, -0.33, side * 0.026], [-0.01, -0.42, side * 0.027]], [0.003, 0.005, 0.003], 5))))),
    own("spine003", 0x5a3622, () => onBack(join(rod(0.0195, 0.0195, 0.4, 10).translate(0, 0.02, 0), ...Array.from({ length: 11 }, (_, index) => ring(0.0195, 0.0045).rotateX(Math.PI / 2 + 0.3).translate(0, -0.16 + index * 0.036, 0))))),
    { bone: "spine003", finish: "glow", build: () => onBack(ball(0.058, 3).translate(0, 0.885, 0)) },
  ],
};
