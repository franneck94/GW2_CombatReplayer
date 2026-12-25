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
  platform: { floor: stone(88, 18, 17, { paving: "ground", stone: 100, markings: 0.25, moss: "#39501f" }), wall: 0x23291d, depth: 90 },
  sky: [0x071318, 0x1f4d58, 0x08110f],
  clouds: 0x2f7583,
  fog: { color: 0x14343b, near: 28, far: 170 },
  sun: { color: 0xb6e6ea, intensity: 2, direction: [0.3, 1, 0.45] },
  ambient: { sky: 0x62a5b0, ground: 0x26331e, intensity: 1.15 },
  below: { kind: "ground", color: 0x1a2616, depth: 20 },
  props: [
    { kind: "ferns", count: 70, color: 0x3a6636, distance: [1, 11] },
    { kind: "deadTrees", count: 16, color: 0x2c3a3c, distance: [3, 11] },
    { kind: "rocks", count: 24, color: 0x2f3b3a, distance: [2, 11] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x26393c, moss: 0x233a22, gap: 15, height: 38 },
    { kind: "streams", stream: "water", color: 0x9fe4f0, count: 30, gap: [12, 14], width: 13, height: 34, start: -1 },
  ],
  particles: { color: 0x8ff0ff, size: 0.06, rise: 0.25 },
};

