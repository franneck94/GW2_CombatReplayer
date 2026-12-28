/* The two asura among the bosses: Arkk and Ankka. After docs/bosses/real_boss_models/arkk.png and ankka.png. */
import { ball, bowl, box, cone, join, mirror, plate, ring, rod, sheet, tube, turned } from "../../figure/geometry.ts";
import type { Part } from "../../figure/armor.ts";
import type { Costume } from "../look.ts";
import { around, both } from "../sculpture.ts";
import type { Point } from "./bones.ts";
import { aroundArm, aroundLeg, bareArms, edge, frame, laid, line, near, own, owns, ribbon, shell, skin, standing, wrap, type Place, type Surface } from "./shapes.ts";

/* ---------------------------------------------------------------- the head of an asura */

const HEAD: Point = [0, 1.69, 0];
/** A place on the head: how far to the left and up, in radians from the middle of the face. Wide at the eyes, with a small chin and a flat wide nose. */
function onHead(yaw: number, pitch: number, lift = 0): Point {
  const [x, y, z] = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const below = Math.max(0, -y - 0.12);
  const spot = (atYaw: number, atPitch: number, width: number, height: number) => Math.exp(-(((yaw - atYaw) / width) ** 2) - ((pitch - atPitch) / height) ** 2);
  const wide = 0.136 * (1 - 0.42 * below ** 1.4) + 0.006 * (spot(0.95, -0.35, 0.3, 0.3) + spot(-0.95, -0.35, 0.3, 0.3));
  const depth = (z > 0 ? 0.118 : 0.128) * (1 - 0.12 * below)
    /* the sockets, the ridge between them, the cheeks and the mouth */
    - 0.013 * (spot(0.5, 0.04, 0.2, 0.17) + spot(-0.5, 0.04, 0.2, 0.17)) + 0.006 * spot(0, 0.1, 0.16, 0.4) + 0.008 * spot(0, -0.42, 0.45, 0.2)
    + 0.005 * (spot(0.5, 0.33, 0.26, 0.09) + spot(-0.5, 0.33, 0.26, 0.09)) + 0.006 * spot(0, -0.68, 0.32, 0.09) - 0.006 * spot(0, -0.55, 0.42, 0.04)
    /* the nose is flat, with wide nostrils */
    + 0.007 * spot(0, -0.06, 0.09, 0.2) + 0.016 * spot(0, -0.25, 0.11, 0.085) + 0.009 * (spot(0.15, -0.28, 0.065, 0.06) + spot(-0.15, -0.28, 0.065, 0.06));
  return [HEAD[0] + x * (wide + lift), HEAD[1] + y * ((y > 0 ? 0.142 : 0.118) + lift), HEAD[2] + z * (depth + lift)];
}
/** How far to the side the eyes are, in radians */
const EYES = 0.5;
/** More corners at the face than behind */
const dense = (share: number, middle: number) => { const t = share * 2 - 1; return middle * t + (1 - middle) * t ** 3; };

interface Face {
  skin: number;
  shade: number;
  lips: number;
  irises: [right: number, left: number];
  shine: number;
  /** Upright like those of a cat, or round */
  isSlit: boolean;
}

function asuraHead({ skin: tone, shade, lips, irises, shine, isSlit }: Face): Part[] {
  const eye = (side: number, lift: number) => onHead(side * EYES, 0.03, lift);
  /** A ring or a disc in front of an eye, turned to where it looks */
  const onEye = (side: number, shape: ReturnType<typeof ball>, lift: number) => shape.rotateY(side * 0.36).translate(...eye(side, lift));
  return [
    own("head", tone, () => join(
      sheet(76, 48, (u, v) => onHead(dense(u, 0.42) * Math.PI, dense(v, 0.6) * Math.PI * 0.5)),
      /* lids above and below the eyes */
      ...both((side) => [onEye(side, ring(0.029, 0.0062, Math.PI).scale(1.14, 0.88, 1), 0.003), onEye(side, bowl(0.0292, 1.12).scale(1.13, 0.9, 0.62).rotateX(0.12), -0.002), onEye(side, ring(0.0285, 0.0048, Math.PI).rotateZ(Math.PI).scale(1.12, 0.82, 1), 0.002)]).flat(),
    )),
    own("head", shade, () => join(...both((side) => [onEye(side, ring(0.0282, 0.0022, Math.PI * 0.8).rotateZ(Math.PI * 0.1).scale(1.12, 0.5, 1), 0.0125), ball(0.0036, 1).scale(1.3, 0.7, 0.6).translate(...onHead(side * 0.13, -0.325, 0.0005))]).flat(), tube([onHead(0, -0.36, 0), onHead(0, -0.48, 0)], [0.0014, 0.0008], 4))),
    own("head", lips, () => line2([[-0.44, -0.585], [-0.28, -0.55], [-0.09, -0.535], [0, -0.55], [0.09, -0.535], [0.28, -0.55], [0.44, -0.585]], [0.0008, 0.0026, 0.0032, 0.0026, 0.0032, 0.0026, 0.0008])),
    own("head", 0xefe9e4, () => join(...both((side) => ball(0.0282, 3).scale(1.1, 0.86, 0.5).rotateY(side * 0.36).translate(...eye(side, -0.0035))))),
    ...irises.map((tint, index) => { const side = index ? 1 : -1; return own("head", tint, () => onEye(side, ball(0.0212, 3).scale(1.04, 1.04, 0.34), 0.0045), shine); }),
    own("head", 0x0b080c, () => join(...both((side) => [onEye(side, ball(0.0078, 2).scale(isSlit ? 0.5 : 1, isSlit ? 1.75 : 1, 0.4), 0.0105), onEye(side, ring(0.0214, 0.0018).scale(1.04, 1.04, 0.6), 0.0068)]).flat())),
    own("head", 0xffffff, () => join(...both((side) => ball(0.0034, 1).translate(...onHead(side * EYES - 0.05, 0.07, 0.015)))), 0.8),
  ];
}
const line2 = (places: [yaw: number, pitch: number][], radii: number[]) => tube(places.map(([yaw, pitch]) => onHead(yaw, pitch, 0.001)), radii, 6);

