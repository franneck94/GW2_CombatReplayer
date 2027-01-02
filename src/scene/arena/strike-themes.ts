/*
 * The arenas of the strike missions, after screenshots of the game like those of the raids.
 * The names are those of the encounters in encounters.json.
 */
import { METERS } from "../space.ts";
import { GLADE_BOULDERS, GLADE_PLANTS, GLADE_TRUNKS, gladeShadeAt, innerSwirlAt, POND, swirlAt } from "./guardians-glade.ts";
import { HIDEOUT_GRASS, HIDEOUT_SCAFFOLDS, HIDEOUT_THINGS, HIDEOUT_WALL } from "./hideout-cave.ts";
import { COURT_BRIDGES, COURT_PLANTS, COURT_WRECKS } from "./lions-court.ts";
import { GLADE_LAND } from "./lands/glade.ts";
import { LAIR_LAND } from "./lands/lair.ts";
import { PASS_LAND } from "./lands/pass.ts";
import { WAR_LAND } from "./lands/war.ts";
import { iceAt, ledgeAt, PASS_HORNS, passAt } from "./shiverpeaks-pass.ts";
import { LAIR_BAND, LAIR_ICE, LAIR_TREES, lairAt } from "./snowmen-lair.ts";
import { stone, type Theme } from "./theme.ts";
import { FRONT_BRIDGE, FRONT_CHAINS, FRONT_HORNS, FRONT_TREES, roadAt } from "./war-front.ts";
import { CAVE_ICE, CAVE_LIGHTS, CAVE_WALL } from "./whisper-cave.ts";

/* Icebrood Saga: one hall with a ring of stone in its floor, for three of the fights. Haze lies in all of them, in its own color. */
const hallFloor = (paving: "boneCave" | "snowCave" | "iceCave") => ({ floor: stone(30, 14, 36, { paving, markings: 0, dirt: 0.6 }), isFlat: true, wall: 0x2e2d2b, depth: 30 });

/** The kodans: gray and pale, with snow on the cobbles */
const KODAN_HALL: Theme = {
  platform: hallFloor("snowCave"),
  sky: [0x0a1226, 0x25344a, 0x14181a],
  clouds: 0x31425a,
  cloudiness: 0.15,
  hasStars: true,
  fog: { color: 0x454b49, near: 22, far: 180 },
  sun: { color: 0xdfe8ea, intensity: 1.7, direction: [0.22, 1, 0.18] },
  ambient: { sky: 0x93a3a6, ground: 0x4a443c, intensity: 0.95 },
  glimmer: 0.16,
  below: { kind: "ground", color: 0x1c1e1e, depth: 14 },
  props: [],
  scenery: [{ kind: "raven-hall", dressing: "timber", color: 0x6b6a62 }],
  particles: { color: 0xd8e2e6, size: 0.04, rise: -0.15 },
};

/** Fraenir: ice everywhere, and a pool that is frozen */
const FROZEN_HALL: Theme = {
  ...KODAN_HALL,
  platform: hallFloor("iceCave"),
  fog: { color: 0x414e56, near: 20, far: 170 },
  sun: { color: 0xcfe2ee, intensity: 1.75, direction: [0.22, 1, 0.18] },
  ambient: { sky: 0x86a4b4, ground: 0x3e4a50, intensity: 1 },
  scenery: [{ kind: "raven-hall", dressing: "ice", color: 0x858680 }],
  particles: { color: 0xffffff, size: 0.05, rise: -0.35 },
};

/** The Boneskinner: dark green haze between roots, and warm light at the torches */
const BONESKINNER: Theme = {
  ...KODAN_HALL,
  platform: hallFloor("boneCave"),
  sky: [0x060d16, 0x1a2620, 0x0c0f0a],
  fog: { color: 0x20281f, near: 20, far: 165 },
  sun: { color: 0xe8d6a8, intensity: 1.6, direction: [0.22, 1, 0.18] },
  ambient: { sky: 0x7f8c74, ground: 0x46381e, intensity: 0.9 },
  glimmer: 0.12,
  below: { kind: "ground", color: 0x14160f, depth: 14 },
  scenery: [{ kind: "raven-hall", dressing: "roots", color: 0x737462 }],
  particles: { color: 0xffc860, size: 0.05, rise: 0.25 },
};

