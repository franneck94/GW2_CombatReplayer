/* The platforms of the Shattered Observatory: bronze of the dwarves on a rock, dark hexagons in a bronze frame, and slabs with crosses in a stream of energy */
import { arc, band, Carver, circle, lines, polar, polygon, type Ground, type Path, type Point } from "./carver.ts";

const BRONZE = "#8b7843";
const WORN = "#5d5130";
const JOINT = "#17110b";
const RIGHT = Math.PI / 2;

const rectangle = (fromX: number, fromY: number, toX: number, toY: number): Path => lines([[fromX, fromY], [toX, fromY], [toX, toY], [fromX, toY]], true);

/** A line that gives off light */
function lamp(carver: Carver, path: Path, width: number, color: string, strength = 1): void {
  carver.faint(0.35, () => carver.line(path, width * 2.4, color));
  carver.line(path, width, color, 150);
  carver.shine(path, width, color, strength);
}

/** Lines around a rectangle, one inside of the other */
function frames(carver: Carver, [fromX, fromY, toX, toY]: [number, number, number, number], insets: number[], width: number, color = BRONZE): void {
  for (const inset of insets) carver.strip(rectangle(fromX + inset, fromY + inset, toX - inset, toY - inset), width, color, 0.05, 215);
}

/* ---- the platform of Skorvald, in meters from its middle ---- */
const HALF = 19.3;
/** How much is cut off at each corner */
const CUT = 7.4;
const RING = 15.15;
const [FIELD_IN, FIELD_OUT] = [8.55, 12];
const DISC = 6.2;
/** Half of the angle of the lights between the diagonal ways */
const LIGHT = 0.58;
const BLUE = "#58b8ff";

function paintGlyphs(carver: Carver): void {
  const { random } = carver;
  carver.fill(circle(DISC), "#0f2c55", 110);
  carver.within(circle(DISC), () => {
    carver.patches({ colors: ["#143c74", "#2f86c8"], amount: 0.55, size: 2.4, soft: 0.8, strength: 0.7, grain: 0.4, shine: 0.35 });
    for (const size of [2, 3.3, 4.7, 6.2, 7.6]) lamp(carver, lines(polygon(4, size, 0), true), 0.09, BLUE, 0.7);
    /* a labyrinth of right angles between the squares */
    for (let index = 0; index < 64; index++) {
      const [x, y] = [(random() * 2 - 1) * DISC, (random() * 2 - 1) * DISC].map((value) => Math.round(value / 0.62) * 0.62);
      const [first, second] = [(random() < 0.5 ? -1 : 1) * (0.62 + random() * 1.4), (random() < 0.5 ? -1 : 1) * (0.62 + random())];
      const turned = ([left, top]: Point): Point => [(left - top) * Math.SQRT1_2, (left + top) * Math.SQRT1_2];
      lamp(carver, lines(([[x, y], [x + first, y], [x + first, y + second]] as Point[]).map(turned)), 0.07, BLUE, 0.55);
    }
  });
  for (const radius of [1.25, DISC - 0.15]) lamp(carver, circle(radius), 0.16, "#8fd4ff", 0.8);
}

/** The bronze plate between two corners, with x leading outwards */
function paintPanel(carver: Carver): void {
  const [inner, outer, half] = [RING - 0.3, HALF - 0.1, 5.7];
  carver.raise(rectangle(inner, -half, outer, half), WORN, 0.08, 185);
  frames(carver, [inner, -half, outer, half], [0.25, 0.75], 0.2);
  carver.fill(rectangle(inner + 1.1, -half + 1.1, outer - 1.1, half - 1.1), "#38260f", 90);
  for (let index = 0; index < 5; index++) {
    const y = (index - 2) * 1.75;
    for (const size of [0.78, 0.46]) carver.strip(lines((polygon(4, size) as Point[]).map(([x, side]): Point => [(inner + outer) / 2 + x, y + side]), true), 0.12, BRONZE, 0.03, 200);
  }
}

