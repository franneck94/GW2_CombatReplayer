/*
 * Minister Li and his guards, after docs/bosses/real_pics/Minister Li.png and the pictures of the wiki. All of them wear the armor of the Ministry of Security: an engraved
 * breastplate over a studded coat of leather, shoulders of several layers, puffed sleeves, a wide sash with a buckle, and a long coat that is open at the front.
 */
import type { BufferGeometry } from "three";
import { arm, cloth, hand, leg, MAN, ofArm, ofBone, ofSkirt, ofTorso, onArm, onTorso, pinned, shoe, torso, WOMAN, type Build, type Point, type Skin, type Weigh } from "../../figure/anatomy.ts";
import { hairOf, headOf, lock, raise, strands, type FaceStyle, type HeadFit } from "../../figure/face.ts";
import { carving, fabric, folded, leather, merged, metal, metalwork, solid, strap, twice } from "../../figure/garments.ts";
import { ball, box, plate, ring, rod, shard, tube, turned } from "../../figure/geometry.ts";
import { blend, bump, colored, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import { createRandom } from "../../arena/random.ts";
import type { Costume } from "../look.ts";
import { around as inCircle, both } from "../sculpture.ts";

type Pieces = [geometry: BufferGeometry, color: number, light?: number][];
const around = (u: number) => (u - 0.5) * Math.PI * 2;
const dim = (texel: Texel, light: number, more = 0): Texel => ({ ...texel, color: lit(texel.color, light), height: (texel.height ?? 0) + more });
/** The distance to the middle of the next of many equal steps, from -0.5 to 0.5 */
const step = (value: number) => value - Math.floor(value) - 0.5;

/* ---- the armor, of bronze and dark leather or all of iron ---- */

interface Metals {
  /** The large plates, their edges, the leather, the studs on it, and what winds around the lower arms */
  plate: Rgb;
  edge: Rgb;
  leather: Rgb;
  stud: Rgb;
  wraps: Rgb;
  /** Plates with ribs on the arms and shins, instead of leather with cords in a frame */
  isRibbed: boolean;
}

const [BELLY_LOW, BELLY_HIGH] = [1.08, 1.36];
const [BRACER_FROM, BRACER_TO] = [0.475, 0.715];
const [GREAVE_LOW, GREAVE_HIGH] = [0.075, 0.435];
const PLATE_HIGH = 1.462;
/** The lower edge of the breastplate is an arch. */
const arch = (angle: number) => 1.232 + 0.082 * Math.exp(-((angle / 0.62) ** 2)) + 0.012 * bump(angle, 0, 0.12, 1);
/** The flaps at the hips: where their front edge is at a height, and where they end */
const flapFront = (y: number) => mix(0.66, 0.1, smooth(0.86, 1.08, y) ** 0.8);
const flapEnd = (angle: number) => 0.868 + 0.06 * smooth(0.95, 0.5, angle) + 0.03 * smooth(1.3, 1.9, angle);

/** Square pieces of leather with a stud in each */
function studded(metals: Metals, x: number, y: number, u: number, v: number): Texel {
  const [sx, sy] = [step(x / 0.056) * 0.056, step(y / 0.05) * 0.05];
  const away = Math.sqrt(sx * sx + sy * sy);
  if (away < 0.0125) return metal(metals.stud, u * 3, v * 3, 1 - (away / 0.0125) ** 2 * 0.6 + 0.25 * line(away - 0.0075, 0.0015), { tarnish: 0.3 });
  const seam = Math.min(0.028 - Math.abs(sx), 0.025 - Math.abs(sy));
  const isNail = Math.abs(Math.abs(sx) - 0.021) + Math.abs(Math.abs(sy) - 0.018) < 0.0025;
  const base = leather(metals.leather, u * 3, v * 3, { worn: 0.4 });
  return dim(base, (0.5 + 0.6 * smooth(0, 0.006, seam)) * (1 - 0.35 * smooth(0.019, 0.0125, away)) * (isNail ? 1.7 : 1), 0.6 * smooth(0, 0.006, seam));
}
/** A rolled edge, if the place is near enough to it */
const edged = (texel: Texel, away: number, wide: number, color: Rgb, u: number, v: number): Texel => away < wide
  ? metal(color, u * 2, v * 2, 0.5 + 0.5 * Math.sin((limit(away / wide) * 0.85 + 0.1) * Math.PI), { tarnish: 0.3 })
  : dim(texel, 1 - 0.45 * smooth(wide * 1.9, wide, away));

/** The pictures of one set of armor. All who wear it share them. */
function armorOf(metals: Metals) {
  const { plate: main, edge, leather: hide } = metals;
  const corded = (u: number, v: number, x: number, y: number, rows: number, long: number): Texel => {
    /* cords across it with a zigzag between them */
    const row = step(y * rows);
    const zigzag = Math.abs(Math.abs(step(x / long * 3)) * 2 - 0.5 - row) / rows;
    const base = leather(blend(hide, rgb(0x4a3018), 0.55), u * 2, v * 2, { worn: 0.5 });
    if (Math.abs(Math.abs(row) - 0.5) / rows < 0.0065) return dim(leather(hide, u * 2, v * 2), 1.15 + 0.25 * Math.sin(x * 900 + y * 500), 0.8);
    return zigzag < 0.006 ? dim(leather(hide, u * 2, v * 2), 0.9, 0.5) : dim(base, 0.85);
  };
  const ribbed = (u: number, v: number, y: number, rows: number, from: number): Texel => y > from
    ? metal(main, u, v, 0.25 + 0.6 * carving(u * 1.5 - 0.25, v * 2.4, 2, 2))
    : metal(main, u, v, 0.25 + 0.75 * Math.sqrt(Math.abs(Math.sin(y * rows * Math.PI + 2.2 * Math.abs(u - 0.5)))));
  return {
    breast: once(() => painting(768, 320, (u, v) => {
      const [angle, high] = [around(u), (PLATE_HIGH - arch(around(u))) * (1 - v)];
      const low = (PLATE_HIGH - arch(angle)) * v;
      const isBand = high < 0.07;
      const ridge = line(high - 0.07, 0.003);
      const carved = isBand ? 0.4 * carving(u * 2.2 - 0.6, v, 2, 5) + 0.5 : carving(u * 3 - 1, v * 1.3, 3, 1);
      const scales = Math.abs(angle) < 1.1 && !isBand ? line(Math.sin(angle * 3.2) * 0.03 + 0.075 - high + 0.035, 0.011, 0.004) : 0;
      const height = limit(0.2 + 0.55 * carved + 0.45 * scales * (0.6 + 0.4 * Math.sin(angle * 90)) - 0.4 * ridge);
      return edged(metal(main, u * 2, v, height, { tarnish: 0.35 }), Math.min(low, high), 0.0095, edge, u, v);
    }, 7)),
    belly: once(() => painting(768, 256, (u, v) => studded(metals, around(u) * 0.14 + 0.028, mix(BELLY_LOW, BELLY_HIGH, v), u, v), 7)),
    flap: once(() => painting(512, 256, (u, v) => {
      const y = mix(0.85, 1.1, v);
      const angle = mix(flapFront(y), 2.5, u);
      const away = Math.min(v * 0.2, (angle - flapFront(y)) * 0.18, (2.5 - angle) * 0.18);
      const tile = studded(metals, angle * 0.185 + 0.006, y + 0.004, u, v);
      return away < 0.014 ? dim(leather(hide, u * 2, v * 2, { worn: 0.4 }), 0.95 + 0.6 * Math.sin(limit(away / 0.014) * Math.PI), 0.9) : dim(tile, 1 - 0.4 * smooth(0.024, 0.014, away));
    }, 7)),
    lame: once(() => painting(256, 128, (u, v) => {
      const away = Math.min(Math.min(u, 1 - u) * 0.14, (1 - v) * 0.07);
      const knob = Math.hypot((Math.abs(u - 0.5) - 0.24) * 0.14, (v - 0.55) * 0.07);
      if (knob < 0.006) return metal(rgb(0xa0a0a4), u, v, 1 - knob * 80);
      const base = metals.isRibbed ? metal(main, u, v, 0.55) : leather(hide, u, v, { worn: 0.5 });
      return dim(base, 0.8 + 0.7 * line(away - 0.003, 0.0035), line(away - 0.003, 0.004));
    }, 6)),
    shoulder: once(() => painting(256, 256, (u, v) => {
      const away = Math.min(Math.min(u, 1 - u) * 0.15, Math.min(v, 1 - v) * 0.11);
      const pattern = metals.isRibbed ? carving(u, v, 1.5, 3) : Math.max(line(step(v * 3 + Math.abs(u - 0.5) * 2), 0.1), line(Math.abs(u - 0.5) - 0.3, 0.05));
      const base = metals.isRibbed ? metal(main, u, v, 0.3 + 0.5 * pattern) : dim(leather(blend(edge, hide, 0.35), u, v), 0.9 - 0.5 * pattern, 0.5 * pattern);
      return edged(base, away, 0.011, edge, u, v);
    }, 6)),
    bracer: once(() => painting(384, 384, (u, v) => {
      const [side, x] = [Math.abs(u - 0.5) * 2, mix(BRACER_FROM, BRACER_TO, v)];
      /* the plate is on the outer side, and cloth winds around the rest */
      const open = (0.56 - side) * 0.13;
      if (open < 0) { const turn = step(v * 7 + u * 2); return turn < -0.1 ? folded(fabric(metals.wraps, u * 2, v, { worn: 0.3 }), Math.sin(v * 90 + u * 20) * 0.5 + 0.5, 0.5) : dim(leather(hide, u, v), 0.8); }
      return edged(metals.isRibbed ? ribbed(u, 1 - v, 1 - v, 11, 0.78) : corded(u, v, (u - 0.5) * 0.3, x, 20, 0.17), Math.min(open, v * 0.24, (1 - v) * 0.24), 0.0095, edge, u, v);
    }, 7)),
    greave: once(() => painting(384, 512, (u, v) => {
      const [side, y] = [Math.abs(u - 0.5) * 2, mix(GREAVE_LOW, GREAVE_HIGH, v)];
      const open = (0.5 - side) * 0.3;
      if (open < 0) return metals.isRibbed ? dim(leather(main, u, v), 0.7 + 0.2 * Math.sin(y * 210)) : folded(fabric(rgb(0x55555c), u * 2, v, { worn: 0.3 }), Math.sin(y * 70 + u * 9) * 0.5 + 0.5, 0.35);
      const isToe = y < 0.15;
      const base = metals.isRibbed ? ribbed(u, v, v, 15, 0.72) : isToe ? metal(edge, u, v, 0.5) : Math.abs(u - 0.5) < 0.013 ? metal(edge, u, v, 0.8) : y > 0.395 ? leather(blend(hide, edge, 0.3), u, v) : corded(u, v, (u - 0.5) * 0.36, y, 16, 0.18);
      return edged(base, Math.min(open, v * 0.36, (1 - v) * 0.36), 0.01, edge, u, v);
    }, 7)),
    glove: once(() => painting(128, 128, (u, v) => dim(leather(hide, u, v, { worn: 0.45 }), 0.95))),
    belt: once(() => painting(768, 96, (u, v) => {
      const [x, rim] = [step(u * 17 + 0.5), Math.min(v, 1 - v) * 0.066];
      const mark = Math.abs(x) * 0.055 + Math.abs(v - 0.5) * 0.066 * 0.75;
      if (mark < 0.014) return metal(metals.isRibbed ? main : edge, u * 4, v, 0.5 + 0.5 * line(mark - 0.011, 0.003));
      return dim(leather(hide, u * 6, v, { worn: 0.4 }), 0.9 + 0.5 * line(rim - 0.004, 0.003), 0.4 * line(rim - 0.004, 0.003));
    }, 6)),
  };
}
const BRONZE = armorOf({ plate: rgb(0xb07a3c), edge: rgb(0xc8913c), leather: rgb(0x3a3638), stud: rgb(0xc2a040), wraps: rgb(0x8a6c3e), isRibbed: false });
const IRON = armorOf({ plate: rgb(0x6a6e78), edge: rgb(0x848a94), leather: rgb(0x3c3e46), stud: rgb(0x98a0ac), wraps: rgb(0x50525c), isRibbed: true });
const DARK_IRON = armorOf({ plate: rgb(0x5a6058), edge: rgb(0x767c70), leather: rgb(0x363a36), stud: rgb(0x8a9290), wraps: rgb(0x4a4e48), isRibbed: true });

/* ---- the clothes ---- */

interface Clothes {
  shape: Build;
  armor: ReturnType<typeof armorOf>;
  coat: number;
  /** The braid along the edges of the coat, and the fringe at its end */
  braid: number;
  fringe: [light: number, dark: number];
  /** A wide band with curls above the fringe */
  hasBand?: boolean;
  sleeves: number;
  trousers: number;
  /** Flowers and curls that are woven into the trousers and the coat */
  weave: number;
  sash: number;
  shoes: [color: number, pattern: number];
  buckle: [outer: number, inner: number];
  /** The stones that hang from the flaps */
  charms?: number;
  /** Without gloves on them */
  fingers?: number;
}

const HEM = 0.375;
/** How far the front edge of the coat is from the middle. The left half lies over the right one. */
const coatEdge = (y: number, isLeft: boolean) => isLeft ? mix(0.66, -0.22, smooth(0.3, 1.1, y)) : mix(-0.5, 0.14, smooth(0.3, 1.1, y));
/** On the hips, and below them like a cone */
const onHips = (shape: Build, angle: number, y: number, lift: number, flare = 0.27): Point => { const [x, , z] = onTorso(shape, angle, Math.max(y, 0.93), lift + Math.max(0, 0.93 - y) * flare + 0.034 * bump(Math.abs(Math.sin(angle)) - 0.9, y - 0.835, 0.75, 0.11)); return [x, y, z]; };
/** Something that looks to the front is put on the body, and looks away from it */
const put = (shape: Build, geometry: BufferGeometry, angle: number, y: number, lift: number, tilt = 0) => { const [x, up, z] = onHips(shape, angle, y, lift); return geometry.rotateX(tilt).rotateY(angle * 0.92).translate(x, up, z); };
/** Curls in a row, for a length along the edge and a height from 0 to 1 */
function curls(x: number, v: number): number {
  const [side, up] = [step(x), v - 0.5];
  const turned = Math.floor(x) % 2 ? 1 : -1;
  const [dx, dy] = [side * 1.5, up * turned];
  const away = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) / (Math.PI * 2);
  return Math.max(line(step(away * 3.1 - angle), 0.17, 0.08) * smooth(0.62, 0.54, away), line(up * turned + 0.38, 0.07, 0.04) * smooth(0.25, 0.4, Math.abs(side)));
}

