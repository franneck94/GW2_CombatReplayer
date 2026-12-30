/*
 * What is around the temple of Matthias: it stands on a rock in the jungle, with the ruins of a city of bricks in the west and broken stairs in the south.
 * Measured in the map of the game, in inches to the east and to the south of the middle of the players. Heights are those above the floor.
 */
import { METERS } from "../space.ts";
import type { Disc } from "./plans.ts";
import { scatter } from "./scatter.ts";
import type { Brickwork } from "./scenery/brickwork.ts";
import type { Massif } from "./scenery/massif.ts";
import type { OldTrees } from "./scenery/old-trees.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Stockade } from "./scenery/stockade.ts";

type Place = [x: number, y: number];

const [X, Y] = [-5937, 5648];
const at = (east: number, south: number): Place => [X + east, Y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));

export const TEMPLE_FLOOR: Disc = { x: X - 2, y: Y + 247, radius: 1345 };
export const TEMPLE_DEPTH = 1250;

/** Where the hall is, and the ground that is higher than the rest */
const HILL = Array.from({ length: 20 }, (_, index): Place => {
  const angle = (index / 20) * Math.PI * 2;
  const radius = 1930 + 130 * Math.sin(index * 2.4);
  return [Math.cos(angle) * radius, Math.sin(angle) * radius - 250];
});
const [EAST, WEST, SOUTHWEST] = [-900, -600, -1050];

export const TEMPLE_ROCKS: Massif["rocks"] = [
  { outline: line(...HILL), height: (_, y) => -34 - Math.max(0, Y - y - 1650) * 0.5 },
  { outline: line([1500, -3400], [4600, -3300], [4800, 3200], [2900, 4300], [1300, 3300], [1700, 1500], [2050, -300], [1700, -1500]), height: () => EAST, color: 0x55382f },
  { outline: line([-1500, -3600], [-1700, -1900], [-2100, -900], [-4600, -700], [-4700, -4300], [-2200, -4400]), height: () => WEST },
  { outline: line([-1900, -900], [-2050, 300], [-1700, 1500], [-1500, 2900], [-2300, 4100], [-4700, 3800], [-4700, -900]), height: () => SOUTHWEST, color: 0x55382f },
];

export const TEMPLE_BRICKS: Brickwork["walls"] = [
  { line: line([-3000, -4100], [-2930, -2700], [-2880, -1980]), top: 1443, thick: 9, broken: 0.35, ledges: 11, pillars: 9 },
  { line: line([-2900, -2000], [-2860, -620]), top: 330, thick: 7, broken: 0.6, ledges: 9, pillars: 9 },
  { line: line([-2790, -640], [-2740, 700], [-2720, 1560]), top: 738, thick: 9, broken: 0.3, ledges: 11, pillars: 10 },
  { line: line([-2720, 1540], [-2700, 2950]), top: 764, thick: 8, broken: 0.5, ledges: 11, pillars: 9 },
  { line: line([3100, -2100], [4300, -900]), top: -180, thick: 6, broken: 0.5, ledges: 8, pillars: 8 },
  { line: line([3300, -900], [4000, -200]), top: 160, thick: 5, broken: 0.5, ledges: 7, pillars: 7 },
  { line: line([1500, 2650], [3150, 2640]), top: 40, thick: 6, broken: 0.35, ledges: 7, pillars: 7 },
  { line: line([2500, 1300], [2900, 900]), top: 64, thick: 5, broken: 0.2, ledges: 6 },
  { line: line([3950, 1700], [4400, 1200]), top: 188, thick: 5, broken: 0.2, ledges: 6 },
];
/** On top of the bricks */
export const TEMPLE_PLASTER: Brickwork["walls"] = [
  { line: line([-3080, -3900], [-3030, -2700], [-2980, -2050]), bottom: 700, top: 1620, thick: 5, broken: 0.75, ledges: 15 },
  { line: line([-2830, -1900], [-2800, -700]), bottom: 100, top: 640, thick: 4.5, broken: 0.6 },
  { line: line([-2810, -500], [-2770, 600], [-2750, 1500]), bottom: 300, top: 1100, thick: 5, broken: 0.7, ledges: 14 },
];
/** Low steps that lead down, and the walls at both sides of them */
export const TEMPLE_STAIRS: Brickwork["walls"] = [
  [14, 1640, 420, -20], [65, 1915, 430, -150], [271, 2180, 440, -294], [586, 2392, 430, -453], [947, 2470, 430, -613], [1290, 2360, 430, -749],
].map(([east, south, half, top], index) => {
  const turn = [0, 0, -0.35, -0.7, -1.1, -1.7][index];
  const [x, y] = [Math.cos(turn) * half, Math.sin(turn) * half];
  return { line: line([east - x, south - y], [east + x, south + y]), top, bottom: top - 190, thick: 9 };
});
export const TEMPLE_PARAPETS: Brickwork["walls"] = [
  { line: line([-480, 1560], [-560, 1850], [-440, 2250], [-150, 2560], [300, 2790], [800, 2860]), top: 120, bottom: -900, thick: 1.6, ledges: 6 },
  { line: line([480, 1560], [560, 1760], [760, 1960], [1080, 2020]), top: 100, bottom: -900, thick: 1.6, ledges: 6 },
];

