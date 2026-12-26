/* The floor where Matthias waits: black and brown marble like in a kaleidoscope, with rows of rhombs that get wider to the outside, and a white plate with blood in the middle */
import { Carver, circle, lines, polygon, type Ground, type Point } from "./carver.ts";

const SECTORS = 12;
const WIDE = Math.tan(Math.PI / SECTORS);
/** The first row of rhombs starts here, and all rows are as deep. */
const START = 7.2;
const DEPTH = 6.87;
const BLACK: [number, number, number] = [20, 8, 12];
const BROWN: [number, number, number] = [12, 7, 19];
const JOINT = "#08090b";

export function paintMatthias(ground: Ground): void {
  const carver = new Carver(ground);
  const field = (points: Point[], tint: [number, number, number]) => {
    carver.fill(lines(points, true), carver.tint(...tint, 0.28), 175 + carver.random() * 30);
    carver.line(lines(points, true), 0.07, JOINT, 60);
  };
  carver.cover("#1f1b1a", 150);
  carver.around(SECTORS, () => {
    for (let row = 0; START + row * DEPTH < carver.radius * 1.05; row++) {
      const [near, far, count] = [START + row * DEPTH, START + (row + 1) * DEPTH, row + 1];
      const half = near * WIDE;
      const width = (half * 2) / count;
      /* brown wedges fill what is left of the sector at both sides */
      for (const side of [1, -1]) {
        field([[near, half * side], [far, half * side], [far, ((half + far * WIDE) / 2) * side]], BROWN);
        field([[near, half * side], [far, ((half + far * WIDE) / 2) * side], [far, far * WIDE * side]], BROWN);
      }
      for (let index = 0; index < count; index++) {
        const [left, right] = [index * width - half, (index + 1) * width - half];
        const [middle, center] = [(left + right) / 2, (near + far) / 2];
        const corner = (part: number): Point[] => [[center - (DEPTH / 2) * part, middle], [center, middle - (width / 2) * part], [center + (DEPTH / 2) * part, middle], [center, middle + (width / 2) * part]];
        field([[near, left], [far, left], [far, right], [near, right]], BLACK);
        field(corner(1), BROWN);
        field(corner(0.62), BLACK);
        carver.line(lines([[center, left], [center, right]]), 0.05, JOINT, 70);
      }
    }
    field([[0, 0], [START, -START * WIDE], [START, START * WIDE]], BROWN);
  });
  carver.patches({ colors: ["#100d0c", "#4c4240"], amount: 0.42, size: 1.5, soft: 0.8, strength: 0.34, grain: 0.3 });
  carver.cracks({ count: 420, length: [0.5, 3.4], width: 0.06, color: "#5e574f" });
  carver.cracks({ count: 260, length: [0.6, 4], width: 0.08, color: "#090a0e" });
  carver.groove(lines(polygon(SECTORS, START / Math.cos(Math.PI / SECTORS), Math.PI / SECTORS), true), 0.13, JOINT);
  carver.raise(circle(2.2), "#b9babd", 0.14);
  carver.groove(circle(1.85), 0.08, "#4c4d52");
  carver.patches({ colors: ["#3d0508", "#8d0f14"], amount: (x, y) => (Math.hypot(x, y) < 2 ? 0.42 : 0), size: 0.9, soft: 0.2, strength: 0.95, grain: 0.3 });
  carver.finish();
}