/** Closes the sleeve at the shoulder, which comes out of the breastplate when an arm aims */
const sleeveEnd = (shape: Build) => cloth(44, 6, (u, v) => {
  const size = shape.arm(0.195);
  const [, y, z] = onArm(shape, around(u), 0.195, v * (size + 0.018) - size);
  return [0.195 - 0.05 * Math.sqrt(1 - v * v), y, z];
}, ofArm, true);

function clothesOf(style: Clothes): Skin[] {
  const { shape, armor, fingers } = style;
  const [coat, braid, sleeve, pants, weave, sash] = [style.coat, style.braid, style.sleeves, style.trousers, style.weave, style.sash].map(rgb);
  const fringe = style.fringe.map(rgb);
  /* a breastplate does not follow the body below it */
  const plain: Build = { ...shape, torso: (angle, y) => (shape === WOMAN ? 0.024 * Math.exp(-((angle / 1.0) ** 4) - ((y - 1.32) / 0.1) ** 4) : 0.006) };
  const cord = (along: number, away: number, wide: number, u: number, v: number): Texel => dim(fabric(braid, u * 4, v * 4), 0.55 + 0.55 * Math.sin(limit(away / wide) * Math.PI) * (0.65 + 0.35 * Math.sin(along * 620)), 0.9);
  const halfCoat = (isLeft: boolean) => once(() => painting(640, 512, (u, v) => {
    const y = mix(HEM, 1.1, v);
    const from = coatEdge(y, isLeft);
    const away = u * (Math.PI - Math.abs(from)) * (0.15 + 0.27 * Math.max(0, 0.93 - y));
    const along = u * 2.6;
    const up = y - HEM;
    if (up < 0.036) { const part = step(along / 0.021); return dim(fabric(part > 0 ? fringe[0] : fringe[1], u * 4, v * 4), (0.6 + 0.7 * smooth(0.5, 0.2, Math.abs(Math.abs(part) - 0.25) * 2)), 0.5 * Math.abs(Math.sin((along / 0.021) * Math.PI * 2))); }
    if (up < 0.05) return cord(along, up - 0.036, 0.014, u, v);
    if (away < 0.017) return cord(y, away, 0.017, u, v);
    if (style.hasBand && up < 0.135) {
      const thread = curls(along / 0.085, (up - 0.05) / 0.085);
      return up > 0.124 ? cord(along, up - 0.124, 0.011, u, v) : blendTexel(fabric(coat, u * 4, v * 4), fabric(braid, u * 4, v * 4, { worn: 0.4 }), thread);
    }
    /* eyelets beside the edge */
    const [ex, ey] = [away - 0.058, step(y / 0.085) * 0.085];
    const hole = Math.hypot(ex, ey);
    if (hole < 0.0085 && y < 0.95) return hole < 0.0035 ? { color: [14, 12, 12], rough: 0.9 } : metal(blend(braid, rgb(0x8a8a90), 0.4), u, v, 1 - Math.abs(hole - 0.006) * 200);
    const wave = Math.hypot(step(along / 0.11 + (Math.floor(y / 0.035) % 2) * 0.5) * 0.11, step(y / 0.035) * 0.035 + 0.0175);
    const fold = Math.sin(u * 24 + Math.sin(v * 3) * 0.6) * 0.5 + 0.5;
    const base = folded(fabric(coat, u * 3, v * 3, { worn: 0.25 }), fold, 0.35);
    return dim({ ...base, color: blend(base.color, weave, 0.14 * line(step(wave / 0.013), 0.16, 0.1)) }, 1 - 0.5 * smooth(0.03, 0.017, away));
  }, 7));
  const silk = (color: Rgb, folds: number) => once(() => painting(320, 320, (u, v) => {
    const fold = Math.sin(u * folds + Math.sin(v * 7 + u * 5) * 2.2 + spots(u, v, 4) * 3) * 0.5 + 0.5;
    const base = folded(fabric(color, u, v, { worn: 0.3 }), fold, 0.7);
    return { ...base, color: blend(base.color, lit(color, 1.5), 0.3 * fold ** 5), rough: 0.5 };
  }, 7));
  const trousers = once(() => painting(320, 320, (u, v) => {
    const fold = Math.sin(u * 44 + Math.sin(v * 9) * 1.6) * 0.5 + 0.5;
    const thread = smooth(0.55, 0.8, carving(u * 3, v * 2, 3, 4)) * smooth(0.2, 0.5, spots(u, v, 5, 3));
    const base = folded(fabric(pants, u, v, { worn: 0.25 }), fold, 0.5);
    return { ...base, color: blend(base.color, weave, 0.3 * thread), rough: 0.6 };
  }, 6));
  const cloths = { sash: once(() => painting(96, 512, (u, v) => {
    const fold = Math.sin(u * 21 + Math.sin(v * 19) * 1.3) * 0.5 + 0.5;
    const base = folded(fabric(sash, u, v * 5, { worn: 0.3 }), fold, 0.8);
    return { ...base, color: blend(base.color, lit(sash, 1.35), 0.35 * fold ** 4), rough: 0.55 };
  }, 7)) };
  const shoes = once(() => painting(192, 192, (u, v) => {
    const side = Math.abs(u - 0.5);
    if (side > 0.455) return { color: [34, 26, 24], rough: 0.8 };
    const thread = smooth(0.4, 0.7, carving(u * 2 - 0.5, v * 1.6, 2, 6)) * smooth(0.5, 0.75, v) * smooth(0.3, 0.2, side);
    const base = fabric(rgb(style.shoes[0]), u, v, { worn: 0.35 });
    return dim({ ...base, color: blend(base.color, rgb(style.shoes[1]), 0.75 * thread) }, 1 - 0.4 * line(side - 0.36, 0.02), thread * 0.4);
  }, 5));
  const [outer, inner] = style.buckle;
  const diamond = (size: number, thick: number) => plate([[0, size], [size * 0.94, 0], [0, -size], [-size * 0.94, 0]], thick, 0.004);
  const hips: Weigh = pinned(ofTorso, [0, 1.09, 0.1]);
  const band = (path: [number, number][], width: number | ((part: number) => number), lift: number) => strap(shape, { path, width, lift, thick: 0.012, rows: 84, columns: 12 });

  return [
    { build: () => torso(shape, { from: 1.0, to: 1.505, columns: 72, rows: 40, lift: 0.005 }), material: paintedWith(silk(coat, 12)) },
    { build: () => torso(plain, { from: BELLY_LOW, to: BELLY_HIGH, columns: 84, rows: 20, lift: 0.012 }), material: paintedWith(armor.belly) },
    { build: () => cloth(108, 30, (u, v) => { const angle = around(u); const y = mix(arch(angle), PLATE_HIGH, v); return onTorso(plain, angle, y, 0.03 - 0.014 * smooth(1.4, PLATE_HIGH, y) + 0.006 * bump(0, v, 1, 0.07)); }, ofTorso, true), material: paintedWith(armor.breast) },
    /* arms */
    { build: () => merged(twice([arm(shape, { from: 0.195, to: 0.495, columns: 44, rows: 36, lift: (angle, x) => mix(0.01, 0.05, smooth(0.22, 0.41, x)) * smooth(0.497, 0.43, x) + 0.008 + 0.005 * Math.sin(angle * 7 + x * 22) * smooth(0.2, 0.3, x) }), sleeveEnd(shape)])), material: paintedWith(silk(sleeve, 30)) },
    { build: () => merged(twice([arm(shape, { from: BRACER_FROM - 0.01, to: BRACER_TO, columns: 64, rows: 24, lift: (angle) => 0.008 + 0.01 * smooth(1.85, 1.7, Math.abs(angle)) })])), material: paintedWith(armor.bracer) },
    { build: () => merged(twice(fingers === undefined ? hand(shape, 0.003) : hand(shape, 0.003).slice(0, 1))), material: paintedWith(armor.glove) },
    ...(fingers === undefined ? [] : [{ build: () => merged(twice(hand(shape).slice(1))), material: paintedWith(once(() => painting(32, 64, (_, v) => (v < 0.36 ? { color: [40, 37, 38], rough: 0.6 } : { color: lit(rgb(fingers), 1 - 0.3 * line(v - 0.36, 0.05)), rough: 0.55 })))) }]),
    {
      /* three layers that hang over the upper arm */
      build: () => merged(twice([0, 1, 2].map((index) => cloth(20, 6, (u, v) => {
        const angle = mix(-1.25, 1.25, u) * (1 - 0.07 * index);
        return onArm(shape, angle, 0.19 + index * 0.05 + v * 0.07, 0.022 + index * 0.006 + 0.018 * v + 0.006 * Math.abs(Math.sin(angle)));
      }, pinned(ofArm, [0.3, 1.44, 0]))))),
      material: paintedWith(armor.lame),
    },
    {
      build: () => merged(twice([cloth(20, 14, (u, v) => {
        /* from the neck over the shoulder, bent up at its outer end */
        const [along, side] = [v, u * 2 - 1];
        return [mix(0.1, 0.258, along), 1.528 - 0.026 * along ** 2 + 0.014 * smooth(0.75, 1, along) - 0.05 * Math.abs(side) ** 2.4, -0.052 + side * mix(0.078, 0.092, along)];
      }, pinned(ofTorso, [0.16, 1.44, -0.04]))])),
      material: paintedWith(armor.shoulder),
    },
    /* the coat below the belt, and the flaps over it */
    ...both((side) => ({
      build: () => cloth(64, 36, (u, v) => { const y = mix(HEM, 1.1, v); const angle = mix(coatEdge(y, side > 0), side * (Math.PI + 0.06), u); return onHips(shape, angle, y, (side > 0 ? 0.021 : 0.014) + 0.007 * Math.sin(u * 24 + Math.sin(v * 3) * 0.6) * (1 - v)); }, ofSkirt(0.8)),
      material: paintedWith(halfCoat(side > 0)),
    })),
    { build: () => merged(twice([cloth(40, 18, (u, v) => { const y = mix(0.85, 1.1, v); const angle = mix(flapFront(y), 2.5, u); return onHips(shape, angle, mix(flapEnd(angle), 1.1, v), 0.034 + 0.01 * (1 - v)); }, ofSkirt(0.5))])), material: paintedWith(armor.flap) },
    { build: () => merged([band([[-3.2, 1.2], [-1.6, 1.195], [-0.5, 1.2], [0.1, 1.188], [0.8, 1.205], [1.9, 1.19], [3.2, 1.2]], (part) => 0.044 + 0.012 * Math.sin(part * 17), 0.03), band([[-3.2, 1.07], [-1.5, 1.045], [-0.6, 1.07], [0.2, 1.072], [1.0, 1.03], [1.9, 1.0], [3.2, 1.06]], (part) => 0.07 + 0.014 * Math.sin(part * 13), 0.045), band([[-3.1, 1.05], [-1.9, 1.03], [-1.0, 1.02], [-0.2, 1.05], [0.6, 1.083], [1.6, 1.06], [3.1, 1.05]], (part) => 0.05 + 0.01 * Math.sin(part * 15), 0.04)]), material: paintedWith(cloths.sash) },
    { build: () => torso(plain, { from: 1.095, to: 1.166, columns: 84, rows: 6, lift: 0.032 }), material: paintedWith(armor.belt) },
    metalwork(() => [
      solid([
        ...([[0.083, 0.012, 0, outer], [0.066, 0.016, 0.003, inner], [0.044, 0.02, 0.004, outer], [0.032, 0.024, 0.004, inner], [0.016, 0.028, 0.005, outer]] as const).map(([size, thick, out, color]): Pieces[number] => [put(shape, diamond(size, thick), 0, 1.118, 0.06 + out), color]),
        ...both((side): Pieces => [[put(shape, ring(0.017, 0.0055).translate(side * 0.085, 0.014, 0), 0, 1.118, 0.052), outer], [put(shape, ring(0.014, 0.005).translate(side * 0.083, -0.018, 0), 0, 1.118, 0.052), outer], [put(shape, ball(0.009, 2).translate(side * 0.085, 0.014, 0), 0, 1.118, 0.054), outer]]).flat(),
      ], hips),
      ...(style.charms === undefined ? [] : twice([0.78, 1.12].map((angle) => solid([
        [put(shape, rod(0.0022, 0.0022, 0.05, 5).translate(0, 0.022, 0), angle, flapEnd(angle) - 0.026, 0.05), 0x3a3638],
        [put(shape, ring(0.008, 0.0028), angle, flapEnd(angle) - 0.03, 0.05), 0x8a4a26], [put(shape, shard(0.032, 0.068, 0.014, 6).rotateZ(Math.PI), angle, flapEnd(angle) - 0.062, 0.05), style.charms!],
      ], pinned(ofSkirt(0.5), [0.1, 0.88, 0.1]))))),
    ], 0.36, 0.5),
    /* legs */
    { build: () => merged(twice([leg(shape, { from: 0.37, to: 0.97, columns: 44, rows: 44, lift: (angle, y) => 0.012 + 0.045 * bump(0, y - 0.5, 1, 0.13) + 0.005 * Math.sin(angle * 9 + y * 14) * smooth(0.9, 0.6, y) - 0.03 * smooth(0.41, 0.37, y) })])), material: paintedWith(trousers) },
    { build: () => torso(shape, { from: 0.81, to: 1.04, columns: 40, rows: 10, lift: 0.006 }), material: paintedWith(trousers) },
    { build: () => merged(twice([leg(shape, { from: GREAVE_LOW, to: GREAVE_HIGH, columns: 64, rows: 36, lift: (angle, y) => 0.01 + smooth(1.65, 1.5, Math.abs(angle)) * (0.01 + 0.014 * smooth(0.38, 0.435, y)) + 0.006 * smooth(0.12, 0.075, y) })])), material: paintedWith(armor.greave) },
    { build: () => merged([...twice(shoe({ heel: 0.013, wide: 1.2, toe: 0.182 })), ...twice([cloth(14, 10, (u, v) => { const angle = around(u); const size = mix(0.022, 0.003, v ** 0.8); return [0.093 + Math.sin(angle) * size * 1.3, 0.024 + 0.034 * v ** 1.6 + Math.cos(angle) * size * 0.8, 0.155 + 0.045 * v - 0.006 * v ** 3]; }, pinned((x) => [[x > 0 ? "toeL" : "toeR", 1]], [0.1, 0, 0.15]), true)])]), material: paintedWith(shoes) },
  ];
}
const blendTexel = (from: Texel, to: Texel, part: number): Texel => ({ color: blend(from.color, to.color, part), height: mix(from.height ?? 0, (to.height ?? 0) + 0.6, part), rough: from.rough });