/** An ear is a hollow leaf along a bent line. Its opening looks to the front. */
function ears(points: Point[], widths: number[], isInside: boolean) {
  return join(...both((side) => {
    const place = (u: number, v: number): Point => {
      const at = v * (points.length - 1);
      const from = Math.min(points.length - 2, Math.floor(at));
      const t = at - from;
      const mix = (index: number) => { const [a, b, c, d] = [points[Math.max(0, from - 1)], points[from], points[from + 1], points[Math.min(points.length - 1, from + 2)]].map((point) => point[index]); return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
      const [ax, ay] = [points[from + 1][0] - points[from][0], points[from + 1][1] - points[from][1]];
      const [bx, by] = from + 2 < points.length ? [points[from + 2][0] - points[from + 1][0], points[from + 2][1] - points[from + 1][1]] : [ax, ay];
      const [dx, dy] = [ax + (bx - ax) * t, ay + (by - ay) * t];
      const width = (widths[from] + (widths[from + 1] - widths[from]) * t) * (isInside ? 0.78 : 1);
      const angle = u * Math.PI * 2;
      const across = Math.cos(angle) * width;
      /* round behind and hollow in front */
      const depth = isInside ? (1 - Math.cos(angle) ** 2) * width * 0.02 + 0.003 - 0.3 * width * (1 - Math.cos(angle) ** 2) * 0.2 : Math.sin(angle) * width * (Math.sin(angle) > 0 ? 0.12 : 0.62);
      const length = Math.hypot(dx, dy);
      return [side * (mix(0) - (dy / length) * across), mix(1) + (dx / length) * across, mix(2) + depth + Math.abs(Math.cos(angle)) ** 3 * width * 0.16];
    };
    return isInside ? sheet(8, 16, (u, v) => { const [a, b] = [place(0, v * 0.86 + 0.02), place(0.5, v * 0.86 + 0.02)]; const bow = 1 - (u * 2 - 1) ** 2; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + 0.012 - bow * 0.006]; }) : sheet(20, 22, place);
  }));
}

/** Three broad toes with claws on a flat foot */
const paw = (width: number) => join(tube([[0.096, 0.05, -0.075], [0.097, 0.06, -0.01], [0.1, 0.05, 0.07], [0.1, 0.034, 0.12]], [0.04, 0.052, 0.05, 0.03], 12).scale(1, 1, 1), ...[-1, 0, 1].map((toe) => tube([[0.1 + toe * 0.022, 0.05, 0.04], [0.1 + toe * width * 0.8, 0.045, 0.1], [0.1 + toe * width, 0.026, 0.15 - Math.abs(toe) * 0.016]], [0.028, 0.03, 0.017], 9)));
const claws = (width: number, length: number) => join(...[-1, 0, 1].map((toe) => tube([[0.1 + toe * width, 0.032, 0.138 - Math.abs(toe) * 0.016], [0.1 + toe * width * 1.06, 0.03, 0.138 + length * 0.6 - Math.abs(toe) * 0.016], [0.1 + toe * width * 1.08, 0.008, 0.138 + length - Math.abs(toe) * 0.016]], [0.017, 0.012, 0.002], 7)));
const claw = (length: number) => join(...[-0.03, -0.01, 0.01, 0.03].map((z) => cone(0.008, length, 5).rotateZ(-Math.PI / 2).translate(0.93, 1.425, z - 0.05)));

/** Short legs, long arms and a head that is almost as wide as the shoulders */
const ASURA_SHAPE: Pick<Costume, "proportions" | "narrow" | "without" | "openHands"> = {
  proportions: { head: 1.92, thighL: 0.66, thighR: 0.66, footL: 1.75, footR: 1.75, handL: 1.28, handR: 1.28 },
  narrow: 0.92, without: /DEF-(?:head|neck|spine00[23]|shoulder)/, openHands: 0.8,
};
/** The head is larger than the neck, so the throat reaches up into it. */
const throat = (tone: number): Part => own("neck", tone, () => turned([[0.17, 1.462], [0.115, 1.5], [0.078, 1.535], [0.064, 1.58], [0.07, 1.66]], 24).scale(1, 1, 0.8).translate(0, 0, -0.018));

/* ---------------------------------------------------------------- Arkk */

const HAIR = shell([0, 1.692, -0.004], { side: 0.149, up: 0.172, down: 0.17, front: 0.13, back: 0.152 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.66 + low * 0.92 + low * low * 0.62; },
  (angle, along) => 0.028 * Math.abs(Math.sin(angle * 13)) + 0.02 * Math.sin(angle * 7) * along - 0.05 * near(angle, 0, 0.07) * (1 - along) ** 2);
