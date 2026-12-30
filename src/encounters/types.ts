import type { Agent } from "../replay/build/agents.ts";
import type { Events } from "../replay/build/events.ts";
import type { LinkRule } from "../replay/build/links.ts";
import type { EffectLook } from "../replay/build/shapes.ts";
import type { Actor, Replay } from "../replay/model.ts";

export interface EncounterContext {
  events: Events;
  replay: Replay;
  actorOf(agent: Agent | undefined): Actor | undefined;
  /** By the name of the effect in Elite Insights */
  guidOf(effect: string): string | undefined;
}

/** What is special about a boss. Everything else works without one of these. */
export interface EncounterModule {
  /** The species of another boss, if the log belongs to that one in truth */
  bossOf?(events: Events): number | undefined;
  /** Species that are the boss itself in one of its phases, besides the ones in src/data/encounters.json */
  bosses?: number[];
  /** The effects that this module shows itself, by their names, or by their GUID if they have none or share one */
  effects?: string[];
  /** Another look for the shapes of these effects, by their names or GUIDs */
  looks?: Record<string, EffectLook>;
  /** Buffs that connect two actors */
  links?: LinkRule[];
  /** Agents that are part of the fight although nobody hits them */
  isRelevant?(agent: Agent, events: Events): boolean;
  /** Adds phases and mechanics after the replay is built. */
  adjust?(context: EncounterContext): void;
}
