/*
 * The arenas of the raids. The colors and shapes follow screenshots of the game, but everything is made of simple shapes.
 * The names are those of the encounters in encounters.json.
 */
import { BUSHES, FERNS, GATE, SLABS, TREES } from "./gorseval-tower.ts";
import { CAMP_DEPTH, CAMP_IRON, CAMP_PLANTS, CAMP_ROCKS, CAMP_ROOTS, CAMP_SLABS, CAMP_TREES } from "./sabetha-camp.ts";
import { DEN_GIANT_PLACES, DEN_MIDDLE, DEN_PLANTS, DEN_ROOTS, DEN_TOADSTOOLS, DEN_WALLS } from "./sloth-den.ts";
import { stone, type Theme } from "./theme.ts";
import { URA_OPEN } from "./ura-wall.ts";
import { VALE_BRIARS, VALE_DEPTH, VALE_HALL, VALE_PLANTS, VALE_ROCKS, VALE_SLABS, VALE_TREES } from "./vale-spire.ts";

/* Spirit Vale: a spire of rock with moss over a deep valley full of violet mist, between high cliffs. See vale-spire.ts */
const VALE_GUARDIAN: Theme = {
  platform: { floor: stone(60, 6, 22, { paving: "labyrinth", markings: 0, dirt: 0 }), isFlat: true, wall: 0x35352f, depth: 90 },
  sky: [0x222a3a, 0x5c6175, 0x15161c],
  clouds: 0x8a8c9a,
  far: [{ color: 0x30333f, height: 0.2, isFlat: true }, { color: 0x454959, height: 0.34, isFlat: true }],
  fog: { color: 0x3b3e4f, near: 44, far: 215 },
  sun: { color: 0xfaf0d2, intensity: 1.95, direction: [0.45, 1, 0.3] },
  ambient: { sky: 0x8088ac, ground: 0x3a2f2a, intensity: 0.7 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x2a3118, depth: VALE_DEPTH },
  props: [],
  scenery: [
    { kind: "massif", color: 0x565551, moss: 0x686c22, shade: 0x434a1b, earth: 0x4e4833, vines: 0x5d6a22, rocks: VALE_ROCKS },
    { kind: "slabs", rocks: VALE_SLABS },
    { kind: "briars", color: 0x6b6338, stems: VALE_BRIARS },
    { kind: "old-trees", bark: [0x1d140e, 0x4c382a, 0x75593a], leaves: 0x44521f, height: 62, trees: VALE_TREES },
    { kind: "brick-hall", color: 0x8d5a40, iron: 0x17181b, ...VALE_HALL },
    { kind: "plantings", plants: [
      { kind: "fern", color: 0x66803a, places: VALE_PLANTS.ferns },
      { kind: "palm", color: 0x5a7034, bark: 0x5a4a36, places: VALE_PLANTS.palms },
      { kind: "tree", color: 0x3f5424, places: VALE_PLANTS.trees },
      { kind: "grass", color: 0x7a7e2c, places: VALE_PLANTS.grass },
    ] },
    { kind: "cliffs", color: 0x4d555c, moss: 0x3e4a22, gap: 118, height: 72, stretch: 2, open: [[0.19, 0.31], [0.43, 0.56]] },
  ],
  particles: { color: 0xf2f0b8, size: 0.05, rise: 0.08 },
};

