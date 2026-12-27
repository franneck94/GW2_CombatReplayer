/*
 * The arenas of the strike missions, after screenshots of the game like those of the raids.
 * The names are those of the encounters in encounters.json.
 */
import { stone, type Theme } from "./theme.ts";

/* Icebrood Saga: one cave with a ring of stone in its floor, for three of the fights. Its walls stand right at the edge. */
const caveFloor = (paving: "boneCave" | "snowCave" | "iceCave") => ({ floor: stone(30, 14, 36, { paving, markings: 0, dirt: 0.6 }), isFlat: true, wall: 0x3c3a3a, depth: 30 });

/** The kodans: cobbles with snow, under a pale light from above */
const SHRINE_CAVE: Theme = {
  platform: caveFloor("snowCave"),
  sky: [0x0b1420, 0x3b5266, 0x141c26],
  clouds: 0x6f8798,
  fog: { color: 0x34485a, near: 36, far: 200 },
  sun: { color: 0xe4eefa, intensity: 2.5, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x94b4d0, ground: 0x5a5048, intensity: 1.15 },
  below: { kind: "ground", color: 0x4a4c50, depth: 14 },
  props: [],
  scenery: [{ kind: "cliffs", color: 0x55585e, moss: 0xb9cbd8, growth: 0.25, gap: 1.5, height: 30 }],
  particles: { color: 0xffffff, size: 0.05, rise: -0.3 },
};

/** Fraenir: much more snow, and ice all around */
const ICE_CAVE: Theme = {
  ...SHRINE_CAVE,
  platform: caveFloor("iceCave"),
  sky: [0x0b1a2c, 0x3f6a90, 0x14243a],
  clouds: 0x6fa0c8,
  fog: { color: 0x34597a, near: 34, far: 190 },
  sun: { color: 0xdcefff, intensity: 2.5, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x8fbfe6, ground: 0x4a6074, intensity: 1.15 },
  scenery: [{ kind: "cliffs", color: 0x55606c, moss: 0xc6e4f5, growth: 0.45, gap: 1.5, height: 30 }],
  particles: { color: 0xffffff, size: 0.06, rise: -0.5 },
};

const BONESKINNER: Theme = {
  platform: caveFloor("boneCave"),
  sky: [0x05080a, 0x24302a, 0x0a0d0a],
  clouds: 0x2f3d34,
  fog: { color: 0x18211c, near: 30, far: 160 },
  sun: { color: 0xffd9b0, intensity: 2.3, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x8aa096, ground: 0x4a341c, intensity: 1.2 },
  below: { kind: "ground", color: 0x26281c, depth: 12 },
  props: [],
  scenery: [{ kind: "cliffs", color: 0x47423a, moss: 0x57481c, growth: 0.3, gap: 1.5, height: 30, trunks: { color: 0x2a241a, count: 26 } }],
  particles: { color: 0xff9a4a, size: 0.05, rise: 0.6 },
};

/** The open snow field of the Icebrood Construct, with ice showing through in the middle and rock around it */
const SNOW_FIELD: Theme = {
  platform: { floor: stone(205, 20, 72, { paving: "ground", stone: 150, markings: 0, dirt: 0.35, layers: [{ colors: ["#8fb4cc", "#c4dcea"], amount: (x, y) => 0.62 - Math.hypot(x, y) / 34, size: 9, soft: 0.8, strength: 0.75, grain: 1.5 }, { colors: ["#e9f1f7", "#ffffff"], amount: 0.3, size: 5, soft: 0.7, strength: 0.7, height: 185 }] }), wall: 0x9fb4c4, depth: 60 },
  sky: [0x2b4a72, 0xb9d2e2, 0x6d8294],
  fog: { color: 0xa9c0cf, near: 50, far: 240 },
  sun: { color: 0xf0f6ff, intensity: 2.4, direction: [0.5, 1, 0.3] },
  ambient: { sky: 0xc8dcf0, ground: 0x7a8c9c, intensity: 1 },
  below: { kind: "ground", color: 0xbdccd8, depth: 8 },
  props: [{ kind: "rocks", count: 26, color: 0x77808a, distance: [0.5, 6] }],
  scenery: [{ kind: "cliffs", color: 0x6b6a6c, moss: 0xe8f1f8, growth: 0.55, gap: 7, height: 24, open: [[0.3, 0.42]] }],
  particles: { color: 0xffffff, size: 0.07, rise: -0.9 },
};

