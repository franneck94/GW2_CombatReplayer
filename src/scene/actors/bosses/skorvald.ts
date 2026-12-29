/* Skorvald the Shattered: a huge old man of dark light with white hair, whose lower arms shine, in the red and golden armor of the dwarves. After docs/bosses/real_pics/Skorvald.png. */
import { ball, box, cone, join, plate, ring, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { face } from "./clothes.ts";
import { aroundArm, aroundLeg, edge, frame, line, near, own, owns, ribbon, shell, shoe, skin, standing, wrap, type Place } from "./shapes.ts";

const SKIN = 0x3c1a22;
const HAIR = 0xa79db0;
const RED = 0x741f14;
const DEEP = 0x3a100c;
const GOLD = 0x9a5f22;
const LINEN = 0x9a8d8a;
const BLACK = 0x17100f;
const LIGHT = 0xc8a08c;
const FLAME = 0x2ab4ff;

const CHEST = wrap([[1.36, 0.202, 0.162, 0.182], [1.27, 0.192, 0.16, 0.168], [1.18, 0.18, 0.154, 0.152], [1.08, 0.174, 0.15, 0.144], [0.99, 0.186, 0.16, 0.16]]);
const BELT = wrap([[1.05, 0.184, 0.164, 0.156], [0.97, 0.2, 0.176, 0.174], [0.89, 0.212, 0.188, 0.186]]);
const SKIRT = wrap([[0.96, 0.206, 0.184, 0.18], [0.78, 0.244, 0.218, 0.214], [0.6, 0.272, 0.244, 0.242]], { end: (angle) => 0.05 * near(angle, 0.42, 0.12) + 0.05 * near(angle, -0.5, 0.12) - 0.05 * (near(angle, 1.3, 0.4) + near(angle, -1.4, 0.4)) });
/** Its plates: from which angle to which one */
const PANELS: [from: number, to: number][] = [[-0.48, 0.38], [0.5, 2.05], [2.25, 4.0], [4.2, 5.68]];
const HEAD = shell([0, 1.692, -0.004], { side: 0.104, up: 0.158, down: 0.15, front: 0.128, back: 0.134 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.66 + low * 0.85 + low * low * 0.55; }, (angle, along) => 0.02 * Math.sin(angle * 22) * (1 - along) + 0.03);
const FOREARM = aroundArm([[0.063, 0.46], [0.067, 0.55], [0.058, 0.66], [0.05, 0.765]]);
const THIGH = aroundLeg([[0.104, 0.92], [0.1, 0.78], [0.09, 0.64], [0.084, 0.53]]);
const BOOT = aroundLeg([[0.092, 0.56], [0.088, 0.48], [0.092, 0.38], [0.08, 0.26], [0.066, 0.12]]);
const CUFF = aroundLeg([[0.128, 0.6], [0.108, 0.54], [0.1, 0.48]], (angle, along) => 0.12 * (1 - along) * near(angle, 0, 0.8));

const disc = (profile: [number, number][], sides = 30) => turned(profile, sides).rotateX(Math.PI / 2);
/** Rows of plates that overlap downwards on the outer side of the shins */
const ridge = (y: number, size: number) => aroundLeg([[size, y + 0.05], [size + 0.02, y]], (angle) => 0.1 * near(angle, 1.6, 0.8));

export const SKORVALD: Costume = {
  colors: { body: SKIN, joints: 0x2c1220, armor: GOLD, cloth: RED, accent: LINEN, glow: 0xffd98a, shine: 1.9 },
  narrow: 1.06, upright: 0.15, aura: { color: 0x4a22e0, shine: 0.6 },
  dyes: [[/forearm|hand|f_|thumb/, LIGHT], [/thigh/, LINEN], [/shin|foot|toe/, BLACK]],
  parts: [
    ...face({ skin: 0x4a222a, iris: 0xffffff, lips: 0x5e2c34, brows: 0xcfc4d6 }),
    /* long hair that is combed back, and a full beard */
    own("head", HAIR, () => join(
      skin(HEAD, { columns: 60, rows: 16 }),
      ...Array.from({ length: 9 }, (_, index) => { const x = (index - 4) / 4; return tube([[x * 0.09, 1.76 - Math.abs(x) * 0.05, -0.09 + Math.abs(x) * 0.05], [x * 0.115, 1.62, -0.135 + Math.abs(x) * 0.035], [x * 0.15, 1.48, -0.19 + Math.abs(x) * 0.02], [x * 0.16 + Math.sin(index * 2) * 0.015, 1.33 - (index % 3) * 0.02, -0.205]], [0.036, 0.034, 0.026, 0.002], 7); }),
      ...both((side) => tube([[side * 0.098, 1.73, 0.03], [side * 0.115, 1.6, 0.035], [side * 0.1, 1.49, 0.085], [side * 0.075, 1.38, 0.135]], [0.017, 0.022, 0.016, 0.001], 6)),
      ball(0.062, 3).scale(1.1, 1.05, 0.8).translate(0, 1.6, 0.07), ...both((side) => tube([[side * 0.092, 1.7, 0.045], [side * 0.088, 1.65, 0.075], [side * 0.062, 1.605, 0.098], [side * 0.02, 1.56, 0.11]], [0.012, 0.026, 0.032, 0.02], 8)),
      ...Array.from({ length: 7 }, (_, index) => { const x = (index - 3) / 3; return tube([[x * 0.058, 1.61, 0.105 - Math.abs(x) * 0.02], [x * 0.055, 1.565, 0.128 - Math.abs(x) * 0.025], [x * 0.026, 1.505 + Math.abs(x) * 0.025, 0.128]], [0.017, 0.018, 0.002], 6); }),
      ...both((side) => tube([[side * 0.003, 1.652, 0.13], [side * 0.025, 1.645, 0.128], [side * 0.045, 1.618, 0.114]], [0.009, 0.012, 0.003], 6)),
    )),

    /* the light in his lower arms begins as an orange glow */
    ...owns("upper_arm", 0xff8a4a, () => skin(aroundArm([[0.066, 0.43], [0.069, 0.462]]), { rows: 3 }), 0.55),
    ...owns("forearm", LIGHT, () => skin(FOREARM, { columns: 24 }), 0.28),
    own("handL", LIGHT, () => ball(0.054, 3).scale(1.25, 0.8, 1).translate(0.825, 1.432, -0.062), 0.28), own("handR", LIGHT, () => ball(0.054, 3).scale(1.25, 0.8, 1).translate(-0.825, 1.432, -0.062), 0.28),

    /* a shield on the right side of the chest, held by belts */
    own("spine003", 0x2a1512, () => join(skin(CHEST, { first: 0.2, last: 0.29, rows: 3, lift: 0.004 }), ribbon(CHEST, [[-0.5, 0.1], [-1.0, 0.05], [-1.6, 0.01]], 0.03, 0.003))),
    own("spine002", DEEP, () => skin(CHEST, { first: 0.42, last: 1, rows: 10, columns: 48 })),
    own("spine002", LINEN, () => join(skin(CHEST, { first: 0.37, last: 0.54, rows: 4, columns: 48, lift: 0.007 }), standing(box(0.026, 0.09, 0.014), CHEST, [0.42, 0.455], 0.012))),
    own("spine003", RED, () => standing(join(disc([[0, 0.078], [0.03, 0.074], [0.056, 0.052], [0.068, 0.03]]), ...[0, 1, 2, 3, 4].map((index) => box(0.036, 0.06, 0.03).translate(0.15, 0, -0.004).rotateZ(-0.9 + index * 0.33))), CHEST, [-0.52, 0.2], 0.018)),
    { bone: "spine003", finish: "armor", build: () => standing(join(
      disc([[0.064, 0.032], [0.072, 0.036], [0.08, 0.026], [0.118, 0.014], [0.126, 0.018], [0.134, 0.006], [0.13, -0.012]]), ...around(18, (angle) => ring(0.0135, 0.0032).translate(0.099, 0, 0.024).rotateZ(angle)), ...around(18, (angle) => ring(0.0135, 0.0032).translate(0.095, 0, 0.026).rotateZ(angle + 0.17)),
      ...around(30, (angle) => ball(0.0055, 1).translate(0.127, 0, 0.019).rotateZ(angle)), ...[0, 1, 2, 3, 4].map((index) => frame([[0.134, -0.028], [0.166, -0.03], [0.166, 0.03], [0.134, 0.028]], 0.0035).translate(0, 0, 0.012).rotateZ(-0.9 + index * 0.33)),
    ), CHEST, [-0.52, 0.2], 0.018) },

    /* the belts with square buckles, and a ring at the left hip */
    { bone: "hips", finish: "cloth", build: () => join(skin(BELT, { rows: 8, columns: 48 }), ...([[0.95, 0.1], [-0.95, 0.1], [2.4, 0.1], [-2.4, 0.1]] as const).map(([angle, along]) => standing(plate([[-0.11, -0.02], [0.11, -0.02], [0.1, 0.03], [0.04, 0.05], [-0.04, 0.05], [-0.1, 0.03]], 0.02), BELT, [angle, along], 0.008))) },
    own("hips", LINEN, () => join(ribbon(BELT, around(33, (angle): Place => [angle * 33 / 32, 0.44 + 0.07 * Math.cos(angle * 33 / 32)]), 0.052, 0.007), ribbon(BELT, [[0.62, 0.36], [0.95, 0.58]], 0.03, 0.014), ribbon(BELT, [[1.5, 0.3], [1.2, 0.56]], 0.03, 0.014), standing(box(0.03, 0.12, 0.012).translate(0, -0.06, 0), BELT, [1.1, 0.85], 0.02))),
    { bone: "hips", finish: "armor", build: () => join(
      edge(BELT, 0.02, 0.006, { steps: 40 }), standing(ring(0.056, 0.0115), BELT, [1.08, 0.62], 0.022), ...([[0.36, 0.22], [-0.42, 0.22]] as const).flatMap(([angle, along]) => [standing(join(frame([[-0.032, -0.036], [0.032, -0.036], [0.032, 0.036], [-0.032, 0.036]], 0.008), frame([[-0.014, -0.016], [0.014, -0.016], [0.014, 0.016], [-0.014, 0.016]], 0.005), box(0.06, 0.066, 0.012)).rotateZ(angle > 0 ? 0.25 : -0.12), BELT, [angle, along], 0.016)]),
      ...[-0.1, 0, 0.1].map((offset) => line(BELT, [[-0.36, 0.2 + offset], [-0.05, 0.3 + offset], [0.3, 0.2 + offset]], 0.0062, 0.012)), ...([[0.95, 0.1], [-0.95, 0.1], [2.4, 0.1], [-2.4, 0.1]] as const).map(([angle, along]) => standing(frame([[-0.11, -0.02], [0.11, -0.02], [0.1, 0.03], [0.04, 0.05], [-0.04, 0.05], [-0.1, 0.03]], 0.005), BELT, [angle, along], 0.02)),
    ) },

    /* the skirt of heavy plates, with corners and frames inside of each other */
    own("hips", 0x2a1a1a, () => skin(SKIRT, { last: 0.8, columns: 48, lift: -0.012 })),
    { bone: "hips", finish: "cloth", build: () => join(...PANELS.map(([from, to]) => skin(SKIRT, { from, to, columns: 18, rows: 10 })), standing(plate([[-0.05, 0.06], [0.05, 0.06], [0.05, -0.05], [0, -0.08], [-0.05, -0.05]], 0.02), SKIRT, [-0.05, 0.12], 0.014)) },
    own("hips", DEEP, () => join(...PANELS.map(([from, to]) => skin(SKIRT, { from: from + 0.12, to: to - 0.12, first: 0.3, last: 0.86, columns: 16, rows: 8, lift: 0.004 })))),
    { bone: "hips", finish: "cloth", build: () => join(...PANELS.map(([from, to]) => skin(SKIRT, { from: from + 0.17, to: to - 0.17, first: 0.36, last: 0.8, columns: 14, rows: 8, lift: 0.01 }))) },
    { bone: "hips", finish: "armor", build: () => join(
      ...PANELS.flatMap(([from, to]) => [edge(SKIRT, 1, 0.0085, { from, to }), edge(SKIRT, 0.9, 0.0045, { from: from + 0.06, to: to - 0.06, lift: 0.004 }), ...[from, to].map((angle) => line(SKIRT, [[angle, 0], [angle, 0.35], [angle, 0.7], [angle, 1]], 0.0075, 0.002)), ...[from + 0.17, to - 0.17].map((angle) => line(SKIRT, [[angle, 0.36], [angle, 0.58], [angle, 0.8]], 0.0045, 0.012)), ...[0.36, 0.8].map((along) => edge(SKIRT, along, 0.0045, { from: from + 0.17, to: to - 0.17, lift: 0.012 }))]),
      /* a knot on the front plate, and studs like small pyramids on the others */
      standing(join(...both((side) => ring(0.0165, 0.0045).translate(side * 0.017, 0, 0)), frame([[-0.05, 0.05], [0.05, 0.05], [0.038, -0.02], [0, -0.075], [-0.038, -0.02]], 0.005)), SKIRT, [-0.05, 0.56], 0.018),
      ...PANELS.slice(1).flatMap(([from, to]) => [0.47, 0.69].flatMap((along) => [0.3, 0.7].map((part) => standing(join(cone(0.036, 0.028, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2).translate(0, 0, 0.012), frame([[-0.032, -0.032], [0.032, -0.032], [0.032, 0.032], [-0.032, 0.032]], 0.004)), SKIRT, [from + (to - from) * part, along], 0.014)))),
    ) },

    /* white trousers, and boots with ridges, red shields and curled tips */
    ...owns("thigh", LINEN, () => skin(THIGH)),
    ...owns("shin", BLACK, () => join(skin(BOOT, { rows: 18 }), ...[0.4, 0.33, 0.26, 0.19].map((y, index) => skin(ridge(y, 0.094 - index * 0.007), { from: 0.7, to: 2.9, rows: 3 })))),
    ...owns("shin", GOLD, () => join(...[0.4, 0.33, 0.26, 0.19].map((y, index) => edge(ridge(y, 0.094 - index * 0.007), 1, 0.0042, { from: 0.7, to: 2.9 })), edge(CUFF, 0, 0.0065), edge(CUFF, 1, 0.005), ...both((side) => line(BOOT, [[side * 0.42 - 0.1, 0.1], [side * 0.5 - 0.1, 0.5], [side * 0.75 - 0.1, 0.98]], 0.0048, 0.01)))),
    ...owns("shin", RED, () => join(skin(CUFF), skin(BOOT, { from: -0.55, to: 0.38, first: 0.08, rows: 10, columns: 10, lift: 0.008 }))),
    ...owns("foot", RED, () => join(shoe(0.12), tube([[0.102, 0.038, 0.17], [0.102, 0.042, 0.235], [0.102, 0.082, 0.272], [0.102, 0.122, 0.254], [0.102, 0.112, 0.228], [0.102, 0.098, 0.238]], [0.036, 0.024, 0.015, 0.012, 0.009, 0.004], 8))),
    ...owns("foot", GOLD, () => join(...[0.02, 0.075, 0.13].map((z) => ring(0.0495, 0.0045, Math.PI).rotateX(-0.25).translate(0.1, 0.026, z)), tube([[0.05, 0.018, -0.08], [0.048, 0.018, 0.05], [0.072, 0.018, 0.17], [0.102, 0.018, 0.21], [0.132, 0.018, 0.17], [0.15, 0.018, 0.05], [0.142, 0.018, -0.08]], Array.from({ length: 7 }, () => 0.0065), 5))),
    /* blue flames at the inner side of the knees */
    ...owns("shin", FLAME, () => join(tube([[0.05, 0.5, 0.11], [0.028, 0.575, 0.142], [0.044, 0.65, 0.138], [0.022, 0.73, 0.15]], [0.008, 0.024, 0.017, 0.001], 6), tube([[0.045, 0.54, 0.122], [0.0, 0.6, 0.14], [0.012, 0.68, 0.146]], [0.01, 0.014, 0.001], 5), tube([[0.055, 0.46, 0.105], [0.05, 0.52, 0.125], [0.066, 0.6, 0.13]], [0.004, 0.015, 0.001], 5)), 0.9),
  ],
};