/** The large locks beside the face, from the parting to the jaw */
const LOCKS: [points: Point[], radii: number[]][] = [
  [[[0.006, 1.845, 0.07], [0.06, 1.835, 0.108], [0.118, 1.76, 0.1], [0.142, 1.67, 0.066], [0.118, 1.572, 0.07]], [0.018, 0.034, 0.036, 0.03, 0.002]],
  [[[0.004, 1.838, 0.08], [0.05, 1.815, 0.122], [0.102, 1.75, 0.112], [0.126, 1.675, 0.088], [0.114, 1.6, 0.084]], [0.012, 0.022, 0.026, 0.02, 0.001]],
  [[[0.03, 1.85, 0.03], [0.11, 1.81, 0.06], [0.152, 1.72, 0.03], [0.15, 1.62, 0.02], [0.128, 1.56, 0.03]], [0.02, 0.034, 0.032, 0.022, 0.001]],
];
const WISPS: [points: Point[], side: number][] = [
  [[[0.004, 1.838, 0.098], [0.026, 1.79, 0.13], [0.044, 1.73, 0.134], [0.046, 1.68, 0.132]], -1],
  [[[0.002, 1.838, 0.098], [0.012, 1.79, 0.132], [0.022, 1.74, 0.136]], -1],
  [[[0.01, 1.838, 0.098], [0.046, 1.798, 0.126], [0.072, 1.75, 0.122], [0.082, 1.71, 0.116]], 1],
];

/** From the belt over the shoulders up into the head */
const TORSO = wrap([[0.985, 0.16, 0.122, 0.132], [1.06, 0.146, 0.123, 0.116], [1.16, 0.142, 0.132, 0.11], [1.27, 0.172, 0.14, 0.146], [1.36, 0.186, 0.142, 0.172], [1.43, 0.2, 0.12, 0.166], [1.482, 0.165, 0.088, 0.132], [1.518, 0.094, 0.066, 0.094], [1.56, 0.066, 0.057, 0.07], [1.64, 0.061, 0.055, 0.066], [1.7, 0.068, 0.06, 0.07]]);
/** The straps go over the shoulders. */
const STRAP: Place[] = [[0.62, 0.585], [0.95, 0.65], [Math.PI / 2, 0.69], [2.15, 0.655], [2.5, 0.6]];
/** The shirt lies on it and is cut out at the neck and at the arms. */
const TANK: Surface = (angle, along, lift = 0) => {
  const top = 6.4 - 0.8 * near(angle, 0, 0.46) - 2.6 * (near(angle, Math.PI / 2, 0.42) + near(angle, -Math.PI / 2, 0.42)) - 0.35 * near(angle, Math.PI, 0.5);
  return TORSO(angle, (along < 0.5 ? along * 6 : 3 + (along - 0.5) * 2 * (top - 3)) / 10, lift + 0.007);
};
const SEAT = wrap([[1.0, 0.17, 0.133, 0.143], [0.94, 0.186, 0.137, 0.156], [0.88, 0.186, 0.132, 0.152], [0.82, 0.158, 0.112, 0.128], [0.775, 0.06, 0.065, 0.075]]);
/** That of Ankka is narrow, as she wears belts around her thighs. */
const NARROW_SEAT = wrap([[1.0, 0.17, 0.133, 0.143], [0.96, 0.178, 0.132, 0.15], [0.92, 0.17, 0.112, 0.142], [0.88, 0.13, 0.09, 0.125], [0.84, 0.05, 0.06, 0.08]]);
/** Where the leg turns in the hip, so that no edge shows there */
const hip = (size: number) => ball(size, 3).translate(0.094, 0.925, 0.008);
const TROUSERS = aroundLeg([[0.112, 0.96], [0.132, 0.84], [0.128, 0.68], [0.112, 0.55]], (angle, along) => 0.03 * near(angle, Math.PI / 2, 0.7) * Math.sin(along * Math.PI));
const CALVES = aroundLeg([[0.116, 0.58], [0.114, 0.46], [0.102, 0.36], [0.094, 0.2]], (angle, along) => 0.05 * Math.max(0, Math.sin(along * 34 + Math.cos(angle) * 1.2)) * (along < 0.5 ? 1 : 0));
const CUFF = aroundLeg([[0.1, 0.1], [0.118, 0.17], [0.134, 0.27], [0.146, 0.31]]);
const GLOVE = aroundArm([[0.098, 0.475], [0.09, 0.5], [0.074, 0.6], [0.06, 0.7], [0.052, 0.76]]);
const RED = 0xb04a44;
const IVORY = 0xcfc0a0;

