/*
 * The training area of the special forces: sand and moss in a cavern below roots, with a stream bed in the west, waterfalls in the northwest and a terrace of the asura in the northeast.
 * Everything was measured in the map of the game, in inches to the east and south of the middle of the cavern. The roof of the cavern is left out, as the camera looks in from above.
 */
import type { Outline } from "./blueprint.ts";
import type { Ledge } from "./fixtures/parts.ts";
import { heightOf, type GroundRows } from "./ground-rows.ts";
import { TRAINING_LAND } from "./lands/training.ts";
import { createRandom } from "./random.ts";
import type { Briars } from "./scenery/briars.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Slabs } from "./scenery/slabs.ts";
import { TERRACE_TOPS, terraceAt } from "./scenery/training-terrace.ts";
import { middleOf } from "./theme.ts";

type Place = [east: number, south: number];
type High = [east: number, south: number, up: number];

const { x: X, y: Y } = TRAINING_LAND.middle;
export const trainingAt = ([east, south]: Place): Place => [X + east, Y - south];
const highAt = ([east, south, up]: High): High => [...trainingAt([east, south]), up];

/** From the way to the lake along the west, the ledges in the south and the wall in the east, to the terrace */
const EDGE: Place[] = [
  [-2050, -1480], [-2190, -1300], [-2480, -1000], [-2480, -800], [-2620, -600], [-2500, -440], [-2620, -270], [-2790, -200], [-2770, 90], [-2830, 240], [-2960, 340], [-3020, 640], [-2920, 860],
  [-2250, 930], [-2050, 860], [-1500, 830], [-1050, 860], [-760, 930], [-620, 760], [-420, 620], [-100, 520], [300, 540], [700, 640], [950, 900], [1350, 900], [1600, 720], [2150, 540], [2180, 290], [2150, -230], [2090, -640],
  [2320, -780], [2400, -970], [2290, -1040], [2180, -1460], [1650, -1640], [1410, -1900], [920, -1840], [700, -1700], [300, -1780], [-170, -1680], [-240, -1450], [-440, -1690], [-290, -1810], [-670, -1910], [-790, -1840], [-1000, -1740], [-1250, -1560], [-1700, -1480],
];
export const TRAINING_OUTLINE: Outline = EDGE.map(trainingAt);
const FLOOR = middleOf(EDGE);

