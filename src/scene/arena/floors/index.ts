/* Floors that only one arena has */
import { paintAmalgamate } from "./amalgamate.ts";
import { paintCairn } from "./cairn.ts";
import type { Ground } from "./carver.ts";
import { paintBoneCave, paintIceCave, paintSnowCave } from "./cavern.ts";
import { paintLanding, paintMaze, paintSnowHill, paintSoulDais } from "./chains.ts";
import { paintConstruct } from "./construct.ts";
import { paintCourt } from "./court.ts";
import { paintDhuum } from "./dhuum.ts";
import { paintFrozenCave } from "./frozen-cave.ts";
import { paintGuardian } from "./guardian.ts";
import { paintMatthias } from "./matthias.ts";
import { paintJade } from "./jade.ts";
import { paintAstral, paintHarvest } from "./medallion.ts";
import { paintBarn, paintHeart, paintPit } from "./nightmare.ts";
import { paintBronze, paintCosmos, paintCrosses, paintSkerry, paintVioletSkerry } from "./observatory.ts";
import { paintPorcelain } from "./porcelain.ts";
import { paintPrison, paintScales } from "./prison.ts";
import { paintQadim } from "./qadim.ts";
import { paintSabetha } from "./sabetha.ts";
import { paintSummit } from "./summit.ts";
import { paintTemple } from "./temple.ts";
import { paintThrone } from "./throne.ts";
import { paintCourtyard, paintSalon } from "./tower.ts";
import { paintCamp, paintIsland, paintRoad, paintSwamp } from "./wilds.ts";
import { paintWindows } from "./windows.ts";
import { paintXera } from "./xera.ts";
import { paintYard } from "./yard.ts";

interface SpecialFloor {
  /** The index is that of the platform. The largest one is the first. */
  paint(ground: Ground, index: number): void;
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
  labyrinth: { paint: paintGuardian, radius: 40.06, isShining: true },
  marble: { paint: paintXera, radius: 28.2, isOnEach: true },
  meanders: { paint: paintConstruct, radius: 32 },
  plates: { paint: paintSabetha, radius: 32.2 },
  prison: { paint: paintPrison, radius: 28.9 },
  scales: { paint: paintScales, radius: 27.6 },
  rhombs: { paint: paintMatthias, radius: 35 },
  star: { paint: paintDhuum },
  wheel: { paint: paintQadim },
  windows: { paint: paintWindows },
  yard: { paint: paintYard },
  swamp: { paint: paintSwamp },
  camp: { paint: paintCamp },
  road: { paint: paintRoad },
  temple: { paint: paintTemple, isShining: true },
  boneCave: { paint: paintBoneCave },
  snowCave: { paint: paintSnowCave },
  iceCave: { paint: paintIceCave },
  frozenCave: { paint: paintFrozenCave },
  astral: { paint: paintAstral, radius: 37.5, isShining: true },
  harvest: { paint: paintHarvest, radius: 36.8 },
  court: { paint: paintCourt },
  porcelain: { paint: paintPorcelain, isOnEach: true },
  barn: { paint: paintBarn },
  pit: { paint: paintPit },
  heart: { paint: paintHeart },
  bronze: { paint: paintBronze, isShining: true },
  skerry: { paint: (ground) => paintSkerry(ground) },
  violetSkerry: { paint: paintVioletSkerry, isShining: true },
  cosmos: { paint: paintCosmos, isShining: true },
  crosses: { paint: paintCrosses, isShining: true },
  salon: { paint: paintSalon, isShining: true },
  summit: { paint: paintSummit, isShining: true },
  jade: { paint: paintJade, isOnEach: true, isShining: true },
  courtyard: { paint: paintCourtyard, isShining: true },
  throne: { paint: paintThrone, isShining: true },
  snowHill: { paint: paintSnowHill },
  soulDais: { paint: paintSoulDais },
  maze: { paint: paintMaze },
  landing: { paint: paintLanding },
} satisfies Record<string, SpecialFloor>;

export type FloorName = keyof typeof FLOORS;
export const floorOf = (name: string): SpecialFloor | undefined => (FLOORS as Record<string, SpecialFloor>)[name];
