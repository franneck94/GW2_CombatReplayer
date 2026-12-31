import type { Actor, Highlight, Phase } from "../replay/model.ts";
import { valueAt } from "../replay/tracks.ts";
import { area, placeFixtures, standing, timesWith, type Place, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const SAUL = 17126;
/** Saul in his chains, a gadget with the same health in every log */
const PRISONER_HEALTH = 1_000_980;
const DEIMOS = 17154;
/** In the last phase a gadget with these amounts of health takes the place of the boss. */
const GIANT_HEALTH = 50_049_000;
const BOND_HEALTH = 239_040;

const NAMES: Record<number, string> = {
  17126: "Saul D'Alessio",
  17206: "Saul (Thief)",
  17335: "Saul (Gambler)",
  17163: "Saul (Drunkard)",
  17161: "Saul (Gambler's Clone)",
  17355: "Saul (Gambler)",
  17221: "Grasping Hands",
  17303: "Demonic Tear",
  17332: "Rapid Decay",
};
const BOSS_ADDS = [17206, 17335, 17163];
/** The time to free the prisoner, before the boss appears */
const MIN_PRE_EVENT = 5000;

const UNNATURAL_SIGNET = 38224;
const SHOCK_WAVE = 37982;
/** Saul, freed, holds a shield in the middle against it. In the challenge mode he stays in his chains. */
const MIND_CRUSH = 37613;
const MIND_CRUSH_DURATION = 5000;
const SAFE_DOME: [number, number, number] = [-8421.8, 3091.7, -4013];
const DOME_RADIUS = 180;

const CHOSEN_BY_GREEN = 37730;
const GREEN_RADIUS = 180;
/** Everybody inside of the green circle gets it shortly before they go to the demonic realm, and again before they come back. */
const TELEPORT = 38169;
const ARRIVAL_DURATION = 900;
/** The realm is far above the platform. */
const REALM_HEIGHT = -14083;
const isInRealm = (z: number) => Math.abs(z - REALM_HEIGHT) < 1500;
/** Those who are there at nearly the same time are together. */
const MAX_REALM_GAP = 1500;

/** The one of the boss, and the one of him before the fight */
export const ANNIHILATE = [38208, 37929];
const ANNIHILATE_DURATION = 4750;
const SLICE_EFFECT = "DeimosAnnihilateSliceIndicator";
/** In the demonic realm there is only one slice, and its effect stays longer than until the hit. */
const REALM_SLICE_EFFECT = "A94E1EFBE56CA2469D137736D58A3146";
const SLICE_DURATION = 1500;
const SLICE_RADIUS = 900;
const SLICE_ANGLE = 36;
/** At rotation 0 effects look to the north. */
const NORTH = Math.PI / 2;
const HANDS_EFFECT = "DeimosSoulFeast";
const HANDS_RADIUS = 90;

/** The giant hits the platform, and the wave runs over it in steps. */
const WAVE_EFFECT = "90211D9C24B56945A18891E5D7D793B9";
const WAVE_GAP = 2000;
const STRIKE_BEFORE = 1700;
const STRIKE_AFTER = 900;
const DEMONIC_CENTER = { x: -8092.6, y: 4177 };
/** So that his arms do not cover the players */
const GIANT_DISTANCE = 480;

/** The prisoner hangs above the platform, and at first a chain for each of the bonds holds him. */
const CAGE: [number, number, number] = [-8412, 3089, -4110];
const CHAINS: Place[] = [{ point: [-8368, 4256, -4011] }, { point: [-8447, 1882, -4010] }, { point: [-7237, 3035, -4011] }, { point: [-9611, 3119, -4011] }];

/** The giant is there all the time, but only awakes in the last phase. */
function awakeTime(giant: Actor, fightStart: number): number | undefined {
  /* before the fight its health is not known, and the log can have anything there */
  return giant.health.times.find((time, index) => time > fightStart && giant.health.values[index] <= 10.01 && giant.health.values[index] > 0);
}

function findPhases(boss: Actor | undefined, lastPhase: number | undefined, adds: Actor[], end: number): Phase[] {
  const start = boss?.health.times[0] ?? 0;
  const phases: Phase[] = [];
  if (start > MIN_PRE_EVENT) phases.push({ name: "Pre Event", start: 0, end: start });
  phases.push({ name: "100% - 10%", start, end: lastPhase ?? end });
  for (const add of adds) {
    if (lastPhase === undefined || add.start < lastPhase) phases.push({ name: /\((.+)\)/.exec(add.name)?.[1] ?? add.name, start: add.start, end: Math.min(add.end, end), isExtra: true });
  }
  if (lastPhase !== undefined) phases.push({ name: "10% - 0%", start: lastPhase, end });
  return phases;
}

function addMindCrush({ replay }: EncounterContext, boss: Actor): void {
  const sauls = replay.actors.filter((actor) => actor.kind === "npc" && actor.speciesId === SAUL);
  for (const { skill, start } of boss.casts) {
    if (skill !== MIND_CRUSH || !sauls.some((saul) => start >= saul.start && start <= saul.end)) continue;
    replay.shapes.push(area({ size: [DOME_RADIUS], start, end: start + MIND_CRUSH_DURATION, color: "#4aa8ff", opacity: 0.35, style: "dome", point: SAFE_DOME }));
  }
}

/** The log can miss that it was removed, so it also ends when its time has run out. */
function findSignets(bosses: Actor[]): Highlight[] {
  const signets: Highlight[] = [];
  for (const track of bosses.flatMap((boss) => boss.buffs.filter(({ buff }) => buff === UNNATURAL_SIGNET))) {
    track.times.forEach((start, index) => {
      if (track.stacks[index] === 0) return;
      const end = Math.min(track.ends[index], track.times[index + 1] ?? Infinity);
      const last = signets.at(-1);
      if (last && start <= last.end) last.end = Math.max(last.end, end);
      else signets.push({ name: "Unnatural Signet", start, end });
    });
  }
  /* the damage in one of these is a burst */
  return signets.sort((a, b) => a.start - b.start).map((signet, index) => ({ ...signet, name: `Burst ${index + 1} (Unnatural Signet)` }));
}

function addGreenTeleports({ replay }: EncounterContext): void {
  for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
    for (const span of timesWith(player, CHOSEN_BY_GREEN)) replay.shapes.push(area({ ...span, size: [GREEN_RADIUS], color: "#2fd45a", opacity: 0.35, isGrowing: true, anchor: player.id }));
  }
}

