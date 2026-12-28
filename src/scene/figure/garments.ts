/* Clothes and armor for the bodies in anatomy.ts: straps that lie on the body, hard pieces, and patterns for cloth, leather and metal */
import { BufferAttribute, CatmullRomCurve3, Color, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bind, cloth, flipped, ofTorso, onTorso, type Build, type Point, type Skin, type Weigh } from "./anatomy.ts";
import { join } from "./geometry.ts";
import { blend, bump, colored, curve, limit, line, lit, mix, smooth, spots, type Rgb, type Texel } from "./painting.ts";

export function merged(geometries: BufferGeometry[]): BufferGeometry {
  const isIndexed = geometries.every((geometry) => geometry.index);
  return mergeGeometries(isIndexed ? geometries : geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)));
}
/** The same on both sides, from what is built for the left one */
export const twice = (geometries: BufferGeometry[]): BufferGeometry[] => [...geometries, ...geometries.map(flipped)];

/** How a place is reached from an angle, a height and a lift */
export type Onto = (angle: number, y: number, lift: number) => Point;
export interface Strap {
  path: [angle: number, y: number][];
  width: number | ((part: number) => number);
  lift: number;
  thick?: number;
  rows?: number;
  columns?: number;
  weigh?: Weigh;
}
/** A band that lies on a body along a line of angles and heights. In its picture, u goes across it and v along it. */
export function strap(shape: Build | Onto, { path, width, lift, thick = 0.004, rows = 40, columns = 10, weigh = ofTorso }: Strap): BufferGeometry {
  const onto: Onto = typeof shape === "function" ? shape : (angle, y, above) => onTorso(shape, angle, y, above);
  const spline = new CatmullRomCurve3(path.map(([angle, y]) => new Vector3(angle * 0.13, y, 0)));
  return cloth(columns, rows, (u, v) => {
    const [center, along] = [spline.getPoint(v), spline.getTangent(v)];
    const side = u * 2 - 1;
    const half = (typeof width === "number" ? width : width(v)) / 2;
    const size = Math.hypot(along.x, along.y);
    const [x, y] = [center.x + (along.y / size) * side * half, center.y - (along.x / size) * side * half];
    /* round over its edges */
    return onto(x / 0.13, y, lift + thick * (1 - Math.abs(side) ** 5 * 1.6));
  }, weigh);
}

/** Hard pieces of one material, each with its color. A light tells how bright it is. */
export function solid(pieces: [geometry: BufferGeometry, color: number, light?: number][], weigh: Weigh): BufferGeometry {
  const parts = pieces.map(([geometry, color, light = 1]) => {
    const shape = join(geometry);
    const { count } = shape.attributes.position;
    const tint = new Color(color).multiplyScalar(light);
    const colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index++) tint.toArray(colors, index * 3);
    return bind(shape.setAttribute("color", new BufferAttribute(colors, 3)), weigh);
  });
  return mergeGeometries(parts);
}
/** A skin from hard pieces */
export const metalwork = (build: () => BufferGeometry[], roughness = 0.34, metalness = 0.65): Skin => ({ build: () => merged(build()), material: colored(roughness, metalness) });

/* ---- patterns ---- */

/** Cloth with a fine weave, a bit lighter and darker in places */
export function fabric(color: Rgb, u: number, v: number, { worn = 0.2, weave = 0.016, seed = 0 } = {}): Texel {
  const light = 1 + (spots(u, v, 7, seed) - 0.5) * worn + (spots(u, v, 23, seed + 1) - 0.5) * worn * 0.7;
  return { color: lit(color, light), height: spots(u, v, 170, seed) * weave, rough: 0.82 };
}
/** Leather with grain and light, worn spots */
export function leather(color: Rgb, u: number, v: number, { worn = 0.35, seed = 0 } = {}): Texel {
  const grain = spots(u, v, 90, seed) * 0.6 + spots(u, v, 41, seed + 2) * 0.4;
  const light = 1 + (spots(u, v, 9, seed) - 0.5) * worn + (grain - 0.5) * 0.3;
  return { color: lit(color, light), height: grain * 0.05, rough: mix(0.62, 0.46, grain) };
}
/** Metal that is darker in its depths and brighter on what stands out */
export function metal(color: Rgb, u: number, v: number, height = 0.5, { tarnish = 0.35, seed = 0, shine = 0.62 } = {}): Texel {
  const spot = spots(u, v, 11, seed) * 0.6 + spots(u, v, 47, seed + 3) * 0.4;
  return { color: lit(color, (0.42 + 0.72 * height) * (1 + (spot - 0.5) * tarnish)), height: height + spot * 0.05, metal: shine, rough: mix(0.3, 0.52, spot) };
}
/** Curls like leaves that are carved into metal, from 0 in the depth to 1. They are the same on both sides of the middle, where u is 0.5. */
export function carving(u: number, v: number, count = 2, seed = 0): number {
  const [x, y] = [Math.abs(u - 0.5) * 2 * count, v * count];
  const bent = Math.sin(y * 4.3 + seed) * 0.32 + Math.sin(y * 2.1 + x * 3.1 + seed * 2) * 0.24;
  const leaf = Math.abs(Math.sin((x + bent) * 4.4 + Math.sin(y * 3.7 + x * 2) * 1.5));
  const vein = Math.abs(Math.sin((y - bent * 0.8) * 5.2 + Math.cos(x * 4.1) * 1.3));
  return smooth(0.12, 0.42, leaf) * (0.62 + 0.38 * smooth(0.08, 0.3, vein));
}
/** Darker folds in a cloth: more of them, and softer, than its shape has */
export const folded = (texel: Texel, fold: number, amount = 0.3): Texel => ({ ...texel, color: lit(texel.color, 1 - amount * 0.5 + fold * amount), height: (texel.height ?? 0) + fold * 0.5 });

export { blend, bump, curve, limit, line, lit, mix, smooth, spots };
