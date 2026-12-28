/* Kela, after docs/bosses/real_boss_models/kela.png: a queen of the sea with the body of a lobster. Blue and violet shells with orange thorns grow over red flesh,
 * a crest with two lobes stands on her head, her raised claws wear golden bracelets, and two long pincers hang down before her. */
import { CatmullRomCurve3, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createRandom } from "../../arena/random.ts";
import { carving, metal } from "../../figure/garments.ts";
import { ball, cone, joinMapped, onSide, ring, sheet, tube } from "../../figure/geometry.ts";
import { blend, bump, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb } from "../../figure/painting.ts";
import { addAura, glowing, metal as metallic } from "../creature.ts";
import { all, both, crawling, floating, nodding, Sculpture, waving, type Limb, type Motion } from "../sculpture.ts";
import { pointTo, type Point } from "./bones.ts";

/* ---- what her shells look like ---- */

const [SEA, INDIGO, VIOLET, TEAL, FOAM, CRIMSON, RUST, ORANGE, YELLOW, FLESH, DARK] = [0x345a86, 0x242c62, 0x54407c, 0x34666c, 0x93aab8, 0x8e1f2a, 0x9a3a1c, 0xd8701e, 0xd6b22c, 0x842630, 0x2a0a12].map(rgb);
/** Colors from one to the next */
const ramp = (steps: [at: number, color: Rgb][], value: number): Rgb => {
  const next = steps.findIndex(([at]) => at > value);
  if (next === 0) return steps[0][1];
  if (next < 0) return steps[steps.length - 1][1];
  const [[from, before], [to, after]] = [steps[next - 1], steps[next]];
  return blend(before, after, (value - from) / (to - from));
};
/** The distance to the edge between the cells of an irregular net, and the light of the own cell */
function cells(x: number, y: number, columns: number): [away: number, light: number] {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  const chance = (a: number, b: number, more: number) => { const value = Math.sin((((a % columns) + columns) % columns) * 127.1 + b * 311.7 + more) * 43758.5453; return value - Math.floor(value); };
  let [first, second, own] = [9, 9, 0];
  for (let b = row - 1; b <= row + 1; b++) for (let a = column - 1; a <= column + 1; a++) {
    const away = Math.hypot(a + 0.2 + 0.6 * chance(a, b, 0) - x, b + 0.2 + 0.6 * chance(a, b, 9) - y);
    if (away < first) [first, second, own] = [away, first, chance(a, b, 21)];
    else if (away < second) second = away;
  }
  return [second - first, own];
}

