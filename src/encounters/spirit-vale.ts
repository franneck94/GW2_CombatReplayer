/* Spirit Vale: Vale Guardian, Gorseval and Sabetha */
import { area, findGadgets, isNear, placeFixtures, timesIn, type Place } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const GUARDIAN_CENTER: [number, number, number] = [-4757, -20606, -2400];
const GUARDIAN_RADIUS = 1600;
/** In the order in which the thirds of the floor around them become dangerous */
const GUARDIAN_PYLONS: Place[] = [
  { point: [-6189, -19830, -2421], degrees: -31, color: "#3fe268" },
  { point: [-3354, -19795, -2419], degrees: -148, color: "#7cc4ff" },
  { point: [-4776, -22273, -2406], degrees: 90, color: "#ff4a2a" },
];
const MIN_SECTOR_SIZE = 1900;

const SPIRIT_BARRIERS: Place[] = [
  { point: [1681, -2633, -1998], degrees: 88 },
  { point: [3039, -3274, -2000], degrees: 44 },
  { point: [3513, -4599, -2000], degrees: -2 },
  { point: [2826, -5933, -2000], degrees: -51 },
  { point: [1332, -6357, -2000], degrees: -96 },
  { point: [149, -5689, -2024], degrees: -139 },
  { point: [-296, -4411, -2000], degrees: 179 },
  { point: [310, -3109, -2000], degrees: 131 },
];
const SPIRIT_BARRIER_HEALTH = 522_900;

const CANNON_HEALTH = 74_700;
const TURRET_HEALTH = 67_230;

export const valeGuardian: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "beacon", GUARDIAN_PYLONS));
    const sectors = findGadgets(events, ({ agent, history, point }) => agent.hitboxWidth > MIN_SECTOR_SIZE && history.states.times.length > 0 && isNear(point, GUARDIAN_CENTER, 100));
    sectors.sort((a, b) => a.history.states.times[0] - b.history.states.times[0]);
    sectors.slice(0, GUARDIAN_PYLONS.length).forEach(({ history }, index) => {
      const { point, color = "" } = GUARDIAN_PYLONS[index];
      const rotation = Math.atan2(point[1] - GUARDIAN_CENTER[1], point[0] - GUARDIAN_CENTER[0]);
      for (const span of timesIn(history.states, (name) => name === "on", replay.end)) {
        replay.shapes.push(area({ ...span, kind: "pie", size: [GUARDIAN_RADIUS, 120], color, opacity: 0.45, style: "energy", point: GUARDIAN_CENTER, rotation }));
      }
    });
  },
};

export const gorseval: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "barrier", SPIRIT_BARRIERS));
    for (const actor of replay.actors) if (actor.kind === "gadget" && actor.maxHealth === SPIRIT_BARRIER_HEALTH) actor.look = "hidden";
  },
};

export const sabetha: EncounterModule = {
  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === CANNON_HEALTH,

  adjust({ replay }) {
    for (const actor of replay.actors) {
      if (actor.kind !== "gadget" || ![CANNON_HEALTH, TURRET_HEALTH].includes(actor.maxHealth)) continue;
      actor.look = "cannon";
      if (actor.maxHealth === CANNON_HEALTH) actor.role = "friend";
    }
  },
};
