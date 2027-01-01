/* The stone of Ura and the smaller titans of her fight: orange and crusted like that around hot springs, with sulfur, barnacles and holes full of hot water */
import { Color, type BufferGeometry } from "three";
import { createSpaceNoise } from "../../arena/random.ts";
import type { Skin } from "../../figure/clay.ts";
import { tinted, tube } from "../../figure/geometry.ts";
import { painted, shineWhereBright } from "../creature.ts";
import type { Point } from "./bones.ts";

export type Strand = [points: Point[], radii: number[]];
export const between = (from: Point, to: Point, part: number): Point => from.map((value, axis) => value + (to[axis] - value) * part) as Point;

/** A hole with hot water: the bottom, where it opens to, its radius and its depth */
export interface Crater { bottom: Point; opensTo: Point; radius: number; depth: number }
/** The places along the axis of a hole and how wide it is there, to cut it into clay */
export const holeOf = ({ bottom, opensTo, radius, depth }: Crater): Strand =>
  [[0, depth * 0.5, depth, depth + radius * 2].map((far) => bottom.map((value, axis) => value + opensTo[axis] * far) as Point), [radius * 0.72, radius * 0.95, radius * 1.05, radius * 1.3]];

export const limit = (value: number) => Math.min(1, Math.max(0, value));
export const rise = (from: number, to: number, value: number) => ((part) => part * part * (3 - 2 * part))(limit((value - from) / (to - from)));
const [PATCHES, GRAIN] = [createSpaceNoise(61, 5, 3), createSpaceNoise(29, 7, 3)];
const [ORANGE, RED, MUD, LIME] = [0xe07c34, 0xb84a22, 0x2e1c12, 0xf0dcc0].map((color) => new Color(color));
export const [BROWN, SULFUR] = [0x8a5c38, 0xd2ba48].map((color) => new Color(color));
/** From the bottom of the water to its edge */
const WATER = ([[0, 0x1c62ae], [0.3, 0x1e93b0], [0.58, 0x2cb394], [0.8, 0x7cb45a], [1, 0xc8bf72]] as const).map(([part, color]) => [part, new Color(color)] as const);

/** Large patches and small grains at a place, both around 0.5 */
export const grainAt = ({ x, y, z }: Skin): [patch: number, grain: number] => [PATCHES(x / 9, y / 9, z / 9), GRAIN(x / 1.25, y / 1.25, z / 1.25)];

/** Paints crusted stone with its holes. `own` adds what is special about a body before the barnacles and the water, `pale` is how white the crust is, and `shallow` is how green instead of blue the water is. */
export const crusted = (craters: Crater[], own: (skin: Skin, color: Color, patch: number, grain: number) => void, pale = 1, shallow = 0) => (skin: Skin, color: Color): void => {
  const { x, y, z, up, hollow } = skin;
  const [patch, grain] = grainAt(skin);
  color.copy(ORANGE).lerp(RED, rise(0.5, 0.66, patch) * 0.75).lerp(BROWN, Math.max(rise(0.46, 0.34, patch), rise(0, -0.8, up)) * 0.7);
  own(skin, color, patch, grain);
  /* barnacles */
  color.lerp(LIME, rise(0.56, 0.62, grain) * (0.18 + rise(0.1, 0.5, hollow) * 0.45) * pale);
  color.lerp(MUD, rise(0.35, 0.8, hollow) * 0.9);
  for (const { bottom, opensTo, radius, depth } of craters) {
    const [dx, dy, dz] = [x - bottom[0], y - bottom[1], z - bottom[2]];
    const along = dx * opensTo[0] + dy * opensTo[1] + dz * opensTo[2];
    const away = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along));
    if (along < -radius * 0.9 || along > depth + radius || away > radius * 2) continue;
    color.lerp(LIME, rise(radius * 1.9, radius * 1.3, away) * rise(depth * 0.45, depth * 0.8, along) * (0.45 + grain * 0.5) * pale);
    if (away > radius * 1.22) continue;
    /* small ones are not deep enough to be blue */
    const part = limit((along + radius * 0.8) / (depth + radius * 0.5) + (grain - 0.5) * 0.3 + rise(1.2, 0.5, radius) * 0.35) * (1 - shallow) + shallow * 0.75;
    const next = Math.max(1, WATER.findIndex(([end]) => end >= part));
    color.copy(WATER[next - 1][1]).lerp(WATER[next][1], (part - WATER[next - 1][0]) / (WATER[next][0] - WATER[next - 1][0]));
  }
};
export const crustSurface = () => shineWhereBright(painted({ roughness: 0.78 }, { contrast: 0.7, depth: 1.3 }));

/** The colors of a thorn from its root to its tip */
export type ThornColors = [root: number, middle: number, tip: number];
/** A thorn that is a bit curved and pale at its tip */
function thorn(from: Point, to: Point, thick: number, [root, half, tip]: ThornColors): BufferGeometry {
  const sag = Math.hypot(...to.map((value, axis) => value - from[axis])) * 0.06;
  const middle = between(from, to, 0.5);
  const shape = tube([from, [middle[0], middle[1] - sag, middle[2]], to], [thick, thick * 0.55, 0.02], 7);
  return tinted(shape, (x, y, z) => [limit(Math.hypot(x - from[0], y - from[1], z - from[2]) / (sag / 0.06)), [[0, root], [0.45, half], [1, tip]]]);
}
export const thorns = (list: [from: Point, to: Point, thick: number][], colors: ThornColors = [0xcc7634, 0xc4854a, 0xe6c292]) => list.map((place) => thorn(...place, colors));
