/*
 * Elite Insights has a picture of each arena from above, with a transparent background and known coordinates.
 * This finds out where the ground is and what its outline looks like.
 */
import { iconUrl, type EncounterInfo } from "../../data/index.ts";

export type Rect = [minX: number, minY: number, maxX: number, maxY: number];
export type Outline = [number, number][];

const MASK_SIZE = 220;
const SOLID = 128;
/** Smaller parts are only symbols in the picture. */
const MIN_PART = 0.012;
const ROUND_TOLERANCE = 0.035;
const SIDE_POINTS = 12;

export interface Blueprint {
  image?: CanvasImageSource;
  rect: Rect;
  /** Whether there is ground at a place in the game */
  isGround(x: number, y: number): boolean;
  /** Counterclockwise around the ground, with holes in the other direction */
  outlines: Outline[];
  /** If the largest part is round */
  circle?: { x: number; y: number; radius: number };
  /** Whether each part has its own height, no matter how large it is */
  hasIslands?: boolean;
}

function loadImage(url: string): Promise<HTMLImageElement | undefined> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.referrerPolicy = "no-referrer";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = url;
  });
}

class Mask {
  constructor(
    readonly columns: number,
    readonly rows: number,
    private readonly cells: Uint8Array,
  ) {}

  /** Darker parts than the brightness are no ground. */
  static fromImage(image: HTMLImageElement, brightness: number): Mask {
    const scale = MASK_SIZE / Math.max(image.naturalWidth, image.naturalHeight);
    const columns = Math.max(2, Math.round(image.naturalWidth * scale));
    const rows = Math.max(2, Math.round(image.naturalHeight * scale));
    const context = new OffscreenCanvas(columns, rows).getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, columns, rows);
    const { data } = context.getImageData(0, 0, columns, rows);
    const isGround = (start: number) => data[start + 3] >= SOLID && Math.max(data[start], data[start + 1], data[start + 2]) >= brightness;
    return new Mask(columns, rows, Uint8Array.from({ length: columns * rows }, (_, index) => (isGround(index * 4) ? 1 : 0)));
  }

  has(column: number, row: number): boolean {
    return column >= 0 && row >= 0 && column < this.columns && row < this.rows && this.cells[row * this.columns + column] === 1;
  }

  /** Removes the parts that are too small, except for those that are used. */
  removeSymbols(used: [number, number][]): void {
    const labels = new Int32Array(this.cells.length).fill(-1);
    const sizes: number[] = [];
    for (let start = 0; start < this.cells.length; start++) {
      if (this.cells[start] === 0 || labels[start] >= 0) continue;
      const label = sizes.push(0) - 1;
      const open = [start];
      labels[start] = label;
      while (open.length > 0) {
        const cell = open.pop()!;
        sizes[label]++;
        const [column, row] = [cell % this.columns, Math.floor(cell / this.columns)];
        for (const [x, y] of [[column - 1, row], [column + 1, row], [column, row - 1], [column, row + 1]]) {
          const next = y * this.columns + x;
          if (!this.has(x, y) || labels[next] >= 0) continue;
          labels[next] = label;
          open.push(next);
        }
      }
    }
    const usedLabels = new Set(used.map(([column, row]) => (this.has(column, row) ? labels[row * this.columns + column] : -1)));
    const minSize = MIN_PART * sizes.reduce((sum, size) => sum + size, 0);
    labels.forEach((label, index) => {
      if (label >= 0 && sizes[label] < minSize && !usedLabels.has(label)) this.cells[index] = 0;
    });
  }

  /** Follows the edges between cells with and without ground. */
  outlines(): Outline[] {
    const edges = new Map<string, [number, number][]>();
    const addEdge = (fromX: number, fromY: number, toX: number, toY: number) => {
      const key = `${fromX},${fromY}`;
      edges.set(key, [...(edges.get(key) ?? []), [toX, toY]]);
    };
    for (let row = 0; row < this.rows; row++) {
      for (let column = 0; column < this.columns; column++) {
        if (!this.has(column, row)) continue;
        if (!this.has(column, row - 1)) addEdge(column + 1, row, column, row);
        if (!this.has(column - 1, row)) addEdge(column, row, column, row + 1);
        if (!this.has(column, row + 1)) addEdge(column, row + 1, column + 1, row + 1);
        if (!this.has(column + 1, row)) addEdge(column + 1, row + 1, column + 1, row);
      }
    }
    const outlines: Outline[] = [];
    while (edges.size > 0) {
      const [start] = edges.keys();
      const outline: Outline = [];
      let key = start;
      while (edges.has(key)) {
        const next = edges.get(key)!;
        const [x, y] = next.pop()!;
        if (next.length === 0) edges.delete(key);
        outline.push([x, y]);
        key = `${x},${y}`;
      }
      outlines.push(outline);
    }
    return outlines.filter((outline) => outline.length > 12);
  }
}

/** Rounds off the steps of the cells. */
function smoothOutline(outline: Outline, passes: number): Outline {
  let points = outline;
  for (let pass = 0; pass < passes; pass++) {
    points = points.map(([x, y], index) => {
      const [previousX, previousY] = points.at(index - 1)!;
      const [nextX, nextY] = points[(index + 1) % points.length];
      return [(previousX + 2 * x + nextX) / 4, (previousY + 2 * y + nextY) / 4];
    });
  }
  return points.filter((_, index) => index % 2 === 0);
}

/** Negative for holes */
export function areaOf(outline: Outline): number {
  return outline.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = outline[(index + 1) % outline.length];
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);
}

