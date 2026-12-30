/*
 * The ice cave of the Whisper of Jormag: a round rock in dark water. Far below it are ten small discs, where each player
 * has to fight alone for a while. Everything was measured in the map of the game, in inches to the east and south of the middle.
 */
import { combineBlueprints, roundBlueprint, type Blueprint } from "./blueprint.ts";
import type { Sample } from "./heights.ts";
import type { StagePlan } from "./plans.ts";
import type { Icefalls } from "./scenery/icefalls.ts";
import type { SoulStreams } from "./scenery/soul-streams.ts";
import type { Theme } from "./theme.ts";

type Place = [east: number, south: number];

export const CAVE = { x: 13, y: 1528, radius: 1085, level: -2136 };
const DISCS: Place[] = [[-1434, -2132], [-2495, -799], [-2488, 788], [-1432, 2167], [-9, 2751], [1430, 2166], [2486, 790], [2482, -793], [1433, -2138], [-2, -2696]];
const DISC = { radius: 514, level: -574 };
/** Everybody lower than this has left the rock. Heights in the game get smaller higher up. */
const BETWEEN = (CAVE.level + DISC.level) / 2;

const caveAt = ([east, south]: Place): Place => [CAVE.x + east, CAVE.y - south];

const WALL: [east: number, south: number, up: number][] = [
  [1950, 0, 2300], [1850, -600, 2400], [1650, -1150, 2300], [1200, -1700, 2400], [600, -2050, 2300], [0, -2100, 2400], [-700, -2000, 2200], [-1200, -1650, 1900], [-1600, -1150, 1600], [-1900, -600, 1500],
  [-2000, 0, 1600], [-1950, 500, 1900], [-1650, 1000, 2300], [-1200, 1550, 2400], [-700, 2000, 2300], [0, 2300, 2300], [700, 2250, 2400], [1250, 1850, 2400], [1650, 1350, 2400], [1900, 700, 2300],
];
export const CAVE_WALL = WALL.map(([east, south, up]): [number, number, number] => [...caveAt([east, south]), up]);

export const CAVE_ICE: Omit<Icefalls, "color" | "glow"> = {
  kind: "icefalls",
  curtains: [
    [-1050, -1880, 900, -300, 1984], [-560, -1990, 850, -456, 1541], [-1560, -1140, 900, -569, 1428], [-1260, -1520, 800, -956, 324], [20, -2010, 900, -1026, 971], [700, -1910, 900, -394, 2300], [1880, 240, 900, -1026, 971], [1780, 760, 900, -1026, 971],
    [-1370, 1370, 900, -581, 1849], [-1730, 940, 900, -815, 1127], [-1070, 1640, 850, -623, 825], [1840, 500, 700, 335, 2232],
  ],
  icicles: [
    [-281, 2101, 620, 1900, 890], [220, 2102, 620, 1900, 760], [-380, -1178, 620, 2415, 870], [-857, 1688, 620, 2014, 1250], [763, 615, 620, 2305, 1000], [432, 165, 620, 2370, 920], [908, 161, 620, 2308, 660], [265, 843, 620, 2375, 560], [1425, 628, 620, 2205, 1000], [513, -1200, 620, 2214, 720], [757, 1346, 620, 2284, 1000],
    [1300, -900, 620, 2200, 900], [1000, -1400, 620, 2250, 800], [-1000, 1200, 620, 2250, 850], [-300, 1500, 620, 2300, 900], [1350, 1250, 620, 2200, 900], [100, -1650, 620, 2300, 900],
  ],
  heaps: [
    [-398, -1788, 1000, -860, -60], [405, -1775, 900, -860, -160], [-1261, -1214, 900, -860, -260], [1442, -1225, 900, -860, -40], [1673, -349, 800, -860, -180], [-1501, 1018, 900, -860, -150], [-702, 1649, 900, -860, -220], [155, 1855, 900, -860, -120], [1507, 889, 800, -860, -200], [943, 1579, 900, -860, -90],
    [-1420, -300, 560, -860, -330], [-1500, 380, 560, -860, -260], [1260, 300, 420, -860, -380], [300, 1320, 420, -860, -400], [-700, -1160, 440, -860, -360],
  ],
  rim: 1078,
};

/** Ribbons of light that wind through the air */
export const CAVE_LIGHTS: SoulStreams["streams"] = ([
  { width: 34, line: [[-1500, -900, 500], [-900, -1500, 800], [-100, -1650, 620], [700, -1500, 900], [1450, -850, 760], [1650, 100, 520]] },
  { width: 30, line: [[1500, 1050, 420], [700, 1650, 760], [-200, 1750, 580], [-1000, 1450, 860], [-1600, 700, 640], [-1700, -200, 820]] },
  { width: 40, line: [[-1500, -500, 1250], [-600, -1300, 1500], [200, -1400, 1400], [1000, -1000, 1250], [1500, 0, 1350]] },
] satisfies { width: number; line: [number, number, number][] }[]).map(({ width, line }) => ({ width, line: line.map(([east, south, up]): [number, number, number] => [...caveAt([east, south]), up]) }));

/** The rock, and the discs once somebody is there */
export function planWhisper(samples: Sample[], theme: Theme, alone: Theme): StagePlan[] {
  const rock = roundBlueprint(CAVE.x, CAVE.y, CAVE.radius);
  const discs = combineBlueprints(DISCS.map((place): Blueprint => roundBlueprint(...caveAt(place), DISC.radius)));
  /* those who fall into the water come below the rock as well */
  const below = samples.filter(([x, y, z]) => z > BETWEEN && discs.isGround(x, y));
  const above = samples.filter(([, , z]) => z <= BETWEEN);
  return [
    { blueprint: rock, surroundings: rock, theme, isApart: true, samples: above.length > 0 ? above : [[CAVE.x, CAVE.y, CAVE.level]] },
    ...(below.length > 0 ? [{ blueprint: discs, surroundings: discs, theme: alone, isApart: true, samples: below }] : []),
  ];
}
