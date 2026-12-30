/* Many places in an area, always the same ones, for example of trees whose own places do not matter */
import { createRandom } from "./random.ts";

/** In inches from the middle of the map of an arena */
export interface Area {
  west: number;
  north: number;
  east: number;
  south: number;
}

/** Their size is between both numbers. Those for which the test says no are left out. */
export function scatter(seed: number, count: number, { west, north, east, south }: Area, [small, large]: [number, number], isFree: (east: number, south: number) => boolean = () => true): [east: number, south: number, size: number][] {
  const random = createRandom(seed);
  return Array.from({ length: count }, (): [number, number, number] => [Math.round(west + random() * (east - west)), Math.round(north + random() * (south - north)), small + random() * (large - small)])
    .filter(([x, y]) => isFree(x, y));
}
