/* Sabetha, after docs/bosses/real_pics/Sabetha.png: long black waves, a red top above a corset with straps and buckles, a black plate with golden edges on her
 * right shoulder, strapped sleeves and pointed bracers, a red ball on a chain, boots up to over the knees, and a long leather coat that is open at the front. */
import type { BufferGeometry } from "three";
import { FLAME_WALL } from "../../../encounters/spirit-vale.ts";
import { arm, cloth, flipped, hand, leg, ofArm, ofBone, ofLeg, ofSkirt, ofTorso, onArm, onTorso, pinned, shoe, torso, WOMAN, type Point, type Skin, type Weigh } from "../../figure/anatomy.ts";
import { fabric, folded, leather, merged, metal, metalwork, solid, strap, twice } from "../../figure/garments.ts";
import { ball, box, join, plate, ring, rod, tube } from "../../figure/geometry.ts";
import { blend, bump, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import type { Costume, Move } from "../look.ts";
import { both } from "../sculpture.ts";
import { chain } from "./bones.ts";
import { SABETHA_HEAD } from "./sabetha-head.ts";

const [SKIN, FLAME, BROWN, TAN, BLACK, MAUVE, COAT, OLIVE, WINE, GOLD, STEEL] = [0xcd9676, 0x761905, 0x3c281c, 0x6a4629, 0x15130f, 0x6a545a, 0x672f20, 0x3b3120, 0x4a0e14, 0xb98a48, 0x7c8086].map(rgb);
const [GOLDEN, SILVER, CRIMSON] = [0xba8b45, 0xaab0b6, 0x7a0a20];
const around = (u: number) => (u - 0.5) * Math.PI * 2;
const dim = (texel: Texel, light: number, more = 0): Texel => ({ ...texel, color: lit(texel.color, light), height: (texel.height ?? 0) + more });
/** A golden rim along the edge of a plate, and a dark line beside it */
const rimmed = (texel: Texel, u: number, v: number, away: number, wide: number, color: Rgb = GOLD): Texel => (away < wide ? metal(color, u, v, 0.55 + 0.45 * Math.sin((away / wide) * Math.PI)) : dim(texel, 1 - 0.55 * smooth(wide * 1.6, wide, away)));
/** Stitches along a line */
const stitches = (away: number, along: number, size = 0.0014) => line(away, size) * smooth(-0.2, 0.2, Math.sin(along * 620));

/** Something that looks to the front is put on her body, and looks away from it */
const put = (geometry: BufferGeometry, angle: number, y: number, lift: number, tilt = 0) => { const [x, up, z] = onTorso(WOMAN, angle, y, lift); return geometry.rotateX(tilt).rotateY(angle * 0.92).translate(x, up, z); };
const frame = (width: number, height: number, thick: number) => join(
  ...both((side) => tube([[side * width / 2, -height / 2, 0], [side * width / 2, height / 2, 0]], [thick, thick], 6)), ...both((side) => tube([[-width / 2, side * height / 2, 0], [width / 2, side * height / 2, 0]], [thick, thick], 6)),
);
const diamond = (size: number, thick = 0.006) => plate([[0, size], [size, 0], [0, -size], [-size, 0]], thick, 0.004);

/* ---- the upper body ---- */

const [LOW, HIGH] = [1.0, 1.66];
/** The corset is pointed below, and follows her chest above. */
const CORSET_TOP = (side: number) => 1.292 + 0.02 * bump(side - 0.55, 0, 0.4, 1) + 0.01 * smooth(1.2, 2.2, side);
const STRAPS = [1.255, 1.192, 1.13];
const clothing = once(() => painting(704, 640, (u, v) => {
  const [angle, y] = [around(u), mix(LOW, HIGH, v)];
  const side = Math.abs(angle);
  const neck = 1.492;
  if (y > neck) return { color: blend(SKIN, rgb(0x7a4030), 0.45 * smooth(neck + 0.022, neck, y) + 0.2 * smooth(1.55, 1.6, y)), rough: 0.55 };
  if (y > 1.425) {
    /* a collar of red leather with sewn plates */
    const seams = Math.min(Math.abs(Math.sin(angle * 3.2 + (y - 1.43) * 14)) * 0.1, Math.abs(y - 1.46 - 0.008 * Math.cos(angle * 6)));
    const base = leather(blend(rgb(0x4e1414), rgb(0x6e2a24), smooth(1.44, 1.47, y) * smooth(1.2, 0.5, side)), u, v, { worn: 0.5 });
    return dim(base, 1 - 0.5 * line(seams, 0.0025) - 0.4 * smooth(neck - 0.012, neck, y), -0.3 * line(seams, 0.0025));
  }
  if (y > 1.398) {
    const base = leather(BLACK, u, v);
    const edge = Math.min(y - 1.398, 1.425 - y);
    return edge < 0.004 ? dim(leather(TAN, u, v), 1.1, 0.5) : dim(base, 1, 0.3);
  }
  const top = CORSET_TOP(side);
  if (y > top) {
    /* the red top, gathered in the middle */
    const gathered = Math.sin(angle * 34 + Math.sign(angle) * (y - 1.35) * 26 * smooth(0.6, 0, side)) * 0.5 + 0.5;
    const light = 0.62 + 0.55 * bump(side - 0.5, y - 1.352, 0.42, 0.042) - 0.35 * bump(angle, y - 1.33, 0.07, 0.06) - 0.4 * smooth(top + 0.018, top, y);
    const base = fabric(side > 1.7 ? rgb(0x4a0c0c) : FLAME, u, v, { worn: 0.2 });
    return dim(folded(base, gathered, 0.55), light, 0);
  }
  /* the corset: plates of leather with seams, darker below her chest */
  const low = 1.075 - 0.03 * smooth(0.5, 0, side);
  if (y < low) return leather(rgb(0x2a1c14), u, v);
  const seam = Math.min(...[0.3, 0.95, 1.55, 2.25].map((at) => Math.abs(side - at - 0.06 * Math.sin((y - 1.1) * 16)) * 0.12));
  const scallop = Math.abs(((y - 1.16) % 0.0625) - 0.031) * 0.7 + 0.004 - Math.abs(side - 0.16) * 0.09;
  const base = leather(blend(BROWN, TAN, 0.35 * smooth(1.6, 0.4, side)), u, v, { worn: 0.6 });
  if (side > Math.PI - 0.26) {
    /* the lacing at her back */
    const [across, up] = [(side - Math.PI) * Math.sign(angle) * 0.4 + 0.5, ((y - 1.05) / 0.045) % 1];
    const lace = Math.min(Math.abs(across - 0.5 - (up - 0.5) * 0.18), Math.abs(across - 0.5 + (up - 0.5) * 0.18));
    return line(lace, 0.011) > 0.4 ? dim(leather(TAN, u, v), 0.9, 0.6) : dim(leather(BLACK, u, v), 0.9, 0);
  }
  const edge = Math.min(top - y, y - low);
  if (edge < 0.006) return dim(leather(TAN, u, v), 0.95, 0.5);
  return dim(base, (1 - 0.6 * line(seam, 0.0022)) * (0.72 + 0.28 * smooth(0, 0.03, edge)) * (1 - 0.4 * line(scallop, 0.0015)), 0.25 - 0.4 * line(seam, 0.0022) + 0.3 * stitches(seam - 0.0055, y));
}, 8));
const lifted = (angle: number, y: number) => {
  const side = Math.abs(angle);
  if (y > 1.38) return 0.0095 * smooth(1.5, 1.485, y) + 0.003 * smooth(1.39, 1.4, y) * smooth(1.432, 1.42, y);
  const top = CORSET_TOP(side);
  return mix(0.012, 0.005 + 0.0022 * Math.sin(angle * 34) * smooth(1.39, 1.37, y), smooth(top - 0.004, top + 0.006, y));
};
const strapPicture = once(() => painting(1024, 64, (u, v) => {
  const base = leather(rgb(0x1a1613), u * 6, v);
  const hole = Math.hypot(((u * 46) % 1) - 0.5, (v - 0.5) * 1.6);
  const edge = Math.min(v, 1 - v);
  return dim(base, hole < 0.16 ? 0.35 : 1 + 0.7 * line(edge - 0.1, 0.07), (hole < 0.16 ? -0.4 : 0) + 0.3 * line(edge - 0.1, 0.07));
}, 5));
const beltPicture = once(() => painting(1024, 64, (u, v) => { const edge = Math.min(v, 1 - v); return dim(leather(TAN, u * 6, v, { worn: 0.5 }), 1 - 0.5 * smooth(0.12, 0, edge) - 0.4 * line(edge - 0.2, 0.03), -0.3 * line(edge - 0.2, 0.03) + 0.4 * stitches((edge - 0.26) * 0.04, u)); }, 5));

/** A plate of black leather with a golden rim, in pictures whose edges are those of the shape */
const plated = (color: Rgb, rim: number, studs = false) => once(() => painting(256, 256, (u, v) => {
  const away = Math.min(u, 1 - u, v, 1 - v);
  const stud = studs && Math.hypot(((u * 7) % 1) - 0.5, (Math.min(v, 1 - v) - rim * 2.1) * 9) < 0.22;
  const base = leather(color, u, v, { worn: 0.7 });
  return stud ? metal(GOLD, u, v, 0.95) : rimmed(dim(base, 0.75 + 0.5 * smooth(0, 0.4, away)), u, v, away, rim);
}, 7));
/** A shell around the outer side of the left arm, which ends in a point */
const shell = (from: number, long: number, point: number, spread: number, lift: (part: number) => number, weigh: Weigh = pinned(ofArm, [0.3, 1.44, 0])) => cloth(32, 26, (u, v) => {
  const across = u * 2 - 1;
  const angle = across * spread;
  return onArm(WOMAN, angle, from + v * (long - point * Math.abs(across) ** 1.4), lift(v) + 0.006 * Math.cos(angle));
}, weigh);
/** The plates that hang from her right shoulder in front of her and behind. Its uv goes from one side to the other and upwards. */
const hanging = (angle: number, turn: number) => cloth(20, 24, (u, v) => {
  const wide = curve([[0, 0.012], [0.1, 0.032], [0.3, 0.046], [0.5, 0.04], [0.8, 0.054], [0.94, 0.05], [1, 0.032]])(v);
  const side = u * 2 - 1;
  const [x, , z] = onTorso(WOMAN, angle, 1.43, 0.026);
  const [across, out] = [side * wide, 0.012 * (1 - side ** 2) + 0.012 * Math.sin(v * Math.PI)];
  return [x + Math.cos(turn) * across + Math.sin(turn) * out, 1.352 + v * 0.155, z - Math.sin(turn) * across + Math.cos(turn) * out - 0.02 * v ** 3 * Math.sign(z)];
}, pinned(ofTorso, onTorso(WOMAN, angle, 1.43)));

const upperBody: Skin[] = [
  { build: () => torso(WOMAN, { from: LOW, to: HIGH, columns: 144, rows: 110, lift: lifted }), material: paintedWith(clothing) },
  { build: () => merged(STRAPS.map((y) => torso(WOMAN, { from: y - 0.0125, to: y + 0.0125, columns: 72, rows: 4, lift: 0.0165 }))), material: paintedWith(strapPicture) },
  /* a belt from the shoulder plate across her back, and two that cross on her hips */
  {
    build: () => merged([
      strap(WOMAN, { path: [[-2.3, 1.45], [-2.8, 1.41], [-3.4, 1.35], [-4.1, 1.3], [-4.6, 1.29]], width: 0.026, lift: 0.015 }),
      ...[[0.028, 0.02, 0.7], [-0.03, 0.027, 0.2]].map(([tilt, lift, phase]) => cloth(80, 5, (u, v) => { const angle = around(u); return onTorso(WOMAN, angle, 1.028 + tilt * Math.sin(angle + phase) + (v - 0.5) * 0.038, lift + 0.003 * Math.sin(v * Math.PI)); }, ofTorso, true)),
    ]),
    material: paintedWith(beltPicture),
  },
  metalwork(() => [
    solid([
      ...STRAPS.flatMap((y): [BufferGeometry, number, number?][] => [
        [put(diamond(0.019), 0, y, 0.024), GOLDEN], [put(diamond(0.011, 0.012), 0, y, 0.026), 0xe2c07a], ...both((side): [BufferGeometry, number] => [put(ball(0.0035, 2), side * 0.21, y - 0.031, 0.015), GOLDEN]),
        [put(frame(0.026, 0.034, 0.0032), 0.62, y, 0.021), GOLDEN], [put(rod(0.0022, 0.0022, 0.03, 6).rotateZ(Math.PI / 2), 0.66, y, 0.024), GOLDEN], [put(frame(0.02, 0.032, 0.0028), -0.68, y, 0.021), 0x8a6a38],
      ]),
      ...[-0.36, -0.12, 0.12, 0.36].map((angle): [BufferGeometry, number] => [put(ball(0.0045, 2), angle, 1.44, 0.012), 0xe0c080]),
      [put(frame(0.026, 0.03, 0.0035).rotateZ(0.3), 0.82, 1.405, 0.02), GOLDEN], [put(plate([[-0.02, 0.012], [0.02, 0.012], [0.02, -0.02], [0, -0.034], [-0.02, -0.02]], 0.004), 0.8, 1.38, 0.014), 0x5a3a22],
    ], ofTorso),
    /* the brooch at her neck: a dark stone in a frame, and curls above it */
    solid([
      [put(ball(0.02, 3).scale(1.15, 0.62, 0.45), 0, 1.485, 0.013), 0x191211], [put(ring(0.024, 0.0045).scale(1.3, 0.78, 1), 0, 1.485, 0.014), GOLDEN], ...both((side): [BufferGeometry, number] => [put(diamond(0.008), side * 0.45, 1.485, 0.016), GOLDEN]),
      ...both((side): [BufferGeometry, number] => [put(tube([[side * 0.003, 0.018, 0], [side * 0.014, 0.034, -0.004], [side * 0.026, 0.024, -0.008], [side * 0.034, 0.036, -0.014], [side * 0.043, 0.028, -0.022]], [0.0035, 0.0045, 0.0045, 0.004, 0.001], 6), 0, 1.485, 0.012), GOLDEN]),
    ], pinned(ofTorso, onTorso(WOMAN, 0, 1.485))),
  ]),
  /* her shoulders: a cap of red leather on the left one, black and gold in two layers on the right one */
  { build: () => shell(0.165, 0.112, 0.012, 1.75, curve([[0, 0.004], [0.4, 0.016], [1, 0.02]])), material: paintedWith(once(() => painting(256, 256, (u, v) => { const stud = Math.hypot(((u * 9) % 1) - 0.5, (v - 0.9) * 6) < 0.22; return stud ? metal(GOLD, u, v, 0.9) : dim(leather(rgb(0x4e1a18), u, v, { worn: 0.6 }), 1 - 0.5 * line(v - 0.8, 0.02) - 0.3 * smooth(0.95, 1, v), -0.3 * line(v - 0.8, 0.02)); }, 6))) },
  {
    build: () => merged([flipped(shell(0.16, 0.13, 0.035, 1.8, curve([[0, 0.012], [0.3, 0.032], [1, 0.044]]))), flipped(shell(0.23, 0.17, 0.085, 1.45, curve([[0, 0.02], [0.4, 0.032], [1, 0.034]]))), hanging(-0.82, -0.35), hanging(-2.45, Math.PI + 0.45)]),
    material: paintedWith(plated(rgb(0x1d1b1c), 0.055)),
  },
  metalwork(() => [flipped(solid([0, 0.045, 0.09].map((x, index): [BufferGeometry, number] => [plate([[-0.012, 0.02], [0.012, 0.02], [0.012, -0.012], [0, -0.026], [-0.012, -0.012]], 0.005).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0.215, 1.531 - index * 0.004, -0.11 + x), 0x6a4a2c]), pinned(ofArm, [0.3, 1.44, 0])))], 0.6, 0.1),
];

