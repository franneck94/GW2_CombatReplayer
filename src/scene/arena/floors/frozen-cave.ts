/* The ground of the cave at the end of Kinfall: snow with dark ice between it, and bare rock along the walls */
import { METERS } from "../../space.ts";
import { CAVE_MIDDLE, coverAt } from "../kinfall-hall.ts";
import { Carver, lines, polar, type Ground, type Point } from "./carver.ts";

/** So that it is not divided by nothing where all of it is snow */
const LEAST = 0.05;

export function paintFrozenCave(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  const [middleX, middleY] = CAVE_MIDDLE;
  const coverOf = (x: number, y: number) => coverAt(middleX + x / METERS, middleY - y / METERS);
  /* the snow lies on the ice, so this is the part of what is not covered by it */
  const iceAt = (x: number, y: number) => {
    const { snow, ice } = coverOf(x, y);
    return Math.min(1, ice / Math.max(LEAST, 1 - snow));
  };

  carver.cover("#46423f", 120);
  carver.patches({ colors: ["#2f2c2b", "#6d6760"], amount: 0.8, size: 5, soft: 0.9, strength: 0.75, grain: 0.7, height: 130 });
  carver.patches({ colors: ["#5d4a3d", "#77685a"], amount: 0.3, size: 7, soft: 0.8, strength: 0.4, grain: 0.4 });
  carver.cracks({ count: 420, length: [0.8, 5], width: 0.11, color: "#1c1a1b" });

  carver.patches({ colors: ["#0a1019", "#1c3342"], amount: iceAt, size: 6, soft: 0.25, strength: 0.96, grain: 1.6, height: 105 });
  /* light that breaks in the ice, mostly blue and in a few places violet */
  carver.patches({ colors: ["#1c5670", "#7cc4d8"], amount: (x, y) => iceAt(x, y) * 0.36, size: 2.6, soft: 0.8, strength: 0.6, grain: 0.35 });
  carver.patches({ colors: ["#3b3466", "#8f86bd"], amount: (x, y) => iceAt(x, y) * 0.16, size: 3.4, soft: 0.8, strength: 0.4, grain: 0.5 });
  for (let index = 0; index < 340; index++) {
    const points: Point[] = [polar(Math.sqrt(random()) * radius, random() * Math.PI * 2)];
    if (iceAt(...points[0]) < 0.5) continue;
    let heading = random() * Math.PI * 2;
    for (let step = 0; step < 5; step++) {
      heading += (random() - 0.5) * 1.2;
      const [x, y] = points[points.length - 1];
      points.push([x + Math.cos(heading) * 0.9, y + Math.sin(heading) * 0.9]);
    }
    carver.faint(0.28, () => carver.line(lines(points), 0.04, "#bfe2ee"));
  }

  carver.patches({ colors: ["#74899e", "#a3b6c9"], amount: (x, y) => coverOf(x, y).snow, size: 7, soft: 0.2, strength: 0.96, grain: 0.8, height: 180 });
  /* it is deeper in some places */
  carver.patches({ colors: ["#9db1c5", "#c6d5e3"], amount: (x, y) => coverOf(x, y).snow * 0.45, size: 4.5, soft: 0.5, strength: 0.7, grain: 0.3, height: 205 });
  carver.finish();
}
