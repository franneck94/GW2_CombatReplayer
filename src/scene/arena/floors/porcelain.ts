/*
 * The roofs of Kaineng Overlook: weathered blue-gray stone with a carved green field in the middle of rows of bricks.
 * The upper roof is one such panel. The lower one has a smaller one in each quarter, and two paths that cross in a circle.
 * The lookouts around them have plain pale slabs.
 */
import { Carver, circle, lines, type Ground, type Point } from "./carver.ts";

/** In radians, counterclockwise from the east in the game */
const TURN = (36.5 * Math.PI) / 180;
/** Half of the sides of the two roofs in meters, along and across */
const LOWER = [18.57, 22.71];
const PANEL = 12.12;
/** Of the panels on the lower roof, whose middles are so far away from its own */
const [PART, ALONG, ACROSS] = [2 / 3, 10, 13.9];
/** Half of the width of the paths, and where a dark band runs next to the one along the roof */
const [PATH, WIDE_PATH, BAND] = [1.43, 1.8, 5.3];
/** Half of the green field, and where the square tiles around it begin and end */
const [FIELD, TILES, ROWS] = [5.4, 6.45, 8.75];
const [JOINT, DARK, LINE] = ["#1b2433", "#1a2438", "#b9c6d2"];
const [DEEP_GREEN, FLOWER] = ["#07231f", "#1d6a58"];

type Tint = () => string;

const box = (width: number, depth: number): Point[] => [[-width, -depth], [width, -depth], [width, depth], [-width, depth]];
const closed = (width: number, depth: number) => lines(box(width, depth), true);

/** One stone between two corners */
function slab(carver: Carver, left: number, top: number, right: number, bottom: number, tint: Tint, gap = 0.07): void {
  carver.raise((context) => context.roundRect(left + gap / 2, top + gap / 2, right - left - gap, bottom - top - gap, 0.05), tint(), 0.035, 175 + carver.random() * 40);
}

/** A row of stones around a square, from its outer side inwards */
function paintRow(carver: Carver, outer: number, wide: number, length: number, tint: Tint): void {
  carver.around(4, () => {
    const count = Math.max(1, Math.round((outer * 2 - wide) / length));
    const step = (outer * 2 - wide) / count;
    for (let index = 0; index < count; index++) slab(carver, -outer + index * step, -outer, -outer + (index + 1) * step, -outer + wide, tint);
  });
}

/** Bricks that cross each other like a basket, inside of a long hexagon */
function paintWeave(carver: Carver, tint: Tint): void {
  const [width, depth, cell] = [1.45, 1.22, 0.93];
  const outline = lines([[-width - 0.75, 0], [-width, -depth], [width, -depth], [width + 0.75, 0], [width, depth], [-width, depth]], true);
  carver.fill(outline, JOINT, 60);
  carver.within(outline, () => carver.at(0, 0, Math.PI / 4, () => {
    for (let column = -3; column < 3; column++) for (let row = -3; row < 3; row++) {
      carver.at((column + 0.5) * cell, (row + 0.5) * cell, (column + row) % 2 ? Math.PI / 2 : 0, () => { for (const y of [-0.5, 0]) slab(carver, -cell / 2, y * cell, cell / 2, (y + 0.5) * cell, tint); });
    }
  }));
  carver.groove(outline, 0.06, JOINT);
}

/** A flower with two rows of petals */
function paintFlower(carver: Carver, radius: number, tint: Tint): void {
  for (const [size, turn] of [[1, 0], [0.62, 0.39]]) {
    carver.around(8, () => carver.raise((context) => context.ellipse(radius * size * 0.62, 0, radius * size * 0.38, radius * size * 0.2, 0, 0, Math.PI * 2), tint(), 0.03, 215), turn);
  }
  carver.raise(circle(radius * 0.16), tint(), 0.03, 225);
}

function paintField(carver: Carver): void {
  const { random } = carver;
  const green: Tint = () => carver.tint(166, 58, 19, 0.35);
  const bars = (left: number, top: number, right: number, bottom: number, count: number) => { for (let index = 0; index < count; index++) slab(carver, left + ((right - left) * index) / count, top, left + ((right - left) * (index + 1)) / count, bottom, green); };
  const framed = (x: number, y: number, width: number, depth: number) => carver.at(x, y, 0, () => {
    carver.raise(closed(width, depth), green(), 0.05, 195);
    carver.groove(closed(width - 0.18, depth - 0.18), 0.06, DEEP_GREEN);
  });
  carver.fill(closed(FIELD, FIELD), DEEP_GREEN, 70);
  carver.around(4, () => {
    framed(0, -4.3, 0.95, 0.95);
    for (const side of [-1, 1]) {
      bars(side * 1.6 - 0.55, -5.3, side * 1.6 + 0.55, -3.3, 3);
      carver.at(side * 2.8, -4.3, 0, () => carver.raise(lines([[-0.55, -0.6], [0, -1], [0.55, -0.6], [0.55, 0.6], [0, 1], [-0.55, 0.6]], true), green(), 0.05, 200));
    }
    carver.at(-4.35, -4.35, Math.PI / 4, () => { bars(-0.34, -1.3, 0.34, 1.3, 2); for (const side of [-1, 1]) bars(side * 0.72 - 0.3, -0.85, side * 0.72 + 0.3, 0.85, 1); });
    paintRow(carver, 3.25, 0.3, 1.9, green);
    bars(-1.2, -2.85, 1.2, -1.75, 5);
    framed(-2.3, -2.3, 0.52, 0.52);
    carver.groove(lines([[-2.7, -2.7], [-1.9, -1.9]]), 0.06, DEEP_GREEN);
    carver.groove(lines([[-2.7, -1.9], [-1.9, -2.7]]), 0.06, DEEP_GREEN);
  });
  carver.raise(closed(1.6, 1.6), green(), 0.05, 190);
  paintFlower(carver, 1.35, () => (random() < 0.4 ? FLOWER : green()));
}

