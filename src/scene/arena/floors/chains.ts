/* The grounds of the Hall of Chains that belong to the river of souls and the three statues: snow, a round dais of stone, sand below ruins, and black metal around a frozen pool. */
import { METERS } from "../../space.ts";
import { arc, blade, Carver, circle, curve, lines, noiseAt, polar, type Ground, type Point } from "./carver.ts";

const meters = (points: Point[]): Point[] => points.map(([east, south]) => [east * METERS, south * METERS]);
const part = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/** Blue snow that the wind has drawn into low waves. Before the walls in the north the earth looks out of it, and at the edge the rock. */
export function paintSnowHill(ground: Ground): void {
  const carver = new Carver(ground);
  const away = (x: number, y: number) => Math.hypot((x + 6) / 50, (y - 4) / 36);
  carver.pixels(1400, (x, y) => {
    const bend = noiseAt(x / 21 + 3, y / 21 + 9);
    const large = noiseAt(x / 11 + bend * 0.7, y / 11 + 5);
    /* the wind comes from the northwest */
    const [along, across] = [(x + y) * 0.7, (y - x) * 0.7 + bend * 9];
    const waves = noiseAt(along / 13 + 7, across / 2.2) * 0.6 + noiseAt(along / 5 + 2, across / 0.85 + 4) * 0.4;
    const fine = noiseAt(x / 1.1, y / 1.1);
    const light = 0.4 + large * 0.12 + waves * 0.16 + fine * 0.045;
    const ice = part(noiseAt(x / 8 + 31, y / 8 + 17), 0.62, 0.92) * 0.34;
    return [light * (0.9 - ice * 0.3), light * (1.05 - ice * 0.04), light * (1.24 + ice * 0.08), 0.32 + waves * 0.34 + large * 0.16 + fine * 0.05];
  });
  const isEarth = (x: number, y: number) => part(-y - 13 - part(Math.abs(x + 13), 12, 40) * -9, 0, 9) * 0.75 + part(-x - 40 - y * 0.4, 0, 14) * 0.4 * part(-y, 0, 10);
  carver.patches({ colors: ["#1c1b1a", "#45403a"], amount: isEarth, size: 6, soft: 0.45, strength: 0.9, height: 120, grain: 0.6 });
  carver.patches({ colors: ["#1d272d", "#485761"], amount: (x, y) => part(away(x, y), 0.86, 1.12) * part(y, -8, 4) * 0.8, size: 5, soft: 0.3, strength: 0.92, height: 110, grain: 0.7 });
  carver.patches({ colors: ["#2f3a45", "#5c6b7c"], amount: 0.2, size: 3.4, soft: 0.6, strength: 0.5, height: 128, grain: 0.35 });
  carver.patches({ colors: ["#8ea6c4", "#b3c7de"], amount: 0.2, size: 6, soft: 0.9, strength: 0.4, grain: 0.8 });
  carver.finish();
}

/** In inches from the middle: the disc of ice and the two steps around it */
const ICE = 215;
const STEPS = [560, 690];
/** The plates with four discs each, as their angle and their distance from the middle */
const PLATES: [angle: number, distance: number][] = [[-60, 988], [22, 1008], [119, 1010], [201, 989]];

/** Stones in rings, each one with a color of its own */
function paintRings(carver: Carver, from: number, to: number, row: number, tint: () => string): void {
  for (let inner = from; inner < to; inner += row) {
    const middle = inner + row / 2;
    const count = Math.max(8, Math.round((Math.PI * 2 * middle) / (row * 2.1)));
    const start = carver.random() * Math.PI;
    for (let index = 0; index < count; index++) {
      const [left, right] = [start + (index / count) * Math.PI * 2, start + ((index + 1) / count) * Math.PI * 2];
      carver.line(arc(middle, left + 0.035 / middle, right - 0.035 / middle), row - 0.05, tint(), 145 + carver.random() * 40);
    }
  }
}

/** A curb of three pale lines, which is lit from above */
function paintCurb(carver: Carver, radius: number, size: number): void {
  carver.line(circle(radius), size * 2.1, "#1c2228", 120);
  for (const [away, width, color, height] of [[-0.62, 0.34, "#74838e", 190], [0, 0.42, "#9fb0bb", 225], [0.62, 0.34, "#7d8c97", 190]] as const) carver.line(circle(radius + away * size), width * size, color, height);
}