/** The Icebrood Construct: a frozen lake in a snowstorm at night, between cliffs under snow */
const SHIVERPEAKS_PASS: Theme = {
  platform: { floor: stone(238, 12, 40, { paving: "ground", stone: 150, markings: 0, dirt: 0.4, layers: [
    { colors: ["#7d84a0", "#aeb3cc"], amount: 1, size: 6, soft: 0.6, strength: 0.95, grain: 0.9, height: 190 },
    { colors: ["#3f4150", "#6c6c7c"], amount: ledgeAt, size: 5, soft: 0.3, strength: 0.9, grain: 0.5, height: 130 },
    { colors: ["#2a3450", "#525f80"], amount: iceAt, size: 7, soft: 0.35, strength: 0.96, grain: 2.2, height: 110 },
    { colors: ["#6c7ea0", "#98a6c2"], amount: (x, y) => iceAt(x, y) * 0.34, size: 3.2, soft: 0.8, strength: 0.5, grain: 0.4 },
  ] }), isFlat: true, wall: 0x3c3f4c, depth: 1500 },
  sky: [0x0b1024, 0x2c3560, 0x1a2038],
  clouds: 0x3c4674,
  cloudiness: 0.6,
  fog: { color: 0x2f3860, near: 55, far: 300 },
  sun: { color: 0xc8ccff, intensity: 2, direction: [-0.4, 1, 0.35] },
  ambient: { sky: 0x8c96d8, ground: 0x3c4060, intensity: 1.15 },
  glimmer: 0.2,
  below: { kind: "ground", color: 0x6a708c, depth: 2300 },
  props: [],
  scenery: [
    {
      kind: "highland", land: PASS_LAND, rock: [0x3a3a44, 0x64626e], ground: [0x8a90ac, 0xb4b8d0], ledge: 4, blocks: { count: 0.7, size: 7 }, cover: { color: 0xa8aeca, amount: 0.56, size: 9 },
      zones: [{ at: [1800, 1050], reach: 900, rock: [0x4e4448, 0x7a666a] }],
    },
    { kind: "stockade", planks: 0x3a302c, timber: 0x40342e, iron: 0x2c2c34, rope: 0x4a3c34, walls: [], towers: [], bridges: [], decks: [
      { from: [...passAt([-2900, -2500]), -70], to: [...passAt([-2000, -1720]), -70], width: 190 },
      { from: [...passAt([-1850, 1250]), 290], to: [...passAt([-1450, 1250]), 290], width: 330, isOpen: true },
    ] },
    { kind: "plantings", plants: [{ kind: "conifer", color: 0x343c46, bark: 0x2e2a2e, places: ([[1445, 83, 1.9], [-1470, 636, 1.9], [-2050, -1500, 1.1], [-2350, -1900, 1.2], [1500, -700, 1.3], [500, 1750, 1.5], [-500, 1800, 1.3], [1700, 1500, 1.4]] as const).map(([east, south, size]) => [...passAt([east, south]), size]) }] },
    { kind: "icefalls", color: 0x7f88b0, glow: 0x202c5c, horns: PASS_HORNS },
  ],
  particles: { color: 0xffffff, size: 0.16, rise: -1.6 },
};

