/*
 * The two places where Deimos fights in the Bastion of the Penitent, measured in the map of the game: a round platform on a pillar in the abyss
 * below the court of Samarog, and the same platform between dark crystals in a realm of his own. In inches to the east and to the south
 * of the middle of the platform, with heights above its floor.
 */
import { METERS } from "../space.ts";
import type { Outline } from "./blueprint.ts";
import { heightOf, type GroundRows } from "./ground-rows.ts";
import type { Disc } from "./plans.ts";
import { scatter } from "./scatter.ts";
import type { Balcony } from "./scenery/balcony.ts";
import type { Bastion } from "./scenery/bastion.ts";
import type { Brickwork } from "./scenery/brickwork.ts";
import type { Fallen } from "./scenery/fallen.ts";
import type { Massif } from "./scenery/massif.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Splinters } from "./scenery/splinters.ts";

type Place = [x: number, y: number];

export const PRISON_DISC: Disc = { x: -8411.7, y: 3089, radius: 1138 };
export const REALM_DISC: Disc = { x: -8092.6, y: 4177, radius: 1088 };

const MIDDLE = { x: -8417, y: 3073, level: -4013 };
const at = (east: number, south: number): Place => [MIDDLE.x + east, MIDDLE.y - south];
const line = (...places: Place[]): Outline => places.map(([east, south]) => at(east, south));
/** In meters to the east and to the north, for the towers */
const meters = (east: number, south: number): Place => [east * METERS, -south * METERS];

export const PRISON_GROUND: GroundRows = {
  middle: MIDDLE,
  west: -6000,
  north: -6000,
  step: 500,
  rows: [
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, -1075, -1059, -1036, -1008, -1001, -726, 1743, 1834, 1834, -177, 1193, 1510, 1605],
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, -224, -1192, -1038, -1024, -1010, -979, -751, -518, -252, -209, -206, -196, 794, 1059],
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, -1005, -1002, -1002, -1002, -1002, 1965, 2183, 1211, -266, -206, -128, -187, -202],
    [1834, 1834, 1834, 1834, 1834, 1834, 1902, 2330, 1834, 1834, -1002, -1002, -1001, -1001, -1002, 2183, 2153, 1146, 1082, 2285, 2219, 993, 4],
    [1834, 1834, 1834, 1834, 1834, 1834, 1330, 1028, 987, 1834, -1001, -1002, -1001, -979, -467, 2183, 1236, 1041, 971, 985, 2267, 2267, 2267],
    [1834, 1834, 1834, 1834, 1834, 1834, 1313, -698, -707, -888, -958, -1008, -1001, -949, -820, -716, -551, -119, 801, 992, 1144, 1816, 1677],
    [1834, 1834, 1834, 1834, 1834, 1829, 1186, -792, -777, -899, -988, -1037, -1023, -956, -846, -723, -684, -313, 945, 1083, 1152, 1125, 1189],
    [1834, 1834, 1834, 1834, 1834, 1826, 1234, -908, -905, -939, -1000, -1012, -1024, -983, -924, -897, -864, -117, 1086, 1087, 1155, 1120, 1142],
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, -973, -984, -1001, -1000, -905, -879, -964, -981, -998, -961, -183, 1105, 1083, 1085, 1099, 1098],
    [1834, 1834, 1834, 1639, 1356, 1358, 1249, -854, -923, -977, -962, -759, -721, -815, -958, -1000, -873, -121, 1083, 1083, 1082, 1083, 1083],
    [1834, 1834, 1832, 435, 341, 248, -116, -718, -868, -999, -979, -195, -215, -762, -925, -990, -976, -127, 1083, 1083, 1083, 1083, 1083],
    [1834, 1834, 1834, 117, 53, 47, -334, -901, -963, -1002, -992, -687, -794, -675, -915, -1001, -1000, -991, -838, 1083, 1083, 1083, 1083],
    [1834, 1834, 1829, -50, -157, -224, -453, -792, -909, -996, -802, -687, -965, -855, -960, -1002, -953, -959, -848, 1083, 1085, 1083, 1083],
    [1834, 1834, 1834, -133, -193, -240, -353, -672, -894, -983, -888, -623, -631, -604, -914, -1001, -955, -873, -804, 1085, 1083, 1083, 1085],
    [1834, 1834, 1834, -387, -460, -512, -538, -661, -791, -940, -997, -867, -617, -784, -955, -1000, -942, -141, 1083, 1083, 1083, 1083, 1083],
    [1745, 1745, -668, -668, -668, -668, -668, -714, -844, -935, -994, -960, -902, -945, -977, -1002, -992, -214, 1084, 1083, 1083, 1083, 1083],
    [317, 317, -668, -668, -668, -668, -668, -825, -945, -948, -998, -1001, -986, -1001, -1001, -1002, -1002, -242, 1116, 1083, 1084, 1083, 1084],
    [-668, -668, -668, -668, -668, -668, -668, -694, -853, -921, -974, -992, -1002, -1002, -1002, -1001, -985, -241, 1109, 1083, 1104, 1109, 1088],
    [-668, -668, -668, -668, -668, -668, -655, -474, -738, -875, -943, -982, -994, -1002, -990, -999, -888, -157, 1717, 1351, 1160, 1169, 1083],
    [-668, -668, -668, -668, -668, -667, -652, -588, -676, -785, -884, -849, -890, -1009, -938, -964, -871, -98, 1697, 1732, 1162, 1851, 1447],
    [-638, -638, -668, -668, -668, -668, -327, 1834, 1834, 1834, -694, -567, 1834, -990, 426, 1120, 1834, 1834, 1838, 1895, 1973, 1887, 1838],
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1338, -128, 1834, -1119, 1009, 1834, 1653, 1640, 1838, 1838, 1838, 1838, 1838],
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, -1112, -1175, -1457, -1530, -1568, -1390, -1109, -800, -591, -494],
    [1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1834, 1782, 1781, 1775, -1477, -1505, -1436, -1120, -901, -767, -637],
  ],
};
export const PRISON_DEPTH = 1005;