/** Claws, legs and thorns: blue at their root (v is 0), then red with rough orange bumps, and a smooth yellow tip */
const claw = once(() => painting(512, 768, (u, v) => {
  const patch = spots(u, v, 5, 3) - 0.5;
  const at = v + patch * 0.16 + 0.05 * Math.cos((u - 0.5) * Math.PI * 2);
  const base = ramp([[0, TEAL], [0.12, SEA], [0.34, blend(SEA, VIOLET, 0.55)], [0.5, blend(VIOLET, CRIMSON, 0.5)], [0.62, CRIMSON], [0.74, RUST], [0.86, ORANGE], [0.94, YELLOW], [1, blend(YELLOW, DARK, 0.3)]], at);
  /* streaks along it, veins with light between them, and warts where it is orange */
  const streak = spots(u * 1, v * 0.25, 48, 5);
  const [away, light] = cells(u * 16, v * 26, 16);
  const warts = smooth(0.5, 0.66, at) * smooth(0.96, 0.84, at);
  const wart = smooth(0.1, 0.5, away);
  const furrow = line(((v * 11 + 0.7 * Math.cos((u - 0.5) * Math.PI * 2) + spots(u, v, 7) * 0.9) % 1) - 0.5, 0.05, 0.05) * smooth(0.6, 0.45, at) * smooth(0.02, 0.08, v);
  const shine = limit(0.55 * smooth(0.55, 0.8, spots(u, v, 9, 7)) * smooth(0.55, 0.3, at));
  let color = lit(blend(base, FOAM, shine * 0.7), 0.72 + streak * 0.5);
  color = blend(color, blend(DARK, CRIMSON, 0.3), warts * (1 - wart) * 0.75);
  color = blend(color, blend(ORANGE, YELLOW, light), warts * wart * 0.5);
  color = blend(color, blend(DARK, ORANGE, 0.45), furrow * 0.85);
  return { color, height: streak * 0.25 + warts * wart * 1.1 - furrow * 0.8 + spots(u, v, 90) * 0.1, rough: mix(0.36, 0.6, warts), metal: 0.05 };
}, 5));
/** Plates that overlap: each ends (v is 1) with an orange edge */
const plate = once(() => painting(512, 256, (u, v) => {
  const middle = Math.abs(u - 0.5) * 2;
  const rim = smooth(0.86, 0.95, v + 0.02 * Math.sin(u * 60));
  const streak = spots(u, v * 0.3, 52, 2);
  const base = ramp([[0, blend(CRIMSON, DARK, 0.45)], [0.18, blend(VIOLET, CRIMSON, 0.4)], [0.35, INDIGO], [0.62, SEA], [0.85, blend(SEA, FOAM, 0.55)]], v + (spots(u, v, 6) - 0.5) * 0.2);
  const ribs = Math.abs(Math.sin(middle * 9)) ** 0.5;
  return { color: blend(lit(blend(base, TEAL, 0.5 * smooth(0.4, 0.9, middle)), 0.66 + streak * 0.45 + ribs * 0.18), lit(blend(ORANGE, YELLOW, 0.3 * streak), 0.75), rim * 0.85), height: streak * 0.25 + ribs * 0.5 + rim * 0.6, rough: 0.4, metal: 0.05 };
}, 5));
/** The shell of her body: v goes up, and her back is in the middle. Plates with pale edges, and a line along her spine. */
const body = once(() => painting(1024, 768, (u, v) => {
  const side = Math.abs(u - 0.5) * 2;
  const isBack = side < 0.62;
  /* large plates that point down at the spine */
  const row = v * 5.2 + (isBack ? side * 1.9 : -side * 1.2);
  const [away] = cells(u * 14, v * 9, 14);
  const plates = Math.min(Math.abs(row - Math.round(row)) * 0.8, isBack ? Math.abs(side - 0.3 - 0.05 * Math.sin(v * 9)) * 2.4 : Math.abs(side - 0.72) * 2);
  const seam = Math.max(line(plates, 0.035, 0.02), (side > 0.3 ? 0.8 : 0.25) * line(away, 0.05, 0.03));
  const streak = spots(u, v, 60);
  const base = isBack ? blend(blend(INDIGO, SEA, limit(side * 1.3 + spots(u, v, 7) * 0.4)), VIOLET, 0.6 * smooth(0.25, 0, side)) : blend(blend(SEA, FOAM, 0.55), TEAL, 0.5 * spots(u, v, 6));
  const spine = isBack ? smooth(0.035, 0.012, side) : 0;
  let color = lit(blend(base, FOAM, 0.4 * smooth(0.62, 0.8, spots(u, v, 11, 4))), 0.7 + streak * 0.4);
  color = blend(color, blend(RUST, ORANGE, 0.4), seam * 0.75);
  color = blend(color, ORANGE, spine * Math.abs(Math.sin(v * 60)));
  return { color, height: 0.7 - seam * 0.7 + spine * 0.5 + streak * 0.15, rough: 0.42, metal: 0.05 };
}, 6));
const flesh = once(() => painting(384, 512, (u, v) => {
  const bent = u * 7 + Math.sin(v * 9 + u * Math.PI * 2) * 0.5 + (spots(u, v, 6) - 0.5) * 1.2;
  const sinew = Math.abs(Math.sin(bent * Math.PI));
  const fold = Math.sin(v * 70 + Math.sin(bent * 6) * 2) * 0.5 + 0.5;
  return { color: blend(blend(DARK, FLESH, 0.35 + 0.65 * sinew), rgb(0xb2666a), 0.45 * smooth(0.75, 1, sinew) * (0.5 + 0.5 * spots(u, v, 14))), height: sinew * 0.9 + fold * 0.12, rough: 0.45 };
}, 7));
/** The front of her crest: v goes from her brow to the rim */
const crestFront = once(() => painting(1024, 768, (u, v) => {
  const side = Math.abs(u - 0.5) * 2;
  const wave = Math.sin(v * 30 + Math.sin(side * 9) * 2.6 + spots(u, v, 6) * 5) * 0.5 + 0.5;
  const at = v * 0.84 - 0.12 * smooth(0.6, 1, side) + (spots(u, v, 5, 6) - 0.5) * 0.3;
  const base = ramp([[0, blend(SEA, FOAM, 0.3)], [0.25, SEA], [0.45, blend(SEA, VIOLET, 0.5)], [0.62, VIOLET], [0.78, blend(VIOLET, CRIMSON, 0.6)], [0.92, rgb(0xa82a2c)], [1, ORANGE]], at);
  const shine = smooth(0.45, 0.8, spots(u, v, 8, 8)) * bump(side - 0.42, v - 0.42, 0.3, 0.36);
  const middle = bump(side, v - 0.45, 0.1, 0.4);
  return { color: blend(lit(blend(base, FOAM, shine * 0.75), 0.7 + wave * 0.24 + spots(u, v, 70) * 0.25), rgb(0x0b1238), middle * 0.75), height: wave * 0.28 + spots(u, v, 60) * 0.25, rough: 0.34, metal: 0.05 };
}, 5));
const crestBack = once(() => painting(512, 384, (u, v) => {
  const rib = Math.abs(Math.sin((u - 0.5) * 24 * (1.2 - v * 0.4)));
  return { color: lit(ramp([[0, INDIGO], [0.4, blend(INDIGO, CRIMSON, 0.55)], [0.85, rgb(0x7c1c28)], [1, ORANGE]], v), 0.45 + rib * 0.4 + spots(u, v, 20) * 0.2), height: rib * 0.8, rough: 0.6 };
}, 5));
/** Gold, cast with curls and pearls */
const gold = once(() => painting(768, 160, (u, v) => {
  const [away] = cells(u * 40, v * 7, 40);
  const height = Math.max(carving((u * 9) % 1, v * 0.9, 1, 2) * 0.9, 0.8 * smooth(0.15, 0.55, away) * (v < 0.2 || v > 0.8 ? 1 : 0.4));
  return metal(rgb(0xc08a2c), u, v, height, { tarnish: 0.5, shine: 0.7 });
}, 8));

