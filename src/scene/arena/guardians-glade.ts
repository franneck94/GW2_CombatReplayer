/*
 * The Guardian's Glade, where Kela is fought: a beach of sand between cliffs of sandstone, with a shallow pond in the northeast.
 * Everything was measured in the map of the game, in inches to the east and south of the middle.
 */
import type { Outline } from "./blueprint.ts";
import { GLADE_LAND } from "./lands/glade.ts";
import type { Briars } from "./scenery/briars.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Slabs } from "./scenery/slabs.ts";
import { along, middleOf } from "./theme.ts";

type Place = [east: number, south: number];

const { x: X, y: Y } = GLADE_LAND.middle;
export const gladeAt = ([east, south]: Place): Place => [X + east, Y - south];

const EDGE: Place[] = [
  [-350, -3700], [1100, -3700], [1300, -3050], [1650, -2600], [1950, -2250], [2300, -1800], [2550, -1350], [2900, -1000], [3300, -600], [3500, -150], [3300, 300], [2700, 250], [2300, 450], [2000, 750], [1800, 1100],
  [1600, 1400], [1200, 1600], [350, 1640], [-250, 1660], [-700, 1500], [-1100, 1080], [-1400, 760], [-1600, 200], [-1680, -150], [-1930, -400], [-1960, -1100], [-1600, -1350], [-1450, -1700], [-1100, -2050], [-650, -2250], [-400, -2600],
];
export const GLADE_OUTLINE: Outline = EDGE.map(gladeAt);

/** A groove in the sand that winds to the middle */
const SWIRL: Place[] = [
  [-698, 730], [-987, 253], [-1001, -180], [-741, -571], [-235, -817], [343, -860], [850, -760], [1283, -398], [1500, 108], [1471, 615], [1283, 1120], [900, 1330], [488, 1300],
  [126, 1150], [488, 1077], [777, 831], [850, 398], [661, 65],
];
export const swirlAt = along(middleOf(EDGE), SWIRL.slice(0, 12), 75);
export const innerSwirlAt = along(middleOf(EDGE), SWIRL.slice(13), 75);

export const POND: Outline = ([
  [1250, -4000], [1300, -3200], [1600, -2750], [1950, -2350], [2300, -1950], [2600, -1500], [2950, -1100], [3350, -800], [3800, -800], [4150, -1100], [4150, -1900], [3600, -2400], [3350, -2900], [3300, -3400], [2700, -3800], [2000, -4100],
] satisfies Place[]).map(gladeAt);

export const GLADE_BOULDERS: Slabs["rocks"] = [{
  color: 0xb0aca0, moss: 0x5c6434, foot: -160,
  places: ([
    [2300, 900, 760, 820], [2060, 1330, 420, 380], [4000, -3300, 900, 1050], [480, -3980, 620, 900], [1180, -3900, 340, 300], [2690, -3860, 380, 260], [2820, -1880, 340, 260], [3420, -480, 300, 220], [3990, -1420, 380, 240], [3100, -2720, 460, 330], [2830, 420, 260, 170],
    [-700, -2620, 460, 420], [-1150, -2320, 360, 300], [-2150, -1300, 380, 330], [-1250, 1330, 340, 240], [-880, 1700, 300, 200],
  ] as const).map(([east, south, width, height]) => [...gladeAt([east, south]), width, height]),
}];

/** Crooked trunks that lean over the beach */
export const GLADE_TRUNKS: Briars["stems"] = ([
  { radius: 190, line: [[-420, 1690, -60], [-540, 1650, 480], [-300, 1620, 960], [300, 1660, 1300], [900, 1760, 1300], [1500, 1700, 1650]] },
  { radius: 110, line: [[-500, 1660, 250], [-800, 1560, 520], [-1000, 1420, 860], [-900, 1480, 1200], [-1240, 1240, 1500]] },
  { radius: 95, line: [[640, 1680, -40], [600, 1690, 350], [780, 1700, 620], [1060, 1680, 880]] },
  { radius: 55, line: [[610, 1690, 250], [380, 1690, 480], [340, 1680, 780]] },
  { radius: 90, line: [[-1690, -170, -40], [-1730, -160, 450], [-1800, -260, 720], [-1740, -420, 1080]] },
  { radius: 55, line: [[-1720, -170, 330], [-1690, -20, 520], [-1650, 130, 760]] },
  { radius: 110, line: [[-520, -2470, -40], [-600, -2440, 450], [-520, -2560, 900], [-560, -2620, 1400]] },
  { radius: 70, line: [[1240, -3420, -160], [1290, -3380, 300], [1150, -3420, 620], [1020, -3480, 560], [1060, -3500, 400]] },
] satisfies { radius: number; line: [number, number, number][] }[]).map(({ radius, line }) => ({ radius, line: line.map(([east, south, up]): [number, number, number] => [...gladeAt([east, south]), up]) }));

const plant = (kind: Plantings["plants"][number]["kind"], color: number, bark: number, places: [east: number, south: number, size: number, up?: number][]): Plantings["plants"][number] =>
  ({ kind, color, bark, places: places.map(([east, south, size, up]) => [...gladeAt([east, south]), size, up]) });

/** Below the cliffs, two places for each part of the edge */
const BUSHY = EDGE.slice(12).flatMap(([east, south], index, line): Place[] => {
  const [nextEast, nextSouth] = line[Math.min(index + 1, line.length - 1)];
  return [[east, south], [east * 0.45 + nextEast * 0.55, south * 0.45 + nextSouth * 0.55]];
});

export const GLADE_PLANTS: Plantings["plants"] = [
  plant("tree", 0x4c5a22, 0x4e4232, [[3700, 800, 2.6, 0], [4500, -300, 2.8, 0], [4700, -2300, 2.4, 1], [3300, 1700, 2.2, 13], [5200, 900, 2.6, 2], [-2300, -2900, 2.2, 18], [-2600, -1700, 2, 27], [1900, -5400, 2.2, 0], [5600, -1500, 2.6, 1]]),
  plant("palm", 0x4a6a2c, 0x5e4a34, [[2300, 900, 1.3, 19], [4000, -3300, 1.5, 24], [480, -3980, 1.3, 21], [2900, -4200, 1.2, 0], [1500, -4700, 1.2, 0], [-1500, -2700, 1, 12], [2700, 1300, 1, 4]]),
  plant("fern", 0x5c7a2e, 0, BUSHY.map(([east, south], index) => [east * 0.965, south * 0.965, 1.4 + (index % 4) * 0.25])),
  plant("bush", 0x47602a, 0, BUSHY.filter((_, index) => index % 3 === 1).map(([east, south]) => [east * 1.01, south * 1.01, 0.8, 0.3])),
  /* flowers on the trunk */
  plant("fern", 0x7f97e0, 0, [[-330, 1560, 1, 22], [-560, 1590, 0.9, 11], [760, 1640, 0.9, 32], [-940, 1420, 0.8, 21], [300, 1600, 0.8, 32]]),
];
