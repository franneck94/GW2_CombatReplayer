/* The rooms of the Nightmare: stony ground with red earth, and old planks around it that lead away from the middle */
import { METERS } from "../../space.ts";
import { polygonBlueprint, type Outline } from "../blueprint.ts";
import { ENSOLYSS_ROOM, MAMA_ROOM, middleOf, onFloor, SIAX_ROOM } from "../nightmare-rooms.ts";
import { arc, Carver, circle, curve, lines, polar, polygon, type Ground, type Point } from "./carver.ts";

interface Planks {
  /** Where they lead away from, in meters like all places on a floor */
  hub: Point;
  /** Where the innermost ones begin */
  start: number;
  /** Whether one lies here. Without it they are everywhere. */
  isAt?: (x: number, y: number) => boolean;
}

const GAP = "#120d09";
/** Of the wood, as hue, saturation and lightness */
const WOOD = [32, 16, 29] as const;
const [WIDTH, LENGTH] = [0.62, 7.2];

/** Rounded stones with moss between them, and dry red earth on top */
function layGround(carver: Carver, earth: number | ((x: number, y: number) => number), reach = carver.radius * 1.2): void {
  const { random } = carver;
  carver.cover("#4b534e", 135);
  carver.patches({ colors: ["#39403d", "#6b746d"], amount: 0.7, size: 6, soft: 0.9, strength: 0.85, grain: 0.6, height: 150 });
  for (let index = 0; index < reach * reach * 2.4; index++) {
    const [x, y] = polar(Math.sqrt(random()) * reach, random() * Math.PI * 2);
    const size = 0.14 + random() ** 2 * 0.34;
    carver.faint(0.35 + random() * 0.4, () => {
      const corners = polygon(7, size, random()).map(([dx, dy]): Point => { const own = 0.7 + random() * 0.5; return [x + dx * own * 1.15, y + dy * own]; });
      carver.fill(lines(corners.map(([left, top]): Point => [left + size * 0.16, top + size * 0.18]), true), "#262c29", 110);
      carver.fill(lines(corners, true), carver.tint(135, 7, 42, 0.5), 175 + random() * 50);
    });
  }
  carver.patches({ colors: ["#5f6b4c", "#8a9470"], amount: 0.14, size: 4, soft: 0.7, strength: 0.55, grain: 0.2 });
  carver.patches({ colors: ["#33251d", "#614639"], amount: earth, size: 6.5, soft: 0.4, strength: 0.86, grain: 0.16, height: 150 });
  carver.patches({ colors: ["#4a3229", "#6f4d3d"], amount: (x, y) => (typeof earth === "number" ? earth : earth(x, y)) * 0.5, size: 3, soft: 0.7, strength: 0.5, grain: 0.14 });
}

/** One plank along x, that is a bit wider at its outer end */
function layPlank(carver: Carver, from: number, to: number, share: number): void {
  const { random } = carver;
  const [narrow, wide] = [from, to].map((away) => Math.min(WIDTH * 0.62, away * share * 0.47));
  const skew = () => (random() - 0.5) * 0.4;
  const shape = (more: number): Point[] => [[from - more, -narrow - more], [to + more, -wide - more], [to + more, wide + more], [from - more, narrow + more]];
  const corners = shape(0);
  corners.forEach((corner) => (corner[0] += skew()));
  carver.faint(0.75, () => carver.fill(lines(shape(0.07), true), GAP, 40));
  const [hue, saturation, lightness] = WOOD;
  carver.fill(lines(corners, true), carver.tint(hue, saturation, lightness, 0.7), 150 + random() * 85);
  /* light falls on one edge, and the grain of the wood */
  carver.faint(0.35, () => carver.line(lines([[from, -narrow * 0.86], [to, -wide * 0.86]]), 0.06, "#b7a58a"));
  for (let index = 0; index < 4; index++) {
    const [start, side] = [from + random() * (to - from) * 0.5, (random() - 0.5) * 1.5];
    const end = Math.min(to, start + (to - from) * (0.3 + random() * 0.5));
    carver.faint(0.3 + random() * 0.3, () => carver.line(lines([[start, side * narrow * 0.9], [end, side * wide * 0.9]]), 0.04, random() < 0.4 ? "#a7957a" : GAP));
  }
}

