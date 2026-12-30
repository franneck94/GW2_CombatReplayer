/*
 * The arenas of the raids. The colors and shapes follow screenshots of the game, but everything is made of simple shapes.
 * The names are those of the encounters in encounters.json.
 */
import { CAMP_BOULDERS, CAMP_BRIDGES, CAMP_CLIFFS, CAMP_DECKS, CAMP_GREENS, CAMP_MIDDLE, CAMP_TOWERS, CAMP_TREES as BANDIT_TREES, CAMP_WALLS } from "./bandit-camp.ts";
import { KING_GATE, KING_MIDDLE, KING_PEAKS, KING_PLANTS, KING_ROCKS, KING_ROOTS, KING_WALLS } from "./broken-king-hill.ts";
import { CAIRN_DISC, GORGE, GORGE_BOULDERS, GORGE_CHAINS, GORGE_CLIFFS, GORGE_DEPTH, GORGE_PLANTS, GORGE_WATER } from "./cairn-gorge.ts";
import { MAZE_MIDDLE, MAZE_ROCKS, MAZE_RUBBLE, MAZE_WALLS, MAZE_WARDS } from "./eyes-maze.ts";
import { BUSHES, FERNS, GATE, SLABS, TREES } from "./gorseval-tower.ts";
import { HORROR_PEAKS, HORROR_ROCKS, HORROR_ROOTS, HORROR_STREAMS } from "./horror-gorge.ts";
import { landingStreams } from "./landing.ts";
import { isCourtyard } from "./courtyard.ts";
import { ADINA_LAND } from "./lands/adina.ts";
import { DECIMA_LAND } from "./lands/decima.ts";
import { GREER_LAND } from "./lands/greer.ts";
import { PEERLESS_LAND } from "./lands/peerless.ts";
import { SABIR_LAND } from "./lands/sabir.ts";
import { TRAINING_LAND } from "./lands/training.ts";
import { URA_LAND } from "./lands/ura.ts";
import { isPeerlessCourt } from "./scenery/peerless-court.ts";
import { FORT_BOULDERS, FORT_CROWNS, FORT_GATES, FORT_MIDDLE, FORT_PAVINGS, FORT_PLANTS, FORT_ROCKS, FORT_SPIRES, FORT_STAIRS, FORT_TOWERS, FORT_TREES, FORT_WALLS } from "./mantle-fort.ts";
import { TEMPLE_BRICKS, TEMPLE_DEPTH, TEMPLE_PARAPETS, TEMPLE_PLANTS, TEMPLE_PLASTER, TEMPLE_ROCKS, TEMPLE_STAIRS, TEMPLE_TOWERS, TEMPLE_TREES } from "./matthias-temple.ts";
import { HALL_BACKS, HALL_PLANTS, HALL_VAULT, HALL_WALLS } from "./overseer-hall.ts";
import { CAMP_DEPTH, CAMP_IRON, CAMP_PLANTS, CAMP_ROCKS, CAMP_ROOTS, CAMP_SLABS, CAMP_TREES } from "./sabetha-camp.ts";
import { COURT_BASTION, COURT_DEPTH, COURT_FLAGS, COURT_GALLERIES, COURT_GROUND, COURT_PLANTS, COURT_ROCKS, COURT_SPEARS, COURT_SUN, isShadedCourt } from "./samarog-court.ts";
import { DEN_GIANT_PLACES, DEN_MIDDLE, DEN_PLANTS, DEN_ROOTS, DEN_TOADSTOOLS, DEN_WALLS } from "./sloth-den.ts";
import { DAIS_DISC, DAIS_HALL, DAIS_PEAKS, DAIS_ROCKS, DAIS_ROOTS, DAIS_SLABS, DAIS_STREAMS, DAIS_WALLS } from "./soul-dais.ts";
import { spots, stone, type Theme } from "./theme.ts";
import { FALLS, LAKE, mossAt, PARASOLS, rockAt, TRAINING_PLANTS, TRAINING_ROCKS, TRAINING_ROOTS, yellowAt } from "./training-grounds.ts";
import { CASTLE_FRONT, CASTLE_ISLES, CASTLE_ROCKS } from "./twisted-castle.ts";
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
  sun: { color: 0xe6f0c4, intensity: 2.2, direction: [0.3, 1, 0.45] },
  ambient: { sky: 0x7ba698, ground: 0x474e2a, intensity: 1.35 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x2b3118, depth: 12 },
  props: [],
  scenery: [
    { kind: "hollow", color: 0x8b8a7c, moss: 0x4d5f28, growth: 0.16, holes: 1.9, isSmooth: true, foot: DEN_WALLS, lean: -2.5, bulge: 3.2, size: 13, vines: { color: 0x3f541f, count: 170 }, rim: [{ kind: "trees", color: 0x3c4f1f, count: 26 }, { kind: "ferns", color: 0x4c6a2c, count: 60 }] },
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

const BANDIT_TRIO: Theme = {
  platform: { floor: stone(58, 20, 24, { paving: "camp", middle: [CAMP_MIDDLE.x, CAMP_MIDDLE.y], markings: 0, dirt: 0 }), wall: 0x3a3428, depth: 30 },
  sky: [0x4a6478, 0xaab3ae, 0x3a3d2c],
  clouds: 0xd2d2c6,
  cloudiness: 0.5,
  far: [{ color: 0x39464c, height: 0.3 }, { color: 0x55646b, height: 0.44 }],
  fog: { color: 0x6b7670, near: 46, far: 250 },
  sun: { color: 0xffe3b4, intensity: 2.4, direction: [0.5, 1, 0.42] },
  ambient: { sky: 0x93a3a8, ground: 0x4c4630, intensity: 1.2 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x4a5622, depth: 12 },
  props: [],
  scenery: [
    { kind: "stockade", planks: 0x959783, timber: 0x857763, iron: 0x2f2823, rope: 0x9a7c3e, walls: CAMP_WALLS, towers: CAMP_TOWERS, decks: CAMP_DECKS, bridges: CAMP_BRIDGES },
    { kind: "massif", color: 0x6f4037, moss: 0x59642c, shade: 0x46501f, earth: 0x55432f, rocks: CAMP_CLIFFS },
    { kind: "slabs", rocks: CAMP_BOULDERS },
    { kind: "old-trees", bark: [0x20170f, 0x59432e, 0x8a6b48], leaves: 0x475a26, height: 58, clear: 48, trees: BANDIT_TREES },
    { kind: "plantings", plants: CAMP_GREENS },
  ],
  particles: { color: 0xffe9b8, size: 0.05, rise: 0.08 },
};
const MATTHIAS: Theme = {
  platform: { floor: stone(20, 8, 17, { paving: "rhombs", markings: 0, dirt: 0.2 }), isFlat: true, wall: 0x4a4644, depth: 60, rim: { width: 60, height: 22, color: 0x6f7274 } },
  sky: [0x5a7084, 0xa3aab2, 0x4c4a46],
  clouds: 0xbfc4ca,
  cloudiness: 0.65,
  far: [{ color: 0x46525c, height: 0.16 }, { color: 0x64717d, height: 0.3 }],
  fog: { color: 0x7c828a, near: 42, far: 235 },
  sun: { color: 0xfff0dc, intensity: 1.9, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xa4aab6, ground: 0x4a443e, intensity: 1.15 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x353a20, depth: TEMPLE_DEPTH },
  props: [],
  scenery: [
    { kind: "temple", color: 0x868b8d, arches: 12, gap: 4.2, closed: 3, iron: 0x1d1c1c },
    { kind: "massif", color: 0x434b4d, moss: 0x4c5426, shade: 0x39431d, earth: 0x4a3c2c, rocks: TEMPLE_ROCKS },
    { kind: "brickwork", color: 0x9a6647, trim: 0xa8775a, moss: 0x55602c, stone: [3.4, 1.7], walls: TEMPLE_BRICKS },
    { kind: "brickwork", color: 0x9b957f, moss: 0x55602c, stone: [3, 1.6], walls: TEMPLE_PLASTER },
    { kind: "brickwork", color: 0xa29d88, moss: 0x4f5c26, stone: [3.4, 1.2], walls: TEMPLE_STAIRS },
    { kind: "brickwork", color: 0x868b8d, stone: [4.6, 2.4], walls: TEMPLE_PARAPETS },
    { kind: "stockade", planks: 0x4a4238, timber: 0x4a4238, iron: 0x2a2522, rope: 0x4a4238, walls: [], towers: TEMPLE_TOWERS, decks: [], bridges: [] },
    { kind: "old-trees", bark: [0x1f1710, 0x4a3a2a, 0x75614a], leaves: 0x3f4d22, height: 74, trees: TEMPLE_TREES },
    { kind: "plantings", plants: TEMPLE_PLANTS },
  ],
  particles: { color: 0xffffff, size: 0.05, rise: -0.7 },
};

/* Stronghold of the Faithful: the way through the jungle to the fortress of the White Mantle, and what is in it. See mantle-fort.ts */
const ESCORT: Theme = {
  platform: { floor: stone(58, 20, 24, { paving: "road", middle: [FORT_MIDDLE.x, FORT_MIDDLE.y], markings: 0, dirt: 0 }), wall: 0x3a3428, depth: 200 },
  sky: [0x3d5870, 0x8c9ca4, 0x32382a],
  clouds: 0xb9c1c4,
  cloudiness: 0.55,
  far: [{ color: 0x2f3d45, height: 0.24 }, { color: 0x4b5b64, height: 0.36 }],
  fog: { color: 0x55636a, near: 44, far: 240 },
  sun: { color: 0xffe9bf, intensity: 2.2, direction: [0.42, 1, -0.4] },
  ambient: { sky: 0x929ca8, ground: 0x4a4b38, intensity: 1.15 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x3b4420, depth: 12 },
  props: [],
  scenery: [
    { kind: "citadel", color: 0x8c8f92, iron: 0x26282d, gold: 0xa58a2a, cloth: 0x7e1518, roof: 0x4d2a24, walls: FORT_WALLS, towers: FORT_TOWERS, crowns: FORT_CROWNS, pavings: FORT_PAVINGS, stairs: FORT_STAIRS, spires: FORT_SPIRES, gates: FORT_GATES },
    { kind: "massif", color: 0x74402f, moss: 0x505c28, shade: 0x3d481d, earth: 0x4b3a29, rocks: FORT_ROCKS },
    { kind: "slabs", rocks: FORT_BOULDERS },
    { kind: "old-trees", bark: [0x1f160e, 0x523d29, 0x806343], leaves: 0x3c4d20, height: 72, clear: 40, trees: FORT_TREES },
    { kind: "plantings", plants: FORT_PLANTS },
  ],
  particles: { color: 0xffe9b8, size: 0.05, rise: 0.08 },
};

/* Stronghold of the Faithful: the cathedral of the White Mantle, and its towers above the clouds */
const KEEP_CONSTRUCT: Theme = {
  platform: {
    floor: stone(34, 24, 38, { paving: "meanders", markings: 0, dirt: 0 }),
    isFlat: true, wall: 0x4a4c5c, depth: 16,
  },
  sky: [0x0c0a18, 0x2f2748, 0x16121f],
  fog: { color: 0x221f38, near: 40, far: 210 },
  sun: { color: 0xfff0dc, intensity: 2.5, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x8a90cc, ground: 0x5c5150, intensity: 1.05 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x4c4c5c, depth: 8 },
  props: [],
  scenery: [{ kind: "rotunda", stone: 0x757b8f, niche: 0x6a7086, gap: 7, bays: 12 }],
  particles: { color: 0xff6fa8, size: 0.06, rise: 0.35 },
};

/* The parts of the fortress that Xera tore apart, in a violet dusk */
const TWISTED_CASTLE: Theme = {
  platform: { floor: stone(230, 9, 36), isFlat: true, wall: 0x3a3a48, depth: 200 },
  sky: [0x26294a, 0x7a7196, 0x37324a],
  clouds: 0xa98d9a,
  cloudiness: 0.72,
  far: [{ color: 0x3a3452, height: 0.14 }, { color: 0x574e70, height: 0.24 }],
  fog: { color: 0x474664, near: 55, far: 330 },
  sun: { color: 0xdcdcff, intensity: 2.3, direction: [-0.5, 1, 0.35] },
  ambient: { sky: 0x8389c8, ground: 0x4a3e4c, intensity: 1.2 },
  glimmer: 0.09,
  below: { kind: "clouds", color: 0x6a5f80, depth: 4200 },
  props: [{ kind: "floatingRocks", count: 26, color: 0x4a485c }],
  scenery: [
    { kind: "isles", stone: 0x6c6a80, moss: 0x474f2c, glow: 0xc9a2ff, ...CASTLE_ISLES },
    { kind: "citadel", color: 0x5f5f78, iron: 0x24242c, gold: 0x8f7a30, cloth: 0x7e1518, roof: 0x452a30, ...CASTLE_FRONT },
    { kind: "massif", color: 0x43465c, moss: 0x4a4a34, shade: 0x33362a, earth: 0x4a3c36, rocks: CASTLE_ROCKS },
  ],
  particles: { color: 0xc79cff, size: 0.07, rise: 0.4 },
};

const XERA: Theme = {
  platform: {
    floor: stone(185, 7, 48, { paving: "marble", markings: 0, dirt: 0.15 }),
    isFlat: true, wall: 0x4d5470, depth: 1700, staves: { tint: [222, 8, 35], width: 3.4, height: 4.6, ledges: [1.1, 6.6, 18, 31] }, frieze: { dark: "#2a2e38", light: "#7f8795" }, rim: { width: 46, height: 20, color: 0x3d434e },
  },
  sky: [0x4a5468, 0x777a86, 0x6d6c78],
  clouds: 0xa9a2b8,
  cloudiness: 0.62,
  fog: { color: 0x706f7c, near: 70, far: 330 },
  sun: { color: 0xf2efff, intensity: 1.9, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x959cba, ground: 0x5b5564, intensity: 1 },
  glimmer: 0.09,
  below: { kind: "clouds", color: 0x84838f, depth: 1150 },
  props: [
    { kind: "floatingRocks", count: 16, color: 0x4d5267 },
  ],
  particles: { color: 0xf07cff, size: 0.07, rise: 0.4 },
};

/* Bastion of the Penitent: an overgrown prison */
const CAIRN: Theme = {
  platform: { floor: stone(48, 6, 34, { paving: "emblem", markings: 0, dirt: 0.12 }), isFlat: true, wall: 0x3f463f, depth: 190, hanging: { color: 0x363d3b, depth: 0.12 } },
  sky: [0x18242d, 0x52727c, 0x141b18],
  clouds: 0x6a8a94,
  fog: { color: 0x3a525a, near: 40, far: 215 },
  sun: { color: 0xffe9b8, intensity: 1.9, direction: [0.42, 1, 0.3] },
  ambient: { sky: 0x86a0aa, ground: 0x3c3a22, intensity: 0.95 },
  glimmer: 0.09,
  below: { kind: "ground", color: 0x2c3014, depth: GORGE_DEPTH },
  props: [],
  scenery: [
    { kind: "valley", ground: GORGE, moss: [0x343b15, 0x545d20], rock: 0x424c50, gravel: 0x4e4234, shore: -1335, shade: CAIRN_DISC.radius },
    { kind: "waters", color: 0x2c424b, pools: GORGE_WATER, flow: [-0.1, 0.55], opacity: 0.8 },
    { kind: "chains", color: 0x23282c, lines: GORGE_CHAINS },
    { kind: "massif", color: 0x39454d, moss: 0x5d6820, shade: 0x47521c, earth: 0x4a4430, vines: 0x5b7030, rocks: GORGE_CLIFFS },
    { kind: "slabs", rocks: GORGE_BOULDERS },
    { kind: "plantings", plants: GORGE_PLANTS },
  ],
  particles: { color: 0xeef0c0, size: 0.05, rise: 0.06 },
};
const MURSAAT_OVERSEER: Theme = {
  platform: { floor: stone(42, 17, 18, { paving: "grates", stone: 628, corner: [1386, 2730], markings: 0, joint: "#0c0a07", dirt: 0.55 }), isFlat: true, wall: 0x2e2a22, depth: 40, rim: { width: 24, height: 7, color: 0x3b3426 } },
  sky: [0x1b2e38, 0x5a8088, 0x141a1a],
  clouds: 0x7a9ca0,
  fog: { color: 0x2a4044, near: 36, far: 190 },
  sun: { color: 0xeef2dc, intensity: 2.3, direction: [0.22, 1, 0.2] },
  ambient: { sky: 0x93b0b6, ground: 0x5a5140, intensity: 1.3 },
  glimmer: 0.24,
  below: { kind: "ground", color: 0x2c2a22, depth: 14 },
  props: [
    { kind: "rubble", count: 22, color: 0x4d473c, distance: [2, 8] },
    { kind: "rocks", count: 10, color: 0x4b4a44, distance: [4, 9] },
    { kind: "ferns", count: 26, color: 0x44682c, distance: [2, 9] },
    { kind: "grass", count: 90, color: 0x46602a, distance: [0.5, 9] },
  ],
  scenery: [
    { kind: "brickwork", color: 0x6b6252, trim: 0x7c7360, moss: 0x4b5a28, stone: [2.6, 1.2], walls: HALL_WALLS },
    { kind: "brickwork", color: 0x25221d, stone: [4.2, 2.4], walls: HALL_BACKS },
    { kind: "vault", brick: [32, 12, 33], slab: [36, 14, 44], rib: 0x50575a, ivy: 0x4c6e22, ...HALL_VAULT },
    { kind: "plantings", plants: HALL_PLANTS },
    { kind: "veil", color: 0xb9c8d2, height: 3.2, opacity: 0.42 },
    { kind: "eye", height: 9.5, size: 5 },
  ],
  particles: { color: 0xffd98a, size: 0.05, rise: 0.15 },
};
const SAMAROG: Theme = {
  platform: {
    floor: stone(210, 6, 23, { paving: "yard", markings: 0, dirt: 0 }),
    isFlat: true, wall: 0x33383a, depth: 1500,
  },
  sky: [0x1a2830, 0x7f9aa6, 0x1d282d],
  clouds: 0x8ba3ae,
  fog: { color: 0x5f7c88, near: 46, far: 235 },
  sun: { color: 0xfff0dc, intensity: 2.3, direction: COURT_SUN },
  ambient: { sky: 0x9db6cf, ground: 0x4a4a40, intensity: 1 },
  glimmer: 0.14,
  below: { kind: "ground", color: 0x20261f, depth: COURT_DEPTH, ground: COURT_GROUND },
  props: [],
  scenery: [
    { kind: "valley", ground: COURT_GROUND, moss: [0x2b351a, 0x42502a], rock: 0x3a4246, gravel: 0x33312c, shore: -1900, shade: 0 },
    { kind: "spears", color: 0x3b302a, bronze: 0x9a8a68, wood: 0x4a3a2e, rows: 5, depth: 8.5, outline: COURT_SPEARS },
    { kind: "flagstones", color: 0xa9a9a4, places: COURT_FLAGS, isShaded: isShadedCourt },
    { kind: "bastion", ...COURT_BASTION },
    { kind: "brickwork", color: 0x4c5355, trim: 0x5c6365, moss: 0x3d4c24, stone: [4.2, 2], walls: COURT_GALLERIES },
    { kind: "massif", color: 0x333c42, moss: 0x3f4f22, shade: 0x33401d, earth: 0x35322a, rocks: COURT_ROCKS },
    { kind: "plantings", plants: COURT_PLANTS },
  ],
  particles: { color: 0xbfd4ff, size: 0.04, rise: -0.12 },
};

/* Hall of Chains: the domain of Dhuum. Dark rocks in cold green mist, with rivers of souls between them. See horror-gorge.ts */
const SOULLESS_HORROR: Theme = {
  platform: { floor: stone(200, 8, 12, { paving: "windows", markings: 0, dirt: 0 }), isFlat: true, wall: 0x0c1213, depth: 170, rim: { width: 26, height: 10, color: 0x141c1a } },
  sky: [0x1b3338, 0x35585d, 0x23454a],
  clouds: 0x4a6e74,
  cloudiness: 0.45,
  far: [{ color: 0x24444a, height: 0.4 }, { color: 0x2c5056, height: 0.62 }],
  fog: { color: 0x294d53, near: 30, far: 190 },
  sun: { color: 0xcfeff0, intensity: 1.9, direction: [0.3, 1, 0.35] },
  ambient: { sky: 0x78a8b0, ground: 0x24302c, intensity: 1.05 },
  glimmer: 0.18,
  below: { kind: "clouds", color: 0x27494f, depth: 1700 },
  props: [],
  scenery: [
    { kind: "massif", color: 0x26343a, moss: 0x5f7178, shade: 0x33444a, earth: 0x2a3236, rocks: HORROR_ROCKS },
    { kind: "slabs", rocks: HORROR_PEAKS },
    { kind: "briars", color: 0x4c4238, isSmooth: true, stems: HORROR_ROOTS },
    { kind: "soul-streams", color: 0x4aa9c4, streams: HORROR_STREAMS },
  ],
  particles: { color: 0xffffff, size: 0.075, rise: -0.9 },
};

const RIVER: Theme = {
  ...SOULLESS_HORROR,
  far: undefined,
  fog: { color: 0x2b4f55, near: 45, far: 290 },
  sun: { color: 0xc6e2ef, intensity: 2.2, direction: [-0.6, 1, 0.25] },
  ambient: { sky: 0x78a8b0, ground: 0x24302c, intensity: 1.2 },
  below: { kind: "clouds", color: 0x2b515a, depth: 2120 },
  scenery: [
    { kind: "cliffs", color: 0x2c3b45, moss: 0x46562a, growth: 0.24, grain: [1, 0.25, 1], gap: 30, height: 150, peaks: 0.45, stretch: 2.2 },
    { kind: "soul-streams", color: 0x4aa9c4, streams: landingStreams(-817).map((line) => ({ line, width: 210 })) },
  ],
};

/* The Broken King: a hill of snow before the gate of a fortress, at night. See broken-king-hill.ts */
const STATUE_OF_ICE: Theme = {
  platform: { floor: stone(212, 24, 54, { paving: "snowHill", middle: [KING_MIDDLE.x, KING_MIDDLE.y], markings: 0, dirt: 0 }), wall: 0x2a363c, depth: 120 },
  sky: [0x0a1518, 0x254244, 0x12262a],
  clouds: 0x34565a,
  cloudiness: 0.55,
  far: [{ color: 0x1a3336, height: 0.34 }, { color: 0x203c40, height: 0.55 }],
  fog: { color: 0x1f3a3d, near: 34, far: 190 },
  sun: { color: 0xc4dcf4, intensity: 1.9, direction: [0.35, 1, 0.5] },
  ambient: { sky: 0x7ba2bd, ground: 0x2c3438, intensity: 0.95 },
  glimmer: 0.13,
  below: { kind: "clouds", color: 0x1d383b, depth: 1500 },
  props: [],
  scenery: [
    { kind: "massif", color: 0x2e3a42, moss: 0x8299ae, shade: 0x5b7084, earth: 0x4a5661, rocks: KING_ROCKS },
    { kind: "slabs", rocks: KING_PEAKS },
    { kind: "gatehouse", tint: [205, 9, 22], trim: 0x6c7a80, embers: 0x9a5a34, ...KING_GATE },
    { kind: "brickwork", color: 0x3a464b, trim: 0x5b696f, moss: 0x5d6d7b, stone: [2.2, 1], walls: KING_WALLS },
    { kind: "briars", color: 0x3f3730, isSmooth: true, stems: KING_ROOTS },
    { kind: "plantings", plants: KING_PLANTS },
  ],
  particles: { color: 0xeaf4ff, size: 0.07, rise: -0.7 },
};

/* The Eater of Souls: a round dais before a ruined hall. See soul-dais.ts */
const STATUE_OF_DEATH: Theme = {
  platform: { floor: stone(212, 13, 22, { paving: "soulDais", markings: 0, dirt: 0 }), isFlat: true, wall: 0x232c31, depth: 330 },
  sky: [0x16302d, 0x3a635a, 0x21423c],
  clouds: 0x507a70,
  cloudiness: 0.5,
  far: [{ color: 0x27453e, height: 0.38 }, { color: 0x31534b, height: 0.6 }],
  fog: { color: 0x2c4e4a, near: 40, far: 215 },
  sun: { color: 0xe2f1ea, intensity: 2, direction: [0.55, 1, 0.35] },
  ambient: { sky: 0x86adb0, ground: 0x2e3632, intensity: 1.05 },
  glimmer: 0.17,
  below: { kind: "clouds", color: 0x294947, depth: 2100 },
  props: [],
  scenery: [
    { kind: "dais", color: 0x39444c, trim: 0x7e8d97, place: [DAIS_DISC.x, DAIS_DISC.y], ...DAIS_SLABS },
    { kind: "gatehouse", tint: [205, 9, 26], trim: 0x6d7a7e, embers: 0xa8683c, ...DAIS_HALL },
    { kind: "brickwork", color: 0x44514f, trim: 0x65736f, moss: 0x5c6f5a, stone: [2.6, 1.2], walls: DAIS_WALLS },
    { kind: "massif", color: 0x35413f, moss: 0x7d9191, shade: 0x475a56, earth: 0x3b4441, rocks: DAIS_ROCKS },
    { kind: "slabs", rocks: DAIS_PEAKS },
    { kind: "briars", color: 0x4c4238, isSmooth: true, stems: DAIS_ROOTS },
    { kind: "soul-streams", color: 0x4fb0c0, streams: DAIS_STREAMS },
  ],
  particles: { color: 0xeaf8f4, size: 0.06, rise: -0.4 },
};

/* The Eyes of Judgment and Fate: ruins in the dark. See eyes-maze.ts */
const STATUE_OF_DARKNESS: Theme = {
  platform: { floor: stone(38, 24, 38, { paving: "maze", middle: [MAZE_MIDDLE.x, MAZE_MIDDLE.y], markings: 0, dirt: 0 }), wall: 0x2a2420, depth: 160 },
  sky: [0x03060e, 0x0f1c30, 0x050810],
  clouds: 0x1a2a44,
  fog: { color: 0x0a1220, near: 24, far: 130 },
  sun: { color: 0xffe2b0, intensity: 1.45, direction: [0.3, 1, 0.4] },
  ambient: { sky: 0x6474b8, ground: 0x2f2826, intensity: 0.7 },
  glimmer: 0.1,
  below: { kind: "ground", color: 0x1c1815, depth: 60 },
  props: [],
  scenery: [
    { kind: "massif", color: 0x2c2d33, moss: 0x33363a, shade: 0x24272c, earth: 0x2c2723, rocks: MAZE_ROCKS },
    { kind: "brickwork", color: 0x6a5f50, trim: 0x7d715f, stone: [1.5, 0.7], walls: MAZE_WALLS },
    { kind: "slabs", rocks: MAZE_RUBBLE },
    { kind: "wards", color: 0x3f6cff, places: MAZE_WARDS },
  ],
  particles: { color: 0x9fb8ff, size: 0.05, rise: 0.12 },
};

const DHUUM: Theme = {
  platform: { floor: stone(160, 11, 25, { paving: "star", middle: [15630, 815], markings: 0, dirt: 0.25 }), isFlat: true, wall: 0x0f1615, depth: 110 },
  sky: [0x020606, 0x071412, 0x030706],
  fog: { color: 0x0c2322, near: 34, far: 170 },
  sun: { color: 0xc4f7ea, intensity: 2.2, direction: [0.2, 1, 0.3] },
  ambient: { sky: 0x5aa294, ground: 0x1c2b28, intensity: 1.25 },
  below: { kind: "nothing", color: 0x131d1c, depth: 110 },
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
  sky: [0x6a5a98, 0xbd9ac0, 0x8f8290],
  clouds: 0xcbb4d8,
  fog: { color: 0xa88a80, near: 60, far: 330 },
  sun: { color: 0xffdf9c, intensity: 3.1, direction: [0.4, 1, 0.4] },
  ambient: { sky: 0xc6b2da, ground: 0x8a6830, intensity: 1.1 },
  below: { kind: "clouds", color: 0x857a72, depth: 1800, reach: 190 },
  props: [],
  scenery: [{ kind: "treasure-cave" }],
  particles: { color: 0xffd76a, size: 0.06, rise: 0.12 },
};

/* Platforms of gold and glass, carried by jets of water in a dark cave. Orange light falls on some of the violet rocks. */
const TWIN_LARGOS: Theme = {
  platform: {
    floor: stone(230, 30, 22, { paving: "scrollwork", markings: 0, dirt: 0.22 }),
    isFlat: true, wall: 0x7d5a2a, depth: 112, band: { color: 0x2d4a96, height: 46 }, rim: { width: 10, height: 3, color: 0x9c7436 },
  },
  sky: [0x06060c, 0x14142a, 0x05060a],
  clouds: 0x1c1a34,
  cloudiness: 0.25,
  fog: { color: 0x131430, near: 60, far: 420 },
  sun: { color: 0xe6e2ff, intensity: 2.5, direction: [0.8, 1, 0.4] },
  ambient: { sky: 0x8a8cd0, ground: 0x4a3830, intensity: 1.2 },
  below: { kind: "water", color: 0x0b0d1c, depth: 60, reach: 240, glint: 0.12 },
  props: [],
  scenery: [{ kind: "largos-cave" }],
  particles: { color: 0x9fc4ff, size: 0.05, rise: 0.12 },
};

/* The star of platforms in the hall of Qadim, above a whirl of turquoise water */
const QADIM: Theme = {
  platform: {
    floor: stone(212, 48, 34, { paving: "wheel", middle: [0, 0], markings: 0, dirt: 0.1 }),
    isFlat: true, wall: 0xa3ada6, depth: 129,
  },
  sky: [0x081c20, 0x1c5250, 0x0c2c2e],
  clouds: 0x2f6a68,
  cloudiness: 0.2,
  fog: { color: 0x124a4a, near: 110, far: 640 },
  sun: { color: 0xffe9c8, intensity: 2.5, direction: [0.4, 1, 0.3] },
  ambient: { sky: 0x8ccfc8, ground: 0x2f6a68, intensity: 1.35 },
  below: { kind: "whirl", color: 0x137d77, depth: 2621, reach: 166 },
  props: [],
  scenery: [{ kind: "djinn-court", middle: [-7418, 12078, -4756] }],
  particles: { color: 0x9fe8dc, size: 0.07, rise: 0.5 },
};

/*
 * The Key of Ahdashim: a basin of pale brown sand between high cliffs, after the map and pictures of the game. Columns of basalt stand around
 * the hexagon, and the dark crystal of Qadim breaks through the palace above.
 */
const ADINA: Theme = {
  platform: { floor: stone(17, 40, 25, { paving: "hexagons", stone: 118, markings: 0.3, joint: "#120a07" }), isFlat: true, wall: 0x3a2118, depth: 330 },
  sky: [0x5c4c68, 0xb8847a, 0x8a5c4c],
  clouds: 0xd8a898,
  fog: { color: 0x947060, near: 55, far: 300 },
  sun: { color: 0xffe2c0, intensity: 3, direction: [-0.35, 1, 0.45] },
  ambient: { sky: 0xc8a8b4, ground: 0x8a5c44, intensity: 1.05 },
  below: { kind: "ground", color: 0xa88262, depth: 240 },
  props: [],
  scenery: [
    {
      kind: "highland", land: ADINA_LAND, flat: [{ at: [0, 0], reach: 2000, up: -183 }, { at: [1130, 1440], reach: 420, up: -160 }], rock: [0x54443e, 0x8c7466], ground: [0xa27c60, 0xba9474], ledge: 6, blocks: { count: 2.4, size: 9 }, cover: { color: 0x5a6426, amount: 0.2, size: 7 },
      zones: [
        { at: [0, -4300], reach: 1900, rock: [0x4e2a20, 0x82503c] },
        { at: [-4200, -2600], reach: 1700, rock: [0x4a261c, 0x784232] },
        { at: [3300, 2900], reach: 1700, rock: [0x4c281e, 0x7c4836] },
        { at: [-1500, 4300], reach: 1300, rock: [0x54281c, 0x8c4c34] },
        /* dark gravel, where nothing covers the ground */
        { at: [1900, 1500], reach: 950, ground: [0x2c1e18, 0x4e362a] },
        { at: [700, 2500], reach: 800, ground: [0x2c1e18, 0x4e362a] },
        { at: [2500, -900], reach: 620, ground: [0x35241c, 0x5a4032] },
        { at: [3000, -2600], reach: 500, ground: [0x35241c, 0x5a4032] },
        { at: [-1500, 2100], reach: 500, ground: [0x35241c, 0x5a4032] },
      ],
    },
    { kind: "basalt-basin", land: ADINA_LAND },
  ],
  particles: { color: 0xffd9a8, size: 0.05, rise: 0.1 },
};

/* A palace under dusty rose haze. The platforms float high above its court, and smooth cliffs of sandstone are around it. */
const SABIR: Theme = {
  platform: { floor: stone(214, 56, 35, { paving: "mosaic", stone: 118, markings: 0, dirt: 0.25 }), isFlat: true, wall: 0x3c2e26, depth: 30, hanging: { color: 0x46362a, depth: 0.37 } },
  sky: [0x3a2442, 0x8a5e62, 0x6a4a48],
  clouds: 0x94707c,
  fog: { color: 0x7a5654, near: 50, far: 330 },
  sun: { color: 0xffe2cc, intensity: 2.8, direction: [0.4, 1, 0.35] },
  ambient: { sky: 0xb8a0b8, ground: 0x7a5040, intensity: 1.15 },
  /* the palace has its own ground */
  below: { kind: "ground", color: 0x4a3830, depth: 4300 },
  props: [],
  scenery: [{ kind: "highland", land: SABIR_LAND, rock: [0x784a34, 0xac7450], ground: [0x74482e, 0x9c6a46], ledge: 0, isSmooth: true, blocks: { count: 0.5, size: 20, shape: "bulges" }, bottom: -1800, isFree: isCourtyard }],
  particles: { color: 0xd07cff, size: 0.07, rise: 0.4 },
};
/** Higher up the palace disappears in the haze. */
export const SABIR_HEIGHTS: Theme = { ...SABIR, sky: [0x3a2442, 0x7a5462, 0x64485a], clouds: 0x8e6a7a, cloudiness: 0.7, fog: { color: 0x6c4c58, near: 38, far: 170 }, scenery: [] };

/* A palace court in warm haze below violet clouds */
const QADIM_THE_PEERLESS: Theme = {
  platform: { floor: stone(214, 50, 35, { paving: "mosaic", stone: 118, markings: 0, dirt: 0.3 }), isFlat: true, wall: 0x6a5a48, depth: 4 },
  sky: [0x2c1640, 0x80544c, 0x4a3230],
  clouds: 0x744078,
  cloudiness: 0.6,
  fog: { color: 0x6e4a40, near: 60, far: 340 },
  sun: { color: 0xffdcb4, intensity: 2.9, direction: [0.35, 1, 0.08] },
  ambient: { sky: 0xb4a0c0, ground: 0x7a543c, intensity: 1.1 },
  below: { kind: "ground", color: 0x54463a, depth: 720 },
  props: [],
  scenery: [
    { kind: "highland", land: PEERLESS_LAND, rock: [0x784a30, 0xb07448], ground: [0x74502e, 0xa87844], ledge: 0, isSmooth: true, blocks: { count: 1, size: 16, shape: "bulges" }, cover: { color: 0x55642a, amount: 0.1, size: 9 }, isFree: isPeerlessCourt },
    { kind: "peerless-court", land: PEERLESS_LAND },
  ],
  particles: { color: 0xe0a0ff, size: 0.06, rise: 0.3 },
};

/*
 * Mount Balrior: a gorge in the volcano of the titans, after pictures of the game. Sandy ground with rust red patches, grass in the south,
 * orange brown rock in the west and north and an orange slope full of broken trunks in the east.
 */
const GREER_RUST = spots([13654, -5697], [14369, -7108], [[-150, 1100, 1000], [1000, 1700, 800], [500, 2100, 500], [2300, -300, 1100], [2600, 600, 900], [2500, -1200, 700], [2300, 3100, 700], [0, 3300, 600]]);
const GREER_MUD = spots([13654, -5697], [14369, -7108], [[-200, -500, 700], [250, -100, 900], [500, -700, 600], [0, 2700, 900], [1500, 700, 700]]);
const GREER_SAND = spots([13654, -5697], [14369, -7108], [[-500, 200, 1100], [300, -900, 1100], [900, -300, 900], [-700, 2800, 900], [1100, 2900, 800]]);
const GREER: Theme = {
  platform: {
    floor: stone(37, 44, 29, { paving: "ground", stone: 120, dirt: 0.4, layers: [
      { colors: ["#7c6844", "#b0966a"], amount: (x, y) => 0.12 + GREER_SAND(x, y) * 0.75, size: 11, soft: 0.6, strength: 0.75, grain: 0.4 },
      { colors: ["#2e2416", "#574528"], amount: (x, y) => 0.18 + GREER_MUD(x, y) * 0.75, size: 8, soft: 0.4, strength: 0.82, grain: 0.8, height: 110 },
      { colors: ["#743c10", "#a2601f"], amount: (x, y) => GREER_RUST(x, y) * 0.68, size: 12, soft: 0.5, strength: 0.8, grain: 0.3 },
      { colors: ["#343e0e", "#5e681c"], amount: (x, y) => (y > 24 ? 0.5 : GREER_MUD(x, y) * 0.3), size: 6, soft: 0.2, strength: 0.92, grain: 0.3, height: 150 },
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
    {
      kind: "highland", land: GREER_LAND, rock: [0x5e432a, 0x9a744a], ground: [0x5a4428, 0x8c6c40], ledge: 5, blocks: { count: 3.4, size: 8 }, cover: { color: 0x4e5628, amount: 0.12, size: 7 },
      zones: [
        /* the slopes in the east */
        { at: [4300, 600], reach: 3300, rock: [0x7e4a1c, 0xb87a38], ground: [0x9a5420, 0xcfa468] },
        { at: [2600, -4000], reach: 2100, rock: [0x7e4a1c, 0xb87a38], ground: [0x9a5420, 0xc08a4c] },
        /* sinter behind the pool */
        { at: [3000, 3100], reach: 700, rock: [0x9c8e74, 0xd6cbb0] },
        { at: [900, 4300], reach: 1500, ground: [0x3e4718, 0x6e7a2a] },
      ],
    },
    { kind: "titan-gorge", land: GREER_LAND },
  ],
  particles: { color: 0xe8c060, size: 0.05, rise: 0.12 },
};

/*
 * Mount Balrior: the gorge of the storm, after pictures of the game. Brown gravel, orange rock in the east, dark rock with moss in the west,
 * an open valley in the north and a narrow way in the south.
 */
const DECIMA_RUST = spots([-10358, 12783], [-10215, 13014], [[2050, 800, 900], [1500, -1750, 600], [2300, -1300, 600]]);
const DECIMA_GRASS = spots([-10358, 12783], [-10215, 13014], [[-2300, -1000, 1000], [-2200, 500, 900], [-1700, -2500, 1000], [-600, -3100, 900], [-1700, 1700, 700]]);
const DECIMA: Theme = {
  platform: {
    floor: stone(32, 24, 18, { paving: "ground", stone: 120, dirt: 0.4, layers: [
      { colors: ["#241d18", "#40342a"], amount: 0.62, size: 9, soft: 0.45, strength: 0.88, grain: 0.8, height: 110 },
      { colors: ["#28323a", "#47545c"], amount: 0.34, size: 7, soft: 0.35, strength: 0.8, grain: 0.5, height: 90 },
      { colors: ["#4c402e", "#7a6a50"], amount: 0.2, size: 3, soft: 0.5, strength: 0.6, grain: 0.3, height: 150 },
      { colors: ["#5e3c1c", "#86582c"], amount: (x, y) => DECIMA_RUST(x, y) * 0.75, size: 8, soft: 0.6, strength: 0.75, grain: 0.35 },
      { colors: ["#262e0c", "#46521a"], amount: (x, y) => DECIMA_GRASS(x, y) * 0.8 + 0.02, size: 7, soft: 0.25, strength: 0.9, grain: 0.3, height: 140 },
      { colors: ["#5e5640", "#9c906c"], amount: 0.06, size: 0.65, soft: 0.05, strength: 0.85, grain: 0.3, height: 200 },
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
    {
      kind: "highland", land: DECIMA_LAND, rock: [0x6a4a2c, 0xa87c4c], ground: [0x33291c, 0x5c4a30], ledge: 6, blocks: { count: 3, size: 10 },
      zones: [
        /* the mountain in the east, with red rubble below it */
        { at: [6200, 200], reach: 3000, rock: [0x7e5630, 0xb48a50], ground: [0x8a6234, 0xb28a4c] },
        { at: [3600, 1500], reach: 900, rock: [0x5c2e1c, 0x8c4a2c], ground: [0x5c2e1c, 0x8c4a2c] },
        /* the one in the west is dark and green */
        { at: [-5400, -900], reach: 2900, rock: [0x3a3626, 0x625c3e], ground: [0x343a18, 0x59602a] },
        { at: [-2600, 5200], reach: 2600, ground: [0x3e4420, 0x6e6c36] },
        { at: [-1500, -5600], reach: 2600, ground: [0x3e4420, 0x646a34] },
        { at: [-2350, -900], reach: 700, ground: [0x3a4018, 0x5e642a] },
        { at: [-2400, 900], reach: 800, ground: [0x3a4018, 0x5e642a] },
        /* round orange rocks below it */
        { at: [-2600, -200], reach: 520, rock: [0x8a5a38, 0xb8845a] },
        { at: [-2300, 1300], reach: 620, rock: [0x8a5a38, 0xb8845a] },
        { at: [-2050, -3300], reach: 700, rock: [0x8a5a38, 0xb8845a] },
      ],
    },
    { kind: "storm-gorge", land: DECIMA_LAND },
  ],
  particles: { color: 0xd8c890, size: 0.04, rise: 0.1 },
};

/* Mount Balrior: the lair of Ura, after pictures of the game. Yellow sulfur ground with dark stripes, glowing pools, and a drop in the east */
const URA: Theme = {
  platform: {
    floor: stone(47, 50, 30, { paving: "ground", stone: 120, dirt: 0.3, layers: [
      { colors: ["#7c6c24", "#aa9434"], amount: 0.34, size: 12, soft: 0.6, strength: 0.7, grain: 0.3 },
      { colors: ["#5a440a", "#8c6c12"], amount: 0.2, size: 3.5, soft: 0.5, strength: 0.55, grain: 0.3, height: 120 },
      { colors: ["#2e2006", "#52400e"], amount: (x) => (x < -52 ? 0.55 : 0.02), size: 6, soft: 0.25, strength: 0.9, grain: 0.6, height: 90 },
    ], stains: [{ on: "#ccc4b4", color: "#2a1704", strength: 0.97 }, { on: "#dcd2c0", color: "#3a2206", strength: 0.93 }, { on: "#ded2ba", color: "#6a4c0c", strength: 0.8 }, { on: "#b9e2e0", color: "#d86a10" }] }),
    wall: 0x5c400c, depth: 60,
  },
  sky: [0x2c4256, 0x8a9aa6, 0x3a3420],
  clouds: 0xb0b8ba,
  cloudiness: 0.85,
  far: [{ color: 0x6c5a26, height: 0.06 }, { color: 0x3e5058, height: 0.17 }, { color: 0x647880, height: 0.28 }],
  fog: { color: 0x747a68, near: 45, far: 300 },
  sun: { color: 0xffe2a0, intensity: 2.7, direction: [0.5, 0.66, 0.4] },
  ambient: { sky: 0x9aa890, ground: 0x6a4a0a, intensity: 1.0 },
  /* seen from high above */
  below: { kind: "clouds", color: 0x6c7c80, depth: 1000 },
  props: [],
  scenery: [
    {
      kind: "highland", land: URA_LAND, rock: [0x7e7032, 0xc4a83e], ground: [0x6a5a20, 0xa48a30], ledge: 3, blocks: { count: 2.6, size: 7, shape: "drops" },
      zones: [
        /* dark rock behind the sulfur, and red earth across the drop */
        { at: [-4600, -2800], reach: 2100, rock: [0x4a4640, 0x7c766a], ground: [0x4a4640, 0x7c766a] },
        { at: [-5200, 3300], reach: 1900, rock: [0x4a4640, 0x7c766a], ground: [0x4a4640, 0x7c766a] },
        { at: [2900, -2800], reach: 1300, rock: [0x3e3a36, 0x645e56], ground: [0x3e3a36, 0x645e56] },
        { at: [5600, -300], reach: 3300, rock: [0x54341e, 0x8a5e38], ground: [0x54341e, 0x8a5e38] },
        { at: [900, 4700], reach: 2100, rock: [0x54341e, 0x8a5e38], ground: [0x54341e, 0x8a5e38] },
      ],
    },
    { kind: "sulfur-field", land: URA_LAND, open: URA_OPEN },
  ],
  particles: { color: 0xffd860, size: 0.05, rise: 0.4 },
};

/* The training area of the special forces: a cavern with sand and moss, waterfalls and mushrooms that shine blue, and a terrace of the asura. See training-grounds.ts */
const GOLEM: Theme = {
  platform: { floor: stone(36, 24, 38, { paving: "ground", stone: 150, markings: 0, dirt: 0.35, layers: [
    { colors: ["#7c684a", "#a18861"], amount: 1, size: 7, soft: 0.8, strength: 0.85, grain: 1, height: 120 },
    { colors: ["#695438", "#86704e"], amount: 0.32, size: 5, soft: 0.7, strength: 0.45, grain: 0.8 },
    { colors: ["#3c4a1e", "#5a6528"], amount: mossAt, size: 2.4, soft: 0.45, strength: 0.88, grain: 1, height: 170 },
    { colors: ["#7c8430", "#9a9c3c"], amount: yellowAt, size: 2, soft: 0.5, strength: 0.7, grain: 0.9 },
    { colors: ["#3e372c", "#5c5140"], amount: rockAt, size: 2.6, soft: 0.5, strength: 0.85, grain: 1, height: 150 },
  ] }), wall: 0x4a4234, depth: 200 },
  sky: [0x1c2a32, 0x3e5660, 0x1c2420],
  cloudiness: 0.2,
  fog: { color: 0x34464e, near: 30, far: 165 },
  sun: { color: 0xffdca0, intensity: 2, direction: [0.35, 1, 0.3] },
  ambient: { sky: 0x8fb0c0, ground: 0x4c4530, intensity: 0.9 },
  below: { kind: "ground", color: 0x2c2f22, depth: 420 },
  props: [],
  scenery: [
    { kind: "highland", land: TRAINING_LAND, rock: [0x3f3a32, 0x6e6353], ground: [0x3e4224, 0x6a6236], ledge: 5, blocks: { count: 0.8, size: 8, shape: "bulges" }, cover: { color: 0x3f5226, amount: 0.2, size: 6 } },
    { kind: "waters", color: 0x2f5a68, pools: [{ outline: LAKE, height: -80 }], opacity: 0.8 },
    { kind: "slabs", rocks: TRAINING_ROCKS },
    { kind: "training-falls", water: 0x7f97a4, falls: FALLS, parasols: PARASOLS },
    { kind: "training-terrace", middle: TRAINING_LAND.middle },
    { kind: "briars", color: 0x968b7c, isSmooth: true, stems: TRAINING_ROOTS },
    { kind: "plantings", plants: TRAINING_PLANTS },
  ],
  particles: { color: 0xd8f0a0, size: 0.04, rise: 0.05 },
};

export const RAID_THEMES = {
  Golem: GOLEM,
  ValeGuardian: VALE_GUARDIAN,
  Gorseval: GORSEVAL,
  Sabetha: SABETHA,
  Slothasor: SLOTHASOR,
  BanditTrio: BANDIT_TRIO,
  Matthias: MATTHIAS,
  Escort: ESCORT,
  KeepConstruct: KEEP_CONSTRUCT,
  TwistedCastle: TWISTED_CASTLE,
  Xera: XERA,
  Cairn: CAIRN,
  MursaatOverseer: MURSAAT_OVERSEER,
  Samarog: SAMAROG,
  SoullessHorror: SOULLESS_HORROR,
  River: RIVER,
  StatueOfIce: STATUE_OF_ICE,
  StatueOfDeath: STATUE_OF_DEATH,
  StatueOfDarkness: STATUE_OF_DARKNESS,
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