/** Freezie fights in a snowy place of Wintersday. Its map was not looked at. */
const WINTERSDAY: Theme = {
  ...SNOW_FIELD,
  platform: { floor: stone(208, 22, 70, { paving: "rings", stone: 130, markings: 0, joint: "#8aa6bd", dirt: 0.4 }), wall: 0x8fa8bc, depth: 60 },
  sky: [0x0c1638, 0x4d6aa8, 0x18243c],
  fog: { color: 0x5f7aa8, near: 45, far: 230 },
  sun: { color: 0xe0ebff, intensity: 2.3, direction: [0.4, 1, 0.3] },
  props: [{ kind: "crystals", count: 24, color: 0x9fdcff, distance: [1, 10] }, { kind: "trees", count: 22, color: 0x2c5446, distance: [3, 18] }],
  scenery: [{ kind: "cliffs", color: 0x55657a, moss: 0xeef5fc, growth: 0.6, gap: 16, height: 26, peaks: 0.5 }],
};

/* End of Dragons: a cave full of pirates */
const AETHERBLADE_HIDEOUT: Theme = {
  platform: { floor: stone(33, 50, 24, { paving: "ground", stone: 110, markings: 0.7, moss: "#4d4c1c" }), wall: 0x3a2f20, depth: 40 },
  sky: [0x05090a, 0x16282a, 0x0a0d0b],
  clouds: 0x1d3032,
  fog: { color: 0x14211f, near: 30, far: 150 },
  sun: { color: 0xffc48e, intensity: 2.5, direction: [0.35, 1, 0.25] },
  ambient: { sky: 0x6f98a0, ground: 0x5e3c1c, intensity: 1.2 },
  below: { kind: "ground", color: 0x35301c, depth: 6 },
  props: [
    { kind: "ferns", count: 110, color: 0x55702a, distance: [0.3, 9] },
    { kind: "rocks", count: 30, color: 0x40504f, distance: [2, 11] },
    { kind: "deadTrees", count: 6, color: 0x4a3626, distance: [2, 8] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x3a5254, moss: 0x3d4a20, gap: 13, height: 34 },
    { kind: "hideout", wood: 0x6b3520, metal: 0x4d3e35, light: 0xff2a1a, towers: 7, pipes: 9, lamps: 6, gap: 13 },
  ],
  particles: { color: 0xffb070, size: 0.05, rise: 0.12 },
};

/* A junkyard below the trees of the Echovald, in dark green light. Its walls are built by its plan. */
const XUNLAI_JADE_JUNKYARD: Theme = {
  platform: { floor: stone(96, 18, 16, { paving: "ground", stone: 120, markings: 0, dirt: 0.5, layers: [{ colors: ["#4c5250", "#848a84"], amount: 0.5, size: 8, soft: 0.6, strength: 0.75, grain: 0.35, height: 180 }, { colors: ["#6e665a", "#958a78"], amount: (x, y) => 0.6 - Math.hypot(x, y) / 30, size: 6, soft: 0.6, strength: 0.8, grain: 0.3 }, { colors: ["#24542a", "#5d8a32"], amount: 0.3, size: 7, soft: 0.45, strength: 0.85, grain: 0.3 }] }), wall: 0x18241f, depth: 60 },
  sky: [0x061512, 0x2b6b64, 0x081612],
  clouds: 0x3a8a84,
  fog: { color: 0x14463f, near: 34, far: 185 },
  sun: { color: 0xb4f7dc, intensity: 2.3, direction: [0.3, 1, 0.4] },
  ambient: { sky: 0x6cc0ac, ground: 0x243420, intensity: 1.25 },
  below: { kind: "ground", color: 0x1a2c22, depth: 8 },
  props: [
    { kind: "ferns", count: 150, color: 0x2f6a34, distance: [-60, 3] },
    { kind: "trees", count: 26, color: 0x1d4a30, distance: [22, 60] },
    { kind: "crystals", count: 26, color: 0x35ff9a, distance: [-55, 6] },
    { kind: "rocks", count: 40, color: 0x2c3b36, distance: [-60, 2] },
  ],
  scenery: [{ kind: "trunks", color: 0x3b524c, glow: 0x18a07a, count: 44, gap: [22, 70], height: 46, isClear: true }],
  particles: { color: 0x5affc0, size: 0.06, rise: 0.2 },
};

