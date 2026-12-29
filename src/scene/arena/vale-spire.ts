/*
 * The place of the Vale Guardian in Spirit Vale: a round floor on a spire of rock over a deep valley, between two more ledges and under high cliffs.
 * All places were measured in the map of the game. Here they are in inches from the middle of the fight, to the east and to the south.
 */
import type { Massif } from "./scenery/massif.ts";
import { createRandom } from "./random.ts";

type Spot = [east: number, south: number];

const MIDDLE = { x: -4757, y: -20606 };
const place = ([east, south]: Spot): [x: number, y: number] => [MIDDLE.x + east, MIDDLE.y - south];
const placed = (spots: [east: number, south: number, size: number, up?: number][]) => spots.map(([east, south, ...rest]) => [...place([east, south]), ...rest] as [x: number, y: number, size: number, up?: number]);

export const VALE_FLOOR = { x: -4763, y: -20628, radius: 1577 };
/** From the floor to the valley, in inches */
export const VALE_DEPTH = 2360;

/** Goes down to the south from there, like the path of the players */
function heightAt(_: number, y: number): number {
  const south = MIDDLE.y - y;
  const steps: [south: number, height: number][] = [[1700, -20], [2000, -90], [3000, -240], [4400, -400], [9000, -520]];
  const next = steps.findIndex(([at]) => at > south);
  if (next === 0) return -20;
  const [[from, high], [to, low]] = next < 0 ? steps.slice(-2) : [steps[next - 1], steps[next]];
  return high + ((low - high) * (south - from)) / (to - from);
}

const SPIRE: Spot[] = [
  [-300, -3000], [-300, -2400], [-870, -1770], [-1470, -1470], [-1770, -1290], [-1660, -960], [-2010, -630], [-1880, -300], [-2030, 270], [-1700, 390], [-1720, 810], [-1560, 1170], [-1200, 1440], [-900, 1860],
  [-1020, 2250], [-960, 2520], [-1350, 2940], [-1290, 3180], [-1500, 3780], [-1410, 4500], [-1700, 5600], [-1900, 9000], [2100, 9000], [1900, 5600], [1740, 4500], [1590, 3780], [1650, 3480], [1440, 2820], [1530, 2280], [1170, 2160], [1260, 1740], [1420, 1140],
  [1800, 900], [1740, 300], [1770, -60], [1800, -600], [1800, -960], [1560, -1020], [1740, -1500], [840, -1980], [330, -2220], [300, -2700], [240, -3060], [600, -3720], [1140, -4500], [900, -5400], [-180, -5400], [-360, -3900],
];
const EAST_LEDGE: Spot[] = [[2850, 600], [2580, 870], [2700, 990], [2460, 1320], [2580, 2000], [2400, 2700], [2650, 3400], [2550, 4500], [2700, 5600], [2900, 9000], [8400, 9000], [8000, 2600], [5400, 380], [4150, 330], [3500, 500]];
const WEST_LEDGE: Spot[] = [[-4050, 540], [-4380, 1020], [-5200, 1150], [-6600, 1700], [-8400, 9000], [-2500, 9000], [-1950, 5600], [-2100, 4380], [-2340, 3840], [-2280, 3120], [-2370, 2700], [-2430, 2280], [-2880, 1920], [-2820, 1110], [-3300, 1020], [-3750, 540]];
/** Steps at the feet of the cliffs */
const WEST_STEP: Spot[] = [[-2250, -1480], [-1760, -1330], [-1480, -1500], [-880, -1810], [-420, -2400], [-900, -2900], [-2300, -2300]];
const EAST_STEP: Spot[] = [[320, -2400], [620, -2060], [980, -1960], [1330, -1760], [1740, -1440], [2050, -1500], [2350, -2050], [1100, -2700], [400, -2800]];
const WEST_CLIFFS: Spot[] = [[-6900, -2600], [-5600, -1950], [-4500, -1800], [-3480, -1560], [-2820, -1860], [-2220, -1700], [-1800, -1800], [-1250, -2150], [-700, -2450], [-420, -2950], [-440, -3900], [-760, -5400], [-6000, -5600]];
const EAST_CLIFFS: Spot[] = [[380, -3000], [420, -2500], [700, -2300], [1000, -2330], [1700, -2250], [2800, -2100], [3400, -2050], [4300, -1700], [5600, -1500], [7000, -900], [8000, -2600], [6000, -5200], [1200, -5400], [700, -3900]];

