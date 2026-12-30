/*
 * The battlefield of the Cold War, where Varinia Stormsounder is fought: bare earth above a frozen sea, with cliffs of sandstone
 * around it and a huge bridge in the north. Everything was measured in the map of the game, in inches to the east and south of a middle at the end of the bridge.
 */
import type { Outline } from "./blueprint.ts";
import type { GroundRows } from "./ground-rows.ts";
import { WAR_LAND } from "./lands/war.ts";
import { createRandom } from "./random.ts";
import type { Icefalls } from "./scenery/icefalls.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { WarBridge } from "./scenery/war-bridge.ts";
import { along, middleOf } from "./theme.ts";

type Place = [east: number, south: number];
type High = [east: number, south: number, up: number];

const { x: X, y: Y } = WAR_LAND.middle;
export const frontAt = ([east, south]: Place): Place => [X + east, Y - south];
const highAt = ([east, south, up]: High): High => [...frontAt([east, south]), up];

const EDGE: Place[] = [
  [-2100, -1450], [-1300, -1550], [-500, -1750], [-60, -2000], [1360, -2000], [1700, -1850], [2600, -1700], [3300, -1500], [3650, -1000], [3850, -600], [4150, -100], [4000, 500], [3750, 1000], [3300, 1350], [3450, 1700], [3900, 2100],
  [4450, 2250], [4800, 2700], [4650, 3200], [4150, 3300], [3600, 2900], [2900, 2700], [2100, 2600], [1300, 2200], [500, 2050], [-300, 1950], [-1000, 1600], [-1750, 1100], [-2150, 600], [-2250, 100], [-2350, -400], [-2450, -1000],
];
export const FRONT_OUTLINE: Outline = EDGE.map(frontAt);
const FLOOR = middleOf(EDGE);

export const FRONT_GROUND: GroundRows = {
  middle: WAR_LAND.middle, west: -2800, north: -2400, step: 400,
  rows: [
    [-538, -584, -505, -532, -585, -673, -657, -565, -530, -525, -330, 88, 36, -235, -551, -533, -60, -79, -206, -287, -226, -229],
    [-220, -580, -367, -291, -386, -552, -583, -140, 4, 20, 57, 73, 33, 52, 30, 15, 24, -29, -178, -174, -92, 171],
    [-96, -192, -224, -219, -284, -375, -17, -2, 18, 19, 19, 28, 43, 48, 36, 30, -3, -60, -125, -86, 125, 561],
    [-96, -138, -182, -175, -143, 14, 18, 19, 19, 19, 19, 19, 22, 25, 21, -5, -34, -51, -60, -26, 191, 475],
    [-84, -69, -69, -1, 18, 19, 17, 18, 19, 19, 19, 23, 37, 36, 18, 11, 8, -14, -18, 13, 134, 347],
    [-80, -41, -1, 17, 19, 19, 10, 6, 17, 18, 29, 39, 26, 28, 14, 9, 12, 3, 17, -2, 71, 213],
    [8, 14, 18, 7, 15, 19, 14, 1, -7, -10, 17, 6, -12, -2, 10, -9, 2, 4, 13, 0, 0, 50],
    [393, 176, 17, 8, 17, 19, -6, -23, -13, -11, -6, -9, -7, -13, -11, -15, 0, 6, -1, -22, -40, 27],
    [1077, 206, 54, 4, -5, 14, 8, -18, 5, -4, -16, -16, -8, 9, 8, -15, -3, 1, 7, -2, 41, 133],
    [1007, 223, 50, 9, 13, 16, 9, -10, -8, -27, -11, 11, -17, -13, -11, -28, -11, -21, -66, 7, 83, 264],
    [762, 206, 68, 19, 17, -25, -35, -32, -28, -24, -5, 7, -38, -45, -53, -52, -4, -46, -59, 106, 305, 1048],
    [1052, 82, 24, 11, -10, -60, -68, -64, -34, -17, -9, -14, -28, -35, -17, -6, -20, -51, -38, 160, 314, 1666],
    [563, 256, 27, -15, -46, -63, -68, -59, -67, -52, -46, -38, -22, -30, -2, 4, -35, -80, -65, 92, 309, 767],
    [817, 569, 256, -22, -66, -76, -83, -136, -247, -123, -107, -64, 3, 12, 12, -10, -16, -46, -59, -2, 120, 372],
    [833, 624, 284, -31, -68, -96, -359, -659, -513, -403, -315, -158, -37, 12, 1, 15, -2, -27, -43, -26, 80, 177],
    [855, 767, 243, -50, -47, -103, -717, -796, -755, -718, -574, -500, -219, 16, 18, 9, -27, -46, -56, -54, -23, 55],
  ],
};

