/* The Lonely Tower: slabs of brown stone with blue and golden mosaics, and what the kryptis have left on them. See wizards-tower.ts */
import { METERS } from "../../space.ts";
import { middleOf, onFloor } from "../nightmare-rooms.ts";
import { COURT, HALL, type TowerFloor } from "../wizards-tower.ts";
import { Carver, circle, curve, lines, polar, type Ground, type Point } from "./carver.ts";

const JOINT = "#2e251f";
const GOLD = "#a87a24";
const BRIGHT = "#d29a34";
const BLUE = "#3f68a6";
const LIGHT_BLUE = "#7f9ec6";
const PALE = "#b4b8b8";
const SLAB = 4.6;

const turn = (degrees: number) => (degrees * Math.PI) / 180;

/** Large slabs, of which some are broken along a line from one side to the next */
function laySlabs(carver: Carver, angle: number): void {
  const { random, radius } = carver;
  carver.cover("#66544a", 160);
  carver.patches({ colors: ["#4d3e36", "#7f6b5e"], amount: 0.7, size: 7, soft: 0.95, strength: 0.7, grain: 1.3 });
  carver.patches({ colors: ["#8a776a", "#9a8a7c"], amount: 0.16, size: 2.2, soft: 0.9, strength: 0.35, grain: 0.3 });
  const count = Math.ceil((radius * 1.2) / SLAB);
  carver.at(0, 0, turn(angle), () => {
    for (let row = -count; row <= count; row++) {
      carver.groove(lines([[-count * SLAB, row * SLAB], [count * SLAB, row * SLAB]]), 0.07, JOINT);
      for (let column = -count; column <= count; column++) {
        const [x, y] = [(column + (row % 2 ? 0.5 : 0)) * SLAB, row * SLAB];
        carver.faint(random() * 0.16, () => carver.fill(lines([[x, y], [x + SLAB, y], [x + SLAB, y + SLAB], [x, y + SLAB]], true), random() < 0.5 ? "#2b211b" : "#a08c7c"));
        carver.groove(lines([[x, y], [x, y + SLAB]]), 0.07, JOINT);
        if (random() < 0.45) continue;
        const [from, to] = [random() * SLAB, random() * SLAB];
        const middle: Point = [x + SLAB * (0.3 + random() * 0.4), y + SLAB * (0.3 + random() * 0.4)];
        carver.groove(lines(random() < 0.5 ? [[x, y + from], middle, [x + to, y + SLAB]] : [[x + from, y], middle, [x + SLAB, y + to]]), 0.05, JOINT, 0.8);
      }
    }
  });
  carver.cracks({ count: Math.round(radius * 5), length: [0.6, 3.2], width: 0.045, color: JOINT });
}

/** How deep a place is in one of the shapes, in meters. Outside it is negative. */
function depthIn(shapes: Point[][]): (x: number, y: number) => number {
  const boxes = shapes.map((shape) => [0, 1].flatMap((axis) => [Math.min(...shape.map((point) => point[axis])), Math.max(...shape.map((point) => point[axis]))]));
  return (x, y) => shapes.reduce((deepest, shape, index) => {
    const [left, right, top, bottom] = boxes[index];
    if (x < left - 2 || x > right + 2 || y < top - 2 || y > bottom + 2) return deepest;
    let [isInside, nearest] = [false, Infinity];
    shape.forEach(([ax, ay], corner) => {
      const [bx, by] = shape[(corner + 1) % shape.length];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) isInside = !isInside;
      const part = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      nearest = Math.min(nearest, Math.hypot(ax + (bx - ax) * part - x, ay + (by - ay) * part - y));
    });
    return Math.max(deepest, isInside ? nearest : -nearest);
  }, -Infinity);
}

function spread(carver: Carver, { flesh, tar }: TowerFloor, at: (place: Point) => Point): void {
  const depth = depthIn(flesh.map((shape) => shape.map(at)));
  const meat = (x: number, y: number) => Math.max(0, Math.min(1, 0.62 + depth(x, y) * 0.34));
  carver.patches({ colors: ["#3c0a0c", "#8a1815"], amount: meat, size: 2.6, soft: 0.3, strength: 0.95, grain: 0.5, height: 180 });
  carver.patches({ colors: ["#a81e16", "#e2452c"], amount: (x, y) => meat(x, y) * 0.46, size: 1.1, soft: 0.4, strength: 0.85, grain: 0.17, height: 205, shine: 0.07 });
  /* it is porous like a sponge */
  carver.patches({ colors: ["#150405", "#2c0909"], amount: (x, y) => meat(x, y) * 0.32, size: 0.42, soft: 0.3, strength: 0.85, height: 120 });
  const pools = tar.map(([x, y, radius]) => [...at([x, y]), radius * METERS]);
  const black = (x: number, y: number) => Math.min(1, Math.max(0, ...pools.map(([atX, atY, radius]) => 1.3 - Math.hypot(x - atX, y - atY) / radius)));
  carver.patches({ colors: ["#0c0a0b", "#2a2627"], amount: black, size: 2.2, soft: 0.16, strength: 0.97, grain: 0.75, height: 200 });
}

