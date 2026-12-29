/* The platforms of the Shattered Observatory in inches of the game, x to the east and y to the north. The sizes were measured in the real map. */
import type { Outline } from "./blueprint.ts";

/** Skorvald: a rock with a plate of the dwarves on it. The outline is counterclockwise like all others. */
export const SKORVALD_ROCK: Outline = [
  [-19824, 16575], [-19639, 16591], [-19395, 16691], [-19131, 16653], [-18961, 16741], [-18550, 17111], [-18490, 17349], [-18466, 17722], [-18514, 17971], [-18594, 18165], [-18747, 18348],
  [-18816, 18537], [-19016, 18696], [-19440, 18819], [-19654, 18770], [-19879, 18760], [-20283, 18657], [-20353, 18587], [-20419, 18308], [-20596, 18142], [-20668, 17948], [-20560, 17680],
  [-20629, 17417], [-20560, 17320], [-20502, 17108], [-20374, 16947], [-20171, 16822], [-20108, 16721],
];
export const SKORVALD_PLATE = { x: -19576, y: 17699 };
/** The height of the rock in the game */
export const SKORVALD_LEVEL = -3184;

export interface Skerry {
  outline: Outline;
  /** Above the platform in the middle */
  up: number;
  /** The rocks that stand on it: their place, size and height */
  rocks: [x: number, y: number, width: number, height: number][];
  /** Whether violet light falls on it */
  isViolet?: boolean;
}

/** The four rocks around it, where the players fight the copies of the boss */
export const SKERRIES: Skerry[] = [
  { up: -21, outline: [[-21421, 15312], [-21214, 15377], [-20709, 15942], [-20742, 16290], [-21054, 16634], [-21277, 16698], [-21473, 16628], [-21676, 16245], [-21634, 15553]], rocks: [] },
  {
    up: 125, isViolet: true, outline: [[-18163, 15359], [-17794, 15100], [-17338, 15300], [-17240, 15900], [-17338, 16250], [-17531, 16465], [-17794, 16644], [-18156, 16608], [-18479, 16204], [-18549, 15709], [-18478, 15547]],
    rocks: [[-17560, 15560, 560, 420], [-17880, 15260, 430, 300], [-17420, 16330, 420, 340], [-17240, 15980, 260, 200]],
  },
  {
    up: 305, outline: [[-17676, 18685], [-17200, 19074], [-17196, 19471], [-17320, 19900], [-17690, 20160], [-18020, 19960], [-18229, 19563], [-18324, 19325], [-18140, 19002]],
    rocks: [[-17740, 19950, 520, 560], [-17330, 19650, 330, 260]],
  },
  {
    up: 425, outline: [[-21224, 18764], [-20812, 18835], [-20808, 19167], [-20693, 19472], [-20898, 19852], [-21146, 19949], [-21420, 20120], [-21900, 20060], [-22230, 19700], [-22220, 19300], [-21985, 19100], [-21744, 18889]],
    rocks: [[-21900, 19700, 620, 460], [-21560, 19980, 440, 330], [-21800, 19080, 360, 240]],
  },
];

const square = (x: number, y: number, half: number): Outline => [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]];

export const ARTSARIIV_PLATE = square(10356, 1457, 1350);
/** Where ivy hangs over the edge of it: place, size in meters and how far it is above the floor */
export const ARTSARIIV_IVY: [x: number, y: number, size: number, up: number][] = [
  [9330, 2880, 2.4, -1.6], [9560, 2950, 2.2, -1.4], [9800, 2920, 1.5, -1.8], [10450, 2980, 1.8, -1.2], [10750, 2940, 1.7, -1.6], [11050, 2960, 2.3, -1.3], [11330, 2990, 2.6, -1.8], [11620, 2900, 2.4, -1.6], [11780, 2700, 2, -2],
  [8900, 2480, 2.2, -1.8], [8840, 2200, 2.8, -1.6], [8860, 1890, 2.7, -1.5], [8800, 1600, 2.4, -1.9], [8850, 1280, 2.5, -1.6], [8890, 980, 2.2, -1.8], [8930, 640, 1.7, -2.2],
  [9420, 0, 1.9, -1.8], [9700, -60, 2.2, -1.6], [10010, -80, 2.4, -1.8], [10420, -110, 2.5, -1.7], [10780, -70, 2.2, -1.5], [11080, 10, 1.6, -2], [11800, 1900, 1.5, -2.2], [11790, 1500, 1.4, -2.4],
];
/** The trees further down */
export const ARTSARIIV_TREES: [x: number, y: number, size: number, up: number][] = [[12300, 700, 1.7, -9], [11950, 3200, 1.5, -4], [8300, 2700, 1.4, -11]];

export const ARKK_PLATE = square(-17928, -16911, 1336);
/** The four towers at its corners */
export const ARKK_TOWERS: [x: number, y: number][] = [[-18928, -17913], [-18928, -15906], [-16924, -15906], [-16924, -17913]];
