/*
 * The Soulless Horror after docs/bosses/real_pics/soulless_horror.png: red antlers over black bobbed hair, a red corset, black sleeves with
 * bands of silver, a short gray skirt with red ropes and tassels, red leggings in black boots, and long tails of scales with red edges.
 * Places are those of the rest pose of the figure: 800 pixels of the picture are a meter, and its feet are at y 1610.
 */
import type { BufferGeometry } from "three";
import { pair, type Part } from "../../figure/armor.ts";
import { ball, bowl, box, cone, join, plate, ring, rod, tube, turned } from "../../figure/geometry.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";

type Place = [x: number, y: number, z: number];

const thorn = (points: Place[], radius: number, sides = 5) => tube(points, [radius, radius * 0.85, radius * 0.5, 0.002], sides);

/** The red antlers with a fork at their top */
const antlers = () => join(...both((side) => [
  thorn([[side * 0.075, 1.77, 0.03], [side * 0.17, 1.84, 0.03], [side * 0.2, 1.96, 0.02], [side * 0.15, 2.08, 0.04]], 0.033, 6),
  thorn([[side * 0.19, 1.92, 0.02], [side * 0.25, 1.98, 0.02], [side * 0.25, 2.04, 0.03], [side * 0.23, 2.1, 0.04]], 0.018),
  thorn([[side * 0.04, 1.81, 0.04], [side * 0.05, 1.85, 0.04], [side * 0.055, 1.88, 0.04], [side * 0.06, 1.91, 0.04]], 0.014, 4),
]).flat());

/** Bobbed to the chin, with a straight fringe */
const hair = () => join(
  bowl(0.142, Math.PI * 0.56).rotateX(-0.22).scale(1, 1.02, 1.08).translate(0, 1.695, -0.012),
  ...around(11, (angle) => {
    const turn = Math.PI + (angle / (Math.PI * 2) - 0.5) * Math.PI * 1.55;
    const [x, z] = [Math.sin(turn), Math.cos(turn)];
    return tube([[x * 0.11, 1.76, z * 0.11 - 0.01], [x * 0.14, 1.69, z * 0.13 - 0.01], [x * 0.125, 1.61, z * 0.115 - 0.01]], [0.038, 0.034, 0.008], 5);
  }),
  ...[-0.07, -0.035, 0, 0.035, 0.07].map((x) => plate([[-0.02, 0.05], [0.02, 0.05], [0.016, -0.012], [-0.016, -0.012]], 0.008).translate(x, 1.733 - Math.abs(x) * 0.12, 0.128 - x * x * 2.4)),
  ring(0.05, 0.009).rotateX(Math.PI / 2).translate(0, 1.565, -0.005),
);

/** The silver jewelry: a crown on the forehead and a collar with two large thorns */
const silver = () => join(
  ...both((side) => thorn([[side * 0.01, 1.76, 0.14], [side * 0.07, 1.775, 0.13], [side * 0.12, 1.8, 0.09], [side * 0.15, 1.86, 0.05]], 0.012, 4)),
);
const collar = () => join(
  ...both((side) => [
    thorn([[side * 0.05, 1.42, 0.14], [side * 0.11, 1.45, 0.13], [side * 0.14, 1.5, 0.1], [side * 0.15, 1.58, 0.06]], 0.02),
    thorn([[side * 0.12, 1.46, 0.09], [side * 0.19, 1.48, 0.07], [side * 0.22, 1.52, 0.04], [side * 0.23, 1.57, 0.02]], 0.014),
    ball(0.016, 1).translate(side * 0.055, 1.42, 0.16),
  ]).flat(),
  tube([[-0.11, 1.45, 0.13], [-0.055, 1.418, 0.158], [0, 1.425, 0.155], [0.055, 1.418, 0.158], [0.11, 1.45, 0.13]], [0.012, 0.012], 5),
);

/** The red top and the laces of the corset */
const redTop = () => join(
  ...both((side) => ball(0.075, 2).scale(1.02, 0.98, 0.75).translate(side * 0.068, 1.345, 0.1)),
  ...[1.29, 1.25, 1.21, 1.17].flatMap((y) => both((side) => tube([[side * 0.05, y, 0.152], [-side * 0.05, y - 0.036, 0.155]], [0.006, 0.006], 4))),
  ...both((side) => tube([[side * 0.06, 1.3, 0.152], [side * 0.05, 1.12, 0.15]], [0.009, 0.009], 4)),
);
/* closed at the sides and the back, open in front of the belly */
const bodice = () => join(
  turned([[0.15, 1.11], [0.138, 1.19], [0.16, 1.3], [0.168, 1.38]], 18, 0.42, Math.PI * 2 - 0.84).scale(1, 1, 0.82),
  turned([[0.151, 1.262], [0.163, 1.31]], 18).scale(1, 1, 0.84),
);
const bodiceEdges = () => join(...both((side) => tube([[side * 0.062, 1.11, 0.114], [side * 0.058, 1.19, 0.104], [side * 0.067, 1.3, 0.122], [side * 0.11, 1.385, 0.115]], [0.008, 0.008], 4)));