/** A circle on the ground where somebody disappears, and one where they arrive. The time that players spend in the realm is a phase of its own. */
function addPorts({ replay }: EncounterContext, end: number): void {
  const visits: TimeSpan[] = [];
  const mark = (point: [number, number, number], start: number, end: number) => replay.shapes.push(area({ size: [60], start, end, color: "#5cffa0", opacity: 0.7, point }));
  for (const { buffs, path: { times, points } } of replay.actors.filter((actor) => actor.kind === "player")) {
    const track = buffs.find(({ buff }) => buff === TELEPORT);
    const ports = [...(track?.times ?? [])].filter((_, index) => track!.stacks[index] > 0);
    let entered: number | undefined;
    times.forEach((time, index) => {
      const isInside = isInRealm(points[index * 3 + 2]);
      if (isInside === (entered !== undefined)) return;
      if (index > 0) {
        const [x, y, z] = points.slice(index * 3 - 3, index * 3);
        mark([x, y, z], ports.findLast((start) => start <= time && start > time - 2500) ?? time - ARRIVAL_DURATION, time);
        mark([points[index * 3], points[index * 3 + 1], points[index * 3 + 2]], time, time + ARRIVAL_DURATION);
      }
      if (entered !== undefined) visits.push({ start: entered, end: time });
      entered = isInside ? time : undefined;
    });
    if (entered !== undefined && entered < end) visits.push({ start: entered, end });
  }
  visits.sort((a, b) => a.start - b.start);
  const groups: TimeSpan[] = [];
  for (const { start, end } of visits) {
    const last = groups.at(-1);
    if (last && start < last.end + MAX_REALM_GAP) last.end = Math.max(last.end, end);
    else groups.push({ start, end });
  }
  /* the fights against the shapes of Saul are there too, but they have their own names */
  const isNamed = ({ start }: TimeSpan) => replay.phases.some((phase) => phase.isExtra && Math.abs(phase.start - start) < MAX_REALM_GAP);
  replay.phases.push(...groups.filter((group) => !isNamed(group)).map((group) => ({ name: "Demonic Realm", ...group, isExtra: true })));
}

