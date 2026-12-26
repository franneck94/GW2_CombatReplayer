/* Mythwright Gambit: Twin Largos. The other bosses have their own files. */
import { positionAt } from "../replay/tracks.ts";
import { area, findGadgets, timesWith, toFixture } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const LARGOS_PLATFORM_SIZE = 996;
const TIDAL_POOL = 53097;
/** The buff becomes a pool that grows as long as the platform can be used. */
const POOL = { delay: 5000, duration: 83_000, startRadius: 100, radius: 500 };
const AQUATIC_DETAINMENT = 51755;
const BUBBLE_RADIUS = 65;


export const twinLargos: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...findGadgets(events, ({ agent }) => agent.hitboxWidth === LARGOS_PLATFORM_SIZE).map((platform) => toFixture("sinking", platform)));
    const place = { x: 0, y: 0, z: 0 };
    for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
      for (const span of timesWith(player, TIDAL_POOL)) {
        replay.shapes.push(area({ ...span, size: [POOL.startRadius], color: "#35e0d0", opacity: 0.4, isGrowing: true, anchor: player.id }));
        if (!positionAt(player.path, span.end, place)) continue;
        replay.shapes.push(area({ size: [POOL.radius], startRadius: POOL.startRadius, start: span.end, end: span.start + POOL.duration, color: "#4aa4d4", opacity: 0.7, style: "water", point: [place.x, place.y, place.z] }));
      }
      for (const span of timesWith(player, AQUATIC_DETAINMENT)) replay.shapes.push(area({ ...span, size: [BUBBLE_RADIUS], color: "#9fe2ff", opacity: 0.4, style: "sphere", anchor: player.id }));
    }
  },
};
