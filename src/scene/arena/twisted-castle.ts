/*
 * The Twisted Castle: parts of the Stronghold of the Faithful that hang in the air above a gorge, with the way of the players from one to the next.
 * Measured in the map of the game, in inches to the east and to the south of the middle of the players. Heights are those above the floor behind the first gate.
 */
import { polygonBlueprint, type Blueprint, type Outline } from "./blueprint.ts";
import type { Ledge } from "./fixtures/parts.ts";
import { Floor } from "./heights.ts";
import type { Disc } from "./plans.ts";
import type { Citadel } from "./scenery/citadel.ts";
import type { Isles } from "./scenery/isles.ts";
import type { Massif } from "./scenery/massif.ts";

type Place = [x: number, y: number];

const MIDDLE = { x: -3957, y: 2783, level: -5552 };
const at = (east: number, south: number): Place => [MIDDLE.x + east, MIDDLE.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));
/** The heights are given at the same places. */
const slope = (southOf: number, height: number, perInch: number) => (_: number, y: number) => height + (MIDDLE.y - y - southOf) * perInch;

const HALL = { east: 100, south: -6560, radius: 1560 };
const circle = Array.from({ length: 36 }, (_, index): Place => at(HALL.east + Math.cos((index / 36) * Math.PI * 2) * HALL.radius, HALL.south + Math.sin((index / 36) * Math.PI * 2) * HALL.radius));

/** Where the players walk */
const WALKED: Isles["isles"] = [
  { height: 359, isOpen: true, thick: 700, outline: circle },
  { height: 0, outline: line([-439, -4960], [640, -4960], [650, -4560], [752, -4043], [846, -3917], [1128, -4012], [1473, -3823], [1536, -2695], [846, -2664], [815, -2100], [251, -2100], [282, -2601], [-439, -2664], [-439, -3322], [-972, -3416], [-1003, -4826]) },
  { height: -1278, thick: 260, outline: line([-1100, -2480], [-700, -2330], [230, -1930], [860, -1480], [720, -1180], [20, -1330], [-760, -1740], [-1100, -2000]) },
  { height: -739, thick: 260, outline: line([1755, -1880], [1943, -1849], [2194, -1630], [2194, -1379], [1974, -1003], [1410, -501], [1003, -157], [846, -188], [501, -627], [595, -909], [1128, -1254]) },
  { height: 1262, outline: line([2540, -820], [3071, -846], [3855, -846], [3949, -400], [4000, 250], [3949, 1066], [2821, 1034], [2664, 878], [2664, -500]) },
  { height: 4014, thick: 280, outline: line([1786, -1316], [2445, -1034], [3040, -564], [3165, -282], [2946, 0], [2288, -300], [1567, -878], [1536, -1066]) },
  { height: slope(1540, 1976, 0.072), thick: 260, outline: line([2445, 1379], [3949, 1442], [4168, 1849], [4074, 2560], [3171, 2560], [3259, 2225], [3071, 2131], [2382, 2100], [2319, 1598]) },
  { height: slope(2560, 2049, -0.01), thick: 260, outline: line([3171, 2560], [4074, 2560], [4043, 2852], [3823, 3353], [3918, 3667], [3667, 4388], [3604, 4795], [3385, 5296], [3103, 5108], [3165, 3353]) },
  { height: 1967, thick: 240, outline: line([251, 4720], [815, 4701], [940, 3886], [1348, 3918], [1410, 5171], [-94, 5171], [-110, 4720]) },
  { height: slope(4200, 2024, -0.018), thick: 240, isOpen: true, outline: line([-157, 4200], [251, 4200], [251, 4720], [-110, 4720]) },
  { height: -154, outline: line([-2946, 3573], [-2758, 3761], [-1980, 3823], [-1900, 4180], [-1900, 5673], [-3134, 5610], [-3165, 4952], [-3510, 4858], [-3541, 4043], [-3165, 3729]) },
  { height: -205, thick: 180, outline: line([-1970, 3810], [-1040, 3850], [-1000, 4200], [-1900, 4190]) },
  { height: -119, outline: line([407, 3009], [564, 2821], [972, 2883], [1003, 3228], [878, 3823], [376, 3886], [125, 4262], [-815, 4294], [-1040, 4200], [-1040, 3850], [-783, 3667], [-407, 3667], [-407, 3040]) },
  { height: 591, thick: 420, isOpen: true, outline: line([-110, 3690], [110, 3690], [110, 3860], [-110, 3860]) },
  { height: 2385, outline: line([-2476, -533], [-1720, -533], [-1760, 784], [-2800, 900], [-2700, 1650], [-2870, 2100], [-2900, 3300], [-3240, 3470], [-3823, 3480], [-4419, 3259], [-4544, 2695], [-4168, 2300], [-4137, 1222], [-4106, 815], [-3667, 721], [-3604, -94], [-2633, -157]) },
  { height: 2188, thick: 220, isOpen: true, outline: line([-3600, 3640], [-3180, 3640], [-3180, 4380], [-3620, 4300]) },
  { height: 2303, thick: 200, isOpen: true, outline: line([-3200, 4720], [-2860, 4760], [-2820, 5260], [-3120, 5200]) },
  { height: 2814, outline: line([-1598, 5171], [-1128, 5516], [-909, 5798], [-564, 5673], [-251, 5798], [439, 5892], [752, 5600], [1348, 5986], [1400, 6230], [2280, 6180], [2300, 6380], [2883, 6400], [2915, 6644], [1410, 6707], [1160, 7083], [1066, 7600], [-282, 7584], [-470, 6738], [-1254, 6519], [-1943, 6425], [-2413, 6205], [-2445, 5704], [-1818, 5234]) },
  { height: 3903, thick: 300, outline: line([2290, 6600], [2560, 6600], [2700, 6780], [2758, 6926], [2413, 7584], [2288, 7428], [2200, 6989]) },
  { height: 936, thick: 420, outline: line([4262, 4638], [4732, 5140], [4764, 5579], [4294, 6017], [3949, 6080], [3573, 5767], [3635, 4952]) },
];