/** With x leading to the corner */
function paintCorner(carver: Carver): void {
  const [apex, base, half] = [16.9, 22.1, 5.2];
  const triangle = (inset: number): Point[] => [[apex + inset * 1.42, 0], [base - inset, half - inset * 2.42], [base - inset, -half + inset * 2.42]];
  carver.raise(lines(triangle(0), true), WORN, 0.08, 185);
  for (const inset of [0.18, 0.7]) carver.strip(lines(triangle(inset), true), 0.22, BRONZE, 0.05, 215);
  carver.fill(lines(triangle(1), true), "#1f5fa0", 110);
  carver.within(lines(triangle(1), true), () => {
    for (let step = 0; step < 6; step++) lamp(carver, lines([[apex + 2 + step * 0.55, -half], [apex + 2 + step * 0.55, half]]), 0.08, BLUE, 0.7);
  });
  lamp(carver, lines(triangle(1.05), true), 0.14, "#9adcff", 0.8);
}

export function paintBronze(ground: Ground): void {
  const carver = new Carver(ground);
  const { random } = carver;
  /* the dark rock that carries it, with moss near its edge */
  carver.cover("#28333a");
  carver.patches({ colors: ["#182127", "#43525a"], amount: 0.66, size: 6, soft: 0.8, strength: 0.9, grain: 0.7, height: 165 });
  carver.cracks({ count: 260, length: [1, 7], width: 0.16, reach: carver.radius * 1.3, color: "#0c1115" });
  carver.patches({ colors: ["#2f370f", "#59622a"], amount: (x, y) => 0.36 * Math.min(1, Math.max(0, (Math.hypot(x, y) - 16) / 6)), size: 4.2, soft: 0.3, strength: 0.9, grain: 0.2, height: 180 });

  const base: Point[] = [[HALF - CUT, -HALF], [HALF, -HALF + CUT], [HALF, HALF - CUT], [HALF - CUT, HALF], [-HALF + CUT, HALF], [-HALF, HALF - CUT], [-HALF, -HALF + CUT], [-HALF + CUT, -HALF]];
  carver.raise(lines(base, true), "#4a4128", 0.3, 170);
  carver.within(lines(base, true), () => {
    carver.rows({ width: HALF * 2, depth: HALF * 2, stone: [1.6, 3.2], row: 1.3, tint: () => carver.tint(44, 28, 24, 0.5), gap: 0.09 });
    carver.patches({ colors: ["#363d14", "#5f672c"], amount: 0.13, size: 4, soft: 0.4, strength: 0.7, grain: 0.2 });
  });
  carver.strip(lines(base, true), 0.35, BRONZE, 0.08);
  carver.around(4, () => paintPanel(carver));
  carver.around(4, () => paintCorner(carver), Math.PI / 4);

  carver.raise(circle(RING), "#6f5f38", 0.22, 200);
  carver.within(band(FIELD_OUT, RING), () => carver.patches({ colors: ["#4a3d20", "#978149"], amount: 0.6, size: 3.4, soft: 0.8, strength: 0.7, grain: 0.35 }));
  for (const radius of [RING - 0.2, 14.35, 12.55, FIELD_OUT]) carver.strip(circle(radius), 0.2, "#a08a50", 0.06, 220);
  for (let step = 0; step < 24; step++) carver.groove(lines([polar(14.4, step * (Math.PI / 12)), polar(RING, step * (Math.PI / 12))]), 0.07, JOINT);
  for (const radius of [13.2, 13.7]) lamp(carver, circle(radius), 0.12, "#6d9dff", 0.9);

  /* dark ways along the diagonals, and a light with a carved band on each side between them */
  carver.fill(band(FIELD_IN, FIELD_OUT), "#33291c", 130);
  carver.around(4, () => {
    for (let row = 0; row < 7; row++) {
      const y = (row - 3) * 0.86;
      for (let stone = 0; stone < 2; stone++) {
        const from = FIELD_IN + 0.1 + stone * 1.75 + (row % 2) * 0.4;
        carver.within(band(FIELD_IN, FIELD_OUT - 0.1), () => carver.fill(rectangle(from, y - 0.4, from + 1.65, y + 0.4), carver.tint(34, 26, 22, 0.5), 160 + random() * 40));
      }
    }
    for (const side of [-1, 1]) carver.strip(lines([polar(FIELD_IN, side * (Math.PI / 4 - LIGHT)), polar(FIELD_OUT, side * (Math.PI / 4 - LIGHT))]), 0.22, BRONZE, 0.05);
  }, Math.PI / 4);
  carver.around(4, () => {
    const zigzag = Array.from({ length: 25 }, (_, step) => polar(step % 2 ? 11.75 : 10.75, ((step / 24) * 2 - 1) * LIGHT * 0.94));
    for (const shift of [0, -0.4]) carver.strip(lines(zigzag.map(([x, y]): Point => [x + shift, y])), 0.16, BRONZE, 0.03, 200);
    carver.fill(lines([...Array.from({ length: 13 }, (_, step) => polar(FIELD_IN + 0.15, ((step / 12) * 2 - 1) * LIGHT * 0.95)), ...Array.from({ length: 13 }, (_, step) => polar(10.15, (1 - (step / 12) * 2) * LIGHT * 0.95))], true), "#1c4c96", 120);
    for (const radius of [8.85, 9.4, 10.05]) lamp(carver, arc(radius, -LIGHT * 0.93, LIGHT * 0.93), radius === 9.4 ? 0.09 : 0.18, radius === 9.4 ? BLUE : "#8ab4ff", 0.9);
    for (let step = 0; step < 9; step++) lamp(carver, lines([polar(8.9, ((step / 8) * 2 - 1) * LIGHT * 0.93), polar(step % 2 ? 9.4 : 10, ((step / 8) * 2 - 1) * LIGHT * 0.93)]), 0.08, BLUE, 0.8);
  });
  carver.raise(band(DISC, FIELD_IN), "#4c3a2c", 0.12, 190);
  carver.around(20, () => {
    carver.faint(0.4, () => carver.fill(lines([polar(DISC, -0.15), polar(FIELD_IN, -0.15), polar(FIELD_IN, 0.15), polar(DISC, 0.15)], true), carver.tint(32, 28, 24, 0.7)));
    carver.groove(lines([polar(DISC + 0.3, Math.PI / 20), polar(FIELD_IN - 0.3, Math.PI / 20)]), 0.08, JOINT);
  });
  for (const radius of [DISC + 0.15, 7.2, FIELD_IN - 0.12]) carver.strip(circle(radius), radius === 7.2 ? 0.1 : 0.26, "#a08a50", 0.05, 220);
  paintGlyphs(carver);
  carver.cracks({ count: 60, length: [0.8, 4], width: 0.07, reach: HALF, color: JOINT });
  carver.finish();
}

