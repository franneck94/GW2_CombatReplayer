/* The disc of Cerus: dark tiles between raised lines like the arms of a pinwheel, a pale web with roots that spreads from the middle and from the edge, and dried blood in the joints */
import { blade, Carver, circle, lines, noiseAt, polar, type Ground, type Point } from "./carver.ts";

/** In eight directions there is a line from the middle to the edge, and a second one next to it, so that the slabs between them look like the arms of a pinwheel. */
const ARMS = 8;
/** As parts of the radius */
const ASIDE = 0.2;
const RINGS = [0.17, 0.7, 0.885, 0.915];
const JOINT = "#17131a";
const EDGE = "#6b5f63";
const ROOT = "#a67f77";
const ROOTS = 11;
/** The small tiles of the slabs in meters */
const TILE = 1.75;

/** A root that gets thinner and splits up. The heading is its direction. */
function grow(random: () => number, from: Point, heading: number, length: number, width: number, found: [points: Point[], width: number][]): void {
  const points: Point[] = [from];
  let [x, y] = from;
  const steps = Math.max(3, Math.round(length / 0.9));
  for (let step = 0; step < steps; step++) {
    heading += (random() - 0.5) * 0.75;
    [x, y] = [x + Math.cos(heading) * 0.9, y + Math.sin(heading) * 0.9];
    points.push([x, y]);
    if (step > 0 && width > 0.14 && random() < 0.13) grow(random, [x, y], heading + (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5), length * (0.25 + random() * 0.35), width * 0.5, found);
  }
  found.push([points, width]);
}

export function paintTemple(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  carver.cover("#483f41");
  carver.patches({ colors: ["#2d282c", "#544a4b"], amount: 0.5, size: 6, soft: 1, strength: 0.25, grain: 0.8 });
  carver.patches({ colors: ["#4a3033", "#6b4a49"], amount: 0.35, size: 4, soft: 0.9, strength: 0.35, grain: 0.5 });
  /* each slab has a color and a direction of its own */
  carver.around(ARMS, () => {
    for (const slab of [[[0.2, 0], [0.9, 0], [0.9, -ASIDE], [0.2, -ASIDE]], [[0.24, -ASIDE], [0.88, -ASIDE], [0.76, -0.62], [0.64, -0.64]]]) {
      const outline = lines(slab.map(([x, y]): Point => [x * radius, y * radius]), true);
      const [shade, tilt] = [0.1 + random() * 0.2, random() * 0.5];
      carver.within(outline, () => {
        carver.faint(shade, () => carver.fill(outline, random() < 0.5 ? "#17141a" : "#7a6a6a"));
        carver.at(radius * 0.55, 0, tilt, () => {
          for (let step = -34; step <= 34; step++) for (const line of [[[step * TILE, -60], [step * TILE, 60]], [[-60, step * TILE], [60, step * TILE]]] as Point[][]) carver.faint(0.7, () => carver.groove(lines(line), 0.06, JOINT, 0.6));
        });
      });
    }
  });
  carver.cracks({ count: 260, length: [0.6, 5], width: 0.06, color: "#1d1a20" });
  for (const ring of RINGS) {
    carver.strip(circle(ring * radius), 0.5, EDGE, 0.1, 205);
    for (const side of [-0.36, 0.36]) carver.groove(circle(ring * radius + side), 0.16, JOINT);
  }
  carver.around(ARMS, () => {
    for (const [from, aside] of [[0.18, 0], [0.24, ASIDE]]) {
      const end = Math.sqrt(RINGS[2] ** 2 - aside ** 2);
      carver.strip(lines([[from * radius, -aside * radius], [end * radius, -aside * radius]]), 0.46, EDGE, 0.1, 205);
      for (const side of [-0.34, 0.34]) carver.groove(lines([[from * radius, side - aside * radius], [end * radius, side - aside * radius]]), 0.16, JOINT);
    }
  });
  /* dried blood in the joints */
  carver.around(ARMS * 2, () => {
    if (random() < 0.3) return;
    for (let strand = 0; strand < 4; strand++) {
      const [from, aside] = [0.6 + random() * 0.25, (random() - 0.5) * 2.6];
      const vein = Array.from({ length: 9 }, (_, step): Point => [radius * (from + ((0.995 - from) * step) / 8), aside + (random() - 0.5) * 0.8]);
      carver.fill(lines(blade(vein, [0.04, 0.2, 0.42]), true), "#7c1a1c", 175);
      carver.shine(lines(vein), 0.1, "#b3241f", 0.2);
    }
  });
  /* a pale web lies on the middle, and in clumps along the edge */
  const clump = (x: number, y: number) => Math.min(1, Math.max(0, noiseAt((Math.atan2(y, x) + 4) * 2.1, 7) * 2.6 - 0.75));
  const cover = (reach: number) => (x: number, y: number) => {
    const away = Math.hypot(x, y) / radius;
    return Math.max(reach * 1.3 - away * 4.2, (away - 0.93 + clump(x, y) * 0.11) * 6 * reach * (0.35 + clump(x, y)));
  };
  const roots: [points: Point[], width: number][] = [];
  carver.around(1, () => {
    for (let index = 0; index < ROOTS; index++) {
      const angle = ((index + random() * 0.6) / ROOTS) * Math.PI * 2;
      grow(random, polar(radius * 0.13, angle), angle, radius * (0.2 + random() * 0.36), 1 + random() * 0.8, roots);
    }
    /* fibres from the edge */
    for (let index = 0; index < 150; index++) {
      const angle = random() * Math.PI * 2;
      const [x, y] = polar(radius * 0.99, angle);
      if (random() < clump(x, y) + 0.12) grow(random, [x, y], angle + Math.PI, radius * (0.05 + random() * 0.17), 0.16 + random() * 0.3, roots);
    }
  });
  carver.patches({ colors: ["#6e5452", "#9a776f"], amount: cover(1), size: 2.6, soft: 0.4, strength: 0.8, height: 185, grain: 0.22 });
  for (const [points, width] of roots) carver.faint(0.45, () => carver.fill(lines(blade(points, [width * 2.8, width * 2, 0.1]), true), "#5b4140"));
  carver.patches({ colors: ["#8f6c66", "#c49d92"], amount: cover(0.82), size: 1.1, soft: 0.3, strength: 0.85, height: 200, grain: 0.14 });
  for (const [points, width] of roots) carver.raise(lines(blade(points, [width, width * 0.72, 0.04]), true), ROOT, 0.06, 215);
  for (const [points, width] of roots) carver.fill(lines(blade(points, [width * 0.35, width * 0.24, 0.02]), true), "#cfaba0", 240);
  carver.finish();
}
