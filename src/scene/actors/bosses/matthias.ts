/* Matthias, after docs/bosses/real_pics/Matthias.png: a painted face above a high crossed collar, a coat of red leather with clasps and bronze studs, a folded red shawl
 * over his right shoulder, an embroidered shirt and flap at his left, flared gauntlets, and a staff with a red crystal on his back. Later he is an abomination with crystals. */
import { Group, MeshStandardMaterial, type BufferGeometry } from "three";
import { arm, cloth, flipped, hand, leg, MAN, ofArm, ofBone, ofSkirt, ofTorso, onArm, onTorso, pinned, shoe, torso, type Point, type Skin } from "../../figure/anatomy.ts";
import { hairOf, headOf, lock, strands } from "../../figure/face.ts";
import type { FigureModel } from "../../figure/figure.ts";
import { fabric, folded, leather, merged, metal, metalwork, solid, strap, twice } from "../../figure/garments.ts";
import { ball, join, plate, ring, rod, shard, tube } from "../../figure/geometry.ts";
import { blend, bump, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import { createRandom } from "../../arena/random.ts";
import type { ActorPose, Body } from "../body.ts";
import { dress } from "../costume.ts";
import type { Humanoid } from "../humanoid.ts";
import type { Costume, Hands, Key, Move } from "../look.ts";
import { around as spread, both } from "../sculpture.ts";
import { chain } from "./bones.ts";

const [SKIN, SALMON, PALE, BLOOD, PLUM, UMBER, BRONZE, SILK] = [0xb07a5c, 0x8c4236, 0x9a625a, 0x5c090c, 0x47292f, 0x4c211a, 0xa0623c, 0x7a5a60].map(rgb);
const [COPPER, IRON, CHAIN] = [0xa8683e, 0x5a3426, 0xb0a08a];
const around = (u: number) => (u - 0.5) * Math.PI * 2;
const dim = (texel: Texel, light: number, more = 0): Texel => ({ ...texel, color: lit(texel.color, light), height: (texel.height ?? 0) + more });
/** Borders one after another from an edge: a width in meters and a color for each */
const bordered = (texel: Texel, away: number, borders: [wide: number, color: Rgb][], u: number, v: number): Texel => {
  let from = 0;
  for (const [wide, color] of borders) {
    if (away < from + wide) return dim(leather(color, u * 2, v * 2), 0.8 + 0.3 * Math.sin(((away - from) / wide) * Math.PI), 0.5);
    from += wide;
  }
  return dim(texel, 1 - 0.5 * smooth(from + 0.006, from, away));
};
/** Curls that are sewn onto dark cloth */
function embroidery(x: number, y: number): number {
  const curl = (cx: number, cy: number, size: number, turn: number) => {
    const [dx, dy] = [x - cx, y - cy];
    const away = Math.sqrt(dx * dx + dy * dy);
    if (away > size * 1.1) return 0;
    const angle = Math.atan2(dy, dx) + turn;
    return line((((away / size) * 1.7 - angle / (Math.PI * 2)) % 1 + 1) % 1 - 0.5, 0.075, 0.05) * smooth(size * 1.1, size * 0.9, away);
  };
  const cell = 0.048;
  const [column, row] = [Math.floor(x / cell), Math.floor(y / cell)];
  const seed = Math.sin(column * 12.9 + row * 78.2) * 43758.5;
  const shift = seed - Math.floor(seed);
  return curl((column + 0.5) * cell, (row + 0.35 + shift * 0.3) * cell, cell * (0.34 + shift * 0.14), shift * 6);
}

/** On the hips, and below them like a cone */
const onHips = (angle: number, y: number, lift: number, flare = 0.16): Point => { const [x, , z] = onTorso(MAN, angle, Math.max(y, 0.93), lift + Math.max(0, 0.93 - y) * flare + 0.036 * bump(Math.abs(Math.sin(angle)) - 1, y - 0.845, 0.75, 0.1)); return [x, y, z]; };
/** Something that looks to the front is put on his body, and looks away from it */
const put = (geometry: BufferGeometry, angle: number, y: number, lift: number, tilt = 0) => { const [x, up, z] = onHips(angle, y, lift); return geometry.rotateX(tilt).rotateY(angle * 0.92).translate(x, up, z); };
/** A pyramid of bronze */
const stud = (size: number) => rod(size * 1.3, 0.0008, size * 0.7, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2);
/** A clasp like an arrow, with a ring at its other end */
const clasp = (size = 1) => join(ring(0.0075, 0.0032).translate(-0.03, 0, 0), tube([[-0.022, 0, 0], [-0.004, 0, 0.003], [0.012, 0, 0.002]], [0.003, 0.0055, 0.0045], 6), plate([[0.03, 0], [0.012, 0.0095], [0.015, 0.003], [0.004, 0.0085], [0.004, -0.0085], [0.015, -0.003], [0.012, -0.0095]], 0.0045, 0.0025)).scale(size, size, size);
/** The head of a lion that looks to the front */
const lion = (size: number): BufferGeometry[] => [
  ball(0.42, 3).scale(0.85, 1.05, 0.6), ball(0.19, 3).scale(1.2, 0.8, 1).translate(0, -0.17, 0.24), tube([[0, 0.3, 0.2], [0, 0.06, 0.31], [0, -0.08, 0.38]], [0.05, 0.065, 0.085], 8), ball(0.07, 2).scale(1.3, 0.8, 0.8).translate(0, -0.08, 0.42),
  ...both((side) => tube([[side * 0.03, 0.1, 0.3], [side * 0.15, 0.17, 0.25], [side * 0.3, 0.13, 0.12]], [0.04, 0.055, 0.02], 6)), ...both((side) => ball(0.1, 2).translate(side * 0.34, 0.38, 0)),
  ...spread(15, (angle, index) => tube([[0, 0.34, 0.02], [0.05, 0.58, 0.05], [index % 2 ? 0.1 : -0.05, 0.8, 0]], [0.12, 0.09, 0.005], 6).rotateZ(angle + 0.2)), ...[-0.12, 0, 0.12].map((x) => tube([[x, -0.32, 0.16], [x * 1.2, -0.62, 0.12], [x * 0.5, -0.92, 0.04]], [0.09, 0.07, 0.005], 6)),
].map((piece) => piece.scale(size, size, size));

/* ---- the upper body ---- */

const [LOW, HIGH] = [1.0, 1.66];
/** The red edge of the coat at the front, which runs from his left shoulder to the middle of his belt */
const EDGE = curve([[1.0, 0.0], [1.17, 0.014], [1.3, 0.034], [1.42, 0.062], [1.5, 0.092], [1.6, 0.13]]);
const across = (angle: number, y: number) => (Math.abs(angle) < Math.PI / 2 ? Math.sin(angle) * MAN.wide(y) * 1.02 : Math.sign(angle));
const STRAPS = [1.405, 1.345, 1.285, 1.225];
const coat = once(() => painting(704, 640, (u, v) => {
  const [angle, y] = [around(u), mix(LOW, HIGH, v)];
  const x = across(angle, y);
  if (y > 1.55) return { color: lit(SKIN, 0.75), rough: 0.55 };
  const beside = x - EDGE(y);
  if (Math.abs(angle) > Math.PI / 2) {
    /* the back: leather with seams, and the shirt at his left */
    const seam = Math.min(Math.abs(Math.abs(angle) - Math.PI) * 0.12, Math.abs(Math.abs(angle) - 2.35 - (y - 1.2) * 0.9) * 0.12);
    return dim(leather(SALMON, u * 2, v * 2, { worn: 0.4 }), (1 - 0.5 * line(seam, 0.0022)) * 0.9, -0.4 * line(seam, 0.0022));
  }
  if (Math.abs(beside) < 0.0065) return dim(leather(BLOOD, u, v), 1.2, 0.8);
  if (beside < 0) {
    if (x > -0.082) {
      const seam = Math.min(Math.abs(x + 0.075), Math.abs(x + 0.045 - (y - 1.2) * 0.02));
      return dim(leather(SALMON, u * 2, v * 2, { worn: 0.35 }), (1 - 0.4 * line(seam, 0.0016)) * (1 - 0.35 * smooth(-0.022, -0.0065, beside)), 0.3 - 0.3 * line(seam, 0.0016));
    }
    /* darker leather below the straps */
    const strapped = Math.min(...STRAPS.map((at) => Math.abs(y - at)));
    const isBuckle = strapped < 0.017 && Math.abs(x + 0.128) < 0.0035;
    if (isBuckle) return metal(BRONZE, u, v, 0.9);
    return strapped < 0.0125 ? dim(leather(SALMON, u * 2, v * 2), 0.95 - 0.4 * smooth(0.009, 0.0125, strapped), 0.5) : dim(leather(UMBER, u * 2, v * 2, { worn: 0.5 }), (0.7 + 0.3 * smooth(0.0125, 0.026, strapped)) * (1 - 0.4 * smooth(-0.09, -0.082, x)), 0);
  }
  /* the shirt, with pale piping */
  const pipes = Math.min(Math.abs(beside - 0.05 - (y - 1.2) * 0.06), Math.abs(beside - 0.066 - (y - 1.2) * 0.07), y < 1.27 ? Math.min(Math.abs(y - 1.222), Math.abs(y - 1.246)) + Math.max(0, 0.055 - beside) : 1);
  if (y < 1.205) return folded(fabric(PALE, u, v), Math.sin(y * 420) * 0.5 + 0.5, 0.5);
  if (pipes < 0.0045) return dim(leather(PALE, u, v), 0.75 + 0.4 * Math.sqrt(1 - (pipes / 0.0045) ** 2), 0.7);
  const base = fabric(blend(PLUM, SILK, smooth(1.4, 1.5, y) * 0.6), u, v, { worn: 0.3 });
  const thread = embroidery(x * 1.05, y);
  return { ...base, color: blend(lit(base.color, 0.75 + 0.25 * smooth(0.0045, 0.014, pipes)), rgb(0x9a7c80), thread * 0.55), height: (base.height ?? 0) + thread * 0.3 };
}, 8));
/** Red cloth in deep folds that run along it, with a pale edge */
const shawl = once(() => painting(512, 256, (u, v) => {
  const fold = Math.sin(v * 34 + Math.sin(u * 7) * 1.4 + spots(u, v, 5) * 2) * 0.5 + 0.5;
  const base = folded(fabric(blend(rgb(0x7c0c10), rgb(0x3c0608), 0.5 * spots(u, v, 4, 7)), u * 3, v, { worn: 0.35 }), fold, 0.75);
  return bordered({ ...base, color: blend(base.color, rgb(0xa8504a), 0.22 * fold ** 4) }, v * 0.17, [[0.004, UMBER], [0.01, PALE]], u, v);
}, 9));
const shawlSleeve = once(() => painting(512, 384, (u, v) => {
  const fold = Math.sin(u * 40 + Math.sin(v * 9) * 1.5) * 0.5 + 0.5;
  /* studs on its lower part */
  const isStud = v > 0.56 && v < 0.96 && Math.abs(u - 0.5) < 0.18;
  const [sx, sy] = [((u * 18) % 1) - 0.5, (((v - 0.56) * 12.5) % 1) - 0.5];
  if (isStud && Math.max(Math.abs(sx), Math.abs(sy)) < 0.3) return metal(BRONZE, u, v, 1 - Math.max(Math.abs(sx), Math.abs(sy)) * 2.4, { tarnish: 0.2 });
  return bordered(folded(fabric(rgb(0x740b10), u * 2, v, { worn: 0.35 }), fold, 0.6 * (1 - 0.5 * v)), (1 - v) * 0.2, [[0.004, UMBER], [0.009, PALE]], u, v);
}, 9));
const collar = once(() => painting(512, 128, (u, v) => {
  const away = Math.min((1 - v) * 0.12, Math.min(u, 1 - u) * 0.55);
  const pipe = Math.min(Math.abs(away - 0.02), Math.abs(away - 0.031));
  const base = leather(blend(PALE, UMBER, 0.45 + 0.35 * spots(u, v, 6)), u * 2, v, { worn: 0.4 });
  return away < 0.0055 ? dim(leather(PALE, u, v), 1.05, 0.7) : dim(base, 1 - 0.5 * line(pipe, 0.0022), -0.4 * line(pipe, 0.0022));
}, 7));
/** One layer of the collar, open to one side */
const collarLayer = (from: number, to: number, out: number, high: number) => cloth(56, 14, (u, v) => {
  const angle = mix(from, to, u);
  const front = smooth(0.4, 1, Math.cos(angle));
  const radius = mix(0.074, 0.098, v ** 1.5) + out;
  return [Math.sin(angle) * radius, mix(1.475 - 0.03 * front, high - 0.028 * front, v), Math.cos(angle) * radius * 0.98 - 0.018 + 0.022 * v + 0.012 * front];
}, (x, _, z) => ofTorso(x * 0.3, 1.49, z));

const upperBody: Skin[] = [
  { build: () => torso(MAN, { from: LOW, to: HIGH, columns: 132, rows: 72, lift: (angle, y) => 0.006 + 0.004 * smooth(0.008, 0, across(angle, y) - EDGE(y)) - 0.006 * smooth(1.54, 1.56, y) }), material: paintedWith(coat) },
  {
    /* over his right shoulder, from the middle of his chest to his back */
    build: () => cloth(72, 26, (u, v) => {
      const angle = mix(0.16, -3.0, u);
      const low = mix(1.435, 1.405, smooth(0, 0.3, u)) - 0.03 * bump(u, 0, 0.12, 1) + 0.02 * smooth(0.6, 1, u);
      return onTorso(MAN, angle, mix(low, 1.522, v), 0.021 + 0.0045 * Math.sin(v * 34 + Math.sin(u * 7) * 1.4) - 0.006 * v);
    }, ofTorso),
    material: paintedWith(shawl),
  },
  { build: () => flipped(arm(MAN, { from: 0.16, to: 0.372, columns: 72, rows: 30, lift: (angle, x) => 0.018 + 0.0035 * Math.sin(angle * 6.4) + 0.012 * smooth(0.25, 0.37, x) })), material: paintedWith(shawlSleeve) },
  { build: () => merged([collarLayer(-0.32, Math.PI * 2 - 0.75, 0.0, 1.6), collarLayer(-Math.PI - 0.6, 0.4, 0.009, 1.585)]), material: paintedWith(collar) },
  metalwork(() => [
    solid([
      ...STRAPS.map((y): [BufferGeometry, number] => [put(clasp(), -0.35, y, 0.016), COPPER]),
      ...[1.475, 1.42, 1.36, 1.3, 1.24].map((y): [BufferGeometry, number] => { const x = EDGE(y) - 0.026; return [put(stud(0.0125), Math.asin(x / (MAN.wide(y) * 1.02)), y, 0.011), COPPER]; }),
      ...[[-0.3, 1.5], [-0.16, 1.476], [-0.1, 1.45]].map(([angle, y]): [BufferGeometry, number] => [put(join(...[-0.013, 0, 0.013].map((x) => ball(0.0075, 2).scale(1.2, 1, 0.8).translate(x, 0, 0))).rotateZ(0.6), angle, y, 0.03), 0x7a4630]),
    ], ofTorso),
  ], 0.36, 0.55),
];

/* ---- the arms ---- */

const sleeve = once(() => painting(256, 256, (u, v) => {
  const stripe = Math.abs(((u * 15) % 1) - 0.5);
  const base = fabric(blend(SILK, PLUM, 0.35 + 0.3 * spots(u, v, 5)), u, v, { worn: 0.3 });
  return stripe < 0.1 ? dim(fabric(rgb(0x9a7a7c), u, v), 0.95, 0.2) : dim(folded(base, Math.sin(v * 40 + Math.sin(u * 14) * 2) * 0.5 + 0.5, 0.2), 0.85);
}, 5));
const [CUFF_FROM, CUFF_TO] = [0.47, 0.765];
const FLARE = curve([[0, 0.045], [0.12, 0.034], [0.35, 0.021], [0.62, 0.014], [0.76, 0.015], [1, 0.034]]);
const gauntlet = once(() => painting(512, 512, (u, v) => {
  const outside = Math.abs(u - 0.5) * 2;
  const rims = Math.min(v * 0.3, (1 - v) * 0.3, Math.abs(v - 0.72) * 0.3);
  /* a long shield on the outer side, and seams beside it */
  const field = Math.abs(outside - 0.42 + 0.12 * Math.sin(v * 5));
  const height = 0.55 - 0.45 * line(field, 0.02) + 0.35 * line(field - 0.05, 0.022) + 0.2 * smooth(0.4, 0, outside);
  const color = blend(BRONZE, rgb(0x6a2c24), limit(0.85 * smooth(0.25, 0.6, outside) + 0.3 * smooth(0.1, 0.5, v)));
  return rims < 0.0085 ? metal(blend(BRONZE, PALE, 0.3), u, v, 0.55 + 0.45 * Math.sin((rims / 0.0085) * Math.PI)) : metal(color, u, v, limit(height), { tarnish: 0.45, shine: 0.45 });
}, 9));
const glove = once(() => painting(256, 256, (u, v) => { const scale = (v * 7) % 1; const isPlate = Math.abs(u - 0.5) < 0.3; return isPlate ? metal(BRONZE, u, v, limit(0.3 + 0.7 * smooth(0, 0.3, scale) - 0.4 * line(scale - 0.95, 0.06)), { tarnish: 0.5 }) : leather(rgb(0x2e1a18), u, v); }, 6));
const arms: Skin[] = [
  { build: () => merged(twice([arm(MAN, { from: 0.16, to: 0.74, columns: 36, rows: 56, lift: (angle, x) => 0.006 + 0.002 * Math.sin(x * 90 + angle * 2) })])), material: paintedWith(sleeve) },
  {
    /* pointed at the outer side of the elbow, and flared again over the hand */
    build: () => merged(twice([cloth(56, 40, (u, v) => { const angle = around(u); const point = 0.045 * Math.max(0, Math.cos(angle)) ** 3; return onArm(MAN, angle, mix(CUFF_FROM + 0.03 - point, CUFF_TO + 0.018 * Math.cos(angle), v), FLARE(v) + 0.012 * Math.max(0, Math.cos(angle)) * (1 - v)); }, pinned(ofArm, [0.64, 1.44, 0]), true)])),
    material: paintedWith(gauntlet),
  },
  { build: () => merged(twice(hand(MAN, 0.0026))), material: paintedWith(glove) },
  metalwork(() => twice([solid(lion(0.034).map((piece): [BufferGeometry, number] => [piece.rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0.565, 1.51, -0.066), COPPER]), pinned(ofArm, [0.64, 1.44, 0]))]), 0.36, 0.55),
];

