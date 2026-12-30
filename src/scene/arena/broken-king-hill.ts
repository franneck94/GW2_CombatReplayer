/*
 * The hill of the Broken King in the Hall of Chains: snow before the closed gate of a fortress, with an abyss on the other sides.
 * Measured in the map of the game, in inches to the east and to the south of its middle. Heights are those above the floor.
 */
import type { Outline } from "./blueprint.ts";
import { deadRoots } from "./dead-roots.ts";
import type { GroundRows } from "./ground-rows.ts";
import { scatter } from "./scatter.ts";
import type { Brickwork } from "./scenery/brickwork.ts";
import type { Gatehouse } from "./scenery/gatehouse.ts";
import type { Massif } from "./scenery/massif.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Slabs } from "./scenery/slabs.ts";

type Place = [x: number, y: number];

export const KING_MIDDLE = { x: 4753, y: 8288, level: -4393 };
const at = (east: number, south: number): Place => [KING_MIDDLE.x + east, KING_MIDDLE.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));

/** Up to the walls in the north, and to the edge of the snow elsewhere */
export const KING_OUTLINE: Outline = line(
  [-2230, 60], [-2360, -330], [-1450, -860], [-1240, -1130], [120, -1190], [540, -1060], [1240, -720], [1500, -560], [1930, 330],
  [1870, 480], [1758, 716], [1447, 1110], [1276, 1229], [1011, 1229], [871, 1369], [576, 1416], [389, 1416], [249, 1649], [0, 1742], [-296, 1711], [-747, 1384], [-933, 1322], [-1556, 1431], [-1836, 840], [-1976, 778], [-2225, 498],
);

/** Where the hill ends the heights are those of the last snow, so that it does not hang down there. */
export const KING_GROUND: GroundRows = {
  middle: KING_MIDDLE, west: -2400, north: -1400, step: 200,
  rows: [
    [20, 20, 20, 20, 20, 20, 30, 40, 40, 45, 50, 50, 55, 60, 60, 60, 70, 80, 90, 95, 100, 100, 100, 100],
    [20, 20, 20, 20, 20, 25, 30, 40, 45, 45, 50, 55, 55, 60, 65, 70, 80, 85, 90, 95, 100, 100, 100, 100],
    [15, 15, 15, 15, 20, 20, 27, 10, 10, 18, 26, 27, 27, 46, 60, 70, 75, 80, 90, 95, 100, 100, 100, 100],
    [-10, -8, -5, 0, 8, 2, 2, -8, -11, 1, 15, 19, 20, 23, 33, 40, 58, 70, 85, 95, 100, 100, 100, 100],
    [-20, -15, -10, -3, -20, -10, -8, -16, -20, -16, -1, 8, 17, 19, 19, 24, 41, 63, 80, 88, 95, 100, 100, 100],
    [-22, -10, -9, -32, -22, -15, -15, -22, -26, -23, -15, -7, 6, 17, 19, 20, 27, 44, 64, 75, 80, 85, 90, 90],
    [-45, -45, -43, -39, -27, -23, -27, -29, -26, -22, -19, -14, -1, 11, 14, 14, 18, 27, 41, 56, 54, 48, 60, 60],
    [-50, -50, -46, -40, -33, -31, -32, -32, -29, -20, -20, -20, -5, 3, 1, -1, 11, 23, 31, 42, 37, 36, 40, 40],
    [-60, -60, -60, -41, -38, -35, -30, -33, -33, -26, -25, -22, -7, -3, -6, 1, 16, 26, 30, 40, 40, 36, 35, 35],
    [-65, -65, -65, -47, -38, -36, -35, -41, -42, -34, -24, -18, -10, 2, 2, 8, 19, 26, 27, 29, 37, 7, 0, 0],
    [-65, -65, -62, -58, -40, -38, -37, -39, -37, -19, -5, -1, 9, 18, 15, 16, 21, 23, 23, 27, 29, 10, 0, 0],
    [-60, -60, -58, -52, -46, -38, -28, -23, -14, 6, 13, 19, 21, 20, 19, 19, 19, 19, 20, -3, -10, -10, -10, -10],
    [-60, -60, -58, -52, -46, -40, -27, -10, 3, 15, 19, 30, 32, 23, 17, 17, 16, 13, -20, -30, -30, -30, -30, -30],
    [-60, -60, -58, -55, -52, -49, -40, -40, -30, -2, 29, 34, 24, 4, -9, -30, -40, -45, -45, -45, -45, -45, -45, -45],
    [-60, -60, -58, -55, -52, -50, -45, -40, -30, 0, 26, 26, 4, -25, -40, -45, -45, -45, -45, -45, -45, -45, -45, -45],
    [-60, -60, -58, -55, -52, -50, -45, -40, -30, 0, 20, 20, 0, -25, -40, -45, -45, -45, -45, -45, -45, -45, -45, -45],
  ],
};

export const KING_GATE: Omit<Gatehouse, "kind" | "tint" | "trim" | "embers"> = { place: at(-560, -1150), facing: at(-560, 0), door: [540, 460], height: 930, width: 1330, foot: 90 };

