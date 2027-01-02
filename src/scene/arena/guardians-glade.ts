/*
 * The Guardian's Glade, where Kela is fought: a beach of pale sand between dark, overgrown cliffs, with a shallow pond in the northeast.
 * Everything was measured in the map of the game, in inches to the east and south of the middle.
 */
import type { Outline } from "./blueprint.ts";
import { GLADE_LAND } from "./lands/glade.ts";
import type { Briars } from "./scenery/briars.ts";
import type { Plantings } from "./scenery/plantings.ts";
import type { Slabs } from "./scenery/slabs.ts";
import { METERS } from "../space.ts";
import { landAt } from "./land.ts";
import { along, middleOf, spots } from "./theme.ts";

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

/** Below the crowns of the trees. They would hide the fight from above, so that only their shade is there. */
export const gladeShadeAt = spots([0, 0], middleOf(EDGE.map(([east, south]) => [east, -south])), [
  [-1350, 250, 950], [-750, 1150, 950], [150, 1500, 900], [1050, 1450, 800], [1800, 900, 650], [-1700, -700, 750], [-1250, -1650, 750],
  [-350, -2650, 800], [2650, -150, 650], [2050, -500, 560], [1500, -700, 420], [-550, -1450, 620], [1500, -2300, 560], [500, -3500, 560],
]);

export const POND: Outline = ([
  [1250, -4000], [1300, -3200], [1600, -2750], [1950, -2350], [2300, -1950], [2600, -1500], [2950, -1100], [3350, -800], [3800, -800], [4150, -1100], [4150, -1900], [3600, -2400], [3350, -2900], [3300, -3400], [2700, -3800], [2000, -4100],
] satisfies Place[]).map(gladeAt);

export const GLADE_BOULDERS: Slabs["rocks"] = [{
  color: 0x5c5854, moss: 0x485a1e, cover: 0.55, foot: -160,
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

/** Where the cliff behind a place of the edge is so many meters high */
function onCliff([east, south]: Place, up: number): Place | undefined {
  const [x, y] = [east - 400, south + 500];
  const away = Math.hypot(x, y);
  for (let out = 0; out < 1500; out += 40) {
    const at = (distance: number): Place => [east + (x / away) * distance, south + (y / away) * distance];
    if (landAt(GLADE_LAND, ...at(out)) * METERS > up) return at(out - 45);
  }
}

const onEdge = (places: [east: number, south: number, up: number][], size: number) => places.flatMap(([east, south, up]): [number, number, number, number][] => {
  const at = onCliff([east, south], up);
  return at ? [[...at, size, up]] : [];
});

/** Something at different heights of the cliffs, for each so many-th place of the edge */
const hanging = (every: number, first: number, heights: [up: number, size: number][]): [east: number, south: number, size: number, up: number][] =>
  BUSHY.filter((_, index) => index % every === first).flatMap((place, index) => heights.flatMap(([up, size], row) => onEdge([[...place, up + ((index * 7 + row * 3) % 5) * 1.1]], size * (0.85 + ((index * 3 + row) % 4) * 0.12))));

/** On the land behind the cliffs */
const onLand = (places: [east: number, south: number, size: number][]): [number, number, number, number][] => places.map(([east, south, size]) => [east, south, size, landAt(GLADE_LAND, east, south) * METERS]);

const beside = (factor: number, size: number, every = 1, first = 0): [number, number, number][] => BUSHY.filter((_, index) => index % every === first).map(([east, south], index) => [east * factor, south * factor, size * (0.8 + (index % 4) * 0.16)]);

export const GLADE_PLANTS: Plantings["plants"] = [
  plant("canopy", 0x46601a, 0x4a4434, [
    [-1750, -1900, 1.7, 15], [-2300, -300, 1.5, 20], [-1900, 1250, 1.6, 22], [-300, 2250, 1.7, 26], [1500, 2100, 1.6, 20], [2700, 1150, 1.4, 13], [-1100, -2900, 1.4, 14],
    /* at the edge of the cliffs, as far over the beach as it does not hide the fight */
    ...onEdge([[-1550, -1550, 15], [-1100, -2050, 17], [-1680, -150, 25], [-1100, 1080, 27], [1700, 1250, 19]], 1.15),
    ...onLand([[3900, 900, 1.5], [4700, -300, 1.7], [4800, -2200, 1.5], [3300, 1900, 1.6], [5300, 1000, 1.7], [-3200, -1500, 1.6], [-2500, -3300, 1.5], [2600, -5000, 1.4], [-900, -4700, 1.5]]),
  ]),
  plant("palm", 0x3f6a2a, 0x5e5a40, [[2300, 900, 1.3, 19], [4000, -3300, 1.5, 24], [480, -3980, 1.3, 21], [2900, -4200, 1.2, 0], [1500, -4700, 1.2, 0], [-1500, -2700, 1, 12], [2700, 1300, 1, 4], [-1950, -900, 0.9, 10], [3700, 300, 1.1, 0]]),
  plant("vine", 0x4a6a24, 0, [...hanging(1, 0, [[8, 2.1], [15, 2.4]]), ...hanging(2, 1, [[23, 2.8]])]),
  plant("fern", 0x3e6426, 0, [...hanging(2, 0, [[4, 1.9], [12, 1.9], [20, 2.1]]), ...beside(1.01, 1.9)]),
  plant("fern", 0x7c9a26, 0, beside(0.965, 1.35)),
  plant("bush", 0x3e5e1e, 0, [...beside(1.02, 1.15, 2, 0), ...hanging(3, 1, [[9, 1.1], [18, 1.3]])]),
  plant("grass", 0x8aa62c, 0, [...beside(0.95, 1.1), ...beside(0.98, 1.3)]),
  /* red and orange ones between the green */
  plant("fern", 0xb8602a, 0, beside(0.955, 0.5, 3, 1)),
  /* flowers and balls of light on the trunks */
  { ...plant("lily", 0x3f78d8, 0, [[-330, 1540, 3.9, 22], [-560, 1560, 2.7, 11], [-480, 1560, 2.8, 16], [760, 1620, 3.3, 32], [-940, 1380, 3.6, 21], [300, 1580, 3.3, 30], [-1050, 1330, 2, 9], [560, 1590, 2.1, 8], [660, 1600, 1.8, 14], [150, 1600, 2.4, 12], [-1650, -250, 2.3, 16]]), shine: 0.25 },
  { ...plant("orb", 0xa8a0ff, 0, [[-130, 1560, 4.1, 18], [-850, 1380, 2, 13], [-980, 1330, 2.2, 11], [-1180, 1180, 2, 25], [-1750, -1400, 1.9, 19], [-1650, -1650, 1.7, 17]]), shine: 0.8 },
];
