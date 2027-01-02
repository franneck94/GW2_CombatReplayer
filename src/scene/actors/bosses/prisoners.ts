/* The two who have to help Samarog, after their models in the game: Guldhem, a fat gray jotun with painted spirals and a cape of fur, and Rigom, a prisoner in rags. */
import { arm, cloth, hand, leg, MAN, ofArm, ofBone, ofFoot, ofLeg, ofSkirt, ofTorso, onArm, onLeg, onTorso, pinned, shoe, torso, type Build, type Point, type Skin } from "../../figure/anatomy.ts";
import { hairOf, headOf, lock, strands } from "../../figure/face.ts";
import { fabric, folded, merged, metalwork, solid, twice } from "../../figure/garments.ts";
import { tube } from "../../figure/geometry.ts";
import { blend, bump, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import { createRandom } from "../../arena/random.ts";
import type { Costume } from "../look.ts";
import { thorn } from "./husks.ts";

const around = (u: number) => (u - 0.5) * Math.PI * 2;
const dim = (texel: Texel, light: number): Texel => ({ ...texel, color: lit(texel.color, light) });
/** A torn edge: how far it is cut in at a place along it, from 0 to 1 */
const torn = (at: number, seed = 0) => { const tooth = Math.abs(((((at + 0.13 * Math.sin(at * 2.7 + seed)) % 1) + 1) % 1) * 2 - 1); return tooth * (0.45 + 0.55 * Math.sin(Math.floor(at) * 4.1 + seed) ** 2); };
const rag = (color: Rgb, folds: number, worn = 0.55) => once(() => painting(320, 320, (u, v) => dim(folded(fabric(color, u, v, { worn, weave: 0.1 }), Math.sin(u * folds + Math.sin(v * 7 + u * 4) * 1.6) * 0.5 + 0.5, 0.6), 0.75 + 0.45 * spots(u, v, 5, 4))));
/** Bare feet: a shoe of skin with toes, and nails or claws on them */
const feet = (wide: number, picture: () => ReturnType<ReturnType<typeof paintedWith>>, claw: number, size: number): Skin[] => {
  const toes = [0, 1, 2, 3, 4].map((index): Point => [0.089 + wide * (-0.03 + index * 0.0155), 0.017, 0.16 - 0.009 * index * (index > 1 ? 1 : 0.4)]);
  return [
    { build: () => merged(twice([...shoe({ heel: 0.004, wide, toe: 0.165 }), ...toes.map(([x, y, z], index) => cloth(10, 8, (u, v) => { const [angle, up] = [around(u), (v - 0.5) * Math.PI]; const thick = (index ? 0.0085 : 0.013) * wide; return [x + Math.sin(angle) * Math.cos(up) * thick, y + Math.cos(angle) * Math.cos(up) * thick * 0.9, z + Math.sin(up) * 0.022]; }, ofFoot, true))])), material: picture },
    metalwork(() => twice([solid(toes.map(([x, y, z]) => [thorn([x, y + 0.006, z + 0.012], [0, -0.25, 1], size, 0.3), claw]), pinned(ofFoot, [0.1, 0, 0.16]))]), 0.5, 0),
  ];
};
const neckOf = (color: number, wide: number): Skin => ({
  build: () => cloth(28, 10, (u, v) => { const angle = around(u); const size = wide * (1 + 0.3 * smooth(0.35, 0, v)); return [Math.sin(angle) * size, mix(1.45, 1.63, v), Math.cos(angle) * size + mix(-0.022, 0.004, v)]; }, (x, y, z) => ofTorso(x * 0.3, y, z), true),
  material: paintedWith(once(() => painting(64, 64, (u, v) => ({ color: lit(rgb(color), 1 - 0.45 * smooth(0.5, 0.85, v) + 0.1 * spots(u, v, 9)), rough: 0.6 })))),
});

/* ---- Guldhem ---- */

const [HIDE, VIOLET, CHEST, CHALK] = [0x474c50, 0x2e2a36, 0x7c8486, 0xa9b0ac].map(rgb);
const JOTUN: Build = {
  ...MAN,
  wide: (y) => MAN.wide(y) * (1.14 + 0.44 * bump(0, y - 1.06, 1, 0.13)),
  front: (y) => MAN.front(y) * (1.3 + bump(0, y - 1.06, 1, 0.13)),
  back: (y) => MAN.back(y) * 1.45,
  torso: (angle, y) => MAN.torso(angle, y) * 0.6,
  arm: (x) => MAN.arm(x) * 1.42, leg: (y) => MAN.leg(y) * 1.2, hand: 1.6,
};
/** Rings in rings, as they are painted on his skin. The distance is in turns. */
const spiral = (x: number, y: number, size: number) => { const away = Math.hypot(x, y) / size; return away > 1 ? 0 : line(((away * 3 + Math.atan2(y, x) / (Math.PI * 2) + 1) % 1) - 0.5, 0.16, 0.08); };
const painted = (base: Rgb, u: number, v: number, paint: number): Texel => {
  const grain = spots(u, v, 40, 3);
  return { color: blend(lit(base, 0.75 + 0.5 * spots(u, v, 6, 1) + 0.2 * (grain - 0.5)), CHALK, 0.5 * paint * (0.6 + 0.4 * grain)), height: grain * 0.2, rough: 0.62 };
};
const jotunTrunk = once(() => painting(512, 512, (u, v) => {
  const [angle, y] = [around(u), mix(0.84, 1.505, v)];
  const pale = smooth(1.5, 0.5, Math.abs(angle)) * smooth(1.46, 1.38, y);
  return painted(blend(HIDE, CHEST, pale), u, v, Math.max(spiral((angle + 0.72) * 0.16, y - 1.36, 0.05), 0.5 * line(Math.abs(angle - 0.25) - 0.12 - 0.1 * Math.sin(y * 16), 0.02)));
}, 5));
const jotunArm = once(() => painting(256, 512, (u, v) => { const x = mix(0.16, 0.745, v); return painted(blend(HIDE, VIOLET, smooth(0.35, 0.55, x)), u, v, Math.max(spiral(around(u) * 0.07, x - 0.4, 0.06), line(x - 0.335, 0.006), line(x - 0.49, 0.006))); }, 4));
const jotunLeg = once(() => painting(256, 512, (u, v) => { const y = mix(0.07, 0.97, v); return painted(blend(VIOLET, HIDE, smooth(0.3, 0.8, y)), u, v, Math.max(spiral((around(u) - 1.3) * 0.06, y - 0.36, 0.07), line(y - 0.2 - 0.01 * Math.sin(u * 40), 0.005))); }, 4));
const jotunSkin = once(() => painting(64, 64, (u, v) => painted(VIOLET, u, v, 0), 3));
const fur = once(() => painting(256, 256, (u, v) => { const hair = spots(u, v * 0.14, 70, 3) * 0.6 + spots(u, v * 0.3, 34, 6) * 0.4; return { color: lit(rgb(0x2f2825), 0.35 + 1.25 * hair), height: hair, rough: 0.95 }; }, 8));
/** A layer of the cape, from his neck over the shoulders. Its lower edge is torn. */
const cape = (long: number, lift: number, seed: number) => cloth(112, 14, (u, v) => {
  const angle = around(u);
  const part = v * (1 - 0.3 * torn(u * 26, seed));
  const [side, forward] = [Math.sin(angle), Math.cos(angle)];
  /* it is open at his chest */
  const down = part * long * (1 - 0.72 * smooth(0.5, 0.95, forward));
  const out = smooth(0, 0.55, part);
  return [side * (mix(0.1, 0.285, out) + lift), 1.55 - 0.035 * out - down * smooth(0, 1, part), forward * (mix(0.085, forward > 0 ? 0.165 : 0.2, out) + lift) - 0.03];
}, (x, y, z) => ofTorso(x * 0.55, Math.max(1.36, Math.min(y, 1.48)), z), true);
/** A rag that hangs from his hips, at the front or at the back */
const flap = (middle: number, wide: number, low: number, seed: number) => cloth(36, 24, (u, v) => {
  const angle = middle + (u * 2 - 1) * wide;
  const y = mix(low + 0.16 * torn(u * 5, seed), 1.02, v);
  const [x, , z] = onTorso(JOTUN, angle, Math.max(y, 0.93), 0.022);
  return [x * (1 - 0.1 * (1 - v)), y, z * mix(0.9, 1, v) + 0.012 * Math.sin(u * 17 + v * 3) * (1 - v)];
}, ofSkirt(0.7));
const BROWN = rag(rgb(0x3d332d), 26);

const GULDHEM_FIT = { wide: 1.14, raised: 0.1 };
const GULDHEM_SKINS: Skin[] = [
  ...headOf({
    skin: 0x5f6b6a, shade: 0x2c3236, lips: 0x3c3a40, iris: 0x9a9a80, irisLight: 0xc8c4a0, brows: 0x3a4244, male: 1, ears: true, makeUp: [0x14161a, 0.8], fit: GULDHEM_FIT,
    paint: (x, y, z, color) => blend(blend(color, rgb(0x2f383a), 0.5 * smooth(0.06, -0.04, z)), rgb(0xc4ccc4), 0.85 * line(x, 0.0055, 0.003) * smooth(1.725, 1.745, y) * smooth(-0.07, -0.03, z)),
  }),
  neckOf(0x4c5558, 0.088),
  /* tusks that stand up from his lower jaw */
  metalwork(() => [solid([1, -1].map((side) => [thorn([side * 0.016, 1.622, 0.096], [side * 0.2, 1, 0.15], 0.024, 0.28), 0xb8b098]), ofBone("head"))], 0.5, 0),
  { build: () => torso(JOTUN, { from: 0.84, to: 1.505, columns: 64, rows: 48 }), material: paintedWith(jotunTrunk) },
  { build: () => merged(twice([arm(JOTUN, { from: 0.162, to: 0.745 })])), material: paintedWith(jotunArm) },
  { build: () => merged(twice(hand(JOTUN))), material: paintedWith(jotunSkin) },
  { build: () => merged(twice([leg(JOTUN, { from: 0.07, to: 0.97 })])), material: paintedWith(jotunLeg) },
  ...feet(1.45, paintedWith(jotunSkin), 0x1c1a1c, 0.045),
  { build: () => merged([cape(0.25, 0.012, 2), cape(0.16, 0.022, 7)]), material: paintedWith(fur) },
  /* cloth that is wound around his belly, with a knot at his right side */
  { build: () => torso(JOTUN, { from: 0.9, to: 1.2, columns: 72, rows: 26, lift: (angle, y) => 0.02 * smooth(1.2, 1.17, y) * smooth(0.9, 0.93, y) + 0.008 * Math.sin(y * 90 + Math.sin(angle) * 4) }), material: paintedWith(rag(rgb(0x4a3d33), 9)) },
  { build: () => merged([flap(0, 0.95, 0.36, 1), flap(Math.PI, 1.25, 0.34, 5), flap(-1.75, 0.3, 0.68, 3)]), material: paintedWith(BROWN) },
  /* strips of cloth around his left lower arm, with loose ends */
  { build: () => merged([arm(JOTUN, { from: 0.47, to: 0.69, columns: 32, rows: 44, lift: (angle, x) => 0.01 + 0.007 * Math.abs(Math.sin(x * 105 + angle * 0.5)) }), ...[0.53, 0.58, 0.63].map((x, index) => cloth(4, 8, (u, v) => { const [, y, z] = onArm(JOTUN, 0.5 - index * 0.5, x, 0.012 + v * 0.07); return [x + (u - 0.5) * 0.02 * (1.1 - v) + 0.03 * v, y - 0.02 * v, z]; }, pinned((at) => [[at > 0 ? "forearmL" : "forearmR", 1]], [x, 0, 0])))]), material: paintedWith(once(() => painting(128, 256, (u, v) => dim(fabric(rgb(0x3a3230), u, v, { worn: 0.5 }), 0.55 + 0.65 * Math.abs(Math.sin(v * 23 + u * 3)))))) },
];
export const GULDHEM: Costume = {
  colors: { body: 0x474c50, joints: 0x474c50, armor: 0x3d332d, cloth: 0x3d332d, accent: 0x6a5f4c, glow: 0x8fd8ca, shine: 0.35 },
  proportions: { head: 1.22 }, narrow: 1.16, parts: [], skins: GULDHEM_SKINS,
};

/* ---- Rigom ---- */

const [SKIN, OLIVE, MUD, TROUSERS] = [0xb98465, 0x655723, 0x3b3225, 0x3d372f].map(rgb);
const bare = once(() => painting(64, 128, (u, v) => ({ color: lit(SKIN, 0.85 + 0.25 * spots(u, v, 7) - 0.18 * smooth(0.6, 0.9, spots(u, v, 12, 4))), height: spots(u, v, 60) * 0.05, rough: 0.58 })));
const shirt = once(() => painting(512, 512, (u, v) => {
  const [angle, y] = [around(u), mix(0.9, 1.505, v)];
  const side = Math.abs(angle);
  /* open at his neck down to his chest */
  const open = (y - 1.27) * 1.9 * smooth(1.27, 1.33, y) - side + 0.03 * Math.sin(y * 130);
  if (open > 0) return { color: lit(SKIN, 0.95 - 0.35 * smooth(0.06, 0, open) - 0.15 * bump(angle, y - 1.35, 0.05, 0.08)), rough: 0.58 };
  const dirt = spots(u, v, 7, 2);
  const isOlive = smooth(1.3, 1.37, y + 0.05 * (side - 1) + 0.05 * (dirt - 0.5));
  const fold = Math.sin(angle * 11 + Math.sin(y * 24) * 1.5) * 0.5 + 0.5;
  const base = folded(fabric(blend(MUD, OLIVE, Math.max(isOlive, 0.35 * smooth(0.6, 0.75, dirt))), u * 2, v * 2, { worn: 0.5, weave: 0.1 }), fold, 0.5);
  return { ...dim(base, 1 - 0.5 * smooth(-0.05, 0, open) + 0.25 * line(open + 0.07, 0.015)), height: (base.height ?? 0) + 1 };
}, 6));
const olive = rag(OLIVE, 22);
const trousers = rag(TROUSERS, 30);
const rope = (path: Point[]) => tube(path, [0.009, 0.0105, 0.009, 0.0105, 0.009], 7);
const waist = (angle: number, y: number, lift = 0.026) => onTorso(MAN, angle, y, lift);

const RIGOM_FIT = { wide: 1.08, raised: 0.22 };
/** Thick hair that hangs down to his neck and into the forehead, and a full beard */
function shaggy(): ReturnType<typeof lock>[] {
  const random = createRandom(11);
  const locks: ReturnType<typeof lock>[] = [];
  const add = (path: Point[], wide: number) => locks.push(lock(path, { wide: wide * (0.9 + random() * 0.3), phase: random() * 6, window: random(), wave: 0.002, rows: 12, from: 0.8, pointed: 0.7 }));
  for (const layer of [0, 1]) for (let index = 0; index < 34; index++) {
    const angle = ((index + random() * 0.6) / 34) * Math.PI * 2;
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const front = smooth(0.45, 0.85, z);
    const out = 0.005 + layer * 0.005 + random() * 0.003;
    const low = mix(1.635 + random() * 0.05, 1.752 + 0.03 * random(), front);
    /* it is parted on one side */
    const aside = front * (x > -0.25 ? 0.03 : -0.02);
    add([[x * 0.012, 1.833 + out, z * 0.012 - 0.01], [x * (0.05 + out), 1.818 + out, z * 0.06 - 0.008], [x * (0.074 + out) + aside * 0.5, mix(1.755, 1.785, front), z * (0.088 + out) - 0.006], [x * (0.076 + out) + aside, low, z * mix(0.084, 0.098, front) - 0.008]], 0.018);
  }
  for (const layer of [0, 1]) for (let index = 0; index < 17; index++) {
    const angle = mix(-1.3, 1.3, (index + random() * 0.5) / 16.5);
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    const middle = bump(angle, 0, 0.6, 1);
    const top = mix(1.668, 1.636, middle);
    add([[x * 0.062, top, 0.012 + z * mix(0.06, 0.083, middle)], [x * 0.062, top - 0.02, 0.014 + z * 0.086], [x * 0.05, 1.598 - layer * 0.008, 0.012 + z * 0.084], [x * 0.036, 1.572 - layer * 0.008 - random() * 0.01, 0.012 + z * 0.07]], 0.0125);
  }
  return locks;
}
const RIGOM_SKINS: Skin[] = [
  ...headOf({
    skin: 0xb98465, lips: 0x95604f, iris: 0x3a2a1e, irisLight: 0x6a4c34, brows: 0x2a1a10, male: 1, ears: true, fit: RIGOM_FIT,
    /* the moustache, and the shade of the beard */
    paint: (x, y, z, color) => blend(color, rgb(0x2f1e12), limit(line(y - 1.6495 + 0.3 * Math.abs(x), 0.005, 0.003) * smooth(0.036, 0.028, Math.abs(x)) + smooth(1.642, 1.632, y) + smooth(1.665, 1.64, y) * smooth(0.034, 0.045, Math.abs(x))) * 0.9 * smooth(-0.005, 0.02, z)),
  }),
  hairOf(shaggy, strands(0x1a0f08, 0x5a3c24, 0.3), RIGOM_FIT), neckOf(0xb98465, 0.057),
  { build: () => torso(MAN, { from: 0.9, to: 1.505, columns: 72, rows: 56, lift: (angle, y) => (0.011 + 0.004 * Math.sin(angle * 11 + Math.sin(y * 24) * 1.5)) * smooth(1.505, 1.47, y) }), material: paintedWith(shirt) },
  /* the lower end of the shirt, below the rope */
  { build: () => cloth(80, 8, (u, v) => { const angle = around(u); const y = mix(0.83 + 0.075 * torn(u * 17, 4), 1.02, v); const [x, , z] = onTorso(MAN, angle, Math.max(y, 0.93), 0.02 + 0.03 * (1 - v) + 0.005 * Math.sin(angle * 13)); return [x, y, z]; }, ofSkirt(0.5), true), material: paintedWith(rag(MUD, 40)) },
  /* short sleeves with a torn edge */
  { build: () => merged(twice([cloth(48, 16, (u, v) => { const angle = around(u); const x = mix(0.155, 0.335 - 0.055 * torn(u * 9, 2), v); return onArm(MAN, angle, x, mix(0.022, 0.03, smooth(0, 0.35, v)) + 0.004 * Math.sin(angle * 6 + x * 30)); }, ofArm, true)])), material: paintedWith(olive) },
  { build: () => merged(twice([arm(MAN, { from: 0.162, to: 0.745 }), ...hand(MAN)])), material: paintedWith(bare) },
  { build: () => merged(twice([cloth(52, 40, (u, v) => { const angle = around(u); const y = mix(0.27 + 0.11 * torn(u * 8, 6), 0.97, v); return onLeg(MAN, angle, y, 0.018 + 0.006 * Math.sin(angle * 7 + y * 16) + 0.012 * smooth(0.5, 0.3, y)); }, (_, y) => ofLeg(1, y, 0), true)])), material: paintedWith(trousers) },
  { build: () => torso(MAN, { from: 0.81, to: 1.0, columns: 40, rows: 10, lift: 0.014 }), material: paintedWith(trousers) },
  { build: () => merged(twice([leg(MAN, { from: 0.07, to: 0.5 })])), material: paintedWith(bare) },
  ...feet(1.12, paintedWith(bare), 0x9a7460, 0.007),
  /* a rope instead of a belt, whose ends hang down */
  metalwork(() => [
    solid([[tube(Array.from({ length: 25 }, (_, index) => waist((index / 24) * Math.PI * 2, 1.015)), Array.from({ length: 49 }, (_, index) => 0.0085 + 0.002 * (index % 2)), 7), 0x8a7552], [rope([waist(0.3, 1.0), waist(0.22, 1.03, 0.034), waist(0.14, 1.0, 0.036), waist(0.2, 0.99, 0.034)]), 0x8a7552]], ofTorso),
    solid([[0.26, 0.78], [0.14, 0.84]].map(([angle, low]) => { const [x, , z] = waist(angle, 1.0, 0.034); return [rope([[x, 1.01, z], [x + 0.006, mix(1.01, low, 0.5), z + 0.012], [x, low, z + 0.008]]), 0x8a7552]; }), ofSkirt(0.4)),
  ], 0.9, 0),
];
export const RIGOM: Costume = {
  colors: { body: 0xb98465, joints: 0xb98465, armor: 0x3d372f, cloth: 0x7d6a22, accent: 0x8a7552 },
  parts: [], openHands: 0.6, upright: 0.5, skins: RIGOM_SKINS,
};