/* The roofs of a city at night */
const KAINENG_OVERLOOK: Theme = {
  platform: { floor: stone(198, 13, 33, { paving: "porcelain", markings: 0, dirt: 0.4 }), isFlat: true, wall: 0x2e3f4a, depth: 170 },
  sky: [0x0a1034, 0x2a3c80, 0x0c1430],
  clouds: 0x3c4c90,
  fog: { color: 0x1d2c60, near: 50, far: 280 },
  sun: { color: 0xccd8ff, intensity: 2.3, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x7c94e0, ground: 0x2c3c50, intensity: 1.25 },
  below: { kind: "clouds", color: 0x1f3064, depth: 1500 },
  props: [],
  scenery: [{ kind: "pagodas", wall: 0x46302a, roof: 0x2c4a55, lights: [0xffb25a, 0xffd89a, 0x7cf5cf, 0xc07aff], count: 46, gap: [-55, 70] }],
  particles: { color: 0x8affd8, size: 0.05, rise: 0.15 },
};

/* A tower that stands alone in the void of the dragons */
const HARVEST_TEMPLE: Theme = {
  platform: { floor: stone(30, 8, 50, { paving: "harvest", markings: 0, dirt: 0.5 }), isFlat: true, wall: 0x33415c, depth: 1000, rim: { width: 46, height: 12, color: 0x5d6b84 } },
  sky: [0x040309, 0x231a4e, 0x0a1030],
  clouds: 0x6a3cb0,
  hasStars: true,
  fog: { color: 0x191a3e, near: 60, far: 300 },
  sun: { color: 0xdfe8ff, intensity: 2.5, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0xa4a8dc, ground: 0x2c2f56, intensity: 1.25 },
  below: { kind: "clouds", color: 0x343d5e, depth: 1500 },
  props: [{ kind: "floatingRocks", count: 16, color: 0x282a44 }],
  scenery: [{ kind: "wisps", colors: [0xc8b060, 0xb84a98, 0x4ab0c8, 0x58c060], count: 30, gap: [5, 75], height: [-16, 45] }],
  particles: { color: 0xb48cff, size: 0.07, rise: 0.4 },
};

/* A plaza of the old city that still burns */
const OLD_LIONS_COURT: Theme = {
  platform: { floor: stone(32, 30, 40, { paving: "court", markings: 0, dirt: 0.7 }), isFlat: true, wall: 0x4a3a2c, depth: 30 },
  sky: [0x2a2024, 0xb0663a, 0x3a2620],
  clouds: 0xd48f54,
  fog: { color: 0x74482f, near: 36, far: 200 },
  sun: { color: 0xffca94, intensity: 2.7, direction: [0.5, 1, 0.3] },
  ambient: { sky: 0xb48c84, ground: 0x4c3020, intensity: 1.05 },
  below: { kind: "ground", color: 0x4c3928, depth: 7 },
  props: [
    { kind: "palms", count: 16, color: 0x3d4a24, distance: [9, 26] },
    { kind: "rocks", count: 50, color: 0x5c4b3d, distance: [1, 18] },
  ],
  scenery: [
    { kind: "ruins", style: "arches", color: 0x75614e, count: 9, gap: [5, 10], fire: 0xff7a20 },
    { kind: "ruins", style: "walls", color: 0x665443, count: 15, gap: [14, 30], fire: 0xff6a18 },
    { kind: "cliffs", color: 0x5c4638, gap: 60, height: 34, peaks: 0.6 },
  ],
  particles: { color: 0xff9a50, size: 0.06, rise: 0.7 },
};

