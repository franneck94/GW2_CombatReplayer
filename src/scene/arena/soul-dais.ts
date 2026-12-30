/*
 * The dais of the Eater of Souls in the Hall of Chains: a round platform high above the mist, before a ruined hall.
 * Measured in the map of the game, in inches to the east and to the south of its middle. Heights are those above the floor.
 */
import { deadRoots } from "./dead-roots.ts";
import type { Brickwork } from "./scenery/brickwork.ts";
import type { Gatehouse } from "./scenery/gatehouse.ts";
import type { Massif } from "./scenery/massif.ts";
import type { Slabs } from "./scenery/slabs.ts";
import type { SoulStreams } from "./scenery/soul-streams.ts";

type Place = [x: number, y: number];

export const DAIS_DISC = { x: 2986, y: -7720, radius: 1590, level: -3922 };
const at = (east: number, south: number): Place => [DAIS_DISC.x + east, DAIS_DISC.y - south];
const line = (...places: Place[]) => places.map(([east, south]) => at(east, south));

/** The slabs at its edge: how many, from where to where from the middle, how wide they are there, and how thick. In inches */
export const DAIS_SLABS = { count: 12, inner: 1300, outer: 1735, narrow: 190, wide: 235, height: 16, turn: -Math.PI / 2 };

/** Its wall touches the platform in the southwest. */
export const DAIS_HALL: Omit<Gatehouse, "kind" | "tint" | "trim" | "embers"> = { place: at(-740, 1340), facing: at(0, 0), door: [400, 520], height: 1180, width: 1030, isHall: true, foot: 900 };

const windows = { width: 1, height: 1.9, step: 9 };
export const DAIS_WALLS: Brickwork["walls"] = [
  { line: line([-120, 2560], [900, 2600], [1650, 2560], [2250, 2420], [2850, 2140]), bottom: -650, top: 830, thick: 2.4, broken: 0.22, ledges: 13, openings: { ...windows, up: 24 } },
  { line: line([500, 3000], [1350, 3000], [2050, 2900], [2600, 2650]), bottom: 600, top: 1720, thick: 2.2, broken: 0.24, ledges: 10, openings: { ...windows, step: 6, up: 17 } },
  { line: line([350, 3500], [1250, 3560], [1900, 3400]), bottom: 1400, top: 2700, thick: 2.2, broken: 0.35, ledges: 11, battlements: true, openings: { width: 1.6, height: 4.4, step: 5.5, up: 19 } },
];

const wave = (base: number, size: number, width: number) => (x: number, y: number) => base + size * Math.sin((x + y * 0.7) / width);
export const DAIS_ROCKS: Massif["rocks"] = [
  { outline: line([-300, 3900], [2100, 3750], [3000, 2700], [3500, 2000], [5200, 2300], [5600, 5200], [-400, 6200]), height: wave(2500, 380, 520) },
  { outline: line([2950, 2300], [2750, 1500], [3100, 800], [4400, 500], [5800, 1000], [5600, 2500], [3700, 2700]), height: wave(900, 330, 460) },
  { outline: line([-2350, 1500], [-2700, 2500], [-2400, 3500], [-900, 4100], [-900, 6000], [-5200, 5400], [-5600, 2300], [-3900, 1100]), height: wave(1500, 360, 480) },
  /* lower rocks that the platform stands on */
  { outline: line([1500, -900], [2150, -1000], [2500, -200], [2350, 700], [1600, 1300], [900, 1500], [1100, 500]), height: wave(-820, 110, 260) },
  { outline: line([-1500, 300], [-2500, 500], [-2700, 1500], [-1500, 1700], [-1000, 900]), height: wave(-640, 100, 260) },
  { outline: line([200, -1500], [1500, -2150], [1900, -1200], [900, -900]), height: wave(-1250, 130, 260) },
];
export const DAIS_PEAKS: Slabs["rocks"] = [
  { color: 0x4e4844, moss: 0x93a4ac, places: [[-5198, 1000, 2300, 900], [2090, 5200, 2700, 5000], [-4600, -3300, 2300, 700], [-2300, -5900, 2600, 1500], [900, -6300, 2300, 700], [5200, -4300, 2300, 600]].map(([east, south, width, height]) => [...at(east, south), width, height]) },
  { color: 0x2b363c, moss: 0x8fa2ab, places: [[4000, -2100, 2100, -500], [2700, -3800, 2100, -900], [-3900, -800, 1900, -400], [5000, -600, 2000, 300], [4100, -6000, 2300, 200], [-5400, -5200, 2500, 900]].map(([east, south, width, height]) => [...at(east, south), width, height]) },
];
export const DAIS_ROOTS = [
  ...deadRoots(11, at(-1960, 40), -760, 640, 8), ...deadRoots(12, at(2050, -880), -760, 760, 8), ...deadRoots(13, at(2600, 1700), 250, 520), ...deadRoots(14, at(-2650, 1900), 700, 520), ...deadRoots(15, at(1450, -1500), -1050, 460),
];
/** The river of souls comes from the hall of Dhuum in the northeast, and flows around the platform far below it. */
export const DAIS_STREAMS: SoulStreams["streams"] = [
  { line: [[1250, -5400, 1500], [980, -4300, 900], [760, -3300, 380], [420, -2650, -120], [-350, -1980, -420], [-1500, -1500, -650], [-2700, -1650, -820], [-3900, -2300, -980], [-5600, -3300, -1300]].map(([east, south, up]): [number, number, number] => [...at(east, south), up]), width: 330 },
  { line: [[2600, -7600, 2100], [900, -6200, 900], [-300, -4600, -700], [-1800, -3300, -1500], [-3400, -3600, -1700], [-5600, -5000, -2000]].map(([east, south, up]): [number, number, number] => [...at(east, south), up]), width: 980 },
];