const windows = { width: 0.9, height: 1.7, step: 8.5 };
export const KING_WALLS: Brickwork["walls"] = [
  { line: line([-2640, -240], [-2100, -590], [-1230, -1120]), bottom: -120, top: 950, thick: 2.4, broken: 0.12, openings: { ...windows, up: 15 } },
  { line: line([100, -1210], [560, -1090], [1260, -770], [1490, -640]), bottom: -60, top: 1080, thick: 2.4, broken: 0.1, openings: { ...windows, step: 6.5, up: 18 } },
  { line: line([1460, -640], [1960, 360]), bottom: -60, top: 800, thick: 2.6, broken: 0.3 },
  /* the fortress goes on behind them, higher and higher */
  { line: line([-2500, -1000], [-1900, -1500], [-1250, -1750]), bottom: 500, top: 1580, thick: 2.2, broken: 0.25, ledges: 9, openings: { width: 1.7, height: 5, step: 4.4, up: 17 } },
  { line: line([-1150, -1980], [-250, -1980], [-250, -1500]), bottom: 700, top: 2250, thick: 2.2, broken: 0.18, ledges: 11, openings: { width: 1.5, height: 4, step: 5.5, up: 26 } },
  { line: line([240, -1700], [900, -1420], [1700, -1080]), bottom: 800, top: 1950, thick: 2.2, broken: 0.28, ledges: 10, openings: { width: 1.9, height: 5.5, step: 4.8, up: 16 } },
  { line: line([400, -2280], [1100, -2080], [1100, -1600]), bottom: 1500, top: 3050, thick: 2.2, broken: 0.35, battlements: true, openings: { width: 1.4, height: 4, step: 7, up: 24 } },
];

const wave = (base: number, size: number, width: number) => (x: number, y: number) => base + size * Math.sin((x + y * 0.7) / width);
/** Below the snow, and around the fortress */
export const KING_ROCKS: Massif["rocks"] = [
  { outline: line([-2330, 90], [-2300, 560], [-2020, 850], [-1900, 900], [-1620, 1520], [-940, 1400], [-770, 1460], [-320, 1800], [10, 1830], [300, 1730], [440, 1490], [900, 1440], [1040, 1300], [1310, 1290], [1530, 1160], [1840, 750], [1990, 380], [1560, -500], [0, -1000], [-1400, -800]), height: () => -78 },
  /* ledges that are a good deal lower */
  { outline: line([-900, 1250], [-1250, 1900], [-500, 2230], [200, 2100], [600, 2330], [1000, 2150], [1080, 1750], [1420, 1700], [1400, 1100]), height: wave(-1420, 120, 300) },
  { outline: line([2050, -300], [2700, -330], [3000, 100], [3900, -100], [4100, 420], [2700, 620], [2100, 300]), height: wave(-420, 90, 300) },
  { outline: line([-2500, -1700], [-1000, -2350], [300, -2600], [1500, -2350], [2500, -1900], [3000, -3000], [2400, -5000], [-2800, -5000], [-3300, -2600]), height: wave(1700, 320, 520) },
  { outline: line([2500, -1700], [2150, -900], [2700, -500], [4400, -600], [5200, -2200], [3700, -3000]), height: wave(1250, 330, 470) },
  { outline: line([-2900, -200], [-2750, -1100], [-3300, -1900], [-5200, -2300], [-5600, -600], [-4200, 100]), height: wave(820, 260, 430) },
];
export const KING_PEAKS: Slabs["rocks"] = [
  { color: 0x4e4844, moss: 0x9fb0b8, places: [[-2291, 5736, 2400, 100], [-75, -3361, 2600, 4600], [-1900, -3435, 2300, 3700], [1151, -3300, 2500, 5000], [3643, -3533, 2600, 5200], [-5600, 2900, 2200, 700], [5600, 2600, 2300, 1500]].map(([east, south, width, height]) => [...at(east, south), width, height]) },
  { color: 0x2b363c, moss: 0x8fa2ab, places: [[-5200, 1200, 2000, 300], [4600, 1900, 2000, 500], [3300, 4100, 1700, -800], [-3900, 4300, 1900, -700], [1500, 5200, 1900, -300], [-600, 6600, 2600, 900]].map(([east, south, width, height]) => [...at(east, south), width, height]) },
];
export const KING_ROOTS = [
  ...deadRoots(3, at(-2050, 780), -420, 620, 7), ...deadRoots(4, at(2180, 700), -520, 760, 8), ...deadRoots(5, at(-1250, 1650), -640, 430), ...deadRoots(6, at(-2900, 200), -300, 600), ...deadRoots(8, at(2300, 200), 40, 480),
];

const HILL = { west: -2200, north: -1050, east: 1900, south: 1700 };
const isSnow = (east: number, south: number) => {
  const [from, to] = [Math.hypot((east + 250) / 2050, (south - 150) / 1450), south > -1000 + Math.max(0, Math.abs(east + 560) - 500) * 0.55];
  return from < 0.98 && to;
};
/** Dry shrubs that look out of the snow */
export const KING_PLANTS: Plantings["plants"] = [
  { kind: "grass", color: 0x24211f, places: scatter(51, 110, HILL, [1.1, 2.1], isSnow).map(([east, south, size]) => [...at(east, south), size]) },
  { kind: "grass", color: 0x3a3732, places: scatter(52, 150, HILL, [0.6, 1.4], isSnow).map(([east, south, size]) => [...at(east, south), size]) },
];