/** Rows of rings that touch each other, in a golden frame. The middle of the panel is at 0, 0. */
function layPanel(carver: Carver, length: number, width: number): void {
  const frame = (inset: number) => lines([[-length / 2 + inset, -width / 2 + inset], [length / 2 - inset, -width / 2 + inset], [length / 2 - inset, width / 2 - inset], [-length / 2 + inset, width / 2 - inset]], true);
  carver.fill(frame(0), GOLD, 200);
  carver.fill(frame(0.2), PALE, 180);
  const inset = 0.45;
  const rows = Math.max(1, Math.round((width - inset * 2) / 1.7));
  const cell = (width - inset * 2) / rows;
  const columns = Math.round((length - inset * 2) / cell);
  const step = (length - inset * 2) / columns;
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [x, y] = [(column - (columns - 1) / 2) * step, (row - (rows - 1) / 2) * cell];
      for (const [size, color] of [[0.46, BLUE], [0.35, LIGHT_BLUE], [0.23, BLUE]] as const) carver.line(circle(cell * size, x, y), cell * 0.055, color);
      carver.fill(circle(cell * 0.11, x, y), BRIGHT, 210);
      carver.fill(lines([[x + step / 2 - 0.16, y + cell / 2], [x + step / 2, y + cell / 2 + 0.16], [x + step / 2 + 0.16, y + cell / 2], [x + step / 2, y + cell / 2 - 0.16]], true), BRIGHT, 210);
    }
  }
  carver.strip(frame(0.32), 0.07, BRIGHT, 0.02);
}

/** Of white marble with a ring of blue flowers around it. The radius is 1. */
function layPlate(carver: Carver, beads: number): void {
  carver.fill(circle(1), GOLD, 215);
  carver.fill(circle(0.975), PALE, 190);
  carver.around(beads, () => {
    carver.line(circle(0.045, 0.88, 0), 0.014, LIGHT_BLUE);
    carver.fill(circle(0.014, 0.88, 0), BRIGHT, 210);
  });
  for (const size of [0.79, 0.765]) carver.strip(circle(size), size > 0.77 ? 0.02 : 0.008, BRIGHT, 0.01);
  carver.around(beads / 2, () => carver.line(lines(curve([polar(0.72, -0.06), polar(0.7, 0), polar(0.72, 0.06)])), 0.012, LIGHT_BLUE));
  carver.fill(circle(0.66), "#c9ccca", 195);
}

/** A flower with eight petals in a ring of eyes, of the radius 1 */
function layRosette(carver: Carver): void {
  carver.fill(circle(1), GOLD, 200);
  carver.fill(circle(0.96), PALE, 175);
  carver.around(16, () => {
    for (const [size, color] of [[0.088, BLUE], [0.066, PALE], [0.044, LIGHT_BLUE], [0.02, PALE]] as const) carver.fill(circle(size, 0.862, 0), color);
    carver.fill(circle(0.022, ...polar(0.862, Math.PI / 16)), BRIGHT, 215);
  });
  carver.strip(circle(0.765), 0.035, BRIGHT, 0.01);
  carver.around(8, (index) => {
    /* leaves that bend to both sides, with a golden stone between them */
    for (const side of [-1, 1]) {
      const bent = (points: Point[]) => lines(curve(points.map(([x, y]): Point => [x, y * side])));
      carver.line(bent([[0.36, 0.02], [0.5, 0.15], [0.66, 0.13], [0.7, 0.02], [0.6, 0.03]]), 0.045, BLUE);
      carver.line(bent([[0.4, 0.13], [0.52, 0.25], [0.68, 0.23]]), 0.03, LIGHT_BLUE);
    }
    const stone = index % 2 === 0 ? 0.066 : 0.045;
    carver.fill(lines([[0.56 - stone, 0], [0.56, stone], [0.56 + stone, 0], [0.56, -stone]], true), BRIGHT, 215);
    carver.fill(circle(0.03, ...polar(0.4, Math.PI / 8)), BRIGHT, 215);
  });
  carver.strip(circle(0.315), 0.04, BRIGHT, 0.01);
  carver.around(6, () => carver.fill(lines(curve([[0.09, 0], [0.17, 0.07], [0.27, 0], [0.17, -0.07], [0.09, 0]]), true), BLUE));
  carver.fill(circle(0.075), BRIGHT, 215);
}

/** A band along the walls */
function frame(carver: Carver, outline: Point[], width: number): void {
  carver.strip(lines(outline, true), width * 2, "#9b9a93", 0.06);
  carver.strip(lines(outline, true), width * 2 + 0.3, GOLD, 0.03);
  carver.strip(lines(outline, true), width * 2, "#9b9a93", 0.02);
}

export function paintCourtyard(ground: Ground): void {
  const carver = new Carver(ground);
  const at = onFloor(middleOf(COURT.outline));
  laySlabs(carver, COURT.angle);
  frame(carver, COURT.outline.map(at), 1.1);
  for (const { at: place, size: [length, width], angle } of COURT.panels) carver.at(...at(place), turn(angle), () => layPanel(carver, length * METERS, width * METERS));
  for (const place of COURT.plates) carver.at(...at(place), 0, () => carver.scaled(5.7, () => layPlate(carver, 32)));
  spread(carver, COURT, at);
  for (const [x, y, radius] of COURT.grass) {
    const [middleX, middleY] = at([x, y]);
    carver.patches({ colors: ["#24380f", "#5a7a24"], amount: (placeX, placeY) => Math.max(0, 1.35 - Math.hypot(placeX - middleX, placeY - middleY) / (radius * METERS)), size: 1.8, soft: 0.4, strength: 0.9, grain: 0.14, height: 185 });
  }
  carver.finish();
}

export function paintSalon(ground: Ground): void {
  const carver = new Carver(ground);
  const at = onFloor(middleOf(HALL.outline));
  laySlabs(carver, HALL.angle);
  frame(carver, HALL.outline.map(at), 0.5);
  const [x, y, radius] = HALL.inlay;
  carver.at(...at([x, y]), 0, () => carver.scaled(radius * METERS, () => layPlate(carver, 48)));
  HALL.rosettes.forEach((place, index) => carver.at(...at(place), index * 0.3, () => carver.scaled(209 * METERS, () => layRosette(carver))));
  spread(carver, HALL, at);
  carver.finish();
}
