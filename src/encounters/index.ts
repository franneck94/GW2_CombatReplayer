import { deimos } from "./deimos.ts";
import type { EncounterModule } from "./types.ts";

/** By the names in src/data/encounters.json */
export const encounterModules: Record<string, EncounterModule | undefined> = {
  Deimos: deimos,
};
