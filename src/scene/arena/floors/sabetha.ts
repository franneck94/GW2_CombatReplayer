/* The platform of Sabetha: an octagon of riveted steel plates with moss between them, and around it wooden planks in a frame of steel */
import { Carver, circle, lines, polygon, type Ground, type Point } from "./carver.ts";

const SIDES = 8;
const HALF = Math.PI / SIDES;
/** The octagon is turned a bit. */
export const TURN = 0.096;
/** How far the sides of both octagons are from the middle */
export const [STEEL, OUTER] = [19.85, 28.05];
const FRAME = OUTER - 0.55;
const JOINT = "#37371c";
const RIVET = "#8894a6";
/** Large plates that somebody has put over holes: their place, size and direction */
const COVERS: [x: number, y: number, width: number, depth: number, turn: number][] = [
  [-5.1, -14.1, 6.1, 4.2, 0.03], [8.6, -9.2, 4.6, 6, 0.42], [14.3, 0.8, 4.2, 6.3, -0.27], [2.2, 2.4, 6.2, 4.2, -0.38], [-6, 7.8, 5.5, 4, -0.24], [4.1, 14, 4.2, 5.4, 0.5], [-14, -1.8, 3.5, 5.2, 0.05],
];
const BOARDS: [x: number, y: number, turn: number][] = [[-12.2, -11.1, 1.5], [-14, -8.6, 1.05], [-14.9, -8.3, 1.05], [4.9, -2.9, -0.6], [6.8, -1.9, -0.9], [7.2, 0.7, -1], [12.2, 6.7, 0.75], [11.3, 9.3, 0.45], [-10, 13.7, 0.6]];

function paintRivets(carver: Carver, width: number, depth: number, step: number): void {
  const places: Point[] = [];
  for (const side of [-1, 1]) {
    for (let x = -width / 2 + 0.2; x <= width / 2 - 0.19; x += (width - 0.4) / Math.max(1, Math.round((width - 0.4) / step))) places.push([x, side * (depth / 2 - 0.2)]);
    for (let y = -depth / 2 + 0.2; y <= depth / 2 - 0.19; y += (depth - 0.4) / Math.max(1, Math.round((depth - 0.4) / step))) places.push([side * (width / 2 - 0.2), y]);
  }
  for (const [x, y] of places) {
    carver.fill(circle(0.09, x + 0.035, y + 0.035), "rgba(6, 9, 14, 0.75)");
    carver.fill(circle(0.075, x, y), RIVET, 250);
  }
}

const rectangle = (width: number, depth: number) => lines([[-width / 2, -depth / 2], [width / 2, -depth / 2], [width / 2, depth / 2], [-width / 2, depth / 2]], true);

function paintPlates(carver: Carver, reach: number): void {
  const column = 2.28;
  carver.fill(circle(reach * 1.1), JOINT, 60);
  for (let x = -reach - column; x < reach + column; x += column) {
    for (let y = -reach - carver.random() * 3; y < reach; ) {
      const depth = 1.3 + carver.random() * 1.6;
      const isHalved = carver.random() < 0.12;
      carver.at(x + column / 2, y + depth / 2, 0, () => {
        carver.fill(rectangle(column - 0.09, depth - 0.09), carver.tint(234, 14, 43, 0.3), 165 + carver.random() * 40);
        if (isHalved) carver.groove(lines([[0, -depth / 2], [0, depth / 2]]), 0.07, JOINT);
        paintRivets(carver, column, depth, 1.3);
      });
      y += depth;
    }
  }
  carver.patches({ colors: ["#474f78", "#6d78a0"], amount: 0.42, size: 1.6, soft: 0.8, strength: 0.3, grain: 0.35 });
  carver.patches({ colors: ["#4a3f3c", "#8b6b58"], amount: 0.1, size: 1.5, soft: 0.6, strength: 0.5, grain: 0.3 });
  carver.patches({ colors: ["#566a20", "#8ea03a"], amount: 0.05, size: 1.1, soft: 0.5, strength: 0.35, grain: 0.3 });
}

