/*
 * The arenas of the fractals, after screenshots and videos of the game like those of the raids.
 * The names are those of the encounters in encounters.json.
 */
import { ARKK_TOWERS, ARTSARIIV_IVY, ARTSARIIV_TREES, SKORVALD_PLATE } from "./observatory-platforms.ts";
import { TERRACE } from "./sunqua-terrace.ts";
import { stone, type Theme } from "./theme.ts";

/* Nightmare: rooms of crooked planks somewhere in a bad dream, see nightmare-rooms.ts. This one is a hall with straw and scrap on its floor. */
const MAMA: Theme = {
  platform: { floor: stone(33, 17, 29, { paving: "barn", markings: 0 }), isFlat: true, wall: 0x2a1c12, depth: 26 },
  sky: [0x020506, 0x123a3c, 0x050909],
  clouds: 0x1c5654,
  fog: { color: 0x0d2326, near: 34, far: 170 },
  sun: { color: 0xffe9d2, intensity: 2.2, direction: [0.25, 1, 0.3] },
  ambient: { sky: 0x6f9cae, ground: 0x4e3826, intensity: 1.1 },
  below: { kind: "ground", color: 0x2a2a25, depth: 14 },
  props: [{ kind: "rubble", count: 9, color: 0x33251a, distance: [-1.5, 0.6] }],
  scenery: [
    {
      kind: "palisade", color: 0x4d3d33, timber: 0x6a5d4c, gap: 1.4, height: 23, lean: 0.12,
      windows: { color: 0x8a7f45, places: [[3030, 7089], [4710, 7089]] }, doors: [{ place: [1965, 6425], angle: 335, width: 18, height: 9 }],
    },
    { kind: "growth", color: 0x4b463d, trunks: [[5590, 5560, 0.9]], branches: [[5560, 6560, 1.1], [5640, 6330, 0.8]] },
  ],
  particles: { color: 0xffc27a, size: 0.05, rise: 0.12 },
};

const SIAX: Theme = {
  platform: { floor: stone(33, 15, 33, { paving: "pit", markings: 0 }), isFlat: true, wall: 0x232827, depth: 26 },
  sky: [0x03090a, 0x1c6660, 0x06100f],
  clouds: 0x2f8f86,
  fog: { color: 0x113b3a, near: 30, far: 150 },
  sun: { color: 0xe2f4ee, intensity: 2.2, direction: [0.3, 1, -0.25] },
  ambient: { sky: 0x74b4ae, ground: 0x3a342e, intensity: 1.15 },
  below: { kind: "ground", color: 0x23302f, depth: 14 },
  props: [{ kind: "rubble", count: 12, color: 0x3b403e, distance: [-1.5, 0.8] }],
  scenery: [
    {
      kind: "palisade", color: 0x46382f, timber: 0x5d5245, gap: 1.6, height: 19, lean: 0.03,
      doors: [{ place: [1604, -1790], angle: 90, width: 14.5, height: 7 }, { place: [2770, -3960], angle: 200, width: 11, height: 6 }],
    },
    {
      kind: "growth", color: 0x474a42, trunks: [[1130, -1850, 0.95], [2130, -1590, 1], [600, -2560, 0.8], [3010, -2850, 0.85], [1500, -4270, 0.9], [2330, -4290, 0.75]],
      pods: [[1230, -1540, 2.2], [1985, -1400, 2.4], [1130, -1100, 3.6], [2060, -1040, 3.4]], grass: [[1190, -1700, 0.9], [2020, -1500, 0.9]], flower: { place: [1604, -1640], height: 15 },
    },
  ],
  particles: { color: 0x7affe0, size: 0.05, rise: 0.15 },
};

