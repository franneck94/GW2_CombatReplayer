/* The top of Xera's towers: gray marble in twelve wedges, with a comb around the middle, a ring of mazes, and a dark edge */
import { band, Carver, circle, curve, lines, polar, polygon, type Ground, type Point } from "./carver.ts";

const WEDGES = 12;
const HALF = Math.PI / WEDGES;
const LINE = "#1f2829";
/** All of these are parts of the radius, to the flat sides. */
const [MIDDLE, COMB, MAZE_START, MAZE_END, EDGE] = [0.406, 0.5, 0.52, 0.71, 0.92];

/** Twelve signs around the middle, like the numbers of a clock. Strokes in meters to the east and the south. */
const SIGNS: Point[][] = [
  [[-3.3, -11.4], [-2.8, -10.2], [-1.3, -9]],
  [[1.8, -11.8], [1.6, -10.2], [2, -8.8]], [[2.4, -11.6], [2.3, -10.1], [2.8, -8.7]], [[3.6, -11.3], [3.4, -10], [4.1, -8.2]],
  [[7.4, -9.3], [6.4, -8.1], [6.3, -6.3]], [[8.5, -8.2], [7.7, -7], [7.5, -5.3]],
  [[10.8, -4.6], [9.5, -3.5], [8.7, -2.3]], [[10, -3.5], [10.2, -2.4]], [[11.3, -3.5], [10.3, -2.7]], [[11.6, -2.4], [10.3, -2], [9.2, -0.5]],
  [[8.6, 3], [9.2, 1.8], [10.8, 3.6], [11.5, 2.6]], [[10.5, 1.8], [9.5, 3.8]], [[8.5, 3.4], [11, 2.6]],
  [[5.7, 7.2], [6.8, 7.2], [8.1, 7.8]], [[5.9, 6.9], [7.1, 6.1], [7.2, 7.3], [7.7, 8.5], [8.7, 8]],
  [[1.2, 9], [2.2, 9.5], [3.3, 10.8]], [[3.1, 8.7], [2.6, 9.9], [2.2, 11.2], [3.6, 11.3]],
  [[-3.3, 8.5], [-2.7, 9.8], [-2.4, 11]], [[-1.5, 9.2], [-2.7, 9.9], [-3.5, 10.9]], [[-2.7, 9.9], [-3, 11.1]],
  [[-7.1, 5.6], [-7.2, 7], [-7.6, 8.3]], [[-5.8, 7.1], [-7.3, 7.2], [-8.5, 7.6]], [[-7.2, 7.2], [-8.2, 8.1]],
  [[-9, 1.3], [-9.6, 2.4], [-10.7, 3.3]], [[-11.2, 2.4], [-9.8, 2.6], [-8.7, 3.3]],
  [[-11.1, -2.9], [-9.9, -2.7], [-8.7, -2.3]], [[-8.7, -3.3], [-9.5, -2.7], [-10.4, -1.6]],
  [[-8.2, -8.5], [-7, -7.6], [-5.7, -7.3]], [[-8.8, -8], [-7.3, -6.9], [-6.1, -6.7]],
];

/** One line that winds from the outside of a field to its inside, on both sides of the axis */
function paintMaze(carver: Carver, start: number, end: number, width: number): void {
  const [depth, gap] = [end - start, 0.62];
  const wide = (part: number) => (start + depth * part) * Math.tan(HALF) - 0.45;
  carver.groove(lines([[start, -wide(0)], [end, -wide(1)], [end, wide(1)], [start, wide(0)]], true), width, LINE, 0.7);
  for (let step = 1; step * gap < depth / 2; step++) {
    const inset = (step * gap) / depth;
    const [near, far] = [start + step * gap, end - step * gap];
    for (const side of [1, -1]) {
      const field: Point[] = [[near, 0.18 * step], [near, wide(inset) - step * gap], [far, wide(1 - inset) - step * gap], [far, 0.5 + step * 0.3], [far - gap * 0.9, 0.5 + step * 0.3]];
      if (field[1][1] < field[0][1] + 0.2) continue;
      carver.groove(lines(field.map(([x, y]) => [x, y * side])), width, LINE, 0.6);
    }
  }
}

export function paintXera(ground: Ground, index = 0): void {
  const carver = new Carver(ground);
  const at = (part: number) => part * carver.radius;
  const ring = (radius: number) => lines(polygon(WEDGES, radius / Math.cos(HALF)), true);
  carver.cover("#76827f", 200);
  carver.patches({ colors: ["#5d6b69", "#97a29d"], amount: 0.6, size: 4, soft: 0.9, strength: 0.7, grain: 0.8 });
  carver.patches({ colors: ["#6a6c70", "#8b8d92"], amount: 0.24, size: 7, soft: 0.8, strength: 0.6 });
  /* the middle is a bit darker */
  carver.faint(0.22, () => carver.fill(ring(at(MIDDLE)), "#5f7f86"));
  carver.around(WEDGES, () => paintMaze(carver, at(MAZE_START), at(MAZE_END), 0.13), HALF);
  carver.around(WEDGES, () => {
    for (let tooth = -2.5; tooth <= 2.5; tooth++) {
      const side = tooth * 0.95;
      carver.groove(lines([[at(MIDDLE) + 0.5, side], [at(COMB) - 0.5, side * 1.1]]), 0.13, LINE);
    }
  }, HALF);
  for (const [radius, width] of [[MIDDLE, 0.16], [MIDDLE + 0.012, 0.07], [COMB, 0.14], [EDGE - 0.012, 0.18]]) carver.groove(ring(at(radius)), width, LINE);
  carver.around(WEDGES, () => carver.groove(lines([[0, 0], [at(EDGE), 0]]), 0.17, LINE));
  /* long gray stains from the middle to the outside */
  for (let index = 0; index < 90; index++) {
    const [angle, start] = [carver.random() * Math.PI * 2, at(0.3 + carver.random() * 0.4)];
    carver.faint(0.05 + carver.random() * 0.09, () => carver.line(lines([polar(start, angle), polar(start + 2 + carver.random() * 9, angle + 0.05)]), 0.2 + carver.random() * 1.1, "#4f5a52"));
  }
  /* only the tower in the middle, which is the largest one, has them */
  for (const stroke of index === 0 ? SIGNS : []) carver.groove(lines(curve(stroke)), 0.26, "#4a3020", 0.5);
  const blocks = 40;
  carver.fill(band(at(EDGE), at(1.1)), "#5b6872", 185);
  carver.patches({ colors: ["#4a565f", "#77858c"], amount: (x, y) => (Math.hypot(x, y) > at(EDGE) ? 0.7 : 0), size: 1.6, soft: 0.8, strength: 0.8, grain: 0.5 });
  carver.around(blocks, () => carver.groove(lines([[at(EDGE), 0], [at(1.1), 0]]), 0.1, "#1d2428"));
  carver.groove(circle(at(EDGE)), 0.24, "#1d2428");
  carver.finish();
}
