/*
 * The arenas of the raids. The colors and shapes follow screenshots of the game, but everything is made of simple shapes.
 * The names are those of the encounters in encounters.json.
 */
import { stone, type Theme } from "./theme.ts";

/* Spirit Vale: a jungle between high cliffs, dark and wet */
const VALE_GUARDIAN: Theme = {
  platform: { floor: stone(62, 14, 27, { paving: "rings", stone: 95, markings: 0.5, moss: "#4d5f24", joint: "#14150e" }), wall: 0x3d3c30, depth: 90 },
  sky: [0x2b3a45, 0x71827f, 0x1d251e],
  clouds: 0xa7b3ab,
  fog: { color: 0x4a5a54, near: 30, far: 200 },
  sun: { color: 0xf0efd4, intensity: 2.5, direction: [0.5, 1, 0.25] },
  ambient: { sky: 0xa3b9ba, ground: 0x3d472a, intensity: 1.1 },
  below: { kind: "ground", color: 0x2c3a1c, depth: 34 },
  props: [
    { kind: "palms", count: 26, color: 0x3d6526, distance: [3, 14] },
    { kind: "ferns", count: 60, color: 0x4a7a2c, distance: [1, 14] },
    { kind: "rocks", count: 26, color: 0x55564a, distance: [2, 14] },
  ],
  scenery: [{ kind: "cliffs", color: 0x4e5049, moss: 0x3e5422, gap: 17, height: 30 }],
  particles: { color: 0xe4ecb8, size: 0.05, rise: 0.08 },
};

const GORSEVAL: Theme = {
  platform: { floor: stone(88, 18, 17, { paving: "ground", stone: 100, markings: 0.25, moss: "#39501f" }), isFlat: true, wall: 0x4a4636, depth: 640 },
  sky: [0x071318, 0x1f4d58, 0x08110f],
  clouds: 0x2f7583,
  fog: { color: 0x14343b, near: 28, far: 170 },
  sun: { color: 0xb6e6ea, intensity: 2, direction: [0.3, 1, 0.45] },
  ambient: { sky: 0x62a5b0, ground: 0x26331e, intensity: 1.15 },
  below: { kind: "whirl", color: 0x0e3f66, depth: 560 },
  props: [{ kind: "rocks", count: 30, color: 0x2f3b3a, distance: [6, 30] }],
  scenery: [
    { kind: "cliffs", color: 0x26393c, moss: 0x233a22, gap: 32, height: 44 },
    { kind: "streams", stream: "water", color: 0x9fe4f0, count: 26, gap: [27, 31], width: 14, height: 58, start: -15 },
  ],
  particles: { color: 0x8ff0ff, size: 0.06, rise: 0.25 },
};

/* An octagon of metal plates with rusty wood around it, high above a burning camp */
const SABETHA: Theme = {
  platform: {
    floor: stone(222, 13, 29, { paving: "planks", stone: 150, joint: "#0d0d12", markings: 0.55, border: { paving: "planks", color: [17, 44, 27], stone: 95, width: 300, line: "#59616d" } }),
    isFlat: true, wall: 0x33281f, depth: 200, rim: { width: 26, height: 12, color: 0x46505c },
  },
  sky: [0x0e0d0c, 0x46382c, 0x15100c],
  clouds: 0x5f4430,
  fog: { color: 0x2b241d, near: 32, far: 185 },
  sun: { color: 0xffd9ae, intensity: 2.4, direction: [0.45, 1, 0.3] },
  ambient: { sky: 0x8d8ea0, ground: 0x5c3820, intensity: 1.05 },
  below: { kind: "clouds", color: 0x30271f, depth: 1300 },
  props: [],
  scenery: [
    { kind: "scaffolds", color: 0x59331f, fire: 0xff5a14, count: 34, gap: 9 },
    { kind: "cliffs", color: 0x2e2a22, moss: 0x2a301b, gap: 48, height: 26 },
  ],
  particles: { color: 0xff8a3c, size: 0.06, rise: 0.9 },
};

