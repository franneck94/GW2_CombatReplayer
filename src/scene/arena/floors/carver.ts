/*
 * The tools for painting a floor like a mason: stone with cracks, carved lines, raised bands, and patches of what grows or lies on it.
 * All places are in meters from the middle of the pattern, x to the east and y to the south.
 */
import { createCloudNoise } from "../random.ts";

export type Context = OffscreenCanvasRenderingContext2D;
export type Point = [x: number, y: number];
/** Adds its lines to a path that has just begun */
export type Path = (context: Context) => void;

/** The two pictures of a floor, with the place of its middle in them. The unit is a meter in pixels. */
export interface Ground {
  color: Context;
  bump: Context;
  /** What shines, on black. Without it nothing does. */
  glow?: Context;
  random: () => number;
  x: number;
  y: number;
  unit: number;
  /** In meters */
  radius: number;
}

export interface Patches {
  /** From dark to light */
  colors: [string, string];
  /** How much of the floor they cover, from 0 to 1. It can depend on the place. */
  amount: number | ((x: number, y: number) => number);
  /** In meters */
  size: number;
  /** Of their edges, from 0 to 1. Usually they are sharp. */
  soft?: number;
  /** From 0 to 1 */
  strength?: number;
  /** Their gray in the bump map. Without it the ground keeps its shape. */
  height?: number;
  /** The size of the spots in them in meters */
  grain?: number;
  /** How much of their color shines, from 0 to 1 */
  shine?: number;
}

export interface Cracks {
  count: number;
  length: [from: number, to: number];
  width: number;
  color?: string;
  /** Their direction in radians, and how much they differ from it. Usually they go everywhere. */
  angle?: number;
  spread?: number;
  /** How far away from the middle they start */
  reach?: number;
}

const NOISE = 512;
const CELLS = 8;
const RANKS = 1024;
/** Of the picture with the patches */
const MAX_PATCHES = 1024;

const DARK = "#1c1d17";
const LIGHT = "rgba(255, 250, 228, 0.3)";

let noise: { values: Float32Array; ranks: Float32Array } | undefined;

function mixed(values: Float32Array, x: number, y: number): number {
  const at = (column: number, row: number) => values[(Math.floor(row) & (NOISE - 1)) * NOISE + (Math.floor(column) & (NOISE - 1))];
  /* two of them in different directions, so that nobody sees that they repeat */
  return at(x, y) * 0.6 + at(x * 0.47 - y * 0.38 + 71, x * 0.38 + y * 0.47 + 29) * 0.4;
}

function getNoise(): NonNullable<typeof noise> {
  if (noise) return noise;
  const cloud = createCloudNoise(41, CELLS, 6);
  const values = Float32Array.from({ length: NOISE * NOISE }, (_, index) => cloud((index % NOISE) / NOISE, Math.floor(index / NOISE) / NOISE));
  const counts = new Float32Array(RANKS + 1);
  for (let index = 0; index < 40000; index++) counts[Math.floor(mixed(values, (index * 7.31) % 3001, (index * 13.7) % 2903) * RANKS)]++;
  let sum = 0;
  const ranks = counts.map((count) => (sum += count) / 40000);
  noise = { values, ranks };
  return noise;
}

/** Noise in which all values from 0 to 1 are equally frequent. The place is in cells. */
function rankAt({ values, ranks }: NonNullable<typeof noise>, x: number, y: number): number {
  return ranks[Math.floor(mixed(values, (x * NOISE) / CELLS, (y * NOISE) / CELLS) * RANKS)];
}

/** The same noise for painters, with cells as large as the unit */
export const noiseAt = (x: number, y: number) => rankAt(getNoise(), x, y);

const partsOf = (color: string) => [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));

/** A smooth line through some points */
export function curve(points: Point[], steps = 8): Point[] {
  return points.slice(0, -1).flatMap((from, index) => {
    const [before, to, after] = [points[index - 1] ?? from, points[index + 1], points[index + 2] ?? points[index + 1]];
    return Array.from({ length: index === points.length - 2 ? steps + 1 : steps }, (_, step): Point => {
      const t = step / steps;
      const at = (axis: 0 | 1) => 0.5 * (2 * from[axis] + (to[axis] - before[axis]) * t + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t ** 2 + (3 * (from[axis] - to[axis]) + after[axis] - before[axis]) * t ** 3);
      return [at(0), at(1)];
    });
  });
}