/** The pale rocks around it, or below the feet of the copies, with moss on them */
export function paintSkerry(ground: Ground, violet = 0): void {
  const carver = new Carver(ground);
  carver.cover("#83827e", 160);
  carver.patches({ colors: ["#67676a", "#aaa8a2"], amount: 0.7, size: 5, soft: 0.8, strength: 0.85, grain: 0.8, height: 170 });
  carver.cracks({ count: 90, length: [1, 7], width: 0.13, color: "#34343a" });
  if (violet > 0) carver.patches({ colors: ["#6f4a7c", "#b48ac0"], amount: violet, size: 8, soft: 0.7, strength: 0.7, grain: 1, shine: 0.12 });
  carver.patches({ colors: ["#2d350f", "#566026"], amount: 0.42, size: 3.6, soft: 0.22, strength: 0.94, grain: 0.18, height: 185 });
  carver.patches({ colors: ["#5a3a22", "#86603c"], amount: 0.12, size: 4, soft: 0.4, strength: 0.6, grain: 0.2 });
  carver.finish();
}

export const paintVioletSkerry = (ground: Ground): void => paintSkerry(ground, 0.45);

/* ---- Artsariiv, with half of its width as the unit for all places ---- */
const TRIM = "#6c5f4a";
const PANEL = "#28231f";
/** The steps of the window in the middle, in one quarter of it */
const STEPS: Point[] = [[0.803, 0.247], [0.648, 0.247], [0.648, 0.41], [0.4175, 0.41], [0.4175, 0.645], [0.253, 0.645], [0.253, 0.803]];
const EDGE = 0.803;

