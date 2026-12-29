/* The islands of the Silent Surf: solid bright green jade, like a sea that stood still, with moss and small shells on it */
import { Carver, circle, curve, lines, polar, type Ground, type Point } from "./carver.ts";

export function paintJade(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  const toEdge = (x: number, y: number) => Math.max(0, Math.hypot(x, y) / radius - 0.62);
  carver.cover("#175c26", 140);
  carver.patches({ colors: ["#0f4420", "#2b8a2c"], amount: 0.75, size: 9, soft: 0.95, strength: 0.9, grain: 2.2, shine: 0.1 });
  carver.patches({ colors: ["#3c9a2e", "#8ccb52"], amount: 0.26, size: 6.5, soft: 0.8, strength: 0.6, grain: 0.9, shine: 0.14 });
  carver.patches({ colors: ["#06281a", "#0f4a2a"], amount: 0.3, size: 7.5, soft: 0.5, strength: 0.75, grain: 0.9 });
  carver.patches({ colors: ["#17604a", "#2f8f72"], amount: (x, y) => Math.min(0.6, toEdge(x, y) * 1.6), size: 6, soft: 0.6, strength: 0.7, grain: 1.1, shine: 0.08 });
  /* pale veins that run and split like foam on water */
  for (let index = 0; index < radius * 4.5; index++) {
    const start = polar(Math.sqrt(random()) * radius, random() * Math.PI * 2);
    let heading = random() * Math.PI * 2;
    const points: Point[] = [start];
    for (let step = 0; step < 7; step++) {
      heading += (random() - 0.5) * 1.9;
      const [x, y] = points.at(-1)!;
      points.push([x + Math.cos(heading) * (0.5 + random()), y + Math.sin(heading) * (0.5 + random())]);
    }
    const vein = lines(curve(points, 5));
    const [width, strong] = [0.05 + random() ** 2 * 0.3, 0.2 + random() * 0.4];
    carver.faint(strong * 0.4, () => carver.line(vein, width * 3, "#7fd04c"));
    carver.faint(strong, () => carver.line(vein, width, random() < 0.75 ? "#c3e67a" : "#04200f"));
    if (random() < 0.2) carver.shine(vein, width * 0.6, "#8fe04a", 0.16);
  }
  carver.patches({ colors: ["#6a5a1c", "#a08a34"], amount: (x, y) => Math.min(0.3, toEdge(x, y) * 0.9), size: 3, soft: 0.35, strength: 0.7, grain: 0.16, height: 175 });
  for (let index = 0; index < radius * radius * 2.6; index++) {
    const [x, y] = polar(radius * (1 - random() ** 2 * 0.75), random() * Math.PI * 2);
    carver.faint(0.4 + random() * 0.45, () => carver.fill(circle(0.03 + random() * 0.06, x, y), random() < 0.7 ? "#c9bfae" : "#8d6f62", 210));
  }
  carver.cracks({ count: Math.round(radius * 2), length: [1, 5], width: 0.06, color: "#04200f" });
  carver.finish();
}