export const ARKK: Costume = {
  ...ASURA_SHAPE, without: /DEF-(?:head|neck|spine00[23]|shoulder|upper_arm|forearm)/,
  colors: { body: 0xcbbfbb, joints: 0xcbbfbb, armor: RED, cloth: 0x10131f, accent: 0x34120f, glow: 0x9fd8ff, shine: 1.3 },
  dyes: [[/hand|f_|thumb/, 0x0f0d13], [/foot|toe/, 0x18131a], [/thigh|shin|hips|pelvis|spine$/, 0x34120f], [/spine00[12]/, 0x10131f]],
  parts: [
    ...asuraHead({ skin: 0xd6ccc8, shade: 0x8a6a6a, lips: 0xb08478, irises: [0xd00a06, 0xd00a06], shine: 0.55, isSlit: false }), ...bareArms(0xcbbfbb, 0.94),
    own("neck", 0xcbbfbb, () => skin(TORSO, { first: 0.74, rows: 10 })), own("spine003", 0xcbbfbb, () => skin(TORSO, { first: 0.3, last: 0.86, columns: 56, rows: 22 })),
    own("head", 0xcfc4bf, () => ears([[0.105, 1.7, -0.01], [0.15, 1.725, -0.024], [0.196, 1.712, -0.03], [0.216, 1.668, -0.022], [0.206, 1.628, -0.008]], [0.05, 0.056, 0.046, 0.022, 0.002], false)),
    own("head", 0x9a8480, () => ears([[0.105, 1.7, -0.01], [0.15, 1.725, -0.024], [0.196, 1.712, -0.03], [0.216, 1.668, -0.022], [0.206, 1.628, -0.008]], [0.05, 0.056, 0.046, 0.022, 0.002], true)),
    own("head", 0x32100e, () => join(skin(HAIR, { columns: 110, rows: 20 }), ...both((side) => LOCKS.map(([points, radii]) => tube(points.map(([x, y, z]): Point => [x * side, y, z]), radii, 10))).flat())),
    /* lighter strands on top of it, and thin ones that fall over the face */
    own("head", 0x5a1c22, () => join(
      ...Array.from({ length: 15 }, (_, index) => { const angle = (index - 7) * 0.3; return line(HAIR, [[angle * 0.55, 0.03], [angle * 0.8, 0.28], [angle, 0.55]], [0.002, 0.0055, 0.001], 0.0005); }),
    )),
    own("head", 0x1a0808, () => join(...WISPS.map(([points, side]) => tube(points.map(([x, y, z]): Point => [x * side, y, z]), [0.0055, 0.006, 0.0045, 0.0005].slice(4 - points.length), 6)))),

    /* a black shirt without sleeves, dark blue at its edges */
    { bone: "spine003", finish: "cloth", build: () => join(skin(TANK, { columns: 84, rows: 18, first: 0.36 }), ...both((side) => ribbon(TORSO, STRAP.map(([angle, along]): Place => [side * angle, along]), 0.05, 0.0075, 0.001))) },
    { bone: "spine002", finish: "cloth", build: () => skin(TANK, { columns: 48, rows: 12, last: 0.5 }) },
    own("head", 0x120a0c, () => join(
      ...Array.from({ length: 16 }, (_, index) => { const angle = (index - 7.5) * 0.34; return line(HAIR, [[angle * 0.6, 0.05], [angle * 0.9, 0.35], [angle * 1.02, 0.72]], [0.0015, 0.0075, 0.001], 0.0002); }),
      ...both((side) => ([[[0.004, 1.815, 0.118], [0.03, 1.775, 0.146], [0.05, 1.722, 0.15]], [[0.006, 1.815, 0.118], [0.05, 1.785, 0.138], [0.08, 1.74, 0.13]]] as Point[][]).map((points) => tube(points.map(([x, y, z]): Point => [x * side, y, z]), [0.003, 0.0036, 0.0006], 5))).flat(),
    )),
    own("spine003", 0x232a4a, () => join(edge(TANK, 1, 0.0045, { steps: 84 }))),
    own("hips", 0x34120f, () => skin(SEAT, { columns: 40, rows: 12 })),
    { bone: "hips", finish: "armor", build: () => join(ribbon(SEAT, around(25, (angle): Place => [(angle * 25) / 24, 0.02]), 0.032, 0.004, 0.004), standing(plate([[-0.05, 0.012], [0.05, 0.012], [0, -0.05]], 0.008), SEAT, [0, 0.05], 0.008)) },
    { bone: "hips", finish: "cloth", build: () => standing(plate([[-0.028, 0.008], [0.028, 0.008], [0, -0.026]], 0.006), SEAT, [0, 0.05], 0.016) },
    ...owns("thigh", 0x34120f, () => join(skin(TROUSERS), hip(0.117))), ...owns("shin", 0x34120f, () => skin(CALVES, { rows: 34 })),
    ...owns("thigh", 0x54201c, () => join(line(TROUSERS, [[1.2, 0], [1.35, 0.5], [1.0, 1]], 0.0028), line(TROUSERS, [[0.1, 0.1], [0.05, 0.5], [0.1, 1]], 0.0022), line(TROUSERS, [[Math.PI, 0], [Math.PI, 1]], 0.0022))),
    ...owns("shin", 0x5e1a18, () => join(...[0.1, 0.17, 0.24].map((along) => line(CALVES, [[-1.3, along], [0, along + 0.07], [1.3, along]], [0.002, 0.005, 0.002], 0.003)))),

    /* the right glove is long and wide, both have plates of red metal and spikes of ivory */
    own("forearmR", 0x111017, () => mirror(skin(GLOVE))),
    own("forearmL", 0x111017, () => skin(GLOVE, { first: 0.62 })),
    own("forearmR", IVORY, () => mirror(join(edge(GLOVE, 0.01, 0.011, { steps: 16 }), ...both((side) => standing(cone(0.02, 0.085, 4).scale(1, 1, 0.5).rotateX(0.35), GLOVE, [-Math.PI / 2 + side * 0.5, 0.62], 0.02))))),
    own("forearmL", IVORY, () => join(...both((side) => standing(cone(0.018, 0.08, 4).scale(1, 1, 0.5).rotateX(0.35 * side).translate(0, side * 0.03, 0), GLOVE, [-Math.PI / 2, 0.74], 0.016)))),
    { bone: "forearmR", finish: "armor", build: () => mirror(join(
      edge(GLOVE, 0.62, 0.0095, { steps: 14 }), standing(box(0.03, 0.04, 0.018), GLOVE, [0, 0.62], 0.008),
      laid(frame([[0, 0.12], [0.05, 0.075], [0.03, 0.05], [0.05, 0.0], [0.03, -0.05], [0.045, -0.09], [0, -0.125], [-0.045, -0.09], [-0.03, -0.05], [-0.05, 0.0], [-0.03, 0.05], [-0.05, 0.075]], 0.011), GLOVE, [Math.PI / 2, 0.42], 0, 0.016),
      laid(plate([[0, 0.085], [0.038, 0.04], [0.042, 0], [0, -0.05], [-0.042, 0], [-0.038, 0.04]], 0.014), GLOVE, [Math.PI / 2, 0.42], 0, 0.016), standing(cone(0.026, 0.09, 4).translate(0, 0.045, 0), GLOVE, [Math.PI / 2, 0.06], 0.024), ...both((side) => laid(box(0.03, 0.018, 0.016), GLOVE, [Math.PI / 2 + side * 0.75, 0.16], 0, 0.012)),
    )) },
    { bone: "forearmL", finish: "armor", build: () => join(edge(GLOVE, 0.74, 0.009, { steps: 14 }), laid(frame([[0, 0.06], [0.036, 0.02], [0.026, -0.03], [0.034, -0.07], [-0.034, -0.07], [-0.026, -0.03], [-0.036, 0.02]], 0.009), GLOVE, [Math.PI / 2, 0.78], 0, 0.014), standing(cone(0.02, 0.07, 4).translate(0, 0.04, 0), GLOVE, [Math.PI / 2, 0.55], 0.018), standing(box(0.026, 0.034, 0.016), GLOVE, [0, 0.74], 0.008)) },
    { bone: "forearmR", finish: "glow", build: () => mirror(laid(plate([[0, 0.026], [0.02, 0], [0, -0.026], [-0.02, 0]], 0.008), GLOVE, [Math.PI / 2, 0.42], 0, 0.032)) },
    { bone: "forearmL", finish: "glow", build: () => laid(plate([[0, 0.02], [0.015, 0], [0, -0.02], [-0.015, 0]], 0.008), GLOVE, [Math.PI / 2, 0.76], 0, 0.018) },
    own("forearmL", 0x0f0d13, () => claw(0.05)), own("forearmR", 0x0f0d13, () => mirror(claw(0.05))),

    /* boots with a wide open cuff, a belt with holes and a large plate in front */
    ...owns("foot", 0x17121a, () => paw(0.052)), ...owns("foot", 0x2c2224, () => claws(0.052, 0.045)),
    ...owns("shin", 0x100e15, () => join(skin(CUFF, { columns: 9 }), skin(CUFF, { columns: 9, lift: -0.012 }))),
    ...owns("shin", 0x8a7458, () => edge(CUFF, 1, 0.0065, { steps: 9, lift: -0.006 })),
    ...owns("shin", RED, () => join(...[0.42, 0.76].map((along) => edge(CUFF, along, 0.0085, { steps: 12, lift: 0.004 })), ...around(6, (angle) => laid(plate([[-0.016, 0.034], [0.016, 0.034], [0.007, 0], [0.016, -0.034], [-0.016, -0.034], [-0.007, 0]], 0.008), CUFF, [angle + 0.5, 0.59], 0, 0.004)),
      standing(plate([[-0.075, -0.035], [0.075, -0.035], [0.012, 0.088], [-0.012, 0.088]], 0.018).rotateX(-0.12), CUFF, [0, 0.6], 0.024), standing(frame([[-0.088, -0.02], [0.088, -0.02], [0.088, -0.05], [-0.088, -0.05]], 0.0095), CUFF, [0, 0.52], 0.044))),
    ...owns("shin", 0x5e1c1c, () => standing(plate([[-0.048, -0.02], [0.048, -0.02], [0, 0.058]], 0.012).rotateX(-0.12), CUFF, [0, 0.6], 0.036)),
    ...owns("shin", 0xa8dcff, () => join(...([[-0.026, -0.006], [0.026, -0.006], [0, 0.026]] as const).map(([x, y]) => standing(box(0.013, 0.013, 0.008).rotateZ(Math.PI / 4).translate(x, y, 0).rotateX(-0.12), CUFF, [0, 0.6], 0.047))), 1.1),
  ],
};

