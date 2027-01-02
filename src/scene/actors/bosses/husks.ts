/* Skins along a line, such as shells, limbs and horns, for bodies that are built of their own shapes */
import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { cone, sheet } from "../../figure/geometry.ts";
import { blend, curve, mix, type Rgb } from "../../figure/painting.ts";
import { pointTo, type Point } from "./bones.ts";

/** Colors from one to the next */
export const ramp = (steps: [at: number, color: Rgb][], value: number): Rgb => {
  const next = steps.findIndex(([at]) => at > value);
  if (next === 0) return steps[0][1];
  if (next < 0) return steps[steps.length - 1][1];
  const [[from, before], [to, after]] = [steps[next - 1], steps[next]];
  return blend(before, after, (value - from) / (to - from));
};

export interface Husk { width: number[]; height: number[]; up?: Point; sides?: number; rows?: number; /** The part of the picture that it shows */ from?: number; to?: number; ripple?: (angle: number, v: number) => number }
/** A shell along a line, with a width and a height at each part of it. The middle of its picture is on its upper side. */
export function husk(points: Point[], { width, height, up = [0, 1, 0], sides = 20, rows = 26, from = 0, to = 1, ripple = () => 0 }: Husk): BufferGeometry {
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
export const muscle = (points: Point[], radii: number[]) => husk(points, { width: radii, height: radii, sides: 18, rows: 22, ripple: (angle, v) => 0.09 * Math.sin(angle * 5 + v * 5) + 0.05 * Math.sin(v * 21 + angle * 2) });
/** A thorn from a place into a direction */
export const thorn = (at: Point, direction: Point, size: number, thick = 0.32): BufferGeometry => pointTo(cone(size * thick, size, 7).translate(0, size * 0.42, 0), direction).translate(...at);

/** A place with the half of the thickness there */
export type Station = [x: number, y: number, z: number, thick: number];
export const placeOf = ([x, y, z]: Station): Point => [x, y, z];
/** A shell or a limb through stations, a bit narrower than it is high */
export const grown = (stations: Station[], { flat = 0.8, ripple = () => 0, ...extra }: Partial<Husk> & { flat?: number } = {}) =>
  /* round where it begins */
  husk(stations.map(placeOf), { ripple: (angle, v) => (1 + ripple(angle, v)) * Math.sqrt(1 - Math.max(0, 1 - v / 0.12) ** 2) - 1, height: stations.map(([, , , thick]) => thick), width: stations.map(([, , , thick]) => thick * flat), ...extra });
export const fleshed = (stations: Station[]) => muscle(stations.map(placeOf), stations.map(([, , , thick]) => thick));

/** A line through stations: where it is and how thick there */
export function along(stations: Station[]): (part: number) => { place: Vector3; thick: number } {
  const path = new CatmullRomCurve3(stations.map((station) => new Vector3(...placeOf(station))));
  const thick = curve(stations.map(([, , , value], index) => [index / (stations.length - 1), value]));
  return (part) => ({ place: path.getPoint(part), thick: thick(part) });
}
/** A row of teeth on one side of a shell, smaller to its tip */
export function teeth(stations: Station[], direction: Point, count: number, size: number, [from, to] = [0.3, 0.92]): BufferGeometry[] {
  const at = along(stations);
  const out = new Vector3(...direction).normalize();
  return Array.from({ length: count }, (_, index) => {
    const part = mix(from, to, index / (count - 1));
    const { place, thick } = at(part);
    return thorn(place.addScaledVector(out, thick * 0.72).toArray() as Point, direction, size * (1.15 - part * 0.75) * (index % 2 ? 0.75 : 1.1), 0.42);
  });
}
/** Plates that lie over each other on the back of a claw, each with a point at its end */
export function scales(stations: Station[], up: Point, count: number, [from, to] = [0.02, 0.62]): BufferGeometry[] {
  const at = along(stations);
  const out = new Vector3(...up).normalize();
  return Array.from({ length: count }, (_, index) => {
    const start = mix(from, to, index / count);
    const { thick } = at(start + 0.1);
    const points = [0, 0.1, 0.25].map((more, step) => at(Math.min(1, start + more)).place.addScaledVector(out, thick * [0.1, 0.38, 0.95][step]).toArray() as Point);
    return husk(points, { width: [thick * 0.7, thick * 0.78, 0.03], height: [thick * 0.72, thick * 0.66, 0.03], up, rows: 10, sides: 14, from: start + 0.02, to: Math.min(1, start + 0.3) });
  });
}
