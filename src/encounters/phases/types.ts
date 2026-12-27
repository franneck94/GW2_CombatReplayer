import type { Actor, Phase } from "../../replay/model.ts";
import type { EncounterContext } from "../types.ts";

/**
 * The phases of a fight, as Elite Insights splits it. It runs before the module of the encounter, and boss is the first
 * one of replay.bosses. Undefined leaves it to the usual split at the times of invulnerability.
 */
export type PhaseRule = (context: EncounterContext, boss: Actor) => Phase[] | undefined;

/** By the names in src/data/encounters.json */
export type PhaseRules = Record<string, PhaseRule | undefined>;
