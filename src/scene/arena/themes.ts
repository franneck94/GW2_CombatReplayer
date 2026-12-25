/* What an arena looks like. The game has its own art for each raid wing, these colors and shapes are in its style. */
import type { EncounterInfo } from "../../data/index.ts";
import type { PlatformLook } from "./platform.ts";
import type { PropKind } from "./props.ts";

export interface Theme {
  platform: PlatformLook;
  /** From the top to the ground */
  sky: [top: number, horizon: number, bottom: number];
  /** The distances are in meters. */
  fog: { color: number; near: number; far: number };
  sun: { color: number; intensity: number; direction: [number, number, number] };
  ambient: { sky: number; ground: number; intensity: number };
  /** What is around and below the platform, and how much lower in inches */
  below: { kind: "water" | "ground" | "clouds" | "void" | "lava"; color: number; depth: number };
  props: { kind: PropKind; count: number; color: number }[];
  particles: { color: number; size: number; rise: number } | undefined;
}

const stone = (hue: number, saturation: number, lightness: number, extra: Partial<PlatformLook["floor"]> = {}): PlatformLook["floor"] => ({
  paving: "slabs", color: [hue, saturation, lightness], joint: "#1b1a18", stone: 110, markings: 0.8, ...extra,
});

/** The Lockdown: a paved platform in the flooded hall of an overgrown ruin */
export const LOCKDOWN: Theme = {
  platform: { floor: stone(32, 20, 33, { paving: "rings", stone: 105, markings: 0, joint: "#241d17" }), wall: 0x4d4a45, depth: 420, rim: { width: 42, height: 9, color: 0x6e675c } },
  sky: [0x0b1a22, 0x2a5a63, 0x0c1c22],
  fog: { color: 0x1f474e, near: 24, far: 175 },
  sun: { color: 0xffe2b8, intensity: 2.7, direction: [0.45, 1, 0.35] },
  ambient: { sky: 0x7fb6bd, ground: 0x33413a, intensity: 1.25 },
  below: { kind: "water", color: 0x11505e, depth: 330 },
  props: [],
  particles: { color: 0xcfe8d8, size: 0.05, rise: 0.12 },
};