const ENSOLYSS: Theme = {
  platform: { floor: stone(33, 19, 34, { paving: "heart", markings: 0 }), isFlat: true, wall: 0x2a1a14, depth: 26 },
  sky: [0x060203, 0x4a1a18, 0x0c0506],
  clouds: 0x6a2a22,
  fog: { color: 0x2a1012, near: 34, far: 160 },
  sun: { color: 0xffe6d0, intensity: 2.3, direction: [0.3, 1, 0.3] },
  ambient: { sky: 0xae8a88, ground: 0x46281e, intensity: 1.1 },
  below: { kind: "ground", color: 0x231f1d, depth: 14 },
  props: [],
  scenery: [
    { kind: "palisade", color: 0x44352c, timber: 0x5f5140, gap: 4.6, height: 24, lean: 0.02 },
    {
      kind: "growth", color: 0x45433d, trunks: [[585, 2165, 1.15], [1500, 2665, 0.95], [2330, 2410, 1.15], [2490, 710, 1.1], [1800, 280, 0.95], [600, 750, 1.2]],
      branches: [[1230, 2610, 1.15], [2690, 1790, 1.1], [860, 440, 1], [2150, 420, 0.8]], grass: [[1840, 2630, 1.1], [2090, 2560, 0.9], [2760, 1230, 1.1], [370, 1500, 1.1], [420, 1160, 0.9], [1360, 270, 1]],
      pods: [[1960, 2650, 1.1], [2740, 1010, 0.8], [390, 1330, 1], [1230, 300, 0.7]],
    },
  ],
  particles: { color: 0xff5a3a, size: 0.06, rise: 0.4 },
};

/* Shattered Observatory: platforms that hang somewhere in the Mists, see observatory-platforms.ts. The first one is a rock in a burning sky. */
const SKORVALD: Theme = {
  platform: { floor: stone(46, 14, 24, { paving: "bronze", markings: 0, middle: [SKORVALD_PLATE.x, SKORVALD_PLATE.y] }), isFlat: true, wall: 0x2c363c, depth: 230, hanging: { color: 0x7f7d79, depth: 0.55 } },
  sky: [0x3a1620, 0xd8702c, 0x7a2a18],
  clouds: 0xffb45a,
  cloudiness: 0.62,
  filaments: 0xffd9a8,
  fog: { color: 0x8a3c22, near: 90, far: 400 },
  sun: { color: 0xffe8c8, intensity: 2.8, direction: [0.5, 1, 0.35] },
  ambient: { sky: 0xd0a49a, ground: 0x5a3a2c, intensity: 1.1 },
  below: { kind: "clouds", color: 0xa85a2a, depth: 2100 },
  props: [{ kind: "floatingRocks", count: 26, color: 0x7d7a76 }],
  scenery: [
    { kind: "crags", color: 0x858380, moss: 0x59631f, count: 9, gap: [16, 70], height: [14, 60], size: [14, 30], ruins: { kind: "tower", color: 0x5c564e, glow: 0x2a1410, share: 0.75 } },
    { kind: "crags", color: 0x6e3a26, count: 13, gap: [14, 80], height: [6, 50], size: [5, 14] },
    { kind: "crags", color: 0x2e393f, count: 5, gap: [80, 130], height: [30, 80], size: [30, 55] },
  ],
  particles: { color: 0xffb060, size: 0.06, rise: 0.35 },
};

const ARTSARIIV: Theme = {
  platform: { floor: stone(36, 16, 18, { paving: "cosmos", markings: 0 }), isFlat: true, wall: 0x584d3d, depth: 130, hanging: { color: 0x7e7b78, depth: 0.42 } },
  sky: [0x0c0418, 0x3c1244, 0x14051e],
  clouds: 0x5a1c5c,
  cloudiness: 0.45,
  hasStars: true,
  fog: { color: 0x240c30, near: 60, far: 300 },
  sun: { color: 0xf4ecff, intensity: 2.9, direction: [0.45, 1, 0.3] },
  ambient: { sky: 0xb49cd8, ground: 0x3c2438, intensity: 1.15 },
  below: { kind: "void", color: 0x2c0f38, depth: 1900 },
  props: [{ kind: "floatingRocks", count: 40, color: 0xa39dab }],
  scenery: [
    { kind: "crags", color: 0xaaa3b0, moss: 0x5c6a3a, count: 7, gap: [9, 34], height: [-6, 20], size: [7, 17] },
    { kind: "crags", color: 0x8a8494, count: 7, gap: [30, 80], height: [-14, 34], size: [8, 16], ruins: { kind: "station", color: 0x4a4a4c, glow: 0x3fd8c0, share: 1 } },
    { kind: "comets", color: 0xc8b8ff, count: 12, gap: [20, 90], length: 9 },
    { kind: "plantings", plants: [{ kind: "bush", color: 0x3f5f2a, places: ARTSARIIV_IVY }, { kind: "tree", color: 0x4a6330, places: ARTSARIIV_TREES }] },
  ],
  particles: { color: 0xe4d8ff, size: 0.06, rise: 0.2 },
};

