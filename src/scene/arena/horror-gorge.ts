/*
 * The gorge around the platform of the Soulless Horror: dark cliffs, with the wide river of souls in the east and a curved wall of falling souls in the west.
 * Measured in the map of the game, in inches to the east and to the south of the middle of the platform. Heights are those above the floor.
 */
import { deadRoots } from "./dead-roots.ts";
import type { Massif } from "./scenery/massif.ts";
import type { Slabs } from "./scenery/slabs.ts";
import type { SoulStreams } from "./scenery/soul-streams.ts";

type Place = [x: number, y: number];

const MIDDLE = { x: -10613, y: 854 };
const at = (east: number, south: number): Place => [MIDDLE.x + east, MIDDLE.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));
const flow = (...places: [east: number, south: number, up: number][]) => places.map(([east, south, up]): [number, number, number] => [...at(east, south), up]);

const wave = (base: number, size: number, width: number) => (x: number, y: number) => base + size * Math.sin((x + y * 0.7) / width);
export const HORROR_ROCKS: Massif["rocks"] = [
  { outline: line([-1500, -2700], [-300, -2350], [900, -2500], [2300, -2300], [3300, -1700], [5200, -2100], [5600, -4900], [-1600, -5600], [-3300, -4200]), height: wave(1750, 420, 560) },
  { outline: line([3300, 1500], [2100, 2250], [900, 2500], [-300, 2350], [-1700, 2650], [-3000, 3900], [-1500, 5600], [5400, 5200], [6200, 2300]), height: wave(1900, 420, 600) },
  /* a lower wall below the falling souls */
  { outline: line([-3100, -3900], [-3700, -2300], [-4300, -900], [-4350, 900], [-3800, 2500], [-3000, 3700], [-5200, 5600], [-7400, 2000], [-7300, -2600], [-4700, -5300]), height: wave(420, 90, 500) },
  /* far below the platform */
  { outline: line([-1700, -1500], [-300, -2300], [1400, -1900], [2100, -900], [1300, -300], [-400, -700]), height: wave(-1350, 160, 330) },
  { outline: line([-1900, 1500], [-300, 1000], [1500, 1300], [2100, 2200], [300, 2600], [-1500, 2600]), height: wave(-1200, 160, 330) },
];
export const HORROR_PEAKS: Slabs["rocks"] = [
  { color: 0x574d47, moss: 0x8fa0a8, places: ([[800, -2900, 1500, 2300], [3300, -900, 1100, 1500], [2250, -2150, 1000, 1700], [4700, -1250, 1500, 2500], [-1900, -3000, 1300, 1900], [4300, 1900, 1500, 2300], [-2300, 3400, 1400, 2100]] as const).map(([east, south, width, height]) => [...at(east, south), width, height]) },
  { color: 0x2b363c, moss: 0x93a5ad, places: ([[-600, -3300, 1900, 3100], [1900, -3600, 2100, 3300], [600, 3500, 2100, 3400], [2700, 3000, 1800, 3000], [-900, 3700, 1700, 2900], [6400, -700, 2300, 3100]] as const).map(([east, south, width, height]) => [...at(east, south), width, height]) },
];
export const HORROR_ROOTS = [
  ...deadRoots(21, at(1250, 2300), 100, 900, 8), ...deadRoots(22, at(-800, 2550), 900, 700, 7), ...deadRoots(23, at(2750, 1700), 700, 800, 7), ...deadRoots(24, at(200, -2500), 1000, 700, 7), ...deadRoots(25, at(1600, -2350), 250, 500),
];
export const HORROR_STREAMS: SoulStreams["streams"] = [
  { line: flow([9900, -3300, 3200], [8000, -2300, 2000], [6900, -300, 1230], [6166, -261, 1052], [5074, 155, 793], [3936, 281, 411], [2832, 252, 128], [1480, 257, -6]), width: 980 },
  { line: flow([6500, -3800, 3300], [4300, -2500, 2500], [3000, -1500, 1500], [2350, -1050, 650], [1700, -750, 150], [1380, -620, -30]), width: 200 },
  { line: flow([-3500, -4600, 3300], [-4700, -2600, 3200], [-5300, -300, 3150], [-5100, 1900, 3200], [-3900, 4200, 3300]), fall: 2850 },
];