/** The whole pattern in its size on the upper roof */
function paintPanel(carver: Carver, stone: Tint): void {
  carver.fill(closed(PANEL, PANEL), JOINT, 60);
  let outer = PANEL;
  for (const [wide, length] of [[0.87, 3], [1, 2.6], [0.5, 3.4], [0.5, 2.8], [0.5, 3.2]]) {
    paintRow(carver, outer, wide, length, stone);
    outer -= wide;
  }
  const count = 15;
  const size = (ROWS * 2) / count;
  for (let column = 0; column < count; column++) for (let row = 0; row < count; row++) {
    const [x, y] = [-ROWS + column * size, -ROWS + row * size];
    if (Math.max(Math.abs(x + size / 2), Math.abs(y + size / 2)) > TILES) slab(carver, x, y, x + size, y + size, stone);
  }
  paintRow(carver, TILES + 0.02, 0.6, 3.2, stone);
  paintRow(carver, FIELD + 0.45, 0.45, 5, stone);
  carver.around(4, () => {
    for (const side of [-1, 1]) carver.at(side * 3.7, -10, 0, () => paintWeave(carver, stone));
    carver.at(-ROWS + 1.17, -ROWS + 1.17, 0, () => {
      carver.fill(closed(1.17, 1.17), JOINT, 60);
      const half = 1.12;
      for (const [x, y] of box(1, 1)) {
        for (const [a, b] of [[0.12, 0.96], [0.96, 0.12]]) carver.raise(lines([[x * half, y * half], [x * half * a, y * half * b], [x * half * 0.56, y * half * 0.56]], true), stone(), 0.035, 190);
      }
      for (const [x, y] of box(1.12, 1.12)) carver.groove(lines([[x, y], [x * 0.5, y * 0.5]]), 0.09, JOINT);
      carver.raise(lines([[0, -0.98], [0.98, 0], [0, 0.98], [-0.98, 0]], true), stone(), 0.05, 215);
      carver.groove(lines([[0, -0.98], [0.98, 0], [0, 0.98], [-0.98, 0]], true), 0.09, JOINT);
    });
  });
  paintField(carver);
}

/** A smooth path along x with a pale line at both sides */
function paintPath(carver: Carver, length: number, half: number, stone: Tint): void {
  for (let x = -length; x < length; x += 3.1) carver.fill(lines([[x, -half], [x + 3.2, -half], [x + 3.2, half], [x, half]], true), stone(), 185);
  for (const y of [-half, half]) carver.strip(lines([[-length, y], [length, y]]), 0.1, LINE, 0.03, 215);
}

function paintLower(carver: Carver, stone: Tint): void {
  const [length, width] = LOWER;
  carver.fill(closed(length, width), DARK, 120);
  for (const x of [-ALONG, ALONG]) {
    for (const y of [-ACROSS, ACROSS]) carver.at(x, y, 0, () => carver.scaled(PART, () => paintPanel(carver, stone)));
    carver.within(closed(length, BAND - 0.5), () => carver.at(x, 0, 0, () => carver.scaled(PART, () => paintPanel(carver, stone))));
  }
  const smooth: Tint = () => carver.tint(212, 14, 37, 0.08);
  carver.at(0, 0, Math.PI / 2, () => paintPath(carver, width, WIDE_PATH, smooth));
  paintPath(carver, length, PATH, smooth);
  carver.fill(circle(2.85), smooth(), 185);
  carver.groove(circle(2.8), 0.09, JOINT);
  carver.strip(circle(2.62), 0.11, LINE, 0.03, 215);
}

export function paintPorcelain(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  /* it is the roof that fits to its size on the canvas */
  if (radius < 14) {
    carver.cover("#5d5a52");
    carver.at(0, 0, -TURN, () => carver.rows({ width: radius * 2.4, depth: radius * 2.4, stone: [1.4, 1.4], row: 1.4, gap: 0.06, shift: 0, tint: () => carver.tint(42, 10, 46, 0.14) }));
    carver.finish();
    return;
  }
  const stone: Tint = () => carver.tint(212, 17, 34, 0.24);
  carver.cover(JOINT);
  carver.at(0, 0, -TURN, () => {
    if (radius > 22) {
      paintLower(carver, stone);
      return;
    }
    paintPanel(carver, stone);
    /* a carved edge below the railing, with a flower at the third parts of each side */
    carver.around(4, () => {
      carver.raise(lines([[-PANEL, -PANEL], [PANEL, -PANEL], [PANEL, -PANEL + 0.87], [-PANEL, -PANEL + 0.87]], true), "#434e5c", 0.06, 200);
      for (let x = -PANEL + 0.3; x < PANEL; x += 0.42) carver.groove(circle(0.13, x, -PANEL + 0.44), 0.04, JOINT, 0.6);
      for (const x of [-PANEL + 0.9, -3.2, 3.2]) carver.at(x, -PANEL + 0.6, 0, () => paintFlower(carver, 0.62, () => carver.tint(212, 12, 41, 0.15)));
    });
  });
  carver.patches({ colors: ["#1c2434", "#39475c"], amount: 0.4, size: 3, soft: 0.4, strength: 0.55, grain: 0.25 });
  carver.patches({ colors: ["#7f92a6", "#a9bccb"], amount: 0.3, size: 7, soft: 0.9, strength: 0.28, grain: 0.4 });
  carver.cracks({ count: 90, length: [0.4, 2.2], width: 0.035, color: JOINT });
  carver.finish();
}