/** The court of Samarog, high above the platform */
const COURT = 1086;
/** The feet of the towers in the abyss, and of those that stand on them */
const [LOW, HIGH] = [-808, 1270];
type Tower = [east: number, south: number];
const LOWER: Tower[] = [[2455, 2172], [2372, 1031], [2551, -917], [2562, -2275], [-2627, 1029], [-2716, -1617], [-194, -3777], [-875, 3521]];
const UPPER: Tower[] = [[2741, 2339], [2766, 997], [2800, -884], [2775, -2179], [-2823, 829], [-2746, -1329]];
export const PRISON_BASTION: Omit<Bastion, "kind"> = {
  origin: [MIDDLE.x, MIDDLE.y],
  height: 1800 * METERS,
  towers: [[LOWER, LOW], [UPPER, HIGH]].flatMap(([towers, up]) => (towers as Tower[]).map((tower) => ({ at: meters(...tower), up: (up as number) * METERS }))),
  hasFires: false,
  tint: [195, 8, 36],
  /* those at the other end of the court of Samarog */
  far: ([[6404, 1818], [6404, 698], [6404, -362], [6404, -1682]] as Tower[]).map((tower) => ({ at: meters(...tower), up: COURT * METERS })),
  arches: [
    { from: meters(2741, 2339), to: meters(2766, 997), spring: 2230 * METERS, isBroken: true },
    { from: meters(2766, 997), to: meters(2800, -884), spring: 1950 * METERS },
    { from: meters(2800, -884), to: meters(2775, -2179), spring: 2230 * METERS, isBroken: true },
    { from: meters(-2823, 829), to: meters(-2746, -1329), spring: 1980 * METERS, isBroken: true },
  ],
  walls: [],
};