/* ---------------------------------------------------------------- Ankka */

const NAVY = 0x16233c;
const PIPING = 0x2f4d78;
const BRONZE = 0x7a6146;
const LEATHER = 0x1b1512;
const AMBER = 0xffa216;

/** The face looks out of a pointed window. Below the chin the hood is open down to its clasps. */
const HOOD = shell([0, 1.688, -0.006], { side: 0.158, up: 0.176, down: 0.2, front: 0.146, back: 0.168 }, (angle) => { const low = Math.sin(angle / 2) ** 2; return 0.87 - 0.2 * near(angle, 0, 0.2) + 0.2 * (near(angle, 1.25, 0.6) + near(angle, -1.25, 0.6)) - 0.16 * low * low; },
  (angle, along) => 0.012 * Math.sin(along * 26) * near(angle, Math.PI, 1.5) * along + 0.04 * near(angle, 0, 0.14) * along);
const COLLAR = wrap([[1.665, 0.215, 0.2, 0.235], [1.59, 0.225, 0.19, 0.235], [1.52, 0.236, 0.18, 0.225], [1.465, 0.258, 0.19, 0.222], [1.425, 0.285, 0.21, 0.236]], { start: (angle) => -0.1 * near(angle, 0, 0.75), end: (angle) => -0.07 * near(angle, 0, 0.7) + 0.045 * (near(angle, 1.57, 0.7) + near(angle, -1.57, 0.7)) - 0.03 * near(angle, Math.PI, 0.8) });
const VEST = wrap([[1.0, 0.172, 0.13, 0.142], [1.08, 0.156, 0.131, 0.124], [1.17, 0.15, 0.136, 0.116], [1.28, 0.176, 0.143, 0.146], [1.38, 0.2, 0.138, 0.172], [1.47, 0.15, 0.1, 0.15]]);
const UPPER_SLEEVE = aroundArm([[0.078, 0.2], [0.082, 0.28], [0.076, 0.38], [0.074, 0.47]], (angle, along) => 0.02 * Math.sin(along * 26 + angle * 2));
const BRACER = aroundArm([[0.1, 0.475], [0.086, 0.53], [0.078, 0.6], [0.076, 0.67], [0.082, 0.71]]);
const LEG = aroundLeg([[0.112, 0.96], [0.126, 0.84], [0.116, 0.68], [0.1, 0.55]]);
const BELL = aroundLeg([[0.102, 0.58], [0.1, 0.44], [0.112, 0.3], [0.134, 0.18], [0.148, 0.12]], (angle, along) => 0.035 * along * Math.sin(angle * 5 + along * 7));