/* ---- the lower body ---- */

const [HEM, TOP] = [0.225, 1.1];
/** The front edge of the long panel, which goes a bit to his right */
const PANEL = (y: number) => mix(-0.36, 0.05, smooth(HEM, 1.0, y));
const ROWS = [0.955, 0.882, 0.808, 0.734, 0.66, 0.586, 0.512, 0.438, 0.364];
const panelLength = (y: number) => (Math.PI + PANEL(y)) * (0.14 + 0.16 * Math.max(0, 0.93 - y));
const longPanel = once(() => painting(640, 704, (u, v) => {
  const y = mix(HEM, TOP, v);
  const away = u * panelLength(y);
  if (away < 0.0075) return dim(leather(BLOOD, u, v), 1.2, 0.8);
  if (away < 0.098) { const seam = Math.min(Math.abs(away - 0.09), Math.abs(away - 0.052)); return dim(leather(SALMON, u * 2, v * 2, { worn: 0.35 }), (1 - 0.45 * line(seam, 0.0016)) * (0.75 + 0.25 * smooth(0.0075, 0.02, away)) * mix(0.85, 1.05, v), 0.35 - 0.3 * line(seam, 0.0016)); }
  const strapped = Math.min(...ROWS.map((at) => Math.abs(y - at)));
  if (away < 0.26) {
    if (strapped < 0.016 && Math.abs(away - 0.155) < 0.0035) return metal(BRONZE, u, v, 0.9);
    if (strapped < 0.0125) return dim(leather(SALMON, u * 2, v * 2), 0.95 - 0.4 * smooth(0.009, 0.0125, strapped), 0.5);
  }
  const seam = Math.min(Math.abs(away - 0.265), Math.abs(u - 0.93) * 0.5);
  return dim(leather(away < 0.265 ? UMBER : blend(SALMON, UMBER, 0.35), u * 2, v * 2, { worn: 0.4 }), (1 - 0.5 * line(seam, 0.002)) * (0.75 + 0.25 * smooth(0.0125, 0.026, away < 0.26 ? strapped : 1)) * (0.85 + 0.2 * Math.sin(u * 16)), 0);
}, 9));
const plain = once(() => painting(256, 512, (u, v) => bordered(leather(SALMON, u, v, { worn: 0.4 }), Math.min(u, 1 - u) * 0.09, [[0.006, BLOOD]], u, v), 7));
const drape = once(() => painting(384, 384, (u, v) => bordered(folded(fabric(rgb(0x560a0e), u * 3, v, { worn: 0.3 }), Math.sin(u * 40 + Math.sin(v * 5) * 1.5) * 0.5 + 0.5, 0.55), Math.min(u * 0.5, v * 0.7), [[0.008, rgb(0x7a1014)]], u, v), 7));
const flapEnd = (angle: number) => 0.695 + 0.125 * smooth(1.3, -0.03, angle);
const flap = once(() => painting(704, 384, (u, v) => {
  const angle = mix(-0.03, 2.95, u);
  const [low, y] = [flapEnd(angle), mix(flapEnd(angle), 1.1, v)];
  const base = fabric(PLUM, u, v, { worn: 0.3 });
  /* pale ribs that spread, with curls between them */
  const rib = Math.abs(((angle * 3.4) % 1) - 0.5) / 3.4 * 0.17;
  const thread = embroidery(angle * 0.17, y) * smooth(0.008, 0.014, rib);
  const cloth: Texel = rib < 0.0055 ? dim(leather(PALE, u, v), 0.8 + 0.3 * Math.sqrt(1 - (rib / 0.0055) ** 2), 0.6) : { ...base, color: blend(lit(base.color, 0.75 + 0.25 * smooth(0.0055, 0.016, rib)), rgb(0x9a7c80), thread * 0.55), height: (base.height ?? 0) + thread * 0.3 };
  return bordered(cloth, Math.min(y - low, (angle + 0.03) * 0.3 + Number(y > 0.9)), [[0.007, BLOOD], [0.026, PALE]], u, v);
}, 8));
const belt = once(() => painting(1024, 160, (u, v) => {
  const angle = around(u);
  if (v < 0.12) return dim(leather(BLOOD, u * 4, v), 1.1, 0.5);
  if (v > 0.84) return folded(fabric(rgb(0x54161a), u * 4, v), Math.sin(v * 60) * 0.5 + 0.5, 0.5);
  /* two rows of small pyramids at his left */
  const [sx, sy] = [((angle * 8.2) % 1) - 0.5, (((v - 0.28) * 4.4) % 1) - 0.5];
  if (angle > 0.12 && angle < 1.5 && v > 0.28 && v < 0.735) { const out = Math.max(Math.abs(sx), Math.abs(sy)); if (out < 0.42) return metal(BRONZE, u, v, 1 - out * 1.9, { tarnish: 0.2 }); }
  return dim(leather(blend(SALMON, PALE, 0.4), u * 4, v, { worn: 0.4 }), 1 - 0.4 * line(v - 0.12, 0.03) - 0.3 * line(v - 0.78, 0.02), 0.2);
}, 7));
const trousers = once(() => painting(256, 512, (u, v) => {
  const y = mix(0.08, 0.99, v);
  const isStrap = [0.6, 0.575].some((at) => Math.abs(y - at) < 0.0085);
  if (y < 0.17 && y > 0.115) return dim(leather(rgb(0x5a1216), u, v), 1 - 0.4 * line(Math.abs(y - 0.1425) - 0.022, 0.004), 0.5);
  const base = y < 0.42 ? leather(rgb(0x9a807c), u, v, { worn: 0.4 }) : fabric(rgb(0x8a6e6c), u, v);
  return isStrap ? leather(PALE, u, v) : folded(base, Math.sin(y * 85 + Math.sin(u * 13) * 2) * 0.5 + 0.5, 0.25);
}, 6));
const shoes = once(() => painting(256, 256, (u, v) => { const isStrap = Math.abs(v - 0.34 - Math.abs(u - 0.5) * 0.3) < 0.055; const seam = line(v - 0.72 + Math.abs(u - 0.5) * 0.4, 0.012); return isStrap ? dim(leather(rgb(0x5a1216), u, v), 1, 0.5) : dim(leather(rgb(0x9c827e), u, v, { worn: 0.5 }), (1 - 0.45 * seam) * (1 - 0.5 * smooth(0.36, 0.5, Math.abs(u - 0.5))), -0.3 * seam); }, 6));

