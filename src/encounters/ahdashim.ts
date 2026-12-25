/* The Key of Ahdashim: Cardinal Adina and Qadim the Peerless */
import { findGadgets, isNear, toFixture } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const TILE_HEALTH = 14_940;
const TILE_SIZES = [85, 116];
const HAND_HEALTH = 448_200;
/** The hands of the same kind are in opposite corners. */
const ADINA_CENTER = [14_909, -1472];

const PYLON = 21996;
/** An invisible helper at the same place */
const PYLON_HELPER = 21962;
const PYLON_HEALTH = 14_940;

export const adina: EncounterModule = {
  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === HAND_HEALTH,

  adjust({ events, replay }) {
    const tiles = findGadgets(events, ({ agent, history }) => history.maxHealth === TILE_HEALTH && TILE_SIZES.includes(agent.hitboxWidth));
    replay.fixtures.push(...tiles.map((tile) => toFixture("tile", tile)));
    for (const actor of replay.actors.filter((entry) => entry.kind === "gadget")) {
      const [x, y] = [actor.path.points[0] - ADINA_CENTER[0], actor.path.points[1] - ADINA_CENTER[1]];
      actor.look = actor.maxHealth === HAND_HEALTH ? (x * y > 0 ? "hand-of-eruption" : "hand-of-erosion") : "hidden";
    }
  },
};

export const qadimThePeerless: EncounterModule = {
  adjust({ events, replay }) {
    const gadgets = findGadgets(events, ({ history }) => history.maxHealth === PYLON_HEALTH && history.states.times.length > 0);
    for (const actor of replay.actors) {
      if (actor.speciesId === PYLON_HELPER) actor.look = "hidden";
      if (actor.speciesId !== PYLON) continue;
      actor.look = "pylon";
      actor.states = gadgets.find(({ point }) => isNear(point, [...actor.path.points], 40))?.history.states;
    }
  },
};