/** Points along an outline with the direction that leads away from the ground */
export function walkOutline(outline: Outline): { x: number; y: number; outX: number; outY: number; distance: number }[] {
  let distance = 0;
  return [...outline, outline[0]].map(([x, y], index) => {
    /* the direction over a few points, so that small corners do not fold the wall */
    const [previousX, previousY] = outline.at((index % outline.length) - 3)!;
    const [nextX, nextY] = outline[(index + 3) % outline.length];
    const length = Math.hypot(nextX - previousX, nextY - previousY) || 1;
    if (index > 0) distance += Math.hypot(x - outline[index - 1][0], y - outline[index - 1][1]);
    return { x, y, outX: (nextY - previousY) / length, outY: -(nextX - previousX) / length, distance };
  });
}

function findCircle(outline: Outline): Blueprint["circle"] {
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  const radii = outline.map((point) => Math.hypot(point[0] - x, point[1] - y));
  const radius = radii.reduce((sum, value) => sum + value, 0) / radii.length;
  const isRound = radii.every((value) => Math.abs(value - radius) < radius * ROUND_TOLERANCE * 2) && Math.abs(Math.abs(areaOf(outline)) / (Math.PI * radius * radius) - 1) < ROUND_TOLERANCE;
  return isRound ? { x, y, radius } : undefined;
}

function contains(outline: Outline, x: number, y: number): boolean {
  let isInside = false;
  outline.forEach(([fromX, fromY], index) => {
    const [toX, toY] = outline[(index + 1) % outline.length];
    if (fromY > y !== toY > y && x < ((toX - fromX) * (y - fromY)) / (toY - fromY) + fromX) isInside = !isInside;
  });
  return isInside;
}

/** Only one part of an arena */
export function outlineBlueprint(outline: Outline, image?: CanvasImageSource): Blueprint {
  const [xs, ys] = [outline.map(([x]) => x), outline.map(([, y]) => y)];
  return { image, rect: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], isGround: (x, y) => contains(outline, x, y), outlines: [outline] };
}

/** From a few corners. The straight sides get more points, as the walls below them need those. */
export function polygonBlueprint(corners: Outline, image?: CanvasImageSource): Blueprint {
  const outline = corners.flatMap(([fromX, fromY], index) => {
    const [toX, toY] = corners[(index + 1) % corners.length];
    return Array.from({ length: SIDE_POINTS }, (_, step): [number, number] => [fromX + ((toX - fromX) * step) / SIDE_POINTS, fromY + ((toY - fromY) * step) / SIDE_POINTS]);
  });
  return outlineBlueprint(outline, image);
}

/** The part of the picture that shows these coordinates */
export function cutOut({ image, rect }: Blueprint, [minX, minY, maxX, maxY]: Rect): CanvasImageSource | undefined {
  if (!image || !(image instanceof HTMLImageElement)) return undefined;
  const [scaleX, scaleY] = [image.naturalWidth / (rect[2] - rect[0]), image.naturalHeight / (rect[3] - rect[1])];
  const canvas = new OffscreenCanvas((maxX - minX) * scaleX, (maxY - minY) * scaleY);
  canvas.getContext("2d")!.drawImage(image, (rect[0] - minX) * scaleX, (maxY - rect[3]) * scaleY);
  return canvas;
}

/** For arenas without a picture, or where it shows more than the platform */
export function roundBlueprint(x: number, y: number, radius: number, image?: CanvasImageSource): Blueprint {
  const outline: Outline = Array.from({ length: 96 }, (_, index) => {
    const angle = (index / 96) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  });
  return {
    image,
    rect: [x - radius, y - radius, x + radius, y + radius],
    isGround: (pointX, pointY) => Math.hypot(pointX - x, pointY - y) <= radius,
    outlines: [outline],
    circle: { x, y, radius },
  };
}

/** Several platforms next to each other */
export function combineBlueprints(parts: Blueprint[], image?: CanvasImageSource): Blueprint {
  const rects = parts.map((part) => part.rect);
  return {
    image,
    rect: [Math.min(...rects.map((rect) => rect[0])), Math.min(...rects.map((rect) => rect[1])), Math.max(...rects.map((rect) => rect[2])), Math.max(...rects.map((rect) => rect[3]))],
    isGround: (x, y) => parts.some((part) => part.isGround(x, y)),
    outlines: parts.flatMap((part) => part.outlines),
    hasIslands: true,
  };
}

/** The brightness is that of the ground in pictures that also show what is around it. */
export async function loadBlueprint(arena: NonNullable<EncounterInfo["arena"]>, positions: [number, number][], brightness = 0): Promise<Blueprint | undefined> {
  const image = await loadImage(iconUrl(arena.image));
  if (!image) return undefined;
  const [minX, minY, maxX, maxY] = arena.rect;
  const mask = Mask.fromImage(image, brightness);
  const cellWidth = (maxX - minX) / mask.columns;
  const cellHeight = (maxY - minY) / mask.rows;
  const toCell = (x: number, y: number): [number, number] => [Math.floor((x - minX) / cellWidth), Math.floor((maxY - y) / cellHeight)];
  mask.removeSymbols(positions.map(([x, y]) => toCell(x, y)));

  const outlines = mask
    .outlines()
    .map((outline) => smoothOutline(outline, 4).map(([column, row]): [number, number] => [minX + column * cellWidth, maxY - row * cellHeight]))
    .sort((a, b) => Math.abs(areaOf(b)) - Math.abs(areaOf(a)));
  return {
    image,
    rect: arena.rect,
    isGround: (x, y) => mask.has(...toCell(x, y)),
    outlines,
    circle: outlines[0] && findCircle(outlines[0]),
  };
}
