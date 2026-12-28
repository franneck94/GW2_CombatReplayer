/* Kanaxai, after docs/bosses/real_boss_models/kanaxai.png: a demon with the skull and the horns of a ram. His right half is pale skin over bones, his left half
 * is charred, with spikes and glowing marks. A third arm grows out of his ribs and clutches his chest, and his spine lies open on his back. */
import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { createRandom } from "../../arena/random.ts";
import { arm, cloth, flipped, hand, leg, MAN, ofArm, ofBone, ofTorso, onArm, onLeg, onTorso, shoe, torso, type Point, type Skin, type Weigh } from "../../figure/anatomy.ts";
import { merged, metalwork, solid, twice } from "../../figure/garments.ts";
import { ball, cone, tube } from "../../figure/geometry.ts";
import { blend, bump, colored, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import type { Costume } from "../look.ts";
import { pointTo } from "./bones.ts";

const [PALE, BONE, FLESH, BLOOD, CHAR, ASH, UMBER, EMBER, FLAME] = [0xa8947e, 0xb8a684, 0x6e3a32, 0x3a1614, 0x17151a, 0x4a464e, 0x33241f, 0xff2c04, 0xffc02a].map(rgb);
const around = (u: number) => (u - 0.5) * Math.PI * 2;

/* ---- his skin ---- */

/** Pale skin over muscles, reddish in its depths */
function pale(u: number, v: number, seed = 0): Texel {
  const [large, small] = [spots(u, v, 9, seed), spots(u, v, 34, seed + 1)];
  /* thin sinews that run over the muscles */
  const sinew = Math.abs(Math.sin((u * 12 + v * 5 + (spots(u, v, 5, seed + 3) - 0.5) * 2 + (spots(u, v, 23, seed + 4) - 0.5) * 0.9) * Math.PI));
  return { color: blend(lit(PALE, 0.64 + 0.3 * large + 0.16 * small + 0.07 * sinew), FLESH, limit(0.5 * smooth(0.5, 0.15, large) + 0.14 * (1 - sinew) ** 2)), height: large * 0.5 + small * 0.26 + sinew * 0.12, rough: 0.55 };
}
/** Skin like burnt wood, with sharp ridges */
function charred(u: number, v: number, seed = 0): Texel {
  /* bent, so that the ridges do not follow a grid */
  const [x, y] = [u + (spots(u, v, 7, seed + 5) - 0.5) * 0.16 + (spots(u, v, 19, seed + 6) - 0.5) * 0.04, v + (spots(u, v, 7, seed + 7) - 0.5) * 0.16 + (spots(u, v, 19, seed + 8) - 0.5) * 0.04];
  const ridge = 1 - Math.abs(spots(x, y, 11, seed) - 0.5) * 2;
  const crack = 1 - Math.abs(spots(x, y, 27, seed + 2) - 0.5) * 2;
  const sharp = smooth(0.55, 1, ridge) * 0.7 + smooth(0.6, 1, crack) * 0.4;
  return { color: blend(CHAR, ASH, limit(sharp * 0.55)), height: sharp + spots(u, v, 90, seed) * 0.08, rough: mix(0.62, 0.34, limit(sharp)), metal: 0.15 };
}
/** Dark sinews that run along a limb */
function sinews(u: number, v: number, dark: Rgb, bright: Rgb, seed = 0): Texel {
  const strand = Math.abs(Math.sin((u * 9 + (spots(u, v, 6, seed) - 0.5) * 2.4) * Math.PI));
  return { color: lit(blend(dark, bright, limit(strand * 0.75 * (0.4 + spots(u, v, 8, seed + 5)))), 0.8 + 0.3 * spots(u, v, 40, seed)), height: strand * 0.8 + spots(u, v, 50, seed) * 0.15, rough: 0.5 };
}
const between = (from: Texel, to: Texel, part: number): Texel => ({ color: blend(from.color, to.color, part), height: mix(from.height ?? 0, to.height ?? 0, part), rough: mix(from.rough ?? 0.6, to.rough ?? 0.6, part), metal: mix(from.metal ?? 0, to.metal ?? 0, part) });
/** Glowing cracks: yellow in the middle and red at their edges. The strength is 1 in the middle of a mark. */
function burning(texel: Texel, strength: number): Texel {
  if (strength <= 0.02) return texel;
  const color = lit(blend(EMBER, FLAME, smooth(0.45, 1, strength)), smooth(0, 0.35, strength));
  return { ...texel, color: blend(texel.color, color, smooth(0, 0.3, strength)), height: (texel.height ?? 0) * (1 - strength * 0.8), light: color };
}
/** How near a place is to a line, with a rough edge */
const mark = (away: number, wide: number) => limit(1 - Math.abs(away) / wide);

const [LOW, HIGH] = [0.82, 1.66];
/** How far the burnt half reaches at a place: 0 is pale and 1 is burnt */
const burnt = (angle: number, y: number, u: number, v: number) => smooth(-0.14, 0.14, Math.sin(angle) + (spots(u, v, 9, 3) - 0.5) * 0.45 - 0.1 + 0.25 * smooth(1.4, 1.5, y) * Math.max(0, Math.cos(angle)));
const trunk = once(() => painting(1024, 1024, (u, v) => {
  const [angle, y] = [around(u), mix(LOW, HIGH, v)];
  const forward = Math.cos(angle);
  /* ribs show through below the breast and beside the spine */
  const rib = Math.abs(Math.sin((y * 33 - Math.abs(angle) * 0.9) * Math.PI * 0.8));
  const ribs = smooth(1.12, 1.15, y) * smooth(1.31, 1.26, y) * (forward > 0 ? smooth(0.25, 0.6, Math.abs(angle)) : 1) + 0.6 * smooth(1.26, 1.31, y) * smooth(1.45, 1.38, y) * smooth(-0.7, -0.95, forward);
  let skin = pale(u * 2, v * 2, 1);
  skin = { ...skin, color: blend(skin.color, lit(FLESH, 0.55), limit(ribs * (1 - rib) * 1.1)), height: skin.height! + ribs * rib };
  let texel = between(skin, charred(u * 2, v * 2, 4), burnt(angle, y, u, v));
  /* red flesh where the halves meet, and the open belly */
  const seam = bump(Math.sin(angle) - 0.02, 0, 0.13, 1) * smooth(1.44, 1.38, y);
  texel = between(texel, sinews(u * 3, v, BLOOD, FLESH, 2), limit(seam * 0.6 + smooth(1.16, 1.1, y)));
  texel = { ...texel, color: lit(texel.color, 1 - 0.55 * bump(0, y - 1.1, 1, 0.05)) };
  const crack = mark(Math.sin(angle) - 0.16 - 0.5 * (spots(u, v, 14, 8) - 0.5), 0.05) * bump(0, y - 1.12, 1, 0.05) * smooth(0, 0.4, forward) + 0.8 * mark(y - 1.335 - 0.05 * Math.sin(angle) + (spots(u, v, 13, 5) - 0.5) * 0.09, 0.007) * smooth(0.8, 0.95, Math.sin(angle));
  return burning(texel, crack);
}, 9));

/** On the left arm. The marks are rings and bands, in meters. */
const burntArm = once(() => painting(768, 1024, (u, v) => {
  const [angle, x] = [around(u), mix(0.16, 0.745, v)];
  const wave = (spots(u, v, 16, 6) - 0.5) * 0.03 + (spots(u, v, 40, 7) - 0.5) * 0.012;
  const circle = (a: number, at: number, size: number) => Math.hypot((angle - a) * 0.06, x - at) - size + wave;
  const gap = (a: number, at: number, turn: number) => smooth(-0.8, -0.45, Math.cos(Math.atan2(x - at, (angle - a) * 0.06) - turn));
  const marks = Math.max(
    mark(circle(0.9, 0.235, 0.05), 0.009) * gap(0.9, 0.235, 1.2), mark(circle(0.9, 0.235, 0.036), 0.006) * gap(0.9, 0.235, 0.5),
    mark(x - 0.335 - 0.02 * Math.sin(angle * 2) + wave, 0.009) * smooth(-0.6, 0, Math.sin(angle + 0.6)), mark(x - 0.36 - 0.02 * Math.sin(angle * 2) + wave, 0.006) * smooth(-0.5, 0.2, Math.sin(angle + 0.4)),
    mark(x - 0.42 + 0.015 * Math.sin(angle * 3) + wave, 0.01), mark(circle(0.3, 0.6, 0.038), 0.009) * gap(0.3, 0.6, 2), mark(circle(2.4, 0.55, 0.03), 0.008), mark(x - 0.68 + wave * 1.4, 0.006) * smooth(0, 0.6, Math.sin(angle * 2)),
  );
  return burning(charred(u, v * 2, 9), marks);
}, 9));
const paleArm = once(() => painting(512, 768, (u, v) => {
  const x = mix(0.16, 0.745, v) + (spots(u, v, 7, 2) - 0.5) * 0.16;
  return between(pale(u, v * 2, 6), sinews(u, v, UMBER, FLESH, 4), smooth(0.44, 0.58, x));
}, 8));
const legs = once(() => painting(768, 1024, (u, v) => {
  const [angle, y] = [around(u), mix(0.05, 0.99, v)];
  const wave = (spots(u, v, 14, 3) - 0.5) * 0.05 + (spots(u, v, 38, 4) - 0.5) * 0.015;
  const front = Math.cos(angle);
  const marks = Math.max(
    mark(y - 0.565 + 0.03 * front + wave, 0.011) * smooth(-0.3, 0.3, Math.cos(angle - 0.5)), mark(y - 0.59 + 0.04 * front + wave, 0.007) * smooth(0, 0.5, front),
    mark(y - 0.44 + 0.03 * front + wave * 0.6, 0.008) * smooth(-0.5, 0, front), mark(Math.hypot((angle - 0.4) * 0.05, y - 0.27) - 0.045 + wave, 0.01) * smooth(-0.7, -0.2, Math.sin(angle * 1.3 + y * 60)), mark(y - 0.335 + wave, 0.007) * smooth(-0.4, 0.3, Math.cos(angle - 1.4)),
    mark((angle - 0.9 - (y - 0.72) * 6) * 0.06 + wave, 0.009) * bump(0, y - 0.74, 1, 0.06),
  );
  return burning(between(charred(u, v * 2, 12), sinews(u, v, UMBER, lit(FLESH, 0.8), 8), smooth(0.6, 0.78, y + (spots(u, v, 6) - 0.5) * 0.1)), marks);
}, 9));

/* ---- his skull ---- */

const [CHIN, CROWN] = [1.548, 1.845];
const [WIDE, FRONT, BACK] = [
  curve([[CHIN, 0.018], [1.556, 0.034], [1.58, 0.046], [1.61, 0.052], [1.64, 0.064], [1.657, 0.075], [1.68, 0.071], [1.71, 0.068], [1.75, 0.071], [1.79, 0.064], [1.82, 0.045], [1.838, 0.02], [CROWN, 0.001]]),
  curve([[CHIN, 0.07], [1.556, 0.098], [1.58, 0.107], [1.62, 0.107], [1.65, 0.104], [1.69, 0.102], [1.71, 0.11], [1.75, 0.105], [1.79, 0.088], [1.82, 0.06], [1.838, 0.026], [CROWN, 0.001]]),
  curve([[CHIN, 0.005], [1.58, 0.02], [1.62, 0.055], [1.66, 0.088], [1.71, 0.1], [1.76, 0.098], [1.8, 0.078], [1.83, 0.04], [CROWN, 0.001]]),
];
/** The hollows of the skull at an angle and a height: its eyes, its nose, its mouth and its cheeks */
const hollows = (angle: number, y: number) => { const side = Math.abs(angle); return { eye: bump(side - 0.44, y - 1.682 - (side - 0.44) * 0.02, 0.25, 0.018), nose: bump(side - 0.07, y - 1.648 + side * 0.06, 0.07, 0.015), mouth: bump(angle, y - 1.6, 0.42, 0.021) ** 0.7, cheek: bump(side - 0.95, y - 1.615, 0.36, 0.024) }; };
const onSkull = (angle: number, y: number, lift = 0): Point => {
  const [side, forward] = [Math.sin(angle), Math.cos(angle)];
  const { eye, nose, mouth, cheek } = hollows(angle, y);
  const away = Math.abs(angle);
  const out = lift - 0.034 * eye - 0.016 * nose - 0.03 * mouth - 0.028 * cheek + 0.009 * bump(away - 0.45, y - 1.71 - 0.012 * (away - 0.45), 0.4, 0.008) + 0.012 * bump(away - 0.8, y - 1.657, 0.35, 0.009) + 0.005 * bump(angle, y - 1.68, 0.08, 0.02) - 0.004 * bump(angle, y - 1.77, 0.03, 0.05);
  return [side * (WIDE(y) + out), y, forward * ((forward > 0 ? FRONT(y) : BACK(y)) + out) + 0.004];
};
const skull = once(() => painting(768, 768, (u, v) => {
  const [angle, y] = [around(u), mix(CHIN, CROWN, v)];
  const { eye, nose, mouth, cheek } = hollows(angle, y);
  /* a few furrows over the brow only */
  const furrow = line(((y * 52 + Math.cos(angle * 3) * 0.6 + spots(u, v, 7) * 2.2) % 1) - 0.5, 0.05, 0.1) * bump(angle, y - 1.745, 1.1, 0.035);
  const wrinkle = 1 - furrow * 0.8;
  const crack = line(angle + (spots(u, v, 24) - 0.5) * 0.12, 0.014, 0.014) * smooth(1.72, 1.74, y);
  const grain = spots(u, v, 40, 2);
  const depth = limit(eye * 1.5 + nose * 1.1 + mouth * 1.5 + cheek * 1.1);
  let color = lit(blend(BONE, lit(FLESH, 0.9), 0.3 * smooth(0.6, 0.3, spots(u, v, 8, 4)) + 0.4 * smooth(1.61, 1.56, y)), 0.62 + 0.26 * wrinkle + 0.2 * grain);
  color = blend(blend(color, lit(BLOOD, 0.35), smooth(0.12, 0.7, depth)), BLOOD, crack * 0.8);
  const glow = limit(0.55 * bump(Math.abs(angle) - 0.44, y - 1.682, 0.15, 0.011) + 0.8 * bump(angle, y - 1.6, 0.3, 0.014));
  return { color, height: wrinkle * 0.45 + grain * 0.35 + spots(u, v, 13, 6) * 0.5 - crack * 0.8, rough: 0.58, ...(glow > 0.03 && { light: lit(EMBER, glow) }) };
}, 7));

/* ---- shapes along lines ---- */

/** A round shape along a line. The ripple makes it thicker or thinner around itself. */
function limb(points: Point[], radii: number[], weigh: Weigh, { columns = 14, rows = 30, ripple = () => 0, front = [0, 0, 1], flat = 1 }: { columns?: number; rows?: number; ripple?: (angle: number, v: number) => number; front?: Point; flat?: number } = {}): BufferGeometry {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const radius = curve(radii.map((value, index) => [index / (radii.length - 1), value]));
  const steps = Array.from({ length: rows + 1 }, (_, row) => {
    const along = path.getTangent(row / rows);
    const across = new Vector3(...front).cross(along).normalize();
    return { center: path.getPoint(row / rows), across, out: along.clone().cross(across).normalize() };
  });
  return cloth(columns, rows, (u, v) => {
    const { center, across, out } = steps[Math.round(v * rows)];
    const angle = around(u === 1 ? 0 : u);
    const size = Math.max(0.0005, radius(v)) * (1 + ripple(angle, v));
    return center.clone().addScaledVector(across, -Math.sin(angle) * size).addScaledVector(out, Math.cos(angle) * size * flat).toArray() as Point;
  }, weigh, true);
}
const horn = once(() => painting(512, 768, (u, v) => {
  const strand = Math.abs(Math.sin((u * 5 + v * 1.1 + (spots(u, v, 5) - 0.5) * 0.7) * Math.PI));
  const base = blend(BONE, rgb(0x33241a), smooth(0.38, 0.72, v + (spots(u, v, 9, 1) - 0.5) * 0.16));
  return { color: lit(blend(blend(base, CHAR, smooth(0.8, 1, v) * 0.7), BLOOD, 0.75 * smooth(0.45, 0, strand) * (1 - v * 0.6)), 0.38 + 0.6 * strand + 0.25 * spots(u, v * 0.3, 60, 3)), height: strand * 1.1 + spots(u, v * 0.3, 60, 3) * 0.3, rough: 0.55 };
}, 9));
const hornShape = () => limb([[0.035, 1.755, -0.005], [0.12, 1.765, -0.02], [0.23, 1.715, -0.035], [0.335, 1.725, -0.04], [0.395, 1.8, -0.035], [0.36, 1.89, -0.02], [0.26, 1.935, -0.005], [0.165, 1.965, 0.005], [0.105, 2.015, 0.005], [0.112, 2.085, -0.01]],
  [0.04, 0.058, 0.066, 0.06, 0.05, 0.043, 0.036, 0.028, 0.017, 0.001], ofBone("head"), { columns: 40, rows: 90, ripple: (angle, v) => 0.36 * (Math.abs(Math.sin((angle / (Math.PI * 2) + 0.5) * 5 * Math.PI + v * 3.5)) - 0.6) * (1 - v * 0.5) + 0.05 * Math.sin(v * 50 + angle) * (1 - v) });

/** From a place away from the body, and bent */
function spike(base: Point, tip: Point, thick: number, bend: Point = [0, 0, 0]): { body: BufferGeometry; bands: BufferGeometry[] } {
  const points = [0, 0.33, 0.67, 1].map((part) => base.map((value, axis) => mix(value, tip[axis], part) + bend[axis] * Math.sin(part * Math.PI)) as Point);
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const at = (part: number) => path.getPoint(part).toArray() as Point;
  return { body: tube(points, [thick, thick * 0.8, thick * 0.48, 0.001], 6), bands: [0.42, 0.54].map((from) => tube([at(from), at(from + 0.03), at(from + 0.06)], [1.2, 1.2, 1.12].map((more) => thick * mix(1.12, 0.12, from) * more), 6)) };
}
/** Where a spike grows on the left arm or leg, and its tip */
const grown = (onto: typeof onArm, angle: number, place: number, long: number, lean: Point = [0, 0, 0]): [Point, Point] => { const [from, to] = [onto(MAN, angle, place, -0.012), onto(MAN, angle, place, long)]; return [from, to.map((value, axis) => value + lean[axis]) as Point]; };
const [BLACK, SOOT] = [0x1c1a20, 0x2c2930];
const armSpikes = once(() => {
  const shoulder = [spike(...grown(onArm, -0.35, 0.2, 0.17, [-0.1, 0, -0.02]), 0.036, [0.025, 0, 0]), spike(...grown(onArm, 0.2, 0.245, 0.17, [-0.08, 0, 0]), 0.034, [0.025, 0, 0]), spike(...grown(onArm, -0.9, 0.25, 0.1, [-0.02, 0, 0]), 0.03, [0.015, 0, 0])];
  const random = createRandom(9);
  const small = Array.from({ length: 26 }, () => spike(...grown(onArm, mix(-1.7, 1.1, random()), mix(0.185, 0.34, random()), 0.03 + random() * 0.05, [0.03, 0, 0]), 0.012 + random() * 0.012));
  const elbow = [spike(...grown(onArm, -0.5, 0.5, 0.17, [-0.06, 0, -0.02]), 0.028, [0.03, 0, 0]), spike(...grown(onArm, -0.9, 0.57, 0.07, [-0.03, 0, 0]), 0.02), spike(...grown(onArm, 0.2, 0.6, 0.06, [-0.02, 0, 0]), 0.018), spike(...grown(onArm, -0.2, 0.66, 0.05, [-0.02, 0, 0]), 0.016)];
  return { upper: [...shoulder, ...small], lower: elbow, bands: [...shoulder.flatMap(({ bands }) => bands)], lowBands: elbow[0].bands };
});
const legSpikes = once(() => [
  spike(...grown(onLeg, 1.7, 0.47, 0.06, [0.02, 0.2, -0.05]), 0.026, [0.03, 0, -0.01]), spike(...grown(onLeg, 0.5, 0.5, 0.03, [0, 0.09, 0.02]), 0.026), spike(...grown(onLeg, -0.9, 0.49, 0.04, [-0.01, 0.1, 0]), 0.018, [-0.01, 0, 0]),
  spike(...grown(onLeg, 2.4, 0.4, 0.04, [0.02, 0.12, -0.04]), 0.022, [0.01, 0, -0.01]), spike(...grown(onLeg, 1.2, 0.36, 0.03, [0.01, 0.1, 0]), 0.02), spike(...grown(onLeg, 0.1, 0.4, 0.015, [0, 0.1, 0.01]), 0.02),
]);

/* ---- his bones ---- */

const BONES = { bright: 0xb8a488, dark: 0x7a5a4a, red: 0x5c302a };
/** Vertebrae with a thorn and two ribs each, down his back */
const spine = () => Array.from({ length: 17 }, (_, index) => {
  const y = 0.965 + index * 0.0365;
  const size = 0.6 + 0.5 * Math.sin(((index + 3) / 20) * Math.PI);
  const on = (angle: number, more: number, lift: number) => onTorso(MAN, Math.PI + angle, y + more, lift + waist(y));
  const color = index < 4 ? BONES.dark : BONES.bright;
  return solid([
    [ball(0.017 * size, 2).scale(1.25, 0.85, 1).translate(...on(0, 0, 0.004)), color],
    [tube([on(0, 0, 0.012), on(0, -0.008, 0.028 * size), on(0, -0.022, 0.036 * size)], [0.009 * size, 0.0075 * size, 0.001], 6), color],
    ...[-1, 1].map((side): [BufferGeometry, number] => [tube([on(side * 0.05, 0, 0.01), on(side * 0.22, 0.008, 0.012), on(side * 0.42, -0.004, -0.004)], [0.009 * size, 0.0075 * size, 0.002], 6), index < 4 ? BONES.red : BONES.dark]),
  ], ofTorso);
});
/** Knobs of bone around his hips, and the front of the spine in his open belly */
function hips(): BufferGeometry {
  const random = createRandom(5);
  const knobs = Array.from({ length: 60 }, (_, index): [BufferGeometry, number] => {
    const angle = (index / 60) * Math.PI * 2 + random() * 0.1;
    const size = 0.007 + random() * 0.008;
    return [ball(size, 2).scale(1, 1.4 + random() * 1.8, 0.9).rotateZ((random() - 0.5) * 1.8).translate(...onTorso(MAN, angle, 1.005 + 0.022 * Math.abs(Math.sin(angle)) + (random() - 0.5) * 0.055, -0.008)), index % 3 === 0 ? BONES.bright : index % 3 === 1 ? BONES.dark : BONES.red];
  });
  const belly = Array.from({ length: 6 }, (_, index): [BufferGeometry, number] => [ball(0.02, 2).scale(1.4, 0.7, 0.9).translate(...onTorso(MAN, -0.12 + 0.06 * Math.sin(index), 1.0 + index * 0.028, waist(1.0 + index * 0.028) + 0.002)), index % 2 ? BONES.dark : BONES.red]);
  return solid([...knobs, ...belly], ofTorso);
}
/** His belly is thin below the ribs */
const waist = (y: number) => -0.042 * bump(0, y - 1.075, 1, 0.052) - 0.014 * smooth(1.0, 0.93, y);
const lift = (angle: number, y: number) => {
  const isBurnt = smooth(0, 0.3, Math.sin(angle));
  const rib = Math.sin((y * 33 - Math.abs(angle) * 0.9) * Math.PI * 1.6);
  return waist(y) + 0.005 * bump(0, y - 1.155, 1, 0.014) + 0.0035 * rib * smooth(1.13, 1.16, y) * smooth(1.3, 1.25, y) * smooth(0.3, 0.6, Math.abs(angle)) + isBurnt * 0.012 * (spots(angle / (Math.PI * 2) + 0.5, y, 17, 4) - 0.4) * smooth(1.12, 1.2, y);
};

/** It grows out of the ribs at his right side, and its hand lies on the middle of his chest. */
function thirdArm(): BufferGeometry[] {
  const on = (angle: number, y: number, above: number) => onTorso(MAN, angle, y, above);
  const fore = limb([on(-1.15, 1.23, -0.015), on(-0.85, 1.165, 0.02), on(-0.5, 1.13, 0.045), on(-0.22, 1.19, 0.04), on(-0.02, 1.27, 0.032), on(0.06, 1.315, 0.028)], [0.022, 0.028, 0.026, 0.028, 0.021, 0.018], ofTorso, { columns: 20, rows: 40, ripple: (angle, v) => 0.06 * Math.sin(angle * 4 + v * 6) });
  const palm = limb([on(0.04, 1.3, 0.027), on(0.1, 1.335, 0.03), on(0.16, 1.37, 0.03), on(0.2, 1.39, 0.02)], [0.02, 0.033, 0.036, 0.016], ofTorso, { columns: 18, rows: 14, flat: 0.5 });
  const fingers = ([
    [[-0.02, 1.34, 0.02], [-0.1, 1.38, 0.028], [-0.12, 1.42, 0.008]], [[0.06, 1.385, 0.026], [0.09, 1.435, 0.036], [0.12, 1.475, 0.008]],
    [[0.16, 1.39, 0.028], [0.28, 1.435, 0.04], [0.38, 1.47, 0.01]], [[0.26, 1.38, 0.026], [0.44, 1.405, 0.04], [0.58, 1.425, 0.01]], [[0.3, 1.355, 0.022], [0.46, 1.365, 0.036], [0.62, 1.37, 0.008]],
  ] as Point[][]).map((joints) => limb([on(0.12, 1.355, 0.026), ...joints.map((joint) => on(...joint))], [0.012, 0.0115, 0.0105, 0.004], ofTorso, { columns: 10, rows: 18, ripple: (_, v) => 0.12 * bump(0, v - 0.66, 1, 0.07) }));
  return [fore, palm, ...fingers];
}

/** Bare feet with claws */
const toes = () => solid([-0.03, -0.012, 0.006, 0.022, 0.036].flatMap((x, index): [BufferGeometry, number][] => {
  const [size, z] = [index === 0 ? 0.0155 : 0.0115 - index * 0.0006, 0.17 - Math.max(0, index - 1) * 0.011];
  return [[ball(size, 2).scale(1, 0.85, 1.9).translate(0.093 + x, 0.017, z), SOOT], [pointTo(cone(size * 0.6, 0.026, 6), [0, -0.35, 1]).translate(0.093 + x, 0.016, z + size * 1.9 + 0.004), 0x0e0c10]];
}), ofBone("toeL"));

const teeth = () => solid([
  ...[-3, -2, -1, 0, 1, 2, 3].flatMap((index): [BufferGeometry, number][] => {
    const angle = index * 0.115;
    const long = Math.abs(index) === 2 ? 0.022 : 0.013;
    return [[cone(0.0052, long, 6).rotateX(Math.PI).translate(...onSkull(angle, 1.6145 - long * 0.3, 0.014)), 0xffb02a], [cone(0.005, long * 0.9, 6).translate(...onSkull(angle + 0.05, 1.583 + long * 0.25, 0.012)), 0xff8a14]];
  }),
  ...[-1, 1].map((side): [BufferGeometry, number] => [ball(0.0078, 2).scale(1.35, 0.75, 0.8).rotateZ(side * 0.25).translate(...onSkull(side * 0.42, 1.682, 0.012)), 0xffc21e]),
], ofBone("head"));

const skin = (picture: Parameters<typeof paintedWith>[0], build: () => BufferGeometry): Skin => ({ build, material: paintedWith(picture) });
const ashes = once(() => painting(384, 384, (u, v) => between(charred(u, v, 21), sinews(u, v, CHAR, ASH, 5), 0.5), 6));
const third = once(() => painting(256, 256, (u, v) => pale(u, v, 11), 6));
export const KANAXAI: Costume = {
  colors: { body: 0xc4b19a, joints: 0x3a1614, armor: 0x1c1a20, cloth: 0x33241f, accent: 0xff6a08, glow: 0xff7408, shine: 1.05 },
  parts: [],
  skins: [
    skin(trunk, () => torso(MAN, { from: LOW, to: HIGH, columns: 140, rows: 130, lift })),
    skin(burntArm, () => merged([arm(MAN, { from: 0.16, to: 0.745, columns: 56, rows: 90, lift: (angle, x) => 0.012 + 0.014 * bump(angle, x - 0.235, 1.8, 0.055) + 0.018 * (spots(angle / (Math.PI * 2) + 0.5, x * 2, 11, 9) - 0.3) * smooth(0.74, 0.6, x) })])),
    skin(ashes, () => merged([...hand(MAN, 0.004), ...twice(shoe({ heel: 0, wide: 1.1, toe: 0.165 }))])),
    skin(paleArm, () => merged([arm(MAN, { from: 0.16, to: 0.745 }), ...hand(MAN)].map(flipped))),
    skin(legs, () => merged(twice([leg(MAN, { from: 0.05, to: 0.99, columns: 44, rows: 80, lift: (angle, y) => 0.012 * (spots(angle / (Math.PI * 2) + 0.5, y * 2, 13, 2) - 0.4) * smooth(0.7, 0.5, y) - 0.006 * smooth(0.6, 0.8, y) })]))),
    skin(skull, () => cloth(110, 100, (u, v) => onSkull(around(u), mix(CHIN, CROWN, v)), ofBone("head"), true)),
    skin(horn, () => merged(twice([hornShape()]))),
    skin(third, () => merged(thirdArm())),
    metalwork(() => [...spine(), hips()], 0.6, 0.02),
    metalwork(() => [
      solid(armSpikes().upper.map(({ body }, index) => [body, index % 2 ? BLACK : SOOT]), ofArmAt(0.25)), solid(armSpikes().lower.map(({ body }) => [body, BLACK]), ofArmAt(0.6)),
      ...twice([solid(legSpikes().map(({ body }, index) => [body, index % 2 ? BLACK : SOOT]), ofBone("shinL")), toes()]),
    ], 0.42, 0.2),
    { build: () => merged([teeth(), solid(armSpikes().bands.map((band) => [band, 0xff4a10]), ofArmAt(0.25)), solid(armSpikes().lowBands.map((band) => [band, 0xff4a10]), ofArmAt(0.6))]), material: ember },
  ],
};
/** Hard pieces move with one place of the arm. */
function ofArmAt(x: number): Weigh { return () => ofArm(x, 0, 0); }
/** Its color is its light. */
function ember() { const material = colored(0.5, 0)(); material.emissive.set(0xff7a18); material.emissiveIntensity = 0.9; return material; }