/** The outline of a blade along a line. The widths are those at its start, in the middle and at its end. */
export function blade(points: Point[], [start, middle, end]: [number, number, number]): Point[] {
  const line = curve(points);
  const side = (sign: number) => line.map(([x, y], index): Point => {
    const [from, to] = [line[Math.max(0, index - 1)], line[Math.min(line.length - 1, index + 1)]];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const part = index / (line.length - 1);
    const width = part < 0.5 ? start + (middle - start) * part * 2 : middle + (end - middle) * (part * 2 - 1);
    return [x - ((to[1] - from[1]) / length) * width * 0.5 * sign, y + ((to[0] - from[0]) / length) * width * 0.5 * sign];
  });
  return [...side(1), ...side(-1).reverse()];
}

export const lines = (points: Point[], isClosed = false): Path => (context) => {
  points.forEach((point, index) => context[index === 0 ? "moveTo" : "lineTo"](...point));
  if (isClosed) context.closePath();
};

export const circle = (radius: number, x = 0, y = 0): Path => (context) => {
  context.moveTo(x + radius, y);
  context.arc(x, y, radius, 0, Math.PI * 2);
};

export const arc = (radius: number, from: number, to: number, x = 0, y = 0): Path => (context) => {
  context.moveTo(x + Math.cos(from) * radius, y + Math.sin(from) * radius);
  context.arc(x, y, radius, from, to);
};

/** Between two circles. To fill it, use the rule for holes. */
export const band = (inner: number, outer: number): Path => (context) => {
  circle(outer)(context);
  circle(inner)(context);
};

/** The corners of a regular shape. The first one is at the angle. */
export const polygon = (corners: number, radius: number, angle = 0): Point[] =>
  Array.from({ length: corners }, (_, index) => {
    const own = angle + (index / corners) * Math.PI * 2;
    return [Math.cos(own) * radius, Math.sin(own) * radius];
  });

export const polar = (radius: number, angle: number): Point => [Math.cos(angle) * radius, Math.sin(angle) * radius];

export class Carver {
  readonly random: () => number;
  readonly radius: number;
  private readonly contexts: Context[];
  /** So that no two kinds of patches are at the same places */
  private seed = 0;

  constructor(private readonly ground: Ground) {
    const { x, y, unit } = ground;
    this.random = ground.random;
    this.radius = ground.radius;
    this.contexts = [ground.color, ground.bump, ...(ground.glow ? [ground.glow] : [])];
    for (const context of this.contexts) {
      context.setTransform(unit, 0, 0, unit, x, y);
      context.lineJoin = "round";
      context.lineCap = "butt";
    }
  }

  /** Has to be the last call. */
  finish(): void {
    for (const context of this.contexts) context.resetTransform();
  }

  /** The heights are grays of the bump map. A picture without a style stays as it is. */
  private draw(color: string | undefined, height: number | undefined, paint: (context: Context, style: string) => void): void {
    if (color) paint(this.ground.color, color);
    if (height !== undefined) paint(this.ground.bump, `rgb(${height} ${height} ${height})`);
  }

  /** The whole floor in one color */
  cover(color: string, height = 150): void {
    this.draw(color, height, (context, style) => {
      context.save();
      context.resetTransform();
      context.fillStyle = style;
      context.fillRect(0, 0, context.canvas.width, context.canvas.height);
      context.restore();
    });
  }

  fill(path: Path, color: string | undefined, height?: number): void {
    this.draw(color, height, (context, style) => {
      context.fillStyle = style;
      context.beginPath();
      path(context);
      context.fill("evenodd");
    });
  }

  line(path: Path, width: number, color: string | undefined, height?: number): void {
    this.draw(color, height, (context, style) => {
      context.strokeStyle = style;
      context.lineWidth = Math.max(width, 0.7 / this.ground.unit);
      context.beginPath();
      path(context);
      context.stroke();
    });
  }

  /** Light that comes out of a line. It gets weaker to both sides. */
  shine(path: Path, width: number, color: string, strength = 1): void {
    const { glow } = this.ground;
    if (!glow) return;
    glow.save();
    glow.strokeStyle = color;
    for (const [size, part] of [[2.6, 0.18], [1.7, 0.3], [1, 1]]) {
      glow.globalAlpha = strength * part;
      glow.lineWidth = width * size;
      glow.beginPath();
      path(glow);
      glow.stroke();
    }
    glow.restore();
  }