/** Behind the window are the Mists: dark violet clouds and stars, with hexagons of light in the glass */
function paintWindow(carver: Carver, half: number, outline: Path): void {
  const { random } = carver;
  carver.within(outline, () => {
    carver.cover("#0b0916", 120);
    carver.patches({ colors: ["#1a1330", "#4b3a72"], amount: 0.62, size: 9, soft: 0.9, strength: 0.9, grain: 1.6, shine: 0.3 });
    carver.patches({ colors: ["#3c3a58", "#9a93bd"], amount: 0.3, size: 5, soft: 0.6, strength: 0.6, grain: 0.8, shine: 0.22 });
    const size = 2.35;
    const [column, row] = [size * 1.5, size * Math.sqrt(3)];
    for (let x = -10; x <= 10; x++) {
      for (let y = -10; y <= 10; y++) {
        const [left, top] = [x * column, (y + (x % 2 ? 0.5 : 0)) * row];
        const corners = (polygon(6, size * 0.97) as Point[]).map(([dx, dy]): Point => [left + dx, top + dy]);
        carver.faint(0.35, () => carver.line(lines(corners, true), 0.05, "#7d78a4", 140));
        for (let side = 0; side < 6; side++) if (random() < 0.05) lamp(carver, lines([corners[side], corners[(side + 1) % 6]]), 0.05, "#8fe6ea", 0.35 + random() * 0.4);
      }
    }
    for (let index = 0; index < 900; index++) {
      const star = circle(0.025 + random() ** 4 * 0.12, (random() * 2 - 1) * half, (random() * 2 - 1) * half);
      carver.faint(0.4 + random() * 0.6, () => carver.fill(star, "#e6e2ff"));
      if (random() < 0.4) carver.shine(star, 0.04, "#cfd0ff", 0.6);
    }
  });
}

/** A square plate with a frame, and a labyrinth in its middle */
function paintLabyrinth(carver: Carver, half: number): void {
  const plate: [number, number, number, number] = [-half, -half, half, half];
  carver.raise(rectangle(...plate), "#5a4f3f", 0.14, 190);
  carver.within(rectangle(...plate), () => carver.patches({ colors: ["#453b2e", "#7b6d55"], amount: 0.6, size: 4, soft: 0.9, strength: 0.6, grain: 0.35 }));
  frames(carver, plate, [0.22, 0.95], 0.26, "#7b6c54");
  const field = half * 0.46;
  carver.fill(rectangle(-field, -field, field, field), "#30281e", 90);
  const step = field / 4.5;
  const bar = (fromX: number, fromY: number, toX: number, toY: number) => carver.strip(lines([[fromX * step, fromY * step], [toX * step, toY * step]]), step * 0.42, "#827256", 0.05, 215);
  carver.around(4, () => {
    bar(-4.2, 4.2, 4.2, 4.2);
    bar(-1, 1, 1, 1);
    bar(-3, 2.6, -1, 2.6); bar(1, 2.6, 3, 2.6);
    bar(-1, 1, -1, 3.2); bar(1, 1, 1, 3.2);
    bar(2.6, 3, 2.6, 1.6); bar(-2.6, 3, -2.6, 1.6);
  });
}

