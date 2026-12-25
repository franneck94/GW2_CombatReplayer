/* The log only knows where people walked. This makes a floor out of it. */
import type { Actor } from "../../replay/model.ts";
import { areaOf, type Blueprint } from "./blueprint.ts";

const CELLS = 48;
/** Differences below this are only from the size of the steps. */
const FLAT = 40;
/** Players can float for a while, for example at Dhuum. The ground does not rise that much from one place to the next. */
const MAX_STEP = 90;
const NEIGHBORS = 5;
/** Platforms that are further apart are separate stages. */
const STAGE_GAP = 1500;
const MIN_STAGE_SHARE = 0.02;
/** With less of the ground, the largest part is only one of several islands. */
const MAIN_SHARE = 0.6;

/** A platform apart from the others, as a circle around it */
interface Island {
  x: number;
  y: number;
  radius: number;
  level: number;
}

export type Sample = [x: number, y: number, z: number];

/** All positions of the players, without those in the air */
export function collectSamples(actors: Actor[]): Sample[] {
  const samples: Sample[] = [];
  for (const { path } of actors.filter((actor) => actor.kind === "player")) {
    for (let index = 1; index < path.times.length - 1; index++) {
      const [x, y, z] = path.points.subarray(index * 3, index * 3 + 3);
      const rises = Math.abs(path.points[index * 3 + 5] - z) + Math.abs(path.points[index * 3 - 1] - z);
      const walks = Math.abs(path.points[index * 3 + 3] - x) + Math.abs(path.points[index * 3 + 4] - y);
      if (path.jumps[index] || path.jumps[index + 1] || rises > 20 + walks * 0.8) continue;
      samples.push([x, y, z]);
    }
  }
  return samples;
}

export function median(values: number[]): number {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
}

/** Groups of samples with a large gap in their height, the most used one first */
export function splitStages(samples: Sample[]): Sample[][] {
  const sorted = samples.toSorted((a, b) => a[2] - b[2]);
  const stages: Sample[][] = [];
  sorted.forEach((sample, index) => {
    if (index === 0 || sample[2] - sorted[index - 1][2] > STAGE_GAP) stages.push([]);
    stages.at(-1)!.push(sample);
  });
  return stages.filter((stage) => stage.length > samples.length * MIN_STAGE_SHARE).sort((a, b) => b.length - a.length);
}

export class Floor {
  readonly level: number;
  /** The deepest place */
  readonly lowest: number;
  readonly isFlat: boolean;
  private readonly cells: Float32Array;
  private readonly rect: Blueprint["rect"];
  private readonly islands: Island[];

  constructor(samples: Sample[], { rect, outlines, hasIslands = false }: Pick<Blueprint, "rect" | "outlines" | "hasIslands">, isFlat = false) {
    this.rect = rect;
    this.level = median(samples.map((sample) => sample[2]));
    this.islands = this.findIslands(samples, outlines, hasIslands);
    const heights = this.withoutPeaks(this.collect(samples));
    const known = [...heights.values()];
    this.isFlat = this.islands.length === 0 && (isFlat || known.filter((height) => Math.abs(height - this.level) > FLAT).length <= known.length * 0.04);
    this.cells = this.isFlat ? new Float32Array(CELLS * CELLS).fill(this.level) : this.fill(heights);
    this.lowest = this.cells.reduce((lowest, height) => Math.max(lowest, height), this.level);
  }