/** The shield with the lion at his right hip */
function shield(): BufferGeometry {
  const outline = (size: number): [number, number][] => [[0, 0.118], [0.04, 0.106], [0.058, 0.07], [0.068, 0.062], [0.066, -0.02], [0.038, -0.09], [0, -0.13], [-0.038, -0.09], [-0.066, -0.02], [-0.068, 0.062], [-0.058, 0.07], [-0.04, 0.106]].map(([x, y]) => [x * size, y * size]);
  const place = (geometry: BufferGeometry) => put(geometry, -0.66, 1.035, 0.036, -0.03);
  const rim = [...outline(0.86), outline(0.86)[0]].map(([x, y]): Point => [x, y, 0.016]);
  return solid([
    [place(plate(outline(1), 0.014, 0.005)), 0x55100f], [place(plate(outline(0.86), 0.012, 0.004).translate(0, 0, 0.008)), 0x6e3a26],
    ...rim.slice(1).map((to, index): [BufferGeometry, number] => [place(tube([rim[index], to], [0.005, 0.005], 6)), COPPER]),
    ...spread(11, (angle) => shard(0.012, 0.036, 0.008, 4).translate(0, 0.046, 0).rotateZ((angle - Math.PI) * 0.62).translate(0, 0.04, 0.018)).map((piece): [BufferGeometry, number] => [place(piece), 0x8a5030]),
    ...lion(0.05).map((piece): [BufferGeometry, number] => [place(piece.translate(0, 0.03, 0.018)), COPPER]),
  ], pinned(ofSkirt(0.3), [-0.1, 0.98, 0.1]));
}
/** The plate with a snake at his left hip, and the chain that holds it */
function snake(): BufferGeometry {
  const outline: [number, number][] = [[-0.1, 0.0], [-0.075, 0.05], [-0.04, 0.056], [0.092, 0.028], [0.1, -0.045], [0.03, -0.056], [-0.07, -0.044]];
  const bent = (geometry: BufferGeometry) => { const { position } = geometry.attributes; for (let index = 0; index < position.count; index++) position.setZ(index, position.getZ(index) - position.getX(index) ** 2 * 2.6); return geometry; };
  const place = (geometry: BufferGeometry) => put(bent(geometry.rotateZ(-0.24)), 0.82, 0.985, 0.046, -0.05);
  const rim = [...outline, outline[0]].map(([x, y]): Point => [x, y, 0.01]);
  const body = Array.from({ length: 15 }, (_, index): Point => [-0.068 + index * 0.0104, 0.018 * Math.sin(index * 0.95) - index * 0.0012, 0.013]);
  return solid([
    [place(plate(outline, 0.012, 0.004)), 0x6a3a28], ...rim.slice(1).map((to, index): [BufferGeometry, number] => [place(tube([rim[index], [(rim[index][0] + to[0]) / 2, (rim[index][1] + to[1]) / 2, 0.01], to], [0.0052, 0.0052, 0.0052], 6)), COPPER]),
    [place(tube(body, body.map((_, index) => 0.0068 * (1 - (index / 14) ** 3 * 0.8)), 7)), 0xc08a5a], [place(ball(0.011, 2).scale(1.3, 0.9, 0.7).translate(-0.072, 0.004, 0.016)), 0xc08a5a],
    ...[[-0.05, -0.022], [0.035, 0.022], [0.06, -0.032]].map(([x, y]): [BufferGeometry, number] => [place(ball(0.006, 2).translate(x, y, 0.012)), COPPER]),
    ...chain([[-0.045, 1.045, 0.152], [0.0, 1.022, 0.16], [0.042, 1.012, 0.156]], [1, 1], 6, (_, length, index) => ring(length * 0.62, 0.0036).scale(0.8, 1, 1).rotateY(index % 2 ? 1.2 : 0.2)).map((link): [BufferGeometry, number] => [link, IRON]),
  ], pinned(ofSkirt(0.3), [0.1, 0.98, 0.1]));
}