export function paintCosmos(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius: half } = carver;
  const at = (points: Point[]) => points.map(([x, y]): Point => [x * half, y * half]);
  const part = (fromX: number, fromY: number, toX: number, toY: number): Path => rectangle(fromX * half, fromY * half, toX * half, toY * half);
  /* one quarter after the other, each second one mirrored */
  const outline = lines(at([1, -1].flatMap((sign) => [...STEPS.map(([x, y]): Point => [x * sign, y * sign]), ...STEPS.toReversed().map(([x, y]): Point => [-x * sign, y * sign])])), true);
  carver.cover(PANEL, 140);
  carver.patches({ colors: ["#171311", "#3f3831"], amount: 0.7, size: 5, soft: 0.9, strength: 0.75, grain: 0.7, height: 145 });
  carver.cracks({ count: 260, length: [0.8, 5], width: 0.08, color: "#0a0807", reach: half * 1.4 });
  carver.around(4, () => {
    /* thin bars between the dark plates of one corner */
    for (const path of [[[0.4175, EDGE], [0.4175, 0.41], [EDGE, 0.41]], [[0.648, 0.41], [0.648, 0.247], [EDGE, 0.247]], [[0.4175, 0.645], [0.253, 0.645], [0.253, EDGE]]] as Point[][]) carver.strip(lines(at(path)), 0.26, TRIM, 0.05, 210);
    /* the frame along the edge */
    for (const [from, to] of [[0.95, 1], [EDGE, 0.856]]) {
      carver.raise(part(from, -0.6, to, 0.6), "#5f5341", 0.08, 200);
      for (const line of [0.18, 0.5, 0.82]) carver.groove(lines(at([[from + (to - from) * line, -0.6], [from + (to - from) * line, 0.6]])), 0.07, JOINT);
    }
  });
  paintWindow(carver, half, outline);
  carver.strip(outline, 0.16, TRIM, 0.05, 205);
  carver.around(4, () => carver.at(0.8 * half, 0.8 * half, 0, () => paintLabyrinth(carver, 0.2 * half)));
  carver.patches({ colors: ["#39421c", "#6a7434"], amount: (x, y) => 0.1 * Math.max(0, Math.max(Math.abs(x), Math.abs(y)) / half - 0.8) * 5, size: 3, soft: 0.4, strength: 0.6, grain: 0.2 });
  carver.finish();
}

/* ---- Arkk ---- */

/** A slab with two double lines across it, and short lines like a ladder in each of the four fields */
function paintCross(carver: Carver, size: number): void {
  const [half, line] = [size / 2 - 0.14, "#97805a"];
  const carve = (points: Point[], width: number) => carver.strip(lines(points), width, line, 0.045, 205);
  carver.fill(rectangle(-half, -half, half, half), carver.tint(28, 9, 20, 0.45), 160);
  carver.within(rectangle(-half, -half, half, half), () => {
    carver.around(4, () => {
      for (const side of [-0.32, 0.32]) carve([[0.45, side], [half * 1.5, side]], 0.11);
    }, Math.PI / 4);
    carver.around(4, () => {
      carve([[half * 0.92, -half * 0.62], [half * 0.92, half * 0.62], [half * 0.3, 0], [half * 0.92, -half * 0.62]], 0.09);
      for (const part of [0.52, 0.72]) carve([[half * part, -half * (part - 0.36)], [half * part, half * (part - 0.36)]], 0.09);
      carve([[half * 0.5, 0], [half * 0.92, 0]], 0.09);
    });
  });
}