/* ---- heads ---- */

/** Something hard on the head, at the places of the face in face.ts */
const headwear = (pieces: () => Pieces, roughness: number, metalness: number, fit?: HeadFit): Skin => ({
  build: () => {
    const geometry = solid(pieces(), ofBone("head"));
    const { position } = geometry.attributes;
    const turn = raise(fit);
    for (let index = 0; index < position.count; index++) position.setXYZ(index, ...turn([position.getX(index), position.getY(index), position.getZ(index)]));
    return geometry;
  },
  material: colored(roughness, metalness),
});
/** From the chest up into the head, with a shadow below the jaw */
const neckOf = (color: number, wide: number): Skin => ({
  build: () => cloth(32, 14, (u, v) => {
    const angle = around(u);
    const size = wide * (1 + 0.28 * smooth(0.35, 0, v));
    return [Math.sin(angle) * size, mix(1.45, 1.635, v), Math.cos(angle) * size * 1.04 + mix(-0.022, 0.004, v)];
  }, (x, y, z) => ofTorso(x * 0.3, y, z), true),
  material: paintedWith(once(() => painting(64, 64, (u, v) => ({ color: blend(rgb(color), lit(rgb(color), 0.5), 0.75 * smooth(0.55, 0.85, v) + 0.12 * line(Math.abs(u - 0.5) - 0.09, 0.03)), rough: 0.55 })))),
});
/** The two halves of a collar that cross each other at the throat, close around a neck and open below the chin */
const collarOf = (color: number, wide: number): Skin => ({
  build: () => merged(both((side) => cloth(40, 10, (u, v) => {
    const angle = side * mix(-0.42, Math.PI + 0.1, u);
    const front = smooth(0.3, 1, Math.cos(angle));
    const radius = wide + mix(0.022, 0.009, v) + (side > 0 ? 0.004 : 0);
    return [Math.sin(angle) * radius * (1 - 0.25 * front * (1 - v)), mix(1.47 - 0.012 * front, 1.562 - 0.058 * bump(u, 0, 0.2, 1), v), Math.cos(angle) * radius - 0.02 + 0.014 * v + 0.026 * front * (1 - v)];
  }, (x, _, z) => ofTorso(x * 0.3, 1.49, z)))),
  material: paintedWith(once(() => painting(128, 64, (u, v) => dim(fabric(rgb(color), u, v, { worn: 0.1 }), 1 - 0.25 * line(Math.min(v, 1 - v) - 0.12, 0.02))))),
});
/** A black ribbon from the temples to a knot below the chin */
const ribbon = (fit?: HeadFit): Skin => headwear(() => [
  ...both((side): Pieces[number] => [tube([[side * 0.072, 1.7, 0.03], [side * 0.069, 1.65, 0.034], [side * 0.052, 1.61, 0.052], [side * 0.022, 1.588, 0.078], [0, 1.583, 0.086]], [0.0028, 0.0032, 0.0032, 0.0032, 0.003], 6), 0x141216]),
  ...both((side): Pieces[number] => [tube([[0, 1.583, 0.088], [side * 0.012, 1.572, 0.1], [side * 0.006, 1.53, 0.106], [side * 0.009, 1.49, 0.108]], [0.004, 0.0035, 0.0035, 0.002], 6), 0x141216]),
], 0.8, 0, fit);