/* Salvation Pass: the swamp of the sloth, and the ruined temple of Matthias */
const SLOTHASOR: Theme = {
  platform: { floor: stone(70, 24, 17, { paving: "ground", stone: 100, markings: 0.35, moss: "#4f6a16" }), wall: 0x2c2b1d, depth: 120 },
  sky: [0x0d1408, 0x3f4d1c, 0x10150a],
  clouds: 0x6b7a2a,
  fog: { color: 0x2b3614, near: 24, far: 140 },
  sun: { color: 0xe6e79a, intensity: 2.1, direction: [0.3, 1, 0.5] },
  ambient: { sky: 0x93a65a, ground: 0x2f3a18, intensity: 1.1 },
  below: { kind: "ground", color: 0x1f2a10, depth: 24 },
  props: [
    { kind: "mushrooms", count: 34, color: 0x8fb52a, distance: [1, 9] },
    { kind: "ferns", count: 80, color: 0x51751f, distance: [1, 10] },
    { kind: "deadTrees", count: 20, color: 0x33301f, distance: [2, 10] },
  ],
  scenery: [{ kind: "cliffs", color: 0x3b3a27, moss: 0x3f5a18, gap: 13, height: 30 }],
  particles: { color: 0xd0f060, size: 0.07, rise: 0.15 },
};

const MATTHIAS: Theme = {
  platform: { floor: stone(24, 8, 15, { paving: "ground", stone: 90, markings: 0.6 }), wall: 0x3a3a3c, depth: 60, rim: { width: 60, height: 22, color: 0x5d5e62 } },
  sky: [0x2a323d, 0x7a858c, 0x262a2b],
  clouds: 0xa3abb0,
  fog: { color: 0x565e64, near: 32, far: 190 },
  sun: { color: 0xe7ebf5, intensity: 2.3, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xa9b4c4, ground: 0x3f3c38, intensity: 1.05 },
  below: { kind: "ground", color: 0x3b4128, depth: 12 },
  props: [
    { kind: "palms", count: 16, color: 0x4a6a2f, distance: [18, 32] },
    { kind: "rocks", count: 16, color: 0x606266, distance: [3, 10] },
    { kind: "crystals", count: 12, color: 0xe0202c, distance: [2, 9] },
  ],
  scenery: [
    { kind: "hall", look: { stone: 0x767a80, dark: 0x4c5559, leaf: 0x46602e, storeys: [1, 1] }, gap: 13 },
    { kind: "cliffs", color: 0x55594f, moss: 0x47592c, gap: 36, height: 30 },
  ],
  particles: { color: 0xffffff, size: 0.05, rise: -0.7 },
};

/* Stronghold of the Faithful: the cathedral of the White Mantle, and its towers above the clouds */
const KEEP_CONSTRUCT: Theme = {
  platform: {
    floor: stone(36, 15, 45, { paving: "tiles", stone: 172, markings: 0.35, joint: "#2a2622", dirt: 0.7, border: { paving: "rings", color: [40, 9, 33], stone: 74, width: 130, line: "#2b2a28" } }),
    isFlat: true, wall: 0x4a4c5c, depth: 40, rim: { width: 26, height: 14, color: 0x6d6a66 },
  },
  sky: [0x0c0a18, 0x2f2748, 0x16121f],
  fog: { color: 0x241f38, near: 34, far: 190 },
  sun: { color: 0xffe6d2, intensity: 2.6, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x8d8cc4, ground: 0x574a58, intensity: 1.15 },
  below: { kind: "ground", color: 0x45424e, depth: 14 },
  props: [
    { kind: "rocks", count: 24, color: 0x5a6388, distance: [0.5, 5] },
  ],
  scenery: [{ kind: "hall", look: { stone: 0x5e668c, dark: 0x100e1a, windows: ["#a01420", "#e08a18", "#7c1020", "#f0c040", "#c8400f"], storeys: [2, 2], stretch: 1.35 }, gap: 7.5, isRound: true }],
  particles: { color: 0xff6fa8, size: 0.06, rise: 0.35 },
};

const XERA: Theme = {
  platform: { floor: stone(214, 12, 36, { paving: "rings", stone: 130, markings: 0.45, joint: "#15181f" }), isFlat: true, wall: 0x3c4154, depth: 1100, rim: { width: 46, height: 34, color: 0x4b5268 } },
  sky: [0x585b6b, 0xaaa5b6, 0x8c8898],
  clouds: 0xb27cc4,
  fog: { color: 0x9c97a8, near: 60, far: 300 },
  sun: { color: 0xf5efff, intensity: 2.5, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0xb5b4cf, ground: 0x6a6076, intensity: 1.15 },
  below: { kind: "clouds", color: 0xb4aebf, depth: 800 },
  props: [
    { kind: "floatingRocks", count: 24, color: 0x4d5267 },
    { kind: "crystals", count: 12, color: 0xd040ff },
  ],
  particles: { color: 0xf07cff, size: 0.07, rise: 0.4 },
};

