/*
 * The Spirits of Pain and of Destruction that the Ritualist calls, after measures and views of the game: warriors without legs, who hang in the air with crossed arms and
 * look like drawn with pale light, only their faces and arms glow red. A large ornament like a window of Cantha stands behind the back, with torn red cloth on it.
 */
import { MeshStandardMaterial, type BufferGeometry } from "three";
import { headOf } from "../../figure/face.ts";
import { carving } from "../../figure/garments.ts";
import { ball, box, loft, onSide, rod, shard, sheet, tube, turned } from "../../figure/geometry.ts";
import { curve, limit, line, mix, once, painting, paintedWith, smooth as soft, type Rgb, type Texel } from "../../figure/painting.ts";
import { addAura, glowing, smooth } from "../creature.ts";
import { both, floating, Sculpture, waving, type Limb } from "../sculpture.ts";
import type { Point } from "./bones.ts";

/** The places below are in meters at the size of the game. */
const METER = 1 / 3;
const small = (...shapes: BufferGeometry[]) => shapes.map((shape) => shape.scale(METER, METER, METER));
const at = ([x, y, z]: Point): Point => [x * METER, y * METER, z * METER];

/* ---- dark cloth and armor with lines of light ---- */

const DARK: Rgb = [26, 24, 30];
const drawn = (lines: number): Texel => ({ color: [DARK[0] + lines * 190, DARK[1] + lines * 165, DARK[2] + lines * 110], light: [235 * lines, 205 * lines, 140 * lines], rough: 0.7 });
/** Curls inside of a border. The sizes are those of the piece in meters. */
const ornament = (wide: number, high: number, amount = 0.55) => once(() => painting(320, 256, (u, v) => {
  const rim = Math.min(Math.min(u, 1 - u) * wide, Math.min(v, 1 - v) * high);
  const curls = soft(0.55, 0.3, carving(u, v, Math.max(1.6, wide * 2.4), 3)) * soft(0.07, 0.1, rim);
  return drawn(limit(line(rim - 0.022, 0.016) + 0.6 * line(rim - 0.055, 0.005) + curls * amount));
}, 3));
const PICTURES = { chest: ornament(2.2, 1.0), skirt: ornament(0.9, 1.0, 0.45), pad: ornament(0.9, 0.7), helmet: ornament(2.4, 0.6, 0.15) };
/** One sees through it, but not through its lines. */
const lined = (picture: keyof typeof PICTURES): MeshStandardMaterial => {
  const material = paintedWith(PICTURES[picture], 1.1)();
  Object.assign(material, { transparent: true, opacity: 0.62, depthWrite: true });
  return material;
};

const around = (u: number) => (u - 0.5) * Math.PI * 2;
/** Cloth around the body that ends in rags */
const ragged = (low: number, high: number, wide: (v: number) => number, folds: number, tear: number) => sheet(120, 14, (u, v) => {
  const angle = around(u);
  const rag = tear * (0.5 * Math.abs(Math.sin(angle * 4.5)) + 0.3 * Math.abs(Math.sin(angle * 13 + 1)) + 0.2 * Math.abs(Math.sin(angle * 29)));
  const size = wide(v) * (1 + 0.06 * Math.sin(angle * folds) * (1 - v));
  return [Math.sin(angle) * size, mix(low + rag, high, v), Math.cos(angle) * size * 0.72 - 0.12 * (1 - v)];
});
/** A strip of cloth along a line, torn at its end */
const strip = (path: Point[], wide: number, isTorn = true) => {
  const [x, y, z] = [0, 1, 2].map((axis) => curve(path.map((point, index) => [index / (path.length - 1), point[axis]])));
  return sheet(10, 26, (u, v) => { const rag = isTorn ? 0.16 * v ** 12 * Math.abs(Math.sin(u * 17 + 1)) : 0; return [x(v) + (u - 0.5) * wide * (1 - 0.15 * Math.sin(v * 9)), y(v) + rag, z(v) + 0.02 * Math.sin(u * 7 + v * 6)]; });
};

/* ---- the ornament behind the back ---- */