/** The Whisper of Jormag: light falls through the ice into a dark cave. */
const WHISPER_CAVE: Theme = {
  platform: { floor: stone(28, 10, 30, { paving: "ground", stone: 170, markings: 0, dirt: 0.8, layers: [
    { colors: ["#3c3a36", "#7a7468"], amount: 0.7, size: 7, soft: 0.8, strength: 0.75, grain: 0.7, height: 140 },
    { colors: ["#5c4a34", "#8a7350"], amount: 0.3, size: 8, soft: 0.8, strength: 0.5, grain: 0.5 },
    { colors: ["#6f9aa4", "#bfe0e4"], amount: (x, y) => 0.12 + Math.max(0, Math.hypot(x, y) / 27.5 - 0.86) * 5, size: 3, soft: 0.5, strength: 0.8, grain: 0.4, height: 175 },
  ] }), isFlat: true, wall: 0x4c4f4e, depth: 836 },
  sky: [0x7fe4ea, 0x3aa0b4, 0x0c3444],
  clouds: 0xbff6f8,
  cloudiness: 0.7,
  fog: { color: 0x186c84, near: 26, far: 170 },
  sun: { color: 0xc8fbff, intensity: 2.1, direction: [-0.55, 1, -0.4] },
  ambient: { sky: 0x58c0d4, ground: 0x15414e, intensity: 1.2 },
  glimmer: 0.2,
  below: { kind: "water", color: 0x0c4454, depth: 850 },
  props: [],
  scenery: [
    { kind: "hollow", color: 0x5c7880, moss: 0x9cc8d0, growth: 0.34, foot: CAVE_WALL, lean: -9, bulge: 5, size: 13 },
    { ...CAVE_ICE, color: 0x3a8296, glow: 0x0c3f52 },
    { kind: "soul-streams", color: 0x4cc4dc, isClear: true, streams: CAVE_LIGHTS },
  ],
  particles: { color: 0xc8ffff, size: 0.05, rise: -0.12 },
};

/** Where each player is alone with the voice of the dragon. Nobody recorded it here, so only the discs are after the game. */
export const WHISPER_ALONE: Theme = {
  ...WHISPER_CAVE,
  platform: { floor: stone(196, 18, 24, { paving: "ground", stone: 130, markings: 0, dirt: 0.7, layers: [{ colors: ["#1e4654", "#5c9cac"], amount: 0.4, size: 5, soft: 0.6, strength: 0.8, grain: 0.6 }] }), isFlat: true, wall: 0x2c4650, depth: 244 },
  sky: [0x020a10, 0x0b2c38, 0x02080c],
  clouds: 0x0f3844,
  fog: { color: 0x08222c, near: 40, far: 200 },
  sun: { color: 0xa8eef8, intensity: 1.8, direction: [0.2, 1, 0.3] },
  below: { kind: "void", color: 0x0a2c38, depth: 900 },
  scenery: [],
};

/** Freezie: the lair of the snowmen, a deep cave of blue ice. Snow falls into it from above. */
const SNOWMEN_LAIR: Theme = {
  platform: { floor: stone(200, 12, 44, { paving: "ground", stone: 150, markings: 0, dirt: 0.3, layers: [
    { colors: ["#5f7c84", "#8ba6aa"], amount: 1, size: 5, soft: 0.6, strength: 0.9, grain: 1.2, height: 140 },
    { colors: ["#a9c0cc", "#e4f0f6"], amount: (x, y) => 0.3 + Math.max(0, Math.hypot(x, y) / 26.4 - 0.8) * 4, size: 4, soft: 0.5, strength: 0.85, grain: 0.7, height: 180 },
    { colors: ["#4a6a86", "#6c92b4"], amount: 0.22, size: 6, soft: 0.6, strength: 0.6, grain: 1.6 },
  ] }), isFlat: true, wall: 0x6c8cb0, depth: 400 },
  sky: [0x5c8cd8, 0xa6c8f2, 0x6c94cc],
  clouds: 0xdceafa,
  cloudiness: 0.6,
  fog: { color: 0x7fa6de, near: 30, far: 210 },
  sun: { color: 0xeaf4ff, intensity: 2.1, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x9ec2f6, ground: 0x5c7cac, intensity: 1.15 },
  below: { kind: "ground", color: 0x86a6cc, depth: 420 },
  props: [],
  scenery: [
    { kind: "highland", land: LAIR_LAND, rock: [0x4c78ac, 0x98c0e6], ground: [0x7c9cc0, 0xa8c4de], ledge: 5, blocks: { count: 1, size: 7 }, cover: { color: 0xb8d0e6, amount: 0.3, size: 8 }, bottom: -300 },
    { ...LAIR_ICE, color: 0x7cb0dc, glow: 0x1c3c68 },
    { kind: "icefalls", color: 0x2f7c70, glow: 0x0c3430, heaps: LAIR_BAND },
    { kind: "stockade", planks: 0x5e4636, timber: 0x4a382c, iron: 0x3c4048, rope: 0x5a4a3c, walls: [{ line: ([[480, 1800], [830, 1760], [1160, 1620]] satisfies [number, number][]).map(lairAt), top: 1180, stakes: 1290 }], towers: [], decks: [], bridges: [] },
    { kind: "plantings", plants: [{ kind: "conifer", color: 0x34483e, bark: 0x3a3230, places: LAIR_TREES.map(([east, south, size, up]) => [...lairAt([east, south]), size, up * METERS]) }] },
  ],
  particles: { color: 0xffffff, size: 0.07, rise: -0.9 },
};

