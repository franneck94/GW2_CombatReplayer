/* The floors of the djinn: blue tiles like stars and crosses, with white ribbons that are woven into each other */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
import { createRandom } from "./random.ts";

type Context = OffscreenCanvasRenderingContext2D;
type Point = [x: number, y: number];
type Tint = [hue: number, saturation: number, lightness: number];

/** A line through the floor. A part of it from 0 to 1 gives a place and the direction to its side. */
interface Way {
  length: number;
  at(part: number): [x: number, y: number, sideX: number, sideY: number];
}

const STAR: Tint = [216, 40, 31];
const CROSS: Tint = [213, 38, 25];
const WHITE: Tint = [8, 15, 63];
const BLUE: Tint = [219, 44, 25];
const STONE: Tint = [22, 16, 30];
const TEAL: Tint = [186, 36, 34];
const VIOLET: Tint = [254, 24, 38];
const LILAC: Tint = [240, 22, 47];
const GOLD: Tint = [32, 62, 40];
const RUST: Tint = [14, 60, 28];
const CHECKERS: Tint[] = [[222, 46, 20], [196, 36, 27], [226, 36, 33], [250, 20, 30]];
const JOINT = "#0c1122";
/** Of the joints in the bump map */
const DEEP = "#303030";
/** A star of two squares: its inner corners compared with the outer ones */
const NOTCH = 0.765;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

const around = (x: number, y: number, radius: number, from = 0, to = Math.PI * 2): Way => ({
  length: Math.abs(to - from) * radius,
  at(part) {
    const angle = from + (to - from) * part;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, Math.cos(angle), Math.sin(angle)];
  },
});

const straight = ([x, y]: Point, [endX, endY]: Point): Way => {
  const length = Math.hypot(endX - x, endY - y);
  return { length, at: (part) => [x + (endX - x) * part, y + (endY - y) * part, (endY - y) / length, (x - endX) / length] };
};

/** Out to a round end and back. The points are given in a direction from the middle and to its side. */
const loop = (x: number, y: number, angle: number, start: number, end: number, radius: number): Way => {
  const spot = (ahead: number, side: number): Point => [x + Math.cos(angle) * ahead - Math.sin(angle) * side, y + Math.sin(angle) * ahead + Math.cos(angle) * side];
  const ways = [straight(spot(start, -radius), spot(end, -radius)), around(...spot(end, 0), radius, angle - Math.PI / 2, angle + Math.PI / 2), straight(spot(end, radius), spot(start, radius))];
  const length = ways.reduce((sum, way) => sum + way.length, 0);
  return {
    length,
    at(part) {
      let rest = Math.min(1, part) * length;
      const way = ways.find((entry) => rest <= entry.length || ((rest -= entry.length), false)) ?? ways[2];
      return way.at(Math.min(1, rest / way.length));
    },
  };
};

class Weaver {
  constructor(
    private readonly color: Context,
    private readonly bump: Context,
    private readonly random: () => number,
  ) {}

  private paint(points: Point[], color: string, bump: string): void {
    for (const [context, style] of [[this.color, color], [this.bump, bump]] as const) {
      context.fillStyle = style;
      context.beginPath();
      for (const point of points) context.lineTo(...point);
      context.closePath();
      context.fill();
    }
  }

  private stone(points: Point[], [hue, saturation, lightness]: Tint): void {
    const shade = this.random();
    this.paint(points, `hsl(${hue + (this.random() - 0.5) * 10} ${saturation * (0.75 + this.random() * 0.5)}% ${lightness * (0.84 + shade * 0.32)}%)`, `hsl(0 0% ${58 + shade * 30}%)`);
  }

