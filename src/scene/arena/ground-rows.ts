/* Uneven ground that was measured in the map of the game, for places where nobody walked in the log */
import type { Blueprint } from "./blueprint.ts";
import { Floor, median, type Sample } from "./heights.ts";

/** Heights in inches above the middle of the floor, every few inches in rows from the north to the south, and each of them from the west to the east */
export interface GroundRows {
  /** In the game, with the height of the floor there */
  middle: { x: number; y: number; level: number };
  /** Where it starts, from the middle to the east and to the south */
  west: number;
  north: number;
  step: number;
  rows: number[][];
  /** Courts and stairs that are even or straight up to their edge, in inches from the middle. The first one that covers a place counts. */
  flats?: { west: number; north: number; east: number; south: number; height: number }[];
  ramps?: { from: [east: number, south: number, height: number]; to: [east: number, south: number, height: number]; width: number }[];
}

/** Smooth between four values that follow each other, from the second to the third */
const between = (a: number, b: number, c: number, d: number, part: number) => b + 0.5 * part * (c - a + part * (2 * a - 5 * b + 4 * c - d + part * (3 * (b - c) + d - a)));

/** Above the middle of the floor, in inches */
export function heightOf({ middle, west, north, step, rows, flats = [], ramps = [] }: GroundRows, x: number, y: number): number {
  const [east, south] = [x - middle.x, middle.y - y];
  for (const { from, to, width } of ramps) {
    const [alongX, alongY] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(alongX, alongY);
    const [part, aside] = [((east - from[0]) * alongX + (south - from[1]) * alongY) / length ** 2, ((east - from[0]) * alongY - (south - from[1]) * alongX) / length];
    if (part >= 0 && part <= 1 && Math.abs(aside) <= width / 2) return from[2] + (to[2] - from[2]) * part;
  }
  const flat = flats.find((area) => east >= area.west && east <= area.east && south >= area.north && south <= area.south);
  if (flat) return flat.height;
  const inside = (value: number, count: number) => Math.min(count - 1.001, Math.max(0, value));
  const near = <Kind>(list: Kind[], index: number) => list[Math.min(list.length - 1, Math.max(0, index))];
  const [column, row] = [inside((east - west) / step, rows[0].length), inside((south - north) / step, rows.length)];
  const [left, top] = [Math.floor(column), Math.floor(row)];
  const [u, v] = [column - left, row - top];
  const line = (index: number) => {
    const row = near(rows, index);
    return between(near(row, left - 1), row[left], row[left + 1], near(row, left + 2), u);
  };
  /* never above or below the values around it, or grass would grow through the edge of a court */
  const around = [rows[top][left], rows[top][left + 1], rows[top + 1][left], rows[top + 1][left + 1]];
  return Math.min(Math.max(...around), Math.max(Math.min(...around), between(line(top - 1), line(top), line(top + 1), line(top + 2), v)));
}

/** Known everywhere, so that it does not depend on where the players walked. They can stand on something above it. */
export class MeasuredFloor extends Floor {
  override readonly isFlat = false;

  constructor(private readonly ground: GroundRows, samples: Sample[], blueprint: Blueprint) {
    super([[ground.middle.x, ground.middle.y, median(samples.map((sample) => sample[2]))]], blueprint, true);
  }

  override at(x: number, y: number): number {
    return this.ground.middle.level - heightOf(this.ground, x, y);
  }
}