/** What only hangs around them */
const EMPTY: Isles["isles"] = [
  { height: 790, thick: 380, outline: line([-2250, -800], [-1400, -800], [-1350, -350], [850, -300], [850, 450], [-1250, 450], [-1250, 1900], [-2000, 1900], [-2250, 500]) },
  { height: 350, outline: line([2000, -3560], [3700, -3560], [3700, -2560], [2000, -2560]) },
  { height: -420, outline: line([-4000, -2700], [-1800, -2650], [-1850, -1850], [-3400, -1950]) },
  { height: -700, outline: line([-3900, 300], [-3300, -1300], [-2500, -1200], [-2700, 1100], [-3850, 1150]) },
  { height: 820, thick: 260, outline: line([1650, -1750], [2150, -2300], [2800, -1650], [2250, -1200]) },
  { height: 620, outline: line([2400, 2700], [3000, 2850], [2950, 4000], [3000, 5600], [2300, 5500], [2200, 4300]) },
  { height: -980, outline: line([-1200, 5200], [1200, 5300], [1100, 6200], [-600, 6150]) },
  { height: -300, thick: 260, outline: line([-3300, 2100], [-2700, 2300], [-1700, 3100], [-2100, 3450], [-3250, 2700]) },
];

const HEAD_TOWER = { place: at(477, 1473), radius: 440, bottom: -2900, top: 6100 };
export const CASTLE_ISLES: Pick<Isles, "isles" | "stairs" | "pillars" | "arches" | "heads" | "braziers"> = {
  isles: [...WALKED, ...EMPTY],
  stairs: [
    { width: 1050, line: [[...at(100, -4990), 359], [...at(100, -4520), 0]] },
    { width: 150, line: [[...at(100, 3780), 591], [...at(335, 3735), 446], [...at(640, 3745), 268], [...at(785, 3620), 195], [...at(860, 3380), 60], [...at(860, 3180), -119]] },
    { width: 260, line: [[...at(-3310, 3440), 2385], [...at(-3315, 3580), 2270], [...at(-3350, 3700), 2190]] },
    { width: 260, line: [[...at(-3300, 4310), 2192], [...at(-3180, 4560), 2272], [...at(-3050, 4780), 2303]] },
    { width: 280, line: [[...at(-2860, 5220), 2320], [...at(-2620, 5359), 2502], [...at(-2360, 5488), 2674], [...at(-2130, 5590), 2814]] },
    { width: 200, line: [[...at(2230, 6230), 2830], [...at(1980, 6125), 3003], [...at(1700, 6090), 3172], [...at(1870, 6005), 3291], [...at(2200, 5980), 3489], [...at(2355, 6060), 3598], [...at(2400, 6300), 3718], [...at(2425, 6620), 3903]] },
  ],
  pillars: [
    { place: at(3840, -527), radius: 180, bottom: 1262, top: 2700 }, { place: at(1755, 3035), radius: 200, bottom: -900, top: 2100 }, { place: at(2680, 1520), radius: 150, bottom: 2000, top: 3500 },
    { place: at(-3990, 1893), radius: 190, bottom: 2385, top: 4300 }, { place: at(-4380, 2900), radius: 190, bottom: 2385, top: 5000 }, { place: at(-4155, 3230), radius: 190, bottom: 2385, top: 5800 }, { place: at(-3440, 4063), radius: 180, bottom: -154, top: 1750 },
    { place: at(-1900, -400), radius: 160, bottom: 2385, top: 3900 }, { place: at(1380, -3650), radius: 170, bottom: 0, top: 1500 }, { place: at(1400, -2820), radius: 170, bottom: 0, top: 1100 }, { place: at(-880, -4700), radius: 170, bottom: 0, top: 1650 }, { place: at(-880, -3560), radius: 170, bottom: 0, top: 900 },
    { place: at(1290, 5060), radius: 150, bottom: 1967, top: 3100 }, { place: at(-150, 7450), radius: 180, bottom: 2814, top: 4500 }, { place: at(930, 7450), radius: 180, bottom: 2814, top: 4000 }, { place: at(4600, 5400), radius: 200, bottom: 936, top: 2700 }, { place: at(4250, 5880), radius: 200, bottom: 936, top: 2300 },
    ...[20, 48, 76, 104, 132, 160, 200, 228, 312, 340].map((degrees) => ({ place: at(HALL.east + Math.cos((degrees / 180) * Math.PI) * 1450, HALL.south + Math.sin((degrees / 180) * Math.PI) * 1450), radius: 130, bottom: 359, top: 1500 + (degrees % 60) * 9 })),
  ],
  arches: [
    { place: at(-380, -3000), height: 0, width: 330, tall: 560, turn: 90 }, { place: at(-960, -2240), height: -1278, width: 300, tall: 520, turn: 62 }, { place: at(2000, -1640), height: -739, width: 320, tall: 540, turn: 38 }, { place: at(3870, 100), height: 1262, width: 360, tall: 640, turn: 90 },
    { place: at(1700, -1160), height: 4014, width: 300, tall: 520, turn: -40 }, { place: at(3880, 1800), height: 1995, width: 380, tall: 700, turn: 90 }, { place: at(1280, 4500), height: 1967, width: 340, tall: 640, turn: 90 }, { place: at(-3060, 4600), height: -154, width: 380, tall: 700, turn: 90 },
    { place: at(860, 2960), height: -119, width: 320, tall: 560, turn: -20 }, { place: at(-2080, -440), height: 2385, width: 380, tall: 720, turn: 0 }, { place: at(-4280, 2600), height: 2385, width: 380, tall: 720, turn: 90 }, { place: at(400, 7480), height: 2814, width: 420, tall: 800, turn: 0 }, { place: at(-1700, 700), height: 790, width: 360, tall: 700, turn: 90 },
  ],
  heads: [HEAD_TOWER],
  braziers: [
    [-300, -3150, 0], [1330, -3380, 0], [650, -2350, 0], [-860, -1900, -1278], [650, -1300, -1278], [1880, -1700, -739], [2980, -650, 1262], [3700, 850, 1262], [1750, -1080, 4014], [2700, 1560, 1980], [3860, 2700, 2047], [3300, 4900, 2025], [1200, 4100, 1967], [-20, 5050, 1967],
    [-2700, 3950, -154], [-3000, 5400, -154], [-700, 4180, -119], [500, 3100, -119], [-2300, -330, 2385], [-3900, 1050, 2385], [-3100, 2600, 2385], [-2250, 6150, 2814], [-150, 6900, 2814], [1050, 6900, 2814], [2620, 6420, 2814], [2350, 7350, 3903], [4300, 5000, 936],
  ].map(([east, south, height]) => ({ place: at(east, south), height })),
};

