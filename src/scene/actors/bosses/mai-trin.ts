/* Mai Trin, after docs/bosses/real_boss_models/mai_trin.png and the large picture in real_pics: a captain in blue, bronze and white, with a blunt black fringe and a
 * ponytail, gears of brass on her chest and her bracers, light in glass tubes on her shoulders, a long white tabard and a coat that is open at the front and the back. */
import type { BufferGeometry } from "three";
import { arm, cloth, flipped, hand, leg, ofArm, ofBone, ofLeg, ofSkirt, ofTorso, onArm, onLeg, onTorso, pinned, shoe, torso, WOMAN, type Point, type Skin, type Weigh } from "../../figure/anatomy.ts";
import { hairOf, headOf, lock, ofHair, strands } from "../../figure/face.ts";
import { fabric, folded, leather, merged, metal, metalwork, solid, strap, twice } from "../../figure/garments.ts";
import { ball, box, cone, plate, ring, rod, shard, tube } from "../../figure/geometry.ts";
import { blend, bump, colored, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import { createRandom } from "../../arena/random.ts";
import type { Costume } from "../look.ts";
import { around as inCircle, both } from "../sculpture.ts";

const [SKIN, WHITE, ICE, BLUE, NAVY, SKY, BRONZE, AMBER, SLATE, GRAY] = [0xe2c4b6, 0xe2f0f2, 0x8fc4d2, 0x1273ae, 0x123a5c, 0x2ba4dc, 0x7d5626, 0x7a4c12, 0x484e5a, 0x4e504e].map(rgb);
const [BRASSY, OLD, GLASS] = [0xaaa46c, 0x77754e, 0x9fe6ff];
const around = (u: number) => (u - 0.5) * Math.PI * 2;
const dim = (texel: Texel, light: number, more = 0): Texel => ({ ...texel, color: lit(texel.color, light), height: (texel.height ?? 0) + more });
/** A bright blue cord along an edge, with a shade beside it */
const corded = (texel: Texel, away: number, wide: number, color: Rgb = SKY): Texel => {
  const on = smooth(wide + 0.0008, wide - 0.0006, away);
  return { ...texel, color: lit(blend(texel.color, color, on), 1 - 0.5 * bump(away - wide * 1.5, 0, wide * 0.6, 1) - 0.25 * on * (1 - away / wide)), height: (texel.height ?? 0) + on * 0.6 };
};
/** White cloth with dark seams, a bit blue in the shade */
const pale = (u: number, v: number, seam: number, shade = 0): Texel => {
  const base = fabric(WHITE, u, v, { worn: 0.1 });
  const on = line(seam, 0.0014);
  return dim({ ...base, color: blend(blend(base.color, ICE, limit(shade + 0.35 * bump(seam, 0, 0.006, 1))), rgb(0x54707a), on * 0.75) }, 1, -0.4 * on);
};
/** Bands of bronze leather with light edges */
const banded = (u: number, v: number, place: number): Texel => {
  const part = place - Math.floor(place);
  const base = leather(blend(BRONZE, rgb(0xa57a40), smooth(0.55, 0.9, part) * 0.7), u, v, { worn: 0.4 });
  return dim(base, 0.55 + 0.6 * Math.sin(part * Math.PI) ** 0.6, Math.sin(part * Math.PI) * 0.8);
};

/** Something that looks to the front is put on her body, and looks away from it */
const put = (geometry: BufferGeometry, angle: number, y: number, lift: number, tilt = 0) => { const [x, up, z] = onTorso(WOMAN, angle, y, lift); return geometry.rotateX(tilt).rotateY(angle * 0.92).translate(x, up, z); };
type Pieces = [geometry: BufferGeometry, color: number, light?: number][];
/** A gear that looks to the front, with spokes or a full disc in it */
function gear(radius: number, teeth: number, { spokes = 5, color = BRASSY, isFull = false } = {}): Pieces {
  const thick = radius * 0.16;
  return [
    [ring(radius * 0.8, thick * 0.9).scale(1, 1, 0.8), color],
    ...inCircle(teeth, (angle): Pieces[number] => [box(radius * 0.17, radius * 0.24, thick * 1.2).translate(0, radius * 0.95, 0).rotateZ(angle), color]),
    ...inCircle(spokes, (angle): Pieces[number] => [box(radius * 0.13, radius * 0.7, thick * 0.9).translate(0, radius * 0.4, 0).rotateZ(angle), color]),
    [rod(radius * 0.24, radius * 0.2, thick * 2, 10).rotateX(Math.PI / 2), color], [ball(radius * 0.1, 1).translate(0, 0, thick), OLD],
    ...(isFull ? [[rod(radius * 0.78, radius * 0.78, thick * 0.5, 24).rotateX(Math.PI / 2).translate(0, 0, -thick * 0.4), OLD] as Pieces[number]] : []),
  ];
}
const placed = (pieces: Pieces, place: (geometry: BufferGeometry) => BufferGeometry): Pieces => pieces.map(([geometry, color, light]) => [place(geometry), color, light]);

/* ---- the upper body ---- */

const [LOW, HIGH] = [0.93, 1.66];
/** The white part of her front at each height */
const [FROM, TO] = [curve([[0.93, -0.072], [1.05, -0.062], [1.15, -0.052], [1.22, -0.052], [1.29, -0.078], [1.35, -0.105], [1.4, -0.145], [1.44, -0.19], [1.5, -0.2]]), curve([[0.93, 0.058], [1.1, 0.046], [1.2, 0.048], [1.3, 0.058], [1.37, 0.09], [1.42, 0.15], [1.45, 0.19], [1.5, 0.2]])];
const BEHIND = curve([[0.93, 0.05], [1.0, 0.075], [1.13, 0.05], [1.25, 0.06], [1.32, 0.02], [1.38, 0.05], [1.48, 0.1]]);
const across = (angle: number, y: number) => Math.sin(angle) * WOMAN.wide(y);
const bodice = once(() => painting(800, 800, (u, v) => {
  const [angle, y] = [around(u), mix(LOW, HIGH, v)];
  const x = across(angle, y);
  const isFront = Math.abs(angle) < Math.PI / 2;
  const side = Math.abs(x);
  /* above 0 it is in the white part */
  const inside = isFront ? Math.min(x - FROM(y), TO(y) - x) : BEHIND(y) - side;
  const shade = 0.4 * bump(Math.abs(angle) - 0.45, y - 1.262, 0.5, 0.022) + 0.3 * bump(angle, y - 1.33, 0.09, 0.06);
  if (inside > 0) {
    const seams = isFront ? Math.min(...[-0.052, -0.026, 0.004, 0.03].map((at) => Math.abs(x - at * mix(1, 1.7, smooth(1.2, 1.4, y)) - 0.004 * Math.sin(y * 60 + at * 90)))) : Math.min(Math.abs(side - 0.03), Math.abs(y - 1.09), Math.abs(y - 1.15));
    return corded(pale(u, v, seams, 0.12 + shade), inside, 0.0055);
  }
  const away = -inside;
  if (y > 1.215) {
    /* bronze bands that rise to the outside, on blue */
    const place = (y - 1.2) / 0.062 - (isFront ? side : 0.32 - side) * 17;
    const part = place - Math.floor(place);
    const texel = part < 0.3 || (part > 0.36 && part < 0.6) ? dim(banded(u, v, part < 0.3 ? part / 0.3 : (part - 0.36) / 0.24), 0.82) : dim(leather(blend(BLUE, NAVY, 0.4), u, v, { worn: 0.3 }), 1, 0.1);
    return corded(dim(texel, 1 - shade * 0.7), away, 0.006);
  }
  /* blue leather with two bronze belts that meet below her waist */
  const belts = [y - 1.01 - side * 0.42, y - 1.085 - side * 0.5].map(Math.abs);
  const near = Math.min(belts[0] / 0.021, belts[1] / 0.011);
  if (near < 1) return corded(banded(u, v, 0.5 + near * 0.49), away, 0.0045);
  const base = leather(blend(BLUE, NAVY, limit(0.75 * smooth(1.45, 1.05, near) + 0.4 * smooth(1.15, 1.2, y))), u, v, { worn: 0.35 });
  return corded(dim(base, 1 - 0.4 * line(side - 0.092 - (y - 1.1) * 0.12, 0.002)), away, 0.0055);
}, 7));
const scarf = once(() => painting(512, 256, (u, v) => {
  const fold = Math.sin(v * 21 + Math.sin(u * Math.PI * 4) * 1.7) * 0.5 + 0.5;
  return dim(folded(fabric(blend(BLUE, SKY, 0.15), u * 3, v, { worn: 0.35 }), fold, 0.42), 1 - 0.35 * smooth(0.12, 0, v));
}, 6));
const stiff = once(() => painting(512, 128, (u, v) => {
  const away = Math.min((1 - v) * 0.12, Math.min(u, 1 - u) * 0.55);
  return corded(leather(blend(SLATE, BLUE, 0.8 * smooth(0.22, 0.3, Math.min(u, 1 - u))), u * 3, v, { worn: 0.5 }), away, 0.011, BLUE);
}, 5));
/** Blue leather with darker arrows on it, between two cords */
const sash = once(() => painting(192, 512, (u, v) => {
  const away = Math.min(u, 1 - u) * 0.08;
  const arrow = Math.abs(((v * 3.4 + Math.abs(u - 0.5) * 0.9) % 1) - 0.5) - 0.32;
  const base = leather(blend(rgb(0x155580), NAVY, 0.4 * smooth(-0.05, 0.05, arrow)), u * 0.4, v, { worn: 0.5 });
  return corded(dim(base, 1 - 0.4 * line(arrow, 0.02)), away, 0.0055);
}, 6));

const RIM = 0.62;
const upperBody: Skin[] = [
  { build: () => torso(WOMAN, { from: LOW, to: HIGH, columns: 120, rows: 90, lift: (angle, y) => (y > 1.49 ? 0 : 0.004 + 0.003 * smooth(0.004, -0.004, Math.abs(angle) < Math.PI / 2 ? Math.min(across(angle, y) - FROM(y), TO(y) - across(angle, y)) : BEHIND(y) - Math.abs(across(angle, y)))) }), material: paintedWith(bodice) },
  /* the scarf, higher at the back */
  {
    build: () => cloth(64, 26, (u, v) => {
      const angle = around(u);
      const front = Math.max(0, Math.cos(angle));
      const out = curve([[0, 0.112], [0.12, 0.112], [0.45, 0.083], [0.8, 0.073], [0.95, 0.07], [1, 0.06]])(v) + 0.004 * Math.sin(v * 21 + Math.sin(u * Math.PI * 4) * 1.7);
      return [Math.sin(angle) * out * 1.06, mix(1.432 + 0.034 * (1 - front), 1.585 - 0.012 * front, v), Math.cos(angle) * out * mix(0.92, 0.98, v) - 0.014 + 0.014 * v];
    }, (x, y, z) => ofTorso(x * 0.35, Math.max(1.46, y - 0.05), z), true),
    material: paintedWith(scarf),
  },
  {
    build: () => cloth(56, 12, (u, v) => {
      const angle = mix(RIM, Math.PI * 2 - RIM, u);
      const out = mix(0.098, 0.122, v ** 1.4);
      return [Math.sin(angle) * out * 1.1, mix(1.468, 1.605 - 0.02 * Math.max(0, Math.cos(angle)), v), Math.cos(angle) * out * 0.94 - 0.02];
    }, (x, _, z) => ofTorso(x * 0.3, 1.49, z)),
    material: paintedWith(stiff),
  },
  /* from below her right arm over her left shoulder, and across her back */
  { build: () => merged([strap(WOMAN, { path: [[-2.1, 1.235], [-1.5, 1.215], [-0.9, 1.25], [-0.35, 1.32], [0.25, 1.395], [0.75, 1.445], [1.2, 1.472]], width: 0.078, lift: 0.011, thick: 0.007, rows: 72 }), strap(WOMAN, { path: [[4.18, 1.235], [3.7, 1.27], [3.1, 1.34], [2.5, 1.41], [2.0, 1.46]], width: 0.072, lift: 0.011, thick: 0.007, rows: 60 })]), material: paintedWith(sash) },
  metalwork(() => {
    const at = (angle: number, y: number, lift: number, tilt = 0) => (geometry: BufferGeometry) => put(geometry, angle, y, lift, tilt);
    const pin = (angle: number, y: number) => pinned(ofTorso, onTorso(WOMAN, angle, y));
    return [
      solid([
        /* the large clockwork, on a disc behind it, and an open blue ring */
        ...placed([[rod(0.054, 0.054, 0.012, 32).rotateX(Math.PI / 2), OLD], [ring(0.053, 0.006), BRASSY], ...placed(gear(0.032, 20), (part) => part.translate(0.012, -0.004, 0.011)), ...placed(gear(0.013, 11, { spokes: 4 }), (part) => part.translate(-0.031, 0.012, 0.011)), ...placed(gear(0.01, 9, { spokes: 3 }), (part) => part.translate(-0.016, -0.034, 0.011))], at(0.76, 1.452, 0.036, -0.2)),
        ...placed([[ring(0.041, 0.0045).scale(1, 1, 0.7), 0x1b86c4], [ring(0.022, 0.0045).scale(1, 1, 0.7), 0x1b86c4], ...inCircle(14, (angle): Pieces[number] => [box(0.005, 0.018, 0.005).translate(0, 0.032, 0).rotateZ(angle), 0x1b86c4])], at(0.26, 1.446, 0.036, -0.12)),
        ...placed(gear(0.018, 13, { spokes: 2 }), at(0.42, 1.44, 0.047, -0.12)), ...placed(gear(0.017, 14, { isFull: true }), at(1.18, 1.468, 0.036, -0.3)), ...placed(gear(0.022, 16, { isFull: true }), at(0.5, 1.385, 0.022)),
      ], pin(0.6, 1.44)),
      /* bronze studs along the edge of the white part */
      ...[1.335, 1.262, 1.205, 1.145, 1.082].map((y) => { const angle = Math.asin(Math.min(1, (TO(y) - 0.004) / WOMAN.wide(y))); return solid([[put(shard(0.019, 0.034, 0.02, 4), angle, y, 0.012), 0x9a7a44]], pin(angle, y)); }),
      /* the clockworks on her back */
      ...both((side) => solid([...placed([[rod(0.045, 0.045, 0.01, 28).rotateX(Math.PI / 2), OLD], ...inCircle(3, (_, index): Pieces[number] => [ring(0.042 - index * 0.013, 0.0035).translate(0, 0, 0.005), BRASSY])], (part) => part.rotateY(Math.PI + side * 0.35).translate(side * 0.093, 1.43, -0.133)), ...placed(gear(0.018, 12, { isFull: true }), (part) => part.rotateY(Math.PI).translate(side * 0.05, 1.365, -0.13))], pinned(ofTorso, [side * 0.09, 1.42, -0.1]))),
      ...both((side) => solid(placed([[rod(0.013, 0.013, 0.008, 14).rotateX(Math.PI / 2), BRASSY], [ball(0.006, 1).translate(0, 0, 0.004), OLD]], (part) => put(part, Math.PI - side * 0.45, 1.085, 0.012)), pinned(ofTorso, [0, 1.085, -0.08]))),
    ];
  }, 0.42, 0.55),
];

/* ---- the arms ---- */

const skinned = once(() => painting(128, 256, (u, v) => ({ color: blend(SKIN, rgb(0xb07864), limit(0.25 * smooth(0.25, 0.5, Math.abs(u - 0.5)) + 0.35 * bump(0, v - 0.8, 1, 0.03))), height: spots(u, v, 90) * 0.05, rough: 0.55 }), 2));
const sleeve = once(() => painting(384, 384, (u, v) => {
  const fold = Math.sin(v * 34 + Math.sin(u * Math.PI * 4) * 2.6) * 0.5 + 0.5;
  return dim(folded(fabric(AMBER, u, v, { worn: 0.4 }), fold, 0.24 + 0.3 * smooth(0.6, 1, v)), 0.85 + 0.35 * bump(u - 0.62, 0, 0.12, 1));
}, 5));
const cuffed = once(() => painting(256, 64, (u, v) => corded(leather(BRONZE, u * 2, v, { worn: 0.5 }), Math.min(v, 1 - v) * 0.03, 0.005, rgb(0x4a2c10)), 5));

/** Three plates over each other on every shoulder, dark in the middle with blue edges */
const PLATES: { from: number; to: number; lift: [number, number]; reach: number }[] = [{ from: 0.17, to: 0.255, lift: [0.018, 0.04], reach: 1.75 }, { from: 0.215, to: 0.305, lift: [0.024, 0.052], reach: 1.65 }, { from: 0.265, to: 0.36, lift: [0.026, 0.066], reach: 1.5 }];
const lame = once(() => painting(384, 192, (u, v) => {
  const side = Math.abs(u * 2 - 1);
  const away = Math.min((1 - v) * 0.095, (1 - side) * 0.16, 0.012 + v * 0.1);
  /* thin bars of metal on it */
  const bar = Math.min(Math.abs(Math.abs(side - 0.38) - 0.02) * 0.3, Math.abs(v - 0.42) * 0.09);
  const base = leather(SLATE, u, v, { worn: 0.6 });
  const texel = side < 0.7 && bar < 0.0022 ? metal(rgb(0x8a929c), u, v, 0.8) : base;
  return corded(texel, away, 0.016, rgb(0x14679e));
}, 6));
const pauldrons = () => twice(PLATES.map(({ from, to, lift, reach }) => cloth(30, 12, (u, v) => {
  const angle = mix(-reach, reach, u);
  const side = Math.abs(u * 2 - 1);
  /* pointed to the outside at its lower corners */
  return onArm(WOMAN, angle * 0.94, mix(from, to + 0.018 * side ** 2 - 0.02 * bump(side, 0, 0.3, 1), v), mix(lift[0], lift[1], v ** 1.3) + 0.01 * Math.cos(angle));
}, pinned(ofArm, [0.27, 1.44, 0]))));
/** Glass that shines in a holder of brass. They stand up from her shoulders. */
const lamps = (glass: boolean): BufferGeometry[] => {
  const one = ([x, y, z]: Point, lean: number, back: number): Pieces => placed(glass
    ? [[rod(0.0085, 0.0085, 0.05, 10).translate(0, 0.078, 0), GLASS], [cone(0.0085, 0.022, 10).translate(0, 0.114, 0), 0xffffff]]
    : [[rod(0.021, 0.0185, 0.05, 12).translate(0, 0.018, 0), BRASSY], [ring(0.02, 0.0035).rotateX(Math.PI / 2).translate(0, 0.0, 0), OLD], [ring(0.0175, 0.003).rotateX(Math.PI / 2).translate(0, 0.044, 0), BRASSY], [rod(0.0145, 0.0125, 0.024, 12).translate(0, 0.053, 0), BRASSY], ...inCircle(4, (angle): Pieces[number] => [box(0.005, 0.03, 0.005).translate(0, 0.016, 0.021).rotateY(angle), OLD])],
    (part) => part.rotateX(back).rotateZ(-lean).translate(x, y, z));
  return twice([solid([...one([0.172, 1.505, -0.03], 0.5, 0.12), ...one([0.214, 1.492, -0.06], 0.95, -0.05)], ofBone("shoulderL"))]);
};

const [CUFF, WRIST] = [0.512, 0.745];
const bracer = once(() => painting(384, 384, (u, v) => {
  const x = mix(CUFF, WRIST, v);
  if (x > 0.655) {
    /* wound with straps, blue below them */
    const part = ((x - 0.655) / 0.0225) % 1;
    return part < 0.62 ? banded(u, v, part / 0.62) : leather(NAVY, u, v);
  }
  const seam = Math.min(Math.abs(x - 0.522), Math.abs(x - 0.645), Math.abs(Math.abs(u - 0.5) - 0.27) * 0.24);
  return dim(leather(rgb(0x5c4a38), u, v, { worn: 0.7 }), 1 - 0.55 * line(seam, 0.002), 0.4 - 0.4 * line(seam, 0.002) + 0.5 * line(seam - 0.005, 0.0016));
}, 6));
const glove = once(() => painting(192, 192, (u, v) => { const knuckles = v > 0.78 ? leather(NAVY, u, v) : leather(BRONZE, u, v, { worn: 0.6 }); return dim(knuckles, 1 - 0.5 * line(v - 0.78, 0.02) - 0.4 * line(Math.abs(u - 0.5) - 0.17, 0.012)); }, 4));
const fingers = once(() => painting(96, 128, (u, v) => (v < 0.36 ? dim(leather(v > 0.27 ? NAVY : BRONZE, u, v), 1 - 0.4 * line(v - 0.27, 0.02), 0.3) : { color: blend(SKIN, rgb(0xb07864), 0.35 * smooth(0.45, 0.36, v) + 0.3 * smooth(0.9, 1, v)), rough: 0.5 }), 3));
/** Something that looks to the front is put on the arm, and looks away from it */
const onSleeve = (geometry: BufferGeometry, angle: number, x: number, lift: number) => geometry.rotateX(angle - Math.PI / 2).translate(...onArm(WOMAN, angle, x, lift));
const clockwork = (): BufferGeometry => solid([
  ...placed(gear(0.028, 18, { spokes: 5, color: 0x8b9490, isFull: true }), (part) => onSleeve(part, 1.05, 0.548, 0.026)), ...placed(gear(0.016, 12, { spokes: 4, color: 0x94743c, isFull: true }), (part) => onSleeve(part, 1.0, 0.596, 0.025)),
  /* two horns towards the elbow, a spring, a handle and an orange light */
  ...[1.75, 0.45].map((angle): Pieces[number] => [tube([onArm(WOMAN, angle, 0.555, 0.018), onArm(WOMAN, angle, 0.525, 0.036), onArm(WOMAN, angle, 0.49, 0.04), onArm(WOMAN, angle, 0.462, 0.028)], [0.0085, 0.0085, 0.0055, 0.0008], 8), 0x4c351a]),
  [tube([onArm(WOMAN, -0.35, 0.545, 0.026), onArm(WOMAN, -0.35, 0.64, 0.026)], [0.007, 0.007], 8), 0x3a3a3c], ...Array.from({ length: 9 }, (_, index): Pieces[number] => [ring(0.011, 0.0028).rotateY(Math.PI / 2).translate(...onArm(WOMAN, -0.35, 0.548 + index * 0.0108, 0.026)), 0x8d8a80]),
  [tube([onArm(WOMAN, -0.35, 0.548, 0.03), onArm(WOMAN, -0.35, 0.53, 0.058), onArm(WOMAN, -0.35, 0.512, 0.058), onArm(WOMAN, -0.35, 0.508, 0.02)], [0.0045, 0.0045, 0.0045, 0.0045], 7), 0x6c7a86], [box(0.034, 0.014, 0.018).translate(...onArm(WOMAN, -0.75, 0.615, 0.024)), 0xd8701c, 1.3],
], pinned(ofArm, [0.6, 1.44, -0.06]));
const armband = (geometry: BufferGeometry[]) => merged(geometry);
const arms: Skin[] = [
  { build: () => arm(WOMAN, { from: 0.168, to: 0.56 }), material: paintedWith(skinned) },
  { build: () => flipped(arm(WOMAN, { from: 0.17, to: 0.535, columns: 48, rows: 72, lift: (angle, x) => 0.011 + 0.006 * smooth(0.36, 0.48, x) + 0.0035 * Math.sin(x * 92 + Math.sin(angle * 2) * 2.6) - 0.008 * smooth(0.5, 0.53, x) })), material: paintedWith(sleeve) },
  { build: () => armband([arm(WOMAN, { from: 0.352, to: 0.378, columns: 40, rows: 5, lift: 0.006 }), arm(WOMAN, { from: 0.372, to: 0.4, columns: 40, rows: 5, lift: (angle, x) => 0.006 + 0.03 * smooth(0.376, 0.4, x) * Math.max(0, Math.cos(angle - 0.4)) })]), material: paintedWith(cuffed) },
  { build: () => merged(pauldrons()), material: paintedWith(lame) },
  metalwork(() => lamps(false), 0.38, 0.6),
  { build: () => merged(lamps(true)), material: colored(0.2, 0, GLASS, 0.75) },
  { build: () => merged(twice([arm(WOMAN, { from: CUFF, to: WRIST, columns: 40, rows: 60, lift: (_, x) => curve([[0.512, 0.02], [0.522, 0.022], [0.64, 0.019], [0.654, 0.017], [0.658, 0.009], [0.745, 0.006]])(x) + (x > 0.66 ? 0.0025 * Math.abs(Math.sin(((x - 0.655) / 0.0225) * Math.PI)) : 0) })])), material: paintedWith(bracer) },
  metalwork(() => twice([clockwork()]), 0.45, 0.5),
  { build: () => merged(twice(hand(WOMAN, 0.0018).slice(0, 1))), material: paintedWith(glove) },
  { build: () => merged(twice(hand(WOMAN, 0.0004).slice(1))), material: paintedWith(fingers) },
];

/* ---- the lower body ---- */

/** Cloth that hangs around her hips. Below them it goes on like a cone. */
const onHips = (angle: number, y: number, lift: number, flare = 0.1): Point => { const [x, , z] = onTorso(WOMAN, angle, Math.max(y, 0.92), lift + Math.max(0, 0.92 - y) * flare); return [x, y, z]; };
const trousers = once(() => painting(320, 512, (u, v) => {
  const angle = around(u);
  const seam = Math.min(Math.abs(Math.abs(angle) - 0.55) * 0.075, Math.abs(Math.abs(angle) - 1.5) * 0.075);
  return dim(leather(blend(NAVY, BLUE, 0.35 * bump(Math.abs(angle) - 1.0, 0, 0.5, 1)), u, v, { worn: 0.5 }), 1 - 0.45 * line(seam, 0.0022), -0.3 * line(seam, 0.0022));
}, 5));
/** The two parts of her coat. Their picture begins at the lower edge. */
const RIBS = 0.225;
const coat = once(() => painting(512, 768, (u, v) => {
  const sides = Math.min(u, 1 - u) * 0.42;
  if (v < RIBS) {
    const part = (v / RIBS) * 9;
    return dim(banded(u, v, part), 1 - 0.5 * smooth(RIBS - 0.008, RIBS, v) + 0.3 * smooth(0.02, 0, v));
  }
  const fold = Math.sin(u * 15 + Math.sin(v * 7 + u * 5) * 1.3) * 0.5 + 0.5;
  const base = folded(leather(blend(BLUE, NAVY, 0.45 * smooth(0.75, 0.25, v)), u * 2, v * 2, { worn: 0.35 }), fold, 0.3 * smooth(0.95, 0.4, v));
  /* a longer piece of leather over it, down to her thighs */
  const flap = v - 0.64 - 0.1 * Math.abs(u - 0.4);
  const above = flap > 0 ? dim({ ...base, color: blend(base.color, SKY, 0.28) }, 1.05, 0.5) : dim(base, 1 - 0.4 * smooth(-0.03, 0, flap));
  return corded(corded(above, Math.abs(flap) * 0.7, 0.004), sides, 0.006);
}, 6));
const hem = (u: number) => 0.335 - 0.155 * (1 - Math.abs(u * 2 - 1) ** 1.15);
const tails = () => twice([cloth(44, 48, (u, v) => {
  const angle = mix(0.72, 2.42, u);
  const y = mix(hem(u), 1.03 + 0.03 * Math.sin(u * Math.PI), v);
  return onHips(angle, y, 0.016 + 0.02 * smooth(0.99, 0.86, y) + 0.012 * Math.sin(u * 15 + 1) * smooth(0.85, 0.4, y), 0.26);
}, ofSkirt(0.9))]);

const [TABARD_LOW, TABARD_HIGH] = [0.44, 1.0];
/** The outline of a crown with three points, below 0 inside of it */
const crownAt = (x: number, y: number, wide: number, top: number, dip: number) => Math.max(Math.abs(x) - wide, y - top + dip * (1 - Math.abs(Math.abs(x) / wide)) );
const tabard = once(() => painting(320, 1024, (u, v) => {
  const [x, y] = [(u - 0.5) * 0.2, mix(TABARD_LOW, TABARD_HIGH, v)];
  const side = Math.abs(x);
  const round = 0.02 * smooth(0.06, 0.1, side);
  const away = Math.min(0.1 - side, y - TABARD_LOW - round);
  /* seams that run down, and bend to the outside above the ornament */
  const seams = Math.min(Math.abs(side - (0.02 + 0.026 * smooth(0.74, 0.69, y))) + (y < 0.6 ? 1 : 0), Math.abs(side - (0.048 + 0.03 * smooth(0.63, 0.58, y))) + (y < 0.56 ? 1 : 0), Math.abs(side - 0.074) + (y < 0.6 ? 1 : 0), Math.abs(y - 0.79 + side * 1.1) + (side > 0.02 ? 1 : 0));
  let texel = dim(pale(u, v * 3, seams, 0.1 + 0.2 * spots(u, v * 3, 6)), 1);
  /* towers with points: the outer ones, the tall one and the wide one before it */
  for (const [middle, wide, top, dip] of [[0.078, 0.018, 0.545, 0.02], [0, 0.024, 0.625, 0.024], [0, 0.047, 0.572, 0.04]]) {
    const edge = crownAt(side - middle, y, wide, top, dip);
    if (edge < 0) texel = edge > -0.0065 ? dim(leather(BLUE, u, v), 1.15, 0.6) : edge > -0.013 ? dim(leather(rgb(0x94682e), u, v), 1, 0.6) : dim(pale(u, v * 3, 1, 0.15), 1);
  }
  return corded(texel, away, 0.0075);
}, 6));

const [BOOT_LOW, BOOT_HIGH] = [0.13, 0.5];
const boot = once(() => painting(512, 640, (u, v) => {
  const [angle, y] = [around(u), mix(BOOT_LOW, BOOT_HIGH, v)];
  /* laces at the front, bronze ribs outside, and blue ribs at the back */
  if (Math.abs(angle + 0.25) < 0.62) {
    const side = (angle + 0.25) / 0.62;
    const step = (y / 0.034) % 1;
    const lace = Math.min(Math.abs(step - 0.5 - side * 0.42), Math.abs(step - 0.5 + side * 0.42));
    const isHook = Math.abs(Math.abs(side) - 0.86) < 0.07 && Math.abs(step - 0.1) < 0.12;
    if (isHook) return metal(rgb(0xb0a890), u, v, 0.9);
    const base = leather(blend(BLUE, NAVY, 0.5 + 0.4 * smooth(0.7, 0, Math.abs(side))), u, v);
    return dim({ ...base, color: blend(base.color, rgb(0x0b1c30), line(lace, 0.07, 0.03) * 0.85) }, 1, line(lace, 0.07, 0.03) * 0.6);
  }
  if (angle > 0.3 && angle < 2.5) {
    /* the blue part grows from below */
    const blue = 0.3 - Math.abs(angle - 1.75) * 0.11 - y;
    if (blue > 0) return corded(dim(leather(BLUE, u, v), 0.75 + 0.5 * Math.abs(Math.sin(angle * 9)), Math.abs(Math.sin(angle * 9)) * 0.7), blue * 0.5, 0.004);
    return dim(leather(blend(BRONZE, rgb(0xb08a48), 0.35), u, v, { worn: 0.4 }), 0.5 + 0.7 * Math.abs(Math.sin(angle * 5.6)) ** 0.6, Math.abs(Math.sin(angle * 5.6)) * 0.9);
  }
  return dim(leather(BLUE, u, v), 0.7 + 0.35 * Math.abs(Math.sin(angle * 7)), Math.abs(Math.sin(angle * 7)) * 0.6);
}, 7));
const drape = once(() => painting(384, 192, (u, v) => { const fold = Math.abs(Math.sin((v * 3.4 + Math.sin(u * Math.PI * 2) * 0.8) * Math.PI)); return dim(folded(fabric(blend(BLUE, SKY, 0.35 * fold), u, v, { worn: 0.3 }), fold, 0.65), 1, fold * 0.4); }, 7));
const fold = once(() => painting(256, 64, (u, v) => corded(leather(BRONZE, u * 2, v, { worn: 0.6 }), Math.min(v, 1 - v) * 0.05, 0.005, rgb(0xb89a6a)), 5));
const shoes = once(() => painting(256, 384, (u, v) => {
  const seam = Math.min(Math.abs(v - 0.66), Math.abs(Math.abs(u - 0.5) - 0.3 + v * 0.1));
  const lace = v > 0.32 && v < 0.62 && Math.abs(u - 0.5) < 0.12 ? line(((v * 24) % 1) - 0.5, 0.2) : 0;
  return dim(leather(GRAY, u, v, { worn: 0.6 }), 1 - 0.5 * line(seam, 0.008) + 0.5 * lace, lace * 0.7 - 0.3 * line(seam, 0.008));
}, 5));

const lowerBody: Skin[] = [
  { build: () => merged([...twice([leg(WOMAN, { from: 0.46, to: 0.99, columns: 44, rows: 40, lift: 0.004 })]), torso(WOMAN, { from: 0.8, to: 0.96, columns: 44, rows: 12, lift: 0.004 })]), material: paintedWith(trousers) },
  { build: () => merged(tails()), material: paintedWith(coat) },
  {
    build: () => cloth(18, 60, (u, v) => {
      const [x, y] = [(u - 0.5) * mix(0.215, 0.124, smooth(0.2, 1, v)) - 0.008 * smooth(0.6, 1, v), mix(TABARD_LOW + 0.02 * smooth(0.6, 1, Math.abs(u * 2 - 1)), TABARD_HIGH, v)];
      const [, , z] = onHips(0, y, mix(0.018, 0.009, smooth(0.93, 1, y)), 0.1);
      return [x, y, z - 0.012 * (u * 2 - 1) ** 2 + 0.004 * Math.sin(y * 16 + u * 4) * (1 - v)];
    }, ofSkirt(0.62)),
    material: paintedWith(tabard),
  },
  /* the straps that hold the coat at her thighs */
  { build: () => merged(twice([leg(WOMAN, { from: 0.8, to: 0.826, columns: 40, rows: 5, lift: (angle) => 0.012 + 0.004 * Math.cos(angle) })])), material: paintedWith(fold) },
  { build: () => merged(twice([leg(WOMAN, { from: BOOT_LOW, to: BOOT_HIGH, columns: 72, rows: 52, lift: (angle, y) => 0.011 + (angle > 0.3 && angle < 2.5 ? 0.004 + 0.002 * Math.abs(Math.sin(angle * 5.6)) : 0) + 0.004 * smooth(0.44, 0.5, y) })])), material: paintedWith(boot) },
  /* blue cloth that is wound around her knees, over a bronze edge */
  { build: () => merged(twice([cloth(44, 22, (u, v) => { const angle = around(u); const y = mix(0.505 + 0.03 * Math.cos(angle - 1), 0.605 + 0.04 * Math.cos(angle - 1.2), v); return onLeg(WOMAN, angle, y, 0.017 + 0.012 * Math.sin(v * Math.PI) + 0.005 * Math.sin((v * 3.4 + Math.sin(u * Math.PI * 2) * 0.8) * Math.PI * 2)); }, ofLeg, true)])), material: paintedWith(drape) },
  { build: () => merged([...twice([leg(WOMAN, { from: 0.47, to: 0.522, columns: 40, rows: 6, lift: (_, y) => mix(0.019, 0.028, smooth(0.47, 0.522, y)) })]), ...twice([leg(WOMAN, { from: 0.105, to: 0.15, columns: 40, rows: 8, lift: (_, y) => 0.014 + 0.01 * smooth(0.105, 0.15, y) })])]), material: paintedWith(fold) },
  { build: () => merged(twice(shoe({ heel: 0.013, wide: 1.06 }))), material: paintedWith(shoes) },
  metalwork(() => {
    const below: Weigh = pinned(ofSkirt(0.62), [0, 0.45, 0]);
    const [, , front] = onHips(0, 0.44, 0.02, 0.1);
    const diamond = (size: number, thick: number) => plate([[0, size * 0.62], [size, 0], [0, -size * 0.62], [-size, 0]], thick, 0.004);
    return [
      solid([[diamond(0.08, 0.008).translate(0, 0.436, front), 0x1b80bc], [diamond(0.058, 0.012).translate(0, 0.436, front), 0x7d5a2c], [diamond(0.032, 0.017).translate(0, 0.436, front), 0x1f8ccc]], below),
      ...[[0.505, 0.6], [0.505, 1.0], [0.505, 1.4]].map(([y, angle]) => merged(twice([solid(both((side): Pieces[number] => [shard(0.012, 0.02, 0.01, 4).translate(...onLeg(WOMAN, angle, y - 0.05 + side * 0.014, 0.018)), 0xb59b62]), pinned(ofLeg, [0.1, 0.45, 0]))]))),
      /* the handle of a second blade at her right side, with a round end */
      solid([[ball(0.022, 2).scale(1, 1.25, 1).translate(-0.196, 1.02, 0.075), 0x7e8464], [tube([[-0.196, 1.0, 0.072], [-0.2, 0.93, 0.055]], [0.009, 0.01], 8), 0x8c6a34], [tube([[-0.236, 0.945, 0.07], [-0.2, 0.925, 0.055], [-0.165, 0.945, 0.055]], [0.004, 0.008, 0.004], 7), 0x7d8a78], [tube([[-0.2, 0.93, 0.055], [-0.232, 0.62, -0.02], [-0.262, 0.32, -0.09]], [0.0085, 0.0075, 0.0008], 5), 0x6e7478]], pinned(ofSkirt(0.6), [-0.19, 0.85, 0])),
    ];
  }, 0.4, 0.5),
];

/* ---- the head ---- */

/** Where her hair is tied together */
const TIE: Point = [0, 1.812, -0.088];
function hair(): BufferGeometry[] {
  const random = createRandom(11);
  const locks: BufferGeometry[] = [];
  const add = (path: Point[], wide: number, more: Partial<Parameters<typeof lock>[1]> = {}) => locks.push(lock(path, { wide: wide * (0.9 + random() * 0.25), phase: random() * 6, window: random(), wave: 0.0015, ...more }));
  /* combed back to the tie from all around her head */
  for (const layer of [0, 1]) for (let index = 0; index < 30; index++) {
    const angle = mix(0.95, Math.PI * 2 - 0.95, (index + random() * 0.5) / 30);
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const [more, low] = [layer * 0.003 + random() * 0.002, mix(1.655, 1.735, smooth(-0.7, 0.35, z))];
    add([[x * 0.074, low, z * 0.086 - 0.006], [x * (0.08 + more), mix(low, 1.8, 0.45), z * 0.088 - 0.012], [x * (0.066 + more), 1.796 + more, z * 0.06 - 0.03], [x * 0.03, 1.822 + more, -0.066], TIE], 0.017, { from: 0.12, pointed: 0.95, rows: 16 });
  }
  /* over the top of her head */
  for (let index = 0; index < 18; index++) {
    const on = (index / 17) * 2 - 1;
    add([[on * 0.05, 1.8, 0.058], [on * 0.052, 1.823 - 0.012 * on * on, 0.02], [on * 0.045, 1.83 - 0.012 * on * on, -0.03], [on * 0.02, 1.826, -0.07], TIE], 0.013, { from: 1, pointed: 0.95, rows: 14 });
  }
  /* the fringe ends in a straight line above her eyes */
  for (const layer of [0, 1]) for (let index = 0; index < 22; index++) {
    const on = ((index + random() * 0.4) / 21.4) * 2 - 1;
    const more = layer * 0.003;
    const [side, front] = [Math.sin(on * 1.02), Math.cos(on * 1.02)];
    add([[on * 0.03, 1.828 + more, 0.006], [on * 0.05, 1.818 + more, 0.05], [side * (0.071 + more), 1.782, front * (0.097 + more)], [side * (0.077 + more), 1.742, front * (0.103 + more) + 0.001], [side * (0.0765 + more), 1.7155 - random() * 0.003 - 0.006 * on * on, front * (0.1035 + more)]], 0.0092, { from: 0.7, pointed: 0.985, rows: 16, wave: 0 });
  }
  /* thin strands before her ears */
  for (const side of [1, -1]) for (let index = 0; index < 4; index++) {
    const deep = 0.044 - index * 0.011;
    add([[side * 0.066, 1.78, deep], [side * 0.078, 1.72, deep + 0.004], [side * 0.081, 1.65, deep], [side * (0.08 + index * 0.002), 1.58, deep - 0.004], [side * 0.078, 1.525 + index * 0.012, deep]], 0.0075, { wave: 0.003 });
  }
  /* the ponytail: up from the tie and down to between her shoulders */
  for (let index = 0; index < 34; index++) {
    const angle = index * 2.4;
    const out = Math.sqrt((index + 0.5) / 34);
    const [x, z] = [Math.cos(angle) * out, Math.sin(angle) * out];
    add([TIE, [x * 0.02, 1.848 + z * 0.014, -0.118 + z * 0.01], [x * 0.036, 1.815 + z * 0.02, -0.158 - z * 0.012], [x * 0.042, 1.72, -0.176 - z * 0.022], [x * 0.036, 1.6, -0.178 - z * 0.022], [x * 0.022, 1.47 + random() * 0.05, -0.172 - z * 0.012]], 0.015, { from: 0.6, wave: 0.004 });
  }
  const under = cloth(36, 18, (u, v) => {
    const [angle, y] = [around(u), mix(1.64, 1.822, v)];
    const forward = Math.cos(angle);
    const flat = Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 1.72) / 0.104) ** 2.4));
    return [Math.sin(angle) * 0.075 * flat, y, forward > 0 ? forward * (y > 1.765 ? 0.086 : -0.004) * flat : forward * 0.09 * flat - 0.006];
  }, ofHair);
  return [under, ...locks];
}
const head: Skin[] = [
  ...headOf({ skin: 0xe6c8ba, lips: 0xc2566e, iris: 0x3c3224, irisLight: 0x6c6048, brows: 0x20130f, makeUp: [0x3c2626, 0.75], ears: true }),
  hairOf(hair, strands(0x070506, 0x3c1214, 0.42)),
  metalwork(() => { const [x, y, z] = [TIE[0], TIE[1] - 0.034, TIE[2] - 0.004]; return [solid([[ring(0.014, 0.005).rotateX(0.7).translate(x, y, z), 0x2a1a14]], ofBone("head"))]; }),
];

export const MAI_TRIN: Costume = {
  colors: { body: 0xe6c8ba, joints: 0xe6c8ba, armor: 0x8f8c5e, cloth: 0x1273ae, accent: 0x7d5626, glow: 0x9fe6ff, shine: 0.6 },
  proportions: { head: 0.94 },
  narrow: 0.88,
  upright: 0.8,
  openHands: 0.35,
  parts: [],
  skins: [...head, ...upperBody, ...arms, ...lowerBody],
};
