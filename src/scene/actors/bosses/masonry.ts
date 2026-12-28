/* Pieces of broken buildings: chipped blocks, columns, scrolls, arches and carved bands. All of them have colors in their corners. */
import { BufferAttribute, BoxGeometry, Color, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { createSpaceNoise } from "../../arena/random.ts";
import { crag, join, rod, sheet, tube } from "../../figure/geometry.ts";
import { bump, curve, limit, line, lit, mix, once, painting, paintedWith, rgb, smooth, spots, type Rgb, type Texel } from "../../figure/painting.ts";
import { addRelief } from "../../relief.ts";
import type { Point } from "./bones.ts";

/** What faces up is warm and light, what faces down is in a cool shade. */
export interface Tone {
  top: number;
  side: number;
  below: number;
}
export const PALE: Tone = { top: 0xc4b9a6, side: 0xa29b94, below: 0x62687f };
export const GRAY: Tone = { top: 0xa9a196, side: 0x7e7e88, below: 0x4b526e };
export const DARK: Tone = { top: 0x76706a, side: 0x565660, below: 0x2e3246 };
export const BROWN: Tone = { top: 0x8c7458, side: 0x6b5744, below: 0x43384a };

const GRAIN = createSpaceNoise(17, 6, 3);
const CRACKS = createSpaceNoise(29, 5, 2);
const noise = (of: typeof GRAIN, x: number, y: number, z: number, size: number) => of(x / size + 7.3, y / size + 3.1, z / size + 5.7);

/** Colors for shapes that are at their place. Those that already have some, like dark holes, keep their light. */
export function hewn(tone: Tone, ...parts: BufferGeometry[]): BufferGeometry {
  const white = (part: BufferGeometry) => (part.attributes.color ? part : part.setAttribute("color", new BufferAttribute(new Float32Array(part.attributes.position.count * 3).fill(1), 3)));
  const geometry = join(...parts.map(white));
  const { position, normal, color } = geometry.attributes;
  const [top, side, below, tint] = [new Color(tone.top), new Color(tone.side), new Color(tone.below), new Color()];
  for (let index = 0; index < position.count; index++) {
    const up = normal.getY(index);
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const patch = noise(GRAIN, x, y, z, 1.4) - 0.5;
    tint.copy(side).lerp(up > 0 ? top : below, limit(Math.abs(up) * 0.95 + patch * 0.6)).multiplyScalar(1 + patch * 0.7);
    color.setXYZ(index, tint.r * color.getX(index), tint.g * color.getY(index), tint.b * color.getZ(index));
  }
  return geometry;
}
const shaded = (geometry: BufferGeometry, lightAt: (x: number, y: number, z: number) => number) => {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index++) colors.fill(lightAt(position.getX(index), position.getY(index), position.getZ(index)), index * 3, index * 3 + 3);
  return geometry.setAttribute("color", new BufferAttribute(colors, 3));
};

/** A block with worn edges, which are lighter, and chips that broke off */
export function block(width: number, height: number, depth: number, seed = 1, worn = 0.12): BufferGeometry {
  const sizes = [width, height, depth];
  const least = Math.min(...sizes);
  const steps = sizes.map((size) => Math.min(7, Math.max(least < 0.06 ? 1 : 4, Math.round((size / least) * 4))));
  const made = new BoxGeometry(width, height, depth, ...steps).toNonIndexed();
  const { position } = made.attributes;
  const [place, inner] = [new Vector3(), new Vector3()];
  const lights = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index++) {
    place.fromBufferAttribute(position, index);
    const chip = noise(GRAIN, place.x + seed * 3.7, place.y, place.z, least * 2.2);
    const round = least * worn * (0.4 + 2.6 * smooth(0.5, 0.75, chip));
    inner.set(...(place.toArray().map((value, axis) => Math.max(round - sizes[axis] / 2, Math.min(sizes[axis] / 2 - round, value))) as Point));
    place.sub(inner);
    const edges = place.toArray().filter((value) => Math.abs(value) > round * 0.6).length;
    if (place.lengthSq() > 0) place.setLength(round);
    place.add(inner);
    const dent = 1 - 0.05 * smooth(0.55, 0.3, chip);
    position.setXYZ(index, place.x * dent, place.y * dent, place.z * dent);
    lights.fill(edges > 1 ? 1.22 : 0.96, index * 3, index * 3 + 3);
  }
  return made.setAttribute("color", new BufferAttribute(lights, 3));
}