/** Red ones in front of them */
const EAST_RED: Spot[] = [[1000, -2160], [1380, -1990], [1900, -1960], [2450, -2060], [2750, -2330], [2600, -3000], [1050, -3000]];
const WEST_RED: Spot[] = [[-4600, -1720], [-3950, -1520], [-3350, -1480], [-3050, -1750], [-3200, -2400], [-4500, -2500]];

const [BLUE, RED] = [0x4b565c, 0x6a4239];
export const VALE_ROCKS: Massif["rocks"] = [
  { outline: SPIRE.map(place), height: heightAt },
  { outline: EAST_LEDGE.map(place), height: (x, y) => heightAt(x, y) - 90 },
  { outline: WEST_LEDGE.map(place), height: (x, y) => heightAt(x, y) - 25 },
  { outline: WEST_STEP.map(place), height: () => 230 },
  { outline: EAST_STEP.map(place), height: () => 130 },
  { outline: WEST_CLIFFS.map(place), height: (x) => 2300 + 700 * Math.sin(x / 700), color: BLUE },
  { outline: EAST_CLIFFS.map(place), height: (x) => 2700 + 600 * Math.sin(x / 640), color: BLUE },
  { outline: EAST_RED.map(place), height: (x) => 3300 - Math.abs(x - MIDDLE.x - 1700) * 0.9, color: RED },
  { outline: WEST_RED.map(place), height: () => 420, color: RED },
];

const slab = (east: number, south: number, width: number, height: number): [x: number, y: number, width: number, height: number] => [...place([east, south]), width, height];
export const VALE_SLABS = [
  { color: RED, places: [slab(3150, -2150, 900, 1500), slab(-4900, -1900, 800, 900)] },
  /* a light one where the path leads out of the valley */
  { color: 0x8c7c68, places: [slab(-900, -4400, 900, 2800), slab(720, -5000, 800, 2200), slab(-990, -3570, 620, 1000)] },
];

/** A giant one far behind the cliff in the east, and an old one over the path in the north */
export const VALE_TREES: { place: [x: number, y: number]; radius: number; top: [x: number, y: number] }[] = [
  { place: place([5300, -650]), radius: 440, top: place([5000, -300]) },
  { place: place([-6300, 3300]), radius: 330, top: place([-6100, 2700]) },
];

type Stem = { radius: number; line: [x: number, y: number, height: number][] };
const stem = (radius: number, ...line: [east: number, south: number, height: number][]): Stem => ({ radius, line: line.map(([east, south, height]) => [...place([east, south]), height]) });
/** Roots with thorns that come out of the valley */
export const VALE_BRIARS: Stem[] = [
  stem(150, [-3900, 700, -2300], [-3560, -300, -1700], [-2950, -900, -1500], [-2450, -700, -1650], [-2500, -120, -1900], [-3000, 260, -2300]),
  stem(170, [-2420, -1350, -2300], [-2500, -700, -1500], [-2780, -100, -1450], [-3300, 330, -2300]),
  stem(170, [-2700, 1250, -2300], [-2300, 1560, -1500], [-1750, 1720, -1350], [-1150, 1960, -1900], [-900, 2100, -2400]),
  stem(120, [-2350, 700, -2300], [-2300, 1100, -1250], [-2150, 1450, -1150], [-1800, 1500, -1700]),
  stem(180, [3350, -650, -2400], [3150, -100, -1700], [2700, 380, -1450], [2150, 780, -1700], [1750, 1050, -2350]),
  stem(160, [1500, 1800, -2400], [1880, 1950, -1500], [2180, 2550, -1250], [2420, 3100, -1600], [2500, 3700, -2300]),
  stem(130, [2000, 1500, -2400], [1950, 1850, -1000], [2100, 2150, -900], [2350, 2300, -1500]),
  /* the giant arch in front of the ruin, and the one that hangs over the ledge in the east */
  stem(330, [-5600, 1700, -1500], [-5750, 900, 500], [-5500, -100, 1900], [-5100, -900, 1750], [-4950, -1350, 700], [-5000, -1500, 100]),
  stem(230, [5100, 3000, -900], [4900, 2300, 900], [4500, 1500, 1750], [4100, 700, 1700], [3900, 250, 900], [3950, 100, 450]),
];