/* ---- the arms ---- */

const [SLEEVE_FROM, SLEEVE_TO] = [0.2, 0.752];
const SLEEVE = curve([[0.2, 0], [0.29, 0], [0.294, 0.009], [0.304, 0.009], [0.308, 0.006], [0.428, 0.006], [0.432, 0.01], [0.44, 0.01], [0.445, 0.003], [0.515, 0.004], [0.52, 0.013], [0.545, 0.014], [0.552, 0.006], [0.7, 0.007], [0.708, 0.014], [0.728, 0.015], [0.735, 0.008], [0.752, 0.004]]);
const sleeves = once(() => painting(384, 768, (u, v) => {
  const x = mix(SLEEVE_FROM, SLEEVE_TO, v);
  if (x < 0.29) return { color: blend(SKIN, rgb(0x8a4a38), 0.3 * smooth(0.27, 0.29, x)), height: spots(u, v, 90) * 0.02, rough: 0.55 };
  if (x < 0.306 || (x > 0.43 && x < 0.442) || (x > 0.706 && x < 0.73)) return metal(GOLD, u, v, 0.6 + 0.4 * Math.sin(x * 900) ** 2);
  if (x < 0.43) {
    /* tan leather with three black straps */
    const [at, on] = [(x - 0.306) / 0.0413, ((x - 0.306) / 0.0413) % 1];
    const isStrap = on > 0.3 && on < 0.78;
    const stud = Math.hypot((((u * 6 + Math.floor(at) * 0.5) % 1) - 0.5) * 1.3, (on - 0.54) * 1.2) < 0.14;
    if (isStrap && stud) return metal(GOLD, u, v, 1);
    return isStrap ? dim(leather(BLACK, u, v), 1.1, 0.5) : dim(leather(TAN, u, v, { worn: 0.5 }), 1 - 0.45 * smooth(0.12, 0, Math.min(Math.abs(on - 0.3), Math.abs(on - 0.78))), 0);
  }
  if (x > 0.518 && x < 0.55) return folded(fabric(WINE, u, v, { worn: 0.4 }), Math.sin(u * 60 + Math.sin(x * 400)) * 0.5 + 0.5, 0.5);
  if (x > 0.73) return leather(rgb(0x4a2f1f), u, v);
  return folded(fabric(rgb(0x1b1817), u, v), Math.sin(x * 260 + Math.sin(u * 12) * 2) * 0.5 + 0.5, 0.5);
}, 7));
const glove = once(() => painting(256, 256, (u, v) => { const seam = line(Math.abs(u - 0.5) - 0.2, 0.012); return dim(leather(rgb(0x553421), u, v, { worn: 0.5 }), 1 - seam * 0.45, -seam * 0.3); }, 4));
/** The plates of a bracer. They are pointed towards the elbow, where they stand away from the arm. */
const bracer = (point: number, start: number, end: number, spread: number, lift: number) => cloth(36, 22, (u, v) => {
  const across = u * 2 - 1;
  return onArm(WOMAN, across * spread, mix(start - point * (1 - Math.min(1, Math.abs(across) * 1.15)) ** 0.8 + 0.012 * Math.sin(Math.abs(across) * 9), end, v), lift + 0.02 * (1 - v) ** 2);
}, pinned(ofArm, [0.64, 1.44, 0]));
const arms: Skin[] = [
  { build: () => merged(twice([arm(WOMAN, { from: SLEEVE_FROM, to: SLEEVE_TO, columns: 40, rows: 100, lift: (_, x) => SLEEVE(x) })])), material: paintedWith(sleeves) },
  { build: () => merged(twice(hand(WOMAN, 0.0016))), material: paintedWith(glove) },
  { build: () => merged(twice([bracer(0.05, 0.585, 0.71, 2.4, 0.012), bracer(0.06, 0.6, 0.665, 1.25, 0.02), bracer(0.055, 0.635, 0.7, 0.95, 0.024)])), material: paintedWith(plated(rgb(0x1f1d1e), 0.06, true)) },
];