/** Rows of planks around the hub. Their inner ends lie on what is there, and are not in one line. */
function layPlanks(carver: Carver, { hub: [hubX, hubY], start, isAt }: Planks): void {
  const { radius, random } = carver;
  const rows = Math.ceil((radius * 1.6 + Math.hypot(hubX, hubY) - start) / LENGTH);
  carver.at(hubX, hubY, 0, () => {
    for (let row = rows - 1; row >= 0; row--) {
      const from = start + row * LENGTH;
      const count = Math.round(((from + LENGTH / 2) * Math.PI * 2) / WIDTH);
      const shift = random();
      carver.around(count, (index) => {
        const inner = Math.max(0.5, from - random() ** 2 * 2.8);
        const [x, y] = polar(from + LENGTH * 0.4, shift + (index / count) * Math.PI * 2);
        if (isAt && !isAt(hubX + x, hubY + y)) return;
        layPlank(carver, inner, from + LENGTH * (0.94 + random() * 0.2), (Math.PI * 2) / count);
      }, shift);
    }
  });
}

/** Whether a place on the floor is in one of these parts of the game */
function inside(middle: Point, ...parts: Outline[]): (x: number, y: number) => boolean {
  const grounds = parts.map((part) => polygonBlueprint(part));
  return (x, y) => grounds.some((ground) => ground.isGround(middle[0] + x / METERS, middle[1] - y / METERS));
}

/** Loose straw, more of it near the places */
function strew(carver: Carver, places: [place: Point, reach: number][], count: number): void {
  const { random } = carver;
  const near = (x: number, y: number) => Math.max(...places.map(([place, reach]) => 1 - Math.hypot(x - place[0], y - place[1]) / reach));
  carver.patches({ colors: ["#5d5130", "#94834f"], amount: (x, y) => Math.min(0.56, Math.max(0, near(x, y)) * 0.95), size: 3.4, soft: 0.55, strength: 0.75, grain: 0.13, height: 165 });
  for (let index = 0; index < count; index++) {
    const [place, reach] = places[index % places.length];
    const [dx, dy] = polar(Math.sqrt(random()) * reach * 0.95, random() * Math.PI * 2);
    const turn = random() * Math.PI;
    const [x, y] = [place[0] + dx, place[1] + dy];
    const [endX, endY] = polar(0.2 + random() * 0.45, turn);
    carver.faint(0.4 + random() * 0.4, () => carver.line(lines([[x, y], [x + endX, y + endY]]), 0.045, random() < 0.6 ? "#a8955c" : "#6c5d33"));
  }
}

/** A flat heap of scrap: rings, plates and pipes of black iron, some of it rusty */
function heapScrap(carver: Carver, [x, y]: Point, size: number): void {
  const { random } = carver;
  carver.at(x, y, 0, () => {
    carver.patches({ colors: ["#15130f", "#2f2a22"], amount: (left, top) => 0.72 * (1 - Math.hypot(left - x, top - y) / size), size: 2.2, soft: 0.3, strength: 0.9, grain: 0.3, height: 170 });
    for (let index = 0; index < 90; index++) {
      const [left, top] = polar(Math.sqrt(random()) * size * 0.86, random() * Math.PI * 2);
      const own = 0.3 + random() ** 2 * 0.8;
      const color = random() < 0.24 ? carver.tint(22, 40, 20, 0.5) : carver.tint(200, 7, 15, 0.8);
      carver.at(left, top, random() * 6, () => {
        const kind = random();
        if (kind < 0.42) carver.strip(random() < 0.3 ? arc(own * 0.6, 0, 4) : circle(own * 0.6), own * 0.28, color, 0.05);
        else if (kind < 0.74) carver.raise(lines([[-own, -own * 0.5], [own * 0.8, -own * 0.6], [own, own * 0.4], [-own * 0.7, own * 0.55]], true), color, 0.08);
        else carver.strip(lines([[-own * 1.4, 0], [own * 1.4, 0]]), own * 0.24, color, 0.06);
      });
    }
  });
}

/** The hall of MAMA, with straw in the west and two heaps of scrap in the middle */
export function paintBarn(ground: Ground): void {
  const carver = new Carver(ground);
  const middle = middleOf(MAMA_ROOM.outline);
  const at = onFloor(middle);
  layGround(carver, 0.5);
  const hub = at(MAMA_ROOM.hub);
  layPlanks(carver, { hub, start: 13.6, isAt: inside(middle, MAMA_ROOM.boards, MAMA_ROOM.northBoards) });
  carver.patches({ colors: ["#33251d", "#5b4437"], amount: 0.2, size: 5.5, soft: 0.5, strength: 0.8, grain: 0.2, height: 160 });
  strew(carver, [[at([2560, 6420]), 17], [at([2900, 5950]), 13], [at([3130, 6850]), 10], [at([3700, 5350]), 8], [at([4540, 5250]), 7]], 5200);
  for (const heap of MAMA_ROOM.heaps) heapScrap(carver, at(heap), 8.4);
  carver.finish();
}

