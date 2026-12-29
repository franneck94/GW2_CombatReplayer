/* The labyrinth that is carved into the floor of the Vale Guardian, measured in the game. Its lines shine while a third of the floor is dangerous. */
import type { Point } from "./carver.ts";

export const SECTOR = (Math.PI * 2) / 3;
/** The first third is that in the south, with y to the south. */
export const SOUTH = Math.PI / 2;
/** The radius of the floor in the game, in inches. All other lengths are parts of it. */
const FULL = 1577;
/** Between the points of a bent line, in meters */
const STEP = 0.6;

/** The rings in inches, each with the degrees between which it is there. It is the same in all thirds. */
export const RINGS: [radius: number, ...spans: [from: number, to: number][]][] = [
  [390, [-60, 15], [45, 60]], [570, [-60, 52]], [711, [-60, 60]], [872, [-60, -15], [15, 24], [30, 60]], [1052, [-60, 60]], [1328, [-60, 60]], [1534, [-60, 60]],
];
/** Straight lines away from the middle */
export const SPOKES: [degrees: number, from: number, to: number][] = [
  [-45, 570, 1534], [-30, 200, 1534], [-15, 390, 1534], [0, 200, 390], [0, 570, 711], [0, 1052, 1328], [15, 180, 1052], [15, 1200, 1328], [30, 260, 1534], [45, 440, 1534],
  [-58, 390, 570], [-57.8, 872, 1052], [-41, 570, 711], [-24, 711, 872], [-19.4, 872, 1052], [-38.5, 872, 960], [-26.3, 1052, 1328], [-20.6, 1328, 1438], [-11.3, 1250, 1328], [-8.8, 1328, 1534], [-7.2, 570, 711],
  [5, 1052, 1328], [10.6, 1052, 1328], [8.4, 1328, 1534], [18.1, 872, 1052], [21.9, 711, 872], [25.3, 1080, 1328], [38.8, 1052, 1140], [42.2, 1328, 1500], [43.8, 1180, 1328], [56, 1328, 1534],
];
/** Lines with corners. From one to the next they go around the middle or away from it. */
export const BENDS: [degrees: number, radius: number][][] = [
  [[-37.5, 711], [-37.5, 636], [-30, 636]], [[-40, 711], [-40, 822], [-35.5, 822], [-35.5, 790], [-30, 790]], [[-26, 872], [-26, 992], [-22, 992]], [[-21, 570], [-21, 636], [-15, 636]],
  [[-38.5, 1052], [-38.5, 1212], [-35.5, 1212], [-35.5, 1328]], [[-26.3, 1088], [-22.2, 1088], [-22.2, 1190], [-15, 1190]], [[-38, 1328], [-38, 1410], [-32.6, 1410], [-32.6, 1534]], [[-24.4, 1438], [-15, 1438]],
  [[-7.8, 1052], [-7.8, 1200], [-3, 1200], [-3, 1328]], [[5, 1210], [15, 1210]], [[18.4, 1328], [18.4, 1445], [15, 1445]], [[18.4, 1445], [24.4, 1445], [24.4, 1390], [30, 1390]], [[30, 1450], [34.7, 1450], [34.7, 1328]],
  [[25.3, 1215], [30, 1215]], [[30, 1150], [35, 1150], [35, 1052]], [[35.6, 1328], [35.6, 1240], [41, 1240], [41, 1100]], [[22.5, 1052], [22.5, 950], [25, 950]], [[30, 872], [33.1, 872], [33.1, 980], [36.9, 980], [36.9, 1052]],
  [[36.9, 980], [36.9, 800], [43, 800]], [[37.5, 950], [41, 950], [41, 711]], [[20.6, 570], [20.6, 620], [15, 620]], [[30, 470], [37.2, 470], [37.2, 570]], [[15, 480], [7.5, 480], [7.5, 570]], [[0, 640], [7.5, 640], [7.5, 711]],
  [[60, 1220], [57.8, 1220], [57.8, 1328]], [[-60, 742], [-57.8, 742], [-57.8, 711]],
];
/** A stone with a sign of the guardian of this third, without any line through it */
export const PANEL = { from: -14.7, to: 14.7, inner: 711 / FULL, outer: 1052 / FULL };

const polar = (radius: number, angle: number): Point => [Math.cos(angle) * radius, Math.sin(angle) * radius];
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Around the middle, in radians */
export function bend(radius: number, from: number, to: number): Point[] {
  const steps = Math.max(1, Math.ceil((Math.abs(to - from) * radius) / STEP));
  return Array.from({ length: steps + 1 }, (_, step) => polar(radius, from + ((to - from) * step) / steps));
}

/** Lines in meters for one third, whose middle is at the angle 0 */
export function labyrinth(radius: number): Point[][] {
  const unit = radius / FULL;
  const rings = RINGS.flatMap(([own, ...spans]) => (spans as [number, number][]).map(([from, to]) => bend(own * unit, radians(from), radians(to))));
  const spokes = SPOKES.map(([degrees, from, to]) => [polar(from * unit, radians(degrees)), polar(to * unit, radians(degrees))]);
  const bends = BENDS.map((corners) => corners.slice(1).reduce<Point[]>((line, [degrees, own], index) => {
    const [before, last] = corners[index];
    return line.concat(own === last ? bend(own * unit, radians(before), radians(degrees)).slice(1) : [polar(own * unit, radians(degrees))]);
  }, [polar(corners[0][1] * unit, radians(corners[0][0]))]));
  return [...rings, ...spokes, ...bends];
}