/* Secrets of the Obscure: a hall of the astral ward with globes of bronze */
const COSMIC_OBSERVATORY: Theme = {
  platform: { floor: stone(32, 20, 48, { paving: "astral", markings: 0, dirt: 0.6 }), isFlat: true, wall: 0x5c6650, depth: 40, rim: { width: 40, height: 9, color: 0x8d8570 } },
  sky: [0x7a5a3c, 0xf2a552, 0x7a6a40],
  clouds: 0xffdca6,
  fog: { color: 0xa3a26c, near: 48, far: 270 },
  sun: { color: 0xffe9b8, intensity: 3, direction: [0.5, 1, 0.3] },
  ambient: { sky: 0xcdd0a6, ground: 0x5c6a3c, intensity: 1.05 },
  below: { kind: "ground", color: 0x57603a, depth: 10 },
  props: [
    { kind: "rocks", count: 16, color: 0x6c7760, distance: [0.5, 2.4] },
    { kind: "ferns", count: 40, color: 0x5a8a3c, distance: [0.3, 2.4] },
  ],
  scenery: [{ kind: "observatory", stone: 0x72836c, count: 8, gap: 3.6 }],
  particles: { color: 0xdff0a8, size: 0.05, rise: 0.12 },
};

/* A disc on a thick column in a high dark hall, with red roots that grow around it */
const TEMPLE_OF_FEBE: Theme = {
  platform: { floor: stone(300, 4, 30, { paving: "temple", markings: 0 }), isFlat: true, wall: 0x4a4046, depth: 900, rim: { width: 30, height: 5, color: 0x5d5257 } },
  sky: [0x14181c, 0x2c3338, 0x15181b],
  clouds: 0x353c42,
  fog: { color: 0x2b3238, near: 26, far: 135 },
  sun: { color: 0xffece8, intensity: 2.9, direction: [0.2, 1, 0.35] },
  ambient: { sky: 0xa9a4b4, ground: 0x4c2c33, intensity: 1.15 },
  below: { kind: "ground", color: 0x2a282d, depth: 900 },
  props: [{ kind: "rocks", count: 30, color: 0x3a363c, distance: [1, 20] }],
  scenery: [
    { kind: "sanctum", stone: 0x4f565c, gold: 0x8a6a34, glass: 0xe0241c, gap: 25, bays: 18 },
    { kind: "roots", color: 0x6a1219, count: 11, gap: [6, 17], height: [9, 20] },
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

export const STRIKE_THEMES = {
  IcebroodConstruct: SNOW_FIELD,
  FraenirOfJormag: ICE_CAVE,
  SuperKodanBrothers: SHRINE_CAVE,
  Freezie: WINTERSDAY,
  Boneskinner: BONESKINNER,
  AetherbladeHideout: AETHERBLADE_HIDEOUT,
  XunlaiJadeJunkyard: XUNLAI_JADE_JUNKYARD,
  KainengOverlook: KAINENG_OVERLOOK,
  HarvestTemple: HARVEST_TEMPLE,
  OldLionsCourt: OLD_LIONS_COURT,
  CosmicObservatory: COSMIC_OBSERVATORY,
  TempleOfFebe: TEMPLE_OF_FEBE,
  NexusOfEternity: NEXUS_OF_ETERNITY,
} satisfies Record<string, Theme>;