/* Bastion of the Penitent: an overgrown prison */
const CAIRN: Theme = {
  platform: { floor: stone(44, 10, 27, { paving: "rings", stone: 210, markings: 0.8, moss: "#6b661c", joint: "#1a1812" }), isFlat: true, wall: 0x33302a, depth: 150, rim: { width: 30, height: 9, color: 0x4b473d } },
  sky: [0x0a1111, 0x2f4544, 0x0b0f0c],
  clouds: 0x3d5a5a,
  fog: { color: 0x1e2c2a, near: 30, far: 165 },
  sun: { color: 0xe3e6bd, intensity: 2.2, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x7d9a98, ground: 0x4a4322, intensity: 1.05 },
  below: { kind: "ground", color: 0x3d3317, depth: 900 },
  props: [
    { kind: "rocks", count: 40, color: 0x46412c, distance: [2, 30] },
    { kind: "ferns", count: 40, color: 0x6a7a24, distance: [2, 30] },
  ],
  scenery: [
    { kind: "chains", color: 0x3a3a38, count: 5 },
    { kind: "cliffs", color: 0x3b4038, moss: 0x59591f, gap: 32, height: 34 },
  ],
  particles: { color: 0xdfe9a0, size: 0.05, rise: 0.06 },
};

const MURSAAT_OVERSEER: Theme = {
  platform: { floor: stone(58, 10, 19, { paving: "grates", stone: 628, corner: [1386, 2730], markings: 0, joint: "#0c0a07", dirt: 0.55 }), isFlat: true, wall: 0x2e2a22, depth: 40, rim: { width: 24, height: 7, color: 0x4a4030 } },
  sky: [0x0a1114, 0x24383a, 0x0d1210],
  clouds: 0x3f5c5e,
  fog: { color: 0x172426, near: 34, far: 150 },
  sun: { color: 0xf2ecd8, intensity: 2.3, direction: [0.35, 1, 0.45] },
  ambient: { sky: 0x86a2a4, ground: 0x4a4430, intensity: 1.1 },
  below: { kind: "ground", color: 0x36352c, depth: 14 },
  props: [
    { kind: "rubble", count: 15, color: 0x5c584e, distance: [3, 11] },
    { kind: "rocks", count: 12, color: 0x5a6062, distance: [6, 11] },
    { kind: "palms", count: 6, color: 0x3f7228, distance: [7, 12] },
    { kind: "ferns", count: 46, color: 0x4a8030, distance: [1, 12] },
    { kind: "grass", count: 110, color: 0x4a6e2c, distance: [0.5, 9] },
  ],
  scenery: [
    { kind: "hall", look: { stone: 0x737b7e, dark: 0x05080a, leaf: 0x31502a, storeys: [1, 1], stretch: 0.8, bay: 11.5, isBroken: true }, gap: 14 },
    { kind: "cliffs", color: 0x5c6568, moss: 0x34502a, growth: 0.3, gap: 19, height: 40, stretch: 1.2, vines: { color: 0x36582a, count: 90 }, rim: [{ kind: "palms", color: 0x35602a, count: 26 }, { kind: "ferns", color: 0x3f702c, count: 60 }] },
    { kind: "colossi", color: 0x85868a, angles: [62, 118, 242, 298], gap: 6.5, height: 10.5 },
    { kind: "streams", stream: "water", color: 0x9cc8dc, count: 3, gap: [15, 16], width: 5, height: 26, start: 0 },
    { kind: "veil", color: 0xb9c8d2, height: 3.2, opacity: 0.55 },
    { kind: "eye", height: 9.5, size: 5 },
  ],
  particles: { color: 0xffd98a, size: 0.05, rise: 0.15 },
};

