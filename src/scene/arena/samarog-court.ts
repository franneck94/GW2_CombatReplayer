/*
 * The prison court of Samarog in the Bastion of the Penitent: bare ground between towers of bricks, with a balcony over the abyss in the west.
 * Measured in the map of the game, in inches to the east and to the south of the middle of the players. Heights are those above the floor.
 */
import { METERS } from "../space.ts";
import { polygonBlueprint, type Outline } from "./blueprint.ts";
import type { GroundRows } from "./ground-rows.ts";
import { scatter } from "./scatter.ts";
import type { Bastion } from "./scenery/bastion.ts";
import type { Brickwork } from "./scenery/brickwork.ts";
import type { Flagstones } from "./scenery/flagstones.ts";
import type { Massif } from "./scenery/massif.ts";
import type { Plantings } from "./scenery/plantings.ts";

type Place = [x: number, y: number];

const MIDDLE = { x: -3877, y: 3171, level: -5099 };
const at = (east: number, south: number): Place => [MIDDLE.x + east, MIDDLE.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));
/** In meters to the east and to the north, for the towers */
const meters = (east: number, south: number): Place => [east * METERS, -south * METERS];
const BALCONY = { east: -2057, south: 164, radius: 610 };
/** Around it, from its southern to its northern end */
const balcony = (space: number) => Array.from({ length: 13 }, (_, index): Place => {
  const angle = Math.PI * (0.58 + (index / 12) * 0.84);
  return [BALCONY.east + Math.cos(angle) * (BALCONY.radius + space), BALCONY.south + Math.sin(angle) * (BALCONY.radius + space)];
});

/** What all measures of the court start from */
export const COURT_ORIGIN: Place = [MIDDLE.x, MIDDLE.y];
/** Where grass grows, as its middle and its radius */
export const COURT_GRASS: [east: number, south: number, radius: number][] = [
  [-177, -575, 330], [-480, -640, 230], [600, -310, 220], [310, -160, 190], [-708, -1504, 300], [133, -2035, 330], [430, -1900, 220], [-1106, 973, 330], [-860, 1090, 210], [487, 1416, 210],
  [1062, -1327, 210], [1239, 664, 250], [1327, 2301, 360], [1000, 2180, 240], [1593, -2300, 300], [-1480, -1960, 280], [-700, 2580, 280], [-1500, 560, 200], [-1390, -420, 220], [40, 660, 170],
];
/** Broken slabs that lie on the ground */
export const COURT_FLAGS: Flagstones["places"] = ([
  [200, 1350, 1], [-42, 1207, 1], [921, -1164, 1.4], [913, 585, 1.5], [1191, -452, 1.2], [-872, -2123, 1.2], [-1898, 2001, 1.2], [729, -1016, 1.1], [12, 1455, 0.7], [-787, 1502, 0.9], [-1889, 1803, 0.8], [-1785, 1501, 0.9], [-560, -669, 0.95],
  [-690, 206, 0.95], [222, -1042, 0.95], [1121, 1322, 0.9], [-1364, -1489, 0.8], [-319, -1809, 0.8], [936, -1563, 0.8], [-1200, 188, 1.3], [-1327, 1808, 1.3], [947, 1734, 1.3],
] as const).map(([east, south, size]) => [...at(east, south), size]);

/** The whole ground up to the towers, and the place in it where the spears let nobody through */
export const COURT_OUTLINE: Outline = line([-2230, -2460], [1720, -2460], [1720, 2760], [-2230, 2760], ...balcony(0));
export const COURT_SPEARS: Outline = line([-1145, -1590], [-1112, -400], [-1500, -350], [-1500, 640], [-1060, 700], [-1011, 1670], [1153, 1590], [1020, -1645]);