/* ---- the lower body ---- */

const onHips = (angle: number, y: number, lift: number, flare: number): Point => { const [x, , z] = onTorso(WOMAN, angle, Math.max(y, 0.93), lift + Math.max(0, 0.93 - y) * flare); return [x, y, z]; };
const skirt = once(() => painting(1024, 192, (u, v) => {
  if (v < 0.13) { const lace = Math.abs(Math.sin(u * 260)) * Math.abs(Math.sin((v / 0.13) * Math.PI)); return { color: lit(rgb(0x8a8480), 0.35 + 0.75 * lace), height: lace * 0.6, rough: 0.7 }; }
  return dim(folded(fabric(rgb(0x550a0d), u * 5, v, { worn: 0.25 }), Math.sin(u * Math.PI * 2 * 26) * 0.5 + 0.5, 0.75), 0.75 + 0.35 * (1 - v));
}, 6));

/** One half of the coat, from its edge at the front to the slit at the back */
const RADIUS = curve([[0.14, 0.352], [0.5, 0.272], [0.9, 0.206], [1.0, 0.183], [1.08, 0.158], [1.125, 0.142]]);
const FRONT = curve([[0.14, 0.62], [0.5, 0.78], [0.9, 0.98], [1.125, 0.86]]);
const BACK = curve([[0.14, 0.12], [0.5, 0.075], [0.8, 0.012], [0.83, 0.0], [1.125, 0]]);
const [HEM, WAIST] = [0.14, 1.125];
const coatLength = (y: number) => (Math.PI - BACK(y) - FRONT(y)) * RADIUS(y) * 0.88;
const coatFold = (u: number, y: number) => Math.sin(u * 15 + 0.6) * 0.012 * smooth(0.95, 0.2, y);
const coat = () => cloth(72, 60, (u, v) => {
  const y = mix(HEM, WAIST, v) + 0.012 * Math.sin(u * 9) * (1 - v) ** 3;
  const angle = mix(FRONT(y), Math.PI - BACK(y), u);
  const radius = RADIUS(y) + coatFold(u, y) + 0.004 * Number(v > 0.97);
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius * 0.78 - 0.006 - 0.02 * (1 - v)];
}, ofSkirt(0.8));
const coatPicture = once(() => painting(640, 896, (u, v) => {
  const y = mix(HEM, WAIST, v);
  const [length, up] = [coatLength(y), y - HEM];
  const [front, back] = [u * length, (1 - u) * length];
  const mauve = () => leather(MAUVE, u * 2, v * 2, { worn: 0.6 });
  const waist = WAIST - y;
  if (waist < 0.032) return dim(mauve(), 1 - 0.5 * smooth(0.006, 0, 0.032 - waist), 0.6);
  /* the hem: mauve, olive with stitches, and mauve again */
  const border = Math.min(front, back, up);
  if (border < 0.021) return dim(mauve(), 1.05 - 0.45 * smooth(0.005, 0, 0.021 - border), 0.6);
  if (up < 0.06) return dim(leather(OLIVE, u * 2, v * 2), 1 - 0.4 * smooth(0.028, 0.021, up) + 0.9 * (stitches(up - 0.028, front) + stitches(up - 0.054, front)), 0.2);
  if (up < 0.073) return dim(mauve(), 1, 0.55);
  if (front < 0.068) {
    /* a black strip with silver rivets between two seams */
    const at = ((y - 0.2) / 0.046) % 1;
    const rivet = Math.hypot((front - 0.0445) / 0.0062, ((at - 0.5) * 0.046) / 0.0118);
    if (rivet < 1 && y < 1.06 && y > 0.23) return metal(rgb(0xb4b4b8), u, v, 0.45 + 0.55 * Math.sqrt(1 - rivet ** 2));
    return dim(leather(BLACK, u * 2, v * 2), (1 - 0.5 * smooth(1.6, 1, rivet)) * (1 + 2.4 * (stitches(front - 0.0285, y) + stitches(front - 0.0605, y))), 0);
  }
  if (front < 0.082) return dim(mauve(), 1, 0.55);
  const seam = Math.abs(u - 0.6) * length;
  if (seam < 0.0085) return dim(mauve(), 1, 0.5);
  const fold = coatFold(u, y) / 0.024 + 0.5;
  const shade = Math.min(front - 0.082, back - 0.021, seam - 0.0085, up - 0.073);
  const base = leather(blend(COAT, rgb(0x33170f), limit(0.6 * smooth(0.75, 1.08, y) + 0.25 * spots(u, v, 6, 5))), u * 2, v * 2, { worn: 0.24 });
  return dim(base, (0.72 + 0.5 * fold) * (0.6 + 0.4 * smooth(0, 0.016, shade)), fold * 0.2);
}, 9));