/** Hair that is combed back to a knot, from a line on the forehead */
function combed(tie: Point, isLong: boolean): BufferGeometry[] {
  const random = createRandom(23);
  const locks: BufferGeometry[] = [];
  const add = (path: Point[], wide: number, more: Partial<Parameters<typeof lock>[1]> = {}) => locks.push(lock(path, { wide: wide * (0.9 + random() * 0.25), phase: random() * 6, window: random(), wave: 0.001, ...more }));
  for (const layer of [0, 1]) for (let index = 0; index < 44; index++) {
    const angle = ((index + random() * 0.5) / 44) * Math.PI * 2;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const front = smooth(0.35, 0.85, z);
    const more = layer * 0.003 + random() * 0.002;
    const low = mix(mix(1.655, 1.71, smooth(-0.6, 0.35, z)), 1.772 - 0.01 * Math.abs(x), front);
    add([[x * (0.075 + more), low, z * mix(0.087, 0.09, front) - 0.004], [x * (0.0715 + more), mix(low, 1.818, 0.55), z * 0.08 - 0.007], [x * (0.045 + more), 1.829 + more, z * 0.05 + tie[2] * 0.35], [tie[0] + x * 0.008, tie[1], tie[2] + z * 0.008]], 0.0165, { from: front > 0.5 ? 0.7 : 0.3, pointed: 0.95, rows: 14 });
  }
  /* the knot */
  for (let index = 0; index < 16; index++) { const angle = (index / 16) * Math.PI * 2; const [x, z] = [Math.cos(angle), Math.sin(angle)]; add([[tie[0], tie[1] - 0.012, tie[2]], [tie[0] + x * 0.028, tie[1] + 0.004, tie[2] + z * 0.028], [tie[0] + x * 0.022, tie[1] + 0.026, tie[2] + z * 0.022], [tie[0], tie[1] + 0.032, tie[2]]], 0.011, { rows: 9, pointed: 0.95 }); }
  if (isLong) for (const layer of [0, 1]) for (let index = 0; index < 30; index++) {
    const angle = mix(1.52, Math.PI * 2 - 1.52, (index + random() * 0.6) / 30);
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const out = 0.006 * layer + random() * 0.004;
    add([[x * 0.07, 1.77, z * 0.082 - 0.012], [x * (0.081 + out), 1.7, z * (0.092 + out) - 0.014], [x * (0.09 + out), 1.6, z * (0.094 + out) - 0.022], [x * (0.1 + out), 1.5, z * (0.1 + out) - 0.04], [x * (0.1 + out), 1.4 + random() * 0.04, z * 0.1 - 0.058]], 0.014, { wave: 0.003, pointed: 0.8 });
  }
  return locks;
}
const BLACK_HAIR = strands(0x050507, 0x2c2a30, 0.42);

