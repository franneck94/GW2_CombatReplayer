/* What an arena looks like. The game has its own art for each raid wing, these colors and shapes are in its style. */
import type { EncounterInfo } from "../../data/index.ts";
import { PRISON_BALCONY, PRISON_BASTION, PRISON_DEPTH, PRISON_FALLEN, PRISON_GROUND, PRISON_PLANTS, PRISON_ROCKS, PRISON_ROOF, PRISON_WALLS, REALM_SPLINTERS } from "./deimos-prison.ts";
import { FRACTAL_THEMES } from "./fractal-themes.ts";
import { RAID_THEMES } from "./raid-themes.ts";
import { STRIKE_THEMES } from "./strike-themes.ts";
import { stone, type Theme } from "./theme.ts";

/** The platform where Deimos is locked up: small paving stones in warm light, deep between the overgrown walls of the bastion */
export const LOCKDOWN: Theme = {
  platform: { floor: stone(36, 10, 45, { paving: "prison", markings: 0, dirt: 0 }), isFlat: true, wall: 0x35363a, depth: 980, frieze: { dark: "#191817", light: "#312c27", isPointed: true }, rim: { width: 10, height: 4, color: 0x24201c } },
  sky: [0x141f26, 0x587280, 0x182227],
  clouds: 0x5d7480,
  fog: { color: 0x4a6470, near: 34, far: 205 },
  sun: { color: 0xf3ecea, intensity: 1.9, direction: [-0.35, 1, 0.3] },
  ambient: { sky: 0x8ba3b4, ground: 0x3a4042, intensity: 1.2 },
  glimmer: 0.13,
  below: { kind: "ground", color: 0x20261f, depth: PRISON_DEPTH, ground: PRISON_GROUND },
  props: [],
  scenery: [
    { kind: "gargoyles", color: 0x8b8c8a, wings: 0x4a4138, stone: 0x45443f, bell: 0x5d6b80, angles: [-87.9, 91.7, 2.6, -178.6], gap: 1.15 },
    { kind: "haze", light: 0x747b8e, shade: 0x4d5d6a, top: 4.6, bottom: 11, reach: 135 },
    { kind: "fallen", tint: [186, 8, 33], pieces: PRISON_FALLEN },
    { kind: "eye", height: 7.6, size: 4.6 },
    { kind: "valley", ground: PRISON_GROUND, moss: [0x24291d, 0x3e4a2a], rock: 0x353e40, gravel: 0x2f2e29, shore: -960 },
    { kind: "bastion", ...PRISON_BASTION },
    { kind: "balcony", ...PRISON_BALCONY },
    { kind: "brickwork", color: 0x6b7779, trim: 0x838c8a, moss: 0x3d4c24, stone: [3.2, 1.5], walls: PRISON_WALLS },
    { kind: "brickwork", color: 0x343a3a, moss: 0x35461f, stone: [9, 3.3], walls: PRISON_ROOF },
    { kind: "massif", color: 0x343d40, moss: 0x3f4f22, shade: 0x33401d, earth: 0x35322a, rocks: PRISON_ROCKS },
    { kind: "plantings", plants: PRISON_PLANTS },
  ],
  particles: { color: 0xd8e6c8, size: 0.045, rise: 0.08 },
};

/** The demonic realm, where the bonds of the prisoner are: a floor of scales in green mist, between dark crystals that grew up to an arch */
export const DEMONIC_REALM: Theme = {
  platform: { floor: stone(200, 12, 38, { paving: "scales", markings: 0, dirt: 0 }), isFlat: true, wall: 0x1c1a1e, depth: 300, rim: { width: 8, height: 3, color: 0x4c4029 } },
  sky: [0x283021, 0x4c5642, 0x232a20],
  clouds: 0x59634d,
  cloudiness: 0.75,
  fog: { color: 0x3e4835, near: 24, far: 125 },
  sun: { color: 0xffe6d0, intensity: 1.9, direction: [-0.4, 1, -0.5] },
  ambient: { sky: 0x8a9f8c, ground: 0x4a2a38, intensity: 1.05 },
  below: { kind: "clouds", color: 0x26312a, depth: 900 },
  props: [],
  scenery: [
    { kind: "gargoyles", color: 0x6a6754, wings: 0x3b382c, stone: 0x2c2930, bell: 0x5a5648, angles: [-164.5, -75.2, 14.6, 104.9], gap: 1.15 },
    { kind: "splinters", colors: [0x242224, 0x2d2a2c, 0x373538, 0x434145, 0x33262c, 0x5c5b60], glow: 0x0c0406, blades: REALM_SPLINTERS, crown: { count: 110, away: 28.4 } },
  ],
  particles: { color: 0xff5a4c, size: 0.06, rise: 0.5 },
};