/** Red and brown leather in frames of dark steel. The panels have a height for their middle, half their height and a color. */
const PANELS: [y: number, size: number, color: Rgb][] = [[0.71, 0.052, rgb(0x6a1206)], [0.6, 0.062, rgb(0x7c1a06)], [0.475, 0.056, rgb(0x55200f)], [0.365, 0.05, rgb(0x4a281a)], [0.265, 0.046, rgb(0x4a1e12)]];
const [BOOT_LOW, BOOT_HIGH] = [0.16, 0.768];
const inPanel = (angle: number, y: number) => {
  const nearest = PANELS.reduce((best, panel) => (Math.abs(panel[0] - y) / panel[1] < Math.abs(best[0] - y) / best[1] ? panel : best));
  const middle = Math.abs(angle) < Math.PI / 2 ? angle : Math.PI - Math.abs(angle);
  return { inside: 1 - ((Math.abs(y - nearest[0]) / nearest[1]) ** 1.5 + (Math.abs(middle) / 1.36) ** 1.5), color: nearest[2] };
};
const boots = once(() => painting(384, 768, (u, v) => {
  const [angle, y] = [around(u), mix(BOOT_LOW, BOOT_HIGH, v)];
  if (y > BOOT_HIGH - 0.022) return metal(rgb(0x8e9094), u, v, 0.55 + 0.4 * Math.sin(((BOOT_HIGH - y) / 0.022) * Math.PI));
  const { inside, color } = inPanel(angle, y);
  if (inside > 0.26) return dim(folded(leather(color, u, v, { worn: 0.4 }), Math.sin(angle * 9 + y * 60) * 0.5 + 0.5, 0.2), 0.55 + 0.6 * smooth(0.26, 0.75, inside), 0.35 * inside);
  if (inside > -0.42) {
    const rivet = Math.hypot((((angle + 9) * 1.6) % 1) - 0.5, (inside + 0.08) * 2.4) < 0.17;
    return rivet ? metal(rgb(0xa0825a), u, v, 1) : metal(STEEL, u, v, 0.35 + 0.35 * smooth(-0.42, -0.3, inside) + 0.3 * line(inside - 0.2, 0.05) + 0.2 * line(inside + 0.34, 0.05), { tarnish: 0.6 });
  }
  return metal(rgb(0x2c2c30), u, v, 0.55, { tarnish: 0.7, shine: 0.4 });
}, 9));
const shoes = once(() => painting(256, 256, (u, v) => { const crease = Math.sin(v * 70 + Math.sin(u * 20)) * bump(0, v - 0.52, 1, 0.12) * 0.5; return dim(leather(rgb(0x1b1a1c), u, v, { worn: 0.8 }), 1 - 0.35 * crease, crease * 0.3); }, 5));