/** Many wheels went from the bridge to the southeast, and some to the west. */
const ROADS = [
  along(FLOOR, [[600, -1700], [720, -950], [1000, -320], [1543, 85], [2200, 560], [2879, 1032], [3400, 1550], [3800, 2150], [4300, 2850]], 330),
  along(FLOOR, [[560, -900], [-100, -260], [-1112, -46], [-1750, -50]], 260),
];
export const roadAt = (x: number, y: number) => Math.max(...ROADS.map((road) => road(x, y)));

const PYLONS: { foot: High; top: High }[] = [{ foot: [-60, -2700, -520], top: [-130, -1950, 900] }, { foot: [1360, -2700, -520], top: [1431, -1950, 900] }];
const TOWERS: High[] = [[-240, -6700, 1950], [1660, -6700, 1950]];
const SIDES = [-20, 1330];

export const FRONT_BRIDGE: Omit<WarBridge, "wood" | "metal" | "fire" | "smoke"> = {
  kind: "war-bridge",
  deck: { from: highAt([655, -2010, 30]), to: highAt([655, -9300, 40]), width: 1300 },
  pylons: PYLONS.map(({ foot, top }) => ({ foot: highAt(foot), top: highAt(top) })),
  towers: TOWERS.map(highAt),
  fires: ([[1900, -1700, 6], [-1700, 1000, 5], [3650, 900, 5.5], [2600, 2560, 6], [-2250, -1100, 5]] as const).map(([east, south, size]) => [...frontAt([east, south]), size]),
};

/** From the heads of the pylons to the bridge, and from the towers to both sides of them */
export const FRONT_CHAINS = [
  ...PYLONS.flatMap(({ top: [east, south] }, side) => ([[-3300, 60, 1050], [-3900, 60, 1150]] as const).map(([end, up, start]): [High, High] => [[east, south - 60, start], [SIDES[side], end, up]])),
  ...TOWERS.flatMap(([east, south, up], side) => [-5900, -5200, -4500, -7500, -8200, -8900].map((end): [High, High] => [[east, south, up - 60], [SIDES[side], end, 60]])),
].map(([from, to]) => ({ from: highAt(from), to: highAt(to) }));

/** The ice that broke through the sea behind the bridge, like the back of a dragon with its horns. From the middle of the floor */
function buildHorns(): NonNullable<Icefalls["horns"]> {
  const random = createRandom(1374);
  const horns: { radius: number; line: High[] }[] = [
    { radius: 1500, line: [[-2900, -10700, -700], [-2100, -10600, 2000], [-1200, -10450, 4300], [-300, -10350, 5900], [700, -10250, 7100]] },
    { radius: 1100, line: [[6900, -11200, -700], [6400, -11150, 2100], [5900, -11100, 4100], [5200, -11050, 5400], [4500, -11000, 6100]] },
    { radius: 750, line: [[8700, -10900, -700], [8500, -10900, 2300], [8000, -10850, 4300], [7300, -10800, 5300]] },
    { radius: 600, line: [[9200, -9900, 300], [10300, -9600, 1500], [11600, -9300, 2300], [13000, -9100, 3300]] },
    { radius: 430, line: [[2500, -5600, -700], [2200, -5500, 0], [1900, -5400, 350], [1650, -5100, 700]] },
  ];
  for (let index = 0; index < 44; index++) {
    const [east, away] = [-7600 + index * 390 + random() * 300, random()];
    /* the highest in the middle of the ridge */
    const high = (1300 + random() * 3000) * (1 - Math.abs(east - 1500) / 14000);
    const lean = (random() - 0.5) * 2600;
    horns.push({ radius: 380 + random() * 480, line: [[east, -9700 - away * 1600, -800], [east + lean * 0.3, -9800 - away * 1600, high * 0.55], [east + lean, -9700 - away * 1600, high]] });
  }
  return horns.map(({ radius, line }) => ({ radius, line: line.map(([east, south, up]): High => [east - FLOOR[0], south - FLOOR[1], up]) }));
}
export const FRONT_HORNS = buildHorns();

export const FRONT_TREES: Plantings["plants"][number]["places"] = ([
  [-1512, 2565, 3.2, 1], [-1537, 3141, 2.2, 0], [-1129, 1900, 1.6, 0], [-5047, 3111, 3, 26], [-2369, 4406, 1.6, 20], [-4644, 4157, 1.7, 16], [5317, 2562, 1.5, 14], [5330, 1581, 1.3, 22], [5611, 2771, 1.3, 17], [-3300, 4709, 1.3, 0], [-2700, -700, 1.6, -2], [-3300, -1500, 1.3, -3], [2388, 5705, 1.5, 54], [1919, 5570, 1.5, 53],
] as const).map(([east, south, size, up]) => [...frontAt([east, south]), size, up]);