type Stroke = [x: number, y: number][];
const bow = (radius: number, from: number, to: number): Stroke => Array.from({ length: 13 }, (_, index) => { const angle = mix(from, to, index / 12); return [Math.sin(angle) * radius, 4.78 + Math.cos(angle) * radius]; });
/** Its lines on the left side, as seen from the front. The other side is the same. */
const ORNAMENTS: Record<"pain" | "destruction", Stroke[]> = {
  pain: [
    [[0.13, 3.95], [0.13, 5.3]], [[0.13, 5.3], [0.3, 5.48], [0.52, 5.6], [0.78, 5.68]], [[0.4, 4.88], [0.4, 5.28], ...bow(0.98, 0.72, 1.47), [0.4, 4.88]], [[0.13, 5.0], [0.4, 5.0]],
    [[0.13, 4.64], [1.24, 4.64], [1.24, 4.38], [0.78, 4.38]], [[0.5, 4.64], [0.5, 4.2], [0.13, 4.2]], bow(0.98, 1.95, Math.PI),
  ],
  destruction: [
    [[0, 5.74], [0.46, 4.88], [1.2, 4.88]], [[0, 5.42], [0.34, 4.72], [0.34, 4.5], [0, 4.5]], [[0.44, 5.14], [0.44, 5.62]], [[0.44, 5.62], ...bow(0.98, 0.56, 1.44)], [[0.9, 4.88], [0.9, 4.64]],
    [[0.5, 4.64], [1.24, 4.64], [1.24, 4.38], [0.78, 4.38]], [[0, 4.26], [0.46, 4.26], [0.46, 4.08], [0.18, 4.08]], bow(0.98, 1.95, Math.PI),
  ],
};
const BEHIND = -0.62;
/** A bar between two places, broad or as thin as a line of light along one of its edges */
const bar = ([fromX, fromY]: [number, number], [toX, toY]: [number, number], beside: number, wide: number, deep: number) => {
  const [x, y] = [toX - fromX, toY - fromY];
  const long = Math.hypot(x, y);
  return box(long + 0.045, wide, deep).translate(0, beside, 0).rotateZ(Math.atan2(y, x)).translate((fromX + toX) / 2, (fromY + toY) / 2, BEHIND);
};
const barsOf = (kind: keyof typeof ORNAMENTS, offsets: number[], wide: number, deep: number) => both((side) => ORNAMENTS[kind].flatMap((stroke) => stroke.slice(1).flatMap((to, index) => offsets.map((beside) => bar([stroke[index][0] * side, stroke[index][1]], [to[0] * side, to[1]], beside, wide, deep))))).flat();

/* ---- the body ---- */

const HEAD: Point = [0, 4.5, 0.02];
function face(): [MeshStandardMaterial, BufferGeometry] {
  const [skin] = headOf({ skin: 0xd01a1c, shade: 0x4a0406, lips: 0x7a0a0c, iris: 0xffc070, irisLight: 0xffe0a0, brows: 0x3a0406, makeUp: [0x50060a, 0.8], male: 1, shine: 1 });
  const material = skin.material();
  Object.assign(material, { emissiveMap: material.map, emissiveIntensity: 1.1 });
  material.emissive.set(0xffffff);
  const geometry = skin.build();
  for (const name of ["skinIndex", "skinWeight"]) geometry.deleteAttribute(name);
  return [material, geometry.translate(0, -1.58, 0).scale(2.2, 2.2, 2.2).translate(...HEAD)];
}
const CHEST = curve([[3.4, 0.36], [3.6, 0.35], [3.9, 0.41], [4.2, 0.47], [4.4, 0.4], [4.52, 0.2]]);