const SAMAROG: Theme = {
  platform: { floor: stone(212, 9, 27, { paving: "slabs", stone: 330, markings: 0, joint: "#1f262b", moss: "#3c5628", dirt: 0.8 }), wall: 0x2c3136, depth: 60 },
  sky: [0x060a12, 0x26384a, 0x0b0f12],
  clouds: 0x395066,
  fog: { color: 0x1a2631, near: 30, far: 175 },
  sun: { color: 0xc9dcf5, intensity: 2.1, direction: [0.4, 1, 0.25] },
  ambient: { sky: 0x7f9ab8, ground: 0x323a30, intensity: 1.1 },
  below: { kind: "ground", color: 0x272f28, depth: 10 },
  props: [
    { kind: "rocks", count: 34, color: 0x4a525a, distance: [1, 10] },
    { kind: "ferns", count: 50, color: 0x3e6a2c, distance: [1, 10] },
    { kind: "trees", count: 12, color: 0x2c4a26, distance: [16, 26] },
  ],
  scenery: [
    { kind: "spears", color: 0x24272c, rows: 4, depth: 4.2 },
    { kind: "hall", look: { stone: 0x4a5560, dark: 0x080b10, leaf: 0x2f5526, storeys: [2, 3], stretch: 1.2 }, gap: 12 },
  ],
  particles: { color: 0xbfd4ff, size: 0.04, rise: -0.12 },
};

/* Hall of Chains: the domain of Dhuum, with black rocks in a storm */
const SOULLESS_HORROR: Theme = {
  platform: { floor: stone(192, 14, 8, { paving: "filigree", markings: 0, dirt: 0.55, joint: "#040807" }), isFlat: true, wall: 0x0f1618, depth: 170, rim: { width: 26, height: 10, color: 0x18211f } },
  sky: [0x0d2229, 0x2b5a64, 0x173b44],
  clouds: 0x4f7f88,
  cloudiness: 0.62,
  far: [{ color: 0x17363e, height: 0.34 }, { color: 0x204852, height: 0.55 }],
  fog: { color: 0x214a54, near: 26, far: 200 },
  sun: { color: 0xcfeff0, intensity: 2.4, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x78a8b0, ground: 0x24302c, intensity: 1.25 },
  below: { kind: "clouds", color: 0x1f4a55, depth: 1700 },
  props: [],
  scenery: [
    { kind: "cliffs", color: 0x22343a, layers: { color: 0x3c5258, size: 5 }, grain: [1, 0.3, 1], gap: 62, height: 78, peaks: 0.75, stretch: 2, rim: [{ kind: "deadTrees", color: 0x10181b, count: 40 }] },
    { kind: "torrents", color: 0x9fdcf5, count: 5, gap: [10, 24], height: [-16, 2], width: 11 },
  ],
  particles: { color: 0xffffff, size: 0.075, rise: -0.9 },
};

const RIVER: Theme = {
  ...SOULLESS_HORROR,
  far: undefined,
  below: { kind: "clouds", color: 0x2d5a5e, depth: 1300 },
  platform: { floor: stone(200, 6, 43, { paving: "ground", stone: 120, markings: 0.3 }), wall: 0x39444a, depth: 220 },
  sky: [0x0b171d, 0x2c4850, 0x14201f],
  clouds: 0x8a3848,
  fog: { color: 0x213840, near: 40, far: 230 },
  props: [
    { kind: "spires", count: 60, color: 0x182124, distance: [8, 40] },
    { kind: "rocks", count: 60, color: 0x5d686e, distance: [2, 20] },
  ],
  scenery: [],
};

const DHUUM: Theme = {
  platform: { floor: stone(170, 14, 13, { paving: "rings", stone: 105, markings: 0.5, joint: "#030706" }), isFlat: true, wall: 0x0f1615, depth: 60, rim: { width: 30, height: 12, color: 0x1d2a29 } },
  sky: [0x020606, 0x0d2724, 0x040908],
  fog: { color: 0x0b1f1d, near: 34, far: 170 },
  sun: { color: 0xb9f7e6, intensity: 2.1, direction: [0.2, 1, 0.3] },
  ambient: { sky: 0x4f9a8c, ground: 0x16211f, intensity: 1.25 },
  below: { kind: "ground", color: 0x131d1c, depth: 30 },
  props: [
    { kind: "crystals", count: 14, color: 0x25e08a, distance: [2, 8] },
    { kind: "spires", count: 10, color: 0x0f1716, distance: [5, 10] },
  ],
  scenery: [{ kind: "hall", look: { stone: 0x26383a, dark: 0x04100d, windows: ["#0c3a36", "#0f5a4c", "#072420", "#3fd0b0"], storeys: [2, 2], stretch: 1.7 }, gap: 13 }],
  particles: { color: 0x4dffb0, size: 0.07, rise: 0.5 },
};

