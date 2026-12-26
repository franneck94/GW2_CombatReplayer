/* The top of Xera's towers: gray marble in twelve wedges, with a comb around the middle, a ring of mazes, and a dark edge */
import { band, Carver, circle, lines, polar, polygon, type Ground, type Point } from "./carver.ts";

const WEDGES = 12;
const HALF = Math.PI / WEDGES;
const LINE = "#1f2829";
/** All of these are parts of the radius, to the flat sides. */
const [MIDDLE, COMB, MAZE_START, MAZE_END, EDGE] = [0.406, 0.5, 0.52, 0.71, 0.92];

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

export function paintXera(ground: Ground): void {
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
  const blocks = 40;
  carver.fill(band(at(EDGE), at(1.1)), "#5b6872", 185);
  carver.patches({ colors: ["#4a565f", "#77858c"], amount: (x, y) => (Math.hypot(x, y) > at(EDGE) ? 0.7 : 0), size: 1.6, soft: 0.8, strength: 0.8, grain: 0.5 });
  carver.around(blocks, () => carver.groove(lines([[at(EDGE), 0], [at(1.1), 0]]), 0.1, "#1d2428"));
  carver.groove(circle(at(EDGE)), 0.24, "#1d2428");
  carver.finish();
}
