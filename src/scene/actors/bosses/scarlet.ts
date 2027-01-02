/* The echo of Scarlet Briar and her phantoms: a sylvari with red leaves as hair, in crimson leather with buckles and chains, and a caged glove on each hand. After the picture of the wiki. */
import { pair, type Finish, type Part } from "../../figure/armor.ts";
import { ball, bowl, box, join, ring, rod, tube } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import { belt, face, sleeves } from "./clothes.ts";
import { edge, frame, laid, leaf, line, near, own, shell, skin, standing, wrap, type Place } from "./shapes.ts";

const SKIN = 0x707c4c;
const CRIMSON = 0x5e0f18;
const LEATHER = 0x45291f;
const SLATE = 0x2c2a3e;
const BRASS = 0x8a6a34;
const STEEL = 0x4c4e68;
const RED_LEAF = 0x8c120e;
const ORANGE_LEAF = 0xb4281a;

const BODICE = wrap([[1.04, 0.16, 0.14, 0.136], [1.14, 0.132, 0.122, 0.128], [1.24, 0.15, 0.134, 0.148], [1.32, 0.178, 0.142, 0.17], [1.4, 0.19, 0.132, 0.182], [1.47, 0.184, 0.11, 0.152]], {
  swell: (angle, along) => 0.2 * Math.exp(-(((along - 0.68) / 0.24) ** 2)) * (near(angle, 0.5, 0.42) + near(angle, -0.5, 0.42)),
});
const COLLAR = wrap([[1.585, 0.09, 0.08, 0.104], [1.53, 0.104, 0.086, 0.116], [1.48, 0.184, 0.116, 0.15], [1.43, 0.2, 0.14, 0.17]]);
const SKIRT = wrap([[1.04, 0.168, 0.148, 0.134], [0.9, 0.21, 0.18, 0.186], [0.66, 0.254, 0.214, 0.236], [0.4, 0.27, 0.23, 0.266]], {
  end: (angle) => -0.1 * Math.abs(Math.sin(angle * 5)) + 0.08 * near(angle, 0, 0.6),
});
const OPEN = 0.34;
/** Hair close to the head, which leaves the face free */
const HAIR = shell([0, 1.692, -0.006], { side: 0.104, up: 0.152, down: 0.13, front: 0.122, back: 0.136 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.7 + low * 0.8 + low * low * 0.5; });
/** Leaves that are combed back over the head */
const swept = () => join(...[-2, -1, 0, 1, 2].map((index) => leaf(0.06, 0.2 - Math.abs(index) * 0.02, 0.006, 0.05).rotateX(1.95 + Math.abs(index) * 0.12).rotateZ(-index * 0.3).translate(index * 0.036, 1.845 - Math.abs(index) * 0.022, 0.07 - Math.abs(index) * 0.01)));

/** A chain that hangs in an arc from one point to another */
const chain = (from: [number, number, number], to: [number, number, number], sag: number) => join(...Array.from({ length: 11 }, (_, index) => {
  const share = index / 10;
  const [x, y, z] = from.map((value, axis) => value + (to[axis] - value) * share);
  return ring(0.018, 0.005).rotateY(index % 2 ? 1.2 : 0.1).translate(x, y - Math.sin(share * Math.PI) * sag, z);
}));

/** The cage around a hand, with bars along the forearm. On the left arm, the right one is its mirror image. */
const cage = () => join(
  ...both((up) => both((front) => rod(0.012, 0.012, 0.36, 6).rotateZ(Math.PI / 2).translate(0.75, 1.46 + up * 0.082, -0.01 + front * 0.075))).flat(),
  ...[0.6, 0.72, 0.84, 0.93].map((x) => frame([[-0.082, -0.09], [0.082, -0.09], [0.082, 0.09], [-0.082, 0.09]], 0.012).rotateY(Math.PI / 2).translate(x, 1.46, -0.01)),
  ...[-0.045, 0, 0.045].map((z) => tube([[0.9, 1.46, z], [1.0, 1.45, z * 1.5], [1.06, 1.4, z * 1.6]], [0.016, 0.012, 0.002], 5)),
);