/** A long blade of scales that hangs down and ends in a point, and its red edge */
function tail(side: number, angle: number, length: number, width: number, lean: number): [scales: BufferGeometry, edge: BufferGeometry] {
  const outline: [number, number][] = [[-width * 0.3, 0], [width * 0.3, 0], [width * 0.62, -length * 0.45], [width * 0.45, -length * 0.75], [width * 0.05 * side, -length], [-width * 0.3, -length * 0.7], [-width * 0.5, -length * 0.35]];
  const place = (geometry: BufferGeometry) => geometry.rotateX(-lean).translate(0, 1.04, 0.15).rotateY(angle);
  return [
    place(plate(outline, 0.008)),
    place(tube([...outline.slice(1), outline[0]].map(([x, y]): Place => [x, y, 0.008]), [0.009, 0.012, 0.012, 0.01, 0.006], 4)),
  ];
}
/** Those of one side hang on its leg, so that they swing with the steps. Given for the left one. */
const tails = () => [tail(1, 0.95, 0.62, 0.13, 0.16), tail(1, 1.5, 0.82, 0.16, 0.24), tail(1, 2.1, 0.9, 0.17, 0.26), tail(1, 2.75, 0.72, 0.16, 0.2)];

/** Red ropes around the hips, a knot in front and tassels that hang from them */
const ropes = () => join(
  ...[[1.11, 0.02], [1.075, -0.07], [1.05, 0.08]].map(([y, lean]) => ring(0.162, 0.009).scale(1, 0.86, 1).rotateX(Math.PI / 2).rotateZ(lean).translate(0, y, 0.008)),
  ball(0.022, 1).translate(0, 1.11, 0.15),
  ...([[-0.115, 0.19], [-0.05, 0.27], [0.045, 0.25], [0.11, 0.2]] as const).flatMap(([x, length]) => {
    const end = 1.06 - length;
    return [tube([[x, 1.06, 0.15], [x * 1.1, (1.06 + end) / 2, 0.185], [x * 1.15, end, 0.19]], [0.006, 0.006], 4), turned([[0.004, 0.06], [0.018, 0.035], [0.03, -0.045]], 8).translate(x * 1.15, end - 0.035, 0.19)];
  }),
);

/*
 * The figure itself is black like her leather, as it is thicker than any clothes that are close to it. Her pale skin lies on top of it,
 * in the same color as the silver.
 */
const face = () => join(
  ball(0.122, 3).scale(0.96, 1.14, 1.04).translate(0, 1.682, 0.012),
  rod(0.064, 0.058, 0.12, 12).translate(0, 1.565, -0.004),
);
const skin = () => join(
  turned([[0.17, 1.36], [0.182, 1.42], [0.11, 1.49], [0.068, 1.55]], 18).scale(1, 1, 0.86),
  turned([[0.15, 1.08], [0.142, 1.19], [0.162, 1.31]], 18).scale(1, 1, 0.98),
);
const hands = () => ball(0.042, 2).scale(1.7, 0.75, 1.1).translate(0.79, 1.458, -0.008);

