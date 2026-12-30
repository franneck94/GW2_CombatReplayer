/*
 * The hall of the Mursaat Overseer in the Bastion of the Penitent: grates in a cellar with arches, below the broken floor of a round hall with a dome.
 * Measured in the map of the game, in inches to the east and to the south of the middle of the players. Heights are those above the floor.
 */
import { METERS } from "../space.ts";
import { scatter } from "./scatter.ts";
import type { Brickwork } from "./scenery/brickwork.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Vault } from "./scenery/vault.ts";

type Place = [x: number, y: number];

const MIDDLE = { x: 2722, y: 4067 };
const at = (east: number, south: number): Place => [MIDDLE.x + east, MIDDLE.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));

const FLOOR = 700;
const HALL = { east: -100, south: 60, radius: 2280 };

/** The hole in the floor is a bit wider than in the game, where it covers the outer grates for a camera above it. */
const HOLE = line(
  [-1390, -900], [-1420, -1200], [-900, -1330], [-520, -1240], [-150, -1250], [330, -1330], [760, -1260], [1180, -1300], [1330, -900], [1260, -500], [1320, -150], [1290, 250], [1420, 560], [1290, 900], [1330, 1330],
  [900, 1480], [500, 1400], [180, 1520], [-330, 1410], [-560, 1560], [-1000, 1430], [-1440, 1480], [-1500, 1050], [-1400, 700], [-1530, 420], [-1400, 100], [-1480, -300],
);

/** Whether something can lie there, between the hole and the wall */
const isOnFloor = (space: number) => (east: number, south: number) => (east < -1500 - space || east > 1420 + space || south < -1330 - space || south > 1520 + space) && Math.hypot(east - HALL.east, south - HALL.south) < HALL.radius - 60 - space;
const AREA = { west: -2400, north: -2250, east: 2200, south: 2350 };
const lay = (seed: number, count: number, size: [number, number], space: number) => scatter(seed, count, AREA, size, isOnFloor(space)).map(([east, south, own]): [number, number, number] => [...at(east, south), own]);

export const HALL_VAULT: Omit<Vault, "kind" | "brick" | "slab" | "rib" | "ivy"> = {
  middle: at(HALL.east, HALL.south), radius: HALL.radius, floor: FLOOR, spring: 1500, top: 3170, hole: 330, ribs: 18,
  gap: { from: -1.86, to: -0.98, low: 1050, high: 2850 },
  edge: HOLE,
  rubble: [
    { color: 0x4a4740, places: lay(61, 420, [14, 70], 30) },
    { color: 0x5b5548, places: [...lay(62, 60, [110, 300], 160), [...at(-1750, -1100), 640], [...at(-900, -1800), 700], [...at(-400, -1950), 560], [...at(-1500, 1500), 620], [...at(300, 2000), 520]] },
    /* large pale blocks that fell down from the dome */
    { color: 0x9c9278, places: [[...at(1760, -620), 900], [...at(1640, -120), 520], [...at(1500, -1130), 480], [...at(1680, 1050), 560], [...at(-1330, 1700), 520], [...at(-1880, 420), 430]] },
  ],
};

/** The cellar, open to three sides through arches */
const TOP = FLOOR - 134;
export const HALL_WALLS: Brickwork["walls"] = [
  { line: line([-1720, 1900], [-1720, -1560]), top: TOP, thick: 1.5, openings: { width: 6.4, height: 11.2, step: 10.5, up: 0 } },
  { line: line([-1720, 1900], [1650, 1900]), top: TOP, thick: 1.5, openings: { width: 10.5, height: 12, step: 17, up: 0 } },
  { line: line([1650, 1900], [1650, 250]), top: TOP, thick: 1.5, openings: { width: 8, height: 11.5, step: 14, up: 0 } },
  { line: line([1650, 250], [1650, -1560]), top: TOP, thick: 1.8, ledges: 6, pillars: 11 },
  { line: line([1650, -1560], [-1720, -1560]), top: TOP, thick: 1.8, ledges: 6, pillars: 14 },
];
/** What is behind the arches */
export const HALL_BACKS: Brickwork["walls"] = [
  { line: line([-1960, 2150], [-1960, -1800]), top: TOP },
  { line: line([-1960, 2150], [1900, 2150]), top: TOP },
  { line: line([1900, 2150], [1900, 250]), top: TOP },
];

const UP = FLOOR * METERS;
const grow = (seed: number, count: number, size: [number, number], space: number): Plantings["plants"][number]["places"] => lay(seed, count, size, space).map(([x, y, own]) => [x, y, own, UP]);
const on = (...places: [east: number, south: number, size: number][]): Plantings["plants"][number]["places"] => places.map(([east, south, size]) => [...at(east, south), size, UP]);
export const HALL_PLANTS: Plantings["plants"] = [
  { kind: "fern", color: 0x6a8a34, places: [...on([-820, -1420, 5], [1330, 150, 4], [380, 1580, 7], [-1480, 560, 5], [1480, -950, 5], [-1620, -700, 5], [-250, -1420, 4]), ...grow(63, 26, [2.4, 5], 60)] },
  { kind: "fern", color: 0x84331e, places: [...on([330, -1480, 5], [480, -1600, 6], [620, -1750, 5], [-950, 1950, 6], [-780, 2050, 6], [-1130, 1600, 4], [90, 1650, 4], [-1500, -1330, 5]), ...grow(64, 12, [2.4, 4.5], 120)] },
  { kind: "bush", color: 0x4d6a22, places: [...on([-1900, -1300, 4], [-1700, -1500, 4.5], [-2100, -250, 4], [800, -2000, 5], [1300, -1500, 5], [1500, -1300, 4]), ...grow(65, 30, [1.6, 3.2], 100)] },
  { kind: "grass", color: 0x5c6e2a, places: grow(66, 420, [1, 2.2], 10) },
];