/** Thorns are red at their root and yellow at their point. */
const spike = once(() => painting(32, 64, (u, v) => ({ color: lit(ramp([[0, CRIMSON], [0.35, RUST], [0.7, ORANGE], [1, YELLOW]], v), 0.75 + 0.4 * spots(u, v, 8)), height: spots(u, v, 16) * 0.3, rough: 0.5 }), 3));

type Surface = "spike" | "pearl" | "claw" | "plate" | "body" | "flesh" | "front" | "back" | "gold" | "light";

/* ---- shapes ---- */

interface Husk { width: number[]; height: number[]; up?: Point; sides?: number; rows?: number; /** The part of the picture that it shows */ from?: number; to?: number; ripple?: (angle: number, v: number) => number }
/** A shell along a line, with a width and a height at each part of it. The middle of its picture is on its upper side. */
function husk(points: Point[], { width, height, up = [0, 1, 0], sides = 20, rows = 26, from = 0, to = 1, ripple = () => 0 }: Husk): BufferGeometry {
  const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const [wide, high] = [width, height].map((values) => curve(values.map((value, index) => [index / (values.length - 1), value])));
  const steps = Array.from({ length: rows + 1 }, (_, row) => {
    const [center, along] = [path.getPoint(row / rows), path.getTangent(row / rows)];
    const across = new Vector3(...up).cross(along).normalize();
    return { center, across, out: along.clone().cross(across).normalize() };
  });
  return sheet(sides, rows, (u, v) => {
    const { center, across, out } = steps[Math.round(v * rows)];
    const angle = (u === 1 ? 0 : u) * Math.PI * 2 - Math.PI / 2;
    const more = 1 + ripple(angle, v);
    return center.clone().addScaledVector(across, -Math.cos(angle) * Math.max(0.001, wide(v)) * more).addScaledVector(out, Math.sin(angle) * Math.max(0.001, high(v)) * more).toArray() as Point;
  }, (u, v) => [u, mix(from, to, v)]);
}
/** Red flesh between the shells */
const muscle = (points: Point[], radii: number[]) => husk(points, { width: radii, height: radii, sides: 18, rows: 22, ripple: (angle, v) => 0.09 * Math.sin(angle * 5 + v * 5) + 0.05 * Math.sin(v * 21 + angle * 2) });
/** A thorn from a place into a direction */
const thorn = (at: Point, direction: Point, size: number, thick = 0.32): BufferGeometry => pointTo(cone(size * thick, size, 7).translate(0, size * 0.42, 0), direction).translate(...at);

/* ---- her head ---- */

