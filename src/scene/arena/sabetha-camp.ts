/*
 * The camp of Sabetha in Spirit Vale: her platform hangs between giant trees in a deep gorge, among walls of iron that burn.
 * All places were measured in the map of the game. Here they are in inches from the middle of the platform, to the east and to the south.
 */
import type { IronCamp } from "./scenery/iron-camp.ts";
import type { Massif } from "./scenery/massif.ts";

type Spot = [east: number, south: number];

export const SABETHA_MIDDLE = { x: -5090, y: 3319 };
/** From the platform to the ground of the gorge, in inches */
export const CAMP_DEPTH = 2450;

const place = ([east, south]: Spot): [x: number, y: number] => [SABETHA_MIDDLE.x + east, SABETHA_MIDDLE.y - south];
const placed = <Rest extends unknown[]>(spots: [east: number, south: number, ...rest: Rest][]) => spots.map(([east, south, ...rest]) => [...place([east, south]), ...rest] as [x: number, y: number, ...rest: Rest]);
const away = (x: number, y: number, [east, south]: Spot) => Math.hypot(x - SABETHA_MIDDLE.x - east, SABETHA_MIDDLE.y - y - south);

/** Where the bridge ends */
export const BRIDGE_CLIFF: Spot = [2090, -2010];
const [SAND, BLUE, MOSSY] = [0x8a7764, 0x3f4a50, 0x574d3e];
export const CAMP_ROCKS: Massif["rocks"] = [
  { outline: ([[1600, -3150], [1660, -2560], [1800, -2130], [2010, -1990], [2160, -1850], [2380, -1660], [2720, -1420], [3100, -1330], [3600, -1400], [4300, -1500], [4900, -2000], [4700, -3500], [3200, -3700], [2200, -3600]] as Spot[]).map(place), height: (x, y) => 352 + Math.max(0, away(x, y, BRIDGE_CLIFF) - 500) * 0.17, color: SAND },
  { outline: ([[-1850, -3700], [-2080, -3280], [-2500, -2900], [-2720, -2400], [-3300, -2100], [-3500, -1350], [-3750, -930], [-4500, -760], [-6400, -900], [-6400, -5600], [-1900, -5600]] as Spot[]).map(place), height: (x, y) => 620 + Math.min(2500, Math.max(0, away(x, y, [-1700, -1700]) - 1900) * 2.1), color: SAND },
  { outline: ([[3500, -900], [4300, -500], [5200, 300], [6400, 200], [6400, -3000], [4500, -2300]] as Spot[]).map(place), height: () => -60, color: BLUE },
  /* a round place with moss in the west */
  { outline: Array.from({ length: 18 }, (_, index) => place([-4330 + Math.cos((index / 18) * Math.PI * 2) * 1290, 1420 + Math.sin((index / 18) * Math.PI * 2) * 1230])), height: () => 300, color: MOSSY },
  { outline: ([[2700, 700], [3100, 1500], [3300, 2600], [4400, 3600], [6400, 3800], [6400, 700], [4300, 300]] as Spot[]).map(place), height: () => -900, color: MOSSY },
];

const slab = (east: number, south: number, width: number, height: number): [x: number, y: number, width: number, height: number] => [...place([east, south]), width, height];
export const CAMP_SLABS = [
  { color: 0x3f4a50, places: [slab(1620, -2250, 640, -330), slab(2350, -1480, 700, -380), slab(3050, -1130, 800, -360), slab(1250, -3650, 800, 500), slab(-1750, -2950, 700, -500), slab(-3050, -1650, 700, -300), slab(600, -4900, 1100, 1300), slab(-700, -5200, 1200, 1700)] },
  { color: 0x8a7764, places: [slab(-3560, 700, 760, 1000), slab(-3300, 300, 520, 420), slab(5200, 600, 900, 900)] },
];

export const CAMP_TREES = ([
  [1575, 1700, 430, 1900, 2150], [-1440, -1800, 440, -1750, -2300], [1160, 3230, 500, 1250, 3650], [150, -3950, 330, 420, -4500], [3480, -2850, 540, 3800, -3200],
  [-2880, 3620, 370, -3100, 4150], [4500, 150, 280, 4800, 300], [-4250, 700, 330, -4500, 500], [-300, 5400, 400, -300, 5800],
] as const).map(([east, south, radius, topEast, topSouth]) => ({ place: place([east, south]), radius, top: place([topEast, topSouth]) }));

/** Bent roots of the trees below the platform and over it */
export const CAMP_ROOTS = ([
  [120, [900, 1150, -2400], [1250, 1500, -1500], [1100, 2100, -900], [500, 2600, -1100], [-100, 2900, -2300]],
  [110, [-2900, 3300, -900], [-2700, 2700, 250], [-2150, 2350, 330], [-1650, 2250, 60], [-1300, 2350, -500]],
  [130, [-300, -3700, -500], [-900, -3350, 500], [-1300, -2900, 700], [-1650, -2300, 250]],
  [110, [700, -4100, -600], [900, -3300, 480], [500, -2850, 700], [-150, -2700, 380]],
] as [number, ...[number, number, number][]][]).map(([radius, ...line]) => ({ radius, line: placed(line) }));