/** The cage goes when the last chain breaks. Then Saul stands there: first as the gadget with his health, and later in the log he is somebody else. */
function addCage({ events, replay }: EncounterContext, boss: Actor | undefined, prisoner: Actor | undefined, saul: Actor | undefined): void {
  const chains = placeFixtures(events, "chain", CHAINS).map((chain) => ({ ...chain, to: CAGE }));
  /* without the states of the chains, all of them break when the boss appears */
  const start = boss ? boss.health.times[0] ?? 0 : Infinity;
  for (const chain of chains) {
    /* another gadget at the same place has other states */
    const broken = chain.states.names.indexOf("off");
    chain.states = { times: [broken >= 0 ? chain.states.times[broken] : start], names: ["off"] };
  }
  const freed = Math.max(...chains.map(({ states }) => states.times[0]));
  replay.fixtures.push(...chains, { kind: "cage", ...standing(CAGE), states: { times: [freed], names: ["off"] } });
  if (!prisoner || freed === Infinity || (saul && saul.start <= freed)) return;
  prisoner.look = "saul";
  prisoner.name = NAMES[SAUL];
  prisoner.path = standing(SAFE_DOME).path;
  prisoner.presence = { times: Int32Array.of(freed, saul?.start ?? prisoner.end), values: Float32Array.of(1, 0) };
}

/** The pizza slices of Annihilate, ten of them on the platform. The black oil comes from the effects that are known by their size. */
function addSlices({ events, replay, guidOf }: EncounterContext): void {
  const slices = guidOf(SLICE_EFFECT);
  for (const { guid, time: start, end, point, rotation } of events.effects) {
    if (guid !== slices && guid !== REALM_SLICE_EFFECT) continue;
    replay.shapes.push(area({ kind: "pie", size: [SLICE_RADIUS, SLICE_ANGLE], start, end: Math.min(end, start + SLICE_DURATION), color: "#ff9a18", opacity: guid === slices ? 0.14 : 0.3, isGrowing: true, point, rotation: rotation + NORTH }));
  }
}

/** Some logs say that he stops at once, but he always goes on until the slices hit and he stands again. */
function finishAnnihilate({ replay }: EncounterContext): void {
  for (const cast of replay.actors.flatMap((actor) => actor.kind === "npc" ? actor.casts : [])) {
    if (!ANNIHILATE.includes(cast.skill)) continue;
    cast.end = Math.max(cast.end, cast.start + ANNIHILATE_DURATION);
    [cast.duration, cast.isCancelled] = [cast.end - cast.start, false];
  }
}

/** The circle under the hands. The effect comes again every second while they are there, so the times at one place are one area. */
function addHands({ events, replay, guidOf }: EncounterContext): void {
  const hands = guidOf(HANDS_EFFECT);
  const places = new Map<string, { point: [number, number, number]; spans: TimeSpan[] }>();
  for (const { guid, time: start, end, point } of events.effects) {
    if (guid !== hands) continue;
    const key = point.map(Math.round).join();
    let place = places.get(key);
    if (!place) places.set(key, (place = { point, spans: [] }));
    const last = place.spans.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else place.spans.push({ start, end });
  }
  for (const { point, spans } of places.values()) for (const span of spans) replay.shapes.push(area({ ...span, size: [HANDS_RADIUS], color: "#c00c24", opacity: 0.35, style: "hands", point }));
}

/** He looks to the middle of the platform. */
function placeGiant(giant: Actor): void {
  const { points } = giant.path;
  const angle = Math.atan2(DEMONIC_CENTER.y - points[1], DEMONIC_CENTER.x - points[0]);
  giant.facing = { times: Int32Array.of(0), values: Float32Array.of(angle) };
  for (let index = 0; index < points.length; index += 3) {
    points[index] -= Math.cos(angle) * GIANT_DISTANCE;
    points[index + 1] -= Math.sin(angle) * GIANT_DISTANCE;
  }
}

/** arcdps does not log the attacks of gadgets, but their effects show when he strikes. */
function addShockWaves({ events, replay }: EncounterContext, giant: Actor): void {
  const waves = events.effects.filter((effect) => effect.guid === WAVE_EFFECT);
  waves.forEach(({ time: start }, index) => {
    if (index > 0 && start - waves[index - 1].time < WAVE_GAP) return;
    giant.casts.push({ skill: SHOCK_WAVE, start: start - STRIKE_BEFORE, end: start + STRIKE_AFTER, duration: STRIKE_BEFORE + STRIKE_AFTER, isInstant: false, isCancelled: false, target: -1, slot: -1, ready: start });
  });
  replay.skillNames[SHOCK_WAVE] ??= "Demonic Shock Wave";
}