/** A rock with flat sides. It can have round holes like a sponge, or dark cracks. */
export function rock(width: number, height: number, depth: number, seed: number, { sides = 11, holes = 0, cracks = 0 } = {}): BufferGeometry {
  const isFine = holes > 0 || cracks > 0;
  const geometry = crag(1, 1, 1, seed, sides, isFine ? (holes ? 15 : 13) : 6);
  const { position } = geometry.attributes;
  const centers = Array.from({ length: holes }, (_, index) => { const y = 1 - ((index + 0.5) / holes) * 2; const angle = index * 2.4 + seed; const flat = Math.sqrt(1 - y * y); return new Vector3(Math.cos(angle) * flat, y, Math.sin(angle) * flat); });
  const direction = new Vector3();
  shaded(geometry, (x, y, z) => {
    direction.set(x, y, z).normalize();
    const hole = Math.max(0, ...centers.map((center) => smooth(0.965, 0.985, center.dot(direction))));
    const crack = cracks ? line(noise(CRACKS, x + seed, y, z, 1.5) - 0.5, 0.016 * cracks, 0.014) : 0;
    return 1 - 0.8 * hole - 0.62 * crack;
  });
  for (let index = 0; index < position.count; index++) {
    const light = geometry.attributes.color.getX(index);
    const deep = 1 - (1 - light) * (holes ? 0.22 : 0.05);
    position.setXYZ(index, position.getX(index) * deep, position.getY(index) * deep, position.getZ(index) * deep);
  }
  return geometry.scale(width, height, depth);
}

/** Around the y axis, through pairs of a radius and a height. The shape changes the radius at each angle. */
export function drum(profile: [radius: number, y: number][], { shape = () => 1, columns = 48, from = 0, to = Math.PI * 2 }: { shape?: (angle: number, y: number) => number; columns?: number; from?: number; to?: number } = {}): BufferGeometry {
  const rows = profile.length - 1;
  /* from below, so that its outside is its outside for the light too */
  const upwards = profile[0][1] <= profile[rows][1] ? profile : [...profile].reverse();
  return sheet(columns, rows, (u, v) => {
    const [radius, y] = upwards[Math.round(v * rows)];
    const angle = mix(from, to, u);
    const out = radius * shape(angle, y);
    return [Math.sin(angle) * out, y, Math.cos(angle) * out];
  });
}
/** Flat sides instead of a circle */
export const sided = (count: number) => (angle: number) => { const part = (Math.PI * 2) / count; const away = ((((angle + part / 2) % part) + part) % part) - part / 2; return Math.cos(part / 2) / Math.cos(away); };
/** The grooves of a column */
export const fluted = (count: number, depth = 0.09) => (angle: number) => 1 - depth * Math.abs(Math.sin((angle * count) / 2)) ** 0.6;

/** The rolled end of a capital: its two faces look along z. */
export function scroll(radius: number, depth: number, side: 1 | -1 = 1): BufferGeometry {
  const spiral = (z: number) => tube(Array.from({ length: 22 }, (_, step): Point => { const part = step / 21; const angle = side * (part * Math.PI * 4.2 + 1.4); const away = radius * (0.9 - part * 0.74); return [Math.cos(angle) * away, Math.sin(angle) * away, z]; }), [radius * 0.13, radius * 0.11, radius * 0.1], 6);
  const body = shaded(join(rod(radius * 0.97, radius * 0.97, depth * 0.9, 20).rotateX(Math.PI / 2)), (_, __, z) => (Math.abs(z) > depth * 0.44 ? 0.4 : 1));
  const waist = drum([[radius * 1.03, -depth / 2], [radius * 1.03, -depth * 0.42], [radius * 0.94, -depth * 0.36], [radius * 0.9, 0], [radius * 0.94, depth * 0.36], [radius * 1.03, depth * 0.42], [radius * 1.03, depth / 2]], { columns: 24 }).rotateX(Math.PI / 2);
  const light = (geometry: BufferGeometry) => shaded(join(geometry), () => 1.15);
  return join(body, light(waist), light(spiral(depth * 0.47)), light(spiral(-depth * 0.47)));
}