  /** The stars touch each other with their tips, and the crosses fill the gaps. The size is that of a star. */
  stars(size: number, left: number, top: number, right: number, bottom: number): void {
    const gap = Math.max(0.8, size * 0.028);
    const outline = (x: number, y: number, radius: number) => Array.from({ length: 16 }, (_, index): Point => {
      const [angle, own] = [(index * Math.PI) / 8, index % 2 === 0 ? radius : radius * NOTCH];
      return [x + Math.cos(angle) * own, y + Math.sin(angle) * own];
    });
    const [columns, rows] = [Math.ceil((right - left) / size) + 1, Math.ceil((bottom - top) / size) + 1];
    for (let row = -1; row < rows; row++) {
      for (let column = -1; column < columns; column++) {
        const [x, y] = [left + column * size, top + row * size];
        this.stone([[x, y], [x + size, y], [x + size, y + size], [x, y + size]], CROSS);
      }
    }
    for (let row = -1; row <= rows; row++) {
      for (let column = -1; column <= columns; column++) {
        const [x, y] = [left + column * size, top + row * size];
        this.paint(outline(x, y, size / 2 + gap), JOINT, DEEP);
        this.stone(outline(x, y, size / 2 - gap), STAR);
        /* a thin bright line inside */
        this.color.strokeStyle = "rgba(190, 205, 235, 0.17)";
        this.color.lineWidth = gap * 0.9;
        this.color.beginPath();
        for (const point of outline(x, y, size * 0.4)) this.color.lineTo(...point);
        this.color.closePath();
        this.color.stroke();
      }
    }
  }

  /** Between the sides of a way */
  private quad(way: Way, from: number, to: number, inner: number, outer: number): Point[] {
    const [start, end] = [way.at(from), way.at(to)];
    const spot = ([x, y, sideX, sideY]: typeof start, side: number): Point => [x + sideX * side, y + sideY * side];
    return [spot(start, inner), spot(start, outer), spot(end, outer), spot(end, inner)];
  }

  /** Lanes of white blocks with blue ones between them */
  ribbon(way: Way, width: number, lanes = 2): void {
    const steps = Math.max(1, Math.round(way.length / (width * 0.9)));
    for (let step = 0; step < steps; step++) this.paint(this.quad(way, step / steps, Math.min(1, (step + 1.05) / steps), -width * 0.55, width * 0.55), JOINT, DEEP);
    const [white, blue] = [0.6 / lanes, lanes > 1 ? 0.4 / (lanes - 1) : 0];
    const gap = Math.max(0.5, width * 0.022);
    let side = -width / 2;
    for (let strip = 0; strip < lanes * 2 - 1; strip++) {
      const isWhite = strip % 2 === 0;
      const size = width * (isWhite ? white : blue);
      for (let step = 0; step < steps; step++) {
        const shift = gap / way.length;
        this.stone(this.quad(way, step / steps + shift, (step + 1) / steps - shift, side + gap, side + size - gap), isWhite ? WHITE : BLUE);
      }
      side += size;
    }
  }

  /** Where the white lines of a ribbon change their sides */
  knot(way: Way, part: number, width: number): void {
    const [x, y, sideX, sideY] = way.at(part);
    const spot = (ahead: number, side: number): Point => [x + (-sideY * ahead + sideX * side) * width, y + (sideX * ahead + sideY * side) * width];
    this.paint([spot(-0.85, -0.55), spot(-0.85, 0.55), spot(0.85, 0.55), spot(0.85, -0.55)], JOINT, DEEP);
    for (const [ahead, side] of [[-0.62, 0], [0.62, 0], [0, -0.38], [0, 0.38]]) this.stone([spot(ahead - 0.2, side), spot(ahead, side - 0.12), spot(ahead + 0.2, side), spot(ahead, side + 0.12)], TEAL);
    for (const turn of [1, -1]) {
      const bar = (size: number): Point[] => [spot(-0.86, turn * (-0.35 - size)), spot(-0.86, turn * (-0.35 + size)), spot(0.86, turn * (0.35 + size)), spot(0.86, turn * (0.35 - size))];
      this.paint(bar(0.2), JOINT, DEEP);
      this.stone(bar(0.14), WHITE);
    }
  }