/** A moustache, and a small beard on the chin */
const bearded = (color: number): FaceStyle["paint"] => (x, y, z, skin) => {
  if (z < 0.03) return skin;
  const side = Math.abs(x);
  const hairs = 0.75 + 0.25 * Math.sin(x * 2400 + y * 900);
  const lip = line(y - (1.6485 - 0.0085 * (side / 0.027) ** 2), 0.0034, 0.002) * smooth(0.031, 0.026, side) * smooth(0.0008, 0.003, side);
  const chin = bump(x, y - 1.611, 0.0085, 0.011) + 0.6 * bump(x, y - 1.624, 0.004, 0.005);
  return blend(skin, rgb(color), limit((lip + chin * 1.2) * hairs));
};
/** What makes the beard stand out */
const beard = (color: number, fit?: HeadFit): Skin => headwear(() => [
  ...both((side): Pieces[number] => [tube([[side * 0.002, 1.6495, 0.1055], [side * 0.013, 1.648, 0.1025], [side * 0.024, 1.6425, 0.093], [side * 0.029, 1.634, 0.085]], [0.0022, 0.0034, 0.0026, 0.0006], 6), color]),
  [tube([[0, 1.618, 0.094], [0, 1.606, 0.0965], [0, 1.592, 0.094], [0, 1.58, 0.09]], [0.004, 0.0082, 0.006, 0.0008], 7), color],
], 0.9, 0, fit);

