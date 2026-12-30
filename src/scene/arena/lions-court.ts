/* The plaza of old Lion's Arch after its fall, measured in the map of the game in inches to the east and south of its middle */
import { METERS } from "../space.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Stockade } from "./scenery/stockade.ts";
import type { Wreckage } from "./scenery/wreckage.ts";

export const COURT = { x: 72, y: 4499, radius: 2458 };
const courtAt = (east: number, south: number): [number, number] => [COURT.x + east, COURT.y - south];

/** Drifts of sand that lie on the stones, with half of their sizes */
const DRIFTS: [east: number, south: number, wide: number, deep: number][] = [[-610, 1450, 1010, 520], [1960, 150, 480, 700], [2030, -980, 510, 420], [1990, 860, 420, 380], [860, 1570, 380, 330], [-1560, 1660, 370, 420]];
/** For the painter, in meters: 1 in the middle of a drift */
export const sandAt = (x: number, y: number) => Math.max(0, ...DRIFTS.map(([east, south, wide, deep]) => Math.min(0.85, (1.15 - Math.hypot((x / METERS - east) / wide, (y / METERS - south) / deep)) * 1.6)));

export const COURT_BRIDGES: Pick<Stockade, "decks" | "walls" | "towers" | "bridges"> = {
  walls: [], towers: [], bridges: [],
  decks: ([[[2130, -780, 14], [3650, -1500, 330], 640], [[620, -2010, 14], [1250, -3300, 260], 760], [[-1800, 1960, 14], [-2200, 3500, 260], 520], [[-2100, -1950, 14], [-2500, -3500, 220], 560]] as [number[], number[], number][]).map(([from, to, width]) => ({
    from: [...courtAt(from[0], from[1]), from[2]] as [number, number, number], to: [...courtAt(to[0], to[1]), to[2]] as [number, number, number], width, isOpen: true,
  })),
};

export const COURT_WRECKS: Pick<Wreckage, "houses" | "gates" | "posts" | "fires"> = {
  houses: ([[1180, -2350, 1.1], [3300, -700, 1.5], [3260, 1500, 1.5], [-1800, 3250, 1.2], [-2700, -1500, 1.1], [2100, 2650, 1.3], [-3300, 700, 1.2], [200, -3400, 1.4]] as const).map(([east, south, size]) => [...courtAt(east, south), size]),
  gates: ([[900, 2780, 1], [-1250, -2750, 1.1]] as const).map(([east, south, size]) => [...courtAt(east, south), size]),
  posts: ([[2270, -510, 15], [-2140, 1280, 9], [-1320, -1960, 15], [-590, -2290, 11], [-2390, -560, 12], [900, 2300, 7]] as const).map(([east, south, high]) => [...courtAt(east, south), high]),
  fires: ([[1300, -2300, 4], [3050, -760, 6], [3100, 1420, 6], [-1750, 3050, 4], [-2600, -1450, 4], [2000, 2550, 5], [100, -3250, 6], [600, -2360, 2.4]] as const).map(([east, south, size]) => [...courtAt(east, south), size]),
};

const plants = (places: (readonly [number, number, number])[]) => places.map(([east, south, size]): [number, number, number] => [...courtAt(east, south), size]);
export const COURT_PLANTS: Plantings["plants"] = [
  { kind: "palm", color: 0x4a5528, bark: 0x5c4a38, places: plants([[1080, 2480, 1.7], [2590, -400, 1.6], [-1730, -2740, 2], [20, -2490, 1.8], [-2960, -340, 1.5], [2530, 740, 1.4], [540, 2500, 1.4], [-1590, -2760, 1.5], [2590, 1450, 1.6], [-2620, 2100, 1.7], [1800, -2500, 1.8]]) },
  { kind: "bush", color: 0x4c5428, places: plants([[1300, 2420, 1.3], [1570, 2300, 1.5], [540, 2620, 1.4], [-2260, 1900, 1.2], [-2500, 800, 1.3], [2550, 1100, 1.4], [160, -2540, 1.3], [-2560, -900, 1.4], [1700, -2250, 1.2], [-900, 2560, 1.2], [2700, -300, 1.2]]) },
];