  /** Islands are flat. Between them there is nothing, so the height there does not matter. */
  private findIslands(samples: Sample[], outlines: Blueprint["outlines"], hasIslands: boolean): Island[] {
    const parts = outlines.filter((outline) => areaOf(outline) > 0);
    const total = parts.reduce((sum, outline) => sum + areaOf(outline), 0);
    if (parts.length < 2 || (!hasIslands && parts.some((outline) => areaOf(outline) > total * MAIN_SHARE))) return [];
    return parts.map((outline) => {
      const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)];
      const [x, y] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
      const radius = Math.max(...outline.map((point) => Math.hypot(point[0] - x, point[1] - y)));
      const heights = samples.filter((sample) => Math.hypot(sample[0] - x, sample[1] - y) < radius).map((sample) => sample[2]);
      /* players also glide from one to the next, so the ground is below most of them */
      return { x, y, radius, level: heights.sort((a, b) => a - b)[Math.floor((heights.length - 1) * 0.85)] ?? this.level };
    });
  }

  /** The lowest usual height in each cell, as jumps only go up */
  private collect(samples: Sample[]): Map<number, number> {
    const groups = new Map<number, number[]>();
    for (const [x, y, z] of samples) {
      const cell = this.cellOf(x, y);
      if (cell !== undefined) groups.set(cell, [...(groups.get(cell) ?? []), z]);
    }
    return new Map([...groups].map(([cell, heights]) => [cell, heights.sort((a, b) => a - b)[Math.floor((heights.length - 1) * 0.75)]]));
  }

  private withoutPeaks(heights: Map<number, number>): Map<number, number> {
    return new Map(
      [...heights].filter(([cell, height]) => {
        const [column, row] = [cell % CELLS, Math.floor(cell / CELLS)];
        const around: number[] = [];
        for (let y = row - NEIGHBORS; y <= row + NEIGHBORS; y++) {
          for (let x = column - NEIGHBORS; x <= column + NEIGHBORS; x++) {
            const other = x >= 0 && x < CELLS ? heights.get(y * CELLS + x) : undefined;
            if (other !== undefined) around.push(other);
          }
        }
        return median(around) - height < MAX_STEP;
      }),
    );
  }

  private cellOf(x: number, y: number): number | undefined {
    const [minX, minY, maxX, maxY] = this.rect;
    const column = Math.floor(((x - minX) / (maxX - minX)) * CELLS);
    const row = Math.floor(((y - minY) / (maxY - minY)) * CELLS);
    return column >= 0 && row >= 0 && column < CELLS && row < CELLS ? row * CELLS + column : undefined;
  }

  /** Spreads the known heights to the cells where nobody was. */
  private fill(known: Map<number, number>): Float32Array {
    let cells = new Float32Array(CELLS * CELLS).fill(this.level);
    for (const size of [16, 8, 4, 2, 1, 1]) {
      const next = cells.slice();
      for (let row = 0; row < CELLS; row++) {
        for (let column = 0; column < CELLS; column++) {
          let [sum, weights] = [0, 0];
          for (let y = -size; y <= size; y += Math.max(1, size >> 1)) {
            for (let x = -size; x <= size; x += Math.max(1, size >> 1)) {
              const [otherColumn, otherRow] = [column + x, row + y];
              if (otherColumn < 0 || otherRow < 0 || otherColumn >= CELLS || otherRow >= CELLS) continue;
              const cell = otherRow * CELLS + otherColumn;
              const weight = known.has(cell) ? 6 : 1;
              sum += (known.get(cell) ?? cells[cell]) * weight;
              weights += weight;
            }
          }
          next[row * CELLS + column] = sum / weights;
        }
      }
      cells = next;
    }
    return cells;
  }

  /** The height in the game, which gets smaller higher up */
  at(x: number, y: number): number {
    if (this.islands.length > 0) {
      const distanceTo = (island: Island) => Math.hypot(x - island.x, y - island.y) - island.radius;
      return this.islands.reduce((nearest, island) => (distanceTo(island) < distanceTo(nearest) ? island : nearest)).level;
    }
    if (this.isFlat) return this.level;
    const [minX, minY, maxX, maxY] = this.rect;
    const column = Math.max(0, Math.min(CELLS - 1.001, ((x - minX) / (maxX - minX)) * CELLS - 0.5));
    const row = Math.max(0, Math.min(CELLS - 1.001, ((y - minY) / (maxY - minY)) * CELLS - 0.5));
    const [left, bottom] = [Math.floor(column), Math.floor(row)];
    const [u, v] = [column - left, row - bottom];
    const cell = (x: number, y: number) => this.cells[y * CELLS + x];
    return (cell(left, bottom) * (1 - u) + cell(left + 1, bottom) * u) * (1 - v) + (cell(left, bottom + 1) * (1 - u) + cell(left + 1, bottom + 1) * u) * v;
  }
}