  /** Moves what is painted on the screen, as light always comes from the same side */
  private shifted(distance: number, paint: () => void): void {
    const [context] = this.contexts;
    const matrix = context.getTransform();
    const shift = distance * this.ground.unit;
    context.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e + shift, matrix.f + shift);
    paint();
    context.setTransform(matrix);
  }

  /** A carved line. Dirt is around it, and light falls on its lower side. */
  groove(path: Path, width: number, color = DARK, strength = 1): void {
    const [context] = this.contexts;
    context.globalAlpha = 0.2 * strength;
    this.line(path, width * 2.6, color);
    context.globalAlpha = strength;
    this.shifted(width * 0.55, () => this.line(path, width * 0.8, LIGHT));
    context.globalAlpha = 0.85 * strength;
    this.line(path, width, color);
    context.globalAlpha = 1;
    this.line(path, width * 1.2, undefined, 40);
  }

  /** The slopes of a worn relief: one of them catches a warm light and the other one a cold light. Both get weaker away from the line. */
  tinge(path: Path, width: number, [warm, cold]: [string, string], strength = 1): void {
    for (const [side, color] of [[1, warm], [-1, cold]] as const) {
      for (const [size, part] of [[1, 0.3], [0.62, 0.34], [0.3, 0.4]]) {
        this.faint(part * strength, () => this.shifted(width * 0.42 * side, () => this.line(path, width * size, color)));
      }
    }
    for (const [size, height] of [[1.3, 128], [0.8, 104], [0.35, 84]]) this.line(path, width * size, undefined, height);
  }

  /** A shape that is higher than the floor. The edge is as wide as it is high. */
  raise(path: Path, color: string, edge = 0.1, height = 225): void {
    this.shifted(edge, () => this.fill(path, "rgba(8, 9, 5, 0.7)"));
    this.shifted(-edge * 0.6, () => this.fill(path, LIGHT));
    this.fill(path, color, height);
  }

  /** The same for a line, like a frame between two fields */
  strip(path: Path, width: number, color: string, edge = 0.08, height = 220): void {
    this.shifted(edge, () => this.line(path, width * 1.06, "rgba(8, 9, 5, 0.6)"));
    this.shifted(-edge * 0.6, () => this.line(path, width, LIGHT));
    this.line(path, width, color, height);
  }

  /** Calls it once for each of some equal parts, with x leading outwards in the middle of the part */
  around(count: number, paint: (index: number) => void, angle = 0): void {
    for (let index = 0; index < count; index++) this.at(0, 0, angle + (index / count) * Math.PI * 2, () => paint(index));
  }

  /** Paints something at another place, turned and maybe mirrored */
  at(x: number, y: number, angle: number, paint: () => void, isMirrored = false): void {
    for (const context of this.contexts) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      if (isMirrored) context.scale(1, -1);
    }
    paint();
    for (const context of this.contexts) context.restore();
  }

  /** Everything in it is larger by this factor. */
  scaled(size: number, paint: () => void): void {
    for (const context of this.contexts) {
      context.save();
      context.scale(size, size);
    }
    paint();
    for (const context of this.contexts) context.restore();
  }

  /** Only inside of a path */
  within(path: Path, paint: () => void): void {
    for (const context of this.contexts) {
      context.save();
      context.beginPath();
      path(context);
      context.clip("evenodd");
    }
    paint();
    for (const context of this.contexts) context.restore();
  }

  /** Only as strong as given, like thin paint */
  faint(strength: number, paint: () => void): void {
    const [context] = this.contexts;
    const before = context.globalAlpha;
    context.globalAlpha = strength;
    paint();
    context.globalAlpha = before;
  }

  /** What grows or lies on the floor. It stays inside of the current path. */
  patches({ colors, amount, size, soft = 0.12, strength = 1, height, grain = 0.7, shine = 0 }: Patches): void {
    const { x: middleX, y: middleY, unit } = this.ground;
    const { width, height: rows } = this.contexts[0].canvas;
    const scale = Math.min(1, MAX_PATCHES / Math.max(width, rows));
    const [columns, lines] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(rows * scale))];
    const values = getNoise();
    const [dark, light] = colors.map(partsOf);
    const shift = ++this.seed * 3.7;
    const step = 1 / (unit * scale);
    const pictures = (height === undefined ? [0] : [0, 1]).map(() => new OffscreenCanvas(columns, lines).getContext("2d")!);
    const pixels = pictures.map((picture) => picture.createImageData(columns, lines));
    for (let row = 0; row < lines; row++) {
      for (let column = 0; column < columns; column++) {
        const [x, y] = [column * step - middleX / unit, row * step - middleY / unit];
        const own = typeof amount === "number" ? amount : amount(x, y);
        if (own <= 0) continue;
        /* small ones in the large ones, so that the edges are ragged */
        const rank = rankAt(values, x / size + shift, y / size - shift) * 0.74 + rankAt(values, (x / size) * 6.3 - shift, (y / size) * 6.3) * 0.26;
        const cover = Math.min(1, (rank - 0.95 + own * 0.9) / (soft * Math.min(1, own * 1.6)));
        if (cover <= 0) continue;
        const shade = rankAt(values, x / grain - shift, y / grain + shift);
        const start = (row * columns + column) * 4;
        for (let part = 0; part < 3; part++) pixels[0].data[start + part] = dark[part] + (light[part] - dark[part]) * shade;
        pixels[0].data[start + 3] = cover * strength * 255;
        if (height === undefined) continue;
        pixels[1].data.fill(Math.min(255, height * (0.75 + shade * 0.5)), start, start + 3);
        pixels[1].data[start + 3] = cover * strength * 255;
      }
    }
    pictures.forEach((picture, index) => picture.putImageData(pixels[index], 0, 0));
    const { color, bump, glow } = this.ground;
    for (const [picture, context, part] of [[pictures[0], color, 1], [pictures[1], bump, 1], [pictures[0], glow, shine]] as const) {
      if (!picture || !context || part === 0) continue;
      context.save();
      context.resetTransform();
      context.globalAlpha *= part;
      context.imageSmoothingQuality = "high";
      context.drawImage(picture.canvas, 0, 0, width, rows);
      context.restore();
    }
  }

  /** Every point has a color of its own from 0 to 1 and a height from 0 to 1. So many points are next to each other. */
  pixels(columns: number, paint: (x: number, y: number, column: number, row: number) => [red: number, green: number, blue: number, height: number]): void {
    const { x: middleX, y: middleY, unit } = this.ground;
    const { width, height } = this.contexts[0].canvas;
    const step = width / columns;
    const rows = Math.ceil(height / step);
    const pictures = [0, 1].map(() => new OffscreenCanvas(columns, rows).getContext("2d")!);
    const [colors, heights] = pictures.map((picture) => picture.createImageData(columns, rows));
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const [red, green, blue, up] = paint(((column + 0.5) * step - middleX) / unit, ((row + 0.5) * step - middleY) / unit, column, row);
        const start = (row * columns + column) * 4;
        colors.data.set([red * 255, green * 255, blue * 255, 255], start);
        heights.data.set([up * 255, up * 255, up * 255, 255], start);
      }
    }
    [colors, heights].forEach((data, index) => {
      pictures[index].putImageData(data, 0, 0);
      const context = this.contexts[index];
      context.save();
      context.resetTransform();
      context.imageSmoothingQuality = "high";
      context.drawImage(pictures[index].canvas, 0, 0, columns * step, rows * step);
      context.restore();
    });
  }

  /** Each one gets thinner to its end. */
  cracks({ count, length, width, color = DARK, angle = 0, spread = Math.PI * 2, reach = this.radius }: Cracks): void {
    const step = 0.3;
    for (let index = 0; index < count; index++) {
      const start = polar(Math.sqrt(this.random()) * reach, this.random() * Math.PI * 2);
      const steps = Math.round((length[0] + this.random() ** 2 * (length[1] - length[0])) / step);
      const strong = 0.25 + this.random() ** 1.5 * 0.75;
      let [[x, y], heading] = [start, angle + (this.random() - 0.5) * spread + (this.random() < 0.5 ? Math.PI : 0)];
      const points: Point[] = [[x, y]];
      for (let part = 0; part < steps; part++) {
        const bend = heading + (this.random() - 0.5) * 1.5;
        [x, y] = [x + Math.cos(bend) * step, y + Math.sin(bend) * step];
        heading += (this.random() - 0.5) * 0.25;
        points.push([x, y]);
      }
      for (const [until, own] of [[1, 0.45], [0.66, 0.75], [0.33, 1]]) {
        const path = lines(points.slice(0, Math.max(2, Math.ceil(points.length * until))));
        this.faint(strong * 0.55, () => this.line(path, width * own * strong * 1.6, color));
        if (own === 1) this.line(path, width * strong, undefined, 70);
      }
    }
  }

  /** Stones in rows along x inside of a rectangle around the middle, each one with a color of its own */
  rows({ width, depth, stone, row, tint, gap, shift = 0.5, height = 185 }: { width: number; depth: number; stone: [from: number, to: number]; row: number; tint: () => string; gap: number; shift?: number; height?: number }): void {
    for (let y = -depth / 2; y < depth / 2; y += row) {
      for (let x = -width / 2 - this.random() * stone[1] * shift; x < width / 2; ) {
        const length = stone[0] + this.random() * (stone[1] - stone[0]);
        const [left, round] = [x, Math.min(row, length) * 0.18];
        this.fill((context) => context.roundRect(left + gap / 2, y + gap / 2, length - gap, row - gap, round), tint(), height * (0.8 + this.random() * 0.35));
        x += length;
      }
    }
  }

  /** A color near to this one */
  tint(hue: number, saturation: number, lightness: number, spread = 0.3): string {
    return `hsl(${hue + (this.random() - 0.5) * 12} ${saturation * (0.75 + this.random() * 0.5)}% ${lightness * (1 - spread / 2 + this.random() * spread)}%)`;
  }
}