const FOREST: Theme = {
  platform: { floor: stone(78, 22, 24, { paving: "ground", stone: 90, markings: 0.6 }), wall: 0x4a463a, depth: 160 },
  sky: [0x3f6a86, 0x9fb7a2, 0x33402c],
  fog: { color: 0x7e9683, near: 55, far: 260 },
  sun: { color: 0xfff0c9, intensity: 3.2, direction: [0.5, 1, 0.25] },
  ambient: { sky: 0xb7d1d6, ground: 0x4c5638, intensity: 1.1 },
  below: { kind: "ground", color: 0x35452a, depth: 26 },
  props: [{ kind: "trees", count: 60, color: 0x35522b }, { kind: "rocks", count: 40, color: 0x5d5b51 }],
  particles: { color: 0xe8f0b0, size: 0.05, rise: 0.08 },
};

const TEMPLE: Theme = {
  platform: { floor: stone(36, 18, 34), wall: 0x5c5347, depth: 420, rim: { width: 36, height: 16, color: 0x776b59 } },
  sky: [0x27445e, 0xa8a89a, 0x2e3a3c],
  fog: { color: 0x7f8a86, near: 60, far: 300 },
  sun: { color: 0xffedcc, intensity: 3.3, direction: [0.4, 1, 0.4] },
  ambient: { sky: 0xb9cbd6, ground: 0x5a4d3a, intensity: 1.1 },
  below: { kind: "water", color: 0x21505a, depth: 300 },
  props: [{ kind: "pillars", count: 22, color: 0x82786a }, { kind: "rocks", count: 26, color: 0x625c52 }],
  particles: { color: 0xfff2d0, size: 0.04, rise: 0.05 },
};

const MISTS: Theme = {
  platform: { floor: stone(222, 12, 40, { paving: "rings", stone: 120 }), wall: 0x454c61, depth: 600, rim: { width: 36, height: 14, color: 0x707a96 } },
  sky: [0x0c1230, 0x51609a, 0x161c3a],
  fog: { color: 0x3a477a, near: 60, far: 300 },
  sun: { color: 0xe6ebff, intensity: 3, direction: [0.4, 1, -0.3] },
  ambient: { sky: 0x98a8e0, ground: 0x383f60, intensity: 1.15 },
  below: { kind: "clouds", color: 0x6d7cb8, depth: 1300 },
  props: [{ kind: "floatingRocks", count: 30, color: 0x4c546c }, { kind: "crystals", count: 10, color: 0x8fb4ff }],
  particles: { color: 0xc8d8ff, size: 0.05, rise: 0.15 },
};

const CANYON: Theme = {
  ...FOREST,
  platform: { floor: stone(24, 34, 32, { paving: "ground", stone: 110 }), wall: 0x5e3f2b, depth: 300 },
  sky: [0x3a4a68, 0xd8a06a, 0x4a3324],
  fog: { color: 0xa8805a, near: 60, far: 290 },
  below: { kind: "ground", color: 0x5b412c, depth: 60 },
  props: [{ kind: "rocks", count: 70, color: 0x6b4a34 }, { kind: "trees", count: 18, color: 0x7a5a24 }],
};