  ring(x: number, y: number, inner: number, outer: number, count: number, tints: Tint[], turn = 0): void {
    for (const [context, style] of [[this.color, JOINT], [this.bump, DEEP]] as const) {
      context.fillStyle = style;
      context.beginPath();
      context.arc(x, y, outer, 0, Math.PI * 2);
      context.arc(x, y, inner, Math.PI * 2, 0, true);
      context.fill();
    }
    const gap = Math.max(0.6, (outer - inner) * 0.035);
    for (let index = 0; index < count; index++) {
      const arc = (radius: number) => [0, 0.5, 1].map((part): Point => {
        const room = gap / radius;
        const angle = turn + (index / count) * Math.PI * 2 + room + ((Math.PI * 2) / count - room * 2) * part;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      });
      this.stone([...arc(Math.max(inner + gap, gap * 3)), ...arc(outer - gap).reverse()], tints[Math.floor(this.random() * tints.length)]);
    }
  }

  /** A white star in a dark field with something green in the middle */
  inlay(x: number, y: number, angle: number, size: number): void {
    const star = (radius: number, notch: number, corners = 4) => Array.from({ length: corners * 2 }, (_, index): Point => {
      const [own, reach] = [angle + (index * Math.PI) / corners, index % 2 === 0 ? radius : radius * notch];
      return [x + Math.cos(own) * reach, y + Math.sin(own) * reach];
    });
    this.paint(star(size * 1.12, 0.74), JOINT, DEEP);
    this.stone(star(size, 0.72), WHITE);
    this.paint(star(size * 0.68, 0.7), JOINT, DEEP);
    this.stone(star(size * 0.56, 0.6), TEAL);
  }

  /** A square tile with a star in it */
  cell(left: number, top: number, size: number, isBlue: boolean): void {
    const [x, y, gap] = [left + size / 2, top + size / 2, size * 0.02];
    const square = (inset: number): Point[] => [[left + inset, top + inset], [left + size - inset, top + inset], [left + size - inset, top + size - inset], [left + inset, top + size - inset]];
    const star = (radius: number, notch: number): Point[] => Array.from({ length: 16 }, (_, index) => {
      const [angle, own] = [(index * Math.PI) / 8, index % 2 === 0 ? radius : radius * notch];
      return [x + Math.cos(angle) * own, y + Math.sin(angle) * own];
    });
    this.paint(square(0), JOINT, DEEP);
    this.stone(square(gap), isBlue ? WHITE : RUST);
    this.stone(square(gap * 3), isBlue ? STAR : GOLD);
    this.stone(star(size * 0.4, NOTCH), isBlue ? WHITE : RUST);
    this.stone(star(size * 0.34, NOTCH), isBlue ? TEAL : GOLD);
    this.stone(star(size * 0.24, 0.45), isBlue ? WHITE : RUST);
  }

  /** Paints only inside of a way */
  within(way: Way, paint: () => void): void {
    const contexts = [this.color, this.bump];
    for (const context of contexts) {
      context.save();
      context.beginPath();
      for (let step = 0; step <= 40; step++) context.lineTo(...(way.at(step / 40).slice(0, 2) as Point));
      context.closePath();
      context.clip();
    }
    paint();
    for (const context of contexts) context.restore();
  }
}