/** Varinia Stormsounder: bare earth in the yellow smoke of a battle, between sandstone and a frozen sea */
const WAR_FRONT: Theme = {
  platform: { floor: stone(34, 14, 36, { paving: "ground", stone: 140, markings: 0, dirt: 0.8, layers: [
    { colors: ["#4c4234", "#7a6c56"], amount: 1, size: 6, soft: 0.7, strength: 0.9, grain: 1.1, height: 140 },
    { colors: ["#8c8270", "#b0a68e"], amount: 0.4, size: 6, soft: 0.35, strength: 0.75, grain: 0.8, height: 165 },
    { colors: ["#2a241e", "#443a2e"], amount: 0.14, size: 5, soft: 0.4, strength: 0.75, grain: 1 },
    { colors: ["#46521e", "#6c782e"], amount: 0.16, size: 4, soft: 0.3, strength: 0.85, grain: 1.4, height: 190 },
    { colors: ["#54422e", "#7c6446"], amount: roadAt, size: 3, soft: 0.5, strength: 0.85, grain: 1.2, height: 95 },
  ] }), wall: 0x5a4c3a, depth: 640 },
  sky: [0x4c78bc, 0xb6c0a4, 0x8a8c68],
  clouds: 0xc2c284,
  cloudiness: 0.55,
  fog: { color: 0xa6ac82, near: 80, far: 470 },
  sun: { color: 0xffeec4, intensity: 2.5, direction: [-0.5, 1, 0.45] },
  ambient: { sky: 0xb8c4cc, ground: 0x645a40, intensity: 1 },
  below: { kind: "ground", color: 0xb8c4cc, depth: 690 },
  props: [],
  scenery: [
    {
      kind: "highland", land: WAR_LAND, rock: [0x8e6040, 0xcc986c], ground: [0x706248, 0x968a6e], ledge: 5, blocks: { count: 0.8, size: 9 }, cover: { color: 0x606a34, amount: 0.05, size: 8 }, bottom: -700,
      zones: [
        ...([[-5800, -7800, 5600], [-1800, -6400, 4000], [2500, -6500, 4100], [600, -10500, 6000]] as const).map(([east, south, reach]) => ({ at: [east, south] as [number, number], reach, rock: [0x9aa8b4, 0xd4dee6] as [number, number], ground: [0xc4d0da, 0xeaf0f4] as [number, number] })),
        { at: [600, -1700], reach: 1500, rock: [0x5e4e38, 0x92805e] }, { at: [2600, -2000], reach: 1300, rock: [0x5e4e38, 0x92805e] },
      ],
    },
    { ...FRONT_BRIDGE, wood: 0x5a4438, metal: 0x7a6238, fire: 0xff8a30, smoke: 0x5e5c3c },
    { kind: "chains", color: 0x6e6a4c, lines: FRONT_CHAINS },
    { kind: "icefalls", color: 0x2f6c88, glow: 0x0a2434, horns: FRONT_HORNS },
    { kind: "plantings", plants: [{ kind: "conifer", color: 0x2c3c22, bark: 0x5a3a26, places: FRONT_TREES }] },
  ],
  particles: { color: 0xe0dcb4, size: 0.05, rise: 0.2 },
};

