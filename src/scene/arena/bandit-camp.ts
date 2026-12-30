/*
 * The camp of the bandits in Salvation Pass: a fort of planks at the edge of a dry river bed, between roots and red rocks.
 * Measured in the map of the game, in inches to the east and to the south of the middle of the players. Heights are those above the floor there.
 */
import type { Outline } from "./blueprint.ts";
import { heightOf, type GroundRows } from "./ground-rows.ts";
import { scatter } from "./scatter.ts";
import type { Massif } from "./scenery/massif.ts";
import type { OldTrees } from "./scenery/old-trees.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Slabs } from "./scenery/slabs.ts";
import type { Stockade } from "./scenery/stockade.ts";

type Place = [x: number, y: number];
type HighPlace = [x: number, y: number, height: number];

export const CAMP_MIDDLE = { x: 1131, y: -10036, level: 109 };
const at = (east: number, south: number): Place => [CAMP_MIDDLE.x + east, CAMP_MIDDLE.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));
const up = (east: number, south: number, height: number): HighPlace => [...at(east, south), height];

export const CAMP_GROUND: GroundRows = {
  middle: CAMP_MIDDLE,
  west: -3600,
  north: -3300,
  step: 300,
  rows: [
    [912, 873, 831, 765, 712, 657, 616, 627, 635, 598, 473, 146, 38, 151, 176, 247, 346, 449, 504, 754, 1037, 1041],
    [850, 807, 768, 701, 625, 559, 462, 308, 218, 194, 69, -115, -122, -2, 153, 229, 298, 361, 417, 486, 634, 685],
    [789, 748, 719, 655, 537, 466, 424, 279, 71, 9, -85, -134, -135, -99, 107, 185, 191, 239, 302, 379, 464, 555],
    [720, 686, 644, 544, 482, 473, 448, 449, -28, -110, -135, -135, -126, -55, 98, 137, 155, 232, 316, 370, 434, 495],
    [639, 629, 556, 516, 486, 456, 412, 189, 32, -114, -135, -128, -104, 34, 86, 96, 170, 303, 448, 553, 598, 605],
    [589, 546, 532, 504, 409, 171, 95, 76, 85, -82, -134, -140, -83, 14, 58, 121, 310, 481, 615, 698, 714, 686],
    [371, 341, 316, 226, 161, 113, 44, 34, 57, -78, -132, -136, -101, -16, 72, 153, 359, 489, 562, 632, 740, 692],
    [341, 285, 219, 158, 99, 41, 11, -3, -16, -123, -125, -132, -133, -105, -5, 124, 187, 261, 282, 550, 664, 653],
    [415, 345, 194, 110, 71, 34, -3, -18, -50, -120, -103, -112, -135, -133, -83, 37, 100, 143, 169, 404, 554, 574],
    [526, 483, 256, 80, 46, 22, -13, -34, -62, -71, -64, -85, -128, -135, -129, -53, 23, 69, 118, 323, 442, 477],
    [575, 550, 352, 68, 37, 8, -24, -39, -73, -68, -60, -108, -113, -135, -139, -126, -82, -17, 69, 171, 282, 368],
    [549, 485, 318, 68, 47, 17, -23, -59, -75, -66, -62, -29, -87, -134, -134, -135, -106, -35, 56, 121, 145, 184],
    [523, 466, 283, 123, 76, 19, -28, -61, -78, -72, -74, -41, -94, -125, -119, -124, -110, -41, 34, 74, 75, 101],
    [472, 404, 317, 246, 138, 38, -34, -68, -81, -72, -55, -56, -86, -127, -119, -121, -109, -53, 10, 25, 7, 16],
    [480, 399, 341, 272, 113, 18, -28, -71, -83, -59, -21, -38, -103, -126, -132, -133, -117, -77, -28, -31, -38, -17],
    [453, 393, 349, 207, 20, -6, -9, -56, -62, -40, -3, -36, -129, -135, -135, -135, -133, -110, -78, -70, -63, -24],
    [475, 447, 386, 242, 88, 16, -6, -39, -77, -61, -41, -80, -126, -135, -132, -131, -135, -133, -110, -82, -68, -40],
    [481, 456, 422, 415, 365, 122, 59, 17, -36, -62, -87, -81, -113, -128, -125, -114, -134, -135, -125, -88, -57, -22],
    [488, 469, 452, 448, 471, 429, 135, 122, 78, -36, -93, -97, -95, -109, -127, -126, -135, -135, -131, -93, -26, 41],
    [490, 477, 469, 456, 481, 468, 419, 263, 59, -33, -75, -94, -96, -96, -122, -135, -135, -135, -119, -71, 5, 121],
    [473, 461, 456, 445, 433, 421, 415, 407, 352, -5, -55, -53, -70, -74, -116, -135, -135, -130, -70, -49, 88, 667],
    [451, 430, 430, 422, 418, 409, 419, 416, 411, 188, -26, -32, -61, -73, -113, -135, -135, -104, -72, 210, 661, 676],
    [446, 420, 417, 418, 425, 420, 419, 419, 406, 84, -6, -40, -69, -86, -118, -133, -105, -64, 26, 657, 691, 715],
    [443, 438, 420, 418, 419, 419, 419, 419, 349, 11, -15, -59, -77, -108, -129, -91, -69, -29, 588, 676, 704, 748],
    [506, 471, 436, 416, 417, 419, 419, 409, 27, -37, -65, -95, -121, -133, -122, -61, -13, 296, 665, 678, 729, 781],
    [557, 577, 539, 425, 420, 419, 418, 325, -42, -84, -108, -121, -135, -135, -128, -41, 39, 333, 658, 668, 754, 832],
    [606, 694, 662, 502, 431, 420, 403, -15, -68, -112, -124, -127, -135, -135, -129, -45, 62, 415, 647, 666, 779, 855],
  ],
};

