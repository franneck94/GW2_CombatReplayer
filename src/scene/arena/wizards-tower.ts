/*
 * The Lonely Tower in inches of the game, x to the east and y to the north: the court in front of it, where Eparch waits, and the hall of Cerus and Deimos inside.
 * The sizes were measured in the real map. All outlines are counterclockwise, and angles are in degrees from the east over the south.
 */
import type { Outline } from "./blueprint.ts";

type Place = [x: number, y: number];
type Round = [x: number, y: number, radius: number];

/** What lies on the floor of a room */
export interface TowerFloor {
  outline: Outline;
  /** The slabs follow the walls. */
  angle: number;
  /** Where the flesh of the kryptis spreads, and the tar that comes out of it */
  flesh: Outline[];
  tar: Round[];
}

export interface Panel {
  at: Place;
  size: [length: number, width: number];
  angle: number;
}

export const COURT: TowerFloor & { grass: Round[]; panels: Panel[]; plates: Place[] } = {
  outline: [[-70, 4560], [-830, 3365], [-990, 3045], [1055, 905], [1425, 765], [1910, 950], [2345, 1110], [2370, 1620], [2760, 2125], [3310, 2260], [3310, 3525]],
  angle: 17,
  flesh: [
    [[245, 4040], [825, 3985], [720, 3345], [135, 3450]],
    [[1000, 4130], [1840, 3965], [2000, 3605], [1380, 3090], [1035, 3550]],
    [[1920, 3585], [2630, 3460], [2505, 2755], [1840, 2905]],
    [[1400, 3090], [2025, 3295], [2145, 2745], [1610, 2525]],
    [[1195, 2255], [1745, 2480], [1960, 1915], [1400, 1675]],
    [[865, 2100], [1400, 2010], [1335, 1400], [735, 1515]],
    [[-80, 2285], [460, 2385], [610, 1825], [70, 1700]],
    [[-480, 2780], [-210, 3030], [0, 2975], [275, 3180], [605, 2675], [130, 2355], [-230, 2490]],
  ],
  tar: [[1035, 3755, 285], [875, 3550, 275], [645, 3230, 275], [505, 3045, 230], [850, 2815, 210], [1355, 2720, 195], [435, 3460, 220], [1610, 3985, 205], [20, 2675, 205], [365, 2010, 205], [1975, 2515, 285], [2185, 2745, 160], [1840, 2445, 185], [1585, 3575, 115], [205, 3595, 130]],
  grass: [[275, 2885, 205], [415, 2770, 155], [2230, 2400, 210], [1400, 1640, 75]],
  panels: [
    { at: [345, 4250], size: [681, 340], angle: 17 },
    { at: [1170, 4080], size: [506, 294], angle: 17 },
    { at: [2145, 3735], size: [635, 285], angle: 16 },
    { at: [2945, 3460], size: [690, 340], angle: 16 },
    { at: [-615, 2950], size: [589, 304], angle: 48 },
    { at: [-100, 2345], size: [515, 285], angle: 48 },
    { at: [620, 1640], size: [644, 285], angle: 48 },
    { at: [1265, 1075], size: [672, 377], angle: 48 },
  ],
  /** Under the tall pillars */
  plates: [[743, 4266], [1571, 4018], [-429, 2504], [149, 1913]],
};
/** The pillars that the kryptis have reached */
export const REACHED = [1, 3];
/** The wall of light around the fight */
export const BARRIER = { x: 1117, y: 2803, radius: 1213 };
/** Low pedestals with a blue ball */
export const ORBS: Place[] = [[503, 2138], [1170, 1473], [-150, 2802], [2495, 3314], [1559, 3598], [628, 3881]];
/** The foot of the tower itself */
export const FOOT: Place = [2620, 1790];
/** The rows of arches of the palace */
export const ARCADES: [from: Place, to: Place][] = [[[3450, 3735], [-130, 4845]], [[-230, 4790], [-1095, 3460]]];

export const HALL: TowerFloor & { windows: number; middle: Place; inlay: Round; rosettes: Place[]; pillars: Place[]; overgrown: number[] } = {
  outline: [[1830, 695], [2275, 1150], [2685, 1460], [2930, 1765], [3140, 2220], [3370, 2755], [3425, 2995], [2885, 3250], [2335, 3505], [1760, 3760], [1200, 4025], [935, 3465], [480, 2965], [330, 2755], [140, 2410], [545, 2025], [1000, 1575], [1440, 1150]],
  angle: 25,
  flesh: [
    [[835, 2845], [1380, 2845], [1380, 2305], [1145, 2300], [1010, 2155], [670, 2450], [835, 2640]],
    [[2325, 3065], [2655, 2905], [2590, 2505], [2340, 2385], [1990, 2715]],
    [[2210, 2220], [2610, 2175], [2770, 2310], [3035, 2050], [2625, 1520], [2400, 1635], [2105, 1710]],
  ],
  tar: [[975, 2440, 120], [2590, 2680, 120], [2830, 1920, 130], [2670, 1705, 70]],
  /** So many of the first sides of the outline are made of golden windows. */
  windows: 6,
  /** Between the pillars */
  middle: [1735, 2470],
  inlay: [2065, 2265, 425],
  /** All have a radius of 209. */
  rosettes: [[1360, 3645], [1915, 3380], [3030, 2800], [985, 2030], [1450, 1590], [1880, 1165]],
  pillars: [[1485, 3190], [2610, 2665], [975, 2450], [1865, 1565]],
  overgrown: [1, 2],
};
