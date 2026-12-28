/*
 * Pictures for cloth, leather, skin and metal. They are drawn from a formula that tells the color of each place, how high it stands out,
 * and how much it looks like metal, so that seams, folds and engravings catch the light.
 */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, NoColorSpace, RepeatWrapping, SRGBColorSpace, DoubleSide } from "three";

export type Rgb = [red: number, green: number, blue: number];
export const rgb = (hex: number): Rgb => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
export const mix = (from: number, to: number, part: number) => from + (to - from) * part;
export const limit = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (from: number, to: number, value: number) => {
  const part = limit((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};
export const blend = (from: Rgb, to: Rgb, part: number): Rgb => [mix(from[0], to[0], part), mix(from[1], to[1], part), mix(from[2], to[2], part)];
export const lit = (color: Rgb, light: number): Rgb => [color[0] * light, color[1] * light, color[2] * light];
/** 1 in the middle, and less to all sides */
export const bump = (x: number, y: number, wide: number, high: number) => {
  const away = (x * x) / (wide * wide) + (y * y) / (high * high);
  return away > 12 ? 0 : Math.exp(-away);
};
/** 1 near a line, with soft edges */
export const line = (away: number, thick: number, soft = thick * 0.35) => 1 - smooth(thick - soft, thick + soft, Math.abs(away));

/** Made once, when it is needed for the first time */
export function once<T>(make: () => T): () => T {
  let made: T | undefined;
  return () => (made ??= make());
}

/** A round line through pairs of a place and a value */
export function curve(points: [place: number, value: number][]): (place: number) => number {
  const slopes = points.map((_, index) => {
    const [before, after] = [points[Math.max(0, index - 1)], points[Math.min(points.length - 1, index + 1)]];
    return (after[1] - before[1]) / (after[0] - before[0]);
  });
  return (place) => {
    if (place <= points[0][0]) return points[0][1];
    if (place >= points[points.length - 1][0]) return points[points.length - 1][1];
    let next = 1;
    while (points[next][0] < place) next++;
    const from = points[next - 1][0];
    const start = points[next - 1][1];
    const end = points[next][1];
    const size = points[next][0] - from;
    const t = (place - from) / size;
    return start * (1 + 2 * t) * (1 - t) ** 2 + slopes[next - 1] * size * t * (1 - t) ** 2 + end * t * t * (3 - 2 * t) + slopes[next] * size * t * t * (t - 1);
  };
}

/** Soft spots without a direction, from 0 to 1. They repeat after 1 in both directions. */
export function spots(u: number, v: number, count: number, seed = 0): number {
  /* it is asked for millions of times, so it does without arrays */
  const x = u * count;
  const y = v * count;
  const left = Math.floor(x);
  const low = Math.floor(y);
  let across = x - left;
  let up = y - low;
  across *= across * (3 - 2 * across);
  up *= up * (3 - 2 * up);
  const [x0, x1] = [left - Math.floor(left / count) * count, left + 1 - Math.floor((left + 1) / count) * count];
  const [y0, y1] = [low - Math.floor(low / count) * count, low + 1 - Math.floor((low + 1) / count) * count];
  const below = chance(x0, y0, seed) * (1 - across) + chance(x1, y0, seed) * across;
  const above = chance(x0, y1, seed) * (1 - across) + chance(x1, y1, seed) * across;
  return below * (1 - up) + above * up;
}
/** Always the same number from 0 to 1 for the same three whole numbers */
function chance(x: number, y: number, seed: number): number {
  let value = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(Math.round(seed * 8) + 1, 1274126177);
  value = Math.imul(value ^ (value >>> 13), 1103515245);
  value ^= value >>> 16;
  return (value >>> 0) / 4294967296;
}

export interface Texel {
  color: Rgb;
  /** From 0 to about 1 */
  height?: number;
  metal?: number;
  rough?: number;
  /** The color of its own light, for embers and runes */
  light?: Rgb;
}
export interface Painting {
  color: DataTexture;
  normal: DataTexture;
  /** Green is the roughness, blue the metal. */
  surface: DataTexture;
  /** Only if a part of it shines */
  light?: DataTexture;
}

function texture(data: Uint8Array, width: number, height: number, isColor: boolean): DataTexture {
  const made = new DataTexture(data, width, height);
  made.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
  made.magFilter = LinearFilter;
  made.minFilter = LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.anisotropy = 8;
  made.wrapS = made.wrapT = RepeatWrapping;
  made.needsUpdate = true;
  return made;
}

/** The depth tells how steep a step from 0 to 1 looks. */
export function painting(width: number, height: number, at: (u: number, v: number) => Texel, depth = 5): Painting {
  const [color, normal, surface] = [0, 1, 2].map(() => new Uint8Array(width * height * 4).fill(255));
  const heights = new Float32Array(width * height);
  let light: Uint8Array | undefined;
  for (let index = 0; index < width * height; index++) {
    const texel = at(((index % width) + 0.5) / width, (Math.floor(index / width) + 0.5) / height);
    color[index * 4] = Math.min(255, Math.max(0, texel.color[0]));
    color[index * 4 + 1] = Math.min(255, Math.max(0, texel.color[1]));
    color[index * 4 + 2] = Math.min(255, Math.max(0, texel.color[2]));
    heights[index] = texel.height ?? 0;
    surface[index * 4 + 1] = limit(texel.rough ?? 0.75) * 255;
    surface[index * 4 + 2] = limit(texel.metal ?? 0) * 255;
    if (texel.light) (light ??= new Uint8Array(width * height * 4)).set(texel.light.map((value) => Math.min(255, Math.max(0, value))), index * 4);
  }
  for (let index = 0; index < width * height; index++) {
    const x = index % width;
    const y = Math.floor(index / width);
    const across = -depth * (heights[y * width + Math.min(width - 1, x + 1)] - heights[y * width + Math.max(0, x - 1)]);
    const up = -depth * (heights[Math.min(height - 1, y + 1) * width + x] - heights[Math.max(0, y - 1) * width + x]);
    const size = Math.sqrt(across * across + up * up + 1);
    normal[index * 4] = (across / size) * 127.5 + 127.5;
    normal[index * 4 + 1] = (up / size) * 127.5 + 127.5;
    normal[index * 4 + 2] = (1 / size) * 127.5 + 127.5;
  }
  return { color: texture(color, width, height, true), normal: texture(normal, width, height, false), surface: texture(surface, width, height, false), ...(light && { light: texture(light, width, height, true) }) };
}

/** Each figure has its own material, as it can fade, but they share the pictures. */
export const paintedWith = (picture: () => Painting, glow = 0) => (): MeshStandardMaterial => {
  const { color, normal, surface, light } = picture();
  return new MeshStandardMaterial({ map: color, normalMap: normal, roughnessMap: surface, metalnessMap: surface, roughness: 1, metalness: 1, side: DoubleSide, forceSinglePass: true, ...((glow > 0 || light) && { emissive: 0xffffff, emissiveMap: light ?? color, emissiveIntensity: glow || 1.5 }) });
};
/** For shapes with a color in each corner */
export const colored = (roughness: number, metalness = 0, emissive = 0, shine = 0) => (): MeshStandardMaterial =>
  new MeshStandardMaterial({ vertexColors: true, roughness, metalness, emissive, emissiveIntensity: shine, side: DoubleSide, forceSinglePass: true });