/** Where Qadim the Peerless is: a rosette, three places for the pylons with rays to the edge, and three round fields */
export function paintPeerless(color: Context, bump: Context, random: () => number, x: number, y: number, radius: number): void {
  const weaver = new Weaver(color, bump, random);
  const at = (degrees: number, distance: number): Point => [x + Math.cos(radians(degrees)) * distance * radius, y + Math.sin(radians(degrees)) * distance * radius];
  const [pads, fields] = [[-90, 30, 150], [90, 210, 330]];
  const width = 0.032 * radius;
  weaver.stars(0.046 * radius, x - radius, y - radius, x + radius, y + radius);
  weaver.ring(x, y, 0.966 * radius, 1.01 * radius, 130, [BLUE]);
  weaver.ribbon(around(x, y, 0.954 * radius), 0.024 * radius);

  for (const degrees of pads) {
    const [padX, padY] = at(degrees, 0.58);
    for (const turn of [-65, -39, -13, 13, 39, 65]) {
      const angle = radians(degrees + turn);
      /* from the pad to the ring at the edge */
      const ahead = Math.cos(radians(turn)) * 0.58;
      const reach = Math.sqrt(ahead ** 2 + 0.942 ** 2 - 0.58 ** 2) - ahead;
      const way = straight([padX + Math.cos(angle) * 0.075 * radius, padY + Math.sin(angle) * 0.075 * radius], [padX + Math.cos(angle) * reach * radius, padY + Math.sin(angle) * reach * radius]);
      weaver.ribbon(way, width * 1.1, 3);
      for (const part of [0.4, 0.93]) weaver.knot(way, part, width * 1.1);
    }
  }

  const circle = around(x, y, 0.58 * radius);
  weaver.ribbon(circle, width);
  for (const degrees of [...pads, ...fields]) for (const side of [-17, 17]) weaver.knot(circle, (((degrees + side) / 360) % 1 + 1) % 1, width);
  for (const degrees of fields) {
    const [fieldX, fieldY] = at(degrees, 0.58);
    weaver.ring(fieldX, fieldY, 0.165 * radius, 0.21 * radius, 44, [BLUE, CROSS]);
    weaver.ring(fieldX, fieldY, 0.122 * radius, 0.165 * radius, 34, [BLUE, CROSS]);
    weaver.ribbon(around(fieldX, fieldY, 0.11 * radius), width * 0.8);
  }
  for (const degrees of [...pads, ...fields]) {
    const way = straight(at(degrees, 0.33), at(degrees, pads.includes(degrees) ? 0.51 : 0.38));
    weaver.ribbon(way, width);
    if (pads.includes(degrees)) weaver.knot(way, 0.5, width);
  }
  for (const degrees of pads) {
    const [padX, padY] = at(degrees, 0.58);
    weaver.ring(padX, padY, 0, 0.03 * radius, 6, [STONE]);
    weaver.ring(padX, padY, 0.03 * radius, 0.056 * radius, 16, [STONE]);
    weaver.ribbon(around(padX, padY, 0.067 * radius), 0.021 * radius);
  }

  /* the rosette, from the outside to the middle */
  weaver.ribbon(around(x, y, 0.32 * radius), width);
  weaver.ring(x, y, 0.28 * radius, 0.303 * radius, 84, [BLUE, VIOLET, STAR]);
  weaver.ring(x, y, 0.256 * radius, 0.28 * radius, 76, [VIOLET, LILAC, BLUE]);
  for (let index = 0; index < 18; index++) weaver.inlay(...at(index * 20 + 10, 0.28), radians(index * 20 + 10), 0.022 * radius);
  weaver.ribbon(around(x, y, 0.24 * radius), width);
  weaver.ring(x, y, 0.183 * radius, 0.224 * radius, 48, [BLUE, STAR, TEAL]);
  weaver.ring(x, y, 0.142 * radius, 0.183 * radius, 40, [LILAC, VIOLET, STAR]);
  for (const degrees of [...pads, ...fields]) weaver.ribbon(straight(at(degrees, 0.142), at(degrees, 0.226)), width * 0.85);
  weaver.ribbon(around(x, y, 0.13 * radius), 0.022 * radius);
  weaver.ring(x, y, 0.078 * radius, 0.118 * radius, 30, [LILAC, TEAL, STAR]);
  for (let index = 0; index < 12; index++) weaver.inlay(...at(index * 30, 0.098), radians(index * 30), 0.014 * radius);
  weaver.ribbon(around(x, y, 0.069 * radius), 0.016 * radius);
  weaver.ring(x, y, 0.028 * radius, 0.06 * radius, 14, [VIOLET, LILAC]);
  weaver.ring(x, y, 0, 0.028 * radius, 6, [LILAC]);
}