const lowerBody: Skin[] = [
  { build: () => merged([...twice([leg(MAN, { from: 0.08, to: 0.99, columns: 32, rows: 64, lift: (angle, y) => 0.006 + 0.003 * Math.sin(y * 85 + angle * 2) })])]), material: paintedWith(trousers) },
  { build: () => torso(MAN, { from: 0.8, to: 1.04, columns: 40, rows: 12, lift: 0.004 }), material: paintedWith(trousers) },
  { build: () => merged(twice(shoe({ heel: 0.02, wide: 1.18, toe: 0.186 }))), material: paintedWith(shoes) },
  { build: () => cloth(72, 44, (u, v) => { const y = mix(HEM, TOP, v); return onHips(mix(PANEL(y), -Math.PI + 0.02, u), y, 0.024 + 0.006 * Math.sin(u * 16) * (1 - v)); }, ofSkirt(0.72)), material: paintedWith(longPanel) },
  { build: () => cloth(12, 36, (u, v) => { const y = mix(HEM + 0.005, 1.05, v); return onHips(PANEL(y) + mix(0.24, -0.1, u), y, 0.012); }, ofSkirt(0.72)), material: paintedWith(plain) },
  { build: () => cloth(64, 32, (u, v) => { const y = mix(0.205, 1.05, v); return onHips(mix(mix(0.62, 0.4, v), Math.PI - 0.02, u), y, 0.01 + 0.008 * Math.sin(u * 40) * (1 - v)); }, ofSkirt(0.72)), material: paintedWith(drape) },
  { build: () => cloth(72, 26, (u, v) => { const angle = mix(-0.03, 2.95, u); return onHips(angle, mix(flapEnd(angle), 1.1, v), 0.026 + 0.004 * Math.sin(angle * 9) * (1 - v), 0.26); }, ofSkirt(0.6)), material: paintedWith(flap) },
  { build: () => cloth(96, 10, (u, v) => { const angle = around(u); return onTorso(MAN, angle, mix(1.075, 1.165, v), 0.03 + 0.004 * Math.sin(v * Math.PI) - 0.012 * smooth(0.8, 1, v)); }, ofTorso, true), material: paintedWith(belt) },
  metalwork(() => {
    const links = (angle: number) => chain([[0, 0.7, 0], [0, 0.45, 0], [0, 0.225, 0]].map(([, y]) => onHips(angle, y, 0.036)), [1, 1], 16, (_, length, index) => ring(length * 0.5, 0.0052).scale(index % 2 ? 0.5 : 1.05, 1.2, 1).rotateX(0).rotateY(index % 2 ? Math.PI / 2 + angle : angle));
    return [
      shield(), snake(),
      solid(ROWS.flatMap((y): [BufferGeometry, number][] => [
        ...(y < 0.95 ? [[put(clasp(1.05), PANEL(y) - 0.066 / (0.14 + 0.16 * (0.93 - y)), y, 0.033), COPPER], [put(stud(0.0135), PANEL(y) - 0.028 / (0.14 + 0.16 * (0.93 - y)), y + 0.03, 0.028), COPPER], [put(stud(0.011), PANEL(y) + 0.13, y, 0.015), COPPER]] as [BufferGeometry, number][] : []),
      ]), ofSkirt(0.72)),
      solid([0.3, 0.6, 0.9, 1.2, 1.5].map((angle, index): [BufferGeometry, number] => [put(stud(0.011), angle, flapEnd(angle) + 0.075 - index * 0.004, 0.044), COPPER]), ofSkirt(0.6)),
      solid([0.78, 1.18].flatMap((angle): [BufferGeometry, number][] => [...links(angle).map((link): [BufferGeometry, number] => [link, CHAIN]), [put(shard(0.03, 0.07, 0.012, 4).rotateZ(Math.PI), angle, 0.2, 0.036), CHAIN]]), ofSkirt(0.72)),
    ];
  }, 0.36, 0.55),
];