/* An octagon of metal plates with rusty wood around it, high above a burning camp */
const SABETHA: Theme = {
  platform: {
    floor: stone(222, 13, 29, { paving: "planks", stone: 150, joint: "#0d0d12", markings: 0.55, border: { paving: "planks", color: [17, 44, 27], stone: 95, width: 300, line: "#59616d" } }),
    wall: 0x33281f, depth: 200, rim: { width: 26, height: 12, color: 0x46505c },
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
  platform: { floor: stone(38, 14, 47, { paving: "rings", stone: 125, markings: 0.75, joint: "#2a2622", dirt: 0.6 }), wall: 0x4a4c5c, depth: 40, rim: { width: 26, height: 8, color: 0x8b8272 } },
  sky: [0x0c0a18, 0x2f2748, 0x16121f],
  fog: { color: 0x241f38, near: 34, far: 190 },
  sun: { color: 0xffe6d2, intensity: 2.6, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x8d8cc4, ground: 0x574a58, intensity: 1.15 },
  below: { kind: "ground", color: 0x45424e, depth: 14 },
  props: [
    { kind: "crystals", count: 10, color: 0xff2f6d, distance: [2, 8] },
    { kind: "pillars", count: 14, color: 0x777c98, distance: [3, 9] },
  ],
  scenery: [{ kind: "hall", look: { stone: 0x5e668c, dark: 0x100e1a, windows: ["#a01420", "#e08a18", "#7c1020", "#f0c040", "#3a2a80"], storeys: [2, 2], stretch: 1.35 }, gap: 13 }],
  particles: { color: 0xff6fa8, size: 0.06, rise: 0.35 },
};

const XERA: Theme = {
  platform: { floor: stone(214, 12, 36, { paving: "rings", stone: 130, markings: 0.45, joint: "#15181f" }), wall: 0x3c4154, depth: 1100, rim: { width: 46, height: 34, color: 0x4b5268 } },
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
  platform: { floor: stone(44, 10, 27, { paving: "rings", stone: 210, markings: 0.8, moss: "#6b661c", joint: "#1a1812" }), wall: 0x33302a, depth: 150, rim: { width: 30, height: 9, color: 0x4b473d } },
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
  platform: { floor: stone(38, 16, 21, { paving: "grates", stone: 637, markings: 0, joint: "#0c0a07", glow: "#ffb52e" }), wall: 0x2e2a22, depth: 40, rim: { width: 24, height: 7, color: 0x5c4a2a } },
  sky: [0x0b1316, 0x2c4245, 0x0d1210],
  clouds: 0x3f5c5e,
  fog: { color: 0x1c2a2b, near: 32, far: 170 },
  sun: { color: 0xf2ecd0, intensity: 2.2, direction: [0.35, 1, 0.45] },
  ambient: { sky: 0x86a2a4, ground: 0x4a4026, intensity: 1.1 },
  below: { kind: "ground", color: 0x353528, depth: 14 },
  props: [
    { kind: "rocks", count: 40, color: 0x575d5c, distance: [1, 9] },
    { kind: "palms", count: 14, color: 0x3f7228, distance: [3, 9] },
    { kind: "ferns", count: 44, color: 0x4a8030, distance: [1, 10] },
  ],
  scenery: [{ kind: "hall", look: { stone: 0x4d585c, dark: 0x0b1011, leaf: 0x3a6f2a, storeys: [2, 3] }, gap: 13 }],
  particles: { color: 0xffd98a, size: 0.05, rise: 0.15 },
};

const SAMAROG: Theme = {
  platform: { floor: stone(212, 9, 27, { paving: "ground", stone: 100, markings: 0.2, moss: "#3c5628" }), wall: 0x2c3136, depth: 60 },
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
  scenery: [{ kind: "hall", look: { stone: 0x4a5560, dark: 0x080b10, leaf: 0x2f5526, storeys: [2, 3], stretch: 1.2 }, gap: 12 }],
  particles: { color: 0xbfd4ff, size: 0.04, rise: -0.12 },
};

/* Hall of Chains: the domain of Dhuum, with black rocks in a storm */
const SOULLESS_HORROR: Theme = {
  platform: { floor: stone(190, 12, 13, { paving: "rings", stone: 140, markings: 0.18, joint: "#040807" }), wall: 0x12191b, depth: 260, rim: { width: 40, height: 16, color: 0x232d2f } },
  sky: [0x0f2a2f, 0x3a6a6e, 0x16302f],
  clouds: 0x6a9a9c,
  fog: { color: 0x24494d, near: 36, far: 210 },
  sun: { color: 0xc6f2ee, intensity: 2.3, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x78b0b2, ground: 0x24302c, intensity: 1.2 },
  below: { kind: "clouds", color: 0x2d5a5e, depth: 1300 },
  props: [
    { kind: "floatingRocks", count: 20, color: 0x1b2527 },
    { kind: "spires", count: 34, color: 0x152022, distance: [22, 75] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x1c2c2f, gap: 85, height: 60, peaks: 0.8 },
    { kind: "streams", stream: "water", color: 0xc8fbff, count: 9, gap: [30, 60], width: 7, height: 70, start: -30 },
  ],
  particles: { color: 0xffffff, size: 0.06, rise: -0.5 },
};

const RIVER: Theme = {
  ...SOULLESS_HORROR,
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
  platform: { floor: stone(170, 14, 13, { paving: "rings", stone: 105, markings: 0.5, joint: "#030706" }), wall: 0x0f1615, depth: 60, rim: { width: 30, height: 12, color: 0x1d2a29 } },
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
    wall: 0x9a7030, depth: 130, rim: { width: 18, height: 10, color: 0xc2923c },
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

const TWIN_LARGOS: Theme = {
  platform: {
    floor: stone(215, 10, 37, { paving: "hexagons", stone: 120, markings: 0.55, joint: "#1d2028", dirt: 0.6, border: { paving: "planks", color: [36, 48, 30], stone: 70, width: 105, line: "#8c6a34" } }),
    wall: 0x6a4d24, depth: 90, rim: { width: 16, height: 10, color: 0x94702f },
  },
  sky: [0x07090f, 0x1f2740, 0x0a0d14],
  fog: { color: 0x141a2b, near: 38, far: 190 },
  sun: { color: 0xd5e2ff, intensity: 2.3, direction: [0.3, 1, 0.3] },
  ambient: { sky: 0x7c90c8, ground: 0x2d2a26, intensity: 1.15 },
  below: { kind: "water", color: 0x123a5c, depth: 60 },
  props: [
    { kind: "mushrooms", count: 40, color: 0x3f7dff, distance: [6, 26] },
    { kind: "rocks", count: 46, color: 0x353a4a, distance: [6, 26] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x2c3040, moss: 0x26364a, gap: 28, height: 62 },
    { kind: "streams", stream: "water", color: 0xa9d2ff, count: 8, gap: [26, 28], width: 7, height: 52, start: -2 },
  ],
  particles: { color: 0x7fb4ff, size: 0.06, rise: 0.15 },
};

const QADIM: Theme = {
  platform: {
    floor: stone(206, 48, 24, { paving: "hexagons", stone: 320, markings: 0, joint: "#a87c30", dirt: 0.35, border: { paving: "rings", color: [38, 52, 33], stone: 70, width: 60, line: "#d0a040" } }),
    wall: 0x6e5122, depth: 110, rim: { width: 14, height: 8, color: 0xa87d33 },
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
  platform: { floor: stone(17, 40, 25, { paving: "hexagons", stone: 118, markings: 0.3, joint: "#120a07" }), wall: 0x3a2118, depth: 330 },
  sky: [0x4a4a68, 0xcf9a78, 0x7a5a48],
  clouds: 0xe0b498,
  fog: { color: 0xa97c62, near: 45, far: 230 },
  sun: { color: 0xffdfba, intensity: 3.1, direction: [0.5, 1, 0.2] },
  ambient: { sky: 0xc0a8bc, ground: 0x7a5038, intensity: 1.05 },
  below: { kind: "ground", color: 0xb07a58, depth: 330 },
  props: [
    { kind: "rocks", count: 40, color: 0x7a4c38, distance: [6, 26] },
    { kind: "deadTrees", count: 9, color: 0x5a4030, distance: [8, 24] },
  ],
  scenery: [{ kind: "cliffs", color: 0x7d4e3b, gap: 30, height: 26 }],
  particles: { color: 0xffd9a8, size: 0.05, rise: 0.1 },
};

const SABIR: Theme = {
  platform: { floor: stone(222, 48, 27, { paving: "hexagons", stone: 130, markings: 0.9, joint: "#0d1226", dirt: 0.4 }), wall: 0x2a2133, depth: 170, rim: { width: 16, height: 6, color: 0x8d86a0 } },
  sky: [0x1a0d2c, 0x7a4a72, 0x2a1838],
  clouds: 0xa87090,
  fog: { color: 0x54345c, near: 45, far: 240 },
  sun: { color: 0xffe0f0, intensity: 2.6, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xa98ad0, ground: 0x4a3048, intensity: 1.15 },
  below: { kind: "clouds", color: 0x6a3f78, depth: 1500 },
  props: [
    { kind: "islands", count: 26, color: 0x2f4a92 },
    { kind: "floatingRocks", count: 26, color: 0x30263c },
  ],
  scenery: [{ kind: "cliffs", color: 0x4a1f78, moss: 0x7a35c0, gap: 75, height: 40, peaks: 0.7 }],
  particles: { color: 0xd07cff, size: 0.07, rise: 0.4 },
};

const QADIM_THE_PEERLESS: Theme = {
  platform: { floor: stone(222, 40, 31, { paving: "hexagons", stone: 120, markings: 0.95, joint: "#141a30", dirt: 0.35 }), wall: 0x7a4c3c, depth: 60, rim: { width: 40, height: 12, color: 0xa88470 } },
  sky: [0x4a3a5c, 0xb98068, 0x6a4a44],
  clouds: 0xd8a088,
  fog: { color: 0x8a6058, near: 45, far: 230 },
  sun: { color: 0xffe0c0, intensity: 2.9, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xb8a4cc, ground: 0x7a4c3c, intensity: 1.1 },
  below: { kind: "ground", color: 0x8d5c4a, depth: 14 },
  props: [
    { kind: "palms", count: 20, color: 0x4f7a34, distance: [4, 11] },
    { kind: "ferns", count: 40, color: 0x5a8a38, distance: [3, 11] },
    { kind: "domes", count: 11, color: 0xa86a50, distance: [20, 34] },
    { kind: "crystals", count: 8, color: 0x9a4cff, distance: [3, 10] },
  ],
  scenery: [
    { kind: "hall", look: { stone: 0xa56a54, dark: 0x2c1620, storeys: [1, 1] }, gap: 14 },
    { kind: "cliffs", color: 0x7a4c3e, gap: 48, height: 40, peaks: 0.3 },
  ],
  particles: { color: 0xe0a0ff, size: 0.06, rise: 0.3 },
};

/* Mount Balrior: the volcano of the titans */
const GREER: Theme = {
  platform: { floor: stone(19, 36, 21, { paving: "ground", stone: 120, markings: 0.35, moss: "#6a5a26" }), wall: 0x4a2f1e, depth: 120 },
  sky: [0x3a372c, 0x8b7750, 0x3a2f20],
  clouds: 0xa8946a,
  fog: { color: 0x665539, near: 42, far: 230 },
  sun: { color: 0xffe3b0, intensity: 2.6, direction: [0.5, 1, 0.25] },
  ambient: { sky: 0xb0a582, ground: 0x5a3a24, intensity: 1.1 },
  below: { kind: "ground", color: 0x4a2f1b, depth: 26 },
  props: [
    { kind: "deadTrees", count: 46, color: 0x453626, distance: [1, 18] },
    { kind: "ferns", count: 50, color: 0x7a6a34, distance: [1, 16] },
    { kind: "rocks", count: 40, color: 0x6a4428, distance: [1, 18] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x74492a, moss: 0x5f5428, gap: 17, height: 24 },
    { kind: "cliffs", color: 0x6b5a48, gap: 60, height: 70, peaks: 0.9 },
  ],
  particles: { color: 0xe8c860, size: 0.06, rise: 0.12 },
};

const DECIMA: Theme = {
  platform: { floor: stone(210, 14, 23, { paving: "ground", stone: 120, markings: 0.25, moss: "#2f4426" }), wall: 0x262c36, depth: 120 },
  sky: [0x0f1830, 0x4a5a86, 0x141c26],
  clouds: 0x7c78a0,
  fog: { color: 0x2c3a56, near: 40, far: 220 },
  sun: { color: 0xc4d6ff, intensity: 2.3, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x92acdc, ground: 0x38423a, intensity: 1.35 },
  below: { kind: "ground", color: 0x202a24, depth: 24 },
  props: [
    { kind: "conifers", count: 60, color: 0x223a34, distance: [3, 24] },
    { kind: "deadTrees", count: 22, color: 0x2c2c34, distance: [1, 14] },
    { kind: "ferns", count: 60, color: 0x3a5a34, distance: [1, 14] },
  ],
  scenery: [{ kind: "cliffs", color: 0x3a4660, gap: 45, height: 60, peaks: 0.9 }],
  /* rain */
  particles: { color: 0xbcd4ff, size: 0.035, rise: -14 },
};

const URA: Theme = {
  platform: { floor: stone(44, 30, 31, { paving: "ground", stone: 120, markings: 0.7, moss: "#6a4d1c" }), wall: 0x6e4a1c, depth: 90 },
  sky: [0x4a5a5e, 0xb39a58, 0x6a4a1e],
  clouds: 0xd2be86,
  fog: { color: 0x8a743c, near: 45, far: 240 },
  sun: { color: 0xfff0c0, intensity: 3, direction: [0.45, 1, 0.3] },
  ambient: { sky: 0xc2bc98, ground: 0x7a4a18, intensity: 1.05 },
  below: { kind: "water", color: 0xb85c10, depth: 40 },
  props: [{ kind: "rocks", count: 50, color: 0x7a6428, distance: [2, 18] }],
  scenery: [
    { kind: "cliffs", color: 0x84702f, moss: 0x9a8a2c, gap: 20, height: 34 },
    { kind: "streams", stream: "steam", color: 0xf5efd8, count: 16, gap: [3, 15], width: 5, height: 20, start: -1 },
  ],
  particles: { color: 0xffe08a, size: 0.05, rise: 0.4 },
};

/* A pale disc between the stars */
const NEXUS_OF_ETERNITY: Theme = {
  platform: { floor: stone(212, 7, 50, { paving: "rings", stone: 190, markings: 0.7, joint: "#4a505a", dirt: 0.45 }), wall: 0x2a2e36, depth: 300, rim: { width: 44, height: 18, color: 0x3a3f4a } },
  sky: [0x020508, 0x0c1a22, 0x04080c],
  clouds: 0x1b2f45,
  hasStars: true,
  fog: { color: 0x0a141b, near: 50, far: 260 },
  sun: { color: 0xd6ecff, intensity: 2.4, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x7fa4c8, ground: 0x2a3038, intensity: 1.1 },
  below: { kind: "void", color: 0x0a1c2c, depth: 1500 },
  props: [
    { kind: "rocks", count: 40, color: 0x2c313a, distance: [0, 5] },
    { kind: "floatingRocks", count: 44, color: 0x262b34, distance: [2, 40] },
    { kind: "crystals", count: 9, color: 0x4ad8ff, distance: [6, 30] },
  ],
  particles: { color: 0x8fe4ff, size: 0.06, rise: 0.15 },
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
  NexusOfEternity: NEXUS_OF_ETERNITY,
} satisfies Record<string, Theme>;