export const canthanSpirit = (kind: keyof typeof ORNAMENTS) => (scale: number): Sculpture => {
  const gold = smooth(0xb09a68, { emissive: 0xe0c48a, emissiveIntensity: 0.75, metalness: 0.3 });
  const shade = smooth(0x15141a, { opacity: 0.5 });
  const red = smooth(0x8e1216, { emissive: 0xb01418, emissiveIntensity: 0.4, opacity: 0.85 });
  const arms = glowing(0xe01a1c, 0.9);
  const mist = smooth(0xb8a888, { opacity: 0.09, depthWrite: false, emissive: 0xc8b080, emissiveIntensity: 0.3 });
  const [chest, skirt, pad, helmet] = [lined("chest"), lined("skirt"), lined("pad"), lined("helmet")];
  for (const surface of [shade, red, mist, chest, skirt, pad, helmet]) addAura(surface, 0xffe0a8, 0.35);
  const torn = (side: number, from: Point, path: Point[], wide: number, phase: number): Limb => ({ at: at([from[0] * side, from[1], from[2]]), motion: waving("x", 0.05, 1.1, phase), shapes: [[red, ...small(strip([[0, 0, 0], ...path.map(([x, y, z]): Point => [x * side, y, z])], wide))]] });
  const pins: [turn: number, length: number][] = kind === "pain" ? [[-0.75, 0.42], [-0.45, 0.5], [-0.15, 0.56], [0.15, 0.56], [0.45, 0.5], [0.75, 0.42]] : [[0, 0.52]];
  return new Sculpture({
    height: 5.8 * METER,
    motion: floating(0, 0.03),
    limbs: [
      {
        shapes: [
          [mist, ...small(loft([[0, 2.9, 0, 0.42, 0.34], [0, 2.1, -0.08, 0.36, 0.3], [0, 1.4, -0.2, 0.3, 0.27], [0, 0.78, -0.4, 0.29, 0.25]], { sides: 20 }))],
          [red, ...small(ragged(1.62, 2.95, (v) => mix(0.82, 0.46, v ** 0.7), 9, 0.5), sheet(40, 4, (u, v) => { const angle = around(u); return [Math.sin(angle) * 0.44, mix(3.28, 3.54, v), Math.cos(angle) * 0.34]; }), strip([[-0.06, 3.3, 0.38], [-0.08, 2.9, 0.46], [-0.1, 2.5, 0.52]], 0.13), strip([[0.08, 3.3, 0.38], [0.1, 2.95, 0.46], [0.13, 2.6, 0.52]], 0.12))],
          [skirt, ...small(...[0, 1, 2, 3, 4, 5].map((index) => sheet(16, 14, (u, v) => {
            /* pieces of armor over the red cloth, round at their ends */
            const angle = (index + 0.5 + (u - 0.5) * 0.98) * (Math.PI / 3);
            const size = mix(0.78, 0.43, v ** 0.8) + (index % 2) * 0.02;
            return [Math.sin(angle) * size, mix(2.42 + 0.3 * Math.abs(u * 2 - 1) ** 2.5, 3.36, v), Math.cos(angle) * size * 0.76];
          })))],
          [chest, ...small(sheet(48, 24, (u, v) => { const [angle, y] = [around(u), mix(3.42, 4.52, v)]; return [Math.sin(angle) * CHEST(y), y, Math.cos(angle) * CHEST(y) * 0.72]; }, (u, v) => [(u * 2) % 1.0001, v]))],
          [pad, ...small(...both((side) => onSide(side, [
            sheet(22, 14, (u, v) => { const angle = mix(-1.9, 1.9, u); return [0.16 + v * 0.72 * Math.cos(angle * 0.45), 4.56 - 0.1 * v - 0.2 * v * Math.abs(angle / 1.9) ** 2 + 0.06 * v ** 4, Math.sin(angle * 0.8) * mix(0.16, 0.42, v)]; }),
            sheet(22, 10, (u, v) => { const angle = mix(-1.9, 1.9, u); return [0.4 + v * 0.34 * Math.cos(angle * 0.45), 4.38 - 0.2 * v - 0.12 * v * Math.abs(angle / 1.9) ** 2, Math.sin(angle * 0.8) * mix(0.3, 0.38, v)]; }),
          ])).flat())],
          [arms, ...small(...both((side) => tube([[side * 0.5, 4.3, 0.02], [side * 0.62, 4.02, 0.2], [side * 0.5, 3.96, 0.46], [side * 0.24, 4.0, 0.56]], [0.13, 0.15, 0.13, 0.1], 12)))],
          /* the lower arms in armor, crossed before the chest */
          [shade, ...small(...both((side) => tube([[side * 0.44, 3.96, 0.5], [side * 0.1, 4.04 + side * 0.05, 0.6 + side * 0.03], [-side * 0.26, 4.14, 0.52]], [0.13, 0.11, 0.07], 10)), ...barsOf(kind, [0], 0.085, 0.07))],
          [gold, ...small(
            ...barsOf(kind, [0.044, -0.044], 0.02, 0.08), ...both((side) => [0, 0.35, 0.75].map((part) => turned([[0.125 - part * 0.045, -0.012], [0.14 - part * 0.045, 0], [0.125 - part * 0.045, 0.012]], 14).rotateZ(Math.PI / 2 - side * 0.12).translate(side * mix(0.4, -0.2, part), 3.98 + part * 0.12, 0.54 + 0.05 * Math.sin(part * 3)))).flat(),
            ...[3.54, 3.27].map((y) => tube(Array.from({ length: 17 }, (_, index): Point => { const angle = around(index / 16); return [Math.sin(angle) * 0.45, y, Math.cos(angle) * 0.35]; }), [0.022, 0.022], 6)),
          )],
        ],
        limbs: [
          torn(1, [1.1, 4.62, -0.54], [[0.06, -0.9, 0.04], [0.02, -1.7, -0.02], [0.08, -2.4, 0.04]], 0.24, 0), torn(-1, [1.1, 4.62, -0.54], [[0.02, -0.9, 0.02], [0.08, -1.7, 0.04], [0.02, -2.5, -0.02]], 0.24, 1.4),
          torn(1, [0.72, 4.74, -0.54], [[0.02, -0.5, 0.04], [0.04, -1.3, 0]], 0.19, 2.2), torn(-1, [0.72, 4.74, -0.54], [[0.05, -0.5, 0.02], [0.01, -1.25, 0.04]], 0.19, 3.1),
          { shapes: [[red, ...small(...both((side) => strip([[side * 1.1, 4.6, -0.5], [side * 1.0, 4.2, -0.48], [side * 0.9, 4.1, -0.48], [side * 0.8, 4.22, -0.48], [side * 0.72, 4.72, -0.5]], 0.16, false)))]] },
        ],
      },
      {
        shapes: [
          [helmet, ...small(
            /* a dome that is open at the face */
            sheet(36, 16, (u, v) => { const angle = around(u); const y = mix(4.74, 5.16, v); const size = Math.sqrt(Math.max(0, 1 - ((y - 4.74) / 0.425) ** 2.3)); return [Math.sin(angle) * 0.225 * size, y, Math.cos(angle) * 0.265 * size]; }, (u, v) => [(u * 2) % 1.0001, v]),
            sheet(36, 10, (u, v) => { const angle = mix(0.72, Math.PI * 2 - 0.72, u); const y = mix(4.44, 4.78, v); return [Math.sin(angle) * mix(0.25, 0.227, v), y, Math.cos(angle) * mix(0.275, 0.265, v)]; }),
          )],
          [gold, ...small(
            tube([[0, 4.8, 0.27], [0, 4.98, 0.255], [0, 5.12, 0.15], [0, 5.18, 0]], [0.035, 0.03, 0.025, 0.01], 7), ...both((side) => tube([[0, 4.79, 0.285], [side * 0.1, 4.83, 0.255], [side * 0.175, 4.76, 0.205], [side * 0.185, 4.6, 0.205], [side * 0.165, 4.44, 0.215]], [0.02, 0.022, 0.02, 0.018, 0.012], 6)),
            ...pins.flatMap(([turn, long]) => [rod(0.011, 0.008, long, 5).translate(0, long / 2, 0), ball(0.03, 1).translate(0, long * 0.62, 0), shard(0.055, 0.16, 0.055, 6).translate(0, long, 0)].map((piece) => piece.rotateX(-0.18).rotateZ(-turn * 0.8).translate(turn * 0.13, 5.1, -0.02))),
          )],
          ...(kind === "pain" ? [[red, ...small(...both((side) => [0.24, 0.17].map((x) => rod(0.035, 0.012, 0.16, 6).translate(side * x, 5.12 + (0.24 - x) * 1.6, -0.06))).flat())] as Limb["shapes"][number]] : []),
          (([material, geometry]) => [material, ...small(geometry)] as Limb["shapes"][number])(face()),
        ],
      },
    ],
  }, scale);
};