/** A molding along an arc in the plane of x and y. Its profile has pairs of a distance from the arc to the outside, and a depth. */
export function arch(radius: number, from: number, to: number, profile: [out: number, z: number][], steps = 18): BufferGeometry {
  const closed = [...profile, profile[0]];
  const body = sheet(closed.length - 1, steps, (u, v) => { const [out, z] = closed[Math.round(u * (closed.length - 1))]; const angle = mix(from, to, v); return [Math.cos(angle) * (radius + out), Math.sin(angle) * (radius + out), z]; });
  const cap = (angle: number) => sheet(closed.length - 1, 1, (u, v) => { const [out, z] = closed[Math.round(u * (closed.length - 1))]; const [middle, deep] = [profile.reduce((sum, [value]) => sum + value, 0) / profile.length, 0]; const [at, depth] = [mix(middle, out, v), mix(deep, z, v)]; return [Math.cos(angle) * (radius + at), Math.sin(angle) * (radius + at), depth]; });
  return join(body, cap(from), cap(to));
}

/* ---- carved bands ---- */

const STONE: Rgb = rgb(0xaaa39c);
const carved = (height: number, u: number, v: number, color = STONE): Texel => ({ color: lit(color, (0.3 + 0.8 * height) * (0.85 + 0.3 * spots(u, v, 12))), height: height + spots(u, v, 60) * 0.12, rough: 0.9 });
/** Bands that cross each other again and again, between two rims */
const braid = once(() => painting(1024, 96, (u, v) => {
  const rim = Math.max(smooth(0.13, 0.1, v), smooth(0.87, 0.9, v));
  const place = u * 22 * Math.PI;
  const strands = [0, Math.PI].map((shift) => line(v - 0.5 - Math.sin(place + shift) * 0.24, 0.075, 0.03));
  return carved(limit(Math.max(rim, ...strands, 0.12)), u, v);
}, 6));
const chance = (x: number, y: number) => { const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return value - Math.floor(value); };
/** Paths that bend at each step, like a labyrinth. The rounder it is, the more it looks like curls. */
function maze(x: number, y: number, isRound: boolean): number {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  let [across, up] = [x - column, y - row];
  if (chance(column, row) > 0.5) across = 1 - across;
  const away = (a: number, b: number) => (isRound ? Math.hypot(a, b) : Math.max(a, b));
  const near = Math.min(away(across, up), away(1 - across, 1 - up));
  return Math.max(line(near - 0.5, 0.13, 0.06), line(near - 0.06, 0.1, 0.06));
}
const labyrinth = (columns: number, rows: number, width: number, height: number, isRound: boolean) => once(() => painting(width, height, (u, v) => {
  const rim = Math.max(smooth(0.07, 0.05, v), smooth(0.93, 0.95, v));
  return carved(limit(Math.max(rim, 0.95 - 0.75 * maze(u * columns, ((v - 0.07) / 0.86) * rows, isRound))), u, v);
}, 6));
const wide = labyrinth(44, 4, 1024, 128, true);
const tall = labyrinth(8, 13, 256, 512, true);

const stony = (material: MeshStandardMaterial) => addRelief(material, { contrast: 0.5, depth: 0.5, isBody: true });
/** Materials for shapes that have places in a picture */
export const CARVED = { braid: () => stony(paintedWith(braid)()), wide: () => stony(paintedWith(wide)()), tall: () => stony(paintedWith(tall)()) };
export { bump, curve, limit, mix, smooth };