/* A tower of rock that is grown over with ivy, in a gorge between very old trees, with the river of souls far below. It is a cold night there. See gorseval-tower.ts */
const GORSEVAL: Theme = {
  platform: { floor: stone(88, 18, 17, { paving: "island", markings: 0, dirt: 0 }), wall: 0x3c4422, depth: 800 },
  sky: [0x050b12, 0x1b3a48, 0x070d0e],
  clouds: 0x2c5266,
  fog: { color: 0x132a33, near: 46, far: 230 },
  sun: { color: 0x9cc6f0, intensity: 1.15, direction: [0.3, 1, 0.45] },
  ambient: { sky: 0x6296ba, ground: 0x1e2c22, intensity: 0.62 },
  glimmer: 0.07,
  /* the updrafts start on the water, so far below the floor */
  below: { kind: "whirl", color: 0x28506e, depth: 760 },
  props: [],
  scenery: [
    { kind: "old-trees", bark: [0x21140b, 0x5c3f27, 0x8d6a38], leaves: 0x4f6420, height: 72, trees: TREES },
    { kind: "ruined-gate", color: 0x68766a, moss: 0x6c7a34, ...GATE },
    { kind: "slabs", rocks: SLABS },
    { kind: "thicket", color: 0x34461f, flowers: 0xa82a1a, ferns: 0x6aa23c, ground: 0x4a4430, bushes: BUSHES, high: FERNS },
    { kind: "cliffs", color: 0x6f6c6c, moss: 0x38502a, growth: 0.8, gap: 46, height: 60, stretch: 2.4, open: [[0.47, 0.53]], vines: { color: 0x44602e, count: 90 } },
    { kind: "streams", stream: "light", color: 0x9cc4ea, count: 7, gap: [22, 40], width: 6, height: 52, start: -20 },
  ],
  particles: { color: 0x9fd8ff, size: 0.05, rise: 0.12 },
};

/* An octagon of metal plates with rusty wood around it, in a camp that burns, between giant trees in a dark gorge full of smoke. See sabetha-camp.ts */
const SABETHA: Theme = {
  platform: {
    floor: stone(214, 20, 42, { paving: "plates", markings: 0, dirt: 0.2 }),
    isFlat: true, wall: 0x3b4450, depth: 60, rim: { width: 22, height: 10, color: 0x56657a },
  },
  sky: [0x0b0d0c, 0x3a382e, 0x12110d],
  clouds: 0x544836,
  cloudiness: 0.7,
  fog: { color: 0x3d3d35, near: 34, far: 190 },
  sun: { color: 0xc6cfdd, intensity: 1.75, direction: [0.45, 1, 0.3] },
  ambient: { sky: 0x8d8fa6, ground: 0x6b4630, intensity: 1.05 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x2c2e1a, depth: CAMP_DEPTH, patches: { color: 0x3a2f20, amount: 0.4 } },
  props: [],
  scenery: [
    { kind: "massif", color: 0x574d3e, moss: 0x4d5a24, shade: 0x36401b, earth: 0x4a3c2a, vines: 0x4a5a22, rocks: CAMP_ROCKS },
    { kind: "slabs", rocks: CAMP_SLABS },
    { kind: "old-trees", bark: [0x1c120a, 0x54371f, 0x85602f], leaves: 0x3b4a1c, height: 88, trees: CAMP_TREES },
    { kind: "briars", color: 0x553a22, stems: CAMP_ROOTS, isSmooth: true },
    { kind: "iron-camp", iron: 0x2f363d, wood: 0x6d5434, fire: 0xff7a22, ...CAMP_IRON },
    { kind: "plantings", plants: [
      { kind: "fern", color: 0x4c6630, places: CAMP_PLANTS.ferns },
      { kind: "bush", color: 0x63351c, places: CAMP_PLANTS.bushes },
      { kind: "bush", color: 0x46561f, places: CAMP_PLANTS.green },
    ] },
    { kind: "cliffs", color: 0x5a4d40, moss: 0x3a4320, growth: 0.4, gap: 104, height: 78, stretch: 2, vines: { color: 0x37451c, count: 70 } },
  ],
  particles: { color: 0xff8a3c, size: 0.06, rise: 0.9 },
};