/** A helmet with a flat brim and a crest like spread wings with a stone in it */
const helmet = (metalColor: number, brim: number, trim: number, stone: number): Pieces => ([
  [turned([[0.094, 1.765], [0.097, 1.79], [0.09, 1.825], [0.07, 1.856], [0.04, 1.876], [0.012, 1.884], [0, 1.885]], 30).scale(1, 1, 1.06), metalColor],
  [turned([[0.085, 1.77], [0.12, 1.765], [0.152, 1.757], [0.154, 1.752], [0.12, 1.757], [0.085, 1.76]], 36), brim],
  ...inCircle(34, (angle): Pieces[number] => [rod(0.0052, 0.0052, 0.018, 6).translate(Math.sin(angle) * 0.1, 1.778, Math.cos(angle) * 0.1), trim]),
  [ring(0.1, 0.0035).rotateX(Math.PI / 2).translate(0, 1.789, 0), metalColor], [shard(0.016, 0.11, 0.02, 4).translate(0, 1.85, 0.096), metalColor], [tube([[0, 1.8, 0.1], [0, 1.855, 0.085], [0, 1.895, 0.03]], [0.006, 0.008, 0.004], 6), metalColor],
  ...both((side): Pieces => [0, 1, 2].map((index): Pieces[number] => [plate([[0, 0], [0.03, 0.008], [0.058, 0.03 + index * 0.004], [0.066 - index * 0.008, 0.062], [0.048, 0.036], [0.022, 0.022]], 0.006, 0.003).scale(side, 1, 1).rotateZ(side * index * 0.34).rotateY(side * 0.32).translate(side * 0.006, 1.786 + index * 0.006, 0.1 - index * 0.003), metalColor])).flat(),
  [shard(0.026, 0.03, 0.014, 4).translate(0, 1.795, 0.108), stone, 1.5],
] as Pieces).map(([geometry, color, light]): Pieces[number] => [geometry.translate(0, 0.016, -0.004), color, light]);
/** Feathers, each from a place to another one */
const feathers = (from: Point, ends: Point[], wide: number, color: number): Pieces => ends.map((to, index) => {
  const middle: Point = [mix(from[0], to[0], 0.5), mix(from[1], to[1], 0.5) + 0.03, mix(from[2], to[2], 0.5)];
  return [tube([from, middle, to], [wide * 0.3, wide, wide * 0.15], 6), color, 0.8 + (index % 3) * 0.25];
});

const FIT = { wide: 1.06, raised: 0.28 };
const LI_TIE: Point = [0, 1.836, -0.022];
const LI_HEAD: Skin[] = [
  ...headOf({ skin: 0xc08a66, lips: 0xa8685a, iris: 0x38241a, irisLight: 0x6a4a34, brows: 0x17110f, male: 1, ears: true, makeUp: [0x3a2620, 0.25], paint: bearded(0x17110f), fit: FIT }),
  hairOf(() => combed(LI_TIE, true), BLACK_HAIR, FIT), ribbon(FIT), beard(0x17110f, FIT), neckOf(0xc08a66, 0.057), collarOf(0xe8ecf0, 0.057),
  headwear(() => [
    /* a small crown around the knot, and two pins through it that bend up */
    ...inCircle(20, (angle): Pieces[number] => [box(0.0085, 0.034, 0.005).translate(0, 0, 0.033).rotateX(0.12).rotateY(angle).translate(0, LI_TIE[1] + 0.017, LI_TIE[2]), 0xb8472a]),
    ...[0.002, 0.03].map((up): Pieces[number] => [ring(0.033, 0.0035).rotateX(Math.PI / 2).translate(0, LI_TIE[1] + up, LI_TIE[2]), 0xc85a34]),
    ...both((side): Pieces[number] => [tube([[side * -0.03, LI_TIE[1] + 0.014, LI_TIE[2]], [side * 0.05, LI_TIE[1] + 0.014, LI_TIE[2]], [side * 0.068, LI_TIE[1] + 0.03, LI_TIE[2]], [side * 0.073, LI_TIE[1] + 0.066, LI_TIE[2]]], [0.0035, 0.0035, 0.0032, 0.0012], 7), 0x59646c]),
  ], 0.45, 0.4, FIT),
];

