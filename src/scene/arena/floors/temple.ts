/* The disc of Cerus: dark slabs between raised spokes and rings, pale roots that spread from the middle, and dried blood along the edge */
import { blade, Carver, circle, lines, polar, type Ground, type Point } from "./carver.ts";

const SPOKES = 16;
/** As parts of the radius */
const RINGS = [0.2, 0.46, 0.73, 0.955];
const JOINT = "#17131a";
const EDGE = "#4c464b";
const ROOT = "#756160";
const ROOTS = 9;

/** A root that gets thinner and splits up. The heading is its direction. */
function grow(random: () => number, from: Point, heading: number, length: number, width: number, found: [points: Point[], width: number][]): void {
  const points: Point[] = [from];
  let [x, y] = from;
  const steps = Math.max(3, Math.round(length / 0.9));
  for (let step = 0; step < steps; step++) {
    heading += (random() - 0.5) * 0.75;
    [x, y] = [x + Math.cos(heading) * 0.9, y + Math.sin(heading) * 0.9];
    points.push([x, y]);
    if (step > 0 && width > 0.14 && random() < 0.2) grow(random, [x, y], heading + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5), length * (0.25 + random() * 0.35), width * 0.5, found);
  }
  found.push([points, width]);
}

export function paintTemple(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover("#2c292d");
  carver.patches({ colors: ["#1f1d22", "#3c373b"], amount: 0.62, size: 6, soft: 0.9, strength: 0.85, grain: 0.8 });
  carver.patches({ colors: ["#33262b", "#4f3e42"], amount: 0.3, size: 4, soft: 0.7, strength: 0.55, grain: 0.5 });
  /* each slab has a color of its own */
  RINGS.forEach((ring, index) => {
    const from = (RINGS[index - 1] ?? 0) * radius;
    const count = index === 0 ? SPOKES / 2 : SPOKES;
    carver.around(count, () => {
      const half = Math.PI / count;
      const slab: Point[] = [polar(from, -half), polar(ring * radius, -half), polar(ring * radius * 1.004, 0), polar(ring * radius, half), polar(from, half)];
      carver.faint(0.12 + random() * 0.24, () => carver.fill(lines(slab, true), random() < 0.5 ? "#141217" : "#5a5256"));
    }, Math.PI / SPOKES);
  });
  carver.cracks({ count: 260, length: [0.6, 5], width: 0.06, color: "#1d1a20" });
  /* two raised edges with a gap between them */
  carver.around(SPOKES, (index) => {
    const start = (index % 2 === 0 ? RINGS[0] : RINGS[1]) * radius;
    for (const side of [-0.17, 0.17]) carver.strip(lines([[start, side], [radius * RINGS[3], side]]), 0.16, EDGE, 0.07, 205);
    carver.groove(lines([[start, 0], [radius * RINGS[3], 0]]), 0.12, JOINT);
  });
  for (const ring of RINGS) {
    carver.strip(circle(ring * radius), 0.42, EDGE, 0.09, 205);
    carver.groove(circle(ring * radius), 0.12, JOINT);
  }
  /* blood along the edge and in some of the joints */
  carver.patches({ colors: ["#3c070c", "#7c1219"], amount: (x, y) => Math.max(0, Math.hypot(x, y) / radius - 0.7) * 1.15, size: 2.6, soft: 0.4, strength: 0.85, grain: 0.3, shine: 0.12 });
  carver.around(SPOKES, () => {
    if (random() < 0.35) return;
    const from = 0.55 + random() * 0.25;
    const vein = Array.from({ length: 7 }, (_, step): Point => [radius * (from + ((0.99 - from) * step) / 6), (random() - 0.5) * 0.9]);
    carver.fill(lines(blade(vein, [0.05, 0.22, 0.5]), true), "#6e0f16", 175);
    carver.shine(lines(vein), 0.12, "#a3141d", 0.35);
  });
  /* the roots */
  const crust = (x: number, y: number) => 0.5 - (Math.hypot(x, y) / radius) * 1.9;
  carver.patches({ colors: ["#54474a", "#857170"], amount: crust, size: 2.4, soft: 0.35, strength: 0.8, height: 190, grain: 0.25 });
  const roots: [points: Point[], width: number][] = [];
  carver.around(1, () => {
    for (let index = 0; index < ROOTS; index++) {
      const angle = ((index + random() * 0.6) / ROOTS) * Math.PI * 2;
      grow(random, polar(0.8, angle), angle, radius * (0.5 + random() * 0.4), 0.85 + random() * 0.45, roots);
    }
    /* some come over the edge */
    for (let index = 0; index < 13; index++) {
      const angle = ((index + random() * 0.7) / 13) * Math.PI * 2;
      grow(random, polar(radius * 0.99, angle), angle + Math.PI, radius * (0.12 + random() * 0.2), 0.45, roots);
    }
  });
  for (const [points, width] of roots) carver.faint(0.5, () => carver.fill(lines(blade(points, [width * 2.6, width * 1.9, 0.1]), true), "#2a2025"));
  for (const [points, width] of roots) carver.raise(lines(blade(points, [width, width * 0.72, 0.04]), true), ROOT, 0.06, 215);
  for (const [points, width] of roots) carver.fill(lines(blade(points, [width * 0.35, width * 0.24, 0.02]), true), "#978280", 240);
  carver.finish();
}