/* Salvation Pass: the swamp of the sloth, and the ruined temple of Matthias */
/* A hollow in pale rock full of round holes, with moss, toadstools, a dusty path, and roots above. See sloth-den.ts */
const SLOTHASOR: Theme = {
  platform: { floor: stone(58, 20, 24, { paving: "swamp", middle: [DEN_MIDDLE.x, DEN_MIDDLE.y], markings: 0, dirt: 0 }), wall: 0x3a3428, depth: 40 },
  sky: [0x0a1512, 0x3c6a58, 0x0d1510],
  clouds: 0x5d8a74,
  cloudiness: 0.6,
  fog: { color: 0x1d3a31, near: 18, far: 120 },
  sun: { color: 0xe6f0c4, intensity: 2, direction: [0.3, 1, 0.45] },
  ambient: { sky: 0x6f9a8c, ground: 0x343a1e, intensity: 0.95 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x2b3118, depth: 12 },
  props: [],
  scenery: [
    { kind: "hollow", color: 0x8b8a7c, moss: 0x4d5f28, growth: 0.16, holes: 1.9, isSmooth: true, foot: DEN_WALLS, lean: -2.5, bulge: 3.2, size: 13, vines: { color: 0x44591f, count: 120 }, rim: [{ kind: "trees", color: 0x3c4f1f, count: 46 }, { kind: "ferns", color: 0x4c6a2c, count: 60 }] },
    { kind: "briars", color: 0x4d3a28, stems: DEN_ROOTS, isSmooth: true },
    { kind: "toadstools", color: 0xa32c22, places: DEN_TOADSTOOLS, giants: DEN_GIANT_PLACES },
    { kind: "plantings", plants: [
      { kind: "fern", color: 0x3f7a30, places: DEN_PLANTS.leaves },
      { kind: "fern", color: 0x4c5f26, places: DEN_PLANTS.ferns },
      { kind: "grass", color: 0x4a5f22, places: DEN_PLANTS.grass },
      { kind: "bush", color: 0x6f2c55, places: DEN_PLANTS.flowers },
    ] },
  ],
  particles: { color: 0xd0f060, size: 0.07, rise: 0.15 },
};

const MATTHIAS: Theme = {
  platform: { floor: stone(20, 8, 17, { paving: "rhombs", markings: 0, dirt: 0.2 }), isFlat: true, wall: 0x4a4644, depth: 60, rim: { width: 60, height: 22, color: 0x85817b } },
  sky: [0x5c7488, 0xb9a9a6, 0x4c4640],
  clouds: 0xd8ccc8,
  cloudiness: 0.65,
  far: [{ color: 0x6c5f5c, height: 0.12 }, { color: 0x8a7c7a, height: 0.2 }],
  fog: { color: 0x94827f, near: 42, far: 230 },
  sun: { color: 0xffeadb, intensity: 2.3, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xb3b0b8, ground: 0x4a403a, intensity: 1.0 },
  below: { kind: "ground", color: 0x45492a, depth: 24, patches: { color: 0x54483a, amount: 0.3 } },
  props: [
    { kind: "palms", count: 26, color: 0x4f6630, distance: [11, 40] },
    { kind: "ferns", count: 70, color: 0x566b30, distance: [9, 36] },
    { kind: "rocks", count: 18, color: 0x67605a, distance: [10, 34] },
  ],
  scenery: [
    { kind: "temple", color: 0x827e79, arches: 12, gap: 3.6, iron: 0x26221f, cloth: 0x5e1216 },
    { kind: "ruins", style: "windows", color: 0x5b4337, count: 7, gap: [24, 40] },
    { kind: "ruins", style: "walls", color: 0x6b5a4c, count: 9, gap: [14, 30] },
    { kind: "cliffs", color: 0x625c55, moss: 0x565f33, growth: 0.5, gap: 62, height: 20, peaks: 0.3, rim: [{ kind: "trees", color: 0x47562c, count: 60 }] },
  ],
  particles: { color: 0xffffff, size: 0.05, rise: -0.7 },
};

