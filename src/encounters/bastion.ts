/* Bastion of the Penitent: Mursaat Overseer and Samarog. Deimos has its own file. */
import { area, findGadgets, timesIn } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const TILE = 630;
const CLAIM_SIZE = 449;
/** Spikes come out of a tile some seconds after the warning. */
const SPIKES = { warning: "areas", strike: "impacts" };
/** To the left of the boss */
const OVERSEER_X = 2636.6;

const SPEAR_HEALTH = 104_580;

/** The tiles that belong to the boss hurt everybody without protection. */
export const mursaatOverseer: EncounterModule = {
  adjust({ events, replay }) {
    for (const { history, point } of findGadgets(events, ({ agent, history }) => agent.hitboxWidth === CLAIM_SIZE && history.states.times.length > 0)) {
      const { states } = history;
      const spans = timesIn(states, (name) => name === "on", replay.end);
      /* all of them end with the fight, but only his side starts with claimed tiles */
      if (states.names[0] !== "on" && point[0] < OVERSEER_X) spans.push({ start: 0, end: states.times[0] });
      for (const span of spans) replay.shapes.push(area({ ...span, kind: "rectangle", size: [TILE, TILE], color: "#ff9a2e", opacity: 0.55, style: "energy", point }));
    }
    for (const { history, point } of findGadgets(events, ({ history }) => history.states.names.includes(SPIKES.warning))) {
      const spike = { kind: "rectangle", size: [TILE, TILE], color: "#ff2a1a", point } as const;
      for (const span of timesIn(history.states, (name) => name === SPIKES.warning, replay.end)) replay.shapes.push(area({ ...spike, ...span, size: [TILE, TILE], opacity: 0.35, isGrowing: true }));
      for (const span of timesIn(history.states, (name) => name === SPIKES.strike, replay.end)) replay.shapes.push(area({ ...spike, ...span, size: [TILE, TILE], opacity: 0.9 }));
    }
  },
};

export const samarog: EncounterModule = {
  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === SPEAR_HEALTH,

  adjust({ replay }) {
    for (const actor of replay.actors) if (actor.kind === "gadget") actor.look = actor.maxHealth === SPEAR_HEALTH ? "spear" : "hidden";
  },
};
