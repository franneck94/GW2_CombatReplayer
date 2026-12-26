/* Stronghold of the Faithful: Keep Construct and Xera */
import { placeFixtures, type Place } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const CONSTRUCT = 16235;
/** The orb that is left of the construct while its pieces lie on the ground */
const CORE = 16261;
/** They want to have the core, and more and more of them pull it. */
const RETRIEVER = 16249;
/** Watches how the squad gets to the arena */
const EARLY_XERA = 16289;

const HEIGHT = -5911;
const CENTER = [-3876, 9341];
/** They stand around the arena and look to its middle. */
const STATUES: Place[] = [
  [-2854, 10331], [-2870, 8340], [-2503, 9684], [-5214, 9700], [-4271, 10673], [-4850, 10340],
  [-3396, 10642], [-3501, 7988], [-4857, 8356], [-4230, 7989], [-5216, 8993], [-2529, 8976],
].map(([x, y]) => ({ point: [x, y, HEIGHT], degrees: (Math.atan2(CENTER[1] - y, CENTER[0] - x) * 180) / Math.PI }));

export const keepConstruct: EncounterModule = {
  bosses: [CORE],

  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "statue", STATUES));
    const cores = replay.actors.filter((actor) => actor.speciesId === CORE);
    const boss = replay.actors.find((actor) => actor.speciesId === CONSTRUCT);
    if (boss) boss.states = { times: cores.flatMap(({ start, end }) => [start, end]), names: cores.flatMap(() => ["broken", "whole"]) };
    for (const retriever of replay.actors.filter((actor) => actor.speciesId === RETRIEVER)) {
      const core = cores.find(({ start, end }) => start <= retriever.start && retriever.start < end);
      if (core) replay.links.push({ kind: "beam", from: retriever.id, to: core.id, start: retriever.start, end: core.end, color: "#c9a6ff", width: 7 });
    }
    replay.links.sort((a, b) => a.start - b.start);
  },
};

export const xera: EncounterModule = { bosses: [EARLY_XERA] };
