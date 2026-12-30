/* Natural ground: the perch of Gorseval, with moss, bones and earth, the swamp of Slothasor with a dusty path, the camp of the bandits, and the way to the fortress of the White Mantle */
import { METERS } from "../../space.ts";
import { BONES, FLOOR, STONES, type Spot } from "../gorseval-tower.ts";
import { CAMP_DUST, CAMP_MUD } from "../bandit-camp.ts";
import { FORT_WAYS } from "../mantle-fort.ts";
import { DEN_MOSS, DEN_PATH } from "../sloth-den.ts";
import { band, Carver, circle, curve, lines, polar, type Ground, type Point } from "./carver.ts";

/** Thin bones and twigs that lie everywhere */
function paintTwigs(carver: Carver, count: number, reach: number, colors: string[]): void {
  for (let index = 0; index < count; index++) {
    const place = polar(Math.sqrt(carver.random()) * reach, carver.random() * Math.PI * 2);
    const length = 0.25 + carver.random() ** 2 * 0.9;
    carver.at(...place, carver.random() * Math.PI, () => {
      const twig = lines([[-length / 2, 0], [0, (carver.random() - 0.5) * 0.12], [length / 2, 0]]);
      carver.faint(0.6, () => carver.at(0.03, 0.04, 0, () => carver.line(twig, 0.07, "#14121a")));
      carver.line(twig, 0.05, colors[index % colors.length], 215);
    });
  }
}

/** A few ribs next to each other */
function paintRibs(carver: Carver, count: number, reach: number, colors: string[]): void {
  for (let index = 0; index < count; index++) {
    const place = polar(Math.sqrt(carver.random()) * reach, carver.random() * Math.PI * 2);
    const [size, bones] = [0.3 + carver.random() * 0.45, 4 + Math.floor(carver.random() * 4)];
    carver.at(...place, carver.random() * Math.PI * 2, () => {
      for (let bone = 0; bone < bones; bone++) {
        const x = bone * 0.13;
        const own = size * (1 - Math.abs(bone / bones - 0.4) * 0.6);
        const rib = lines(curve([[x, -own / 2], [x + own * 0.24, -own * 0.18], [x + own * 0.26, own * 0.16], [x + own * 0.06, own / 2]], 4));
        carver.faint(0.6, () => carver.at(0.03, 0.03, 0, () => carver.line(rib, 0.06, "#17130f")));
        carver.line(rib, 0.045, colors[(index + bone) % colors.length], 220);
      }
    });
  }
}

/** More than 1 in the middle of a spot, and 0 a bit outside of it */
function inSpots(spots: Spot[]): (x: number, y: number) => number {
  const own = spots.map(([east, south, width, depth]) => [east * METERS, south * METERS, (width * METERS) / 2, (depth * METERS) / 2]);
  return (x, y) => own.reduce((most, [east, south, width, depth]) => Math.max(most, 1.55 - Math.hypot((x - east) / width, (y - south) / depth)), 0);
}

/** The distance from the middle where the bones end and the moss starts, in meters */
function bonesEnd(x: number, y: number): number {
  const part = ((Math.atan2(y, x) / (Math.PI * 2) + 1) % 1) * BONES.length;
  const [from, to] = [BONES[Math.floor(part) % BONES.length], BONES[(Math.floor(part) + 1) % BONES.length]];
  return (from + (to - from) * (part % 1)) * METERS;
}

/** Pale rock with a grain like old wood, that looks out of the moss at the rim */
function paintStones(carver: Carver): void {
  STONES.forEach(([east, south, width, depth], index) => {
    const [along, out] = [width * METERS * 1.1, depth * METERS * 1.45];
    const outline = lines(Array.from({ length: 34 }, (_, corner): Point => {
      const [x, y] = polar(0.4 + carver.random() * 0.17 + (corner % 5) * 0.02, (corner / 34) * Math.PI * 2);
      return [x * out, y * along];
    }), true);
    carver.at(east * METERS, south * METERS, Math.atan2(south, east), () => {
      carver.fill(outline, index % 3 === 0 ? "#80655c" : "#99867b", 205);
      carver.within(outline, () => {
        for (let y = -along * 0.6; y < along * 0.6; y += 0.18 + carver.random() * 0.12) {
          const bend = (carver.random() - 0.5) * 0.3;
          carver.faint(0.25 + carver.random() * 0.5, () => carver.line(lines([[-out * 0.7, y + bend], [0, y], [out * 0.7, y + bend]]), 0.04 + carver.random() * 0.12, carver.random() < 0.6 ? "#5b443c" : "#c2b1a4"));
        }
      });
    });
  });
}