/** The demonic realm, where the prisoner and his aspects are held */
export const DEMONIC_REALM: Theme = {
  platform: { floor: stone(352, 26, 17, { paving: "rings", stone: 120, markings: 0, joint: "#0b0406", glow: "#ff2a12" }), wall: 0x2a1518, depth: 600, rim: { width: 46, height: 14, color: 0x3a1b1e } },
  sky: [0x080206, 0x4a0d14, 0x120308],
  fog: { color: 0x2c080e, near: 35, far: 190 },
  sun: { color: 0xff8a6a, intensity: 2.4, direction: [-0.4, 1, -0.5] },
  ambient: { sky: 0xb0485a, ground: 0x3a1018, intensity: 1.2 },
  below: { kind: "void", color: 0x1a0509, depth: 1400 },
  props: [{ kind: "floatingRocks", count: 26, color: 0x2b1619 }],
  particles: { color: 0xff5a2c, size: 0.07, rise: 0.7 },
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

const SWAMP: Theme = {
  ...FOREST,
  platform: { floor: stone(55, 18, 24, { paving: "ground", stone: 100 }), wall: 0x3a372a, depth: 140 },
  sky: [0x23382f, 0x6d7a4c, 0x1d2418],
  fog: { color: 0x55633f, near: 35, far: 190 },
  sun: { color: 0xf3e6a0, intensity: 2.6, direction: [0.3, 1, 0.5] },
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

const NECROPOLIS: Theme = {
  platform: { floor: stone(40, 26, 34, { paving: "rings", stone: 100 }), wall: 0x3e362a, depth: 700, rim: { width: 40, height: 18, color: 0x8a6c3a } },
  sky: [0x050b0d, 0x123a34, 0x04100e],
  fog: { color: 0x0b2723, near: 45, far: 220 },
  sun: { color: 0xd8ffe6, intensity: 2.5, direction: [0.2, 1, 0.3] },
  ambient: { sky: 0x5fa592, ground: 0x2c2a1c, intensity: 1.15 },
  below: { kind: "void", color: 0x062019, depth: 1300 },
  props: [{ kind: "pillars", count: 18, color: 0x5d4c30 }, { kind: "crystals", count: 12, color: 0x3ce0a0 }],
  particles: { color: 0x66ffc0, size: 0.07, rise: 0.5 },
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

const DESERT: Theme = {
  ...TEMPLE,
  platform: { floor: stone(34, 32, 38), wall: 0x7a5f40, depth: 520, rim: { width: 34, height: 14, color: 0x9a7a50 } },
  sky: [0x2b2046, 0xb98a68, 0x3a2a34],
  fog: { color: 0x7d6058, near: 65, far: 320 },
  below: { kind: "clouds", color: 0x8a6e66, depth: 1100 },
  props: [{ kind: "floatingRocks", count: 26, color: 0x7e6148 }, { kind: "pillars", count: 14, color: 0xa48a62 }],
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

const COURT: Theme = {
  ...TEMPLE,
  platform: { floor: stone(28, 26, 38, { paving: "rings", stone: 110 }), wall: 0x55483a, depth: 120, rim: undefined },
  sky: [0x2a2430, 0xb06a4a, 0x2a2020],
  fog: { color: 0x6a4438, near: 50, far: 240 },
  below: { kind: "ground", color: 0x4a3b2e, depth: 20 },
  props: [{ kind: "pillars", count: 20, color: 0x6e5f4e }, { kind: "rocks", count: 40, color: 0x5a4c40 }],
  particles: { color: 0xff9a5a, size: 0.05, rise: 0.5 },
};

const COAST: Theme = {
  ...FOREST,
  platform: { floor: stone(42, 30, 50, { paving: "ground", stone: 100, markings: 0.5 }), wall: 0x8a7a5a, depth: 90 },
  sky: [0x2f7fb8, 0xbfe0e6, 0x3f7f8a],
  fog: { color: 0xa6cdd4, near: 70, far: 330 },
  below: { kind: "water", color: 0x1d8f9c, depth: 40 },
  props: [{ kind: "rocks", count: 40, color: 0x7d7462 }, { kind: "trees", count: 16, color: 0x3f6b35 }],
};

const TRAINING: Theme = {
  ...TEMPLE,
  platform: { floor: stone(205, 12, 40, { paving: "tiles", stone: 130, markings: 0.6 }), wall: 0x4c5560, depth: 380, rim: { width: 30, height: 10, color: 0x6f8290 } },
  sky: [0x2f6ea8, 0xb4d4e2, 0x3c6a7c],
  fog: { color: 0x9fc2d0, near: 70, far: 330 },
  props: [{ kind: "crystals", count: 12, color: 0x6cd8ff }],
};

const BY_FOLDER: [string, Theme][] = [
  ["Golem", TRAINING],
  ["Raids/RaidWings/W1", FOREST],
  ["Raids/RaidWings/W2", SWAMP],
  ["Raids/RaidWings/W3", TEMPLE],
  ["Raids/RaidWings/W4", TEMPLE],
  ["Raids/RaidWings/W5", NECROPOLIS],
  ["Raids/RaidWings/W6", MISTS],
  ["Raids/RaidWings/W7", DESERT],
  ["Raids/RaidWings/W8", CANYON],
  ["Raids/RaidEncounters/IcebroodSaga", TUNDRA],
  ["Raids/RaidEncounters/EndOfDragons", CANTHA],
  ["Raids/RaidEncounters/SotO", ASTRAL],
  ["Raids/RaidEncounters", CANYON],
  ["Fractals", MISTS],
];
const BY_ENCOUNTER: Record<string, Theme> = {
  /* a wooden deck high above the ground */
  Sabetha: {
    ...FOREST,
    platform: { floor: stone(28, 34, 27, { paving: "planks", stone: 95, joint: "#15100b" }), wall: 0x3f2f20, depth: 260, rim: { width: 24, height: 20, color: 0x4d3924 } },
    below: { kind: "clouds", color: 0x8ea48e, depth: 1500 },
    props: [{ kind: "floatingRocks", count: 16, color: 0x5d5b51 }],
  },
  Qadim: { ...MISTS, below: { kind: "lava", color: 0xff5a1c, depth: 900 }, fog: { color: 0x5a2a20, near: 60, far: 300 }, sky: [0x1a0c14, 0x8a3a24, 0x2a0e0c] },
  Adina: { ...DESERT, platform: { ...DESERT.platform, floor: stone(18, 34, 33, { paving: "hexagons", stone: 180, markings: 0.35 }), rim: undefined } },
  OldLionsCourt: COURT,
  GuardiansGlade: COAST,
  NexusOfEternity: ASTRAL,
};

export function themeOf(info: EncounterInfo | undefined): Theme {
  if (!info) return TEMPLE;
  return BY_ENCOUNTER[info.key] ?? BY_FOLDER.find(([folder]) => info.folder.startsWith(folder))?.[1] ?? TEMPLE;
}
