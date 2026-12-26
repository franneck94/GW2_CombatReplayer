/*
 * The arenas of the strike missions, after screenshots of the game like those of the raids.
 * The names are those of the encounters in encounters.json.
 */
import { stone, type Theme } from "./theme.ts";

/* Icebrood Saga: caves of ice and stone in the far north */
const ICE_CAVE: Theme = {
  platform: { floor: stone(206, 13, 40, { paving: "rings", stone: 140, markings: 0.6, joint: "#5f8fb5", dirt: 1.1 }), wall: 0x4a5f74, depth: 60 },
  sky: [0x0b1a2c, 0x3f6a90, 0x14243a],
  clouds: 0x6fa0c8,
  fog: { color: 0x34597a, near: 30, far: 180 },
  sun: { color: 0xdcefff, intensity: 2.5, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x8fbfe6, ground: 0x4a6074, intensity: 1.15 },
  below: { kind: "ground", color: 0x8aa9c0, depth: 14 },
  props: [
    { kind: "crystals", count: 30, color: 0x7fd0ff, distance: [1, 9] },
    { kind: "rocks", count: 34, color: 0x6a8198, distance: [1, 11] },
    { kind: "spires", count: 12, color: 0x7ea6c4, distance: [4, 11] },
  ],
  scenery: [{ kind: "cliffs", color: 0x4d6a86, moss: 0xc6e4f5, gap: 13, height: 32 }],
  particles: { color: 0xffffff, size: 0.06, rise: -0.5 },
};

const BONESKINNER: Theme = {
  platform: { floor: stone(48, 14, 19, { paving: "rings", stone: 130, markings: 0.6, joint: "#0c0d08", dirt: 1.2 }), wall: 0x24251c, depth: 60 },
  sky: [0x05080a, 0x24302a, 0x0a0d0a],
  clouds: 0x2f3d34,
  fog: { color: 0x18211c, near: 26, far: 140 },
  sun: { color: 0xffc489, intensity: 2.1, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x6f8a80, ground: 0x4a341c, intensity: 1.1 },
  below: { kind: "ground", color: 0x26281c, depth: 12 },
  props: [
    { kind: "rocks", count: 40, color: 0x3a3f36, distance: [1, 9] },
    { kind: "deadTrees", count: 14, color: 0x2a241a, distance: [2, 9] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x333a33, moss: 0x3a3d22, gap: 10, height: 30 },
    { kind: "braziers", color: 0x1c1c1e, fire: 0xff7a1e, count: 10, gap: 0.8 },
  ],
  particles: { color: 0xff9a4a, size: 0.05, rise: 0.6 },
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

/* A swamp below the petrified forest, with green light from the jade */
const XUNLAI_JADE_JUNKYARD: Theme = {
  platform: { floor: stone(178, 26, 17, { paving: "ground", stone: 120, markings: 0, moss: "#2a5a34" }), wall: 0x18241f, depth: 60 },
  sky: [0x04120f, 0x15564c, 0x06120f],
  clouds: 0x23877a,
  fog: { color: 0x103f39, near: 26, far: 165 },
  sun: { color: 0xa8f7e0, intensity: 2.2, direction: [0.3, 1, 0.4] },
  ambient: { sky: 0x55b3a0, ground: 0x203020, intensity: 1.2 },
  below: { kind: "ground", color: 0x1b3327, depth: 8, rise: 8 },
  props: [
    { kind: "ferns", count: 320, color: 0x2f6a34, distance: [-60, 14] },
    { kind: "deadTrees", count: 70, color: 0x25302a, distance: [-55, 30] },
    { kind: "trees", count: 60, color: 0x1d4a30, distance: [-50, 45] },
    { kind: "crystals", count: 40, color: 0x35ff9a, distance: [-55, 16] },
    { kind: "rocks", count: 90, color: 0x2c3b36, distance: [-60, 30] },
  ],
  scenery: [
    { kind: "ruins", style: "windows", color: 0x3f5550, count: 22, gap: [2.5, 7], glow: 0x2fe0c0 },
    { kind: "ruins", style: "walls", color: 0x32443f, count: 18, gap: [5, 14] },
    { kind: "trunks", color: 0x33443f, glow: 0x18a07a, count: 56, gap: [-60, 45], height: 30, isBroken: true },
  ],
  particles: { color: 0x5affc0, size: 0.06, rise: 0.2 },
};

/* The roofs of a city at night */
const KAINENG_OVERLOOK: Theme = {
  platform: {
    floor: stone(198, 13, 33, { paving: "tiles", stone: 119, markings: 0.75, joint: "#141c24", dirt: 0.8, border: { paving: "slabs", color: [190, 22, 21], stone: 52, width: 42, line: "#a9bdc4" } }),
    isFlat: true, wall: 0x2e3f4a, depth: 170,
  },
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
  platform: { floor: stone(214, 13, 40, { paving: "rings", stone: 130, markings: 0.85, joint: "#141b28" }), isFlat: true, wall: 0x33415c, depth: 1000, rim: { width: 46, height: 12, color: 0x5d6b84 } },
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
  platform: { floor: stone(24, 27, 25, { paving: "rings", stone: 74, markings: 0.8, joint: "#110b08", dirt: 1.2 }), isFlat: true, wall: 0x4a3a2c, depth: 30 },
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
  platform: { floor: stone(52, 38, 21, { paving: "lattice", stone: 330, joint: "#2a4a2a", markings: 0.4, moss: "#5c7a3c", dirt: 0.9 }), isFlat: true, wall: 0x5c6650, depth: 40, rim: { width: 40, height: 9, color: 0x7d8866 } },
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

const TEMPLE_OF_FEBE: Theme = {
  platform: { floor: stone(345, 9, 45, { paving: "rings", stone: 230, markings: 0.95, joint: "#2a0b10", glow: "#8c0c16", dirt: 1.25 }), isFlat: true, wall: 0x3c2c35, depth: 60, rim: { width: 66, height: 10, color: 0x4d3d47 } },
  sky: [0x120914, 0x64424f, 0x1d0f18],
  clouds: 0x9a6a78,
  fog: { color: 0x402a36, near: 28, far: 150 },
  sun: { color: 0xffe6e2, intensity: 2.7, direction: [0.2, 1, 0.35] },
  ambient: { sky: 0xb792a6, ground: 0x50242c, intensity: 1.15 },
  below: { kind: "ground", color: 0x35242d, depth: 26 },
  props: [
    { kind: "spires", count: 20, color: 0x241822, distance: [3, 26] },
    { kind: "deadTrees", count: 26, color: 0x2e1f28, distance: [2, 22] },
    { kind: "rocks", count: 36, color: 0x4a3a44, distance: [1, 24] },
  ],
  scenery: [
    { kind: "trunks", color: 0x9c8793, glow: 0xd01424, count: 30, gap: [4.5, 48], height: 46 },
    { kind: "cliffs", color: 0x33232d, gap: 58, height: 44 },
  ],
  particles: { color: 0xff7a3c, size: 0.06, rise: 0.6 },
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
  FraenirOfJormag: ICE_CAVE,
  SuperKodanBrothers: ICE_CAVE,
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