/* Mythwright Gambit: the golden cave of the djinn */
const CONJURED_AMALGAMATE: Theme = {
  platform: {
    floor: stone(150, 9, 48, { paving: "rings", stone: 150, markings: 0.85, joint: "#6b4f1c", dirt: 0.45, border: { paving: "rings", color: [40, 55, 42], stone: 60, width: 75, line: "#c89a3a" } }),
    isFlat: true, wall: 0x9a7030, depth: 130, rim: { width: 18, height: 10, color: 0xc2923c },
  },
  sky: [0x6d5a84, 0xc3a6c0, 0x8c7a52],
  clouds: 0xe0c8cc,
  fog: { color: 0xa88f8c, near: 45, far: 230 },
  sun: { color: 0xffe2a4, intensity: 3.1, direction: [0.4, 1, 0.4] },
  ambient: { sky: 0xcdb6dc, ground: 0x7a5c28, intensity: 1.1 },
  below: { kind: "clouds", color: 0xb49a66, depth: 900 },
  props: [
    { kind: "floatingRocks", count: 40, color: 0x8a6226 },
    { kind: "vases", count: 8, color: 0x9a6c30, distance: [6, 20] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x8f6a2e, moss: 0x5c6526, gap: 34, height: 26 },
    { kind: "streams", stream: "water", color: 0xffdf8a, count: 10, gap: [31, 33], width: 6, height: 40, start: -18 },
  ],
  particles: { color: 0xffd76a, size: 0.06, rise: 0.12 },
};

/* Platforms of gold and glass, carried by jets of water in a dark cave. Orange light falls on some of the violet rocks. */
const TWIN_LARGOS: Theme = {
  platform: {
    floor: stone(230, 30, 22, { paving: "scrollwork", markings: 0, dirt: 0.22 }),
    isFlat: true, wall: 0x9a6d2c, depth: 112, band: { color: 0x2d4a96, height: 46 }, rim: { width: 10, height: 3, color: 0xb98a3e },
  },
  sky: [0x05060c, 0x1a1a30, 0x05060a],
  clouds: 0x2a2848,
  fog: { color: 0x12122a, near: 45, far: 230 },
  sun: { color: 0xe6e2ff, intensity: 2.5, direction: [0.3, 1, 0.3] },
  ambient: { sky: 0x8a8cd0, ground: 0x4a3830, intensity: 1.2 },
  below: { kind: "water", color: 0x0b0d1c, depth: 60 },
  props: [
    { kind: "rocks", count: 40, color: 0x4a4258, distance: [6, 26] },
    { kind: "corals", count: 26, color: 0x2f86ff, distance: [7, 24] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x514862, moss: 0x7a4a1a, growth: 0.24, grain: [1, 0.55, 1], gap: 28, height: 74, stretch: 1.6, vines: { color: 0x3c5230, count: 50 }, rim: [{ kind: "corals", color: 0x2f86ff, count: 30 }, { kind: "ferns", color: 0x3f6a34, count: 40 }] },
    { kind: "streams", stream: "water", color: 0x86b6ff, count: 9, gap: [25, 27], width: 8, height: 62, start: -32 },
  ],
  particles: { color: 0x9fc4ff, size: 0.05, rise: 0.12 },
};

const QADIM: Theme = {
  platform: {
    floor: stone(206, 48, 24, { paving: "hexagons", stone: 320, markings: 0, joint: "#a87c30", dirt: 0.35, border: { paving: "rings", color: [38, 52, 33], stone: 70, width: 60, line: "#d0a040" } }),
    isFlat: true, wall: 0x6e5122, depth: 110, rim: { width: 14, height: 8, color: 0xa87d33 },
  },
  sky: [0x0a1e1f, 0x1d5450, 0x0c2628],
  clouds: 0x7a3a24,
  fog: { color: 0x15403f, near: 40, far: 210 },
  sun: { color: 0xffdfae, intensity: 2.6, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x6cb6b0, ground: 0x5a3c20, intensity: 1.15 },
  below: { kind: "water", color: 0x1d6f7a, depth: 420 },
  props: [
    { kind: "vases", count: 8, color: 0xa07430, distance: [14, 18] },
    { kind: "pillars", count: 20, color: 0x1f6a5c, distance: [6, 16] },
  ],
  scenery: [{ kind: "hall", look: { stone: 0x245e55, dark: 0x061817, windows: ["#0b3b36", "#c98a22", "#12564c", "#0b3b36"], storeys: [2, 2], stretch: 1.6 }, gap: 22 }],
  particles: { color: 0xff8a3a, size: 0.07, rise: 0.6 },
};

