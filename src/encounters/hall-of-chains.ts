/* Hall of Chains: Dhuum */
import type { EncounterModule } from "./types.ts";

const REAPER = 19831;
const DESMINA = 19481;
/** Only the reapers in the arena help the players. The others stand in front of it. */
const ARENA_X = 14_000;

export const dhuum: EncounterModule = {
  adjust({ replay }) {
    const isReaper = ({ speciesId, path }: (typeof replay.actors)[number]) => speciesId === REAPER && path.points[0] > ARENA_X;
    for (const actor of replay.actors) if (isReaper(actor) || actor.speciesId === DESMINA) Object.assign(actor, { side: "friendly", role: "friend" });
    replay.bosses = replay.bosses.filter((id) => replay.actors[id].speciesId !== REAPER);
  },
};
