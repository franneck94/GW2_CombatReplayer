/*
 * The large round inlay of the Cosmic Observatory and the Harvest Temple: a cross of light paths, two broken rings
 * of dark fields and a knot of squares in the middle. The maps of both have the same one.
 * All lengths are parts of the radius.
 */
import { band, blade, Carver, circle, curve, lines, polar, type Ground, type Path, type Point } from "./carver.ts";

interface Palette {
  field: string;
  frame: string;
  inlay: string;
  /** The veins in the inlays */
  veins: [string, string];
  /** Curls are carved into the inlays, in this color. */
  curls?: string;
  dirt?: [string, string];
  /** Curved cracks in which something shines */
  glow?: string;
}

const JOINT = "#4a4238";
/** Half of the width of the paths along the axes */
const PATH = 0.043;
/** The dark fields, in one quarter, as radius and angle in degrees: the outer ones in two pairs, the inner ring in one piece on each side of the diagonal */
const OUTER: [inner: number, outer: number, from: number, to: number][] = [
  [0.765, 0.915, 8, 22.8], [0.765, 0.915, 24.2, 39], [0.765, 0.915, 51, 65.8], [0.765, 0.915, 67.2, 82],
];
const INNER: typeof OUTER = [[0.58, 0.665, 6, 22.5], [0.58, 0.665, 24, 43.5], [0.58, 0.665, 46.5, 66], [0.58, 0.665, 67.5, 84]];
/** The frames around them are this much wider, as a radius and in degrees. */
const FRAME = { out: 0.027, turn: 1.6 };

const rad = (degrees: number) => (degrees * Math.PI) / 180;

const sector = (inner: number, outer: number, from: number, to: number): Path => (context) => {
  context.moveTo(Math.cos(rad(from)) * outer, Math.sin(rad(from)) * outer);
  context.arc(0, 0, outer, rad(from), rad(to));
  context.arc(0, 0, inner, rad(to), rad(from), true);
  context.closePath();
};

const corners = (from: number, to: number): Point[] => [[from, from], [to, from], [to, to], [from, to]];

/** A line that rolls up at its end */
const curl = (size: number): Path => lines(curve([[1.5, 0.75], [0.6, 0.85], [-0.4, 0.75], [-0.85, 0], [-0.4, -0.65], [0.3, -0.5], [0.45, 0], [0.1, 0.25], [-0.15, 0.05]].map(([x, y]): Point => [x * size, y * size]), 5));

function paintMedallion(ground: Ground, { field, frame, inlay, veins, curls, dirt = ["#2e281f", "#5a5040"], glow }: Palette): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover(field);
  carver.patches({ colors: [field, frame], amount: 0.45, size: 5, soft: 0.9, strength: 0.45, grain: 1.2 });
  const inlays: Path[] = [];
  carver.scaled(radius, () => {
    const line = (path: Path, width: number) => {
      carver.strip(path, width, frame, 0.002, 215);
    };
    /* the joints between the large slabs of the field */
    for (let index = 0; index < 24; index++) {
      const angle = rad(index * 15 + 7.5);
      carver.groove(lines([[Math.cos(angle) * 0.44, Math.sin(angle) * 0.44], [Math.cos(angle) * 0.97, Math.sin(angle) * 0.97]]), 0.004, JOINT, 0.6);
    }
    for (let quarter = 0; quarter < 4; quarter++) {
      carver.at(0, 0, (quarter * Math.PI) / 2, () => {
        for (const [inner, outer, from, to] of [...OUTER, ...INNER]) {
          carver.fill(sector(inner - FRAME.out, outer + FRAME.out, from - FRAME.turn, to + FRAME.turn), frame, 215);
          carver.fill(sector(inner, outer, from, to), inlay, 165);
        }
        /* the path along the diagonal leads from the inner ring to the edge */
        for (const side of [-0.022, 0.022]) line(lines([[0.51 - side, 0.51 + side], [0.69 - side, 0.69 + side]]), 0.014);
        /* the knot: a square with a corner cut out of it, a small one in that corner, and one near the middle */
        carver.fill(lines(corners(0.16, 0.384), true), frame, 215);
        carver.fill(lines(corners(0.183, 0.362), true), inlay, 165);
        carver.fill(lines(corners(0.183, 0.292), true), frame, 215);
        carver.fill(lines(corners(0.183, 0.27), true), inlay, 165);
        carver.fill(lines(corners(0.043, 0.184), true), frame, 215);
        carver.fill(lines(corners(0.066, 0.161), true), inlay, 165);
        /* the paths along the axes, which turn into the knot */
        for (const points of [[[0.975, PATH], [0.285, PATH], [0.285, 0.16]], [[0.975, -PATH], [0.285, -PATH], [0.285, -0.16]]] as Point[][]) line(lines(points), 0.025);
      });
    }
    line(circle(0.988), 0.024);
    carver.groove(band(0.975, 1), 0.004, JOINT);
  });
  /* one pass for the veins of all dark fields */
  for (let quarter = 0; quarter < 4; quarter++) {
    for (const [inner, outer, from, to] of [...OUTER, ...INNER]) inlays.push(sector(inner * radius, outer * radius, from + quarter * 90, to + quarter * 90));
  }
  carver.within((context) => inlays.forEach((path) => path(context)), () => {
    carver.patches({ colors: veins, amount: 0.55, size: 2.2, soft: 0.5, strength: 0.75, grain: 0.35 });
    for (let index = 0; curls && index < 900; index++) {
      const [x, y] = polar(radius * (0.57 + random() * 0.36), random() * Math.PI * 2);
      carver.at(x, y, random() * 6, () => carver.groove(curl(0.4 + random() * 0.45), 0.06, curls, 0.8), random() < 0.5);
    }
  });
  carver.cracks({ count: 130, length: [0.6, 3], width: 0.05, color: JOINT });
  carver.patches({ colors: dirt, amount: 0.2, size: 9, soft: 0.9, strength: 0.35, grain: 0.8 });
  for (let index = 0; index < 8; index++) {
    const angle = random() * Math.PI * 2;
    carver.faint(0.18, () => carver.fill(circle(1 + random() * 1.5, Math.cos(angle) * radius * 0.6, Math.sin(angle) * radius * 0.6), "#3b342a"));
  }
  for (let index = 0; glow && index < 130; index++) {
    /* parts of circles, some of them behind each other */
    const [[x, y], size, start, length] = [polar(radius * Math.sqrt(random()), random() * 7), 2 + random() * 5, random() * 7, 0.5 + random() * 1.3];
    const line = curve(Array.from({ length: 7 }, (_, step): Point => {
      const [away, angle] = [size + (random() - 0.5) * 0.35, start + (step / 6) * length];
      return [x + Math.cos(angle) * away, y + Math.sin(angle) * away];
    }), 4);
    carver.fill(lines(blade(line, [0.08, 0.24 + random() * 0.2, 0.06]), true), glow, 120);
    carver.shine(lines(line), 0.1, glow, 0.16);
  }
  carver.finish();
}

/** In the warm light of the observatory */
export const paintAstral = (ground: Ground) => paintMedallion(ground, { field: "#62664a", frame: "#8f8b68", inlay: "#53523a", veins: ["#3f4230", "#6d6e50"], dirt: ["#2f3020", "#565a3a"], glow: "#2a8a72" });
/** At night above the sea of jade */
export const paintHarvest = (ground: Ground) => paintMedallion(ground, { field: "#555b68", frame: "#666d7b", inlay: "#383e4b", veins: ["#2b303c", "#565e6e"], curls: "#12151d", dirt: ["#1e232e", "#454c5a"] });