/** The pit of Siax. The planks end around bare ground, which leads out in the south and to the passage in the north. */
export function paintPit(ground: Ground): void {
  const carver = new Carver(ground);
  const middle = middleOf(SIAX_ROOM.outline);
  const at = onFloor(middle);
  const isEarth = inside(middle, SIAX_ROOM.earth);
  layGround(carver, 0.46);
  layPlanks(carver, { hub: at(SIAX_ROOM.hub), start: 12.2, isAt: (x, y) => !isEarth(x, y) });
  /* the way in has planks across the room */
  const [doorX, doorY] = at([1604, -1130]);
  for (let index = -11; index <= 11; index++) carver.at(doorX + index * 0.6, doorY - 4, Math.PI / 2, () => layPlank(carver, 0.4 + carver.random(), 5.2 + carver.random() * 2, 0.9));
  carver.patches({ colors: ["#33251d", "#5b4437"], amount: 0.16, size: 5, soft: 0.5, strength: 0.8, grain: 0.2, height: 160 });
  strew(carver, [[at([1080, -3830]), 9], [at([2520, -3950]), 11], [at([1600, -1400]), 8]], 1900);
  carver.finish();
}

/** One twig with a few smaller ones, as points on the floor */
function twig(random: () => number, start: Point, heading: number, length: number): Point[][] {
  const points: Point[] = [start];
  let turn = heading;
  const parts: Point[][] = [];
  for (let step = 0; step < 5; step++) {
    turn += (random() - 0.5) * 1.1;
    const [x, y] = points.at(-1)!;
    const next: Point = [x + (Math.cos(turn) * length) / 5, y + (Math.sin(turn) * length) / 5];
    points.push(next);
    if (step > 0 && step < 4 && random() < 0.75) {
      const side = turn + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.6);
      const own = length * (0.16 + random() * 0.2);
      const [dx, dy] = polar(own, side);
      const [endX, endY] = polar(own * 0.8, side + (random() - 0.5));
      parts.push(curve([next, [next[0] + dx, next[1] + dy], [next[0] + dx + endX, next[1] + dy + endY]], 4));
    }
  }
  return [curve(points, 4), ...parts];
}

/** The last room: a ring of dead twigs between the ground and the planks along the wall */
export function paintHeart(ground: Ground): void {
  const carver = new Carver(ground);
  const { random, radius } = carver;
  const [inner, outer] = ENSOLYSS_ROOM.twigs.map((value) => value * METERS);
  layGround(carver, (x, y) => Math.min(0.55, 0.66 - 0.25 * (Math.hypot(x, y) / inner)));
  layPlanks(carver, { hub: [0, 0], start: ENSOLYSS_ROOM.planks * METERS });
  const inRing = (x: number, y: number) => {
    const away = Math.hypot(x, y);
    return Math.max(0, Math.min(1, (away - inner + 1.5) / 3.4, (outer + 0.8 - away) / 3));
  };
  carver.patches({ colors: ["#161b1c", "#374141"], amount: inRing, size: 3, soft: 0.35, strength: 0.94, grain: 0.35, height: 120 });
  const colors = ["#6d7a73", "#56645f", "#7a7382", "#46524f", "#8d958a"];
  for (let index = 0; index < 950; index++) {
    const angle = random() * Math.PI * 2;
    const away = inner + 0.6 + random() ** 0.8 * (Math.min(radius, outer + 2.6) - inner);
    const heading = angle + (random() < 0.62 ? Math.PI : 0) + (random() - 0.5) * 2.2;
    const [stem, ...sides] = twig(random, polar(away, angle), heading, 2.2 + random() * 3.4);
    const color = colors[Math.floor(random() * colors.length)];
    const width = 0.07 + random() * 0.07;
    carver.faint(0.6, () => carver.line(lines(stem.map(([x, y]): Point => [x + 0.09, y + 0.11])), width * 1.5, "#0c1010"));
    carver.faint(0.6 + random() * 0.35, () => {
      carver.line(lines(stem), width, color, 215);
      for (const side of sides) carver.line(lines(side), width * 0.6, color, 200);
    });
  }
  carver.finish();
}
