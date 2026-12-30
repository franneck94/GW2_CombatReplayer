/* High land around an arena, with its cliffs: heights that were measured in the map of the game, in coarse steps */

export interface Land {
  /** In the game, with the height of the floor there */
  middle: { x: number; y: number; level: number };
  /** Where it starts, from the middle to the east and to the south */
  west: number;
  north: number;
  step: number;
  /** How many inches one step of the numbers is high */
  unit: number;
  /** Above the floor, in rows from the north to the south, and each of them from the west to the east */
  rows: number[][];
}

const smooth = (part: number) => part * part * (3 - 2 * part);

/** Above the floor, in inches. The places are inches from the middle, and the last known height goes on outside. */
export function landAt({ west, north, step, unit, rows }: Land, east: number, south: number): number {
  const [column, row] = [Math.min(rows[0].length - 1.001, Math.max(0, (east - west) / step)), Math.min(rows.length - 1.001, Math.max(0, (south - north) / step))];
  const [left, top] = [Math.floor(column), Math.floor(row)];
  /* half smooth, so that cliffs stay steep and slopes have no steps */
  const [u, v] = [column - left, row - top].map((part) => (part + smooth(part)) / 2);
  const [a, b, c, d] = [rows[top][left], rows[top][left + 1], rows[top + 1][left], rows[top + 1][left + 1]];
  return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) * unit;
}