const ARKK: Theme = {
  platform: { floor: stone(28, 9, 20, { paving: "crosses", markings: 0 }), isFlat: true, wall: 0x3d342b, depth: 150, rim: { width: 26, height: 9, color: 0x4c4238 } },
  sky: [0x140726, 0x4a1c58, 0x1a0a30],
  clouds: 0x7a3a86,
  cloudiness: 0.4,
  hasStars: true,
  filaments: 0xb8451c,
  fog: { color: 0x2c1040, near: 90, far: 420 },
  sun: { color: 0xf0f4ff, intensity: 2.9, direction: [0.7, 0.9, 0.15] },
  ambient: { sky: 0xa89cdc, ground: 0x243c38, intensity: 1.15 },
  below: { kind: "void", color: 0x34124a, depth: 2000 },
  props: [{ kind: "floatingRocks", count: 26, color: 0x2a2430 }],
  scenery: [
    { kind: "beacons", color: 0x6b4766, light: 0xd8f4ff, places: ARKK_TOWERS },
    { kind: "singularity", color: 0xcfeeff, sphere: 0x6a2f86, crystal: 0x4a55c8, shards: 0x16131c, direction: 0.5, gap: 110, height: 22, radius: 40 },
    { kind: "crags", color: 0x2e2a36, count: 8, gap: [26, 80], height: [-16, 30], size: [9, 20], ruins: { kind: "station", color: 0x4c4a48, glow: 0x3fe0c8, share: 0.8 } },
  ],
  particles: { color: 0x9ff0e4, size: 0.06, rise: 0.25 },
};

/* The top of a mountain in Cantha, at night and in the rain, see sunqua-terrace.ts */
const SUNQUA_PEAK: Theme = {
  platform: { floor: stone(46, 18, 31, { paving: "summit", markings: 0, middle: [TERRACE.x, TERRACE.y] }), isFlat: true, wall: 0x4a2f27, depth: 95 },
  sky: [0x060a14, 0x2b3c50, 0x0b1118],
  clouds: 0x45586c,
  cloudiness: 0.75,
  far: [{ color: 0x141d28, height: 0.3 }, { color: 0x1f2b3a, height: 0.42 }],
  fog: { color: 0x1c2835, near: 40, far: 210 },
  sun: { color: 0xeaf0ff, intensity: 2.5, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x93a9c4, ground: 0x3f422e, intensity: 1.2 },
  below: { kind: "ground", color: 0x2f3d24, depth: 90, patches: { color: 0x4a5148, amount: 0.35, size: 7 } },
  props: [
    { kind: "trees", count: 12, color: 0xb87486, distance: [12, 28] },
    { kind: "rocks", count: 40, color: 0x6a6e70, distance: [2, 16] },
    { kind: "ferns", count: 60, color: 0x3f6a34, distance: [2, 12] },
  ],
  scenery: [
    { kind: "shrine", wall: 0x9c9282, stone: 0x64737a, moss: 0x46582f, rock: 0x6b3d2e, lava: 0xff5a14, water: 0x5a6a80 },
    {
      kind: "plantings",
      plants: [
        { kind: "tree", color: 0xc07a92, bark: 0x6a5c52, places: [[4957, 2050, 1.7, -1], [5480, 330, 1.5, -2], [5720, 180, 1.2, -2.2], [8867, 3500, 1.6, -1], [8480, 2560, 1.3, -2], [7750, 3700, 1.4, -2], [5150, 2980, 1.7, -2]] },
        { kind: "bamboo", color: 0x5f8a34, bark: 0x7d8a3a, places: [[6038, 2878, 1, -2], [5716, 2510, 1, -2], [5400, 1780, 0.8, -2], [5250, 720, 1, -2], [6600, -110, 0.8, -2.2], [7160, -100, 0.8, -2.2], [8060, 2450, 1, -2], [8650, 3100, 1.1, -2], [8480, 480, 0.9, -2]] },
        { kind: "bush", color: 0x3f6a2a, places: [[6000, 2620, 1.6, -1], [6240, 2740, 1.3, -0.8], [7464, 2832, 2.1, -1], [7786, 2650, 1.9, -1], [8060, 2360, 1.2, -1.2], [8800, -150, 2.6, -1.6], [7590, 3380, 1.5, -0.4]] },
      ],
    },
    { kind: "cliffs", color: 0x74787b, moss: 0x3c5630, growth: 0.35, gap: 30, height: 30, peaks: 0.7, open: [[0.7, 0.8]] },
  ],
  particles: { color: 0xffb4c8, size: 0.06, rise: -0.6 },
};

