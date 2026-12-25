/* Stronghold of the Faithful: Keep Construct */
import { placeFixtures, type Place } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const HEIGHT = -5911;
const CENTER = [-3876, 9341];
/** They stand around the arena and look to its middle. */
const STATUES: Place[] = [
  [-2854, 10331], [-2870, 8340], [-2503, 9684], [-5214, 9700], [-4271, 10673], [-4850, 10340],
  [-3396, 10642], [-3501, 7988], [-4857, 8356], [-4230, 7989], [-5216, 8993], [-2529, 8976],
].map(([x, y]) => ({ point: [x, y, HEIGHT], degrees: (Math.atan2(CENTER[1] - y, CENTER[0] - x) * 180) / Math.PI }));

export const keepConstruct: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "statue", STATUES));
  },
};
