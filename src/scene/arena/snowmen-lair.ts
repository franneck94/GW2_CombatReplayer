/*
 * The lair of the snowmen, where Freezie is fought: a round floor at the bottom of a cave of ice, open to the sky. Behind
 * a band of green ice in the southeast a ledge goes to a gate. Measured in the map of the game, in inches to the east and south of the middle.
 */
import type { Icefalls } from "./scenery/icefalls.ts";

type Place = [east: number, south: number];

export const LAIR = { x: -4625, y: 9134, radius: 1040 };
export const lairAt = ([east, south]: Place): Place => [LAIR.x + east, LAIR.y - south];

/** Frozen water on the high walls, and icicles below their ledges */
export const LAIR_ICE: Omit<Icefalls, "color" | "glow"> = {
  kind: "icefalls",
  curtains: [
    [-500, -2130, 900, 850, 2800], [250, -2060, 800, 800, 2500], [1230, -1560, 900, 650, 2700], [1640, -760, 900, 640, 2900], [1720, 150, 800, 600, 2600], [1720, 980, 700, 560, 2500],
    [-2560, -500, 900, 1550, 3000], [-2480, 420, 900, 1500, 2900], [-1700, 1420, 900, 1500, 2900], [-500, 1960, 900, 1500, 2800], [560, 2180, 700, 1000, 2700], [-1650, -1750, 900, 1000, 2900],
  ],
  heaps: [[-1260, -340, 460, -60, 560], [-1160, 590, 480, -60, 520], [-1060, -800, 480, -60, 480], [-450, -1290, 480, -60, 400], [590, -1230, 480, -60, 420], [1210, -680, 480, -60, 440], [1330, 60, 440, -60, 460], [-290, 1310, 480, -60, 520]],
  rim: 1045,
};

/** The green ice below the ledge */
export const LAIR_BAND: Icefalls["heaps"] = [[300, 1200, 420, -100, 500], [530, 1115, 420, -100, 560], [740, 985, 420, -100, 580], [915, 820, 420, -100, 560], [1050, 640, 420, -100, 500]];

/** The conifers high above the cave, with their height in inches */
export const LAIR_TREES: [east: number, south: number, size: number, up: number][] = [
  [-191, -2158, 1.1, 2950], [-2148, 1576, 1, 3250], [-1396, 1864, 1, 3050], [1710, 1205, 1.1, 2980], [1923, 1755, 0.7, 3050], [-2932, -1244, 1.1, 3100], [-2685, 80, 1.2, 3250], [-2945, -532, 1, 3300], [-208, 2284, 1.1, 3050], [900, -2300, 1, 2850], [2100, -500, 1.1, 3300],
];
