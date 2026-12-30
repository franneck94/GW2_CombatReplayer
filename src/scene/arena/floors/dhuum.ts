/* The hall of Dhuum: dark green cobbles with a large black star. It has seven arms, and seven openings to the cobbles between them. */
import { arc, Carver, circle, curve, lines, polar, type Ground, type Point } from "./carver.ts";

const ARMS = 7;
const HALF = Math.PI / ARMS;
/** Its middle is not that of the hall, and the first arm points almost to the west. */
const MIDDLE: Point = [1.9, 2.84];
const TURN = 3.19;
/** In meters to the east and the north of the middle of the hall */
export const STAR_TIPS = Array.from({ length: ARMS }, (_, index): Point => {
  const angle = TURN + (index / ARMS) * Math.PI * 2;
  return [MIDDLE[0] + Math.cos(angle) * 33, -MIDDLE[1] - Math.sin(angle) * 33];
});
/* It is all the same black iron, only its ridges shine a bit. */
const DARK = "#101414";
const DUST = "#1f2827";
const EARTH = "#2a3533";
const BLUE = "#2f3c3a";

/** The upper half of an arm along x, from the tip to the next one */
const EDGE: Point[] = [[33, 0], [31.2, 0.8], [29, 2.1], [26.4, 3.8], [23.9, 5.9], [21.9, 8.1], polar(22.6, HALF)];
/** Straight on the outer side */
const OPENING: Point[] = [[19.3, -2.55], [19.3, 2.55], [18.1, 2.9], [16.2, 2.35], [15.4, 0], [16.2, -2.35], [18.1, -2.9]];

const turned = (points: Point[], angle: number) => points.map(([x, y]): Point => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]);

function outline(): Point[] {
  const upper = curve(EDGE);
  const arm = [...upper.toReversed().map(([x, y]): Point => [x, -y]), ...upper.slice(1)];
  return Array.from({ length: ARMS }, (_, index) => turned(arm, (index / ARMS) * Math.PI * 2)).flat();
}

/** Carved lines in the shape of branches of a fir, along x */
function paintBranches(carver: Carver, from: number, to: number, count: number, color: string, reach: (radius: number) => number, lean: number): void {
  for (let index = 0; index < count; index++) {
    const radius = from + ((to - from) * index) / (count - 1);
    const side = reach(radius);
    carver.faint(0.6, () => carver.line(lines([[radius + lean, -side], [radius + lean * 0.8, -side * 0.6], [radius, 0], [radius + lean * 0.8, side * 0.6], [radius + lean, side]]), 0.24, color, 200));
  }
}

/** In meters to the east and the south of the middle of the hall, from inches of the game */
const fromGame = (x: number, y: number): Point => [(x - 15630) * 0.0254, (815 - y) * 0.0254];

/** Before the throne: cobbles in rings with a dark band around them, and a round plate that reaches into the star */
function paintEnds(carver: Carver): void {
  const [x, y] = fromGame(18094, 618);
  const [from, to] = [Math.PI * 0.56, Math.PI * 1.44];
  const ringed = (context: OffscreenCanvasRenderingContext2D) => {
    context.arc(x, y, 31, from, to);
    context.arc(x, y, 18, to, from, true);
  };
  carver.fill(ringed, "#0c1010", 90);
  for (let radius = 29.6; radius > 18; radius -= 0.8) {
    for (let angle = from; angle < to; ) {
      const long = (0.9 + carver.random() * 1.1) / radius;
      carver.line(arc(radius, angle + 0.05 / radius, Math.min(to, angle + long - 0.05 / radius), x, y), 0.71, carver.tint(165, 9, 21, 0.5), 150 + carver.random() * 50);
      angle += long;
    }
  }
  carver.line(arc(30.9, from, to, x, y), 1.9, "#151a19", 150);
  for (const [radius, width] of [[31.75, 0.2], [30.05, 0.14]]) carver.line(arc(radius, from, to, x, y), width, "#56645d", 215);
  const [plateX, plateY] = fromGame(16863, 650);
  const plate = circle(7.6, plateX, plateY);
  carver.fill(plate, "#0c1010", 90);
  carver.within(plate, () => carver.at(plateX, plateY, Math.PI / 2, () => carver.rows({ width: 16, depth: 16, stone: [0.8, 1.7], row: 0.68, gap: 0.09, tint: () => carver.tint(165, 9, 22, 0.4) })));
  carver.line(circle(7.8, plateX, plateY), 0.95, "#121716", 150);
  for (const [radius, width] of [[8.25, 0.18], [7.35, 0.12]]) carver.line(circle(radius, plateX, plateY), width, "#56645d", 215);
}

export function paintDhuum(ground: Ground): void {
  const carver = new Carver(ground);
  const size = Math.max(ground.color.canvas.width, ground.color.canvas.height) / ground.unit * 1.5;
  carver.cover("#101614", 60);
  /* the cobbles lie from the north to the south */
  carver.at(0, 0, Math.PI / 2, () => carver.rows({ width: size, depth: size, stone: [0.8, 1.7], row: 0.68, gap: 0.09, tint: () => carver.tint(165, 9, 21, 0.5) }));
  carver.patches({ colors: ["#1b2924", "#46584d"], amount: 0.45, size: 9, soft: 0.8, strength: 0.45 });
  carver.at(...MIDDLE, TURN, () => {
    const star = outline();
    const openings = Array.from({ length: ARMS }, (_, index) => turned(OPENING, ((index + 0.5) / ARMS) * Math.PI * 2));
    const shape = (context: OffscreenCanvasRenderingContext2D) => [star, ...openings].forEach((points) => lines(points, true)(context));
    carver.fill(shape, DARK, 150);
    carver.within(shape, () => {
      carver.patches({ colors: ["#080a0a", "#1c2423"], amount: 0.5, size: 3, soft: 0.7, strength: 0.5 });
      carver.around(ARMS, () => {
        carver.faint(0.62, () => carver.line(lines([[5.5, 0], [27, 0]]), 0.95, DUST, 175));
        carver.line(lines([[28, 0], [32, 0]]), 0.3, BLUE, 200);
        paintBranches(carver, 4.9, 10.6, 8, EARTH, (radius) => radius * Math.tan(HALF) * 0.94, 0.9);
        paintBranches(carver, 21.2, 26.2, 6, BLUE, (radius) => 4.3 - (radius - 21.2) * 0.33, 1.4);
      });
      carver.around(ARMS, () => {
        carver.faint(0.62, () => carver.line(arc(6.2, Math.PI * 0.42, Math.PI * 1.58, 19.5), 1.25, DUST, 185));
        carver.line(arc(5.2, Math.PI * 0.35, Math.PI * 1.65, 19.5), 1.65, "#090c0c", 105);
      }, HALF);
      carver.patches({ colors: ["#070909", "#161c1b"], amount: 0.34, size: 1.1, soft: 0.4, strength: 0.55, grain: 0.3 });
    });
    carver.around(ARMS, () => carver.line(lines(OPENING, true), 0.2, "#36433f", 225), HALF);
    carver.line(lines(star, true), 0.34, "#2f3a37", 225);
  });
  paintEnds(carver);
  carver.finish();
}
