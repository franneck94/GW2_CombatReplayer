/* The hall of Dhuum: gray cobbles with a large dark star. It has seven arms, and seven openings to the cobbles between them. */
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
const DARK = "#1f2020";
const DUST = "#75675f";
const EARTH = "#a56f38";
const BLUE = "#8b9aa6";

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

/** Bands of dark stone around the door in the west and before the dais in the east, and the ring in front of the throne */
function paintEnds(carver: Carver): void {
  const [doorX, doorY] = fromGame(13730, 805);
  for (const [radius, width] of [[16.4, 0.5], [18.2, 1.2]]) carver.line(arc(radius, -Math.PI * 0.42, Math.PI * 0.42, doorX, doorY), width, "#232424", 120);
  const [daisX, daisY] = fromGame(18285, 660);
  for (const [radius, width] of [[25.6, 1.1], [28.4, 0.45]]) carver.line(arc(radius, Math.PI * 0.6, Math.PI * 1.4, daisX, daisY), width, "#232424", 120);
  const [ringX, ringY] = fromGame(16862, 665);
  carver.fill(circle(8.5, ringX, ringY), "#56585a", 165);
  carver.line(circle(8.5, ringX, ringY), 0.75, "#202122", 110);
  carver.line(circle(8.05, ringX, ringY), 0.16, "#8a8c8a", 200);
}

export function paintDhuum(ground: Ground): void {
  const carver = new Carver(ground);
  const size = Math.max(ground.color.canvas.width, ground.color.canvas.height) / ground.unit * 1.5;
  carver.cover("#1f2023", 60);
  /* the cobbles lie from the north to the south */
  carver.at(0, 0, Math.PI / 2, () => carver.rows({ width: size, depth: size, stone: [0.8, 1.7], row: 0.68, gap: 0.09, tint: () => carver.tint(228, 5, 32, 0.5) }));
  carver.patches({ colors: ["#3c3a3c", "#6a6468"], amount: 0.4, size: 9, soft: 0.8, strength: 0.4 });
  carver.at(...MIDDLE, TURN, () => {
    const star = outline();
    const openings = Array.from({ length: ARMS }, (_, index) => turned(OPENING, ((index + 0.5) / ARMS) * Math.PI * 2));
    const shape = (context: OffscreenCanvasRenderingContext2D) => [star, ...openings].forEach((points) => lines(points, true)(context));
    carver.fill(shape, DARK, 150);
    carver.within(shape, () => {
      /* brown in the middle */
      for (const [radius, strength] of [[14.4, 0.35], [11, 0.4], [7.8, 0.4]]) carver.faint(strength, () => carver.fill(circle(radius), "#4d3216"));
      carver.patches({ colors: ["#15171a", "#3a3c3e"], amount: 0.5, size: 3, soft: 0.7, strength: 0.5 });
      carver.around(ARMS, () => {
        carver.faint(0.62, () => carver.line(lines([[5.5, 0], [27, 0]]), 0.95, DUST, 175));
        carver.line(lines([[28, 0], [32, 0]]), 0.3, BLUE, 200);
        paintBranches(carver, 4.9, 10.6, 8, EARTH, (radius) => radius * Math.tan(HALF) * 0.94, 0.9);
        paintBranches(carver, 21.2, 26.2, 6, BLUE, (radius) => 4.3 - (radius - 21.2) * 0.33, 1.4);
      });
      carver.around(ARMS, () => {
        carver.faint(0.62, () => carver.line(arc(6.2, Math.PI * 0.42, Math.PI * 1.58, 19.5), 1.25, DUST, 185));
        carver.line(arc(5.2, Math.PI * 0.35, Math.PI * 1.65, 19.5), 1.65, "#141515", 120);
      }, HALF);
      carver.patches({ colors: ["#141516", "#2b2b2b"], amount: 0.34, size: 1.1, soft: 0.4, strength: 0.55, grain: 0.3 });
    });
    carver.around(ARMS, () => carver.line(lines(OPENING, true), 0.16, "#a08a58", 225), HALF);
    carver.line(lines(star, true), 0.32, "#5f5c5c", 215);
  });
  paintEnds(carver);
  carver.finish();
}