/* ---- the staff on his back ---- */

/** It is built upright, with its middle at the origin. */
const onBack = (geometry: BufferGeometry) => geometry.rotateY(0.2).rotateZ(-0.473).translate(0.03, 1.33, -0.215);
/** A flat curved blade that is wide in its middle */
const crescent = (points: Point[], wide: number) => tube(points, points.map((_, index) => Math.max(0.0008, wide * 0.62 * Math.sin(((index + 0.35) / (points.length - 0.65)) * Math.PI) ** 0.8)), 6).scale(1, 1, 0.3);
/** Half the width of the head of the staff at each height */
const HEART = curve([[0.17, 0.012], [0.24, 0.032], [0.34, 0.03], [0.44, 0.052], [0.53, 0.062], [0.6, 0.044], [0.67, 0.004]]);
const heart = (size: number): [number, number][] => { const side = Array.from({ length: 14 }, (_, index) => 0.17 + index * 0.0385); return [...side.map((y): [number, number] => [HEART(y) * size, y * size]), ...side.reverse().map((y): [number, number] => [-HEART(y) * size, y * size])]; };
const glowingRed = () => new MeshStandardMaterial({ color: 0xc00810, emissive: 0xff1420, emissiveIntensity: 0.9, roughness: 0.25 });
const staff: Skin[] = [
  metalwork(() => {
    const [green, dark, bronze] = [0x55665a, 0x14181a, 0xa06a3c];
    const pieces: [BufferGeometry, number][] = [
      [tube([[0, -0.86, 0], [0, -0.3, 0], [0, 0.3, 0]], [0.013, 0.015, 0.015], 10), 0x8a6048], ...[-0.8, -0.45, 0.02, 0.2].map((y): [BufferGeometry, number] => [rod(0.02, 0.02, 0.03, 10).translate(0, y, 0), bronze]),
      /* the lower end: a disc between curved tines */
      [rod(0.04, 0.04, 0.03, 20).rotateX(Math.PI / 2).translate(0, -0.93, 0), bronze], [ring(0.036, 0.007).translate(0, -0.93, 0.016), 0xc8925a], [ball(0.022, 3).scale(1, 1, 0.5).translate(0, -0.93, 0.02), dark],
      ...both((side): [BufferGeometry, number] => [crescent([[side * 0.02, -0.96, 0], [side * 0.075, -0.9, 0], [side * 0.085, -0.8, 0], [side * 0.05, -0.68, 0]], 0.022), bronze]), ...both((side): [BufferGeometry, number] => [crescent([[side * 0.03, -0.93, 0], [side * 0.11, -0.88, 0], [side * 0.14, -0.78, 0]], 0.018), 0x8a5a38]), [shard(0.05, 0.14, 0.024, 4).rotateZ(Math.PI).translate(0, -1.0, 0), bronze],
      /* the head: a dark heart with an emblem, small blades below it, and two large crescents that hold the crystal */
      [plate(heart(1), 0.026, 0.01), 0x8a5532],
      [plate(heart(0.72), 0.046, 0.006).translate(0, 0.14, 0), dark], [ring(0.034, 0.0042).scale(1, 1.15, 1).translate(0, 0.52, 0.032), 0x9ab0a8], [ball(0.012, 2).translate(0, 0.53, 0.034), 0xb8a890], [shard(0.018, 0.08, 0.01, 4).translate(0, 0.485, 0.036), 0xb4c4be],
      ...both((side): [BufferGeometry, number][] => [
        [crescent([[side * 0.05, 0.5, 0], [side * 0.13, 0.58, 0], [side * 0.155, 0.7, 0], [side * 0.12, 0.83, 0], [side * 0.05, 0.92, 0]], 0.05), side > 0 ? bronze : green], [crescent([[side * 0.04, 0.5, 0.004], [side * 0.105, 0.6, 0.006], [side * 0.125, 0.7, 0.006], [side * 0.1, 0.8, 0.004], [side * 0.052, 0.89, 0]], 0.022), 0x7e8c78],
        [crescent([[side * 0.02, 0.38, 0], [side * 0.11, 0.42, 0], [side * 0.16, 0.52, 0], [side * 0.165, 0.6, 0]], 0.034), side > 0 ? bronze : dark], [crescent([[side * 0.02, 0.27, 0], [side * 0.1, 0.3, 0], [side * 0.15, 0.39, 0], [side * 0.15, 0.47, 0]], 0.032), side > 0 ? 0xb0703c : green],
        [crescent([[side * 0.02, 0.17, 0], [side * 0.06, 0.2, 0], [side * 0.075, 0.3, 0]], 0.022), 0x6a4a30],
      ]).flat(),
    ];
    return [solid(pieces.map(([geometry, color]) => [onBack(geometry), color]), pinned(ofTorso, [0, 1.36, -0.1]))];
  }, 0.38, 0.55),
  {
    /* the crystal, its splinters, and the light that winds around the head */
    build: () => {
      const swirl = (from: number, high: number, wide: number, phase: number) => { const points = Array.from({ length: 14 }, (_, index): Point => { const angle = phase + index * 0.52; return [Math.cos(angle) * wide * (1 - index * 0.02), from + (index / 13) * high, Math.sin(angle) * wide * 0.7]; }); return tube(points, points.map((_, index) => 0.0045 * Math.sin(((index + 0.4) / 14) * Math.PI) + 0.0004), 4); };
      return solid([shard(0.062, 0.34, 0.05, 6).translate(0.005, 0.97, 0), shard(0.04, 0.16, 0.03, 5).rotateZ(0.3).translate(0.012, 0.76, 0), shard(0.022, 0.1, 0.02, 4).rotateZ(-0.7).translate(-0.05, 0.72, 0.01), shard(0.02, 0.08, 0.02, 4).rotateZ(0.9).translate(0.055, 0.82, 0.01), swirl(0.2, 0.34, 0.12, 0.4), swirl(0.6, 0.26, 0.11, 2.4)].map((geometry) => [onBack(geometry), 0xffffff]), pinned(ofTorso, [0, 1.36, -0.1]));
    },
    material: glowingRed,
  },
];

