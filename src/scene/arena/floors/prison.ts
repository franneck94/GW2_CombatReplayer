/* The round platforms of Deimos, both with a border of iron thorns: worn gray stone in the Bastion of the Penitent, and scales of rock below red veils in his own realm */
import { createNoise } from "../random.ts";
import { blade, Carver, circle, lines, noiseAt, polar, type Ground, type Point } from "./carver.ts";

const THORNS = 40;
/** Of the ring that holds them, in meters */
const RING = 0.55;
/** Half of a thorn along x, which leads outwards: from the ring over the gap between two of them to its tip */
const THORN: Point[] = [[0.1, 2.3], [-0.35, 1.7], [-0.75, 0.85], [-1.15, 0.42], [-1.5, 0.5], [-1.75, 1.05], [-2.15, 1.2], [-2.45, 0.75], [-2.9, 0.62], [-3.3, 0.3], [-4.5, 0]];

function paintThorns(carver: Carver, iron: string, gap: string): void {
  const inner = carver.radius - RING;
  const mirrored = (points: Point[]) => [...points, ...points.toReversed().map(([x, y]): Point => [x, -y])].map(([x, y]): Point => [inner + x, y]);
  carver.around(THORNS, () => {
    carver.raise(lines(mirrored(THORN), true), iron, 0.09, 235);
    /* it is openwork */
    for (const side of [1, -1]) {
      carver.fill(lines(blade([[inner - 2.75, 0.3 * side], [inner - 2.25, 0.62 * side], [inner - 1.85, 0.72 * side]], [0.04, 0.26, 0.05]), true), gap, 150);
      carver.fill(lines(blade([[inner - 0.75, 0.32 * side], [inner - 0.4, 0.75 * side], [inner - 0.12, 1.25 * side]], [0.04, 0.2, 0.04]), true), gap, 150);
      carver.fill(circle(0.13, inner - 1.45, 0.24 * side), gap, 150);
    }
    carver.fill(lines(blade([[inner - 3.7, 0], [inner - 2.9, 0], [inner - 2.2, 0]], [0.03, 0.2, 0.04]), true), gap, 150);
  });
  carver.strip(circle(carver.radius - RING / 2), RING, iron, 0.14, 240);
}

/** Dirt that the rain washed outwards. It is so far away from the middle, which is bright. */
const [BRIGHT, DARK] = [8, 27];

export function paintPrison(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius, random } = carver;
  const outwards = (x: number, y: number) => Math.min(1, Math.max(0, (Math.hypot(x, y) - BRIGHT) / (DARK - BRIGHT)));
  carver.cover("#74767c", 150);
  /* the slabs are so worn that they nearly look like one stone */
  carver.faint(0.5, () => carver.at(0, 0, 0.36, () => carver.rows({ width: radius * 2.1, depth: radius * 2.1, stone: [2.6, 6], row: 2.1, tint: () => carver.tint(220, 3, 45, 0.4), gap: 0.05, height: 160 })));
  carver.patches({ colors: ["#848890", "#a2a6ae"], amount: 0.5, size: 5, soft: 0.9, strength: 0.6, grain: 0.5 });
  carver.patches({ colors: ["#4a4a4b", "#605f5f"], amount: 0.34, size: 3.2, soft: 0.8, strength: 0.6, grain: 0.3 });
  carver.patches({ colors: ["#aeb4bc", "#d6dce4"], amount: (x, y) => 0.95 * (1 - outwards(x, y)) ** 1.2, size: 2.4, soft: 0.95, strength: 0.75, grain: 0.35 });
  carver.cracks({ count: 520, length: [1, 9], width: 0.14, color: "#46433f", angle: 0.36, spread: 0.34 });
  carver.cracks({ count: 380, length: [1, 7], width: 0.07, color: "#8f9299", angle: 0.36, spread: 0.24 });
  carver.cracks({ count: 170, length: [1, 5], width: 0.09, color: "#33302d" });
  carver.patches({ colors: ["#24221f", "#3d3a35"], amount: (x, y) => Math.min(1, outwards(x, y) ** 1.2 * 1.15), size: 3, soft: 0.95, strength: 0.8, grain: 0.35 });
  for (let index = 0; index < 1500; index++) {
    const start = BRIGHT + random() ** 0.6 * (DARK - BRIGHT);
    const [angle, length] = [random() * Math.PI * 2, 2 + random() * 9];
    const color = random() < 0.72 ? "#1d1b1a" : "#8b8984";
    carver.faint(0.05 + random() * 0.2, () => carver.fill(lines(blade([polar(start, angle), polar(start + length / 2, angle + 0.004), polar(Math.min(radius, start + length), angle)], [0.03, 0.1 + random() * 0.3, 0.05]), true), color));
  }
  paintThorns(carver, "#2a241a", "#4a443a");
  carver.finish();
}

/** Of the scales in meters, and how many points of the picture are next to each other */
const [SCALE, POINTS] = [3.1, 1400];
/** From where the light falls on them. It is painted, as the relief of the material is too weak for them. */
const LIGHT = [-0.52, -0.42, 0.74];
const STEEP = 5;