const HEAD: Point = [0, 1.14, 0.42];
/** From her brow to the rim of the crest: how far it is from the middle, the height and the depth */
const [HALF, UP, DEEP] = [curve([[0, 0.12], [0.2, 0.25], [0.45, 0.38], [0.75, 0.475], [1, 0.5]]), curve([[0, 1.12], [0.25, 1.24], [0.55, 1.46], [0.8, 1.64], [1, 1.75]]), curve([[0, 0.74], [0.2, 0.7], [0.5, 0.52], [0.8, 0.27], [1, 0.07]])];
/** On her crest: u is -1 at her right and 1 at her left side, and the lift is to the front */
function onCrest(u: number, v: number, lift = 0): Point {
  const side = Math.abs(u);
  /* each lobe is thick like a pillow, with a cleft between them */
  const lobe = Math.sin(limit(side) ** 0.8 * Math.PI) ** 0.75 * 0.14 * Math.sin(Math.min(1, v * 1.15 + 0.12) * Math.PI) ** 0.6 + lift;
  const notch = -0.13 * bump(u, 0, 0.3, 1) * v ** 3 + 0.05 * bump(side - 0.72, 0, 0.3, 1) * v ** 2 - 0.1 * smooth(0.82, 1, side) * v;
  return [u * HALF(v), UP(v) + notch + lobe * 0.62, DEEP(v) + lobe * 0.78 - 0.13 * smooth(0.55, 1, side) * (0.4 + v)];
}
function head(): Limb {
  const random = createRandom(4);
  const front = sheet(56, 40, (u, v) => onCrest(u * 2 - 1, v));
  const back = sheet(40, 24, (u, v) => { const [x, y, z] = onCrest(u * 2 - 1, v); const [x1, y1, z1] = onCrest(u * 2 - 1, v, -0.14 * Math.sin((u ** 1) * Math.PI) ** 0.5 * Math.min(1, (1 - v) * 5)); return [mix(x, x1, 0.98), Math.min(y, y1), Math.min(z, z1)]; });
  /* thorns along the rim, and smaller ones on the outer half of each lobe */
  const rim = Array.from({ length: 23 }, (_, index) => { const u = (index / 22) * 2 - 1; const isMiddle = index === 11; return thorn(onCrest(u, 1), [u * 0.5, 1, -0.35], isMiddle ? 0.17 : 0.07 + 0.05 * ((index * 7) % 3 === 0 ? 1 : 0.2), 0.3); });
  const warts = Array.from({ length: 34 }, () => { const u = (random() > 0.5 ? 1 : -1) * mix(0.5, 0.97, random()); return thorn(onCrest(u, mix(0.15, 0.95, random())), [u * 0.8, 0.5, 0.7], 0.035 + random() * 0.03, 0.4); });
  /* golden cheeks of many pearls */
  const cheeks = both((side) => onSide(side, [
    ...Array.from({ length: 90 }, (_, index) => { const y = 1 - ((index + 0.5) / 90) * 2; const angle = index * 2.4; const flat = Math.sqrt(1 - y * y); return ball(0.012 + ((index * 5) % 7) * 0.0028, 1).translate(0.215 + Math.cos(angle) * flat * 0.112, 1.135 + y * 0.082, 0.55 + Math.sin(angle) * flat * 0.102); }),
    ball(0.1, 2).scale(1.1, 0.8, 1).translate(0.215, 1.135, 0.55),
  ])).flat();
  const ornament = [
    /* a crust of pearls that grows up from her brow, narrower and narrower, and a thinner one at each side of the light */
    ...Array.from({ length: 80 }, () => { const up = random() ** 1.3; return ball(mix(0.022, 0.009, up) * (0.7 + random() * 0.7), 1).translate(...onCrest(0.05 + (random() * 2 - 1) * mix(0.2, 0.02, up), 0.18 + up * 0.55, mix(0.035, 0.02, up) * random() + 0.005)); }),
    ...Array.from({ length: 34 }, () => { const up = random(); return ball(0.008 + random() * 0.009, 1).translate(...onCrest(-0.3 + (random() * 2 - 1) * mix(0.12, 0.03, up), 0.12 + up * 0.35, 0.008)); }),
    ...both((side) => onSide(side, [tube([[0.1, 1.1, 0.74], [0.24, 1.14, 0.84], [0.31, 1.27, 0.85], [0.28, 1.43, 0.8]], [0.017, 0.013, 0.009, 0.002], 7)])).flat(),
    husk([[0, 1.14, 0.62], [0, 1.09, 0.75], [0, 1.05, 0.8]], { width: [0.15, 0.13, 0.03], height: [0.05, 0.05, 0.015] }),
  ];
  return limb(HEAD, all(nodding(0.12), floating(2, 0.012)), {
    front: [front], back: [back], spike: [...rim, ...warts],
    pearl: [...cheeks, ...ornament.slice(0, -1)], gold: ornament.slice(-1),
    light: [ball(0.034, 3).scale(0.85, 1.3, 0.5).translate(...onCrest(-0.13, 0.32, 0.012)), ...Array.from({ length: 9 }, (_, index) => ball(0.007 + (index % 3) * 0.003, 1).translate(...onCrest(-0.2 + (index % 5) * 0.07, 0.24 + index * 0.05, 0.02)))],
    /* her lower face: a pale shield above the neck, with jaws */
    plate: [husk([[0, 1.13, 0.6], [0, 1.02, 0.66], [0, 0.93, 0.6]], { width: [0.17, 0.16, 0.05], height: [0.1, 0.08, 0.03], up: [0, 0, 1], from: 0.35 }), ...both((side) => onSide(side, [husk([[0.12, 1.07, 0.62], [0.1, 0.98, 0.7], [0.03, 0.93, 0.72]], { width: [0.05, 0.045, 0.004], height: [0.03, 0.025, 0.004], up: [0, 0, 1], rows: 10, sides: 10, from: 0.3 })])).flat()],
    flesh: [muscle([[0, 0.98, 0.2], [0, 1.1, 0.36], [0, 1.16, 0.52]], [0.2, 0.19, 0.12])],
  });
}