export const CAMP_IRON: Pick<IronCamp, "walls" | "fires" | "sails" | "wings" | "cages" | "nests"> = {
  walls: [
    { line: [[60, 2060], [560, 1700], [1060, 1330], [1500, 830]].map((spot) => place(spot as Spot)), bottom: -1500, top: 2700 },
    { line: [[-1680, -640], [-1330, -990], [-900, -1340]].map((spot) => place(spot as Spot)), bottom: -900, top: 760 },
    { line: [[2300, -860], [2900, -420], [3800, 60]].map((spot) => place(spot as Spot)), bottom: 300, top: 1150 },
    { line: [[-300, -3500], [500, -3450], [1250, -3250]].map((spot) => place(spot as Spot)), bottom: 250, top: 1250 },
  ],
  fires: placed([[1010, 1230, -60, 900], [700, 1480, 200, 640], [1330, 860, -80, 420], [-1210, -960, -40, 330], [-1520, -700, 80, 360], [-930, -1230, 150, 300], [1820, -1640, 120, 260], [150, -3300, 640, 420], [-3500, -650, 620, 420], [3350, -60, 640, 480], [3800, 600, 760, 420], [-350, 3480, 620, 360], [640, 3080, 480, 460]]),
  sails: [
    { corners: placed([[1700, -3700, 2500], [3000, -2500, 2050], [1700, -900, 2350], [600, -2100, 3000]]), color: 0x1f2226 },
    { corners: placed([[-900, -2900, 3100], [1000, -3200, 3600], [900, -1700, 3350], [-700, -1650, 3500]]), color: 0x26292b },
    { corners: placed([[2050, -3100, 1650], [2500, -2350, 1850], [1700, -1700, 780], [1500, -1900, 700]]), color: 0x6a2017 },
    { corners: placed([[2950, -2050, 1750], [3150, -1700, 1650], [2150, -1350, 1000], [2050, -1500, 1080]]), color: 0x5c1c15 },
    { corners: placed([[1300, 1150, 2750], [1650, 850, 2700], [1400, 880, 250], [1360, 920, 230]]), color: 0x6a2017 },
    { corners: placed([[-2300, -1000, 1500], [-1900, -1350, 1550], [-1720, -900, 520], [-1850, -800, 500]]), color: 0x54190f },
  ],
  /* what is left of her airships, now ways between the decks */
  wings: [
    { from: [...place([-3050, 1850]), 420], to: [...place([-1550, 4300]), 900], width: 1050 }, { from: [...place([-950, 2450]), 760], to: [...place([-350, 4700]), 1150], width: 700 },
    { from: [...place([3450, 450]), 720], to: [...place([4150, 2050]), 980], width: 800 }, { from: [...place([1700, -3900]), 1050], to: [...place([-900, -3300]), 1250], width: 480 },
  ],
  cages: placed([[-1538, -1375, 480, 370], [-900, -1700, 1200, 170], [-640, -1300, 1500, 150], [-1230, -930, 1100, 140], [560, -1560, 1000, 150], [1560, -420, 900, 160], [-1680, 420, 1000, 150]]),
  nests: placed([[-1440, -1800, 480, 560], [-1440, -1800, 1290, 540], [-3900, -650, 1180, 620], [-2880, 3620, 1300, 480]]),
};

export const CAMP_PLANTS = {
  /* giant ferns that reach up to the platform */
  ferns: placed<[number, number]>([[-350, -1900, 13, -24], [250, -1750, 11, -21], [-2150, 1050, 14, -27], [-1750, 1950, 11, -30], [2650, -720, 14, -20], [2050, 150, 9, -26], [-2600, -250, 11, -30], [-150, 2350, 9, -38], [2350, 1500, 9, -30], [-3350, 900, 5, 7.4], [-3300, 1700, 5, 7.4], [1950, -2300, 4, 9], [2500, -1900, 4.4, 9.5], [3100, -1700, 5, 11], [-3000, -3000, 6, 28]]),
  /* with red leaves */
  bushes: placed<[number, number]>([[1750, 1050, 5.5, -9], [2050, 1350, 5, -10], [1500, 1300, 4.5, -7], [800, 2850, 5.5, -7], [600, 3200, 5, -6], [1000, 4050, 6, -8], [500, 3850, 5, -10], [1900, 2050, 5, -9]]),
  green: placed<[number, number]>([[-3450, 60, 6, -2], [-3900, 150, 6.5, 4], [-3600, 550, 5.5, 6], [-2550, 500, 5, -14], [3300, -1500, 3, 11], [2300, -2100, 2.4, 9], [1780, -2350, 2.6, 9]]),
};