/* End of Dragons: a closed cave full of pirates, with red lamps below its ceiling */
const AETHERBLADE_HIDEOUT: Theme = {
  platform: { floor: stone(30, 34, 21, { paving: "ground", stone: 110, markings: 0, dirt: 0.6, layers: [
    { colors: ["#3a2815", "#6a4a26"], amount: 0.9, size: 7, soft: 0.8, strength: 0.75, grain: 0.8 },
    { colors: ["#5c5140", "#8a7a60"], amount: 0.3, size: 3.2, soft: 0.25, strength: 0.7, grain: 0.3, height: 185 },
    { colors: ["#262b12", "#4e5524"], amount: (x, y) => Math.max(0, Math.hypot(x - 1, y) / 24 - 0.8) * 1.6, size: 4, soft: 0.5, strength: 0.8, grain: 0.25, height: 170 },
  ] }), isFlat: true, wall: 0x2c241a, depth: 40 },
  sky: [0x05080a, 0x0c1416, 0x07090a],
  clouds: 0x10191b,
  cloudiness: 0.2,
  fog: { color: 0x10181a, near: 34, far: 150 },
  sun: { color: 0xffc890, intensity: 2.2, direction: [0.3, 1, 0.22] },
  ambient: { sky: 0x7d98a4, ground: 0x6a4524, intensity: 1.2 },
  glimmer: 0.16,
  below: { kind: "ground", color: 0x1e1a12, depth: 6 },
  props: [],
  scenery: [
    { kind: "hollow", color: 0x3c464a, moss: 0x3a3f1c, growth: 0.08, foot: HIDEOUT_WALL, lean: -3.5, bulge: 3.6, size: 12, vines: { color: 0x4a5424, count: 16 } },
    { ...HIDEOUT_THINGS, wood: 0x54361f, metal: 0x4a3426, light: 0xff2418, rock: 0x2e3436 },
    { kind: "stockade", planks: 0x5a2c1a, timber: 0x6a3018, iron: 0x3a2c22, rope: 0x4a3c2a, walls: [], bridges: [], ...HIDEOUT_SCAFFOLDS },
    { kind: "plantings", plants: [{ kind: "grass", color: 0x54602a, places: HIDEOUT_GRASS }] },
  ],
  particles: { color: 0xff9a60, size: 0.04, rise: 0.1 },
};

/* A junkyard below the trees of the Echovald, in dark green light. Its walls are built by its plan. */
const XUNLAI_JADE_JUNKYARD: Theme = {
  platform: { floor: stone(96, 18, 16, { paving: "ground", stone: 120, markings: 0, dirt: 0.5, layers: [{ colors: ["#33423c", "#5f766c"], amount: 0.6, size: 9, soft: 0.9, strength: 0.7, grain: 0.3, height: 180 }, { colors: ["#1f4420", "#4a7030"], amount: 0.36, size: 9, soft: 0.9, strength: 0.7, grain: 0.25 }] }), wall: 0x18241f, depth: 60 },
  sky: [0x05140c, 0x1f6444, 0x06140c],
  clouds: 0x2c8460,
  fog: { color: 0x0c3c28, near: 34, far: 185 },
  sun: { color: 0x9cf0c0, intensity: 2.3, direction: [0.3, 1, 0.4] },
  ambient: { sky: 0x58b88c, ground: 0x24381c, intensity: 1.25 },
  below: { kind: "ground", color: 0x1a2c22, depth: 8 },
  props: [
    { kind: "ferns", count: 150, color: 0x2f6a34, distance: [-60, 3] },
    { kind: "trees", count: 26, color: 0x1d4a30, distance: [22, 60] },
    { kind: "rocks", count: 40, color: 0x2c3b36, distance: [-60, 2] },
  ],
  scenery: [{ kind: "trunks", color: 0x3b524c, glow: 0x18a07a, count: 44, gap: [22, 70], height: 46, isClear: true }],
  particles: { color: 0x5affc0, size: 0.06, rise: 0.2 },
};