/* Stronghold of the Faithful: the cathedral of the White Mantle, and its towers above the clouds */
const KEEP_CONSTRUCT: Theme = {
  platform: {
    floor: stone(34, 12, 56, { paving: "meanders", markings: 0, dirt: 0.2 }),
    isFlat: true, wall: 0x4a4c5c, depth: 16,
  },
  sky: [0x0c0a18, 0x2f2748, 0x16121f],
  fog: { color: 0x2a2540, near: 34, far: 190 },
  sun: { color: 0xffeedd, intensity: 2.7, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x9896c8, ground: 0x6a5a5c, intensity: 1.15 },
  below: { kind: "ground", color: 0x5b5a66, depth: 8 },
  props: [
    { kind: "rubble", count: 10, color: 0x767c92, distance: [0.4, 2.2] },
  ],
  scenery: [{ kind: "rotunda", stone: 0x6c7389, niche: 0x5f7f86, gap: 7, bays: 12 }],
  particles: { color: 0xff6fa8, size: 0.06, rise: 0.35 },
};

const XERA: Theme = {
  platform: {
    floor: stone(185, 7, 48, { paving: "marble", markings: 0, dirt: 0.15 }),
    isFlat: true, wall: 0x4d5470, depth: 1700, staves: { tint: [230, 16, 37], width: 2.1, height: 7, ledges: [4.4, 14, 27] }, rim: { width: 40, height: 22, color: 0x555c74 },
  },
  sky: [0x4d4b58, 0x85828f, 0x8c8998],
  clouds: 0x8f5fb4,
  cloudiness: 0.46,
  fog: { color: 0x86838f, near: 60, far: 300 },
  sun: { color: 0xf5efff, intensity: 2.4, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0xa9a8c4, ground: 0x625a70, intensity: 1.1 },
  below: { kind: "clouds", color: 0xaeabb8, depth: 1150 },
  props: [
    { kind: "floatingRocks", count: 16, color: 0x4d5267 },
  ],
  particles: { color: 0xf07cff, size: 0.07, rise: 0.4 },
};

/* Bastion of the Penitent: an overgrown prison */
const CAIRN: Theme = {
  platform: { floor: stone(206, 9, 48, { paving: "emblem", markings: 0, dirt: 0.15 }), isFlat: true, wall: 0x55615a, depth: 170, hanging: { color: 0x4a534f, depth: 0.45 } },
  sky: [0x131d24, 0x46606c, 0x1a221c],
  clouds: 0x5f7f8c,
  fog: { color: 0x54767c, near: 60, far: 250 },
  sun: { color: 0xffe6c0, intensity: 2.1, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x93aab6, ground: 0x4c4c28, intensity: 1 },
  below: { kind: "ground", color: 0x4c5c18, depth: 4200, patches: { color: 0x5e5838, amount: 0.05, size: 16 } },
  /* it floats high above the ground */
  props: [
    { kind: "rocks", count: 60, color: 0x4d565a, distance: [-30, 40] },
    { kind: "palms", count: 70, color: 0x3f6a2c, distance: [-30, 36] },
    { kind: "ferns", count: 60, color: 0x5d8a2a, distance: [-30, 40] },
  ],
  scenery: [
    { kind: "chains", color: 0x333c44, count: 4 },
    { kind: "cliffs", color: 0x434e57, moss: 0x66751f, growth: 0.36, grain: [1, 0.32, 1], gap: 52, height: 46, stretch: 2.1, vines: { color: 0x3c5222, count: 90 }, rim: [{ kind: "ferns", color: 0xa8482c, count: 70 }, { kind: "ferns", color: 0x5f8a2c, count: 60 }, { kind: "palms", color: 0x4f7a2c, count: 16 }] },
  ],
  particles: { color: 0xeef0c0, size: 0.05, rise: 0.06 },
};