/* ---- her body and tail ---- */

function trunk(): Limb {
  /* upright, with her back in the middle of the picture */
  const shell = husk([[0, 0.6, 0.06], [0, 0.78, 0.03], [0, 0.98, 0.04], [0, 1.16, 0.14], [0, 1.3, 0.26]], { width: [0.15, 0.31, 0.37, 0.31, 0.13], height: [0.14, 0.27, 0.32, 0.27, 0.1], up: [0, 0, -1], sides: 60, rows: 40, ripple: (angle, v) => 0.05 * Math.abs(Math.sin(angle * 2 + 0.5)) * Math.sin(v * Math.PI) });
  /* broad plates over the chest, one below the other */
  const chest = [0, 1, 2, 3].map((index) => husk([[0, 1.0 - index * 0.11, 0.24 - index * 0.02], [0, 0.9 - index * 0.11, 0.3 - index * 0.035]], { width: [0.13, 0.19 - index * 0.028], height: [0.06, 0.09], up: [0, 0, 1], rows: 8, from: 0.4 }));
  /* plates over her back, each over the one above it, and rows beside them */
  const spinal = [0, 1, 2, 3].flatMap((index) => { const [y, z] = [1.2 - index * 0.115, -0.1 - 0.075 * Math.sin((index + 1) * 0.75)]; const wide = 0.15 + 0.05 * Math.sin((index + 0.6) * 0.9); return [
    husk([[0, y + 0.05, z + 0.03], [0, y - 0.03, z - 0.04], [0, y - 0.11, z - 0.075]], { width: [wide * 0.7, wide, wide * 0.8], height: [0.07, 0.1, 0.095], up: [0, 0.4, -1], rows: 10, from: 0.15 }),
    ...both((side) => onSide(side, [husk([[0.16, y + 0.02, z + 0.06], [0.215, y - 0.06, z + 0.03], [0.225, y - 0.13, z + 0.02]], { width: [0.08, 0.115, 0.09], height: [0.07, 0.1, 0.09], up: [0.8, 0.3, -0.8], rows: 10, from: 0.15 })])).flat(),
  ]; });
  const wings = both((side) => onSide(side, [husk([[0.1, 1.27, 0.12], [0.22, 1.33, 0.02], [0.37, 1.32, -0.07], [0.46, 1.25, -0.12]], { width: [0.05, 0.14, 0.14, 0.01], height: [0.03, 0.075, 0.06, 0.006], up: [0.1, 1, -0.5], to: 0.42, from: 0.12 })])).flat();
  const thorns = Array.from({ length: 6 }, (_, index) => thorn([0, 0.84 + index * 0.085, -0.27 + 0.02 * index + 0.018 * index ** 1.7], [0, 0.6, -1], 0.07, 0.35));
  const sides = both((side) => onSide(side, Array.from({ length: 7 }, (_, index) => thorn([0.2 + 0.05 * Math.sin(index * 2), 0.8 + index * 0.06, -0.22 + index * 0.012 + 0.03 * (index % 2)], [0.6, 0.5, -1], 0.045, 0.4)))).flat();
  return limb([0, 0.9, 0], floating(0, 0.01), { body: [shell], plate: [...chest, ...spinal], claw: wings, spike: [...thorns, ...sides], flesh: [muscle([[0, 0.62, 0.02], [0, 0.72, 0.0], [0, 0.86, -0.12]], [0.13, 0.22, 0.2])] });
}
/** Each segment is attached to the one before it, so that the tail bends as a whole. */
function tail(): Limb {
  const line: Point[] = [[0, 0.86, -0.14], [0, 0.82, -0.3], [0, 0.72, -0.44], [0, 0.6, -0.56], [0, 0.47, -0.66], [0, 0.34, -0.75], [0, 0.23, -0.86]];
  const wide = [0.185, 0.185, 0.175, 0.16, 0.145, 0.125];
  const build = (index: number, origin: Point): Limb => {
    const [from, to] = [line[index], line[index + 1]];
    const middle = from.map((value, axis) => (value + to[axis]) / 2) as Point;
    /* longer than its part of the line, so that it covers the next one */
    const over = to.map((value, axis) => value + (value - from[axis]) * 0.38) as Point;
    const size = wide[index];
    const pieces: Pieces = {
      plate: [husk([from, middle, over], { width: [size * 0.86, size, size * 1.12], height: [size * 0.66, size * 0.78, size * 0.92], up: [0, 1, -0.4], sides: 26, rows: 14 }), ...both((side) => onSide(side, [husk([[size * 0.8, to[1], to[2] + 0.06], [size * 1.25, to[1] - 0.05, to[2] + 0.02], [size * 1.5, to[1] - 0.14, to[2] - 0.04]], { width: [0.05, 0.05, 0.004], height: [0.018, 0.016, 0.004], up: [0, 1, 0], rows: 10, sides: 10, from: 0.4 })])).flat()],
      spike: [-1, 0, 1].map((side) => thorn([side * size * 0.62, over[1] + size * (0.88 - Math.abs(side) * 0.3), over[2] - 0.02], [side * 0.3, 0.7, -1], 0.075 - Math.abs(side) * 0.02, 0.32)),
      flesh: [muscle([from, middle, to], [size * 0.72, size * 0.7, size * 0.68])],
    };
    if (index === line.length - 2) {
      /* the fan at its end */
      pieces.plate!.push(...[-2, -1, 0, 1, 2].map((part) => { const turn = part * 0.42; const [x, z] = [Math.sin(turn), -Math.cos(turn)]; const long = 0.36 - Math.abs(part) * 0.03; return husk([[x * 0.05, to[1] + 0.02, to[2]], [x * long * 0.55, to[1] - 0.05, to[2] + z * long * 0.5], [x * long, to[1] - 0.13, to[2] + z * long]], { width: [0.04, 0.075, 0.062], height: [0.025, 0.022, 0.006], rows: 12, sides: 14, from: 0.25 }); }));
      pieces.spike!.push(...Array.from({ length: 15 }, (_, step) => { const turn = ((step / 14) * 2 - 1) * 1.02; return thorn([Math.sin(turn) * 0.355, to[1] - 0.135, to[2] - Math.cos(turn) * 0.345], [Math.sin(turn), -0.4, -Math.cos(turn)], 0.055, 0.28); }));
    }
    const made = limb(from, all(waving("y", 0.05, 0.9, -index * 0.6), bending(index)), pieces, origin);
    return index < line.length - 2 ? { ...made, limbs: [build(index + 1, from)] } : made;
  };
  return build(0, [0, 0, 0]);
}
/** The tail beats down a bit when she strikes. */
const bending = (index: number): Motion => (part, { time, strike }) => { part.rotation.x = Math.sin(time * 0.8 - index * 0.5) * 0.025 + strike * 0.07; };