function paintBeam(carver: Carver, from: Point, to: Point, width: number): void {
  carver.strip(lines([from, to]), width, "#626b7e", 0.14);
  const [length, angle] = [Math.hypot(to[0] - from[0], to[1] - from[1]), Math.atan2(to[1] - from[1], to[0] - from[0])];
  carver.at(...from, angle, () => {
    for (let along = 0.4; along < length; along += 0.8) {
      for (const side of [-1, 1]) carver.fill(circle(0.1, along + (side * 0.8) / 4, side * width * 0.27), "#7f8c9f", 250);
    }
  });
}

/** One of the eight sides, with x leading outwards */
function paintPlanks(carver: Carver, inner: number, outer: number): void {
  const wide = Math.tan(HALF);
  carver.within(lines([[inner, -inner * wide], [outer, -outer * wide], [outer, outer * wide], [inner, inner * wide]], true), () => {
    carver.fill(rectangle(outer * 3, outer * 3), "#231a10", 50);
    carver.at((inner + outer) / 2, 0, 0, () => {
      carver.rows({ width: outer - inner + 2, depth: outer * wide * 2 + 1, stone: [3, 8], row: 0.82, gap: 0.06, tint: () => carver.tint(17 + carver.random() * 9, 36, 43, 0.3) });
      /* some of them are missing or loose */
      for (let index = 0; index < 3; index++) {
        const [x, y, length] = [(carver.random() - 0.5) * 4, (carver.random() - 0.5) * outer * wide * 1.6, 1.5 + carver.random() * 3];
        carver.at(x, y, 0, () => carver.fill(rectangle(length, 0.78), "#1d150d", 40));
        carver.at(x + 0.5, y + 1.6 + carver.random(), (carver.random() - 0.5) * 0.6, () => carver.raise(rectangle(3.4, 0.7), carver.tint(20, 32, 40, 0.25), 0.1));
      }
    });
  });
}

/** A round plate with a pane of glass, where the cannons shoot at */
function paintTarget(carver: Carver): void {
  carver.raise(circle(4), "#626b7e", 0.2);
  carver.fill(circle(3.65), "#7f5236", 150);
  carver.around(26, () => carver.groove(lines([[2.3, 0], [3.65, 0]]), 0.06, "#2a1d10"));
  carver.raise(circle(2.35), "#68748a", 0.12);
  carver.around(24, () => carver.fill(circle(0.1, 2.08), "#3d4a58"));
  carver.fill(circle(1.8), "#2a4c4a", 170);
  for (const shift of [-1, -0.2, 0.6]) carver.line(lines([[shift, -1.3], [shift + 0.6, 0], [shift, 1.3]]), 0.36, "#6a9f94", 220);
}

export function paintSabetha(ground: Ground): void {
  const carver = new Carver(ground);
  carver.cover("#2a2118", 60);
  carver.at(0, 0, TURN, () => {
    carver.around(SIDES, () => paintPlanks(carver, STEEL, OUTER));
    carver.within(lines(polygon(SIDES, STEEL / Math.cos(HALF), HALF), true), () => {
      paintPlates(carver, STEEL * 1.1);
      for (const [x, y, width, depth, turn] of COVERS) {
        carver.at(x, y, turn, () => {
          carver.raise(rectangle(width, depth), carver.tint(226, 12, 46, 0.2), 0.16);
          paintRivets(carver, width, depth, 0.95);
        });
      }
    });
    carver.around(SIDES, () => {
      const [near, far] = [STEEL / Math.cos(HALF), FRAME / Math.cos(HALF)];
      paintBeam(carver, [near, 0], [far, 0], 0.6);
      const next = (radius: number): Point => [Math.cos(HALF * 2) * radius, Math.sin(HALF * 2) * radius];
      paintBeam(carver, [near, 0], next(near), 0.9);
      paintBeam(carver, [far, 0], next(far), 0.9);
    }, HALF);
    for (const [x, y, turn] of BOARDS) carver.at(x, y, turn, () => carver.raise(rectangle(4.4, 0.55), carver.tint(31, 34, 51, 0.2), 0.14));
    carver.around(4, () => carver.at(OUTER, 0, 0, () => carver.scaled(1.1, () => paintTarget(carver))));
  });
  carver.finish();
}
