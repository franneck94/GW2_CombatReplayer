/* Hall of Chains: Soulless Horror and Dhuum */
import { findGadgets, isNear, toFixture } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

/** The floor of the arena consists of rings, and the outer ones fall into the abyss one after another. */
const RINGS_CENTER = [-10613, 854, -717];
const MIN_RING_SIZE = 1400;

const REAPER = 19831;
const DESMINA = 19481;
/** Only the reapers in the arena help the players. The others stand in front of it. */
const ARENA_X = 14_000;

export const soullessHorror: EncounterModule = {
  /* where one of the undead died */
  looks: { SoullessHorrorSoulRift: { style: "dome", color: "#ff1420", opacity: 0.22 } },

  adjust({ events, replay }) {
    const rings = findGadgets(events, ({ agent, point }) => agent.hitboxWidth > MIN_RING_SIZE && isNear(point, RINGS_CENTER, 30) && Math.abs(point[2] - RINGS_CENTER[2]) < 30);
    replay.fixtures.push(...rings.map((ring) => toFixture("ring", ring, { radius: ring.agent.hitboxWidth / 2 })));
  },
};

export const dhuum: EncounterModule = {
  adjust({ replay }) {
    const isReaper = ({ speciesId, path }: (typeof replay.actors)[number]) => speciesId === REAPER && path.points[0] > ARENA_X;
    for (const actor of replay.actors) if (isReaper(actor) || actor.speciesId === DESMINA) Object.assign(actor, { side: "friendly", role: "friend" });
    replay.bosses = replay.bosses.filter((id) => replay.actors[id].speciesId !== REAPER);
  },
};