/* The sea of jade below a dark forest, see jade-sea.ts */
const SILENT_SURF: Theme = {
  platform: { floor: stone(130, 55, 25, { paving: "jade", markings: 0 }), isFlat: true, wall: 0x1c7038, depth: 420 },
  sky: [0x0a0614, 0x3a2350, 0x120a20],
  clouds: 0x4c3468,
  fog: { color: 0x24183a, near: 50, far: 240 },
  sun: { color: 0xeaf4ff, intensity: 2.4, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x9a94c4, ground: 0x2c5a3a, intensity: 1.15 },
  below: { kind: "ground", color: 0x1d6a2c, depth: 660, patches: { color: 0x2f2a36, amount: 0.22, size: 14 } },
  props: [
    { kind: "corals", count: 34, color: 0x9a2f3a, distance: [4, 40] },
    { kind: "rocks", count: 60, color: 0x1f7a45, distance: [3, 34] },
    { kind: "crystals", count: 16, color: 0x2a8f9a, distance: [6, 34] },
  ],
  scenery: [
    { kind: "koi", depth: 9.5 },
    { kind: "crags", color: 0x643829, count: 13, gap: [20, 60], height: [-13, -4], size: [12, 26] },
    { kind: "roots", color: 0x453d4b, count: 22, gap: [9, 50], height: [10, 34] },
    { kind: "trunks", color: 0x33264a, glow: 0xb05aff, count: 26, gap: [44, 95], height: 60, isClear: true },
  ],
  particles: { color: 0xc88aff, size: 0.07, rise: 0.25 },
};

/* The court in front of the wizard's tower, see wizards-tower.ts */
const LONELY_TOWER: Theme = {
  platform: { floor: stone(22, 18, 34, { paving: "courtyard", markings: 0 }), isFlat: true, wall: 0x8f8d82, depth: 24 },
  sky: [0x2a4a6c, 0x9fb4c4, 0x5a6c78],
  clouds: 0xc4d0d6,
  cloudiness: 0.55,
  fog: { color: 0x7a90a0, near: 70, far: 300 },
  sun: { color: 0xfff0dc, intensity: 2.7, direction: [0.45, 1, 0.3] },
  ambient: { sky: 0xb0c6da, ground: 0x59463c, intensity: 1.1 },
  below: { kind: "ground", color: 0x43372f, depth: 10, patches: { color: 0x54473d, amount: 0.35, size: 9 } },
  props: [],
  scenery: [
    {
      kind: "forecourt", marble: 0xb3b2ac, gold: 0xb08430, gem: 0x2a8fd0, flesh: 0x0f0c0e, glass: 0x2fc8b8, barrier: 0x8f5ad0, cypress: 0x1f3a1c,
      cypresses: [[3560, 2880, 1.1], [3480, 2560, 0.9], [3240, 2140, 1], [2230, 860, 0.9], [1830, 640, 1.1], [1500, 560, 0.9], [-1180, 3200, 0.9]],
    },
    { kind: "plantings", plants: [{ kind: "tree", color: 0x5c3216, bark: 0x3a2a20, places: [[1050, 560, 1.7], [620, 940, 1.5], [180, 1360, 1.8], [-330, 1880, 1.5], [-820, 2380, 1.7], [3620, 3260, 1.6], [3500, 1900, 1.4]] }] },
  ],
  particles: { color: 0xff4a3a, size: 0.06, rise: 0.4 },
};