/** A bag of leather with a flap. Its uv goes around it and upwards. */
function bag(side: 1 | -1): BufferGeometry[] {
  const place = (x: number, y: number, z: number): Point => { const lean = side * 0.1; return [side * 0.224 + z * side + (y + 0.02) * -lean, 0.915 + y, -x * side - 0.012]; };
  const hull = (wide: number, high: number, deep: number, middle: number, out: number) => cloth(40, 24, (u, v) => {
    const [angle, up] = [around(u), (v - 0.5) * Math.PI];
    const round = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;
    const flat = Math.abs(Math.cos(up)) ** 0.24;
    return place(round(Math.sin(angle), 0.34) * wide * flat, middle + round(Math.sin(up), 0.34) * high, out + round(Math.cos(angle), 0.4) * deep * flat);
  }, pinned(ofSkirt(0.45), [side * 0.17, 0.9, 0]), true);
  return [hull(0.066, 0.092, 0.031, 0, 0.012), hull(0.069, 0.052, 0.034, 0.044, 0.014)];
}
const bags = once(() => painting(384, 256, (u, v) => { const front = Math.min(Math.abs(u - 0.5) * 4, 1); const rim = Math.min(Math.abs(front - 0.52) * 0.14, Math.abs(v - 0.1) * 0.2, Math.abs(v - 0.9) * 0.2); return dim(leather(rgb(0x47291b), u * 2, v, { worn: 0.65 }), 1 - 0.45 * line(rim, 0.004), 0.4 * stitches(rim - 0.008, u * 0.5 + v * 0.3) - 0.3 * line(rim, 0.004)); }, 6));