/** The perch of Gorseval: a litter of old bones with earth and moss on it, and thick moss at the rim. See gorseval-tower.ts */
export function paintIsland(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  const reach = Math.max(...BONES) * METERS + 1;
  carver.cover("#6f675e", 120);
  carver.patches({ colors: ["#4a433c", "#a69d92"], amount: 0.95, size: 2.2, soft: 0.9, strength: 0.85, height: 125, grain: 0.24 });
  paintTwigs(carver, 9500, reach, ["#cbc3b7", "#aaa196", "#e2dccf", "#8f867b"]);
  paintRibs(carver, 950, reach, ["#d3cbbd", "#b5ac9f", "#e8e1d4"]);
  carver.patches({ colors: ["#332d28", "#544c44"], amount: 0.2, size: 3.4, soft: 0.9, strength: 0.5, grain: 0.4 });

  const [earth, leaves, moss] = [inSpots(FLOOR.earth), inSpots(FLOOR.leaves), inSpots(FLOOR.moss)];
  carver.patches({ colors: ["#32261d", "#59473a"], amount: earth, size: 2.6, soft: 0.5, strength: 0.94, height: 128, grain: 0.5 });
  carver.patches({ colors: ["#43261b", "#744534"], amount: leaves, size: 2, soft: 0.55, strength: 0.92, height: 135, grain: 0.22 });
  /* toadstools and dry leaves */
  for (const [east, south, width, depth] of FLOOR.leaves) {
    for (let index = 0; index < (width * depth) / 620; index++) {
      const [x, y] = polar(Math.sqrt(carver.random()) * 0.52, carver.random() * Math.PI * 2);
      const size = 0.07 + carver.random() * 0.1;
      carver.raise(circle(size, (east + x * width) * METERS, (south + y * depth) * METERS), carver.tint(16 + carver.random() * 16, 38, 26 + carver.random() * 20), size * 0.35, 185);
    }
  }

  /* the moss gets thicker to the rim, and thin where it ends */
  const thick = (x: number, y: number) => Math.max(moss(x, y) * 0.86, (Math.hypot(x, y) - bonesEnd(x, y)) / 3.4 + 0.42);
  carver.patches({ colors: ["#26360e", "#465e14"], amount: thick, size: 3.2, soft: 0.62, strength: 0.95, height: 165, grain: 0.55 });
  carver.patches({ colors: ["#3f5c12", "#60801c"], amount: (x, y) => thick(x, y) * 0.78, size: 2.3, soft: 0.6, strength: 0.85, height: 195, grain: 0.3 });
  carver.patches({ colors: ["#68761e", "#84892e"], amount: (x, y) => Math.min(0.42, thick(x, y) * 0.4), size: 4.6, soft: 0.7, strength: 0.55, grain: 0.35 });
  carver.within(band(Math.min(...BONES) * METERS, radius), () => {
    paintStones(carver);
    /* the moss creeps over their edges */
    carver.patches({ colors: ["#364d10", "#60801c"], amount: (x, y) => (Math.hypot(x, y) > bonesEnd(x, y) + 1 ? 0.5 : 0), size: 1.5, soft: 0.3, strength: 0.95, height: 200, grain: 0.3 });
  });
  carver.finish();
}

const PATH_LINE = curve(DEN_PATH.line.map(([east, south]): Point => [east * METERS, south * METERS]), 6);

export function paintSwamp(ground: Ground): void {
  const carver = new Carver(ground);
  const { radius } = carver;
  const path = (x: number, y: number) => {
    const distance = PATH_LINE.reduce((nearest, [pointX, pointY]) => Math.min(nearest, Math.hypot(x - pointX, y - pointY)), Infinity);
    return Math.max(0, 1.35 - distance / (DEN_PATH.width * METERS));
  };
  carver.cover("#3f372c", 140);
  carver.patches({ colors: ["#29231c", "#5b4f3f"], amount: 0.85, size: 3.4, soft: 0.8, strength: 0.9, height: 145, grain: 0.5 });
  carver.patches({ colors: ["#5f513f", "#8d7a5e"], amount: (x, y) => path(x, y), size: 2.6, soft: 0.75, strength: 0.75, height: 165, grain: 0.45 });
  /* dark flat stones that look out of the moss */
  for (let index = 0; index < 420; index++) {
    const place = polar(Math.sqrt(carver.random()) * radius, carver.random() * Math.PI * 2);
    if (carver.random() < path(...place)) continue;
    const size = 0.35 + carver.random() ** 2 * 1.5;
    const corners = Array.from({ length: 7 }, (_, corner): Point => polar(size * (0.65 + carver.random() * 0.45), (corner / 7) * Math.PI * 2));
    carver.at(...place, carver.random() * 6, () => carver.raise(lines(corners, true), carver.tint(48, 10, 25), 0.07, 215));
  }
  const thick = inSpots(DEN_MOSS);
  const moss = (x: number, y: number) => Math.max(0.1, 0.3 + thick(x, y) * 0.55) * Math.max(0, 1 - path(x, y) * 0.95);
  carver.patches({ colors: ["#202c0b", "#425219"], amount: (x, y) => moss(x, y) * 1.1, size: 5, soft: 0.45, strength: 0.88, height: 150, grain: 0.35 });
  carver.patches({ colors: ["#3d5410", "#75912a"], amount: (x, y) => moss(x, y) * 0.75, size: 3.8, soft: 0.4, strength: 0.85, height: 190, grain: 0.25 });
  paintTwigs(carver, 900, radius, ["#2a221a", "#3b3126"]);
  carver.cracks({ count: 500, length: [0.4, 2.6], width: 0.06, color: "#1d1710" });
  carver.finish();
}