/* ---- the head ---- */

type Stroke = { points: [side: number, y: number][]; wide: number };
/** The dark swirls on one half of his face */
const STROKES: Stroke[] = [
  { points: [[0.024, 1.764], [0.038, 1.744], [0.021, 1.728], [0.014, 1.708]], wide: 0.0062 }, { points: [[0.014, 1.708], [0.034, 1.7225], [0.053, 1.7185], [0.066, 1.727]], wide: 0.0042 }, { points: [[0.006, 1.7], [0.03, 1.708], [0.05, 1.7], [0.068, 1.7]], wide: 0.0085 },
  { points: [[0.0, 1.7], [0.012, 1.684], [0.034, 1.684], [0.066, 1.688]], wide: 0.0085 }, { points: [[0.01, 1.684], [0.014, 1.662], [0.027, 1.648], [0.031, 1.622], [0.024, 1.602]], wide: 0.0072 }, { points: [[0.027, 1.655], [0.046, 1.648], [0.056, 1.632]], wide: 0.0048 }, { points: [[0.05, 1.676], [0.062, 1.664], [0.066, 1.65]], wide: 0.0044 },
];
const toStroke = (x: number, y: number, { points, wide }: Stroke) => {
  let nearest = 1.1;
  points.slice(1).forEach(([x2, y2], index) => {
    const [x1, y1] = points[index];
    const [dx, dy] = [x2 - x1, y2 - y1];
    const part = limit(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy));
    const away = Math.sqrt((x - x1 - dx * part) ** 2 + (y - y1 - dy * part) ** 2);
    if (away > wide * 1.1) return;
    const along = (index + part) / (points.length - 1);
    nearest = Math.min(nearest, away / (wide * (0.45 + 0.55 * Math.sin((0.15 + along * 0.75) * Math.PI))));
  });
  return nearest;
};
const facePaint = (x: number, y: number, z: number, color: Rgb): Rgb => {
  const mask = smooth(0.012, 0.034, z) * smooth(1.785, 1.77, y);
  if (mask <= 0) return color;
  const base = blend(blend(rgb(0x4a6266), rgb(0x945850), smooth(1.61, 1.68, y)), rgb(0xa83c32), smooth(1.68, 1.74, y));
  const stroke = Math.min(...STROKES.map((each) => toStroke(Math.abs(x) + 0.0012 * Math.sin(y * 260), y, each)));
  const light = 0.75 + 0.25 * (color[0] / SKIN[0]);
  return blend(color, lit(blend(base, rgb(0x17171b), smooth(0.86, 0.72, stroke)), light), mask * 0.95);
};
const FIT = { wide: 1.05 };
function hair(): BufferGeometry[] {
  const random = createRandom(11);
  const locks: BufferGeometry[] = [];
  /* short, from the crown to all sides, and standing up at the front */
  for (const layer of [0, 1, 2]) {
    for (let index = 0; index < 46; index++) {
      const angle = ((index + random()) / 46) * Math.PI * 2;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      const front = smooth(0.25, 0.9, z);
      const low = mix(1.672 + 0.04 * smooth(0.3, 1, Math.abs(x)), 1.784, front) + layer * mix(0.026, 0.01, front) + random() * 0.01;
      const out = 0.003 + layer * 0.005 + random() * 0.004;
      const up = 1.8 + 0.018 * front + layer * 0.006;
      locks.push(lock([[x * 0.02, 1.834 + layer * 0.004, z * 0.03 - 0.008], [x * 0.05, up + 0.022, z * 0.055 - 0.004], [x * (0.071 + out), mix(1.765, 1.805, front), z * (z > 0 ? 0.083 : 0.09) - 0.002 + out * z], [x * (0.074 + out) + (random() - 0.5) * 0.012, low, z * (z > 0 ? 0.087 : 0.093) - 0.002 + (out + 0.006 * front) * z]], { wide: 0.0135, phase: random() * 6, window: random(), rows: 10, from: 0.8, pointed: 0.55 }));
    }
  }
  /* spikes that stand up, most of them at the front */
  for (let index = 0; index < 110; index++) {
    const [angle, on] = [random() * Math.PI * 2, Math.sqrt(random())];
    const [x, z] = [Math.sin(angle) * on * 0.066, Math.cos(angle) * on * 0.076 - 0.002];
    const y = 1.72 + 0.112 * Math.sqrt(Math.max(0.05, 1 - on ** 2 * 0.72));
    const long = 0.026 + 0.016 * smooth(-0.02, 0.07, z) + random() * 0.012;
    locks.push(lock([[x, y - 0.012, z], [x * 1.12 + (random() - 0.5) * 0.01, y + long * 0.5, z * 1.1], [x * 1.3 + (random() - 0.5) * 0.02, y + long, z * 1.16 + 0.006]], { wide: 0.0095, window: random(), rows: 5, from: 1, pointed: 0.3 }));
  }
  return locks;
}
const head: Skin[] = [
  ...headOf({ skin: 0xb07a5c, lips: 0x3e4a4c, iris: 0x7c4a18, irisLight: 0xc88a3c, brows: 0x120d0c, male: 1, ears: true, makeUp: [0x15100f, 0.5], paint: facePaint, fit: FIT }),
  hairOf(hair, strands(0x050505, 0x26221f, 0.6), FIT),
];

