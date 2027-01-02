/* Salvation Pass: Slothasor and Matthias */
import type { Events } from "../replay/build/events.ts";
import type { Actor, Cast, GroundShape, OrbLook, Missile, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { areaAhead, areaAt, castsOf, markTank, npcsOf, playersOf } from "./casts.ts";
import { area, findGadgets, placeFixtures, standing, timesIn, timesWith, toFixture, type Place, type TimeSpan } from "./tools.ts";
import type { EncounterModule } from "./types.ts";

const SLOTHASOR = 16123;
export const MUSHROOM_HEALTH = 14_940;
export const MUSHROOM_SIZE = 73;
/** Whoever eats one of these becomes a slubling for a while, and can eat the poisonous ones. */
const IMBUED_MUSHROOMS: Place[] = [{ point: [8856, -528, 16] }, { point: [7596, -1416, 0] }, { point: [6883, -357, -40] }, { point: [8226, 1006, -188] }];
const IMBUED_RADIUS = 70;
/** When a new one of those that turn into a slubling grows, after the one at the start */
export function shroomSpawns(events: Events): number[] {
  const spawns = placeFixtures(events, "shroom", IMBUED_MUSHROOMS).flatMap(({ states }) => states.times.filter((_, index) => states.names[index] === "on"));
  return [...new Set(spawns)].sort((a, b) => a - b);
}

/** A mushroom spits every second while somebody is that near. */
const SPIT = { radius: 360, duration: 1000, pause: 500 };
/** A breath of flames out of his mouth. It leaves nothing on the ground. */
const HALITOSIS = { skill: 34516, warning: 1000, duration: 3000, length: 600, angle: 60, mouth: 110 };
const SPORE_RELEASE = 34482;
/* the spores that fly out with it */
const SPORE: OrbLook = { style: "ball", color: "#ff8a2e", radius: 28 };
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
/** He jumps as the shards leave him, which is this long after the start of the cast. The height is a guess. */
const RAGE_JUMP = { release: { 34404: 1250, 34411: 1800 } as Record<number, number>, half: 500, height: 220 };
const OPPRESSIVE_GAZES = [34380, 34371];
/** A large orb of blood that flies 2000 inches in the direction where he looks, about 1.2 s after his cast started */
const GAZE = { radius: 65, width: 130, color: "#ff1438", tail: 3, delay: 45 };
/** What he shoots from inside of his shield, and what players send back at him */
const BLOOD_SHARDS = [34480, 34440];
const BLOOD_SHARD_RADIUS = 22;
/** At 40 % he turns into an abomination, which is much larger. The log does not have its size, so this is a guess. */
const ABOMINATION = { cast: 34423, size: 1.55 };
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
/** The sacrificed one is moved onto bloodstone, which rises around them. The radius is that of the crystals. */
const SACRIFICE_CRYSTALS = 75;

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

/** The warning shows the way of the orb until it starts, and the orb pulls a tail of smaller ones behind it. Without missiles in the log there is only the warning. */
function addGazes(replay: Replay, boss: Actor[]): void {
  const tails: Missile[] = [];
  const place = { x: 0, y: 0, z: 0 };
  for (const { actor, cast } of castsOf(boss, ...OPPRESSIVE_GAZES)) {
    const orb = replay.missiles.find((missile) => missile.source === actor.id && OPPRESSIVE_GAZES.includes(missile.skill) && missile.start >= cast.start && missile.start < cast.start + 3000);
    const strip = { kind: "rectangle", color: "#ff3a2a" } satisfies Partial<GroundShape>;
    if (!orb || !positionAt(actor.path, orb.start, place)) {
      replay.shapes.push(areaAhead(actor, cast, 0, 1200, { ...strip, size: [2000, GAZE.width], ahead: 1000, opacity: 0.35, isGrowing: true }));
      continue;
    }
    const [x, y] = orb.from;
    const length = Math.hypot(orb.to[0] - x, orb.to[1] - y);
    const way = { ...strip, size: [length, GAZE.width], ahead: length / 2, point: [x, y, place.z] as [number, number, number], rotation: Math.atan2(orb.to[1] - y, orb.to[0] - x) };
    replay.shapes.push(area({ ...way, start: cast.start, end: orb.start, opacity: 0.4, isGrowing: true }));
    replay.shapes.push(area({ ...way, start: orb.start, end: orb.end, opacity: 0.75 }));
    orb.look = { style: "ball", color: GAZE.color, radius: GAZE.radius };
    for (let part = 1; part <= GAZE.tail; part++) {
      const delay = part * GAZE.delay;
      tails.push({ ...orb, start: orb.start + delay, end: orb.end + delay, look: { style: "ball", color: GAZE.color, radius: GAZE.radius * (1 - part * 0.22) } });
    }
  }
  replay.missiles.push(...tails);
  replay.missiles.sort((a, b) => a.start - b.start);
}

function addBreath(replay: Replay, boss: Actor, cast: Cast): void {
  const place = { x: 0, y: 0, z: 0 };
  if (!positionAt(boss.path, cast.start, place)) return;
  const facing = facingAt(boss.facing, cast.start, 0);
  const [start, end] = [cast.start + HALITOSIS.warning, cast.start + HALITOSIS.duration];
  (replay.thrown ??= []).push({
    kind: "breath", start, hit: start, end, source: boss.id,
    from: [place.x, place.y, place.z],
    to: [place.x + Math.cos(facing) * HALITOSIS.length, place.y + Math.sin(facing) * HALITOSIS.length, place.z],
    arc: HALITOSIS.mouth, spread: HALITOSIS.angle,
  });
}

const TANTRUM = 34479;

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
    for (const missile of replay.missiles) if (missile.skill === SPORE_RELEASE) missile.look = SPORE;
    for (const { actor, cast } of castsOf(boss, HALITOSIS.skill)) {
      shapes.push(areaAhead(actor, cast, 0, HALITOSIS.warning, { kind: "pie", size: [HALITOSIS.length, HALITOSIS.angle], color: "#ff8a1e", opacity: 0.3, isGrowing: true }));
      addBreath(replay, actor, cast);
    }
    for (const { actor, cast } of castsOf(boss, SPORE_RELEASE)) shapes.push(areaAhead(actor, cast, 0, cast.end - cast.start, { size: [700], color: "#ff7a1e", opacity: 0.15, isGrowing: true }));
    for (const player of playersOf(replay)) {
      for (const span of timesWith(player, VOLATILE_POISON)) shapes.push(areaAt(player, span, { size: [180], color: "#d8ff2a", opacity: 0.4, isGrowing: true }));
      for (const span of timesWith(player, SLUBLING)) {
        shapes.push(areaAt(player, span, { size: [180], color: "#5a9bff", opacity: 0.02, isOutline: true }));
        (player.forms ??= []).push({ look: "slubling", ...span });
      }
    }
    /* his stamping knocks around too often for a star above the head */
    const { times, skills, targets } = replay.hits;
    for (const player of playersOf(replay)) player.marks = player.marks?.filter(({ start }) => !times.some((time, index) => skills[index] === TANTRUM && targets[index] === player.id && Math.abs(time - start) < 100));
    /* he is after the tank */
    markTank(replay, FIXATED);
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
    for (const { actor, cast } of castsOf(boss, ...SHARDS_OF_RAGE)) {
      shapes.push(areaAhead(actor, cast, 0, cast.end - cast.start, { size: [300], color: "#ff2a2a", opacity: 0.3, isGrowing: true }));
      const release = cast.start + RAGE_JUMP.release[cast.skill];
      if (cast.end >= release) (actor.leaps ??= []).push({ start: release - RAGE_JUMP.half, end: release + RAGE_JUMP.half, height: RAGE_JUMP.height });
    }
    addGazes(replay, boss);
    for (const missile of replay.missiles)
      if (BLOOD_SHARDS.includes(missile.skill) || SHARDS_OF_RAGE.includes(missile.skill)) missile.look = { style: "ball", color: "#ff2a5a", radius: BLOOD_SHARD_RADIUS };
    for (const actor of boss) {
      const change = actor.casts.find((cast) => cast.skill === ABOMINATION.cast);
      if (change) actor.size = { times: Int32Array.of(actor.start, change.start), values: Float32Array.of(1, ABOMINATION.size) };
    }
    for (const actor of boss) for (const shield of BLOOD_SHIELDS) for (const span of timesWith(actor, shield)) shapes.push(areaAt(actor, span, { size: [140], color: "#e04ac8", opacity: 0.3, style: "dome" }));
    for (const { species, look } of ADDS) for (const add of npcsOf(replay, ...species)) shapes.push(areaAt(add, add, look));
    for (const player of playersOf(replay)) {
      for (const corruption of CORRUPTIONS) for (const span of timesWith(player, corruption)) shapes.push(areaAt(player, span, { size: [180], color: "#ff9a2a", opacity: 0.35 }));
      for (const span of timesWith(player, UNSTABLE_BLOOD)) shapes.push(areaAt(player, span, { size: [120], color: "#ff2a4a", opacity: 0.45, isGrowing: true }));
      for (const span of timesWith(player, ZEALOUS_BENEDICTION)) shapes.push(areaAt(player, span, { size: [180], color: "#ffc83c", opacity: 0.4, isGrowing: true }));
      for (const span of timesWith(player, SACRIFICE)) {
        shapes.push(areaAt(player, span, { size: [100], color: "#ff1a2a", opacity: 0.6, style: "energy" }));
        const spot = { x: 0, y: 0, z: 0 };
        /* half a second in, when they have arrived */
        if (positionAt(player.path, span.start + 500, spot)) replay.fixtures.push({ kind: "bloodstone", ...standing([spot.x, spot.y, spot.z]), radius: SACRIFICE_CRYSTALS, states: { times: [0, span.start, span.end], names: ["", "up", ""] } });
      }
    }
  },
};