interface Scale {
  x: number;
  y: number;
  /** Along their longer side */
  along: [x: number, y: number];
  long: number;
  wide: number;
  lift: number;
}

/** The height of overlapping scales at each place: each one is round, lies higher on one side than on the other, and has fine rings */
function scalesAt(random: () => number, reach: number): (x: number, y: number) => { height: number; edge: number } {
  const count = Math.ceil(reach / SCALE) + 3;
  const size = count * 2 + 1;
  const scales = Array.from({ length: size * size }, (_, index): Scale => {
    const turn = 0.5 + (random() - 0.5) * 2.4;
    const large = 0.72 + random() ** 1.5 * 0.7;
    return { x: ((index % size) - count + (random() - 0.5) * 0.9) * SCALE, y: (Math.floor(index / size) - count + (random() - 0.5) * 0.9) * SCALE, along: [Math.cos(turn), Math.sin(turn)], long: SCALE * large * (1 + random() * 0.45), wide: SCALE * large * 0.82, lift: random() };
  });
  /* it has to be smooth, as the slopes come from it */
  const [bendX, bendY] = [71, 72].map((seed) => createNoise(seed, 64));
  return (placeX, placeY) => {
    const x = placeX + (bendX(placeX / 2.1, placeY / 2.1) - 0.5) * 1.7;
    const y = placeY + (bendY(placeX / 2.1, placeY / 2.1) - 0.5) * 1.7;
    const [column, row] = [Math.round(x / SCALE) + count, Math.round(y / SCALE) + count];
    let [first, second, height] = [Infinity, Infinity, 0];
    for (let near = -2; near <= 2; near++) {
      for (let next = -2; next <= 2; next++) {
        const scale = scales[(row + near) * size + column + next];
        if (!scale) continue;
        const [awayX, awayY] = [x - scale.x, y - scale.y];
        const [along, across] = [(awayX * scale.along[0] + awayY * scale.along[1]) / scale.long, (awayY * scale.along[0] - awayX * scale.along[1]) / scale.wide];
        const distance = Math.hypot(along, across);
        if (distance >= second) continue;
        if (distance >= first) {
          second = distance;
          continue;
        }
        [second, first] = [first, distance];
        height = Math.sqrt(Math.max(0, 1 - Math.min(1, distance * 0.86) ** 2)) * 0.62 + along * 0.13 + scale.lift * 0.17 + Math.sin(along * 15 + across * across * 5) * 0.007 * (0.4 + Math.abs(along));
      }
    }
    return { height, edge: second - first };
  };
}

export function paintScales(ground: Ground): void {
  const carver = new Carver(ground);
  const at = scalesAt(carver.random, carver.radius);
  const step = (carver.radius * 2) / POINTS;
  carver.pixels(POINTS, (x, y) => {
    if (Math.hypot(x, y) > carver.radius + 1) return [0.1, 0.1, 0.1, 0.5];
    const grain = noiseAt(x / 0.9, y / 0.9) - 0.5;
    const rough = (noiseAt(x / 2.2 + 3, y / 0.5) - 0.5) * 0.05;
    const own = at(x, y);
    const [right, below] = [at(x + step * 1.4, y), at(x, y + step * 1.4)];
    const [slopeX, slopeY] = [((right.height - own.height) / step) * STEEP + grain * 0.4, ((below.height - own.height) / step) * STEEP + rough * 9].map((slope) => Math.min(2.4, Math.max(-2.4, slope)));
    const length = Math.hypot(slopeX, slopeY, 1);
    const light = Math.max(0, (-slopeX * LIGHT[0] - slopeY * LIGHT[1] + LIGHT[2]) / length);
    const crevice = Math.min(1, own.edge / 0.16);
    const shade = 0.66 * (0.12 + light * 1.12) * (0.42 + 0.58 * crevice) * (0.9 + grain * 0.34);
    /* the wet edges reflect the sky, but not everywhere */
    const gloss = Math.max(0, light - 0.86) * 3.4 * Math.max(0, noiseAt(x / 3.4 - 5, y / 3.4) - 0.45) + (own.edge < 0.05 && light > 0.7 ? 0.34 * noiseAt(x / 1.6, y / 1.6 + 4) : 0);
    /* red veils that all go in one direction, bent by the wind */
    const bend = noiseAt(x / 9 + 13, y / 9) * 2.4;
    const [flowX, flowY] = [x * 0.9 + y * 0.44 + bend, y * 0.9 - x * 0.44 + bend * 1.6];
    const veil = Math.max(0, noiseAt(flowX / 5.5, flowY / 1.9 + 21) - 0.6) * 1.7 * noiseAt(flowX / 6 + 31, flowY / 0.45) ** 1.6 * (0.2 + light * 0.8);
    return [0.41 * shade + gloss * 0.62 + veil * 0.5, 0.385 * shade + gloss * 0.6 + veil * 0.02, 0.345 * shade + gloss * 0.6 + veil * 0.13, 0.2 + own.height * 0.55].map((value) => Math.min(1, Math.max(0, value))) as [number, number, number, number];
  });
  carver.faint(0.92, () => paintThorns(carver, "#5a4c2e", "#241f1a"));
  carver.finish();
}