/** The dais of the Eater of Souls: old gray blue stones, two pale steps around a disc of ice, and four plates to throw spirits on */
export function paintSoulDais(ground: Ground): void {
  const carver = new Carver(ground);
  const edge = carver.radius + 1;
  carver.cover("#1a2128", 95);
  paintRings(carver, ICE * METERS, STEPS[0] * METERS, 0.72, () => carver.tint(212, 15, 23, 0.3));
  paintRings(carver, STEPS[0] * METERS, STEPS[1] * METERS, 0.8, () => carver.tint(212, 14, 26, 0.26));
  paintRings(carver, STEPS[1] * METERS, edge, 0.86, () => carver.tint(212, 15, 22, 0.34));
  /* the relief below the stones divides it into twelve parts */
  carver.around(12, () => {
    carver.groove(lines([[STEPS[1] * METERS + 1, 0], [edge, 0]]), 0.16, "#0b0f12", 0.7);
    carver.faint(0.22, () => carver.fill(lines([[21, -1.9], [33.4, -3.3], [33.4, 3.3], [21, 1.9]], true), "#8494a2"));
    carver.groove(lines([[21, -1.9], [33.4, -3.3], [33.4, 3.3], [21, 1.9]], true), 0.1, "#0d1114", 0.6);
  }, Math.PI / 12);
  carver.cracks({ count: 260, length: [0.8, 5], width: 0.08, color: "#07090b", reach: edge });
  carver.patches({ colors: ["#141a21", "#2e3a46"], amount: 0.55, size: 5, soft: 0.8, strength: 0.8, grain: 0.5 });
  carver.patches({ colors: ["#4d5e70", "#7689a0"], amount: 0.26, size: 2.6, soft: 0.6, strength: 0.5, grain: 0.3 });
  carver.patches({ colors: ["#3b3527", "#5b533c"], amount: 0.13, size: 4.4, soft: 0.6, strength: 0.4, grain: 0.3 });
  for (const radius of STEPS) paintCurb(carver, radius * METERS, 0.66);
  for (const [angle, distance] of PLATES) {
    const [x, y] = polar(distance * METERS, (angle * Math.PI) / 180);
    carver.at(x, y, (angle * Math.PI) / 180, () => {
      const frame = (size: number) => lines([[-4.7 - size, -5.2 - size], [4.7 + size, -5.2 - size], [4.7 + size, 5.2 + size], [-4.7 - size, 5.2 + size]], true);
      carver.fill(frame(0.5), "#1a2027", 150);
      carver.within(frame(0.5), () => carver.patches({ colors: ["#141a20", "#303b45"], amount: 0.6, size: 2.6, soft: 0.8, strength: 0.7, grain: 0.3 }));
      carver.line(frame(0.45), 0.2, "#7d8c97", 225);
      carver.groove(frame(0), 0.13, "#07090b", 0.9);
      for (const [east, south] of [[-2.3, -2.5], [2.3, -2.5], [2.3, 2.5], [-2.3, 2.5]]) {
        carver.fill(circle(1.62, east, south), "#28313a", 170);
        carver.groove(circle(1.62, east, south), 0.14, "#07090b", 0.95);
        carver.faint(0.6, () => carver.line(circle(1.42, east, south), 0.08, "#8494a0", 210));
        for (let spoke = 0; spoke < 5; spoke++) carver.faint(0.5, () => carver.line(lines([[east, south], [east + Math.cos(spoke * 1.257 + angle) * 1.3, south + Math.sin(spoke * 1.257 + angle) * 1.3]]), 0.07, "#0a0d10", 120));
      }
    });
  }
  carver.fill(circle(ICE * METERS), "#8fa9c4", 175);
  carver.within(circle(ICE * METERS), () => {
    carver.patches({ colors: ["#7793b1", "#b6cbdd"], amount: 0.7, size: 2.8, soft: 0.9, strength: 0.75, grain: 0.7 });
    carver.patches({ colors: ["#d5e3ee", "#eef5fa"], amount: 0.2, size: 1.7, soft: 0.8, strength: 0.6, grain: 0.3 });
    carver.cracks({ count: 14, length: [0.8, 3], width: 0.05, color: "#55718e", reach: 4.6 });
  });
  paintCurb(carver, ICE * METERS + 0.25, 0.3);
  carver.finish();
}