const MATTHIAS: Costume = {
  colors: { body: 0xb07a5c, joints: 0xb07a5c, armor: COPPER, cloth: 0x6a2018, accent: 0x1a0d0c, glow: 0x9a0e14, shine: 0.2 },
  proportions: { head: 0.97 },
  upright: 0.8,
  openHands: 0.5,
  parts: [],
  skins: [...head, ...upperBody, ...arms, ...lowerBody, ...staff],
};

/* ---- the abomination ---- */

/** Ruby shards that grow from a place: each with its lean to the side, its lean to the back, its length and its thickness */
const cluster = ([x, y, z]: Point, shards: [side: number, back: number, length: number, thick: number][]) =>
  join(...shards.map(([side, back, length, thick]) => shard(thick, length, thick * 0.8, 6).translate(0, length * 0.42, 0).rotateX(-back).rotateZ(-side).translate(x, y, z)));
const [FLESH, VEIN] = [0x9a7a6c, 0x7a1418].map(rgb);
/** Gray skin with red veins that glow a bit */
const flesh = (seed: number) => once(() => painting(512, 512, (u, v) => {
  const [a, b] = [spots(u, v, 7, seed), spots(u, v, 17, seed + 1)];
  const vein = line(Math.abs(spots(u, v, 6, seed + 4) - 0.5) + (b - 0.5) * 0.05, 0.022, 0.018) * smooth(0.3, 0.6, a);
  return { color: blend(lit(FLESH, 0.72 + 0.35 * a + 0.15 * b), VEIN, limit(vein * 0.85 + 0.25 * smooth(0.6, 0.9, b))), height: 0.3 * b - 0.1 * vein + spots(u, v, 90, seed) * 0.05, rough: 0.52 };
}, 6));
const robe = once(() => painting(512, 512, (u, v) => {
  const tear = 0.09 * Math.abs(Math.sin(u * 47)) + 0.05 * spots(u, 0.5, 30);
  const base = folded(fabric(((u * 9) % 1) < 0.22 ? rgb(0x6a1218) : rgb(0xa89c8a), u * 2, v * 2, { worn: 0.6 }), Math.sin(u * 44) * 0.5 + 0.5, 0.5);
  return { ...base, color: blend(base.color, rgb(0x3a0a0c), limit(smooth(0.35 + tear, 0, v) * 0.8 + 0.3 * spots(u, v, 6, 2))) };
}, 7));
const rags = once(() => painting(256, 256, (u, v) => dim(leather(rgb(0x3a2824), u, v, { worn: 0.7 }), 0.8 + 0.4 * Math.abs(Math.sin(v * 26 + u * 9)), 0.4 * Math.abs(Math.sin(v * 26 + u * 9))), 6));
const ABOMINATION: Costume = {
  colors: { body: 0x9a7a6c, joints: 0x5a2a26, armor: 0x6b6460, cloth: 0xb0a694, accent: 0x7a161c, glow: 0xb00a14, shine: 0.3 },
  proportions: { spine003: 1.38, head: 0.82, handL: 1.7, handR: 1.45, forearmL: 1.15 },
  skins: [
    ...headOf({ skin: 0x9a7a6c, lips: 0x4a1a1c, iris: 0xff2020, irisLight: 0xff9080, brows: 0x4a2a28, male: 1, ears: true, makeUp: [0x5a0a10, 0.9], fit: FIT, paint: (x, y, _, color) => blend(color, VEIN, 0.55 * line(spots(x * 9 + 0.5, y * 9, 7, 3) - 0.5, 0.05, 0.05)) }),
    { build: () => torso(MAN, { from: 0.9, to: HIGH, columns: 96, rows: 72 }), material: paintedWith(flesh(1)) },
    { build: () => merged(twice([arm(MAN, { from: 0.16, to: 0.745 }), ...hand(MAN, 0.002)])), material: paintedWith(flesh(5)) },
    { build: () => merged([...twice([leg(MAN, { from: 0.08, to: 0.99 }), ...shoe({ heel: 0.012, wide: 1.25, toe: 0.19 })]), torso(MAN, { from: 0.8, to: 1.0, columns: 40, rows: 12, lift: 0.002 })]), material: paintedWith(rags) },
    /* what is left of his robe */
    { build: () => cloth(160, 26, (u, v) => { const angle = around(u); const end = 0.36 + 0.2 * Math.abs(Math.sin(angle * 5.5)) ** 0.6 * (0.6 + 0.4 * Math.sin(angle * 3)) + 0.12 * smooth(0.9, 1, Math.cos(angle)); return onHips(angle, mix(end, 1.05, v), 0.016 + 0.01 * Math.sin(angle * 7) * (1 - v), 0.24); }, ofSkirt(0.75), true), material: paintedWith(robe) },
    { build: () => merged([strap(MAN, { path: [[-2.4, 1.44], [-1.6, 1.5], [-0.8, 1.44], [0, 1.31], [0.8, 1.17], [1.5, 1.08]], width: 0.1, lift: 0.012, thick: 0.01, columns: 16, rows: 60 }), strap(MAN, { path: [[-2.2, 1.46], [-3.0, 1.36], [-3.9, 1.2], [-4.7, 1.08]], width: 0.1, lift: 0.012, thick: 0.01, columns: 16, rows: 50 })]), material: paintedWith(robe) },
    { build: () => cloth(96, 8, (u, v) => onTorso(MAN, around(u), mix(1.0, 1.085, v), 0.024 + 0.005 * Math.sin(v * Math.PI)), ofTorso, true), material: paintedWith(belt) },
    { build: () => flipped(arm(MAN, { from: 0.16, to: 0.33, columns: 48, rows: 20, lift: (angle, x) => 0.014 + 0.004 * Math.sin(x * 110 + angle * 2) })), material: paintedWith(robe) },
    { build: () => flipped(arm(MAN, { from: 0.53, to: 0.73, columns: 32, rows: 24, lift: (_, x) => 0.012 + 0.006 * Math.sin(x * 160) })), material: paintedWith(robe) },
    metalwork(() => [solid(lion(0.06).map((piece) => [put(piece, 0, 1.045, 0.034), 0x8a7a70]), ofBone("hips"))]),
    /* small crystals in his chest and shoulders, and the huge ones on his back */
    {
      build: () => merged([
        solid([[-0.62, 1.38], [-0.2, 1.31], [0.4, 1.4], [0.75, 1.33], [-0.95, 1.29], [0.15, 1.24], [1.25, 1.42], [-1.3, 1.41], [0.62, 1.24]].map(([angle, y], index) => [put(shard(0.034 + (index % 3) * 0.008, 0.075, 0.05, 5).rotateX(1.1).rotateZ(index), angle, y, 0.004), 0xffffff]), ofTorso),
        solid([[cluster([0.13, 1.36, -0.12], [[0.42, 0.55, 0.78, 0.28], [0.85, 0.5, 0.62, 0.24], [0.1, 0.75, 0.62, 0.25], [0.62, 0.95, 0.56, 0.23], [1.2, 0.6, 0.44, 0.19], [-0.3, 0.8, 0.44, 0.19], [0.3, 1.25, 0.42, 0.18], [0.62, 0.3, 0.46, 0.18]]), 0xffffff]], ofBone("spine003")),
        solid([[cluster([0.52, 1.47, -0.05], [[0.55, 0.3, 0.32, 0.12], [1.0, 0.1, 0.27, 0.1], [0.2, 0.7, 0.26, 0.1]]), 0xffffff], [cluster([0.68, 1.46, -0.05], [[0.9, 0.2, 0.25, 0.09], [1.4, 0.5, 0.22, 0.08]]), 0xffffff]], ofBone("forearmL")),
        solid([[join(...spread(9, (angle, index) => shard(0.04, 0.13 + (index % 2) * 0.05, 0.034, 5).rotateX(-0.75).translate(0, 1.775, -0.055).rotateY(angle * 0.5 - Math.PI / 2 + 0.17))), 0xffffff]], ofBone("head")),
      ]),
      material: () => new MeshStandardMaterial({ color: 0x9c0a12, emissive: 0xb00a14, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.15 }),
    },
  ],
  parts: [
    { bone: "forearmL", finish: "glow", build: () => join(...[-0.1, -0.07, -0.035, 0].map((z, index) => shard(0.034, 0.24 + (index % 2) * 0.04, 0.03, 5).rotateZ(-Math.PI / 2 - 0.12).translate(0.88, 1.47, z))) },
  ],
};

