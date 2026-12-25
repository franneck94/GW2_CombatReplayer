/** Always the same numbers for the same seed, so that an arena looks the same each time */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Smooth noise from 0 to 1 that repeats after the given number of cells */
export function createNoise(seed: number, cells: number): (x: number, y: number) => number {
  const random = createRandom(seed);
  const values = Float32Array.from({ length: cells * cells }, random);
  const at = (x: number, y: number) => values[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [smooth(x - column), smooth(y - row)];
    const top = at(column, row) + (at(column + 1, row) - at(column, row)) * u;
    const bottom = at(column, row + 1) + (at(column + 1, row + 1) - at(column, row + 1)) * u;
    return top + (bottom - top) * v;
  };
}

/** Several layers of noise, from coarse to fine. The coordinates go from 0 to 1 and repeat. */
export function createCloudNoise(seed: number, cells: number, layers: number): (x: number, y: number) => number {
  const noises = Array.from({ length: layers }, (_, layer) => createNoise(seed + layer * 101, cells * 2 ** layer));
  const total = 2 - 2 ** (1 - layers);
  return (x, y) => noises.reduce((sum, noise, layer) => sum + noise(x * cells * 2 ** layer, y * cells * 2 ** layer) / 2 ** layer, 0) / total;
}