/** The maze below the hall of Dhuum: bare sand between the two long walls, and dark rubble with patches of sand in it elsewhere */
export function paintMaze(ground: Ground): void {
  const carver = new Carver(ground);
  carver.pixels(1500, (x, y) => {
    const [large, middle, fine] = [noiseAt(x / 14 + 3, y / 14), noiseAt(x / 3.4, y / 3.4 + 8), noiseAt(x / 0.7 + 4, y / 0.7)];
    const ripple = noiseAt((x + y * 0.4) / 1.2 + large * 3, (y - x * 0.4) / 6);
    const grit = noiseAt(x / 0.28, y / 0.28 + 3);
    const light = 0.2 + large * 0.09 + middle * 0.09 + fine * 0.07 + ripple * 0.03 + grit * 0.05;
    return [light * 1.05, light * 0.96, light * 0.76, 0.28 + ripple * 0.2 + fine * 0.22 + grit * 0.2];
  });
  /* the band is turned a bit, like the walls */
  const beside = (x: number, y: number) => { const across = y - 2 - (x - 10) * 0.21; return part(across > 0 ? across - 15 : -across - 15, 0, 5); };
  carver.patches({ colors: ["#14110f", "#3f372d"], amount: (x, y) => 0.12 + beside(x, y) * 0.5, size: 5.4, soft: 0.22, strength: 0.94, height: 168, grain: 0.42 });
  carver.patches({ colors: ["#0e0c0b", "#2c2620"], amount: (x, y) => beside(x, y) * 0.32, size: 2.2, soft: 0.2, strength: 0.9, height: 205, grain: 0.26 });
  carver.patches({ colors: ["#1b2024", "#454b50"], amount: (x, y) => part(Math.max(Math.abs(x - 14) - 42, Math.abs(y) - 60), 0, 16) * 0.75, size: 6, soft: 0.5, strength: 0.9, height: 140, grain: 0.7 });
  carver.patches({ colors: ["#5d5442", "#8b7e62"], amount: 0.14, size: 2.6, soft: 0.6, strength: 0.4, grain: 0.3 });
  carver.finish();
}

/** Of Death's Landing, in inches from its middle */
export const POOL: Point[] = [
  [-1660, -90], [-1560, -420], [-1330, -700], [-1000, -840], [-640, -860], [-100, -840], [330, -850], [430, -1000], [680, -1070], [930, -960], [1010, -700], [990, -300],
  [980, 300], [1010, 660], [900, 930], [660, 1020], [420, 930], [300, 740], [-200, 720], [-700, 690], [-1100, 610], [-1420, 390], [-1600, 150],
];

/** Death's Landing: black metal with fine ridges around a pool of pale blue ice */
export function paintLanding(ground: Ground): void {
  const carver = new Carver(ground);
  carver.cover("#0f1315", 150);
  carver.patches({ colors: ["#07090a", "#1f2629"], amount: 0.6, size: 6, soft: 0.8, strength: 0.7, grain: 0.7 });
  const pool = curve([...meters(POOL), meters(POOL)[0]], 6);
  for (let line = 1; line <= 9; line++) carver.faint(0.75 - line * 0.05, () => carver.line(lines(pool.map(([x, y]): Point => [x * (1 + line * 0.035), y * (1 + line * 0.055)]), true), 0.2, line % 3 ? "#262f33" : "#3a454a", 205));
  /* spirals and thorns towards the tips */
  for (const [east, south] of [[-1330, -1270], [-1500, 1060], [1330, -1180], [1270, 1220], [-1980, -160]]) {
    for (let turn = 0; turn < 4; turn++) carver.faint(0.8, () => carver.line(arc(0.9 + turn * 1.05, turn * 0.9, turn * 0.9 + 4.9, east * METERS, south * METERS), 0.2, "#364146", 210));
  }
  carver.fill(lines(pool, true), "#6f9cc6", 160);
  carver.within(lines(pool, true), () => {
    carver.patches({ colors: ["#4d7cab", "#86b1d6"], amount: 0.7, size: 11, soft: 0.95, strength: 0.7, grain: 5 });
    carver.patches({ colors: ["#a5c8e4", "#cfe3f2"], amount: 0.13, size: 5, soft: 0.9, strength: 0.4, grain: 0.7 });
    for (const [from, to] of [[[-30, 8], [-8, -4]], [[-4, 14], [14, 2]], [[4, -14], [19, -8]]] as [Point, Point][]) carver.faint(0.25, () => carver.fill(lines(blade([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 1.5], to], [0.1, 0.5, 0.1]), true), "#d8e8f4"));
  });
  carver.line(lines(pool, true), 0.55, "#050607", 215);
  carver.line(lines(pool, true), 0.16, "#48565c", 235);
  carver.finish();
}