const PARTS: Part[] = [
  { bone: "head", finish: "glow", build: face },
  { bone: "head", finish: "accent", build: () => ball(0.014, 1).scale(1.9, 0.6, 0.6).translate(0, 1.627, 0.136) },
  { bone: "spine003", finish: "glow", build: skin },
  ...pair("forearm", "glow", hands),
  { bone: "head", finish: "accent", build: antlers },
  { bone: "head", finish: "armor", build: hair },
  { bone: "head", finish: "glow", build: silver },
  { bone: "spine003", finish: "glow", build: collar },
  { bone: "spine003", finish: "accent", build: () => join(redTop(), bodiceEdges()) },
  { bone: "spine003", finish: "armor", build: bodice },

  /* black sleeves with scales at the shoulders, from which long blades hang down */
  ...pair("upper_arm", "armor", () => join(
    rod(0.06, 0.052, 0.27, 9).rotateZ(-Math.PI / 2).translate(0.33, 1.46, -0.01),
    bowl(0.085).scale(1.1, 0.75, 1).rotateZ(-0.45).translate(0.24, 1.47, -0.01),
    plate([[-0.03, 0], [0.04, 0], [0.03, -0.15], [0, -0.32], [-0.022, -0.15]], 0.008).rotateZ(0.5).translate(0.27, 1.44, -0.07),
  )),
  ...pair("upper_arm", "accent", () => join(
    ring(0.057, 0.009).rotateY(Math.PI / 2).translate(0.43, 1.46, -0.01),
    thorn([[0.25, 1.43, -0.07], [0.33, 1.33, -0.08], [0.42, 1.2, -0.08], [0.48, 1.08, -0.07]], 0.012, 4),
  )),
  ...pair("upper_arm", "glow", () => join(thorn([[0.22, 1.53, -0.01], [0.27, 1.57, -0.01], [0.33, 1.58, -0.01], [0.4, 1.555, -0.01]], 0.02), thorn([[0.2, 1.52, -0.05], [0.24, 1.58, -0.06], [0.28, 1.61, -0.07], [0.32, 1.63, -0.07]], 0.013, 4))),
  ...pair("forearm", "armor", () => rod(0.052, 0.042, 0.26, 9).rotateZ(-Math.PI / 2).translate(0.59, 1.46, -0.02)),
  ...pair("forearm", "glow", () => join(
    ...[0.56, 0.62, 0.68].map((x, index) => rod(0.06 - index * 0.003, 0.055 - index * 0.003, 0.038, 8).rotateZ(-Math.PI / 2).translate(x, 1.46, -0.02)),
    ...[0.54, 0.62].map((x) => thorn([[x, 1.51, -0.02], [x - 0.04, 1.545, -0.02], [x - 0.08, 1.56, -0.02], [x - 0.13, 1.565, -0.02]], 0.012, 4)),
  )),

  { bone: "hips", finish: "accent", build: () => turned([[0.04, 0.82], [0.15, 0.86], [0.178, 0.94], [0.155, 1.04]], 16).scale(1, 1, 0.84) },
  /* the short skirt in folds, its red seam, and the ropes */
  { bone: "hips", finish: "cloth", build: () => join(turned([[0.142, 1.1], [0.17, 1.02], [0.205, 0.9]], 20).scale(1, 1, 0.9), ...around(14, (angle) => plate([[-0.022, 0], [0.022, 0], [0.036, -0.2], [-0.036, -0.2]], 0.006).rotateX(-0.3).translate(0, 1.075, 0.148).rotateY(angle))) },
  { bone: "hips", finish: "accent", build: () => join(ropes(), ring(0.208, 0.006).scale(1, 0.9, 1).rotateX(Math.PI / 2).translate(0, 0.9, 0)) },

  ...pair("thigh", "accent", () => join(rod(0.086, 0.122, 0.46, 12).translate(0.098, 0.75, 0), ...[0, 1].map((index) => tail(1, 1.5, 0.82 - index * 0.1, 0.02, 0.25 + index * 0.03)[1]))),
  ...pair("thigh", "cloth", () => join(...tails().map(([scales]) => scales))),
  ...pair("thigh", "accent", () => join(...tails().map(([, edge]) => edge))),
  /* boots that reach over the knees, and silver wings at the ankles */
  ...pair("thigh", "armor", () => join(rod(0.092, 0.104, 0.16, 12).translate(0.098, 0.6, 0), thorn([[0.098, 0.64, 0.06], [0.11, 0.72, 0.075], [0.135, 0.79, 0.07], [0.17, 0.85, 0.05]], 0.022, 4))),
  ...pair("shin", "armor", () => join(rod(0.05, 0.079, 0.46, 10).translate(0.098, 0.33, -0.005), ball(0.078, 2).translate(0.098, 0.54, 0))),
  ...pair("shin", "glow", () => join(
    ...[0, 1, 2].map((index) => thorn([[0.135, 0.12, 0.0], [0.17 + index * 0.012, 0.15 + index * 0.03, -0.01], [0.18 + index * 0.016, 0.19 + index * 0.04, -0.02], [0.17 + index * 0.02, 0.24 + index * 0.045, -0.03]], 0.013, 4)),
    ring(0.047, 0.009).rotateX(Math.PI / 2).translate(0.098, 0.12, -0.005),
  )),
  ...pair("foot", "armor", () => join(tube([[0.098, 0.12, -0.02], [0.098, 0.06, 0.06], [0.098, 0.032, 0.18]], [0.058, 0.056, 0.014], 8), rod(0.012, 0.02, 0.07).translate(0.098, 0.035, -0.04))),
  ...pair("foot", "accent", () => join(cone(0.045, 0.1, 6).rotateX(Math.PI / 2).translate(0.098, 0.04, 0.185), box(0.11, 0.022, 0.19).translate(0.098, -0.004, 0.045))),
];

export const SOULLESS_HORROR: Costume = {
  colors: { body: 0x1c1a20, joints: 0x121014, armor: 0x1a181d, cloth: 0x45424a, accent: 0xa81420, glow: 0xbab7c2, shine: 0.12 },
  proportions: { spine003: 0.94 },
  slim: 0.018,
  parts: [
    ...PARTS,
    /* the eyes shine a little golden in the game, but they are too small to need a color of their own */
    { bone: "head", finish: "armor", build: () => join(...both((side) => ball(0.014, 1).scale(1.5, 0.7, 0.6).translate(side * 0.043, 1.7, 0.137))) },
  ],
};
