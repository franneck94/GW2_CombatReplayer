/*
 * The den of Slothasor in Salvation Pass: a hollow in pale rock full of holes, that gets higher to its way out in the north, under roots and leaves.
 * All places were measured in the map of the game. Here they are in inches from the middle of the fight, to the east and to the south.
 */
import type { Briars } from "./scenery/briars.ts";
import type { Hollow } from "./scenery/hollow.ts";
import type { Sample } from "./heights.ts";
import type { Outline } from "./blueprint.ts";
import { createRandom } from "./random.ts";

type Spot = [east: number, south: number];

export const DEN_MIDDLE = { x: 8075, y: -779, level: -81 };
const place = ([east, south]: Spot): [x: number, y: number] => [DEN_MIDDLE.x + east, DEN_MIDDLE.y - south];

/** Where the walls start, with their height */
const WALLS: [east: number, south: number, height: number][] = [
  [-240, -2500, 1500], [150, -2560, 1100], [593, -2500, 1300], [610, -2226, 1700], [759, -2215, 1800], [915, -1976, 1700], [676, -1570, 1600], [676, -1352, 1650], [980, -1000, 1900], [1165, -770, 1900], [1290, -874, 1900], [1404, -645, 1800], [1102, -83, 1500], [759, -135, 1350],
  [426, 83, 1300], [530, 281, 1350], [260, 822, 1400], [20, 1150, 1500], [-322, 1331, 1500], [-562, 1144, 1350], [-853, 1134, 1500], [-1269, 603, 1700], [-1498, 624, 1700], [-1720, 300, 1800], [-1955, -156, 1900], [-1695, -551, 1800], [-1487, -510, 1700], [-1321, -686, 1700], [-1300, -853, 1800],
  [-960, -1180, 1900], [-645, -1487, 1800], [-655, -1643, 1700], [-489, -1810, 1700], [-354, -1674, 1800], [-250, -1768, 1900], [-416, -1966, 1800], [-300, -2174, 1700],
];
export const DEN_WALLS: Hollow["foot"] = WALLS.map(([east, south, height]) => [...place([east, south]), height]);
export const DEN_OUTLINE: Outline = WALLS.map(([east, south]) => place([east, south]));

/** The floor above that in the middle, in rows to the south */
const FLOOR: [east: number, south: number, height: number][] = [
  [100, -2560, 480], [400, -2400, 446], [0, -2300, 300], [0, -2000, 154], [400, -2000, 160], [800, -2000, 247], [-400, -1600, 76], [0, -1600, 61], [400, -1600, 63], [-800, -1200, 86], [-400, -1200, 10], [0, -1200, -6], [400, -1200, -5], [800, -1200, 26],
  [-1200, -800, 112], [-800, -800, -2], [-400, -800, -31], [0, -800, -31], [400, -800, -39], [800, -800, -40], [1300, -800, -10], [-1850, -300, 90], [-1600, -400, 48], [-1200, -400, 7], [-800, -400, -19], [-400, -400, -51], [0, -400, -55], [400, -400, -73], [800, -400, -89], [1200, -400, -12],
  [-1900, 0, 70], [-1600, 0, 14], [-1200, 0, -13], [-800, 0, -37], [-400, 0, -63], [0, 0, -81], [400, 0, -84], [-1600, 400, 15], [-1200, 400, -24], [-800, 400, -42], [-400, 400, -60], [0, 400, -85], [400, 400, -91], [-800, 800, -32], [-400, 800, -61], [0, 800, -93], [-800, 1100, -30], [-400, 1200, -53],
];
export const DEN_FLOOR: Sample[] = FLOOR.map(([east, south, height]) => [...place([east, south]), DEN_MIDDLE.level - height]);

/** From the way in, over the middle, to the west. In inches, with half of its width */
export const DEN_PATH: { line: Spot[]; width: number } = { line: [[330, -2600], [230, -1900], [60, -1350], [-150, -900], [-560, -520], [-950, -180], [-1010, 260], [-800, 640], [-640, 1050]], width: 400 };
/** The thickest moss: middle, width and depth */
export const DEN_MOSS: [east: number, south: number, width: number, depth: number][] = [[60, 420, 900, 1500], [560, -700, 560, 1200], [900, -500, 700, 700], [-1500, 40, 700, 900], [-1050, -900, 500, 420], [-420, -1500, 420, 700], [560, -1750, 420, 900], [-300, 1150, 600, 420], [-1300, 420, 600, 420]];

