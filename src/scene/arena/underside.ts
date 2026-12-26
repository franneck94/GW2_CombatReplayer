/* The rock below a floating platform: jagged, with ledges, and deepest around the middle */
import { BufferAttribute, BufferGeometry } from "three";
import { METERS } from "../space.ts";
import type { Outline } from "./blueprint.ts";
import type { Floor } from "./heights.ts";
import { createCloudNoise } from "./random.ts";

const RINGS = 9;
/** After how many inches the structure of the rock repeats */
const PATTERN = 1700;

/** The rock starts below the slab of the platform. All lengths are in inches. */
export function underside(outline: Outline, floor: Floor, slab: number, depth: number): BufferGeometry {
  const [centerX, centerY] = [0, 1].map((axis) => outline.reduce((sum, point) => sum + point[axis], 0) / outline.length);
  const level = floor.at(centerX, centerY);
  const [broad, fine] = [createCloudNoise(71, 6, 3), createCloudNoise(72, 23, 2)];
  const ledge = depth * 0.17;
  const place = ([x, y]: Outline[number], ring: number): [number, number, number] => {
    const part = ring / RINGS;
    const [atX, atY] = [centerX + (x - centerX) * (1 - part), centerY + (y - centerY) * (1 - part)];
    if (ring === 0) return [atX, atY, slab];
    const rough = broad(atX / PATTERN, atY / PATTERN) * 0.62 + fine(atX / PATTERN, atY / PATTERN) * 0.38;
    const down = depth * (0.2 + 0.8 * (1 - (1 - part) ** 1.7)) * Math.max(0.12, 0.5 + (rough - 0.5) * 3.4);
    return [atX, atY, slab + down * 0.45 + Math.round(down / ledge) * ledge * 0.55];
  };
  const positions: number[] = [];
  const corner = (point: Outline[number], ring: number) => {
    const [x, y, down] = place(point, ring);
    positions.push(x * METERS, -(level + down) * METERS, -y * METERS);
  };
  outline.forEach((point, index) => {
    const next = outline[(index + 1) % outline.length];
    for (let ring = 0; ring < RINGS; ring++) {
      for (const [from, on] of [[point, ring], [point, ring + 1], [next, ring], [next, ring], [point, ring + 1], [next, ring + 1]] as const) corner(from, on);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}