/** The bonds can only be broken while they are visible. Until then a chain goes from each of them to the demon in the middle. */
function showBonds({ events, replay, actorOf }: EncounterContext): void {
  for (const [target, gadget] of events.attackTargets) {
    const bond = actorOf(gadget);
    if (bond?.maxHealth !== BOND_HEALTH) continue;
    bond.name = "Demonic Bond";
    bond.look = "bond";
    bond.presence = events.histories.get(target)?.targetable.build() ?? bond.presence;
    const broken = bond.presence.times.find((time, index) => time > 0 && index > 0 && bond.presence.values[index] === 0) ?? bond.end;
    const [x, y, z] = bond.path.points;
    replay.fixtures.push({ kind: "chain", ...standing([x, y, z]), to: [DEMONIC_CENTER.x, DEMONIC_CENTER.y, REALM_HEIGHT - 60], states: { times: [broken], names: ["off"] } });
  }
}

export const deimos: EncounterModule = {
  /* The circle of the hands is made here, so their effect is not drawn as it is, not even as a glow. */
  effects: [SLICE_EFFECT, REALM_SLICE_EFFECT, HANDS_EFFECT],

  isRelevant(agent, events) {
    const health = events.histories.get(agent)?.maxHealth ?? 0;
    return agent.kind === "gadget" && (health === GIANT_HEALTH || health === BOND_HEALTH || health === PRISONER_HEALTH);
  },

  adjust(context) {
    const { replay } = context;
    const find = (species: number) => replay.actors.find((actor) => actor.kind === "npc" && actor.speciesId === species);
    for (const actor of replay.actors) if (actor.kind === "npc" && actor.speciesId in NAMES) actor.name = NAMES[actor.speciesId];
    for (const actor of replay.actors) if (actor.kind === "gadget" && actor.maxHealth !== GIANT_HEALTH) actor.look = "hidden";
    showBonds(context);
    const boss = find(DEIMOS);
    const giant = replay.actors.find((actor) => actor.maxHealth === GIANT_HEALTH);
    const saul = find(SAUL);
    if (saul) [saul.side, saul.role] = ["friendly", "friend"];
    /* the squad loses if he dies, so his health is on the screen */
    const prisoner = replay.actors.find((actor) => actor.kind === "gadget" && actor.maxHealth === PRISONER_HEALTH);
    if (prisoner) [prisoner.side, prisoner.role, prisoner.healthBar] = ["friendly", "friend", "Shackled Prisoner"];

    const lastPhase = giant && awakeTime(giant, boss?.health.times[0] ?? 0);
    /* without the last phase, what the giant has there says nothing about the end */
    const end = (lastPhase !== undefined && giant?.health.times.at(-1)) || replay.end;
    if (giant) {
      giant.name = "Deimos";
      giant.look = "deimos-giant";
      placeGiant(giant);
      addShockWaves(context, giant);
      [giant.side, giant.role] = ["enemy", "boss"];
      giant.start = lastPhase ?? giant.end;
      giant.presence = { times: Int32Array.of(giant.start), values: Float32Array.of(1) };
      replay.isSuccess = valueAt(giant.health, replay.end, 100) < 0.5;
    }

    const adds = replay.actors.filter((actor) => actor.kind === "npc" && BOSS_ADDS.includes(actor.speciesId));
    const bonds = replay.actors.filter((actor) => actor.look === "bond");
    replay.bosses = [boss, giant, ...adds, ...bonds].filter((actor) => actor !== undefined).map((actor) => actor.id);
    replay.phases = findPhases(boss, lastPhase, adds, end);
    replay.highlights = findSignets([boss, giant].filter((actor) => actor !== undefined));
    addCage(context, boss, prisoner, saul);
    if (boss) addMindCrush(context, boss);
    addGreenTeleports(context);
    /* in the last phase everybody is there */
    addPorts(context, lastPhase ?? end);
    /* only now, so that their time does not count as one in the demonic realm */
    replay.phases = replay.phases.filter(({ name }) => !["Thief", "Gambler", "Drunkard"].includes(name));
    finishAnnihilate(context);
    addSlices(context);
    addHands(context);
  },
};