const WINDOWS = { width: 6.5, height: 23, step: 17.5, up: 30 };
/** What is left of the walls around the abyss */
export const PRISON_WALLS: Brickwork["walls"] = [
  /* below the court of Samarog, with a gate under its balcony */
  { line: line([2690, -3700], [2690, -460]), top: COURT, thick: 3, ledges: 13 },
  { line: line([2690, -460], [2690, 560]), bottom: -1010, top: COURT, thick: 3, ledges: 13, openings: { width: 19, height: 40, step: 25.8, up: 0 } },
  { line: line([2690, 560], [2690, 3450]), top: COURT, thick: 3, ledges: 13 },
  { line: line([3080, -3400], [3060, -1500]), bottom: COURT, top: 2950, thick: 2.2, broken: 0.45, ledges: 13, openings: { width: 7, height: 15, step: 14, up: 12 } },
  { line: line([3060, 1300], [3080, 3200]), bottom: COURT, top: 2900, thick: 2.2, broken: 0.45, ledges: 13, openings: { width: 7, height: 15, step: 14, up: 12 } },
  { line: line([2690, -3700], [1500, -3600], [560, -3740]), top: 2700, thick: 2.6, broken: 0.42, ledges: 14, pillars: 11 },
  { line: line([560, -4020], [-860, -4020]), top: 2650, thick: 2.6, broken: 0.12, ledges: 14, pillars: 11, openings: WINDOWS },
  { line: line([-860, -3740], [-1700, -3560], [-2500, -3650]), top: 2900, thick: 2.6, broken: 0.46, ledges: 14, pillars: 11 },
  { line: line([2690, 3450], [1400, 3330], [-160, 3460]), top: 2850, thick: 2.6, broken: 0.44, ledges: 14, pillars: 11 },
  { line: line([-160, 3760], [-1580, 3760]), top: 2650, thick: 2.6, broken: 0.12, ledges: 14, pillars: 11, openings: WINDOWS },
  { line: line([-1580, 3460], [-2500, 3280]), top: 2600, thick: 2.6, broken: 0.42, ledges: 14, pillars: 11 },
  { line: line([-2500, -3650], [-2820, -1830]), top: 2700, thick: 2.6, broken: 0.44, ledges: 14, pillars: 11 },
  { line: line([-2740, 1280], [-2500, 3280]), top: 2500, thick: 2.6, broken: 0.46, ledges: 14, pillars: 11 },
  /* they carry the upper towers in the west, with a gap between them */
  { line: line([-2800, 1400], [-2840, 420]), top: COURT, thick: 4, broken: 0.1, ledges: 13 },
  { line: line([-2760, -1000], [-2800, -1900]), top: COURT, thick: 4, broken: 0.1, ledges: 13 },
  /* ruins in the mist in the west */
  { line: line([-4300, -2900], [-4100, -1000]), top: 1150, thick: 2.4, broken: 0.6, ledges: 13, openings: { width: 7, height: 15, step: 14, up: 20 } },
  { line: line([-4200, 900], [-4400, 2600]), top: 900, thick: 2.4, broken: 0.6, ledges: 13 },
  /* fallen walls that lean on the pillar of the platform */
  { line: line([-1010, -1010], [-640, -1300], [-100, -1440], [330, -1400]), top: -210, thick: 5, broken: 0.35 },
  { line: line([-2050, 700], [-1500, 1080], [-1150, 1420]), top: -420, thick: 4, broken: 0.4 },
];
/** Large slabs, all that is left of the roof */
export const PRISON_ROOF: Brickwork["walls"] = [
  { line: line([1650, -3520], [-700, -3380]), bottom: 3380, top: 3640, thick: 42, broken: 0 },
  { line: line([1200, 3180], [-1700, 3400]), bottom: 3380, top: 3640, thick: 42, broken: 0 },
];

/** What fell down from the walls and leans on the pillar of the platform */
export const PRISON_FALLEN: Fallen["pieces"] = [
  { at: at(-760, -1010), top: -13, size: [12.4, 14, 4.8], lean: 52, turn: 14 }, { at: at(-532, -1300), top: -95, size: [27, 16, 5.6], lean: 58, turn: -10 }, { at: at(-860, -1130), top: -108, size: [19, 21, 4.4], lean: 34, turn: 32 },
  { at: at(616, -1090), top: -190, size: [18, 18, 4.4], lean: 40, turn: -16 }, { at: at(38, -1390), top: -230, size: [15, 13, 4.8], lean: 62 }, { at: at(-1190, -900), top: -260, size: [17, 14, 5], lean: 66, turn: 8 },
];

export const PRISON_BALCONY: Omit<Balcony, "kind"> = { at: at(2496, 40), radius: 610 * METERS, up: COURT * METERS };

const wave = (base: number, size: number, width: number) => (x: number, y: number) => base + size * Math.sin((x + y * 0.7) / width);
export const PRISON_ROCKS: Massif["rocks"] = [
  { outline: line([3300, -4100], [1700, -3850], [700, -4300], [-900, -4300], [-1900, -3800], [-3000, -4000], [-3000, -6400], [3300, -6400]), height: wave(2650, 330, 420) },
  { outline: line([3300, 3700], [1500, 3700], [100, 4050], [-1700, 4050], [-2800, 3700], [-2800, 6400], [3300, 6400]), height: wave(2600, 330, 460) },
  { outline: line([-5600, -6400], [-5400, -3600], [-5900, -1000], [-5500, 1200], [-5900, 3600], [-5400, 6400], [-8000, 6400], [-8000, -6400]), height: wave(1900, 340, 600) },
  { outline: line([-5600, -4200], [-4300, -3700], [-3000, -4000], [-3000, -6400], [-5600, -6400]), height: wave(2000, 300, 500) },
  { outline: line([-5600, 3700], [-4200, 3400], [-2800, 3700], [-2800, 6400], [-5600, 6400]), height: wave(1900, 300, 500) },
];

const AROUND = { west: -2500, north: -3100, east: 2450, south: 2900 };
const isFree = (east: number, south: number) => Math.hypot(east, south) > 1330 && heightOf(PRISON_GROUND, ...at(east, south)) < -300;
const grow = (seed: number, count: number, size: [number, number]): Plantings["plants"][number]["places"] =>
  scatter(seed, count, AROUND, size, isFree).map(([east, south, own]) => [...at(east, south), own, heightOf(PRISON_GROUND, ...at(east, south)) * METERS]);