export const TEMPLE_TOWERS: Stockade["towers"] = [
  [-2560, -2241, 1319], [-2600, -2601, 983], [-2560, -1278, -240], [-2480, 1305, 344], [-2500, 1568, 1267], [-2433, -298, 24], [-2255, 3000, 1143],
].map(([east, south, top]) => ({ place: at(east, south), top, width: 300 }));

export const TEMPLE_TREES: OldTrees["trees"] = [
  { place: at(-3300, -1700), radius: 260, top: at(-3000, -1300) },
  { place: at(2500, -2100), radius: 270, top: at(2250, -1900) },
  { place: at(2650, 1750), radius: 230, top: at(2900, 1500) },
  { place: at(-1900, 3300), radius: 240, top: at(-2200, 3100) },
  { place: at(300, -3400), radius: 220, top: at(100, -3000) },
];

const onHill = (east: number, south: number) => Math.hypot(east, south + 250) < 1950;
const isHall = (east: number, south: number) => Math.hypot(east, south + 250) > 1700 && !(south > 1100 && Math.abs(east - 200) < 700);
/** With the height of the ground there, in meters */
const grow = (seed: number, count: number, area: Parameters<typeof scatter>[2], size: [number, number], up: number): Plantings["plants"][number]["places"] =>
  scatter(seed, count, area, size, (east, south) => !onHill(east, south)).map(([east, south, own]) => [...at(east, south), own, up * METERS - 0.4]);
const EASTERN = { west: 1900, north: -3000, east: 4300, south: 3000 };
const WESTERN = { west: -2600, north: -3400, east: -1900, south: -1000 };
const SOUTHERN = { west: -2500, north: -300, east: -1950, south: 2900 };
const onTop = (seed: number, count: number, size: [number, number]): Plantings["plants"][number]["places"] =>
  scatter(seed, count, { west: -1950, north: -2200, east: 1950, south: 1700 }, size, (east, south) => onHill(east, south) && isHall(east, south)).map(([east, south, own]) => [...at(east, south), own, -1.1]);

export const TEMPLE_PLANTS: Plantings["plants"] = [
  { kind: "palm", color: 0x55632a, bark: 0x4e4231, places: [...grow(11, 22, EASTERN, [2.6, 4.4], EAST), ...grow(12, 14, WESTERN, [2.4, 4], WEST), ...grow(13, 16, SOUTHERN, [3, 4.8], SOUTHWEST)] },
  { kind: "tree", color: 0x3d4f22, places: [...grow(14, 16, EASTERN, [2.4, 4], EAST), ...grow(15, 10, WESTERN, [2, 3.4], WEST), ...grow(16, 10, SOUTHERN, [2.6, 4], SOUTHWEST)] },
  { kind: "fern", color: 0x5d6a2c, places: [...onTop(17, 260, [1.2, 2.6]), ...grow(18, 60, EASTERN, [2, 4], EAST), ...grow(19, 40, WESTERN, [2, 4], WEST)] },
  { kind: "bush", color: 0x47562a, places: [...onTop(20, 90, [0.8, 1.6]), ...grow(21, 40, EASTERN, [1.4, 3], EAST), ...grow(22, 40, SOUTHERN, [1.4, 3], SOUTHWEST)] },
];