/* Cerus and Deimos wait inside of the tower, in a hall of marble and gold */
const WIZARDS_HALL: Theme = {
  platform: { floor: stone(24, 18, 32, { paving: "salon", markings: 0 }), isFlat: true, wall: 0x7d7f74, depth: 26 },
  sky: [0x1c1830, 0x7a5478, 0x2c2836],
  clouds: 0xa06c8c,
  cloudiness: 0.7,
  fog: { color: 0x4a3e54, near: 60, far: 240 },
  sun: { color: 0xffe0b0, intensity: 2, direction: [0.5, 1, 0.35] },
  ambient: { sky: 0xa0a8b4, ground: 0x4a3e2e, intensity: 1.1 },
  below: { kind: "ground", color: 0x2a241f, depth: 60 },
  props: [],
  scenery: [{ kind: "salon", marble: 0xb0b0ab, gold: 0xb08430, cloth: 0x7c1420, gem: 0x2a7cc0, flesh: 0x120d0e }],
  particles: { color: 0xff4a3a, size: 0.05, rise: 0.3 },
};

/* Kinfall: a cave of ice with shrines in its walls, see kinfall-hall.ts */
const FROZEN_HALL: Theme = {
  platform: {
    floor: stone(30, 6, 30, { paving: "frozenCave", markings: 0, dirt: 0.3 }),
    isFlat: true, wall: 0x4c4a4a, depth: 40,
  },
  sky: [0x050b1c, 0x2f5684, 0x0c1a30],
  clouds: 0x4f7cb0,
  fog: { color: 0x25466c, near: 30, far: 150 },
  sun: { color: 0xd8eaff, intensity: 2.4, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x7ca8e4, ground: 0x34507c, intensity: 1.2 },
  below: { kind: "ground", color: 0x4a4846, depth: 9, patches: { color: 0x9db0c4, amount: 0.12, size: 6 } },
  props: [],
  /* open for the three shrines and the passage in the north, with more rock behind the shrines */
  scenery: [
    { kind: "cliffs", color: 0x5e5c60, moss: 0xa9bccd, growth: 0.4, gap: 3, height: 44, open: [[-0.01, 0.01], [0.49, 0.51], [0.625, 0.645], [0.715, 0.785]] },
    { kind: "cliffs", color: 0x4c4e5a, moss: 0x94aac0, growth: 0.4, gap: 23, height: 58, open: [[0.7, 0.8]] },
  ],
  particles: { color: 0xe4f2ff, size: 0.06, rise: -0.5 },
};

/* A golden disc in the middle of the night sky */
const SOLITARY_THRONE: Theme = {
  platform: { floor: stone(42, 16, 66, { paving: "throne", markings: 0 }), isFlat: true, wall: 0x9a8454, depth: 95, rim: { width: 14, height: 4, color: 0xb98f3c } },
  sky: [0x02040f, 0x1c2c78, 0x050c30],
  clouds: 0x3848a0,
  cloudiness: 0.45,
  hasStars: true,
  fog: { color: 0x101c54, near: 70, far: 320 },
  sun: { color: 0xfff4de, intensity: 2.7, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x9ab0f0, ground: 0x54421c, intensity: 1.15 },
  below: { kind: "void", color: 0x10328c, depth: 2300 },
  props: [],
  scenery: [
    { kind: "orrery", planet: 0x1f6fb0, gold: 0xa67c30, marble: 0xbdb7aa, wood: 0x3a261a, light: 0x8fdcff },
    { kind: "comets", color: 0x9fd0ff, count: 18, gap: [15, 90], length: 10 },
  ],
  particles: { color: 0xbfe0ff, size: 0.06, rise: 0.2 },
};

export const FRACTAL_THEMES = {
  MAMA,
  Siax: SIAX,
  Ensolyss: ENSOLYSS,
  Skorvald: SKORVALD,
  Artsariiv: ARTSARIIV,
  Arkk: ARKK,
  AiKeeperOfThePeak: SUNQUA_PEAK,
  Kanaxai: SILENT_SURF,
  Eparch: LONELY_TOWER,
  CerusAndDeimos: WIZARDS_HALL,
  WhisperingShadow: FROZEN_HALL,
  EternalTyrant: SOLITARY_THRONE,
} satisfies Record<string, Theme>;
