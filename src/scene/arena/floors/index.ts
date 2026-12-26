/* Floors that only one arena has */
import { paintAmalgamate } from "./amalgamate.ts";
import { paintCairn } from "./cairn.ts";
import type { Ground } from "./carver.ts";
import { paintConstruct } from "./construct.ts";
import { paintDhuum } from "./dhuum.ts";
import { paintGuardian } from "./guardian.ts";
import { paintMatthias } from "./matthias.ts";
import { paintSabetha } from "./sabetha.ts";
import { paintTemple } from "./temple.ts";
import { paintIsland, paintSwamp } from "./wilds.ts";
import { paintWindows } from "./windows.ts";
import { paintXera } from "./xera.ts";

interface SpecialFloor {
  paint(ground: Ground): void;
  /** Of the floor in the game, in meters. It is made to fit to that of the blueprint. Without it all lengths are right as they are. */
  radius?: number;
  /** Whether each platform has it, and not only the largest one */
  isOnEach?: boolean;
  /** Whether some of it shines */
  isShining?: boolean;
}

/** The names tell what they consist of. */
export const FLOORS = {
  arcs: { paint: paintAmalgamate },
  emblem: { paint: paintCairn, radius: 34.2 },
  island: { paint: paintIsland, radius: 45.7 },
  labyrinth: { paint: paintGuardian, radius: 39.5 },
  marble: { paint: paintXera, radius: 28.2, isOnEach: true },
  meanders: { paint: paintConstruct, radius: 32, isShining: true },
  plates: { paint: paintSabetha, radius: 32.2 },
  rhombs: { paint: paintMatthias, radius: 35 },
  star: { paint: paintDhuum },
  windows: { paint: paintWindows },
  swamp: { paint: paintSwamp },
  temple: { paint: paintTemple, isShining: true },
} satisfies Record<string, SpecialFloor>;

export type FloorName = keyof typeof FLOORS;
export const floorOf = (name: string): SpecialFloor | undefined => (FLOORS as Record<string, SpecialFloor>)[name];