export const CAMP_OUTLINE: Outline = line([-3300, -3000], [-2000, -3250], [600, -3250], [1900, -3000], [2500, -2000], [2600, 300], [2600, 2600], [2100, 4000], [900, 4450], [-1500, 4450], [-2900, 3800], [-3500, 2300], [-3550, -1500]);

/** Where people walk: the middle of the ways with half of their width, in inches */
export const CAMP_DUST: { line: [east: number, south: number][]; width: number }[] = [
  { line: [[-2300, -1300], [-1900, -700], [-1500, 0], [-1450, 700], [-1300, 1300], [-900, 1800], [-200, 2300], [250, 2900], [200, 3700], [-200, 4500]], width: 520 },
  { line: [[-1900, -1300], [-1200, -1300], [-800, -1000], [100, -1450], [800, -2000], [1000, -2700]], width: 330 },
  { line: [[-700, -900], [-100, -500], [500, 400], [900, 1500], [500, 2400]], width: 300 },
];
export const CAMP_MUD: [east: number, south: number, width: number, depth: number][] = [[650, 500, 1100, 3000], [700, 2200, 1300, 1800], [-300, 4200, 1300, 900], [-650, -1700, 1100, 900], [-2700, -1500, 1300, 420]];

const DECK = 230;
export const CAMP_WALLS: Stockade["walls"] = [
  { line: line([-1560, -2350], [-1230, -1715], [-900, -1080]), top: 400, stakes: 590, deck: DECK },
  { line: line([-850, -820], [-675, -440], [-500, -60], [-270, 420], [-40, 900], [-350, 1235], [-660, 1570]), top: 290, stakes: 564, deck: DECK },
  { line: line([-3150, -1500], [-3130, -2650], [-2400, -2670], [-1700, -2680], [-1560, -2350]), top: 620, stakes: 800, deck: DECK },
  { line: line([-2200, 1900], [-2750, 1625], [-3300, 1350], [-3480, 1080], [-3700, 100]), top: 590, stakes: 790, deck: DECK },
];
export const CAMP_TOWERS: Stockade["towers"] = [
  [-985, -1166, 765], [-762, -779, 765], [-247, -364, 1142], [-3320, -1041, 1076], [-3198, -1573, 1276], [-1536, -2816, 805], [-755, 1592, 707], [-1061, 1834, 707], [-3506, 1069, 1228], [-3228, 1500, 1228], [-1850, 640, 1200], [-1920, -1540, 1200],
].map(([east, south, top]) => ({ place: at(east, south), top, width: 330 }));
export const CAMP_DECKS: Stockade["decks"] = [
  /* over the river bed */
  { from: up(-800, -1010, 60), to: up(700, -1950, 83), width: 270 },
  { from: up(-2740, 20, 420), to: up(-2740, 1130, 430), width: 620 },
  /* stairs to the walls */
  { from: up(-440, 810, -85), to: up(-700, 260, 290), width: 150 },
  { from: up(-1420, -1300, 20), to: up(-1650, -1760, 400), width: 150 },
  { from: up(-2330, 1130, 20), to: up(-2480, 420, 420), width: 170 },
];
export const CAMP_BRIDGES: Stockade["bridges"] = [
  { from: up(-1900, -1500, 1190), to: up(-2600, 0, 850), width: 130 },
  { from: up(-1850, 600, 1187), to: up(-250, -350, 1129), width: 130 },
];

export const CAMP_TREES: OldTrees["trees"] = [
  { place: at(-3650, -450), radius: 260, top: at(-3900, -900) }, { place: at(-1950, 2150), radius: 230, top: at(-2300, 2700) }, { place: at(-1250, -3450), radius: 240, top: at(-1500, -3900) },
  { place: at(-2900, 5000), radius: 300, top: at(-3200, 5400) }, { place: at(4220, 5000), radius: 280, top: at(4000, 5400) }, { place: at(3900, -3300), radius: 260, top: at(4200, -3600) }, { place: at(-4600, 2200), radius: 270, top: at(-4900, 2500) },
];