const HOOD = (u: number, v: number): Point => {
  /* open at the face, and in thick folds around the neck */
  const open = 0.045 + 0.07 * smooth(0.42, 0.66, v);
  const angle = around(u < 0.5 ? mix(0, 0.5 - open, u * 2) : mix(0.5 + open, 1, (u - 0.5) * 2));
  const y = mix(1.43, 1.79, v);
  const [wide, deep] = [curve([[1.43, 0.128], [1.5, 0.112], [1.56, 0.104], [1.63, 0.094], [1.72, 0.094], [1.79, 0.088]])(y), curve([[1.43, 0.11], [1.5, 0.108], [1.57, 0.115], [1.63, 0.111], [1.72, 0.106], [1.79, 0.096]])(y)];
  const fold = 0.006 * Math.sin(y * 105 + Math.cos(angle) * 2.4) * smooth(1.66, 1.58, y);
  return [Math.sin(angle) * (wide + fold), y, Math.cos(angle) * (deep + fold) - 0.008];
};
const hoodOf = (color: number, fit: HeadFit): Skin[] => {
  const picture = once(() => painting(256, 256, (u, v) => { const edge = Math.abs(u - 0.5); const fold = Math.sin(v * 38 + Math.cos(u * 6.3) * 2.4) * 0.5 + 0.5; return edge < 0.03 ? dim(fabric(rgb(color), u, v), 1.1 + 0.3 * Math.sin(v * 260), 0.7) : folded(fabric(rgb(color), u, v, { worn: 0.35 }), fold, 0.75 * smooth(0.75, 0.55, v)); }, 7));
  /* it is closed below the chin */
  const scarf = () => cloth(48, 16, (u, v) => { const angle = around(u); const y = mix(1.425, 1.585, v); const fold = 0.007 * Math.sin(y * 105 + Math.cos(angle) * 2.4); return [Math.sin(angle) * (mix(0.135, 0.1, v) + fold), y - 0.012 * Math.max(0, Math.cos(angle)) * v, Math.cos(angle) * (mix(0.118, 0.108, v) + fold) - 0.004]; }, (x, _, z) => ofTorso(x * 0.3, 1.5, z), true);
  return [hairOf(() => [cloth(96, 36, HOOD, ofBone("head"))], picture, fit), { build: scarf, material: paintedWith(picture) }];
};
const ENFORCER_HEAD: Skin[] = [
  ...headOf({ skin: 0xd8a88c, lips: 0xb07868, iris: 0x2c1c16, irisLight: 0x5a4030, brows: 0x120d0c, male: 0.9, paint: bearded(0x1a1312), fit: FIT }),
  ...hoodOf(0x7a0a10, FIT),
  headwear(() => [...helmet(0x34363c, 0x26262b, 0x5a1a22, 0x3ab4f0), [shard(0.016, 0.09, 0.016, 5).translate(0, 1.915, 0), 0x34363c]], 0.42, 0.6, FIT),
  headwear(() => feathers([-0.08, 1.79, -0.02], [[-0.25, 1.77, -0.07], [-0.235, 1.72, -0.1], [-0.2, 1.68, -0.11], [-0.25, 1.82, -0.1], [-0.18, 1.65, -0.08]], 0.014, 0x8e1216), 0.85, 0, FIT),
];

const WOMAN_FIT = { wide: 1.1, raised: 0.28 };
const FAIR = { skin: 0xe6c6b6, lips: 0xbe6a72, iris: 0x2c211c, irisLight: 0x5c4a3e, brows: 0x1c1412, makeUp: [0x3a2a28, 0.45] as [number, number], ears: true, fit: WOMAN_FIT };
const SNIPER_HEAD: Skin[] = [...headOf(FAIR), hairOf(() => combed([0, 1.79, -0.092], false), BLACK_HAIR, WOMAN_FIT), neckOf(0xe6c6b6, 0.046), collarOf(0xdce4ec, 0.046)];
const MINDBLADE_HEAD: Skin[] = [
  ...SNIPER_HEAD, ribbon(WOMAN_FIT),
  headwear(() => helmet(0xa4703a, 0x17161a, 0x8a4a26, 0x38d888), 0.38, 0.65, WOMAN_FIT),
  headwear(() => [
    /* horse hair on a tall pin */
    [rod(0.005, 0.003, 0.2, 6).translate(0, 1.97, -0.005), 0x6a4a28],
    ...Array.from({ length: 16 }, (_, index): Pieces[number] => { const angle = index * 2.4; const out = Math.sqrt((index + 0.5) / 16) * 0.024; const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out]; return [tube([[x * 0.3, 1.885, z * 0.3 - 0.005], [x, 1.95, z - 0.008], [x * 1.1, 2.02, z - 0.012], [x * 0.5, 2.06 - out, z * 0.6 - 0.014]], [0.004, 0.0085, 0.0085, 0.001], 5), 0x5e0c14, 0.75 + (index % 4) * 0.18]; }),
    /* beads that hang from the brim to below the chin */
    ...both((side): Pieces => Array.from({ length: 22 }, (_, index): Pieces[number] => { const part = index / 21; return [ball(0.0056, 1).translate(side * mix(0.096, 0.012, part ** 2.2), mix(1.75, 1.535, Math.sin(part * 1.57)), mix(0.05, 0.118, part)), [0xb01a1e, 0xb01a1e, 0x242a3e, 0x8a5a2c][index % 4]]; })).flat(),
  ], 0.6, 0.1, WOMAN_FIT),
];

