/* Bastion of the Penitent: Mursaat Overseer and Samarog. Deimos has its own file. */
import { area, findGadgets, standing, timesIn } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const TILE = 628;
/** The gadgets are a bit below it. */
const FLOOR = -4181;
const CLAIM_SIZE = 449;
/** Spikes come out of a tile some seconds after the warning. */
const SPIKES = { warning: "areas", strike: "impacts" };
/** To the left of the boss */
const OVERSEER_X = 2636.6;
/** They are already lit when the fight starts. */
const FIRST_LIGHT = 5000;

const SPEAR_HEALTH = 104_580;

/** The tiles that belong to the boss hurt everybody without protection. */
export const mursaatOverseer: EncounterModule = {
  adjust({ events, replay }) {
    for (const { history, point } of findGadgets(events, ({ agent, history }) => agent.hitboxWidth === CLAIM_SIZE && history.states.times.length > 0)) {
      const { times, names } = history.states;
      /* all of them end with the fight, but only his side starts with claimed tiles */
      const states = names[0] !== "on" && point[0] < OVERSEER_X ? { times: [-FIRST_LIGHT, ...times], names: ["on", ...names] } : history.states;
      replay.fixtures.push({ kind: "grate", ...standing([point[0], point[1], FLOOR]), states, radius: TILE / 2 });
      for (const span of timesIn(states, (name) => name === "on", replay.end)) replay.shapes.push(area({ ...span, kind: "rectangle", size: [TILE, TILE], color: "#ff9a2e", point, isOnlyOnMap: true }));
    }
    for (const { history: { states }, point } of findGadgets(events, ({ history }) => history.states.names.includes(SPIKES.warning))) {
      replay.fixtures.push({ kind: "spikes", ...standing([point[0], point[1], FLOOR]), states, radius: TILE / 2 });
      for (const span of timesIn(states, (name) => name === SPIKES.warning || name === SPIKES.strike, replay.end)) replay.shapes.push(area({ ...span, kind: "rectangle", size: [TILE, TILE], color: "#ff2a1a", opacity: 0.12, point, isGrowing: true }));
    }
  },
};

export const samarog: EncounterModule = {
  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === SPEAR_HEALTH,

  adjust({ replay }) {
    for (const actor of replay.actors) if (actor.kind === "gadget") Object.assign(actor, actor.maxHealth === SPEAR_HEALTH ? { look: "spear", role: "friend" } : { look: "hidden" });
  },
};