/* The Key of Ahdashim: palaces of sandstone, torn apart by purple magic */
const ADINA: Theme = {
  platform: { floor: stone(17, 40, 25, { paving: "hexagons", stone: 118, markings: 0.3, joint: "#120a07" }), isFlat: true, wall: 0x3a2118, depth: 330 },
  sky: [0x5c4c68, 0xb07c70, 0x8a5c4c],
  clouds: 0xd8a898,
  fog: { color: 0x8e6254, near: 50, far: 250 },
  sun: { color: 0xffe2c0, intensity: 3.2, direction: [0.5, 1, 0.2] },
  ambient: { sky: 0xc8a8b4, ground: 0x8a5c44, intensity: 1.05 },
  below: { kind: "ground", color: 0xb0704a, depth: 165, rise: 4 },
  props: [
    { kind: "rocks", count: 30, color: 0x4e342a, distance: [12, 32] },
    { kind: "basalt", count: 24, color: 0x4a3630, distance: [18, 34] },
    { kind: "palms", count: 7, color: 0x56702c, distance: [20, 32] },
    { kind: "grass", count: 40, color: 0x8a7a3a, distance: [12, 30] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x64443c, grain: [1, 0.3, 1], gap: 36, height: 42, stretch: 1.9, rim: [{ kind: "domes", color: 0x8a6c58, count: 3 }, { kind: "palms", color: 0x5a7030, count: 20 }, { kind: "ferns", color: 0x6c7a30, count: 40 }], vines: { color: 0x7a7a2c, count: 26 } },
    { kind: "streams", stream: "water", color: 0xf0d0ac, count: 6, gap: [27, 32], width: 3.6, height: 36, start: 31 },
  ],
  particles: { color: 0xffd9a8, size: 0.05, rise: 0.1 },
};

const SABIR: Theme = {
  platform: { floor: stone(216, 40, 31, { paving: "mosaic", stone: 118, markings: 0, dirt: 0.3 }), isFlat: true, wall: 0x2c2838, depth: 30, hanging: { color: 0x3a2a32, depth: 0.2 } },
  sky: [0x2a1830, 0x64484e, 0x46323a],
  clouds: 0x80606c,
  fog: { color: 0x56404a, near: 55, far: 260 },
  sun: { color: 0xffe4d8, intensity: 2.6, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xb494b4, ground: 0x5a3c40, intensity: 1.1 },
  /* the palace has its own ground */
  below: { kind: "ground", color: 0x3a2430, depth: 2230 },
  props: [],
  scenery: [{ kind: "cliffs", color: 0x2e1a3c, moss: 0x5a2a94, growth: 0.3, gap: 76, height: 42, peaks: 0.75 }],
  particles: { color: 0xd07cff, size: 0.07, rise: 0.4 },
};
/** Higher up the palace disappears in the haze. */
export const SABIR_HEIGHTS: Theme = { ...SABIR, sky: [0x382244, 0x6e4e60, 0x56404c], clouds: 0x8e6a7a, cloudiness: 0.7, fog: { color: 0x614856, near: 38, far: 150 }, scenery: [] };

const QADIM_THE_PEERLESS: Theme = {
  platform: { floor: stone(216, 40, 31, { paving: "mosaic", stone: 118, markings: 0, dirt: 0.3 }), isFlat: true, wall: 0x7a4c3c, depth: 60, rim: { width: 30, height: 3, color: 0x3a4a70 } },
  sky: [0x2a1240, 0x7a4a50, 0x4a3230],
  clouds: 0x8c3cae,
  cloudiness: 0.6,
  fog: { color: 0x6a4644, near: 60, far: 300 },
  sun: { color: 0xffe4cc, intensity: 2.7, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xb4a0d0, ground: 0x6a4c3c, intensity: 1.1 },
  below: { kind: "ground", color: 0x54463a, depth: 5 },
  props: [
    { kind: "palms", count: 24, color: 0x3f6a34, distance: [17, 30] },
    { kind: "ferns", count: 46, color: 0x3f6a30, distance: [9, 12] },
    { kind: "crystals", count: 7, color: 0x7a38e0, distance: [16, 30] },
  ],
  scenery: [
    { kind: "palace", stone: 0x77654e, tiles: 0x3c6c92, cloth: 0x7a1c16, gap: 13, count: 5 },
    { kind: "cliffs", color: 0x7a5a44, layers: { color: 0x54382a, size: 4 }, gap: 44, height: 58, peaks: 0.35 },
  ],
  particles: { color: 0xe0a0ff, size: 0.06, rise: 0.3 },
};