/** The red ball in its golden sickle, and the chains that hold it */
function pendulum(): [BufferGeometry, number][] {
  const links = (points: Point[], count: number) => chain(points, [1, 1], count, (_, length, index) => ring(length * 0.6, 0.0046).scale(0.74, 1, 1).rotateY(index % 2 ? 1.25 : 0.2)).map((link): [BufferGeometry, number] => [link, SILVER]);
  const [x, y, z] = [0.052, 0.905, 0.182];
  return [
    [ball(0.036, 4).translate(x, y, z), CRIMSON], [ring(0.043, 0.007, Math.PI * 1.3).scale(1, 1, 1.4).rotateZ(Math.PI * 0.9).translate(x, y, z + 0.004), GOLDEN], [rod(0.007, 0.011, 0.024, 10).translate(x + 0.004, y + 0.044, z), GOLDEN],
    [ball(0.012, 2).scale(1, 1.3, 0.5).translate(x - 0.016, y + 0.018, z + 0.03), GOLDEN],
    ...links([[-0.09, 1.045, 0.128], [-0.082, 0.985, 0.152], [-0.044, 0.93, 0.172], [0.004, 0.915, 0.18]], 6), ...links([[x + 0.012, y + 0.052, z], [0.098, 0.966, 0.165], [0.135, 1.025, 0.13]], 5),
    [plate([[0, 0.05], [0.008, 0.012], [0, -0.03], [-0.008, 0.012]], 0.005).rotateZ(-0.5).translate(-0.062, 1.045, 0.142), 0xd4b468], [ball(0.011, 2).translate(-0.092, 1.05, 0.128), GOLDEN], [tube([[0.13, 1.03, 0.13], [0.145, 1.045, 0.118], [0.15, 1.062, 0.108]], [0.004, 0.008, 0.002], 6), GOLDEN],
  ];
}