export function paintCrosses(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius: half, random } = carver;
  /* as in the map of the platform */
  const field = half * 0.494;
  const slab = field / 2;
  const edge = field + 2.6;
  const [place, plate] = [half * 0.742, half * 0.212];
  carver.cover("#0d2a26", 100);
  /* the stream of energy flows around the field and the four plates, as light cannot be painted over */
  const stream: Path = (context) => {
    rectangle(-half, -half, half, half)(context);
    rectangle(-edge, -edge, edge, edge)(context);
    for (const x of [-place, place]) for (const y of [-place, place]) rectangle(x - plate, y - plate, x + plate, y + plate)(context);
  };
  carver.within(stream, () => {
    carver.patches({ colors: ["#072b28", "#14705e"], amount: 0.75, size: 9, soft: 0.8, strength: 0.95, grain: 0.7, shine: 0.22 });
    carver.patches({ colors: ["#03100e", "#0a211d"], amount: 0.4, size: 4, soft: 0.4, strength: 0.9, grain: 0.5 });
    carver.patches({ colors: ["#2fd0a0", "#a5ffd8"], amount: 0.24, size: 4.5, soft: 0.22, strength: 0.8, grain: 0.3, shine: 0.6 });
  });
  /* lightning runs through it */
  carver.within(stream, () => {
    for (let index = 0; index < 46; index++) {
      const start: Point = [(random() * 2 - 1) * half, (random() * 2 - 1) * half];
      let heading = random() * Math.PI * 2;
      const points = [start];
      for (let step = 0; step < 9; step++) {
        heading += (random() - 0.5) * 1.6;
        const [x, y] = points.at(-1)!;
        points.push([x + Math.cos(heading) * 1.5, y + Math.sin(heading) * 1.5]);
      }
      lamp(carver, lines(points), 0.06 + random() * 0.08, "#b8ffe6", 0.5);
    }
  });
  carver.around(4, () => {
    for (const [side, width, color] of [[half - 0.4, 0.8, "#6d5a42"], [half - 1.35, 0.25, "#a58a5c"]] as const) carver.strip(lines([[side, -half], [side, half]]), width, color, 0.08, 220);
    lamp(carver, lines([[half - 1.8, -half], [half - 1.8, half]]), 0.14, "#4dffd8", 0.9);
  });
  carver.raise(rectangle(-edge, -edge, edge, edge), "#2d2620", 0.25, 175);
  frames(carver, [-edge, -edge, edge, edge], [0.3, 1.9], 0.42, "#a07c50");
  carver.around(4, () => {
    for (let y = -edge + 1.2; y < edge - 1; y += 2.4) carver.fill(rectangle(edge - 1.55, y, edge - 0.75, y + 1.5), "#d8a765", 190);
    lamp(carver, lines([[edge - 1.75, -edge + 2], [edge - 1.75, edge - 2]]), 0.09, "#ffb870", 0.35);
  });
  for (let column = 0; column < 4; column++) for (let row = 0; row < 4; row++) carver.at((column - 1.5) * slab, (row - 1.5) * slab, 0, () => paintCross(carver, slab));
  carver.patches({ colors: ["#1a1612", "#4a4034"], amount: (x, y) => (Math.max(Math.abs(x), Math.abs(y)) < field ? 0.3 : 0), size: 6, soft: 0.8, strength: 0.4, grain: 0.4 });
  /* rounded rings on each slab, that only glow a bit until the fight needs them */
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      carver.at((column - 1.5) * slab, (row - 1.5) * slab, 0, () => {
        for (const [size, width, strength] of [[0.42, 0.5, 0.2], [0.25, 0.3, 0.16]]) {
          const ring: Path = (context) => context.roundRect(-slab * size, -slab * size, slab * size * 2, slab * size * 2, slab * size * 0.6);
          carver.faint(0.16, () => carver.line(ring, width, "#35c9b0"));
          carver.shine(ring, width * 0.6, "#2fd8c0", strength);
        }
      });
    }
  }
  /* four plates that stand in the stream, with a tower on each of them and rings of light around it */
  carver.around(4, () => carver.at(place, place, 0, () => {
    carver.raise(rectangle(-plate, -plate, plate, plate), "#26231f", 0.3, 185);
    frames(carver, [-plate, -plate, plate, plate], [0.35, 1.2], 0.3, "#8f7350");
    for (const radius of [plate * 0.55, plate * 0.72]) {
      for (let step = 0; step < 4; step++) lamp(carver, arc(radius, step * RIGHT + 0.14, (step + 1) * RIGHT - 0.14), radius > plate * 0.6 ? 0.32 : 0.16, "#4dffd8", 0.85);
    }
    for (const side of [0, 1, 2, 3]) carver.at(0, 0, side * RIGHT + RIGHT / 2, () => lamp(carver, lines([[plate * 0.86, -0.55], [plate * 1.16, 0], [plate * 0.86, 0.55]]), 0.16, "#8ffff0", 0.8));
    carver.raise(rectangle(-3, -3, 3, 3), "#4d3b4c", 0.2, 210);
  }));
  carver.cracks({ count: 120, length: [0.8, 4], width: 0.07, color: "#0b0907", reach: field });
  carver.finish();
}