const [RED, BLUE] = [0x6f4037, 0x4a5256];
export const CAMP_CLIFFS: Massif["rocks"] = [
  { outline: line([-6800, -4000], [-4300, -4150], [-3000, -3950], [-1600, -4250], [-400, -4050], [-300, -6200], [-6800, -6200]), height: (x) => 1750 + 300 * Math.sin(x / 700), color: RED },
  { outline: line([-400, -4100], [1200, -4000], [2600, -3650], [4600, -3700], [4800, -6200], [-400, -6200]), height: (x) => 1500 + 200 * Math.sin(x / 500), color: RED },
  { outline: line([5000, -500], [4800, 1500], [5200, 3400], [5100, 5400], [7600, 5400], [7600, -500]), height: () => 1720, color: RED },
  { outline: line([-5900, -4000], [-5700, -1000], [-6000, 2000], [-5900, 6500], [-8200, 6500], [-8200, -4000]), height: () => 1900, color: BLUE },
  { outline: line([-6000, 6100], [-2000, 6500], [2000, 6300], [5200, 6000], [5200, 8000], [-6000, 8000]), height: () => 1500, color: BLUE },
];
/** Red boulders, mostly in groups */
export const CAMP_BOULDERS: Slabs["rocks"] = [
  { color: 0x8a4a35, places: [[1900, -3250, 640], [2500, -3150, 480], [2950, -3000, 520], [1350, -900, 420], [1750, -600, 520], [1500, -1250, 330], [2600, 150, 480], [2900, 420, 350], [1300, 2950, 560], [1700, 3150, 380], [-150, 1700, 330], [-60, 300, 240], [40, -60, 200], [-3300, -3350, 560], [-2750, -3500, 460], [-2650, 4000, 640], [-3100, 4300, 460], [-650, 2150, 240]]
    .map(([east, south, width]): Slabs["rocks"][number]["places"][number] => [...at(east, south), width, heightOf(CAMP_GROUND, ...at(east, south)) + width * 0.34]) },
  { color: 0xa39b86, moss: 0x5a6430, places: [[1800, -1750, 900], [2150, -1450, 520], [2000, -500, 460], [2350, -150, 520]].map(([east, south, width]): Slabs["rocks"][number]["places"][number] => [...at(east, south), width, heightOf(CAMP_GROUND, ...at(east, south)) + width * 0.5]) },
];

const fromWay = (east: number, south: number) => Math.min(...CAMP_DUST.map(({ line: way, width }) => Math.min(...way.slice(1).map(([endX, endY], index) => {
  const [startX, startY] = way[index];
  const [alongX, alongY] = [endX - startX, endY - startY];
  const part = Math.min(1, Math.max(0, ((east - startX) * alongX + (south - startY) * alongY) / (alongX ** 2 + alongY ** 2)));
  return Math.hypot(east - startX - alongX * part, south - startY - alongY * part) / width;
}))));
const inBed = (east: number, south: number) => CAMP_MUD.some(([middleX, middleY, width, depth]) => Math.hypot((east - middleX) / width, (south - middleY) / depth) < 0.45);
const VALLEY = { west: -5200, north: -3900, east: 4700, south: 5600 };
const isMeadow = (space: number) => (east: number, south: number) => fromWay(east, south) > space && !inBed(east, south);
/** Inside of the walls only grass grows. */
const isOutside = (east: number, south: number) => isMeadow(1.35)(east, south) && !(east > -3500 && east < -300 && south > -2700 && south < 1900) && !(Math.abs(east) < 900 && Math.abs(south + 1500) < 700);
const grow = (seed: number, count: number, size: [number, number], isFree: (east: number, south: number) => boolean): Plantings["plants"][number]["places"] => scatter(seed, count, VALLEY, size, isFree).map(([east, south, own]) => [...at(east, south), own]);
export const CAMP_GREENS: Plantings["plants"] = [
  { kind: "palm", color: 0x55702f, bark: 0x4f4130, places: [...grow(31, 24, [2.2, 4], isOutside), [...at(1500, 1700), 3], [...at(1900, 1900), 4.2], [...at(-500, 2900), 2.6], [...at(200, 4900), 4]] },
  { kind: "tree", color: 0x3f5424, places: grow(32, 42, [2.2, 4.4], isOutside) },
  { kind: "fern", color: 0x567a35, places: grow(33, 120, [1.2, 3.4], isOutside) },
  { kind: "bush", color: 0x4a6129, places: grow(34, 80, [0.8, 1.8], isOutside) },
  { kind: "grass", color: 0x5f7a2b, places: grow(35, 1300, [0.7, 1.4], isMeadow(0.85)) },
];
