/* The hall of the Keep Construct: pale stone with rings around the middle, cracks like rays, and a row of meanders. Magic burns along its edge. */
import { Carver, circle, lines, polar, type Ground, type Point } from "./carver.ts";

const RAYS = 14;
const LINE = "#38322d";
/** Of the magic: a line, and everything outside of it */
const [WARNING, BURNING] = [26.95, 28.6];
/** The rings around the middle, as radius and width */
const RINGS: [radius: number, width: number][] = [[7.3, 0.22], [10.1, 0.5], [11.4, 0.22], [25.9, 0.75], [28.5, 0.3]];
/** Where the keys start and end */
const [KEY_START, KEY_END] = [20.7, 25.4];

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

export function paintConstruct(ground: Ground): void {
  const carver = new Carver(ground);
  carver.cover("#a0968a");
  carver.patches({ colors: ["#8c8176", "#bfb4a6"], amount: 0.6, size: 5, soft: 0.8, strength: 0.8, grain: 0.5 });
  carver.patches({ colors: ["#93847a", "#cabfb1"], amount: 0.26, size: 2.6, soft: 0.5, strength: 0.6, grain: 0.9 });
  carver.patches({ colors: ["#7f7a78", "#99948f"], amount: 0.2, size: 7, soft: 0.6, strength: 0.6 });
  carver.around(RAYS, () => {
    for (const side of [-0.13, 0.13]) carver.groove(lines([polar(11.5, side), [12.9, 0]]), 0.13, LINE, 0.8);
    carver.groove(lines(ray(carver.random)), 0.17, LINE);
  });
  /* the keys are squares that wind inwards, between the rays */
  carver.around(RAYS, () => {
    const key: Point[] = [[KEY_END, -2.2], [KEY_START, -2.2], [KEY_START, 1.9], [KEY_END - 1.05, 1.9], [KEY_END - 1.05, -0.75], [KEY_START + 1.5, -0.75], [KEY_START + 1.5, 0.55]];
    carver.groove(lines(key), 0.24, LINE);
  }, Math.PI / RAYS);
  for (const [radius, width] of RINGS) carver.groove(circle(radius), width, LINE);
  carver.cracks({ count: 90, length: [1, 6], width: 0.06, color: "#2c2613" });
  carver.patches({ colors: ["#5d5650", "#8c837a"], amount: 0.16, size: 2.2, soft: 0.5, strength: 0.5, grain: 0.3 });
  /* ragged to the inside, and brighter to the outside */
  const outside = (x: number, y: number) => Math.hypot(x, y) - BURNING;
  carver.patches({ colors: ["#b9543c", "#f0a07c"], amount: (x, y) => Math.min(1, 0.45 + outside(x, y) * 0.35), size: 2.6, soft: 0.35, strength: 0.8, grain: 1.5, shine: 0.3 });
  carver.patches({ colors: ["#ff8a50", "#ffe0b8"], amount: (x, y) => Math.min(0.5, outside(x, y) * 0.17), size: 1.8, soft: 0.5, strength: 0.9, grain: 1, shine: 0.55 });
  carver.faint(0.85, () => carver.line(circle(WARNING), 0.62, "#d63a34"));
  carver.shine(circle(WARNING), 0.5, "#c8231e", 0.5);
  carver.finish();
}