export const TRAINING_GROUND: GroundRows = {
  middle: TRAINING_LAND.middle, west: -2900, north: -2300, step: 200,
  rows: [
    [-103, -85, -112, -131, -124, -111, 10, 144, 226, 251, 116, 98, 77, 32, -78, -79, -79, -79, -80, -80, -80, -80, -80, -80, -80, -80, -80, -80, -83],
    [-46, -30, -79, -112, -121, -109, -49, 72, 140, 165, 141, 144, 118, 108, 52, 33, 18, 11, -80, -80, -80, -80, -80, -80, -79, -80, -80, -80, -80],
    [-6, 29, -55, -99, -117, -119, -110, -26, 85, 114, 93, 86, 88, 89, 53, 25, 24, 18, -80, -80, -80, -80, -80, -80, -80, -80, -80, -80, -80],
    [3, -41, -77, -88, -107, -122, -119, -80, 4, 19, 36, 50, 66, 73, 38, 20, 18, 12, -80, -80, -80, -80, -80, -80, -80, -80, -80, -80, -80],
    [-68, -60, -82, -90, -112, -128, -130, -103, -26, -5, 10, 30, 36, 28, 15, 3, 1, -6, -14, -3, -12, -10, -6, 5, -22, -80, -80, -80, -80],
    [-75, -74, -79, -108, -127, -137, -128, -37, 1, 2, 4, 17, 19, 2, -1, 2, 5, -7, 0, 5, -2, 2, 1, -2, -21, -79, -80, -80, -80],
    [-49, -45, -76, -131, -147, -109, 1, 1, 1, 7, 3, 16, 8, 2, 2, 0, 4, -10, -13, -14, 3, 2, -2, -6, -28, -80, -80, -80, -80],
    [25, -26, -94, -134, -146, -87, 10, 2, 1, 1, 4, 9, 2, 1, 2, 2, -1, -19, -36, -24, -1, 1, -5, -9, -16, -36, -56, -57, -54],
    [27, -41, -107, -131, -144, -39, 9, 3, 1, 1, 1, 3, 2, 0, 1, 1, 1, -18, -53, -34, -13, -4, -14, -9, 39, 106, 106, 91, 133],
    [18, -55, -106, -121, -130, -38, 3, -1, -7, -4, -1, 0, 0, 1, 1, 2, 5, -26, -67, -60, -35, -15, -7, -8, 79, 80, 109, 141, 121],
    [-4, -38, -89, -116, -123, -38, 1, -6, -14, -12, -5, -5, -2, 1, 1, 9, 10, -35, -76, -86, -58, -33, -16, -3, 35, 53, 72, 98, 92],
    [-12, -44, -95, -115, -120, -33, 1, -2, -5, -6, -6, -5, 0, 1, 1, 5, -1, -61, -95, -94, -74, -44, -24, -14, 1, 22, 61, 84, 99],
    [-20, -58, -103, -112, -114, -63, 4, 6, 2, 0, -4, -6, -1, 1, 1, 1, -26, -83, -90, -82, -66, -33, -18, -19, -7, 17, 68, 102, 127],
    [-17, -53, -101, -115, -111, -96, -25, 1, 2, 1, -3, -3, 1, 1, 1, 2, -33, -53, -62, -56, -51, -28, -7, 10, 25, 40, 72, 119, 130],
    [-26, -70, -90, -116, -111, -100, -74, -24, -6, 1, -1, 1, 3, 1, 1, 24, 21, -7, -9, -28, -33, -15, 21, 53, 77, 76, 92, 120, 147],
    [-62, -91, -97, -110, -102, -92, -93, -75, -49, -24, -16, -11, -3, 6, 47, 70, 83, 112, 79, 13, 10, 39, 72, 92, 116, 121, 125, 178, 212],
    [-64, -112, -119, -107, -89, -67, -48, -51, -41, -42, -32, -12, 49, 105, 154, 173, 182, 177, 149, 119, 84, 87, 102, 122, 152, 153, 163, 222, 271],
    [-43, -110, -135, -107, -71, -1, 13, 5, 5, 0, -21, -9, 57, 122, 155, 172, 158, 172, 171, 159, 134, 123, 143, 164, 176, 200, 224, 258, 320],
    [-38, -88, -122, -104, -39, 11, 23, 29, 42, 31, 23, 21, 59, 112, 139, 138, 137, 161, 193, 192, 186, 182, 197, 213, 235, 282, 316, 341, 375],
    [-23, -87, -118, -110, -32, 19, 45, 85, 97, 64, 50, 49, 93, 132, 163, 159, 160, 216, 245, 263, 253, 245, 250, 253, 297, 330, 360, 386, 426],
    [-7, -113, -131, -118, 2, 18, 69, 135, 127, 84, 54, 81, 152, 221, 225, 187, 211, 279, 325, 342, 342, 296, 300, 321, 349, 355, 392, 434, 492],
    [-7, -111, -132, -123, -12, 15, 31, 78, 83, 57, 48, 102, 193, 293, 258, 224, 255, 325, 386, 403, 361, 326, 329, 374, 419, 404, 444, 507, 410],
    [-51, -101, -119, -124, -89, -23, 7, 39, 50, 37, 62, 129, 230, 297, 252, 258, 303, 371, 445, 397, 328, 332, 365, 443, 498, 507, 526, 438, -79],
    [30, -99, -114, -118, -97, -69, -26, 13, 36, 38, 85, 151, 235, 249, 253, 308, 353, 399, 432, 356, 345, 364, 408, 475, 565, 567, 522, 205, -80],
    [132, -6, -108, -113, -108, -108, -85, 16, 37, 58, 87, 158, 193, 207, 257, 298, 335, 369, 445, 407, 389, 403, 434, 491, 569, 571, 547, 205, -80],
    [164, 67, -102, -111, -114, -120, -114, 35, 73, 63, 93, 145, 145, 187, 232, 257, 298, 339, 460, 475, 443, 446, 450, 509, 538, 581, 565, 201, -78],
  ],
};

/** Players can stand on the terrace, too. */
const levelAt = (x: number, y: number) => TRAINING_LAND.middle.level - (terraceAt(x - X, Y - y) ?? 0);
export const TRAINING_LEDGES: Ledge[] = TERRACE_TOPS.map((top) => ({ level: TRAINING_LAND.middle.level - top, levelAt, contains: (x, y) => Math.abs((terraceAt(x - X, Y - y) ?? Infinity) - top) < 45 }));