/* Mount Balrior: the volcano of the titans */
const GREER: Theme = {
  platform: {
    floor: stone(24, 40, 24, { paving: "ground", stone: 120, dirt: 0.45, stains: [{ on: 420, color: "#6c6420", strength: 0.9 }, { on: "#60dec0", color: "#3f8f6a" }, { on: "#b4a28a", color: "#6a4a2c" }, { on: "#908472", color: "#5a4530" }, { on: "#baae9c", color: "#7a5030" }] }),
    wall: 0x4a2f1e, depth: 60,
  },
  sky: [0x4a7a9c, 0xb9b28c, 0x3a2f20],
  clouds: 0xe4dcc4,
  cloudiness: 0.45,
  far: [{ color: 0x6b4a34, height: 0.16 }, { color: 0x6a6a62, height: 0.3 }],
  fog: { color: 0x8a7448, near: 45, far: 250 },
  sun: { color: 0xffe9c0, intensity: 2.9, direction: [0.5, 1, 0.25] },
  ambient: { sky: 0xb9bba0, ground: 0x6a4024, intensity: 1.1 },
  below: { kind: "ground", color: 0x7a6a24, depth: 10 },
  props: [
    { kind: "grass", count: 700, color: 0x9a8a2c, distance: [0.3, 12] },
    { kind: "rocks", count: 34, color: 0x7d4a2a, distance: [1, 13] },
    { kind: "fallenTrunks", count: 14, color: 0x9a8c78, distance: [2, 11] },
    { kind: "deadTrees", count: 16, color: 0x7d7060, distance: [3, 12] },
  ],
  scenery: [
    { kind: "cliffs", color: 0xa4552a, moss: 0x7c6a2c, growth: 0.32, layers: { color: 0x7a3c20, size: 11 }, gap: 14, height: 30, stretch: 1.2, rim: [{ kind: "conifers", color: 0x2c3a1e, count: 90 }], trunks: { color: 0xb4a994, count: 90 } },
  ],
  particles: { color: 0xe8c860, size: 0.06, rise: 0.12 },
};

/* Wet slate in the rain of a storm, between brown cliffs */
const DECIMA: Theme = {
  platform: {
    floor: stone(28, 14, 17, { paving: "ground", stone: 130, dirt: 0.6, stains: [{ on: 380, color: "#3a3a28", strength: 0.8 }], swirls: "#2b3238" }),
    wall: 0x2c2a28, depth: 60,
  },
  sky: [0x1c2c38, 0x5a7278, 0x1c2024],
  clouds: 0x7d9096,
  cloudiness: 0.95,
  far: [{ color: 0x4a3c30, height: 0.2 }, { color: 0x4a5860, height: 0.34 }],
  fog: { color: 0x3f5258, near: 38, far: 220 },
  sun: { color: 0xdce8f0, intensity: 2.2, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x9ab4c0, ground: 0x4a4238, intensity: 1.3 },
  below: { kind: "ground", color: 0x3a3a26, depth: 10 },
  props: [
    { kind: "grass", count: 420, color: 0x6a6a34, distance: [0.3, 12] },
    { kind: "rocks", count: 40, color: 0x4a4038, distance: [1, 13] },
    { kind: "spires", count: 16, color: 0x2e3034, distance: [6, 14] },
    { kind: "conifers", count: 26, color: 0x28341f, distance: [5, 14] },
  ],
  scenery: [{ kind: "cliffs", color: 0x7a4e30, moss: 0x55562c, growth: 0.35, layers: { color: 0x4e3a30, size: 10 }, gap: 15, height: 34, stretch: 1.25, rim: [{ kind: "conifers", color: 0x263220, count: 90 }], trunks: { color: 0x8a8478, count: 30 } }],
  /* rain */
  particles: { color: 0xbcd4ff, size: 0.035, rise: -14 },
};

