/* Salvation Pass: Slothasor and Matthias */
import type { GroundShape } from "../replay/model.ts";
import { areaAhead, areaAt, castsOf, npcsOf, playersOf } from "./casts.ts";
import { area, findGadgets, placeFixtures, timesIn, timesWith, toFixture, type Place, type TimeSpan } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const SLOTHASOR = 16123;
const MUSHROOM_HEALTH = 14_940;
const MUSHROOM_SIZE = 73;
/** Whoever eats one of these becomes a slubling for a while, and can eat the poisonous ones. */
const IMBUED_MUSHROOMS: Place[] = [{ point: [8856, -528, 16] }, { point: [7596, -1416, 0] }, { point: [6883, -357, -40] }, { point: [8226, 1006, -188] }];
const IMBUED_RADIUS = 70;
/** A mushroom spits every second while somebody is that near. */
const SPIT = { radius: 360, duration: 1000, pause: 500 };
const HALITOSIS = { skill: 34516, warning: 1000, duration: 3000 };
const SPORE_RELEASE = 34482;
const VOLATILE_POISON = 34387;
const SLUBLING = 34362;
const FIXATED = 34508;

const MATTHIAS = 16115;
const FOUNTAINS: Place[] = [
  { point: [-6859, 4966, -5181], degrees: -134 },
  { point: [-6872, 6824, -5181], degrees: 136 },
  { point: [-5002, 4977, -5181], degrees: -45 },
  { point: [-5012, 6835, -5181], degrees: 45 },
];
const SHARDS_OF_RAGE = [34404, 34411];
const OPPRESSIVE_GAZES = [34380, 34371];
const BLOOD_SHIELDS = [34518, 34376];
/** What is around those who come in his fight */
const ADDS: { species: number[]; look: Pick<GroundShape, "size" | "color"> & Partial<GroundShape> }[] = [
  { species: [16108], look: { size: [260], color: "#9fd4ff", opacity: 0.25 } },
  { species: [16105, 16114], look: { size: [180], color: "#ff9a3c", opacity: 0.12 } },
  { species: [16139], look: { size: [200], color: "#cfeeff", opacity: 0.75 } },
  { species: [16068], look: { size: [90], color: "#ff7a1e", opacity: 0.3 } },
];
const CORRUPTIONS = [34416, 34473];
const UNSTABLE_BLOOD = 34450;
const ZEALOUS_BENEDICTION = 34511;
const SACRIFICE = 34442;

/** Shows one after the other as one, if there is not much time between them. */
function merge(spans: TimeSpan[], pause: number): TimeSpan[] {
  const merged: TimeSpan[] = [];
  for (const span of spans) {
    const last = merged.at(-1);
    if (last && span.start <= last.end + pause) last.end = span.end;
    else merged.push({ ...span });
  }
  return merged;
}