/** What is left of a house of bricks in the west: its middle, and half of its length */
export const VALE_HALL = { place: place([-6900, 350]), half: 2100 };

const FERNS: [east: number, south: number, size: number, up?: number][] = [
  [-1150, -2050, 7.2, 5], [-880, -2600, 8, 0], [-620, -2280, 5, 0], [330, -2500, 7.5, 0], [760, -2180, 8.5, 3], [1000, -2030, 5, 3], [-1560, -1700, 4.6, 5.5], [1850, -1600, 5, 3], [520, -3300, 6, 0], [-240, -3600, 6, 0],
  [40, 1840, 2.8, -1.2], [-90, 1800, 2.2, -1.1], [1330, -900, 1.7, -0.4], [1480, -880, 1.6, -0.4], [-1530, -860, 1.6, -0.4], [1660, -260, 3, -0.6], [1690, 420, 2.6, -0.6], [1560, 900, 3, -0.7], [-1760, -420, 2.4, -0.6], [-1640, 560, 2.2, -0.6], [-1300, 1330, 2.4, -0.7], [1240, 1360, 2.6, -0.7],
  [3100, 900, 6, -3.4], [3700, 1500, 7, -3.4], [2900, 2600, 6, -7], [-3300, 1500, 6, -1.4], [-3900, 1900, 7, -3], [-2700, 2700, 5, -6],
];
const PALMS: [east: number, south: number, size: number, up?: number][] = [
  [-3850, 800, 1.7, -1], [-4500, 1500, 2, -1.2], [-3500, 2600, 1.6, -6], [2700, 1700, 1.5, -3], [3500, 700, 1.9, -3], [4300, 1100, 2.2, -3], [-1950, -1650, 1.1, 5.5], [2050, -1750, 1.2, 3],
];
/** Trees whose crowns come up from the valley to the edges of the ledges */
const TREES: [east: number, south: number, size: number, up?: number][] = [
  [2020, 80, 2.4, -20], [2060, -330, 2.7, -19], [1720, 1420, 2.5, -23], [1980, 1000, 2.2, -27], [-1500, 1850, 2.3, -22], [-2300, 2700, 2.4, -25], [3160, 420, 2.6, -26], [-2650, 700, 2.4, -36], [-2300, -1000, 2.4, -36], [2550, -600, 2.6, -34],
];
/** Tufts all around the floor, and fewer of them further away */
const GRASS = ((): [east: number, south: number, size: number, up?: number][] => {
  const random = createRandom(97);
  return Array.from({ length: 460 }, (_, index) => {
    const angle = random() * Math.PI * 2;
    const away = 1625 + random() ** (index % 3 ? 2.2 : 1) * (index % 3 ? 190 : 700);
    return [Math.cos(angle) * away, 22 + Math.sin(angle) * away, 0.8 + random() * 1.3, 0] as [number, number, number, number];
  });
})();

export const VALE_PLANTS = { ferns: placed(FERNS), palms: placed(PALMS), trees: placed(TREES), grass: placed(GRASS) };

/** Where moss covers the floor: in inches from its middle, and how wide the spots are */
export const VALE_MOSS: [east: number, south: number, width: number][] = [[413, -1223, 1140], [-146, -557, 1036], [-939, 463, 938], [527, 560, 750], [-1165, -618, 742], [-13, 1333, 536]];