const MURSAAT_OVERSEER: Theme = {
  platform: { floor: stone(42, 17, 18, { paving: "grates", stone: 628, corner: [1386, 2730], markings: 0, joint: "#0c0a07", dirt: 0.55 }), isFlat: true, wall: 0x2e2a22, depth: 40, rim: { width: 24, height: 7, color: 0x4a4030 } },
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
  platform: {
    floor: stone(210, 5, 34, { paving: "ground", stone: 60, markings: 0, dirt: 0.2, layers: [
      { colors: ["#4b4843", "#a39f94"], amount: 0.55, size: 8, soft: 0.4, grain: 0.32, height: 175 },
      { colors: ["#66737f", "#8f9ca8"], amount: 0.36, size: 11, soft: 0.6, strength: 0.85, grain: 1.4 },
      { colors: ["#474c53", "#5f656d"], amount: 0.3, size: 13, soft: 0.2, strength: 0.9 },
      { colors: ["#1f1c18", "#443d34"], amount: 0.2, size: 5, soft: 0.4, grain: 0.4, height: 120 },
      { colors: ["#36491c", "#5b7030"], amount: 0.13, size: 6, soft: 0.3, strength: 0.9, grain: 0.25, height: 165 },
    ] }),
    wall: 0x2c3136, depth: 40,
  },
  sky: [0x0b131c, 0x3c5a6e, 0x10161a],
  clouds: 0x54748a,
  fog: { color: 0x33505f, near: 36, far: 190 },
  sun: { color: 0xc9dcf5, intensity: 2.1, direction: [0.4, 1, 0.25] },
  ambient: { sky: 0x7f9ab8, ground: 0x323a30, intensity: 1.1 },
  below: { kind: "ground", color: 0x3c4143, depth: 6, patches: { color: 0x33471c, amount: 0.04, size: 16 } },
  props: [
    { kind: "rocks", count: 26, color: 0x4a525a, distance: [4, 12] },
    { kind: "rubble", count: 20, color: 0x8d9094, distance: [2, 10] },
    { kind: "ferns", count: 50, color: 0x3e6a2c, distance: [3, 14] },
    { kind: "grass", count: 80, color: 0x55702c, distance: [0.5, 8] },
  ],
  scenery: [
    { kind: "spears", color: 0x24211f, rows: 3, depth: 4.2 },
    {
      kind: "bastion", origin: [-4009, 3176], height: 42,
      towers: [[-41, 20], [-42, -28], [-41, 53], [49, 12], [49, -15], [49, -44], [49, 44], [6, 64], [-17, 68], [34, 66], [8, -72], [-17, -72], [34, -70]],
      walls: [
        { at: [53, -1.5], size: [18, 25], arch: [9.5, 14] }, { at: [53, 28], size: [22, 22] }, { at: [53, -30], size: [20, 27] }, { at: [53, 60], size: [22, 18] }, { at: [53, -62], size: [24, 20] },
        { at: [20, 70], size: [20, 24], arch: [7, 10] }, { at: [-6, 72], size: [14, 28] }, { at: [-32, 72], size: [20, 17] },
        { at: [21, -77], size: [18, 25] }, { at: [-5, -77], size: [16, 19], arch: [7, 11] }, { at: [-32, -77], size: [22, 26] },
        { at: [-46, 37], size: [24, 22], arch: [7, 10] }, { at: [-46, -50], size: [34, 24] }, { at: [-66, -4], size: [40, 20], arch: [12, 15] },
      ],
    },
    { kind: "cliffs", color: 0x2d3942, moss: 0x35502a, growth: 0.3, gap: 48, height: 52, stretch: 2, grain: [1, 0.4, 1], vines: { color: 0x35502a, count: 40 } },
  ],
  particles: { color: 0xbfd4ff, size: 0.04, rise: -0.12 },
};

/* Hall of Chains: the domain of Dhuum, with black rocks in a storm */
const SOULLESS_HORROR: Theme = {
  platform: { floor: stone(200, 8, 16, { paving: "windows", markings: 0, dirt: 0.2 }), isFlat: true, wall: 0x0f1618, depth: 170, rim: { width: 26, height: 10, color: 0x18211f } },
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
  sky: [0x101d24, 0x2e4d55, 0x1b3138],
  clouds: 0x4d6c74,
  fog: { color: 0x25444c, near: 40, far: 260 },
  sun: { color: 0xc6e2ef, intensity: 2.2, direction: [-0.6, 1, 0.25] },
  below: { kind: "clouds", color: 0x2b515a, depth: 2120 },
  scenery: [{ kind: "cliffs", color: 0x2c3b45, moss: 0x46562a, growth: 0.24, grain: [1, 0.25, 1], gap: 30, height: 150, peaks: 0.45, stretch: 2.2 }],
};