/** What lies on the ground, with a letter for each 100 inches: sand, earth, rock, grass, moss, and moss that is yellow */
const COVER = {
  west: -3000, north: -1900, step: 100,
  rows: [
    "rrrrrrrrrrrrrrrrggrrrrrrrgmrrrmmgrrrrrrrrrrrrrrrrrrrrr",
    "rrrrrrrrrrrrrrrrrgrmmgmmmmrrrymmserrrrrrrrrrrrrrrrrrrr",
    "rrrrrrrrrrrrrrrrrrrgmmmmgrrrrggssrrrrrrrrrrrrrrrrrrrrr",
    "rrrrrrrrrrrrrrrrrrrrgmmmmrrrrgssmrrrrrrrrrrrrrrrrrrrrr",
    "rrrrrrrresssserrrrrrrmmmmmmmgssmgrrrrrrrrrrrrrrrrrrrrr",
    "rrrrrresssssesrrresssemmmmyygsemgrrrrrrrrrrrrrrrrrrrrr",
    "rrrrrrsssssrrrrreessgsgmmmggesrggrrrrrrrrrrrrrrrrrrrrr",
    "rrrrressssrrrrrgssssggmmmmrsssseggrrrrrrrrrrrrrrrrrrrr",
    "rrrrrssssssrrggesssssmmmmgessssssegmrrrrrrrrrrrrrrrrrr",
    "rrrrsssssserrgrsessssmmmesssssssseeggyygrrrrrrrrrrrrrr",
    "rrresssssserrggsssssemmmsssssssssssseyymgrrrrrrrrrrrrr",
    "rrrsssssssrrmrresssseegressssssssrersserrrrrrrrrrrrrrr",
    "rrrsssssssrrmresssssssseessssssyyrrressrrrrrrrrrrrrrrr",
    "rgmsssssssrrggssssssesssssssssssggrrgssegggrrrrrrrrrrr",
    "gmmessssserrggssssssssssssssssssggrryssgymmgrrrrrgmgrr",
    "mmmgssssserresssssssssssssssssggmrrrgssgyymmmrrrgmmmrr",
    "mmmyssssssrrssssssssssssssssssgemrrrrsseymmmmmmmmmggmg",
    "mmmgssesserrgssssssssssssssssseserrrrssssgmmmygmysggee",
    "mygssssssrrrrsssssssssssssssgygssrrrgyssggregysgyymgsg",
    "mgsssssssrrrrgessssssssssssssssserrryyssemmrssgmmmmmym",
    "mmesssssesrrrmmesssssssssssssssgrrrggsssrmmmgggyymmmgr",
    "mygssssssserrrgesesssssssssesssgrrgrssssgmmmmmyyyymgrr",
    "mmyrersssssrrrgyssssssssssressgrrrgmgmmmmmmmmmrmymgrrr",
    "ymgrrrsssssrrrrressssssssessserrrrrrmgmmmmmmgrgmmmmrrr",
    "ymrrrrsssserggrrrrssssssesrrrrggrrrrrrgmmmmgrrmmmmmrrr",
    "mmerrrssssssggmgrrysssserrrrrrmmrrrrrrrgmmgrrgmmyygrrr",
    "mreerrsssssessggeesssssgrrrrrrrgrrrrrgmgmrrrmmmyyyygrr",
    "meesssssssggmgmgrrrrrsegrrrgrrryygrrgrrrrrrmmmmmggmmmg",
    "messsssssegrrrrrgrgrreerrrrrrrryyyymmgrrrrgmmmmmmmmmmm",
    "ggsssesssrrrrmggmgmrrrerrrrgrrryyyygymgrrrgmmmmmmmyymm",
    "rmsssssserggmymmmmmgrrrrrrmmgmmgysssssseesmmmmmmmmymmm",
    "rmssssssrrmmmmmmmmmmmrsrrrmmyygsseereerressrmgmmmmmmmm",
  ],
};
const SHARE: Record<"rock" | "moss" | "yellow", Record<string, number>> = { rock: { r: 1, e: 0.35 }, moss: { m: 1, y: 0.9, g: 0.6, e: 0.12 }, yellow: { y: 1, g: 0.3, m: 0.12 } };

/** How much of the floor something covers, at a place in meters from the middle of the floor */
const coverOf = (kind: keyof typeof SHARE) => (x: number, y: number): number => {
  const { west, north, step, rows } = COVER;
  const [column, row] = [(x / 0.0254 + FLOOR[0] - west) / step - 0.5, (y / 0.0254 + FLOOR[1] - north) / step - 0.5];
  const [left, top] = [Math.floor(column), Math.floor(row)];
  const at = (down: number, right: number) => SHARE[kind][rows[Math.min(rows.length - 1, Math.max(0, down))].charAt(Math.min(rows[0].length - 1, Math.max(0, right)))] ?? 0;
  const [u, v] = [column - left, row - top];
  return (at(top, left) * (1 - u) + at(top, left + 1) * u) * (1 - v) + (at(top + 1, left) * (1 - u) + at(top + 1, left + 1) * u) * v;
};
export const [rockAt, mossAt, yellowAt] = (["rock", "moss", "yellow"] as const).map(coverOf);