const high = (up: number, ...places: [east: number, south: number, size: number][]): Plantings["plants"][number]["places"] => places.map(([east, south, size]) => [...at(east, south), size, up * METERS]);
export const PRISON_PLANTS: Plantings["plants"] = [
  { kind: "grass", color: 0x55692f, places: grow(81, 420, [1.2, 2.8]) },
  { kind: "fern", color: 0x486b2c, places: grow(82, 90, [1.6, 3.4]) },
  { kind: "bush", color: 0x41602a, places: [...grow(83, 40, [1.2, 2.6]), ...high(3080, [2741, 2339, 5], [2800, -884, 4.6], [-2746, -1329, 5]), ...high(1000, [2455, 2172, 3.4], [2562, -2275, 3.8], [-194, -3700, 4], [-875, 3440, 4], [-2627, 1029, 3.6])] },
  { kind: "palm", color: 0x4d7030, bark: 0x3f3529, places: [...high(COURT, [2230, 690, 3.4], [2260, -560, 2.6]), ...high(1000, [2372, 1031, 2.4], [2551, -917, 2.6], [-2716, -1617, 2.8])] },
  { kind: "tree", color: 0x37521f, places: [...high(3640, [126, -3493, 9], [900, -3500, 7], [-300, 3350, 8], [500, 3250, 6]), ...high(2700, [2139, -4200, 9], [-1500, -4100, 8], [1900, 3900, 8], [-2300, 3900, 9], [-4000, -4000, 8], [-4200, 3700, 8]), ...high(COURT, [3900, -1500, 7], [4200, 1900, 7])] },
  /* a pale one that is half dead */
  { kind: "tree", color: 0x5a6430, bark: 0x968b7c, places: [[...at(-3480, -430), 5.5, -420 * METERS], [...at(-1044, 3150), 4, -1010 * METERS]] },
];

/** In degrees from the east over the south, as far away from the middle, and above the floor */
type Spot = [angle: number, away: number, up: number];
const [WIDE, SLIM] = [310, 170];
const blade = (width: number, ...spots: Spot[]): Splinters["blades"][number] => ({
  width: width * METERS,
  points: spots.map(([angle, away, up]) => [Math.cos((angle * Math.PI) / 180) * away * METERS, up * METERS, Math.sin((angle * Math.PI) / 180) * away * METERS]),
});
/** A single one that leans to the side */
const spike = (angle: number, lean: number, up: number, away = 1330): Splinters["blades"][number] => blade(SLIM, [angle, away - 130, -620], [angle + lean * 0.35, away + 60, up * 0.4], [angle + lean, away + 90, up]);
export const REALM_SPLINTERS: Splinters["blades"] = [
  /* a wall in the east */
  ...([[-46, 980], [-37, 1520], [-27, 1840], [-16, 2020], [-5, 1960], [6, 1980], [16, 1720], [25, 1180]] as const).flatMap(([angle, up]) => [
    blade(WIDE * 1.35, [angle, 1130, -640], [angle, 1450, 120], [angle - 1, 1520, up * 0.6], [angle - 3, 1440, up]),
    blade(WIDE * 1.35, [angle + 5, 1130, -640], [angle + 5, 1420, 100], [angle + 4, 1480, up * 0.45], [angle + 3, 1420, up * 0.76]),
  ]),
  /* an arch from the southwest to the north */
  blade(WIDE, [150, 1180, -640], [156, 1560, 260], [170, 1760, 1080], [192, 1660, 1640], [216, 1470, 1850], [238, 1430, 1800]),
  blade(SLIM, [161, 1220, -600], [168, 1650, 420], [184, 1700, 1120], [204, 1480, 1540], [220, 1440, 1690]),
  blade(WIDE, [284, 1130, -640], [281, 1500, 300], [272, 1690, 1080], [252, 1640, 1640], [226, 1480, 1880], [204, 1460, 1790]),
  blade(SLIM, [272, 1200, -600], [266, 1560, 420], [252, 1650, 1100], [234, 1500, 1580], [218, 1450, 1700]),
  /* the south */
  blade(WIDE, [96, 1130, -640], [98, 1430, 200], [104, 1500, 1150], [114, 1330, 1900]), blade(SLIM, [88, 1180, -600], [90, 1420, 260], [99, 1430, 1220]),
  spike(78, 2, 900), spike(70, -2, 640), spike(60, 3, 420), spike(38, 2, 700, 1380), spike(31, -2, 540, 1400),
  spike(108, 7, 1260), spike(116, 5, 760), spike(124, 3, 420), spike(131, 5, 620), spike(139, 6, 900),
  /* the west */
  spike(176, 4, 520), spike(185, 6, 1020), spike(194, 4, 760), spike(203, 7, 1150), spike(212, 3, 480), spike(221, 4, 330), spike(230, 6, 560), spike(239, 9, 1010, 1400), spike(248, 4, 520), spike(257, 5, 360), spike(293, -4, 420), spike(302, 3, 300),
];