/* ---- her arms and legs ---- */

/** A claw with two fingers: its hand goes along a line, and each finger bends to its tip */
function pincer(hand: Point[], long: Point[], short: Point[], size: number, up: Point): Pieces {
  const thorns = (points: Point[], count: number, reach: number, direction: Point) => { const path = new CatmullRomCurve3(points.map((point) => new Vector3(...point))); return Array.from({ length: count }, (_, index) => { const part = 0.12 + (index / count) * 0.72; return thorn(path.getPoint(part).add(new Vector3(...direction).normalize().multiplyScalar(reach * (1 - part * 0.7))).toArray() as Point, direction, size * 0.32 * (1.1 - part * 0.6), 0.32); }); };
  const back = new Vector3(...up).normalize();
  /* scales that lie over each other on its back */
  const path = new CatmullRomCurve3([...hand, ...long.slice(1, 3)].map((point) => new Vector3(...point)));
  const scales = Array.from({ length: 5 }, (_, index) => { const from = 0.1 + index * 0.15; const wide = size * (0.98 - index * 0.12); return husk([0, 0.09, 0.2].map((more, step) => path.getPoint(Math.min(1, from + more)).addScaledVector(back, wide * [0.1, 0.24, 0.4][step]).toArray() as Point), { width: [wide * 0.7, wide * 0.86, wide * 0.42], height: [wide * 0.6, wide * 0.66, wide * 0.3], up, rows: 10, sides: 16, from: 0.05 + index * 0.05, to: 0.3 + index * 0.06 }); });
  return { claw: [
    husk(hand, { width: [size * 0.55, size * 1.15, size * 1.3, size * 0.85], height: [size * 0.55, size * 0.95, size * 1.1, size * 0.75], up, to: 0.36 }),
    husk(long, { width: [size * 0.75, size * 0.62, size * 0.36, 0.003], height: [size * 0.72, size * 0.55, size * 0.3, 0.003], up, from: 0.3, rows: 34 }), husk(short, { width: [size * 0.52, size * 0.45, size * 0.25, 0.003], height: [size * 0.5, size * 0.36, size * 0.2, 0.003], up, from: 0.3 }),
    ...scales,
  ], spike: [...thorns(long, 8, size * 0.55, up), ...thorns(long, 7, size * 0.3, up.map((value) => -value) as Point), ...thorns(short, 6, size * 0.28, up)] };
}