const TUNDRA: Theme = {
  ...FOREST,
  platform: { floor: stone(208, 16, 66, { paving: "ground", stone: 120 }), wall: 0x7a8fa3, depth: 200 },
  sky: [0x2b4a72, 0xb9d2e2, 0x6d8294],
  fog: { color: 0xa9c0cf, near: 45, far: 230 },
  sun: { color: 0xf0f6ff, intensity: 2.8, direction: [0.5, 1, 0.3] },
  ambient: { sky: 0xc8dcf0, ground: 0x7a8c9c, intensity: 1.1 },
  below: { kind: "ground", color: 0x9fb4c2, depth: 40 },
  props: [{ kind: "rocks", count: 45, color: 0x8296a8 }, { kind: "crystals", count: 22, color: 0x9fdcff }],
  particles: { color: 0xffffff, size: 0.07, rise: -0.9 },
};

const CANTHA: Theme = {
  ...TEMPLE,
  platform: { floor: stone(168, 10, 42, { paving: "tiles", stone: 130 }), wall: 0x3d4f4c, depth: 700, rim: { width: 32, height: 12, color: 0x55736c } },
  sky: [0x0f2a34, 0x5fa39a, 0x16302f],
  fog: { color: 0x3b6b67, near: 65, far: 320 },
  below: { kind: "water", color: 0x14595a, depth: 700 },
  props: [{ kind: "crystals", count: 16, color: 0x4fffd0 }, { kind: "pillars", count: 12, color: 0x4d5f5a }],
  particles: { color: 0x9fffe4, size: 0.05, rise: 0.2 },
};

const ASTRAL: Theme = {
  ...MISTS,
  platform: { floor: stone(250, 11, 34, { paving: "rings", stone: 120 }), wall: 0x3a3450, depth: 700, rim: { width: 40, height: 14, color: 0xa08a5a } },
  sky: [0x0a0820, 0x3f2f66, 0x120c2a],
  fog: { color: 0x282046, near: 55, far: 290 },
  below: { kind: "clouds", color: 0x4c3680, depth: 1300 },
  particles: { color: 0xe0b0ff, size: 0.06, rise: 0.3 },
};

const COAST: Theme = {
  ...FOREST,
  platform: { floor: stone(42, 30, 50, { paving: "ground", stone: 100, markings: 0.5 }), wall: 0x8a7a5a, depth: 90 },
  sky: [0x2f7fb8, 0xbfe0e6, 0x3f7f8a],
  fog: { color: 0xa6cdd4, near: 70, far: 330 },
  below: { kind: "water", color: 0x1d8f9c, depth: 40 },
  props: [{ kind: "rocks", count: 40, color: 0x7d7462 }, { kind: "trees", count: 16, color: 0x3f6b35 }],
};

const BY_FOLDER: [string, Theme][] = [
  ["Raids/RaidWings/W1", RAID_THEMES.ValeGuardian],
  ["Raids/RaidWings/W2", RAID_THEMES.Slothasor],
  ["Raids/RaidWings/W3", RAID_THEMES.KeepConstruct],
  ["Raids/RaidWings/W4", RAID_THEMES.Samarog],
  ["Raids/RaidWings/W5", RAID_THEMES.River],
  ["Raids/RaidWings/W6", RAID_THEMES.ConjuredAmalgamate],
  ["Raids/RaidWings/W7", RAID_THEMES.Sabir],
  ["Raids/RaidWings/W8", RAID_THEMES.GreerTheBlightbringer],
  ["Raids/RaidEncounters/IcebroodSaga", TUNDRA],
  ["Raids/RaidEncounters/EndOfDragons", CANTHA],
  ["Raids/RaidEncounters/SotO", ASTRAL],
  ["Raids/RaidEncounters", CANYON],
  ["Fractals", MISTS],
];
const BY_ENCOUNTER: Record<string, Theme> = { ...RAID_THEMES, ...STRIKE_THEMES, ...FRACTAL_THEMES, GuardiansGlade: COAST };

export function themeOf(info: EncounterInfo | undefined): Theme {
  if (!info) return TEMPLE;
  return BY_ENCOUNTER[info.key] ?? BY_FOLDER.find(([folder]) => info.folder.startsWith(folder))?.[1] ?? TEMPLE;
}