/** Where Cardinal Sabir is: a flower with eight petals over a ring of checkers. The size goes from the middle to an edge. */
export function paintFlower(color: Context, bump: Context, random: () => number, x: number, y: number, half: number): void {
  const weaver = new Weaver(color, bump, random);
  const stars = () => weaver.stars(0.144 * half, x - half, y - half, x + half, y + half);
  const width = 0.085 * half;
  stars();
  /* a row of white stars along the edges */
  const count = 17;
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    const spot = (along: number, away: number): Point => [x + (Math.cos(angle) * away - Math.sin(angle) * along) * half, y + (Math.sin(angle) * away + Math.cos(angle) * along) * half];
    for (const away of [0.87, 0.985]) weaver.ribbon(straight(spot(-away, away), spot(away, away)), 0.022 * half, 1);
    for (let index = 0; index < count; index++) weaver.inlay(...spot((((index + 0.5) / count) * 2 - 1) * 0.985, 0.928), angle, 0.054 * half);
  }
  for (const degrees of [45, 135, 225, 315]) {
    const way = loop(x, y, radians(degrees), 0.62 * half, 0.86 * half, 0.17 * half);
    weaver.ribbon(way, width);
    for (const part of [0.2, 0.8]) weaver.knot(way, part, width);
  }
  for (const [index, count] of [30, 38, 46, 54, 62, 70, 76].entries()) weaver.ring(x, y, (0.31 + index * 0.057) * half, (0.367 + index * 0.057) * half, count, CHECKERS, index * 0.04);
  weaver.ribbon(around(x, y, 0.72 * half), 0.02 * half, 1);
  weaver.ribbon(around(x, y, 0.6 * half), 0.024 * half, 1);
  /* the straight petals cross each other in the middle */
  for (const degrees of [0, 90, 180, 270]) {
    const way = loop(x, y, radians(degrees), 0, 0.6 * half, 0.19 * half);
    weaver.within(way, stars);
  }
  for (const degrees of [0, 90, 180, 270]) {
    const way = loop(x, y, radians(degrees), 0.28 * half, 0.6 * half, 0.19 * half);
    weaver.ribbon(way, width, 3);
    for (const part of [0.24, 0.76]) weaver.knot(way, part, width);
  }
  weaver.ring(x, y, 0.13 * half, 0.32 * half, 24, [BLUE, STAR]);
  weaver.ribbon(around(x, y, 0.3 * half), 0.035 * half, 1);
  weaver.ribbon(around(x, y, 0.205 * half), width * 0.8);
  weaver.ring(x, y, 0.07 * half, 0.15 * half, 16, [TEAL, LILAC, STAR]);
  weaver.ring(x, y, 0, 0.07 * half, 8, [LILAC, VIOLET]);
}

/** A part of such a floor that broke off */
export function paintFragment(color: Context, bump: Context, random: () => number, width: number, height: number, size: number): void {
  const weaver = new Weaver(color, bump, random);
  weaver.stars(size, 0, 0, width, height);
  const reach = Math.max(width, height);
  for (const [x, y, radius] of [[width * 0.1, height * 0.2, reach * 0.62], [width * 1.1, height * 0.9, reach * 0.55]]) weaver.ribbon(around(x, y, radius), size * 0.55);
}

const CELLS = 4;
const CELL = 128;

/** Square tiles with stars, most of them golden and some blue, or the blue stars of the large floors. It can be repeated. */
export function createMosaicTexture(isGolden = true): Texture {
  const [color, bump] = [0, 1].map(() => new OffscreenCanvas(CELLS * CELL, CELLS * CELL).getContext("2d")!);
  const weaver = new Weaver(color, bump, createRandom(83));
  if (isGolden) for (let row = 0; row < CELLS; row++) for (let column = 0; column < CELLS; column++) weaver.cell(column * CELL, row * CELL, CELL, (column + row * 2) % 4 === 0);
  else weaver.stars(CELL / 2, 0, 0, CELLS * CELL, CELLS * CELL);
  const texture = new CanvasTexture(color.canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
