/* The floor of the Soulless Horror: nearly black metal with eight large windows of pale glass, a star between them, and a woven rosette in the middle. */
import { arc, band, Carver, circle, curve, lines, polar, type Ground, type Path, type Point } from "./carver.ts";

const PARTS = 8;
const HALF = Math.PI / PARTS;
/** The axis of the first window. The next thorn at the edge is between it and the second one. */
const FIRST = (-82 * Math.PI) / 180;
const EDGE = 38.6;

const METAL = "#171d1f";
/** Edges that shine a bit, as the whole floor consists of the same metal */
const PALE = "#3a4649";
const DEEP = "#0c1011";
const RIDGE = "#2a3437";
const GLASS = "#74898b";
const SMALL_GLASS = "#8fae94";

const degrees = (radius: number, angle: number): Point => polar(radius, (angle * Math.PI) / 180);
const mirrored = (points: Point[]): Point[] => [...points.toReversed().map(([x, y]): Point => [x, -y]), ...points.slice(1)];

/** The upper half of a window, and of the lines around it from its tip to the thorn. The first line is also the edge of the star. */
const WINDOW: Point[] = [[22.4, 0], degrees(23.3, 4.5), degrees(25.6, 9.6), degrees(28.4, 13), degrees(31.5, 14.7), degrees(35, 14.2), degrees(37.7, 12.7)];
const LINES: Point[][] = [
  [[18.3, 0], degrees(19.4, 6.5), degrees(22.6, 14.4), degrees(28.2, 22.5)],
  [[19.3, 0], degrees(20.4, 6.4), degrees(23.4, 13.8), degrees(29.8, 20.7), degrees(38.2, 22.2)],
  [[20.3, 0], degrees(21.3, 6), degrees(24.3, 13.1), degrees(30.4, 18.9), degrees(38.2, 21.2)],
  [[21.3, 0], degrees(22.2, 5.4), degrees(25.1, 12), degrees(30.9, 17.2), degrees(38.2, 20)],
];

const closed = (points: Point[]): Path => lines(points, true);
const turned = (points: Point[], angle: number): Point[] => points.map(([x, y]) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]);

/** Glass has a dark frame, and is a bit lighter where the mist below it is dense. */
function paintGlass(carver: Carver, path: Path, frame: number, isSmall = false): void {
  carver.fill(path, isSmall ? SMALL_GLASS : GLASS, 120);
  carver.within(path, () => carver.patches({ colors: isSmall ? ["#7d9c83", "#a9c4a9"] : ["#5f7679", "#93a4a3"], amount: 0.55, size: 7, soft: 0.95, strength: 0.6, grain: 4 }));
  carver.line(path, frame * 2, "#15191c", 200);
  carver.line(path, frame * 0.7, PALE, 235);
}

/** The curved lines that lie around the small windows and in the tips of the star */
function paintScrolls(carver: Carver): void {
  for (const [radius, strength] of [[2.1, 0.8], [2.7, 0.5], [3.3, 0.35]]) carver.faint(strength, () => carver.line(circle(radius, 13, 0), 0.2, RIDGE, 215));
  for (const [index, radius] of [2.4, 3, 3.6].entries()) carver.faint(0.6 - index * 0.12, () => carver.line(arc(radius, -1.9, 1.9, 17.6, 0), 0.24, RIDGE, 215));
  for (const side of [1, -1]) {
    for (let index = 0; index < 4; index++) carver.faint(0.7, () => carver.line(lines([[23.2 + index * 0.9, 0], [22.3 + index * 0.9, side * (1.7 - index * 0.35)]]), 0.14, RIDGE, 210));
  }
}

function paintMedallion(carver: Carver): void {
  carver.fill(circle(7.5), METAL, 190);
  paintGlass(carver, circle(6.3), 0.14);
  /* arcs that go over and under each other */
  carver.within(circle(6.3), () => carver.around(PARTS, () => carver.strip(circle(3.25, 3.35, 0), 0.5, METAL, 0.09), HALF));
  carver.within(circle(6.3), () => carver.around(PARTS, () => carver.faint(0.5, () => carver.line(circle(3.25, 3.35, 0), 0.08, PALE)), HALF));
  carver.fill(circle(2.6), METAL, 210);
  paintGlass(carver, circle(1.75), 0.12, true);
  for (const radius of [2.2, 2.6, 6.35, 6.9, 7.5]) carver.line(circle(radius), 0.1, PALE, 230);
}

export function paintWindows(ground: Ground): void {
  const carver = new Carver(ground);
  carver.cover(METAL, 170);
  carver.patches({ colors: ["#0f1416", "#262f32"], amount: 0.6, size: 5, soft: 0.8, strength: 0.6, grain: 0.5 });
  carver.at(0, 0, FIRST, () => {
    const star = Array.from({ length: PARTS }, (_, index) => turned(mirrored(curve(LINES[0])), index * HALF * 2)).flat();
    carver.fill(closed(star), DEEP, 120);
    carver.within(closed(star), () => {
      carver.patches({ colors: ["#080b0c", "#1b2325"], amount: 0.5, size: 3.5, soft: 0.7, strength: 0.65, grain: 0.6 });
      carver.around(PARTS, () => paintScrolls(carver), HALF);
    });
    carver.around(PARTS, () => {
      paintGlass(carver, (context) => {
        const outline = mirrored(curve(WINDOW));
        lines(outline)(context);
        context.arc(0, 0, 37.7, (12.7 * Math.PI) / 180, (-12.7 * Math.PI) / 180, true);
        context.closePath();
      }, 0.2);
      for (const line of LINES) carver.groove(lines(mirrored(curve(line))), 0.17, "#121518", 0.8);
      for (const line of LINES) carver.faint(0.8, () => carver.line(lines(mirrored(curve(line))), 0.13, PALE, 230));
      /* the leaves around the medallion */
      const leaf = mirrored(curve([[7.3, 0], [8, 1.35], [10.4, 2.35], [13, 1.95], [15.2, 0.8], [16.4, 0]]));
      carver.raise(closed(leaf), "#1e2628", 0.09, 200);
      carver.line(closed(leaf), 0.13, PALE, 215);
    });
    carver.around(PARTS, () => paintGlass(carver, circle(1.2, 13, 0), 0.18, true), HALF);
    carver.raise(band(16.5, 18), METAL, 0.1, 210);
    for (const radius of [16.55, 17.9]) carver.line(circle(radius), 0.13, PALE, 235);
    paintMedallion(carver);
    carver.raise(band(37.8, EDGE + 1), METAL, 0.1, 215);
    carver.line(circle(38), 0.12, PALE, 235);
  });
  /* the metal is worn, and dust lies in it */
  carver.patches({ colors: ["#060809", "#12171a"], amount: 0.3, size: 2.2, soft: 0.6, strength: 0.35, grain: 0.4 });
  carver.patches({ colors: ["#3d484b", "#5c696b"], amount: 0.1, size: 1.3, soft: 0.5, strength: 0.3, grain: 0.3 });
  carver.cracks({ count: 90, length: [1, 5], width: 0.05, color: "#0c0f11", reach: EDGE });
  carver.finish();
}
