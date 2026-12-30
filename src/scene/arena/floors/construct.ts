/*
 * The hall of the Keep Construct: marble with green veins in large square slabs. Rings, rays and a row of meanders are carved over all of them,
 * so worn that only their slopes are left, which shine blue and yellow. Its lengths are those of the relief in the game.
 */
import { Carver, circle, lines, polar, type Ground, type Path, type Point } from "./carver.ts";

const RAYS = 14;
/** Of a slab, and how much their rows are turned */
const [SLAB, TURN] = [5.9, 0.77];
const SLOPES: [warm: string, cold: string] = ["#a68c36", "#5c5a9e"];
/** The rings, as radius and width */
const RINGS: [radius: number, width: number][] = [[7.35, 0.5], [10.1, 0.75], [11.4, 0.6], [25.8, 1.5], [29.6, 0.7], [30.6, 0.5]];
/** Where the keys start and end */
const [KEY_START, KEY_END] = [20.7, 25];
/** Of the thin line in the band outside of them */
const HOOK_LINE = 28.1;

/** It goes outwards in steps, as the stones broke at their joints. */
function ray(random: () => number): Point[] {
  const points: Point[] = [[12.9, 0]];
  let [x, y] = [12.9, 0];
  while (x < KEY_END - 2.6) {
    x += 0.9 + random() * 2.4;
    points.push([x, y + (random() - 0.5) * 0.35]);
    const jump = (random() < 0.5 ? -1 : 1) * (0.3 + random() * 0.4);
    y = Math.abs(y + jump) > 1 ? y - jump : y + jump;
    points.push([x + random() * 0.25, y]);
  }
  return points;
}

/** One part of the line that surrounds everything, with a hook at its end */
function hooks(): Point[] {
  const half = Math.PI / RAYS;
  const part = (radius: number, from: number, to: number) => Array.from({ length: 6 }, (_, index) => polar(radius, from + ((to - from) * index) / 5));
  return [...part(HOOK_LINE, -half * 0.86, half * 0.62), ...part(HOOK_LINE - 0.95, half * 0.62, half * 0.8), polar(HOOK_LINE - 0.45, half * 0.8)];
}

export function paintConstruct(ground: Ground): void {
  const carver = new Carver(ground);
  const { random, radius } = carver;
  carver.cover("#9f9180", 150);
  const rows = Math.ceil((radius * 1.45) / SLAB);
  const slabs = (paint: (column: number, row: number) => void) => carver.at(0, 0, TURN, () => {
    for (let row = -rows; row < rows; row++) for (let column = -rows; column < rows; column++) paint(column, row);
  });
  slabs((column, row) => carver.faint(random() * 0.16, () => carver.fill((context) => context.rect(column * SLAB, row * SLAB, SLAB, SLAB), random() < 0.5 ? "#6f5f4c" : "#dccab0")));
  carver.patches({ colors: ["#8a7762", "#bda78c"], amount: 0.5, size: 6.5, soft: 0.9, strength: 0.75, grain: 1.4 });
  carver.patches({ colors: ["#c5b096", "#dfcdb4"], amount: 0.34, size: 5, soft: 0.9, strength: 0.6, grain: 0.35 });
  carver.patches({ colors: ["#5f614f", "#83826d"], amount: 0.32, size: 4.2, soft: 0.8, strength: 0.7, grain: 0.3 });
  carver.patches({ colors: ["#7c6a58", "#a08c76"], amount: 0.3, size: 1.1, soft: 0.6, strength: 0.4, grain: 0.18 });
  /* the veins go through the slabs in all directions, and most of them in one */
  carver.cracks({ count: 900, length: [1, 8], width: 0.1, color: "#4f5c49", angle: 0.5, spread: 1.6 });
  carver.cracks({ count: 1300, length: [0.4, 3], width: 0.06, color: "#46533f" });

  const relief = (path: Path, width: number) => carver.tinge(path, width, SLOPES, 0.62);
  carver.around(RAYS, () => {
    for (const side of [-0.13, 0.13]) relief(lines([polar(11.5, side), [12.9, 0]]), 0.42);
    relief(lines(ray(random)), 0.55);
    relief(lines(hooks()), 0.36);
  });
  /* the keys are squares that wind inwards, between the rays */
  carver.around(RAYS, () => {
    const key: Point[] = [[KEY_END, -2.2], [KEY_START, -2.2], [KEY_START, 1.9], [KEY_END - 1.05, 1.9], [KEY_END - 1.05, -0.75], [KEY_START + 1.5, -0.75], [KEY_START + 1.5, 0.55]];
    relief(lines(key), 0.62);
  }, Math.PI / RAYS);
  for (const [reach, width] of RINGS) relief(circle(reach), width);
  carver.faint(0.3, () => carver.line(circle(25.4), 1.3, "#3f3a4c"));

  /* at some places the feet of the visitors took it away */
  carver.patches({ colors: ["#9c8d7b", "#c4b29b"], amount: 0.3, size: 4.6, soft: 0.8, strength: 0.5, grain: 0.4 });
  carver.patches({ colors: ["#6a604e", "#857a63"], amount: 0.14, size: 1.9, soft: 0.6, strength: 0.5, grain: 0.25 });
  for (const angle of [TURN, TURN + Math.PI / 2]) {
    carver.at(0, 0, angle, () => {
      for (let row = -rows; row <= rows; row++) carver.groove(lines([[-radius * 1.5, row * SLAB], [radius * 1.5, row * SLAB]]), 0.085, "#43352a", 0.9);
    });
  }
  carver.cracks({ count: 70, length: [0.4, 1.6], width: 0.09, color: "#3a2f26" });
  carver.finish();
}