/* Sulfur sand with dark mud, next to cliffs with yellow flowstone and an open plain */
const URA: Theme = {
  platform: {
    floor: stone(47, 54, 28, { paving: "ground", stone: 120, dirt: 0.32, stains: [{ on: "#ccc4b4", color: "#38200f", strength: 0.95 }, { on: "#dcd2c0", color: "#54340f", strength: 0.8 }, { on: "#ded2ba", color: "#7a5c12", strength: 0.75 }, { on: "#b9e2e0", color: "#2f8a78" }] }),
    wall: 0x6e4a1c, depth: 60,
  },
  sky: [0x3e5f7a, 0xa9b3a4, 0x6a4a1e],
  clouds: 0xd9d6cc,
  cloudiness: 0.72,
  far: [{ color: 0x8a6a1c, height: 0.07 }, { color: 0x573f1e, height: 0.19, isFlat: true }],
  fog: { color: 0x9a8440, near: 45, far: 260 },
  sun: { color: 0xfff0c8, intensity: 3.1, direction: [0.55, 1, 0.3] },
  ambient: { sky: 0xb9c2b4, ground: 0x7a4a18, intensity: 1.05 },
  below: { kind: "ground", color: 0xa8741a, depth: 12 },
  props: [{ kind: "rocks", count: 46, color: 0x8f7a2c, distance: [1, 16] }],
  scenery: [
    { kind: "cliffs", color: 0x7c6a34, moss: 0xb59a24, growth: 0.3, layers: { color: 0x5b5a34, size: 9 }, gap: 12, height: 46, stretch: 1.3, open: [[0.02, 0.4]] },
    { kind: "cliffs", color: 0xc79a2a, grain: [1, 0.16, 1], gap: 8, height: 17, stretch: 3.2, open: [[-0.12, 0.62], [0.72, 0.8]] },
    { kind: "streams", stream: "steam", color: 0xf5efd8, count: 16, gap: [3, 15], width: 5, height: 20, start: -1 },
  ],
  particles: { color: 0xffe08a, size: 0.05, rise: 0.4 },
};

/* The training area at the aerodrome: a clearing in the jungle */
const GOLEM: Theme = {
  platform: { floor: stone(84, 30, 24, { paving: "ground", stone: 100, markings: 0.35, moss: "#5a7a2c" }), wall: 0x55503a, depth: 60 },
  sky: [0x2f5f86, 0xa9c4c6, 0x33452c],
  fog: { color: 0x7f9c98, near: 45, far: 230 },
  sun: { color: 0xfff1cf, intensity: 3, direction: [0.5, 1, 0.3] },
  ambient: { sky: 0xb4d0dc, ground: 0x4c5a30, intensity: 1.1 },
  below: { kind: "ground", color: 0x34491f, depth: 12 },
  props: [
    { kind: "palms", count: 26, color: 0x4a7a2c, distance: [2, 12] },
    { kind: "ferns", count: 70, color: 0x5a8c34, distance: [1, 12] },
    { kind: "rocks", count: 26, color: 0x7d705a, distance: [1, 12] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x6b6a5a, moss: 0x4a6a28, gap: 15, height: 26 },
    { kind: "streams", stream: "water", color: 0xc4ecff, count: 4, gap: [14, 15], width: 8, height: 22, start: -1 },
  ],
  particles: { color: 0xf0f6c0, size: 0.04, rise: 0.06 },
};

export const RAID_THEMES = {
  Golem: GOLEM,
  ValeGuardian: VALE_GUARDIAN,
  Gorseval: GORSEVAL,
  Sabetha: SABETHA,
  Slothasor: SLOTHASOR,
  Matthias: MATTHIAS,
  KeepConstruct: KEEP_CONSTRUCT,
  Xera: XERA,
  Cairn: CAIRN,
  MursaatOverseer: MURSAAT_OVERSEER,
  Samarog: SAMAROG,
  SoullessHorror: SOULLESS_HORROR,
  River: RIVER,
  Dhuum: DHUUM,
  ConjuredAmalgamate: CONJURED_AMALGAMATE,
  TwinLargos: TWIN_LARGOS,
  Qadim: QADIM,
  Adina: ADINA,
  Sabir: SABIR,
  QadimThePeerless: QADIM_THE_PEERLESS,
  GreerTheBlightbringer: GREER,
  DecimaTheStormsinger: DECIMA,
  UraTheSteamshrieker: URA,
} satisfies Record<string, Theme>;