const BRICK = 0x4a4660;
/** The front of the fortress in the north, with its round towers and spires */
export const CASTLE_FRONT: Pick<Citadel, "walls" | "towers" | "crowns" | "pavings" | "stairs" | "spires" | "gates"> = {
  walls: [
    { line: line([-6700, -4050], [-2050, -4050]), top: 780, bottom: -2600, thick: 6 }, { line: line([2050, -4050], [5000, -4050]), top: 780, bottom: -2600, thick: 6 },
    { line: line([-1700, -5000], [-600, -4900]), top: 700, bottom: -2400, thick: 4 }, { line: line([800, -4900], [1900, -5000]), top: 700, bottom: -2400, thick: 4 },
  ],
  towers: [{ place: at(-2050, -4300), radius: 300, top: 1300, bottom: -2600, color: BRICK }, { place: at(2050, -4300), radius: 300, top: 1500, bottom: -2600, color: BRICK }],
  crowns: [], pavings: [], stairs: [],
  spires: [{ place: at(-3776, -5970), radius: 1150, bottom: -900, top: 6200 }, { place: at(3623, -6063), radius: 1150, bottom: -900, top: 6200 }, { place: at(4995, -8223), radius: 420, bottom: -900, top: 4600 }, { place: at(-2470, -9106), radius: 420, bottom: -900, top: 5600 }, { place: at(2383, -8135), radius: 260, bottom: -900, top: 4400 }],
  gates: [],
};