export const COURT_GROUND: GroundRows = {
  middle: MIDDLE,
  west: -6000,
  north: -5000,
  step: 500,
  flats: [{ west: -2210, north: -2700, east: 2600, south: 2900, height: -12 }],
  rows: [
    [560, -2094, -2091, -2091, -2088, -2083, 560, 560, -45, -1317, -1292, -1214, -1282, -1289, -1334, -1200, 0, 0, 0, 0, 0, 0, 0],
    [560, -2088, -2088, -2088, -2088, -2088, 560, 560, 40, 10, 40, 40, -697, -1116, -1269, -1334, 0, 0, 0, 0, 0, 0, 0],
    [560, -2088, -2088, -2082, -2063, -1380, 560, 131, -31, -98, 40, 40, 40, 40, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-1983, -2054, -2088, -2086, -2022, -1885, -1781, -1622, -749, -261, -108, 40, 40, 40, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-2001, -2083, -2115, -2102, -2030, -1916, -1774, -1741, -965, -154, -7, 40, 32, 40, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-2013, -2090, -2115, -2113, -2047, -1987, -1956, -1910, -424, -8, 7, 40, 40, 40, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-2084, -2088, -2011, -2015, -2067, -2062, -2073, -2061, -441, 40, -3, 0, 25, 17, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-2068, -2051, -1868, -1834, -1939, -2070, -2086, -1983, -399, -3, -3, -3, -3, -3, -3, -2, 0, 0, 0, 0, 0, 0, 0],
    [-2087, -2057, -1285, -1449, -1875, -2029, -2079, -2056, -449, -3, -3, -3, -3, -3, -3, -3, 0, 0, 0, 0, 0, 0, 0],
    [-2088, -2038, -1779, -1727, -1698, -2007, -2088, -2084, -2065, -1703, -3, -3, -3, -3, -3, 17, 0, 0, 0, 0, 0, 0, 0],
    [-2083, -1860, -1859, -2080, -2035, -2061, -2086, -2048, -2058, -1741, -3, -3, -3, -3, -3, -4, 0, 0, 0, 0, 0, 0, 0],
    [-2077, -1855, -1704, -1734, -1723, -2037, -2088, -2035, -1994, -1709, -2, -3, -3, 1, -3, 22, 0, 0, 0, 0, 0, 0, 0],
    [-2049, -2071, -1926, -1633, -1816, -2037, -2087, -2010, -1328, -1043, -3, -3, -3, -3, -3, 40, 0, 0, 0, 0, 0, 0, 0],
    [-1981, -2082, -2017, -1956, -2018, -2064, -2087, -2056, -437, -3, -3, -3, -3, -3, 3, 40, 0, 0, 0, 0, 0, 0, 0],
    [-2031, -2087, -2085, -2071, -2086, -2084, -2088, -2088, -459, 35, -3, -3, -3, -2, 38, 40, 0, 0, 0, 0, 0, 0, 0],
    [-2017, -2071, -2084, -2088, -2088, -2088, -2087, -2084, -459, 6, -3, 9, 14, -2, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-1973, -2038, -2082, -2087, -2088, -2081, -2082, -1976, -385, 40, 40, 40, 39, -2, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-1887, -1988, -1961, -1990, -2099, -2036, -2054, -1960, -413, 40, 40, 40, 40, 36, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [-176, -1797, -1703, 560, -2095, -1871, -1249, 470, 40, 40, 40, 40, 40, 40, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [560, -1689, -1406, 560, -2209, 560, 560, 560, 40, 40, 40, 40, 40, 40, 40, 40, 0, 0, 0, 0, 0, 0, 0],
    [560, 560, 560, 560, -2218, -2288, -2521, -2604, -2625, -2433, -2057, -1758, -1584, -1509, -1655, -1623, 0, 0, 0, 0, 0, 0, 0],
  ],
};
export const COURT_DEPTH = 2110;

const TOWERS = [[-1834, -2050], [-1834, -790], [-1890, 1050], [-1890, 2360], [-900, 3070], [130, 2970], [1100, 2800], [1864, 1720], [1864, 600], [1864, -460], [1864, -1780], [1270, -2720], [110, -2640], [-800, -2760]] as Place[];
export const COURT_BASTION: Omit<Bastion, "kind"> = {
  origin: COURT_ORIGIN,
  height: 2016 * METERS,
  towers: TOWERS.map((tower) => meters(...tower)),
  /* on the other side of the abyss */
  far: ([[-3380, 3990, -300], [-4380, 4000, 60], [-5420, 3620, -200], [-3300, -3900, 0], [-4500, -3800, -260], [-5500, -3300, 100], [-6100, -1500, -500], [-6100, 1700, -420]] as [number, number, number][]).map(([east, south, up]) => ({ at: meters(east, south), up: up * METERS })),
  arches: [
    { from: meters(-1834, -790), to: meters(-1890, 1050), spring: 1210 * METERS, isBroken: true },
    { from: meters(-1834, -2050), to: meters(-1834, -790), spring: 1060 * METERS, isBroken: true },
    { from: meters(-1890, 1050), to: meters(-1890, 2360), spring: 1060 * METERS, isBroken: true },
    { from: meters(-900, 3070), to: meters(130, 2970), spring: 1330 * METERS },
    { from: meters(130, 2970), to: meters(1100, 2800), spring: 1330 * METERS },
    { from: meters(110, -2640), to: meters(1270, -2720), spring: 1330 * METERS },
    { from: meters(-800, -2760), to: meters(110, -2640), spring: 1330 * METERS },
  ],
  walls: [
    { at: meters(2120, 70), size: [30, 56], arch: [9.5, 15] }, { at: meters(2140, 1170), size: [30, 60] }, { at: meters(2140, -1120), size: [32, 58] }, { at: meters(2120, 2350), size: [28, 50] }, { at: meters(2120, -2350), size: [26, 54] },
    { at: meters(-380, 3330), size: [27, 29], arch: [7, 12] }, { at: meters(620, 3230), size: [26, 32], arch: [7, 12] }, { at: meters(1560, 3050), size: [22, 48] }, { at: meters(-1450, 3250), size: [24, 40] },
    { at: meters(-340, -3010), size: [24, 30], arch: [7, 12] }, { at: meters(700, -3050), size: [30, 27], arch: [8, 13] }, { at: meters(1660, -2900), size: [22, 50] }, { at: meters(-1400, -2950), size: [26, 42] },
    { at: meters(-2020, -1430), size: [18, 24], arch: [7, 12] }, { at: meters(-2060, 1720), size: [18, 26], arch: [7, 12] },
  ],
};

/** Galleries of the prison behind the walls, high above the court */
export const COURT_GALLERIES: Brickwork["walls"] = [
  { line: line([-2400, 4250], [600, 4400], [3000, 4300]), bottom: 300, top: 2250, thick: 2.2, broken: 0.4, ledges: 12, openings: { width: 7, height: 14, step: 13.5, up: 27 } },
  { line: line([-2400, -4100], [500, -4250], [3000, -4150]), bottom: 300, top: 2350, thick: 2.2, broken: 0.42, ledges: 12, openings: { width: 7, height: 14, step: 13.5, up: 28 } },
  { line: line([-6900, -2600], [-6700, 200], [-6900, 2700]), bottom: -900, top: 900, thick: 2.4, broken: 0.5, ledges: 13, openings: { width: 8, height: 16, step: 15, up: 24 } },
];

/** To the sun, which stands in the west above the abyss: to the east, up and to the south */
export const COURT_SUN: [number, number, number] = [-0.5, 1, -0.2];
/** Where the shadow of something falls that is so high above the floor */
const shadeOf = ([east, south]: Place, up: number): Place => [east - COURT_SUN[0] * up, south - COURT_SUN[2] * up];
/** The outline around some places, always in the same direction */
function around(places: Place[]): Place[] {
  const sorted = places.toSorted(([a, b], [c, d]) => a - c || b - d);
  const half = (list: Place[]) => {
    const kept: Place[] = [];
    for (const place of list) {
      while (kept.length > 1 && (kept.at(-1)![0] - kept.at(-2)![0]) * (place[1] - kept.at(-2)![1]) - (kept.at(-1)![1] - kept.at(-2)![1]) * (place[0] - kept.at(-2)![0]) <= 0) kept.pop();
      kept.push(place);
    }
    return kept.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.toReversed())];
}
const corners = ([east, south]: Place, wide: number, deep: number): Place[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [east + x * wide, south + y * deep]);
const towerShades = TOWERS.map((tower) => {
  const [wide, deep] = Math.abs(tower[0]) > 1700 ? [270, 305] : [305, 270];
  return around([...corners(tower, wide, deep), ...corners(tower, wide, deep).map((corner) => shadeOf(corner, 2150))]);
});
/** The broken arches between the towers in the west: from one to the other, and the height where they start */
const archShades = ([[TOWERS[1], TOWERS[2], 1210], [TOWERS[0], TOWERS[1], 1060], [TOWERS[2], TOWERS[3], 1060]] as [Place, Place, number][]).flatMap(([[fromEast, from], [toEast, to], spring]) => {
  const [middle, radius, count] = [(from + to) / 2, (to - from) / 2 - 266, 16];
  return Array.from({ length: count }, (_, index) => index).filter((index) => index < 7 || index > 8).map((index) => around([0, 1].flatMap((end) => {
    const angle = ((index + end) / count) * Math.PI;
    return [radius, radius + 122].flatMap((away) => [-83, 83].map((side) => shadeOf([(fromEast + toEast) / 2 + side, middle - Math.cos(angle) * away], spring + Math.sin(angle) * away)));
  })));
});
/** The leaves of a palm on one of the towers */
const palmShades = ([[-1990, 900], [-1834, -560]] as Place[]).flatMap((place) => Array.from({ length: 13 }, (_, index) => {
  const [angle, length] = [index * 0.483 + (index % 3) * 0.1, 130 + (index % 4) * 24];
  const [east, south] = shadeOf(place, 2420);
  const leaf = (away: number, aside: number): Place => [east + Math.cos(angle) * away - Math.sin(angle) * aside, south + Math.sin(angle) * away + Math.cos(angle) * aside];
  return around([leaf(0, 0), leaf(length * 0.5, 15), leaf(length * 0.5, -15), leaf(length, 6)]);
}));
/** Shadows on the ground of the court, in inches to the east and to the south. They are painted, as the shadows of the light only reach a few meters. */
export const COURT_SHADES: Place[][] = [...towerShades, ...archShades, ...palmShades];
const shades = COURT_SHADES.map((shade) => polygonBlueprint(shade));
const isInShade = (east: number, south: number) => shades.some((shade) => shade.isGround(east, south));
/** The same for a place in the game */
export const isShadedCourt = (x: number, y: number) => isInShade(x - MIDDLE.x, MIDDLE.y - y);

const wave = (base: number, size: number, width: number) => (x: number, y: number) => base + size * Math.sin((x + y * 0.7) / width);
export const COURT_ROCKS: Massif["rocks"] = [
  { outline: line([2450, -3400], [2330, -1900], [2420, -500], [2330, 700], [2420, 1900], [2330, 3500], [4600, 3800], [4800, -3600]), height: wave(2380, 260, 420) },
  { outline: line([-2600, 4900], [-1200, 4700], [500, 4850], [2400, 4650], [4600, 3900], [4800, 7200], [-2600, 7200]), height: wave(2700, 300, 520) },
  { outline: line([-2600, -4700], [-900, -4550], [900, -4750], [2500, -4500], [4600, -3700], [4800, -7200], [-2600, -7200]), height: wave(2750, 300, 520) },
  { outline: line([-7300, -6000], [-7100, -3500], [-7500, -1200], [-7200, 1000], [-7500, 3500], [-7200, 6000], [-9600, 6000], [-9600, -6000]), height: wave(1500, 360, 700) },
  { outline: line([-7000, 4700], [-5000, 5000], [-2700, 4800], [-2700, 7200], [-7200, 7200]), height: wave(1500, 300, 600) },
  { outline: line([-7000, -4900], [-5000, -4700], [-2700, -4800], [-2700, -7200], [-7200, -7200]), height: wave(1700, 300, 600) },
];

const COURT = { west: -2150, north: -2400, east: 1650, south: 2700 };
const isOutside = (east: number, south: number) => (Math.abs(east) > 1330 || Math.abs(south) > 1850) && Math.hypot(east + 1900, south - 160) > 850 && TOWERS.every(([towerEast, towerSouth]) => Math.max(Math.abs(east - towerEast), Math.abs(south - towerSouth)) > 430);
const grow = (seed: number, count: number, size: [number, number]): Plantings["plants"][number]["places"] => scatter(seed, count, COURT, size, isOutside).map(([east, south, own]) => [...at(east, south), own]);
const high = (up: number, ...places: [east: number, south: number, size: number][]): Plantings["plants"][number]["places"] => places.map(([east, south, size]) => [...at(east, south), size, up * METERS]);
/** Tufts in the green patches, which nobody has to walk around */
const tufts: Plantings["plants"][number]["places"] = scatter(76, 6000, COURT, [0.4, 0.95], (east, south) => COURT_GRASS.some(([ownEast, ownSouth, radius]) => Math.hypot(east - ownEast, south - ownSouth) < radius * 0.78)).map(([east, south, own]) => [...at(east, south), own]);
export const COURT_PLANTS: Plantings["plants"] = [
  { kind: "grass", color: 0x7d9a38, places: tufts.filter(([x, y]) => !isShadedCourt(x, y)) },
  { kind: "grass", color: 0x3e5226, places: tufts.filter(([x, y]) => isShadedCourt(x, y)) },
  { kind: "grass", color: 0x55692f, places: grow(71, 520, [1, 2.4]) },
  { kind: "fern", color: 0x486b2c, places: grow(72, 70, [1.2, 2.8]) },
  { kind: "bush", color: 0x41602a, places: [...grow(73, 26, [0.9, 2]), ...high(1960, [-1890, 1050, 5], [-1834, -790, 4.4], [1864, 600, 4], [130, 2970, 4.6], [-800, -2760, 4.4], [1864, -1780, 5])] },
  { kind: "palm", color: 0x4d7030, bark: 0x3f3529, places: high(1990, [-1990, 900, 2.6], [1950, 1750, 2.4], [-1000, 3100, 2.2], [1330, -2800, 2.6]) },
  { kind: "tree", color: 0x37521f, places: high(2330, [2700, -900, 5], [2750, 1100, 6], [2650, 2500, 5], [2700, -2600, 5.5], [3200, 200, 6.5], [-700, 5100, 6], [900, 5150, 7], [-900, -5000, 6.5], [1200, -5100, 6], [2300, -4900, 7]) },
];