/* The roofs of a city at night. What stands around them is built by their plan. */
const KAINENG_OVERLOOK: Theme = {
  platform: { floor: stone(210, 30, 30, { paving: "porcelain", markings: 0, dirt: 0.4 }), isFlat: true, wall: 0x2e3f4a, depth: 170 },
  sky: [0x0a1034, 0x2a3c80, 0x0c1430],
  clouds: 0x3c4c90,
  fog: { color: 0x1d2c60, near: 50, far: 280 },
  sun: { color: 0xccd8ff, intensity: 2.3, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x7c94e0, ground: 0x2c3c50, intensity: 1.25 },
  below: { kind: "clouds", color: 0x1f3064, depth: 1500 },
  props: [],
  particles: { color: 0x8affd8, size: 0.05, rise: 0.15 },
};

/* A tower that stands alone in the void of the dragons. The columns and the roof that the map has on it are gone in the fight. */
const HARVEST_TEMPLE: Theme = {
  platform: { floor: stone(218, 10, 38, { paving: "harvest", markings: 0, dirt: 0.5 }), isFlat: true, wall: 0x3a4252, depth: 150, rim: { width: 46, height: 12, color: 0x596274 } },
  sky: [0x140a34, 0x2a3aa4, 0x0a1238],
  clouds: 0x8a4ae0,
  cloudiness: 0.72,
  hasStars: true,
  fog: { color: 0x1a2458, near: 60, far: 320 },
  sun: { color: 0xd4e0ff, intensity: 2.2, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x98a4e4, ground: 0x2c2f56, intensity: 1.15 },
  below: { kind: "void", color: 0x1c2458, depth: 5000 },
  props: [{ kind: "floatingRocks", count: 30, color: 0x14151f, distance: [16, 80] }],
  scenery: [
    { kind: "roof-tower", stone: 0x5c5a5c, wood: 0x3c2c2a, roof: 0x2b3038, ridge: 0x7c7c80, light: 0xffc27a, top: 11, bottom: 125 },
    { kind: "wisps", colors: [0xc8b060, 0xb84a98, 0x4ab0c8, 0x58c060], count: 40, gap: [5, 75], height: [-26, 55] },
  ],
  particles: { color: 0xb48cff, size: 0.07, rise: 0.4 },
};

/* A plaza of the old city in the haze after its fall, between wrecks that still burn */
const OLD_LIONS_COURT: Theme = {
  platform: { floor: stone(26, 18, 28, { paving: "court", markings: 0, dirt: 0.6 }), isFlat: true, wall: 0x40372d, depth: 26 },
  sky: [0x5e4440, 0xac887c, 0x5a453e],
  clouds: 0x8d695f,
  cloudiness: 0.75,
  fog: { color: 0x86685f, near: 45, far: 235 },
  sun: { color: 0xffe0c4, intensity: 2.3, direction: [0.5, 1, 0.3] },
  ambient: { sky: 0xb8a2a2, ground: 0x4c3a30, intensity: 1.05 },
  below: { kind: "ground", color: 0x7a6650, depth: 24, patches: { color: 0x4a4c2a, amount: 0.38, size: 14 } },
  props: [{ kind: "rocks", count: 40, color: 0x4c4c4a, distance: [2, 26] }],
  scenery: [
    { kind: "stockade", planks: 0x4a3c30, timber: 0x4c3f33, iron: 0x3a342e, rope: 0x5a4a3a, ...COURT_BRIDGES },
    { kind: "wreckage", wood: 0x32271f, stone: 0x6a5f50, roof: 0x2f4644, fire: 0xff7a28, ...COURT_WRECKS },
    { kind: "plantings", plants: COURT_PLANTS },
    { kind: "cliffs", color: 0x3c464a, moss: 0x454a28, growth: 0.25, gap: 46, height: 26, peaks: 0.5 },
  ],
  particles: { color: 0xffa060, size: 0.05, rise: 0.6 },
};

