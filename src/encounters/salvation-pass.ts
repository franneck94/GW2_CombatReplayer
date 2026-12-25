/* Salvation Pass: Slothasor and Matthias */
import { findGadgets, placeFixtures, toFixture, type Place } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const MUSHROOM_HEALTH = 14_940;
const MUSHROOM_SIZE = 73;
/** Whoever eats one of these becomes a slubling for a while, and can eat the poisonous ones. */
const IMBUED_MUSHROOMS: Place[] = [{ point: [8856, -528, 16] }, { point: [7596, -1416, 0] }, { point: [6883, -357, -40] }, { point: [8226, 1006, -188] }];

const FOUNTAINS: Place[] = [
  { point: [-6859, 4966, -5181], degrees: -134 },
  { point: [-6872, 6824, -5181], degrees: 136 },
  { point: [-5002, 4977, -5181], degrees: -45 },
  { point: [-5012, 6835, -5181], degrees: 45 },
];

export const slothasor: EncounterModule = {
  adjust({ events, replay }) {
    const mushrooms = findGadgets(events, ({ agent, history }) => history.maxHealth === MUSHROOM_HEALTH && agent.hitboxWidth === MUSHROOM_SIZE);
    replay.fixtures.push(...mushrooms.map((mushroom) => toFixture("mushroom", mushroom)), ...placeFixtures(events, "shroom", IMBUED_MUSHROOMS));
    for (const actor of replay.actors) if (actor.kind === "gadget" && actor.maxHealth === MUSHROOM_HEALTH) actor.look = "hidden";
  },
};

export const matthias: EncounterModule = {
  adjust({ events, replay }) {
    replay.fixtures.push(...placeFixtures(events, "fountain", FOUNTAINS));
  },
};