/** The sign that glows on her armor: four short broad arms */
const sign = (size: number, thickness = 0.01) => plate(Array.from({ length: 16 }, (_, index): [number, number] => { const angle = ((index + 0.5) / 16) * Math.PI * 2 + Math.PI / 4; const radius = [1, 1, 0.52, 0.52][Math.floor(index % 4)] * size; return [Math.cos(angle) * radius, Math.sin(angle) * radius]; }), thickness);
const stud = (size: number) => cone(size, size * 0.9, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2);
const KNEE: [number, number][] = [[0, 0.098], [0.022, 0.05], [0.07, 0.03], [0.042, -0.012], [0.05, -0.05], [0, -0.07], [-0.05, -0.05], [-0.042, -0.012], [-0.07, 0.03], [-0.022, 0.05]];

export const ANKKA: Costume = {
  ...ASURA_SHAPE, openHands: 0.12,
  colors: { body: 0xd8c9c0, joints: NAVY, armor: BRONZE, cloth: NAVY, accent: LEATHER, glow: AMBER, shine: 1.35 },
  dyes: [[/foot|toe/, 0x1c1815], [/f_|thumb/, 0xd8c9c0], [/neck/, 0xd8c9c0], [/./, NAVY]],
  parts: [
    ...asuraHead({ skin: 0xe0d0c6, shade: 0x8a6470, lips: 0xc08a88, irises: [0x2f78e0, 0xd05af0], shine: 0.55, isSlit: true }), throat(0xd8c9c0),
    own("head", 0xdccdc0, () => ears([[0.12, 1.735, -0.02], [0.172, 1.752, -0.03], [0.212, 1.7, -0.034], [0.216, 1.625, -0.02], [0.186, 1.548, 0.004]], [0.044, 0.056, 0.052, 0.034, 0.002], false)),
    own("head", 0xa88a80, () => ears([[0.12, 1.735, -0.02], [0.172, 1.752, -0.03], [0.212, 1.7, -0.034], [0.216, 1.625, -0.02], [0.186, 1.548, 0.004]], [0.044, 0.056, 0.052, 0.034, 0.002], true)),
    { bone: "head", finish: "armor", build: () => join(ball(0.009, 2).translate(0, 1.872, -0.012), rod(0.004, 0.012, 0.012, 10).translate(0, 1.863, -0.012), ...both((side) => rod(0.0065, 0.0065, 0.022, 8).rotateZ(Math.PI / 2 - side * 0.4).translate(side * 0.176, 1.6, 0.004)), box(0.012, 0.026, 0.01).translate(0.17, 1.578, 0.012)) },
    /* the hood, its seams, and what one sees of the inside */
    { bone: "head", finish: "cloth", build: () => skin(HOOD, { columns: 64, rows: 26 }) },
    own("head", 0x3c2826, () => skin(HOOD, { columns: 48, rows: 6, last: 0.3, lift: -0.008 })),
    own("head", PIPING, () => join(edge(HOOD, 0, 0.0062, { steps: 48 }), edge(HOOD, 0.045, 0.0026, { steps: 48, lift: 0.002 }), line(HOOD, [[0, 0.02], [0, 0.3], [0, 0.6], [0, 0.9]], 0.0032, 0.001), line(HOOD, [[Math.PI, 0.55], [Math.PI, 0.75], [Math.PI, 0.95]], 0.0032, 0.001))),
    { bone: "spine003", finish: "cloth", build: () => join(skin(COLLAR, { from: 0.42, to: Math.PI * 2 - 0.42, columns: 56, rows: 14 }), skin(VEST, { columns: 48, rows: 14, first: 0.45 })) },
    own("spine003", 0x4a322e, () => skin(COLLAR, { from: 0.42, to: Math.PI * 2 - 0.42, columns: 40, rows: 8, last: 0.6, lift: -0.01 })),
    own("spine003", PIPING, () => join(edge(COLLAR, 1, 0.007, { from: 0.42, to: Math.PI * 2 - 0.42, steps: 50 }), ...both((side) => line(COLLAR, [[side * 0.42, 0], [side * 0.4, 0.3], [side * 0.46, 0.6], [side * 0.42, 1]], [0.008, 0.009, 0.009, 0.007])), line(VEST, [[0, 0.72], [0, 0.95]], 0.003))),
    { bone: "spine003", finish: "cloth", build: () => join(...both((side) => plate([[0, 0], [side * 0.09, 0.028], [side * 0.075, 0.15], [side * 0.03, 0.17], [0, 0.12]], 0.012).rotateX(-0.12).translate(0, 1.39, 0.165))) },
    { bone: "spine003", finish: "armor", build: () => join(...[1.43, 1.475].flatMap((y) => [...both((side) => box(0.026, 0.012, 0.008).rotateZ(Math.PI / 4 * 0).translate(side * 0.018, y, 0.178 - (y - 1.43) * 0.3)), box(0.012, 0.012, 0.01).rotateZ(Math.PI / 4).translate(0, y, 0.182 - (y - 1.43) * 0.3)])) },

    /* crossed belts with studs, and two buckles on a wide girdle */
    { bone: "spine003", finish: "accent", build: () => join(...both((side) => [ribbon(VEST, [[side * 0.95, 0.5], [side * 0.5, 0.66], [side * 0.05, 0.84], [-side * 0.25, 0.92]], 0.05, 0.005, 0.003), ribbon(VEST, [[Math.PI + side * 0.95, 0.48], [Math.PI + side * 0.5, 0.64], [Math.PI, 0.82]], 0.052, 0.005, 0.003)]).flat()) },
    { bone: "spine003", finish: "armor", build: () => join(...both((side) => [
      ...[-0.028, 0.028].map((offset) => line(VEST, [[side * 0.95, 0.5 + offset], [side * 0.5, 0.66 + offset * 1.3], [side * 0.05, 0.84 + offset * 1.4]], 0.0032, 0.007)), ...[-0.028, 0.028].map((offset) => line(VEST, [[Math.PI + side * 0.95, 0.48 + offset], [Math.PI + side * 0.5, 0.64 + offset * 1.3], [Math.PI, 0.82 + offset]], 0.0032, 0.007)),
      ...([[0.78, 0.565], [0.58, 0.63], [0.36, 0.72]] as const).map(([angle, along]) => standing(stud(0.007), VEST, [side * angle, along], 0.01)), standing(frame([[-0.022, -0.022], [0.022, -0.022], [0.022, 0.022], [-0.022, 0.022]], 0.0055), VEST, [side * 0.98, 0.49], 0.01),
    ]).flat()) },
    { bone: "spine002", finish: "cloth", build: () => skin(VEST, { columns: 48, rows: 12, last: 0.55 }) },
    { bone: "spine002", finish: "accent", build: () => join(...[0.27, 0.41].map((along) => ribbon(VEST, [[-0.62, along], [0, along], [0.62, along]], 0.052, 0.006, 0.003))) },
    { bone: "spine002", finish: "armor", build: () => join(...[0.27, 0.41].flatMap((along) => [standing(frame([[-0.03, -0.024], [0.03, -0.024], [0.03, 0.024], [-0.03, 0.024]], 0.0052), VEST, [-0.06, along], 0.015), standing(box(0.034, 0.005, 0.005), VEST, [-0.02, along], 0.018), ...both((side) => line(VEST, [[-0.6, along + side * 0.05], [0, along + side * 0.05], [0.6, along + side * 0.05]], 0.0028, 0.007))]), ...both((side) => line(VEST, [[side * 0.6, 0.2], [side * 0.6, 0.48]], 0.004, 0.008))) },
    /* the pattern of thin lines in the cloth */
    own("spine002", 0x33496a, () => join(...[-1, -0.8, 0.8, 1, 1.25, -1.25, Math.PI - 0.5, Math.PI - 0.25, Math.PI, Math.PI + 0.25, Math.PI + 0.5].map((angle) => line(VEST, [[angle, 0.1], [angle, 0.5]], 0.0014, 0.0008, 3)))),
    ...owns("thigh", 0x33496a, () => join(...around(9, (angle) => line(LEG, [[angle, 0.02], [angle, 0.5], [angle, 0.98]], 0.0015, 0.0008, 3)))),

    /* two belts over each other, a round buckle with the sign, a bag */
    { bone: "hips", finish: "cloth", build: () => skin(NARROW_SEAT, { columns: 40, rows: 12 }) },
    { bone: "hips", finish: "accent", build: () => join(ribbon(VEST, around(25, (angle): Place => [(angle * 25) / 24, 0.02]), 0.062, 0.01, 0.004), ribbon(VEST, [[-2.6, 0.1], [-1.4, 0.16], [0, 0.12], [1.4, 0.06], [2.6, 0.12], [3.68, 0.1]], 0.046, 0.007, 0.003), tube([[0.19, 0.99, 0.09], [0.215, 0.95, 0.09], [0.21, 0.9, 0.085]], [0.03, 0.046, 0.034], 9)) },
    { bone: "hips", finish: "armor", build: () => join(...[-0.02, 0.062].map((along) => edge(VEST, along, 0.0055, { lift: 0.012, steps: 36 })), ...around(12, (angle) => standing(stud(0.013), VEST, [angle, 0.02], 0.016)), standing(rod(0.034, 0.038, 0.014, 6).rotateX(Math.PI / 2), VEST, [-0.62, 0.02], 0.018), standing(ring(0.036, 0.006), VEST, [-0.62, 0.02], 0.026), line(VEST, [[-1.4, 0.21], [0, 0.17], [1.4, 0.11]], 0.004, 0.009)) },
    { bone: "hips", finish: "glow", build: () => standing(sign(0.026), VEST, [-0.62, 0.02], 0.03) },

    /* the shoulder: engraved bronze, a row of pale plates like teeth, and vials of light */
    { bone: "upper_armL", finish: "armor", build: () => {
      const dome = aroundArm([[0.05, 0.17], [0.104, 0.18], [0.128, 0.225], [0.134, 0.28], [0.13, 0.31]]);
      const lower = aroundArm([[0.118, 0.32], [0.128, 0.36], [0.142, 0.4]]);
      return join(skin(dome, { from: -0.35, to: Math.PI + 0.35, columns: 28, rows: 12 }), skin(lower, { from: -0.2, to: Math.PI + 0.2, columns: 26, rows: 6 }), edge(dome, 1, 0.008, { from: -0.35, to: Math.PI + 0.35 }), edge(lower, 1, 0.009, { from: -0.2, to: Math.PI + 0.2 }), edge(dome, 0.3, 0.007, { from: -0.35, to: Math.PI + 0.35 }), ...[0.4, 1.1, 1.9, 2.7].flatMap((angle, index) => [laid(ring(0.018, 0.0032, Math.PI * 1.6).rotateZ(index), dome, [angle, 0.7], 0, 0.004), laid(ring(0.011, 0.0028, Math.PI * 1.5).rotateZ(index + 2), dome, [angle + 0.25, 0.86], 0, 0.004)]), ...[0.2, 0.8, 1.57, 2.3, 2.9].map((angle) => standing(ball(0.006, 1), lower, [angle, 0.7], 0.002)));
    } },
    own("upper_armL", 0xa8c4d0, () => { const teeth = aroundArm([[0.128, 0.305], [0.12, 0.33]]); return join(...Array.from({ length: 13 }, (_, index) => laid(box(0.02, 0.034, 0.012), teeth, [0.1 + (index / 12) * (Math.PI - 0.2), 0.5], 0, 0.002))); }),
    { bone: "upper_armL", finish: "glow", build: () => join(...[1.0, 1.75].map((angle) => rod(0.0165, 0.0165, 0.075, 12).translate(0, 0.05, 0).rotateZ(-0.5).rotateX(Math.PI / 2 - angle).translate(0.265, 1.435 + Math.sin(angle) * 0.126, -0.068 + Math.cos(angle) * 0.126))) },
    { bone: "upper_armL", finish: "accent", build: () => join(...[1.0, 1.75].flatMap((angle) => [0.012, 0.095].map((height) => rod(0.0205, 0.0205, 0.018, 12).translate(0, height, 0).rotateZ(-0.5).rotateX(Math.PI / 2 - angle).translate(0.265, 1.435 + Math.sin(angle) * 0.126, -0.068 + Math.cos(angle) * 0.126)))) },

    /* sleeves, and bracers that end in a spike */
    ...owns("upper_arm", NAVY, () => skin(UPPER_SLEEVE, { rows: 20 })), { bone: "upper_armR", finish: "accent", build: () => mirror(ribbon(UPPER_SLEEVE, around(13, (angle): Place => [(angle * 13) / 12, 0.68]), 0.036, 0.004, 0.003)) },
    { bone: "upper_armR", finish: "armor", build: () => mirror(join(...[0.61, 0.75].map((along) => edge(UPPER_SLEEVE, along, 0.004, { lift: 0.005 })))) },
    ...owns("forearm", LEATHER, () => skin(BRACER, { first: 0.2, last: 0.95 })), ...owns("forearm", NAVY, () => skin(aroundArm([[0.06, 0.69], [0.062, 0.76], [0.066, 0.82]]))),
    ...owns("forearm", BRONZE, () => join(
      skin(BRACER, { last: 0.24, rows: 5, lift: 0.004 }), edge(BRACER, 0, 0.007), edge(BRACER, 0.24, 0.006, { lift: 0.004 }), ribbon(BRACER, around(13, (angle): Place => [(angle * 13) / 12, 0.96]), 0.032, 0.006, 0.009),
      ...[Math.PI / 2, Math.PI / 2 + 0.6, Math.PI / 2 - 0.6].map((angle, index) => standing(tube([[0, -0.02, 0], [0, 0.03, 0.012], [0, index ? 0.055 : 0.1, index ? 0.02 : 0.03]], [0.024, 0.018, 0.002], 6), BRACER, [angle, 0.05], 0.008)),
      standing(ring(0.041, 0.0085).scale(0.82, 1.12, 1), BRACER, [Math.PI / 2, 0.52], 0.012), ...[0.35, 0.8].flatMap((along) => [0.3, 2.8].map((angle) => standing(ball(0.006, 1), BRACER, [angle, along], 0.002))),
    )),
    ...owns("forearm", AMBER, () => standing(sign(0.03).scale(0.86, 1.15, 1), BRACER, [Math.PI / 2, 0.52], 0.014), 1.35),
    ...owns("foot", 0x1c1815, () => paw(0.05)), ...owns("foot", 0xe6ddd4, () => claws(0.05, 0.06)),

    /* belts around the thighs, knees with the sign, wide trousers */
    ...owns("thigh", NAVY, () => join(skin(LEG), hip(0.117))), ...owns("shin", NAVY, () => skin(BELL, { rows: 18, columns: 48 })),
    ...owns("thigh", LEATHER, () => ribbon(LEG, [[-2.9, 0.42], [-1.6, 0.42], [-0.2, 0.42], [0.9, 0.26], [1.6, 0.14], [2.4, 0.26], [3.4, 0.42]], 0.04, 0.005, 0.003)),
    ...owns("thigh", BRONZE, () => join(...[-0.055, 0.055].map((offset) => line(LEG, [[-2.9, 0.42 + offset], [-1.6, 0.42 + offset], [-0.2, 0.42 + offset], [0.9, 0.26 + offset], [1.6, 0.14 + offset], [2.4, 0.26 + offset], [3.4, 0.42 + offset]], 0.0036, 0.007)), standing(plate([[0, 0.04], [0.026, 0.01], [0.016, -0.03], [-0.016, -0.03], [-0.026, 0.01]], 0.01), LEG, [1.57, 0.14], 0.012))),
    ...owns("shin", 0x5a4632, () => ribbon(BELL, around(13, (angle): Place => [(angle * 13) / 12, 0.12]), 0.036, 0.005, 0.004)),
    ...owns("shin", BRONZE, () => join(standing(plate(KNEE, 0.014), BELL, [0, 0.14], 0.018), standing(frame(KNEE, 0.0075), BELL, [0, 0.14], 0.028))),
    ...owns("shin", AMBER, () => standing(sign(0.034), BELL, [0, 0.15], 0.032), 1.35),
    ...owns("shin", PIPING, () => join(edge(BELL, 1, 0.0045), line(BELL, [[1.57, 0.3], [1.5, 0.65], [1.57, 1]], 0.003), ...[0.45, 0.58].map((along) => line(BELL, [[0.9, along], [1.5, along + 0.02], [2.1, along]], 0.0035)))),
  ],
};