/* Secrets of the Obscure: an old observatory between the stars, whose dome is open to all sides */
const COSMIC_OBSERVATORY: Theme = {
  platform: { floor: stone(50, 22, 36, { paving: "astral", markings: 0, dirt: 0.6 }), isFlat: true, wall: 0x6a6a52, depth: 141, rim: { width: 26, height: 3, color: 0x7d7a5c } },
  sky: [0x04100f, 0x14302f, 0x2a2a24],
  clouds: 0x1f4a46,
  cloudiness: 0.3,
  hasStars: true,
  fog: { color: 0x3d4a40, near: 40, far: 330 },
  sun: { color: 0xffe6b4, intensity: 2.6, direction: [-0.35, 1, -0.12] },
  ambient: { sky: 0x9fb8a6, ground: 0x4d4a30, intensity: 1 },
  below: { kind: "ground", color: 0x3f4331, depth: 141, reach: 68 },
  props: [],
  scenery: [{ kind: "observatory", stone: 0x6e6b52, trim: 0x86826a, wood: 0x6b4824, planet: ["#e08a45", "#8f4a22"] }],
  particles: { color: 0xbfe8d0, size: 0.05, rise: 0.12 },
};

/* A disc that floats in a dark cathedral: flesh and rock hang below it, over smoke that glows like fire */
const TEMPLE_OF_FEBE: Theme = {
  platform: { floor: stone(350, 6, 30, { paving: "temple", markings: 0, dirt: 0.15 }), isFlat: true, wall: 0x554b50, depth: 95, hanging: { color: 0x64211d, depth: 0.36 } },
  sky: [0x1b1c24, 0x3f424f, 0x3a2a34],
  clouds: 0x4a4c58,
  fog: { color: 0x424450, near: 30, far: 165 },
  sun: { color: 0xffe4dc, intensity: 2.6, direction: [0.12, 1, -0.55] },
  ambient: { sky: 0xa5a3b4, ground: 0x6a3a38, intensity: 1.1 },
  below: { kind: "nothing", color: 0x5a2c30, depth: 3300 },
  props: [],
  scenery: [
    { kind: "sanctum", stone: 0x565968, dark: 0x5a5660, glass: 0xd8382a, root: 0x651c18 },
    { kind: "haze", light: 0x5a3340, shade: 0xa4523a, top: 27, bottom: 62, reach: 108 },
  ],
  particles: { color: 0xff7a5c, size: 0.05, rise: 0.4 },
};

/* A basin of raked sand in the void, with broken shelves of rock around it */
const NEXUS_OF_ETERNITY: Theme = {
  platform: { floor: stone(40, 4, 31, { paving: "ground", stone: 150, markings: 0, layers: [{ colors: ["#4a463f", "#6e675c"], amount: 0.45, size: 8, soft: 0.8, strength: 0.6, grain: 1.2 }], stains: [{ on: 130, color: "#66635d", strength: 0.6 }], whorl: "#918d84", dirt: 0.5 }), isFlat: true, wall: 0x2c323c, depth: 260 },
  sky: [0x050b0b, 0x0e1a19, 0x060a0b],
  clouds: 0x14292a,
  cloudiness: 0.3,
  hasStars: true,
  filaments: 0x1d3f3c,
  fog: { color: 0x0c1615, near: 60, far: 290 },
  sun: { color: 0xe4edf2, intensity: 2.6, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x8fa9b4, ground: 0x34322f, intensity: 1.15 },
  below: { kind: "void", color: 0x0b2322, depth: 1500 },
  props: [{ kind: "floatingRocks", count: 40, color: 0x272d37, distance: [12, 60] }],
  scenery: [
    { kind: "shelves", color: 0x75726c, cover: { color: 0x85827a, amount: 0.3 }, layers: { color: 0x54524e, size: 1.6 }, count: 22, gap: [1, 9], height: [0.4, 3.5], paths: [-3.01, -1.57, -0.76, 0.03, 1.57, 2.36] },
    { kind: "islets" },
    { kind: "comets", color: 0x2fc9b4, count: 26, gap: [40, 190], length: 15 },
  ],
  particles: { color: 0x8fe4ff, size: 0.06, rise: 0.15 },
};