function raisedArm(side: 1 | -1): Limb {
  const [shoulder, wrist]: Point[] = [[side * 0.27, 0.98, 0.2], [side * 0.49, 1.36, 0.33]];
  const upper = limb(shoulder, (part, { time, strike }) => { part.rotation.z = side * (Math.sin(time * 1.1 + side) * 0.04 - strike * 0.1); part.rotation.x = Math.sin(time * 0.9 + side * 2) * 0.03 + strike * 0.35; }, {
    flesh: onSide(side, [muscle([[0.2, 0.96, 0.16], [0.36, 1.0, 0.22], [0.5, 1.12, 0.27], [0.51, 1.26, 0.3], [0.49, 1.4, 0.34]], [0.1, 0.095, 0.085, 0.08, 0.075])]),
    plate: onSide(side, [husk([[0.18, 1.0, 0.14], [0.27, 1.05, 0.18], [0.36, 1.05, 0.22]], { width: [0.09, 0.13, 0.13], height: [0.07, 0.1, 0.09], rows: 10, from: 0.2 })]),
  });
  const claw = pincer([[0.48, 1.38, 0.34], [0.62, 1.44, 0.43], [0.78, 1.52, 0.53], [0.9, 1.58, 0.61]], [[0.84, 1.58, 0.57], [1.02, 1.67, 0.69], [1.2, 1.75, 0.81], [1.4, 1.78, 0.93]], [[0.86, 1.52, 0.58], [1.0, 1.49, 0.69], [1.13, 1.47, 0.79], [1.25, 1.5, 0.9]], 0.125, [-0.25, 1, 0]);
  const band = [0.118, 0.13].map((radius, index) => pointTo(sheet(40, 5, (u, v) => { const angle = u * Math.PI * 2; const out = radius * (1 + 0.1 * Math.sin(v * Math.PI) + 0.05 * Math.sin(angle * 9) * v); return [Math.sin(angle) * out, (v - 0.5) * (0.13 - index * 0.06), Math.cos(angle) * out]; }), [0.72, 0.5, 0.5]).translate(0.5, 1.385 + index * 0.012, 0.345 + index * 0.008));
  const pearls = Array.from({ length: 16 }, (_, index) => pointTo(ball(0.018, 1).translate(Math.sin(index * 0.3927) * 0.135, 0.06, Math.cos(index * 0.3927) * 0.135), [0.72, 0.5, 0.5]).translate(0.5, 1.385, 0.345));
  const hand = limb(wrist, (part, { time, strike }) => { part.rotation.z = side * (Math.sin(time * 1.4 + side * 2) * 0.05 - strike * 0.25); part.rotation.x = strike * 0.45; }, { claw: onSide(side, claw.claw!), spike: onSide(side, claw.spike!), pearl: onSide(side, pearls), gold: onSide(side, [...band, pointTo(ring(0.125, 0.014).rotateX(Math.PI / 2).translate(0, -0.065, 0), [0.72, 0.5, 0.5]).translate(0.5, 1.385, 0.345)]) }, shoulder);
  return { ...upper, limbs: [hand] };
}
function scythe(side: 1 | -1): Limb {
  const [shoulder, elbow]: Point[] = [[side * 0.24, 0.8, 0.26], [side * 0.46, 0.93, 0.62]];
  const claw = pincer([[0.4, 0.88, 0.55], [0.47, 0.97, 0.66], [0.46, 0.94, 0.79], [0.41, 0.83, 0.88]], [[0.43, 0.88, 0.85], [0.37, 0.72, 0.99], [0.29, 0.54, 1.07], [0.17, 0.33, 1.06]], [[0.38, 0.8, 0.84], [0.3, 0.67, 0.88], [0.23, 0.56, 0.9], [0.14, 0.47, 0.88]], 0.15, [0.35, 0.55, 0.75]);
  return {
    ...limb(shoulder, (part, { time, strike }) => { part.rotation.y = -side * (Math.sin(time * 1.1 + side) * 0.06 + strike * 0.25); part.rotation.x = Math.sin(time * 1.3 + side * 2) * 0.03 - strike * 0.55; }, {
      flesh: onSide(side, [muscle([[0.17, 0.82, 0.18], [0.28, 0.76, 0.34], [0.4, 0.82, 0.5], [0.45, 0.92, 0.62]], [0.1, 0.095, 0.085, 0.08])]), plate: onSide(side, [husk([[0.24, 0.84, 0.3], [0.34, 0.86, 0.42], [0.43, 0.94, 0.56]], { width: [0.08, 0.1, 0.12], height: [0.06, 0.08, 0.09], rows: 12, from: 0.2 })]),
    }),
    limbs: [limb(elbow, (part, { time, strike }) => { part.rotation.x = Math.sin(time * 1.5 + side) * 0.04 + strike * 0.7; }, { claw: onSide(side, claw.claw!), spike: onSide(side, claw.spike!) }, shoulder)],
  };
}
/** Red flesh that bends down into a blade, whose upper end is split into points */
function walkingLeg(side: 1 | -1, [hip, knee, tip]: [Point, Point, Point], phase: number): Limb {
  const down = (part: number, out = 0, front = 0): Point => [mix(knee[0], tip[0], part) + out, mix(knee[1], tip[1], part), mix(knee[2], tip[2], part) + front];
  const forward = Math.sign(tip[2]);
  const crown = [[0.05, 0.03, 0.19], [-0.02, 0.06, 0.15], [0.07, -0.04, 0.16], [0.0, -0.06, 0.12]].map(([out, front, long]) => husk([down(0.24, out, front * forward), down(0.05, out * 1.3, front * 1.3 * forward), [knee[0] + out * 1.6, knee[1] + long * 0.75, knee[2] + front * 1.7 * forward]], { width: [0.05, 0.04, 0.003], height: [0.04, 0.03, 0.003], up: [1, 0, 0], rows: 10, sides: 10, from: 0.18, to: 0 }));
  const teeth = Array.from({ length: 10 }, (_, index) => { const part = 0.42 + index * 0.05; return thorn(down(part, -0.045 * (1.35 - part), 0.02 * ((index % 3) - 1)), [-1, 0.25, ((index % 3) - 1) * 0.5], 0.05 * (1.35 - part), 0.45); });
  return limb([side * hip[0], hip[1], hip[2]], crawling(phase, side), {
    flesh: onSide(side, [muscle([[hip[0] * 0.6, hip[1] + 0.02, hip[2] * 0.9], hip, [mix(hip[0], knee[0], 0.55), mix(hip[1], knee[1], 0.4) + 0.09, mix(hip[2], knee[2], 0.55)], knee, down(0.3, -0.02)], [0.085, 0.08, 0.07, 0.068, 0.04])]),
    claw: onSide(side, [husk([down(0.02, 0.02), down(0.22, 0.035), down(0.5, 0.03), down(0.78, 0.01), tip], { width: [0.06, 0.088, 0.075, 0.045, 0.004], height: [0.05, 0.075, 0.062, 0.036, 0.004], up: [1, 0, 0], from: 0.12, rows: 30 }), ...crown]), spike: onSide(side, teeth),
  });
}