const legSkin = once(() => painting(64, 128, (u, v) => ({ color: blend(SKIN, rgb(0x8a4a38), 0.35 * smooth(0.12, 0, v) + 0.45 * smooth(0.55, 0.9, v)), height: spots(u, v, 40) * 0.02, rough: 0.55 }), 2));
const lowerBody: Skin[] = [
  { build: () => merged(twice([leg(WOMAN, { from: 0.74, to: 0.99, rows: 20 })])), material: paintedWith(legSkin) },
  { build: () => torso(WOMAN, { from: 0.85, to: 1.03, columns: 48, rows: 16, lift: 0.002 }), material: paintedWith(shoes) },
  { build: () => cloth(208, 14, (u, v) => { const angle = around(u); return onHips(angle, mix(0.82, 1.04, v), 0.012 + 0.0065 * Math.sin(angle * 26) * (1 - v * 0.7), 0.32); }, ofSkirt(0.7), true), material: paintedWith(skirt) },
  { build: () => merged(twice([coat()])), material: paintedWith(coatPicture) },
  { build: () => merged(twice([leg(WOMAN, { from: BOOT_LOW, to: BOOT_HIGH, columns: 52, rows: 72, lift: (angle, y) => { const { inside } = inPanel(angle, y); return y > BOOT_HIGH - 0.022 ? 0.009 : 0.004 + 0.003 * smooth(0, 0.08, inside) - 0.003 * smooth(0.2, 0.3, inside) + 0.007 * Math.max(0, inside); } })])), material: paintedWith(boots) },
  { build: () => merged(twice([...shoe({ heel: 0.05, wide: 1.02, toe: 0.176 }), leg(WOMAN, { from: 0.075, to: 0.205, columns: 32, rows: 10, lift: (_, y) => 0.007 + 0.007 * smooth(0.17, 0.2, y) })])), material: paintedWith(shoes) },
  { build: () => merged([...bag(1), ...bag(-1)]), material: paintedWith(bags) },
  metalwork(() => [
    solid(pendulum(), pinned(ofSkirt(0.35), [0, 0.9, 0.15])),
    ...both((side) => solid([[frame(0.024, 0.03, 0.0032).rotateY((side * Math.PI) / 2).translate(side * 0.274, 0.905, -0.012), GOLDEN], [box(0.008, 0.06, 0.018).translate(side * 0.27, 0.925, -0.012), 0x2c1810]], pinned(ofSkirt(0.45), [side * 0.17, 0.9, 0]))),
    /* a strap with a buckle on each shoe */
    ...twice([solid([[tube([[0.047, 0.045, 0.012], [0.055, 0.092, 0.028], [0.089, 0.108, 0.03], [0.123, 0.092, 0.028], [0.131, 0.045, 0.012]], [0.007, 0.008, 0.009, 0.008, 0.007], 7), 0x4a2c1c], [diamond(0.014).rotateX(-0.8).translate(0.089, 0.117, 0.036), GOLDEN]], ofBone("footL"))]),
    ...twice([solid([[diamond(0.01).rotateY(0).translate(0.089, 0.655, 0.074), 0x9a7a50]], pinned(ofLeg, [0.089, 0.65, 0]))]),
  ]),
];

/** For Firestorm she takes out her flamethrower. */
export const SABETHA_MOVES: Record<number, Move> = { [FLAME_WALL.skill]: { upper: "Pistol_Idle_Loop", weapon: "Flamethrower", braces: [FLAME_WALL.warning / 1000, (FLAME_WALL.warning + FLAME_WALL.duration) / 1000] } };

export const SABETHA: Costume = {
  colors: { body: 0xcd9676, joints: 0xcd9676, armor: 0xffffff, cloth: 0xffffff, accent: 0x4a1518, glow: GOLDEN, shine: 0.1 },
  proportions: { head: 0.94 },
  narrow: 0.88,
  upright: 0.8,
  openHands: 0.7,
  parts: [],
  skins: [...SABETHA_HEAD, ...upperBody, ...arms, ...lowerBody],
};