/** An orange half mask over nose and mouth, with the marks of lips on it */
const maskPaint: FaceStyle["paint"] = (x, y, z, skin) => {
  const side = Math.abs(x);
  const on = smooth(0.02, 0.032, z) * smooth(1.613 + side * 0.25, 1.617 + side * 0.25, y) * smooth(0.052, 0.049, side);
  const mark = Math.max(line(y - 1.6352 - 0.1 * side, 0.0013), line(y - 1.6465 + 0.3 * side, 0.0011) * smooth(0.03, 0.02, side), line(side - 0.021 - (y - 1.64) * 0.5, 0.0012) * smooth(1.68, 1.66, y));
  return blend(skin, lit(blend(rgb(0xd88030), rgb(0x5a2408), mark * 0.8), 0.85 + 0.2 * spots(x * 9, y * 9, 7)), on);
};
const RITUALIST_HEAD: Skin[] = [
  ...headOf({ skin: 0xd2b09a, lips: 0xc8742c, iris: 0x2c1c16, irisLight: 0x5a4030, brows: 0x120d0c, male: 1, paint: maskPaint, fit: FIT }),
  /* cloth that is wound around the head and hides the eyes */
  hairOf(() => [cloth(64, 40, (u, v) => {
    const [angle, part] = [around(u), limit(v / 0.86)];
    const y = mix(1.668 + 0.016 * Math.sin(angle + 0.9), 1.85, v);
    const size = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 1.75) / 0.1005) ** 2.2));
    const fold = 0.0045 * Math.abs(Math.sin(part * 17 + Math.sin(angle + 0.6) * 3));
    return [Math.sin(angle) * (0.087 + fold) * size, y, Math.cos(angle) * (0.107 + fold) * size - 0.002];
  }, ofBone("head"), true)], once(() => painting(256, 192, (u, v) => { const fold = Math.abs(Math.sin(v * 19.8 + Math.sin(around(u) + 0.6) * 3)); return folded(fabric(rgb(0x4c4a46), u * 2, v * 2, { worn: 0.4, weave: 0.05 }), fold, 0.75); }, 8)), FIT),
  { build: () => cloth(40, 14, (u, v) => { const angle = around(u); const y = mix(1.44, 1.612, v); const fold = 0.003 * Math.sin(y * 110 + angle * 2); return [Math.sin(angle) * (mix(0.118, 0.06, v ** 0.45) + fold), y, Math.cos(angle) * (mix(0.098, 0.063, v ** 0.45) + fold) - 0.02 + 0.022 * v]; }, (x, _, z) => ofTorso(x * 0.3, 1.52, z), true), material: paintedWith(once(() => painting(128, 96, (u, v) => folded(fabric(rgb(0x1c1c26), u, v), Math.sin(v * 24 + u * 9) * 0.5 + 0.5, 0.6)))) },
  headwear(() => [
    /* a buckle on the forehead, and strings of small beads */
    [box(0.05, 0.026, 0.01).rotateZ(0.5).rotateY(-0.25).translate(-0.026, 1.768, 0.107), 0x6a6a62], [box(0.034, 0.014, 0.014).rotateZ(0.5).rotateY(-0.25).translate(-0.026, 1.768, 0.109), 0x3a3a36],
    ...Array.from({ length: 9 }, (_, string): Pieces => { const angle = mix(-0.95, 1.25, string / 8); const long = [7, 4, 2, 0, 3, 4, 5, 6, 9][string]; return Array.from({ length: long }, (_, index): Pieces[number] => [ball(0.0042, 1).translate(Math.sin(angle) * 0.0945, 1.765 - index * 0.0105, Math.cos(angle) * 0.1145 - 0.002), [0xb8b0a8, 0x3c4a7a, 0x8a6a4a][(index + string) % 3]]); }).flat(),
    ...Array.from({ length: 26 }, (_, index): Pieces[number] => { const angle = mix(-1.3, 1.4, index / 25); return [ball(0.0042, 1).translate(Math.sin(angle) * 0.094, 1.772 + 0.006 * Math.cos(angle * 3), Math.cos(angle) * 0.1135 - 0.002), index % 2 ? 0x9a8a78 : 0xc8c0b8]; }),
  ], 0.55, 0.25, FIT),
];

/* ---- the five ---- */

const figure = (shape: Build, skin: number, glow: number, skins: Skin[]): Costume => ({
  colors: { body: skin, joints: skin, armor: 0x8a6a38, cloth: 0x2a2428, accent: 0x6a1a1a, glow, shine: 0.55 },
  proportions: { head: shape === WOMAN ? 0.95 : 0.98 },
  ...(shape === WOMAN && { narrow: 0.9 }),
  upright: 0.8,
  openHands: 0.3,
  parts: [],
  skins,
});
const LI: Clothes = { shape: MAN, armor: BRONZE, coat: 0x1e1c24, braid: 0x8e8c7e, fringe: [0x8e8c7e, 0x1a181e], sleeves: 0xa80c10, trousers: 0xa00c0e, weave: 0x3a3844, sash: 0xb80e10, shoes: [0x9a0e12, 0xe83a30], buckle: [0xc87a3c, 0xc8b428], charms: 0x38c878, fingers: 0xc08a66 };
const GUARD: Clothes = { shape: WOMAN, armor: BRONZE, coat: 0x560a10, braid: 0xb8902c, fringe: [0xb8902c, 0x5e1410], sleeves: 0xa83210, trousers: 0xa02410, weave: 0x8a3a20, sash: 0xb80e14, shoes: [0x8a1c10, 0xe83a20], buckle: [0xa87038, 0xb8a02c], charms: 0x38c878, fingers: 0xe6c6b6 };
export const MINISTER_LI = figure(MAN, 0xc08a66, 0xff5a18, [...LI_HEAD, ...clothesOf(LI)]);
export const MINDBLADE = figure(WOMAN, 0xe6c6b6, 0x12b852, [...MINDBLADE_HEAD, ...clothesOf(GUARD)]);
export const SNIPER = figure(WOMAN, 0xe6c6b6, 0x12b852, [...SNIPER_HEAD, ...clothesOf({ ...GUARD, sash: 0xa8743a })]);
export const ENFORCER = figure(MAN, 0xd8a88c, 0x14c04a, [...ENFORCER_HEAD, ...clothesOf({ shape: MAN, armor: IRON, coat: 0x5e0810, braid: 0xb08a1c, fringe: [0x2c4064, 0x5e1018], hasBand: true, sleeves: 0x7a0a10, trousers: 0xa87c14, weave: 0x7a5a10, sash: 0x1e3c6e, shoes: [0xa87c14, 0xd8b040], buckle: [0x6c707a, 0x464a54], charms: 0x2e6aa8 })]);
export const RITUALIST = figure(MAN, 0xd2b09a, 0x14b44a, [...RITUALIST_HEAD, ...clothesOf({ shape: MAN, armor: DARK_IRON, coat: 0x1a1a26, braid: 0x7c8078, fringe: [0x8a3a1c, 0x1e1c22], hasBand: true, sleeves: 0x1e1e2c, trousers: 0x6a706e, weave: 0x3c3c4e, sash: 0xa83c12, shoes: [0x6e7472, 0x9aa09c], buckle: [0x6a7068, 0x484c46] })]);