const stem = (radius: number, ...line: [east: number, south: number, height: number][]): Briars["stems"][number] => ({ radius, line: line.map(([east, south, height]) => [...place([east, south]), height]) });
/** Roots of a tree above the hollow, that hang from its edge */
export const DEN_ROOTS: Briars["stems"] = [
  stem(75, [-2300, 250, 1500], [-1900, 200, 1250], [-1450, 160, 1130], [-1180, 210, 960], [-1090, 300, 720], [-1130, 380, 560]), stem(42, [-1700, 180, 1210], [-1500, 40, 1050], [-1330, -60, 820], [-1300, -120, 640]),
  stem(80, [-1500, -1300, 1500], [-1150, -1000, 1280], [-820, -820, 1130], [-660, -700, 900], [-690, -600, 700]), stem(40, [-950, -900, 1220], [-880, -640, 1050], [-960, -480, 820], [-920, -420, 620]),
  stem(85, [1500, -1400, 1600], [1000, -1130, 1330], [620, -960, 1150], [420, -850, 880], [460, -780, 680]), stem(44, [800, -1040, 1230], [700, -760, 1020], [760, -600, 800], [720, -520, 610]),
  stem(80, [1200, 300, 1600], [800, 120, 1300], [360, 40, 1130], [170, 90, 900], [230, 170, 700]), stem(40, [560, 60, 1200], [420, -170, 1020], [480, -330, 780], [430, -380, 600]),
  stem(70, [100, 1700, 1500], [-100, 1300, 1230], [-260, 980, 1080], [-220, 830, 860], [-160, 800, 690]), stem(60, [-700, -2100, 1600], [-380, -1850, 1380], [-90, -1650, 1200], [30, -1520, 1000], [0, -1460, 840]),
  stem(55, [1100, -2100, 1600], [760, -1900, 1350], [500, -1800, 1200], [400, -1680, 1000]),
  /* a thick one on the ground in the southeast */
  stem(60, [560, 520, -200], [430, 620, 60], [250, 760, 110], [120, 960, 40], [30, 1100, -200]), stem(45, [420, 760, -200], [260, 880, 90], [40, 1010, 120], [-120, 1180, 30], [-190, 1300, -160]),
];

/** Mushrooms as high as houses, with their height */
export const DEN_GIANTS: [east: number, south: number, height: number][] = [[905, -1330, 640], [1010, -1150, 470], [-1530, -560, 340], [-1400, -640, 600], [1210, -900, 480], [-280, 1190, 420], [-1330, 470, 380], [560, -2080, 420]];
export const DEN_GIANT_PLACES = DEN_GIANTS.map(([east, south, height]): [x: number, y: number, size: number] => [...place([east, south]), height / 275]);

/** Along the walls, so far inside of them. The bend keeps away from the corners of the outline. */
function along(count: number, seed: number, near: number, far: number, sizes: [from: number, to: number]): [x: number, y: number, size: number][] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const index = Math.floor(random() * WALLS.length);
    const [from, to, part] = [WALLS[index], WALLS[(index + 1) % WALLS.length], random()];
    const [east, south] = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const inside = near + random() ** 1.7 * (far - near);
    return [...place([east - ((to[1] - from[1]) / length) * inside, south + ((to[0] - from[0]) / length) * inside]), sizes[0] + random() ** 2 * (sizes[1] - sizes[0])];
  });
}
export const DEN_TOADSTOOLS = along(46, 11, 40, 190, [0.6, 1.7]);
export const DEN_PLANTS = { leaves: along(110, 12, 30, 170, [0.8, 1.9]), ferns: along(80, 13, 20, 150, [0.7, 1.6]), grass: along(420, 14, 30, 330, [0.7, 1.7]), flowers: along(26, 15, 10, 70, [0.7, 1.3]) };
