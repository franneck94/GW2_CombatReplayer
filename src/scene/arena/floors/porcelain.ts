/*
 * The roofs of Kaineng Overlook: blue and white ceramic with a red border. The large lower one has four square
 * panels, the upper one a single panel. The lookouts around them have plain gray tiles.
 */
import { Carver, lines, type Ground, type Point } from "./carver.ts";

/** In radians, counterclockwise from the east in the game */
const TURN = (36.5 * Math.PI) / 180;
/** Half of the sides of the two roofs in meters, along and across */
const LOWER = [18.57, 22.71];
const UPPER = [12.12, 12.12];
const WHITE = "#b9c4c2";
const BLUE = "#2f5f8c";
const PALE = "#7f9fb3";
const RED = "#8e3325";

const box = (width: number, depth: number): Point[] => [[-width, -depth], [width, -depth], [width, depth], [-width, depth]];

/** Squares in each other, turned on their corners in the middle */
function paintPanel(carver: Carver, width: number, depth: number): void {
  const frames: [part: number, color: string][] = [[1, BLUE], [0.86, WHITE], [0.78, PALE], [0.62, BLUE], [0.52, WHITE], [0.45, PALE]];
  for (const [part, color] of frames) carver.fill(lines(box(width * part, depth * part), true), color, 185);
  for (const [part, color] of [[0.42, BLUE], [0.29, WHITE], [0.2, BLUE], [0.08, WHITE]] as const) {
    carver.fill(lines([[-width * part, 0], [0, -depth * part], [width * part, 0], [0, depth * part]], true), color, 195);
  }
  for (const [x, y] of box(width * 0.69, depth * 0.69)) carver.fill(lines(box(width * 0.075, depth * 0.075).map(([a, b]): Point => [x + a, y + b]), true), BLUE, 195);
}

export function paintPorcelain(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  /* it is the roof that fits to its size on the canvas */
  if (radius < 14) {
    carver.cover("#4a5559");
    carver.at(0, 0, -TURN, () => carver.rows({ width: radius * 2.4, depth: radius * 2.4, stone: [1.4, 1.4], row: 1.4, gap: 0.08, shift: 0, tint: () => carver.tint(200, 10, 36, 0.2) }));
    carver.finish();
    return;
  }
  const isLower = radius > 22;
  const [width, depth] = isLower ? LOWER : UPPER;
  carver.cover(WHITE);
  carver.at(0, 0, -TURN, () => {
    carver.fill(lines(box(width, depth), true), RED, 200);
    carver.fill(lines(box(width - 0.8, depth - 0.8), true), WHITE, 190);
    carver.fill(lines(box(width - 1.3, depth - 1.3), true), "#93a9a6", 170);
    if (isLower) {
      const [half, deep] = [(width - 3.4) / 2, (depth - 3.4) / 2];
      for (const [x, y] of box(half + 0.9, deep + 0.9)) carver.at(x, y, 0, () => paintPanel(carver, half, deep));
    } else paintPanel(carver, width - 2.2, depth - 2.2);
    /* the joints between the tiles */
    for (let x = -width; x <= width; x += 1.15) carver.faint(0.4, () => carver.groove(lines([[x, -depth], [x, depth]]), 0.04));
    for (let y = -depth; y <= depth; y += 1.15) carver.faint(0.4, () => carver.groove(lines([[-width, y], [width, y]]), 0.04));
  });
  carver.patches({ colors: ["#1c2832", "#41545e"], amount: 0.28, size: 7, soft: 0.9, strength: 0.35, grain: 0.7 });
  carver.finish();
}