/** The lake in the north, behind the waterfalls */
export const LAKE: Outline = ([
  [-1300, -2500], [-1100, -3300], [-1500, -3700], [-2400, -3800], [-3300, -3600], [-4100, -2800], [-4300, -1700], [-3300, -1400], [-2600, -1500], [-2250, -1600], [-1650, -1950],
] satisfies Place[]).map(trainingAt);

/** Each from its foot to the edge of the rock above it. In the game some fall out of the roof, here from an arch of rock at the same place. */
export const FALLS: { at: Place; foot: number; top: number; width: number }[] = ([
  [-2440, -632, -115, 930, 250], [-2400, -1000, -115, 950, 180], [-2420, -820, -120, 940, 210], [-1640, -1450, -90, 1010, 200], [-1899, -1500, -110, 1030, 300], [-2210, -1380, -110, 1020, 260],
  [-1993, -3780, -80, 673, 200], [-3198, -3504, -80, 666, 190], [-2790, -3560, -70, 542, 440],
] as const).map(([east, south, foot, top, width]) => ({ at: trainingAt([east, south]), foot, top, width }));

/** Mushrooms with a wide cap that shines blue from below, with their width */
export const PARASOLS: [x: number, y: number, up: number, width: number][] = ([
  [-2430, -900, -110, 391], [-2560, -1290, -100, 300], [-3213, -1612, -75, 388], [-2700, -1560, -60, 230], [-1488, -1898, 0, 260], [-1440, -1720, -60, 220], [-1246, -2514, 285, 374], [-1185, -2722, 309, 306], [-1557, -2387, 154, 220],
] as const).map(([east, south, up, width]) => [...trainingAt([east, south]), up, width]);

const rocks = (color: number, foot: number, places: [east: number, south: number, width: number, height: number][]): Slabs["rocks"][number] =>
  ({ color, moss: 0x4a5230, cover: 0.24, foot, places: places.map(([east, south, width, height]) => [...trainingAt([east, south]), width, height]) });
/** Flat stones in the sand, but not where the golem stands */
function pebbles(): Slabs["rocks"][number]["places"] {
  const random = createRandom(29);
  return Array.from({ length: 34 }, () => [-2300 + random() * 3300, -1300 + random() * 2000]).filter(([east, south]) => Math.hypot(east + 600, south + 410) > 420 && terraceAt(east, south) === undefined)
    .flatMap(([east, south]) => Array.from({ length: 4 }, (_, index) => {
      const [x, y] = [east + (random() - 0.5) * 190, south + (random() - 0.5) * 120];
      const [place, width] = [trainingAt([x, y]), index === 0 ? 40 + random() * 40 : 14 + random() * 22];
      const ground = heightOf(TRAINING_GROUND, ...place);
      return [...place, width, ground + 1 + width * 0.1, ground - width * 0.4] satisfies Slabs["rocks"][number]["places"][number];
    }));
}
export const TRAINING_ROCKS: Slabs["rocks"] = [
  rocks(0x5c5344, -260, [
    [565, -582, 480, -8], [568, -173, 560, 34], [-1381, -1580, 520, 80], [-1490, -1876, 600, 95], [-900, -1980, 760, 400], [-520, -1980, 460, 250], [-2569, 524, 430, 67], [-117, 1010, 560, 190], [-1011, 1050, 480, 80], [-1554, 980, 420, 110],
    [-2750, -520, 420, 300], [-2900, 560, 440, 260], [2230, 60, 460, 300], [2260, 420, 420, 260], [1050, 980, 460, 170], [-2360, -1420, 480, 160], [-2620, -1050, 420, 240],
  ]),
  /* pillars in the south, and the edge of the rock from which the water falls */
  rocks(0x544c3f, -100, [[-1480, 1720, 800, 700], [-350, 1820, 720, 420], [-1420, 2950, 700, 640]]),
  rocks(0x4e4638, 720, [[-2680, -1300, 700, 1060], [-2300, -1600, 720, 1080], [-1930, -1730, 740, 1100], [-1560, -1700, 700, 1080], [-1230, -1850, 760, 1060]]),
  rocks(0x4e4638, 640, [[-2700, -640, 520, 1000], [-2660, -860, 480, 1020], [-2620, -1060, 500, 1000]]),
  { color: 0x4a443a, places: pebbles() },
];

