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
export const bump = (x: number, y: number, wide: number, high: number) => Math.exp(-((x / wide) ** 2) - (y / high) ** 2);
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
    const next = points.findIndex(([at]) => at >= place);
    if (next < 0) return points[points.length - 1][1];
    const [[from, start], [to, end]] = [points[next - 1], points[next]];
    const [size, t] = [to - from, (place - from) / (to - from)];
    return start * (1 + 2 * t) * (1 - t) ** 2 + slopes[next - 1] * size * t * (1 - t) ** 2 + end * t * t * (3 - 2 * t) + slopes[next] * size * t * t * (t - 1);
  };
}

/** Soft spots without a direction, from 0 to 1. They repeat after 1 in both directions. */
export function spots(u: number, v: number, count: number, seed = 0): number {
  const value = (x: number, y: number) => {
    const sine = Math.sin((((x % count) + count) % count) * 127.1 + (((y % count) + count) % count) * 311.7 + seed * 74.7) * 43758.5453;
    return sine - Math.floor(sine);
  };
  const [x, y] = [u * count, v * count];
  const [left, low] = [Math.floor(x), Math.floor(y)];
  const [across, up] = [smooth(0, 1, x - left), smooth(0, 1, y - low)];
  return mix(mix(value(left, low), value(left + 1, low), across), mix(value(left, low + 1), value(left + 1, low + 1), across), up);
}

export interface Texel {
  color: Rgb;
  /** From 0 to about 1 */
  height?: number;
  metal?: number;
  rough?: number;
}
export interface Painting {
  color: DataTexture;
  normal: DataTexture;
  /** Green is the roughness, blue the metal. */
  surface: DataTexture;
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
  for (let index = 0; index < width * height; index++) {
    const texel = at(((index % width) + 0.5) / width, (Math.floor(index / width) + 0.5) / height);
    for (let part = 0; part < 3; part++) color[index * 4 + part] = Math.min(255, Math.max(0, texel.color[part]));
    heights[index] = texel.height ?? 0;
    surface[index * 4 + 1] = limit(texel.rough ?? 0.75) * 255;
    surface[index * 4 + 2] = limit(texel.metal ?? 0) * 255;
  }
  for (let index = 0; index < width * height; index++) {
    const [x, y] = [index % width, Math.floor(index / width)];
    const [across, up] = [heights[y * width + Math.min(width - 1, x + 1)] - heights[y * width + Math.max(0, x - 1)], heights[Math.min(height - 1, y + 1) * width + x] - heights[Math.max(0, y - 1) * width + x]].map((step) => -step * depth);
    const size = Math.hypot(across, up, 1);
    normal[index * 4] = (across / size) * 127.5 + 127.5;
    normal[index * 4 + 1] = (up / size) * 127.5 + 127.5;
    normal[index * 4 + 2] = (1 / size) * 127.5 + 127.5;
  }
  return { color: texture(color, width, height, true), normal: texture(normal, width, height, false), surface: texture(surface, width, height, false) };
}

/** Each figure has its own material, as it can fade, but they share the pictures. */
export const paintedWith = (picture: () => Painting, glow = 0) => (): MeshStandardMaterial => {
  const { color, normal, surface } = picture();
  return new MeshStandardMaterial({ map: color, normalMap: normal, roughnessMap: surface, metalnessMap: surface, roughness: 1, metalness: 1, side: DoubleSide, forceSinglePass: true, ...(glow > 0 && { emissive: 0xffffff, emissiveMap: color, emissiveIntensity: glow }) });
};
/** For shapes with a color in each corner */
export const colored = (roughness: number, metalness = 0, emissive = 0, shine = 0) => (): MeshStandardMaterial =>
  new MeshStandardMaterial({ vertexColors: true, roughness, metalness, emissive, emissiveIntensity: shine, side: DoubleSide, forceSinglePass: true });