/** Leaves that stand up in a bunch on one side of the head */
const tuft = (side: number, lift: number) => join(...[[0.24, 0.16, -0.1], [0.5, 0.2, 0], [0.82, 0.18, 0.08], [1.16, 0.14, 0.14], [0.4, 0.15, 0.24], [0.7, 0.13, -0.24]].map(([lean, length, back], index) =>
  leaf(0.075, length + lift, 0.008).rotateZ(Math.PI - side * lean).rotateX(-back - 0.1).translate(side * (0.045 + index * 0.006), 1.805 - lean * 0.045, -0.02 - back * 0.1)));

const hands = (finish: Finish, tint: number, build: Part["build"]): Part[] => pair("forearm", finish, build).map((part) => ({ ...part, tint }));

export const SCARLET: Costume = {
  colors: { body: SKIN, joints: 0x56623a, armor: BRASS, cloth: CRIMSON, accent: RED_LEAF, glow: 0xff2a1a },
  openHands: 0.35,
  dyes: [[/hips|spine/, LEATHER]],
  parts: [
    ...face({ skin: SKIN, iris: 0xb01810, lips: 0x4c3a28, brows: 0x36180f }),
    own("head", 0xff3a20, () => join(...both((side) => ball(0.0062, 2).scale(1.2, 0.9, 0.6).translate(side * 0.033, 1.7, 0.121))), 1.3),
    /* hair of leaves: close to the head, two bunches that stand up, and strands beside the face */
    own("head", 0x6a1410, () => join(skin(HAIR, { columns: 40, rows: 12 }), swept())),
    own("head", RED_LEAF, () => join(tuft(1, 0), tuft(-1, 0), ...both((side) => leaf(0.05, 0.16, 0.006, -0.03).rotateZ(side * 0.14).translate(side * 0.105, 1.76, 0.03)))),
    own("head", ORANGE_LEAF, () => join(tuft(1, -0.06).translate(0, 0, 0.025), tuft(-1, -0.06).translate(0, 0, 0.025))),
    own("head", 0xb878b0, () => join(...both((side) => [0.015, 0.045].map((x, index) => tube([[side * x, 1.8 - index * 0.012, 0.105], [side * (x + 0.012), 1.845 - index * 0.01, 0.06], [side * (x + 0.03), 1.86, -0.01]], [0.002, 0.0045, 0.001], 5))).flat()), 0.4),

    /* a bodice of crimson leather with a net above it, straps and buckles */
    { bone: "spine003", finish: "cloth", build: () => skin(BODICE, { columns: 64, rows: 20 }) },
    ...sleeves("cloth").slice(0, 2),
    own("spine003", 0xa89c78, () => join(...[-0.62, -0.38, -0.14, 0.1, 0.34].flatMap((angle) => [line(BODICE, [[angle, 0.78], [angle + 0.14, 0.88], [angle + 0.28, 0.98]], 0.0028, 0.004), line(BODICE, [[angle + 0.28, 0.78], [angle + 0.14, 0.88], [angle, 0.98]], 0.0028, 0.004)]))),
    own("spine003", LEATHER, () => join(
      edge(BODICE, 0.76, 0.01, { lift: 0.006 }), edge(BODICE, 0.38, 0.012, { lift: 0.004 }), edge(BODICE, 0.2, 0.012, { lift: 0.004 }),
      ...both((side) => line(BODICE, [[side * 0.06, 0.42], [side * 0.6, 0.62], [side * 1.0, 0.9]], 0.009, 0.014)),
    )),
    { bone: "spine003", finish: "armor", build: () => join(
      ...[0.2, 0.38, 0.54, 0.76].map((along, index) => standing(join(frame([[-0.024, -0.014], [0.024, -0.014], [0.024, 0.014], [-0.024, 0.014]], 0.0045), box(0.008, 0.026, 0.006)), BODICE, [index === 2 ? 0 : 0.08, along], 0.016)),
      ...both((side) => [0.5, 0.62].map((along) => laid(ball(0.008, 1), BODICE, [side * 0.34, along], 0, 0.006))).flat(),
    ) },
    { bone: "spine003", finish: "cloth", build: () => skin(COLLAR, { from: OPEN, to: Math.PI * 2 - OPEN, columns: 48, rows: 10 }) },
    { bone: "spine003", finish: "armor", build: () => join(
      edge(COLLAR, 0, 0.005, { from: OPEN, to: Math.PI * 2 - OPEN }), edge(COLLAR, 0.66, 0.005, { from: OPEN, to: Math.PI * 2 - OPEN }),
      standing(frame([[-0.03, -0.016], [0.03, -0.016], [0.03, 0.016], [-0.03, 0.016]], 0.005), COLLAR, [OPEN + 0.04, 0.4], 0.012),
    ) },

    /* on her right shoulder stacked leather with rivets, on the left one red plates */
    own("upper_armR", LEATHER, () => join(...[0, 1, 2].map((layer) => bowl(0.1 - layer * 0.012, Math.PI * 0.46).scale(1, 0.75, 1.05).rotateZ(0.5 - layer * 0.14).translate(-0.218 - layer * 0.03, 1.47 + layer * 0.05, -0.02)))),
    { bone: "upper_armR", finish: "armor", build: () => join(...[0, 1, 2].flatMap((layer) => [-1, 0, 1].map((index) => ball(0.012, 1).translate(-0.27 - layer * 0.032, 1.53 + layer * 0.054, -0.02 + index * 0.055)))) },
    own("upper_armL", CRIMSON, () => join(...[0, 1, 2].map((layer) => bowl(0.092 - layer * 0.008, Math.PI * 0.4).scale(1, 0.72, 1.05).rotateZ(-0.6 - layer * 0.28).translate(0.205 + layer * 0.044, 1.482 - layer * 0.018, -0.02)))),

    /* bracers with straps, and the cages */
    ...hands("cloth", LEATHER, () => rod(0.062, 0.05, 0.2, 10).rotateZ(-Math.PI / 2).translate(0.56, 1.46, -0.02)),
    ...hands("armor", BRASS, () => join(...[0.48, 0.55, 0.62].map((x) => ring(0.063 - (x - 0.48) * 0.06, 0.008).rotateY(Math.PI / 2).translate(x, 1.46, -0.02)))),
    ...hands("armor", STEEL, cage),
    ...hands("glow", 0xff4a24, () => ball(0.026, 2).translate(0.9, 1.52, -0.01)),

    /* a long coat of slate that ends in points, with belts and chains */
    { bone: "hips", finish: "cloth", tint: SLATE, build: () => skin(SKIRT, { columns: 80, rows: 16 }) },
    own("hips", LEATHER, () => join(
      ...[-0.75, -0.3, 0.3, 0.75].map((angle) => line(SKIRT, [[angle, 0], [angle * 1.04, 0.4], [angle * 1.1, 0.82]], [0.022, 0.02, 0.006], 0.004)),
      edge(SKIRT, 0.04, 0.018, { lift: 0.006 }), edge(SKIRT, 0.2, 0.01, { lift: 0.006 }),
    )),
    belt("cloth", 0.026),
    { bone: "hips", finish: "armor", build: () => join(
      edge(SKIRT, 0.12, 0.006, { lift: 0.01 }),
      standing(join(frame([[0, 0.045], [0.06, 0], [0, -0.045], [-0.06, 0]], 0.007), ball(0.014, 1)), SKIRT, [0, 0.07], 0.02),
      ...both((side) => standing(frame([[-0.022, -0.022], [0.022, -0.022], [0.022, 0.022], [-0.022, 0.022]], 0.005), SKIRT, [side * 0.75, 0.2], 0.016)),
      chain([-0.15, 0.98, 0.14], [0.15, 0.98, 0.14], 0.17), chain([0.15, 0.96, 0.13], [0.24, 0.9, -0.04], 0.16),
    ) },
    ...around(6, (_, index): Place => [-2.6 + index * 1.04, 0.34 + (index % 2) * 0.24]).map((place) => own("hips", BRASS, () => laid(ring(0.02, 0.004), SKIRT, place, 0, 0.004))),
  ],
};

/** Her phantoms come out of the ground from the waist up. */
export const SCARLET_PHANTOM: Costume = { ...SCARLET, floats: -1.04 };