/* A beach in the evening, between dark cliffs on which a jungle grows. The air behind them is red. */
const GUARDIANS_GLADE: Theme = {
  platform: { floor: stone(90, 8, 56, { paving: "ground", stone: 170, markings: 0, dirt: 0.2, layers: [
    { colors: ["#6c7566", "#8b9482"], amount: 1, size: 7, soft: 0.8, strength: 0.92, grain: 0.5, height: 135 },
    { colors: ["#65733c", "#808b50"], amount: 0.3, size: 6, soft: 0.8, strength: 0.4, grain: 0.5 },
    { colors: ["#56603c", "#737d4a"], amount: swirlAt, size: 2, soft: 0.6, strength: 0.6, grain: 0.6, height: 95 },
    { colors: ["#56603c", "#737d4a"], amount: innerSwirlAt, size: 2, soft: 0.6, strength: 0.6, grain: 0.6, height: 95 },
    { colors: ["#4c524c", "#6c726a"], amount: 0.07, size: 0.7, soft: 0.4, strength: 0.7, grain: 0.3, height: 180 },
    { colors: ["#14363e", "#1f464d"], amount: gladeShadeAt, size: 5, soft: 0.3, strength: 0.76, grain: 2 },
  ] }), isFlat: true, wall: 0x5c5a50, depth: 300 },
  sky: [0x94826c, 0xe0b27a, 0xb0805c],
  clouds: 0xf0cc94,
  cloudiness: 0.6,
  fog: { color: 0x94664e, near: 55, far: 330 },
  sun: { color: 0xfff0d4, intensity: 2.5, direction: [0.55, 0.85, -0.45] },
  ambient: { sky: 0xc4d2cc, ground: 0x4c5c3c, intensity: 1 },
  below: { kind: "water", color: 0x2c5c62, depth: 1650 },
  props: [],
  scenery: [
    {
      kind: "highland", land: GLADE_LAND, rock: [0x282426, 0x574d4a], ground: [0x26331a, 0x4c5c2a], ledge: 4, blocks: { count: 0.8, size: 9, shape: "bulges" }, cover: { color: 0x42541e, amount: 0.42, size: 7, isOnlyOnBlocks: true },
      /* a wall whose measured steps are too coarse to be steep, and where the sand goes on */
      zones: [{ at: [-3300, 1300], reach: 3300, ground: [0x282426, 0x574d4a] }, { at: [1400, -4700], reach: 2300, ground: [0x6c7566, 0x8b9482] }, { at: [3600, -1000], reach: 1500, ground: [0x6c7566, 0x8b9482] }],
    },
    { kind: "waters", color: 0x2e666c, pools: [{ outline: POND, height: -75 }], opacity: 0.78 },
    { kind: "slabs", rocks: GLADE_BOULDERS },
    { kind: "briars", color: 0x565040, isSmooth: true, stems: GLADE_TRUNKS },
    { kind: "plantings", plants: GLADE_PLANTS },
  ],
  /* leaves in the wind */
  particles: { color: 0xa8b840, size: 0.08, rise: 0.15 },
};

export const STRIKE_THEMES = {
  IcebroodConstruct: SHIVERPEAKS_PASS,
  WhisperOfJormag: WHISPER_CAVE,
  FraenirOfJormag: FROZEN_HALL,
  SuperKodanBrothers: KODAN_HALL,
  Freezie: SNOWMEN_LAIR,
  ColdWar: WAR_FRONT,
  Boneskinner: BONESKINNER,
  AetherbladeHideout: AETHERBLADE_HIDEOUT,
  XunlaiJadeJunkyard: XUNLAI_JADE_JUNKYARD,
  KainengOverlook: KAINENG_OVERLOOK,
  HarvestTemple: HARVEST_TEMPLE,
  OldLionsCourt: OLD_LIONS_COURT,
  CosmicObservatory: COSMIC_OBSERVATORY,
  TempleOfFebe: TEMPLE_OF_FEBE,
  NexusOfEternity: NEXUS_OF_ETERNITY,
  GuardiansGlade: GUARDIANS_GLADE,
} satisfies Record<string, Theme>;