/* ---- his skills, in both forms ---- */

type Hand = Hands[number];
const bothHands = (hand: Hand): Hands => [hand, hand];
const [CLUTCHED, DRAWN, THRUST, WIDE, FLUNG, SPREAD]: Hand[] = [[-0.3, -0.25, 0.45], [0.35, -0.15, -0.35], [-0.15, 0.05, 1], [0.95, 0.1, 0.15], [0.6, 0.75, 0.15], [0.8, 0.45, 0.25]];
const SHOT: Hand = [0.05, 0.15, 0.95];

/** He draws back and pushes both hands forward, where the orb of blood starts after about 1.2 s. */
const GAZE: Move = {
  upper: "Spell_Simple_Idle_Loop",
  keys: [[0.35, { hands: bothHands(DRAWN), lean: -0.15 }], [0.95, { hands: bothHands(DRAWN), lean: -0.28 }], [1.2, { hands: bothHands(THRUST), lean: 0.3 }], [1.5, { hands: bothHands(THRUST), lean: 0.24 }], [1.85, {}]],
};

/** Inside of his shield he holds his arms wide, and throws with one hand after the other while the shards fly. */
function volley(from: number, to: number): Move {
  const wide = { lean: -0.1 };
  const throws = Array.from({ length: Math.floor((to - from) / 0.35) }, (_, index): Key => [from + (index + 1) * 0.35, { ...wide, hands: index % 2 ? [SHOT, SPREAD] : [SPREAD, SHOT] }]);
  return { upper: "Spell_Simple_Idle_Loop", keys: [[from * 0.7, { hands: bothHands(CLUTCHED), lean: 0.2 }], [from, { ...wide, hands: bothHands(SPREAD) }], ...throws, [to + 0.25, { ...wide, hands: bothHands(SPREAD) }], [to + 0.7, {}]] };
}

/** He curls up, and flings his arms up and out as the shards leave him. */
const rage = (release: number): Move => ({
  upper: "Spell_Simple_Idle_Loop",
  keys: [
    [0.4, { hands: bothHands(CLUTCHED), lean: 0.3 }], [release - 0.25, { hands: bothHands(CLUTCHED), lean: 0.4, shakes: 0.02 }],
    [release, { hands: bothHands(FLUNG), lean: -0.3 }], [release + 0.55, { hands: bothHands(FLUNG), lean: -0.22 }], [release + 1, {}],
  ],
});

const MOVES: Record<number, Move> = {
  34371: GAZE,
  34380: GAZE,
  34480: volley(0.6, 5),
  34440: volley(1.5, 6.3),
  34404: rage(1.25),
  34411: rage(1.8),
  /* Unstable: the change shakes him, until he rears up */
  34423: {
    upper: "Spell_Simple_Idle_Loop",
    keys: [
      [0.5, { hands: bothHands(CLUTCHED), lean: 0.4, shakes: 0.03 }], [2, { hands: bothHands(WIDE), lean: -0.15, shakes: 0.04 }],
      [3.2, { hands: bothHands(CLUTCHED), lean: 0.45, shakes: 0.04 }], [4.6, { hands: bothHands(CLUTCHED), lean: 0.5, shakes: 0.05 }],
      [5, { hands: bothHands(FLUNG), lean: -0.3, shakes: 0.02 }], [6, { hands: bothHands(FLUNG), lean: -0.25, shakes: 0.02 }], [6.65, {}],
    ],
  },
};

/** He starts as the man, and from 40 % on he is the abomination that the log lets him grow into. */
export class Matthias implements Body {
  readonly root = new Group();
  readonly height: number;
  private readonly forms: Humanoid[];

  constructor(scale: number, model: FigureModel) {
    this.forms = [MATTHIAS, ABOMINATION].map((costume) => dress(model, costume, scale, ["", ""], MOVES));
    this.forms[1].root.visible = false;
    this.root.add(...this.forms.map((form) => form.root));
    this.height = this.forms[0].height;
  }

  update(pose: ActorPose, elapsed: number): void {
    const isChanged = (pose.size ?? 1) > 1.2;
    this.forms.forEach((form, index) => (form.root.visible = (index === 1) === isChanged));
    this.forms[isChanged ? 1 : 0].update(pose, elapsed);
  }

  setOpacity(opacity: number): void {
    for (const form of this.forms) form.setOpacity(opacity);
  }
}