const stem = (radius: number, ...line: High[]): Briars["stems"][number] => ({ radius, line: line.map(highAt) });
/** The old tree beside the terrace, and roots that hang into the cavern from the edge of the rock */
export const TRAINING_ROOTS: Briars["stems"] = [
  stem(125, [-430, -1500, -60], [-410, -1550, 330], [-260, -1680, 640], [0, -1800, 880], [190, -1870, 1180], [330, -1960, 1480]),
  stem(62, [-190, -1590, -60], [-150, -1640, 210], [-20, -1740, 470], [120, -1830, 800]), stem(56, [80, -1600, -60], [100, -1680, 280], [150, -1790, 600], [190, -1860, 940]), stem(40, [-20, -1690, -60], [10, -1730, 260], [90, -1800, 560], [150, -1850, 800]),
  stem(48, [560, -2150, 1500], [480, -1880, 1370], [440, -1740, 1000], [425, -1690, 480]), stem(30, [500, -1950, 1400], [600, -1800, 1200], [620, -1750, 800]),
  stem(62, [2560, -800, 1500], [2130, -850, 1420], [1780, -860, 1080], [1700, -870, 700]), stem(36, [2050, -850, 1390], [1950, -650, 1130], [1930, -600, 760]),
  stem(54, [2500, -80, 1500], [2130, -60, 1370], [1960, -40, 900], [1950, -30, 420]), stem(34, [2150, -60, 1370], [2080, 160, 1080], [2070, 220, 700]),
  stem(48, [900, -2250, 1500], [1000, -2020, 1360], [1060, -1930, 1000], [1070, -1910, 640]),
];

const plant = (kind: Plantings["plants"][number]["kind"], color: number, places: [east: number, south: number, size: number, up?: number][], bark?: number): Plantings["plants"][number] =>
  ({ kind, color, bark, places: places.map(([east, south, size, up]) => [...trainingAt([east, south]), size, up]) });

/** With a bit of room around it */
const isTerrace = (east: number, south: number) => [[0, 0], [45, 0], [-45, 0], [0, 45], [0, -45]].some(([x, y]) => terraceAt(east + x, south + y) !== undefined);

/** Low plants, wherever the ground is green in the game */
function greens(): Plantings["plants"] {
  const random = createRandom(1154);
  const { west, north, step, rows } = COVER;
  const [grass, ferns]: [east: number, south: number, size: number][][] = [[], []];
  rows.forEach((row, down) => [...row].forEach((letter, right) => {
    const share = SHARE.moss[letter] ?? 0;
    if (share < 0.5) return;
    for (let index = 0; index < 3; index++) {
      const [east, south] = [west + (right + random()) * step, north + (down + random()) * step];
      if (random() > share || isTerrace(east, south)) continue;
      if (random() < 0.34) ferns.push([east, south, 0.35 + random() ** 2 * 0.5]);
      else grass.push([east, south, 0.6 + random() * 0.7]);
    }
  }));
  return [plant("grass", 0x6f8230, grass), plant("fern", 0x64862a, ferns)];
}
export const TRAINING_PLANTS: Plantings["plants"] = [
  ...greens(),
  plant("bamboo", 0x5a6a26, [[389, 900, 0.9], [266, 925, 0.9], [101, 1100, 0.8], [366, 975, 1.1], [-223, 1172, 1], [-338, 1131, 0.9], [-1519, 900, 0.8], [-2724, 496, 0.9], [-2560, 330, 0.8], [-2500, 300, 0.7], [-1188, 2999, 1.2], [-1226, 2951, 1.1]], 0x6e7434),
  plant("fern", 0x8e3a1c, [[461, 371, 0.8], [-560, -1420, 0.8], [-1000, -1330, 0.7], [-1330, -1290, 0.9], [-250, -1400, 0.7], [-1500, -1000, 0.6], [2050, 500, 0.9], [-2700, 700, 0.8], [-1650, 700, 0.7]]),
  /* large leaves that hang over the edge of the rock, with their height in meters */
  plant("fern", 0x3e5e30, [[-1077, -1930, 5, 31], [-310, -2125, 6, 33], [-2935, 68, 5, 27], [-2750, -300, 4, 30], [2480, -500, 5, 32], [1300, -2150, 5, 30], [-2700, 900, 5, 28], [2420, 700, 5, 26], [-600, -2050, 4, 24]]),
  plant("bush", 0x5e7a1e, [[330, -2050, 3.4, 33], [620, -2220, 4, 30], [68, -2050, 2.6, 20], [450, -2130, 3, 22], [2100, 1050, 2.4, 6], [-2800, -620, 1.8, 7]]),
];
