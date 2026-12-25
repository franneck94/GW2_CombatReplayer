/* Mount Balrior: Decima and Ura */
import type { EncounterModule } from "./types.ts";

/** Where the lightning goes from one to the next */
const CONDUIT = { health: 15_276, width: 50 };
const SULFURIC_HEALTH = 4_482_000;
const GEYSER_HEALTH = 448_200;
/** The other small geysers are toxic. */
const TITANSPAWN_WIDTH = 50;
const HELPER_HEALTH = 14_940;

export const decima: EncounterModule = {
  isRelevant: (agent, events) => agent.kind === "gadget" && agent.hitboxWidth === CONDUIT.width && events.histories.get(agent)?.maxHealth === CONDUIT.health,

  adjust({ replay }) {
    for (const actor of replay.actors) if (actor.kind === "gadget" && actor.maxHealth === CONDUIT.health) actor.look = "conduit";
  },
};

export const ura: EncounterModule = {
  adjust({ replay }) {
    for (const actor of replay.actors) {
      if (actor.kind !== "gadget") continue;
      if (actor.maxHealth === SULFURIC_HEALTH) actor.look = "sulfuric-geyser";
      else if (actor.maxHealth === GEYSER_HEALTH) actor.look = actor.hitboxWidth === TITANSPAWN_WIDTH ? "titanspawn-geyser" : "toxic-geyser";
      else if (actor.maxHealth <= HELPER_HEALTH) actor.look = "hidden";
    }
  },
};