/** More than 1 on a way, and 0 a bit outside of it */
function onWays(ways: typeof CAMP_DUST): (x: number, y: number) => number {
  const own = ways.flatMap(({ line, width }) => line.slice(1).map((end, index) => [...line[index], ...end, width].map((inches) => inches * METERS)));
  return (x, y) => own.reduce((most, [startX, startY, endX, endY, width]) => {
    const [alongX, alongY] = [endX - startX, endY - startY];
    const part = Math.min(1, Math.max(0, ((x - startX) * alongX + (y - startY) * alongY) / (alongX ** 2 + alongY ** 2)));
    return Math.max(most, 1.5 - Math.hypot(x - startX - alongX * part, y - startY - alongY * part) / width);
  }, 0);
}

/** The ground around the fort of the bandits: grass, dust where people walk, and dark earth in the bed of a river. See bandit-camp.ts */
export function paintCamp(ground: Ground): void {
  const carver = new Carver(ground);
  const [dust, mud] = [onWays(CAMP_DUST), inSpots(CAMP_MUD)];
  carver.cover("#3f4a1d", 140);
  carver.patches({ colors: ["#2f3a14", "#5d6b28"], amount: 0.9, size: 5, soft: 0.8, strength: 0.9, height: 145, grain: 0.5 });
  carver.patches({ colors: ["#5a5030", "#77693f"], amount: 0.24, size: 7, soft: 0.6, strength: 0.6, grain: 0.5 });
  carver.patches({ colors: ["#2f2820", "#54483a"], amount: (x, y) => mud(x, y) * 0.9, size: 6, soft: 0.5, strength: 0.92, height: 120, grain: 0.55 });
  carver.patches({ colors: ["#6f5c45", "#9c8463"], amount: (x, y) => dust(x, y) * 0.85, size: 7, soft: 0.45, strength: 0.94, height: 165, grain: 0.35 });
  carver.patches({ colors: ["#453a2d", "#5d4f3d"], amount: (x, y) => Math.max(dust(x, y), mud(x, y)) * 0.3, size: 4, soft: 0.6, strength: 0.6, grain: 0.5 });
  carver.patches({ colors: ["#3d4a1a", "#66762c"], amount: (x, y) => 0.24 * Math.max(dust(x, y), mud(x, y)), size: 4.4, soft: 0.35, strength: 0.85, height: 175, grain: 0.4 });
  carver.finish();
}

/** Grass and earth with an old road of gray stones on it. See mantle-fort.ts */
export function paintRoad(ground: Ground): void {
  const carver = new Carver(ground);
  const road = onWays(FORT_WAYS);
  carver.cover("#3a3f1c", 140);
  carver.patches({ colors: ["#2b3214", "#565a24"], amount: 0.9, size: 6, soft: 0.8, strength: 0.9, height: 150, grain: 0.5 });
  carver.patches({ colors: ["#4a3f2f", "#6a5b41"], amount: 0.3, size: 8, soft: 0.6, strength: 0.75, grain: 0.5 });
  carver.patches({ colors: ["#40392f", "#6d6353"], amount: (x, y) => road(x, y) * 0.95, size: 6, soft: 0.45, strength: 0.94, height: 160, grain: 0.45 });
  carver.patches({ colors: ["#4b4a48", "#77746c"], amount: (x, y) => Math.max(0, road(x, y) - 0.6) * 0.75, size: 5, soft: 0.4, strength: 0.8, height: 185, grain: 0.7 });
  carver.patches({ colors: ["#343c18", "#5a6127"], amount: (x, y) => 0.22 * road(x, y), size: 5, soft: 0.35, strength: 0.8, height: 175, grain: 0.4 });
  carver.finish();
}