const wavy = (height: number, far = 380) => (x: number, y: number) => height + far * Math.sin(x / 900) * Math.cos(y / 760);
/** The walls of the gorge */
export const CASTLE_ROCKS: Massif["rocks"] = [
  { outline: line([-5200, -4000], [-5500, -2400], [-6000, -600], [-5700, 900], [-6100, 2400], [-5500, 3600], [-5900, 5400], [-5200, 7200], [-4300, 9500], [-9500, 10000], [-11000, 0], [-9000, -4300]), height: wavy(1500) },
  { outline: line([5000, -4000], [5600, -2800], [5300, -1200], [6000, 300], [6200, 1900], [5700, 3400], [6300, 5200], [5600, 7000], [4700, 9500], [9500, 10000], [11500, 0], [9500, -4300]), height: wavy(1600) },
  { outline: line([-4300, 9500], [-2400, 9000], [0, 9700], [2300, 9100], [4700, 9500], [4800, 12500], [-4500, 12500]), height: wavy(400) },
];

const parts = WALKED.map(({ outline, height }) => ({ blueprint: polygonBlueprint(outline as Outline), heightAt: typeof height === "number" ? () => height : height }));
/** From the highest to the lowest, as the first one below something counts */
export const CASTLE_LEDGES: Ledge[] = [
  ...parts.map(({ blueprint, heightAt }): Ledge => {
    const [minX, minY, maxX, maxY] = blueprint.rect;
    const level = (x: number, y: number) => MIDDLE.level - heightAt(x, y);
    return { level: level((minX + maxX) / 2, (minY + maxY) / 2), levelAt: level, contains: blueprint.isGround };
  }),
].sort((a, b) => a.level - b.level);

const rects = parts.map(({ blueprint }) => blueprint.rect);
export const CASTLE_BLUEPRINT: Blueprint = {
  rect: [Math.min(...rects.map(([minX]) => minX)), Math.min(...rects.map(([, minY]) => minY)), Math.max(...rects.map(([, , maxX]) => maxX)), Math.max(...rects.map(([, , , maxY]) => maxY))],
  outlines: parts.flatMap(({ blueprint }) => blueprint.outlines),
  isGround: (x, y) => parts.some(({ blueprint }) => blueprint.isGround(x, y)),
  hasIslands: true,
};

/** The overview goes from one to the next. The first one is that with the height 0. */
export const CASTLE_ROOMS: Disc[] = [
  [400, -3400, 1500], [100, -6560, 1600], [-150, -1850, 1000], [1250, -1000, 1000], [3400, 300, 1100], [2450, -650, 900], [3600, 2100, 1100], [3500, 3900, 1300], [700, 4950, 900], [-2450, 4700, 1200], [500, 3300, 1000], [-3450, 1600, 1900], [-3380, 4000, 900], [-300, 6400, 1700], [2450, 6950, 800],
].map(([east, south, radius]) => ({ x: at(east, south)[0], y: at(east, south)[1], radius }));

/** They are above each other, so only the highest one at a place is known here. The others are ledges. */
export class CastleFloor extends Floor {
  constructor() {
    super([[MIDDLE.x, MIDDLE.y, MIDDLE.level]], { rect: CASTLE_BLUEPRINT.rect, outlines: [] }, true);
  }

  override at(x: number, y: number): number {
    const ledge = CASTLE_LEDGES.find(({ contains }) => contains(x, y));
    return ledge?.levelAt?.(x, y) ?? MIDDLE.level;
  }
}