export const slothasor: EncounterModule = {
  looks: {
    SlothasorTantrum: { color: "#ffa51e", opacity: 0.55 },
    SlothasorSporeReleaseProjectileImpacts: { color: "#ff5a2a", opacity: 0.4 },
  },

  adjust({ events, replay }) {
    const { shapes, end } = replay;
    const mushrooms = findGadgets(events, ({ agent, history }) => history.maxHealth === MUSHROOM_HEALTH && agent.hitboxWidth === MUSHROOM_SIZE);
    const shrooms = placeFixtures(events, "shroom", IMBUED_MUSHROOMS);
    replay.fixtures.push(...mushrooms.map((mushroom) => toFixture("mushroom", mushroom)), ...shrooms);
    for (const actor of replay.actors) if (actor.kind === "gadget" && actor.maxHealth === MUSHROOM_HEALTH) actor.look = "hidden";
    for (const { history: { states }, point } of mushrooms) {
      const look = { size: [SPIT.radius], color: "#b8923a", opacity: 0.02, point };
      const eaten = timesIn(states, (name) => name === "demolish", end);
      const starts = [0, ...eaten.map((span) => span.end)];
      starts.forEach((start, index) => shapes.push(area({ ...look, start, end: eaten[index]?.start ?? end, isOutline: true })));
      const spits = states.times.filter((_, index) => states.names[index] === "launch").map((start) => ({ start, end: start + SPIT.duration }));
      for (const span of merge(spits, SPIT.pause)) shapes.push(area({ ...look, ...span, color: "#d8e84a", opacity: 0.3 }));
    }
    for (const { states, path: { points: [x, y, z] } } of shrooms) {
      for (const span of timesIn(states, (name) => name === "on", end)) shapes.push(area({ ...span, size: [IMBUED_RADIUS], color: "#8f9bff", opacity: 0.45, point: [x, y, z] }));
    }
    const boss = npcsOf(replay, SLOTHASOR);
    for (const { actor, cast } of castsOf(boss, HALITOSIS.skill)) {
      const breath = { kind: "pie", size: [600, 60], color: "#ff8a1e" } satisfies Partial<GroundShape>;
      shapes.push(areaAhead(actor, cast, 0, HALITOSIS.warning, { ...breath, opacity: 0.3, isGrowing: true }));
      shapes.push(areaAhead(actor, cast, HALITOSIS.warning, HALITOSIS.duration, { ...breath, opacity: 0.8, style: "fire" }));
    }
    for (const { actor, cast } of castsOf(boss, SPORE_RELEASE)) shapes.push(areaAhead(actor, cast, 0, cast.end - cast.start, { size: [700], color: "#ff7a1e", opacity: 0.15, isGrowing: true }));
    for (const player of playersOf(replay)) {
      for (const span of timesWith(player, VOLATILE_POISON)) shapes.push(areaAt(player, span, { size: [180], color: "#d8ff2a", opacity: 0.4, isGrowing: true }));
      for (const span of timesWith(player, SLUBLING)) shapes.push(areaAt(player, span, { size: [180], color: "#5a9bff", opacity: 0.02, isOutline: true }));
      for (const span of timesWith(player, FIXATED)) shapes.push(areaAt(player, span, { size: [120], color: "#c84aff", opacity: 0.35 }));
    }
  },
};

export const matthias: EncounterModule = {
  looks: {
    MatthiasWellOfTheProfane: { color: "#d8101e", opacity: 0.35, style: "energy" },
    EparchRedCircle: { color: "#e0101e", opacity: 0.55 },
  },

  adjust({ events, replay }) {
    const { shapes } = replay;
    replay.fixtures.push(...placeFixtures(events, "fountain", FOUNTAINS));
    const boss = npcsOf(replay, MATTHIAS);
    for (const { actor, cast } of castsOf(boss, ...SHARDS_OF_RAGE)) shapes.push(areaAhead(actor, cast, 0, cast.end - cast.start, { size: [300], color: "#ff2a2a", opacity: 0.3, isGrowing: true }));
    for (const { actor, cast } of castsOf(boss, ...OPPRESSIVE_GAZES)) shapes.push(areaAhead(actor, cast, 0, 1000, { kind: "rectangle", size: [4000, 130], ahead: 2000, color: "#ff5a2a", opacity: 0.3 }));
    for (const actor of boss) for (const shield of BLOOD_SHIELDS) for (const span of timesWith(actor, shield)) shapes.push(areaAt(actor, span, { size: [140], color: "#e04ac8", opacity: 0.3, style: "dome" }));
    for (const { species, look } of ADDS) for (const add of npcsOf(replay, ...species)) shapes.push(areaAt(add, add, look));
    for (const player of playersOf(replay)) {
      for (const corruption of CORRUPTIONS) for (const span of timesWith(player, corruption)) shapes.push(areaAt(player, span, { size: [180], color: "#ff9a2a", opacity: 0.35 }));
      for (const span of timesWith(player, UNSTABLE_BLOOD)) shapes.push(areaAt(player, span, { size: [120], color: "#ff2a4a", opacity: 0.45, isGrowing: true }));
      for (const span of timesWith(player, ZEALOUS_BENEDICTION)) shapes.push(areaAt(player, span, { size: [180], color: "#ffc83c", opacity: 0.4, isGrowing: true }));
      for (const span of timesWith(player, SACRIFICE)) shapes.push(areaAt(player, span, { size: [100], color: "#ff1a2a", opacity: 0.6, style: "energy" }));
    }
  },
};