/* ---- all of it ---- */

type Pieces = Partial<Record<Surface, BufferGeometry[]>>;
let SURFACES: Record<Surface, MeshStandardMaterial>;
/** Shapes are built at their place in the whole body, and moved to their joint. */
const limb = (joint: Point, motion: Motion | undefined, pieces: Pieces, origin: Point = [0, 0, 0]): Limb => ({
  at: [joint[0] - origin[0], joint[1] - origin[1], joint[2] - origin[2]], motion,
  shapes: (Object.entries(pieces) as [Surface, BufferGeometry[]][]).filter(([, shapes]) => shapes.length > 0).map(([surface, shapes]) => [SURFACES[surface], joinMapped(...shapes).translate(-joint[0], -joint[1], -joint[2])]),
});

export function kela(scale: number): Sculpture {
  /* wet shells shine a bit violet at their edges */
  const wet = (picture: Parameters<typeof paintedWith>[0]) => { const material = paintedWith(picture)(); addAura(material, 0x4a3cff, 0.1); return material; };
  SURFACES = { claw: wet(claw), plate: wet(plate), body: wet(body), front: wet(crestFront), back: paintedWith(crestBack)(), flesh: paintedWith(flesh)(), gold: paintedWith(gold)(), light: glowing(0x0a2cff, 2), spike: paintedWith(spike)(), pearl: metallic(0x9a5a14, { metalness: 0.55, roughness: 0.42 }) };
  return new Sculpture({
    height: 1.85,
    limbs: [
      trunk(), tail(), head(), ...both(raisedArm), ...both(scythe),
      ...both((side) => walkingLeg(side, [[0.2, 0.7, 0.16], [0.52, 0.6, 0.32], [0.56, 0, 0.42]], side > 0 ? 0 : Math.PI)), ...both((side) => walkingLeg(side, [[0.18, 0.7, -0.02], [0.36, 0.6, -0.28], [0.36, 0, -0.42]], side > 0 ? Math.PI : 0)),
    ],
  }, scale);
}