const DHUUM: Theme = {
  platform: { floor: stone(228, 5, 32, { paving: "star", middle: [15630, 815], markings: 0, dirt: 0.25 }), isFlat: true, wall: 0x0f1615, depth: 30 },
  sky: [0x020606, 0x0d2724, 0x040908],
  fog: { color: 0x0c2322, near: 34, far: 170 },
  sun: { color: 0xc4f7ea, intensity: 2.2, direction: [0.2, 1, 0.3] },
  ambient: { sky: 0x5aa294, ground: 0x1c2b28, intensity: 1.25 },
  below: { kind: "ground", color: 0x131d1c, depth: 10 },
  props: [],
  scenery: [{ kind: "crypt", light: 0x35ffb8 }],
  particles: { color: 0x4dffb0, size: 0.07, rise: 0.5 },
};

/* Mythwright Gambit: the golden cave of the djinn */
const CONJURED_AMALGAMATE: Theme = {
  platform: {
    floor: stone(62, 10, 57, { paving: "arcs", middle: [-4264, -12766], markings: 0, dirt: 0.15 }),
    isFlat: true, wall: 0x6b5434, depth: 150, frieze: { dark: "#7a5a2c", light: "#cdb487" }, rim: { width: 14, height: 5, color: 0xd9b66a },
  },
  sky: [0x5a5290, 0xb692b4, 0x7f7a54],
  clouds: 0xcbb4d8,
  fog: { color: 0x9a8882, near: 50, far: 250 },
  sun: { color: 0xffdf9c, intensity: 3.1, direction: [0.4, 1, 0.4] },
  ambient: { sky: 0xc6b2da, ground: 0x8a6830, intensity: 1.1 },
  below: { kind: "clouds", color: 0x77754a, depth: 1300 },
  props: [
    { kind: "ferns", count: 26, color: 0x7a9a34, distance: [0.4, 3] },
  ],
  scenery: [
    { kind: "hoard", rock: 0x6e5644, gold: 0xe09a1c, open: [0.05, 0.9], falls: { origin: [-3193, -12896], radius: 44, places: [[2.05, 9], [2.62, 20], [3.3, 12], [3.95, 16], [4.5, 8]] } },
    { kind: "cliffs", color: 0x5f4b44, moss: 0xa87820, gap: 58, height: 40, stretch: 1.7 },
    { kind: "streams", stream: "water", color: 0xffd060, count: 9, gap: [55, 57], width: 5, height: 46, start: -22 },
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
  fog: { color: 0x15403f, near: 80, far: 420 },
  sun: { color: 0xffdfae, intensity: 2.6, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x6cb6b0, ground: 0x5a3c20, intensity: 1.15 },
  below: { kind: "water", color: 0x1d6f7a, depth: 420 },
  props: [
    { kind: "vases", count: 8, color: 0xa07430, distance: [68, 72] },
    { kind: "pillars", count: 20, color: 0x1f6a5c, distance: [60, 72] },
  ],
  scenery: [{ kind: "hall", look: { stone: 0x245e55, dark: 0x061817, windows: ["#0b3b36", "#c98a22", "#12564c", "#0b3b36"], storeys: [2, 2], stretch: 1.6 }, gap: 80 }],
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

/*
 * Mount Balrior: a gorge in the volcano of the titans, after pictures of the game. Sandy ground with rust red patches, grass in the south,
 * orange brown rock in the west and north and an orange slope full of broken trunks in the east.
 */
const GREER: Theme = {
  platform: {
    floor: stone(37, 44, 29, { paving: "ground", stone: 120, dirt: 0.4, stains: [{ on: "#60dec0", color: "#1f6a5e", strength: 0.95 }], layers: [
      { colors: ["#3a2e1a", "#5e4a28"], amount: 0.3, size: 8, soft: 0.5, strength: 0.7, grain: 0.8, height: 110 },
      { colors: ["#8a6a34", "#ac8a4c"], amount: 0.3, size: 14, soft: 0.6, strength: 0.7, grain: 0.4 },
      { colors: ["#7a3410", "#ac521a"], amount: (x, y) => (x > -18 && y < 34 ? 0.4 : 0.12), size: 15, soft: 0.35, strength: 0.86, grain: 0.35 },
      { colors: ["#343e0e", "#5e681c"], amount: (x, y) => (y > 24 ? 0.55 : y > 0 && x > 34 ? 0.3 : 0.02), size: 8, soft: 0.2, strength: 0.92, grain: 0.3, height: 150 },
      { colors: ["#6e644c", "#b0a076"], amount: 0.09, size: 0.7, soft: 0.05, strength: 0.85, grain: 0.3, height: 200 },
    ] }),
    wall: 0x5a3418, depth: 60,
  },
  sky: [0x5484a8, 0xc6c2a2, 0x3a2f20],
  clouds: 0xe8e2cc,
  cloudiness: 0.45,
  far: [{ color: 0x8a5228, height: 0.13 }, { color: 0x3a4a34, height: 0.22 }, { color: 0x8c9aa0, height: 0.34 }],
  fog: { color: 0x87866a, near: 60, far: 290 },
  sun: { color: 0xffd28c, intensity: 3.1, direction: [0.55, 0.72, 0.35] },
  ambient: { sky: 0xaab4c0, ground: 0x7a4620, intensity: 1.0 },
  below: { kind: "ground", color: 0x684a22, depth: 10 },
  props: [
    { kind: "grass", count: 500, color: 0x8a7e24, distance: [0.3, 8] },
    { kind: "rocks", count: 40, color: 0x8a5428, distance: [1, 9] },
  ],
  scenery: [
    /* open from the north north east to the south, where the slope is, and a narrow way out in the north */
    { kind: "cliffs", color: 0x875630, moss: 0x55601f, growth: 0.24, grain: [1, 0.18, 1], gap: 12, height: 33, stretch: 2.3, open: [[-0.17, 0.3], [0.7, 0.71]], rim: [{ kind: "conifers", color: 0x29381c, count: 130 }], vines: { color: 0x4c5c1e, count: 70 } },
    { kind: "titan-gorge", slope: [0.81, 1.34], wood: [0.33, 0.68] },
  ],
  particles: { color: 0xe8c060, size: 0.05, rise: 0.12 },
};

/*
 * Mount Balrior: the gorge of the storm, after pictures of the game. Brown gravel, orange rock in the east, dark rock with moss in the west,
 * an open valley in the north and a narrow way in the south.
 */
const DECIMA: Theme = {
  platform: {
    floor: stone(38, 34, 23, { paving: "ground", stone: 120, dirt: 0.4, layers: [
      { colors: ["#2c2618", "#4a4028"], amount: 0.34, size: 9, soft: 0.45, strength: 0.82, grain: 0.8, height: 110 },
      { colors: ["#5c4c2c", "#83704a"], amount: 0.46, size: 1.3, soft: 0.5, strength: 0.7, grain: 0.14, height: 150 },
      { colors: ["#6a3010", "#944a1a"], amount: (x, y) => (x > 14 ? 0.34 : x > -10 && y < -20 ? 0.22 : 0.07), size: 13, soft: 0.45, strength: 0.82, grain: 0.3 },
      { colors: ["#262e0c", "#46521a"], amount: (x) => (x < -34 ? 0.6 : x < -18 ? 0.24 : 0.04), size: 8, soft: 0.25, strength: 0.9, grain: 0.3, height: 140 },
      { colors: ["#5e5640", "#9c906c"], amount: 0.08, size: 0.65, soft: 0.05, strength: 0.85, grain: 0.3, height: 200 },
    ] }),
    wall: 0x3a3020, depth: 60,
  },
  sky: [0x4a6a80, 0xaebcbe, 0x22241c],
  clouds: 0xc4ccc8,
  cloudiness: 0.8,
  far: [{ color: 0x3c4a2c, height: 0.14 }, { color: 0x4c6264, height: 0.25 }, { color: 0x6c848a, height: 0.34 }],
  fog: { color: 0x728890, near: 55, far: 320 },
  /* low in the west, so that the orange rock shines and the other side lies in its shade */
  sun: { color: 0xffd896, intensity: 3, direction: [-0.6, 0.62, 0.3] },
  ambient: { sky: 0x94acb0, ground: 0x46381a, intensity: 1.05 },
  below: { kind: "ground", color: 0x3a3a1c, depth: 10 },
  props: [
    { kind: "grass", count: 420, color: 0x62601e, distance: [0.3, 10] },
    { kind: "rocks", count: 36, color: 0x6c5432, distance: [1, 10] },
  ],
  scenery: [
    { kind: "cliffs", color: 0x9e6a30, grain: [1, 0.45, 1], gap: 8, height: 40, stretch: 1.15, open: [[0.22, 0.81]], rim: [{ kind: "conifers", color: 0x2a3418, count: 50 }] },
    { kind: "cliffs", color: 0x55533a, moss: 0x43541a, growth: 0.62, gap: 9, height: 40, stretch: 1.6, open: [[-0.31, 0.3], [0.68, 0.69]], rim: [{ kind: "conifers", color: 0x1e2a16, count: 80 }], vines: { color: 0x35461a, count: 60 } },
    { kind: "storm-gorge" },
  ],
  particles: { color: 0xd8c890, size: 0.04, rise: 0.1 },
};

/* Mount Balrior: the lair of Ura, after pictures of the game. Yellow sulfur ground with dark stripes, glowing pools, and a drop in the east */
const URA: Theme = {
  platform: {
    floor: stone(46, 68, 33, { paving: "ground", stone: 120, dirt: 0.3, layers: [
      { colors: ["#8a6c0c", "#c49c18"], amount: 0.34, size: 12, soft: 0.6, strength: 0.7, grain: 0.3 },
      { colors: ["#5a440a", "#8c6c12"], amount: 0.2, size: 3.5, soft: 0.5, strength: 0.55, grain: 0.3, height: 120 },
      { colors: ["#2e2006", "#52400e"], amount: (x) => (x < -52 ? 0.55 : 0.02), size: 6, soft: 0.25, strength: 0.9, grain: 0.6, height: 90 },
    ], stains: [{ on: "#ccc4b4", color: "#2a1704", strength: 0.97 }, { on: "#dcd2c0", color: "#3a2206", strength: 0.93 }, { on: "#ded2ba", color: "#6a4c0c", strength: 0.8 }, { on: "#b9e2e0", color: "#d86a10" }] }),
    wall: 0x5c400c, depth: 60,
  },
  sky: [0x2c4256, 0x8a9aa6, 0x3a3420],
  clouds: 0xb0b8ba,
  cloudiness: 0.85,
  far: [{ color: 0x6c5a26, height: 0.06 }, { color: 0x3e5058, height: 0.17 }, { color: 0x647880, height: 0.28 }],
  fog: { color: 0x66767a, near: 60, far: 300 },
  sun: { color: 0xffd45c, intensity: 3.3, direction: [0.5, 0.66, 0.4] },
  ambient: { sky: 0x9aa890, ground: 0x6a4a0a, intensity: 1.0 },
  /* seen from high above */
  below: { kind: "clouds", color: 0x6c7c80, depth: 1000 },
  props: [],
  scenery: [
    { kind: "cliffs", color: 0x8a7c34, moss: 0xc4a010, growth: 0.4, layers: { color: 0x565024, size: 7 }, gap: 16, height: 58, stretch: 1.6, open: [URA_OPEN] },
    { kind: "sulfur-field", open: URA_OPEN },
  ],
  particles: { color: 0xffd860, size: 0.05, rise: 0.4 },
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
