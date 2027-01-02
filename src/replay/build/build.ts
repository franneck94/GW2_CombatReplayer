import { encounters, minions, PROFESSION_COLORS, skills, type EncounterInfo } from "../../data/index.ts";
import { encounterModules } from "../../encounters/index.ts";
import { addMechanics } from "../../encounters/mechanics.ts";
import { addSpecialKeys } from "../../encounters/special-keys.ts";
import { phaseRules } from "../../encounters/phases/index.ts";
import type { EncounterContext } from "../../encounters/types.ts";
import type { RawLog } from "../../evtc/reader.ts";
import { modeOf, type Mode } from "../mode.ts";
import { DefianceState, LifeState, type Actor, type ActorRole, type Control, type HeadMark, type Hits, type Message, type Replay, type Side } from "../model.ts";
import { facingAt, StepTrackBuilder, valueAt } from "../tracks.ts";
import { ownerOf, type Agent } from "./agents.ts";
import { buildBorders } from "./borders.ts";
import { buildBoons } from "./boons.ts";
import { buildDamage } from "./damage.ts";
import { AgentHistory, collectEvents, type Events } from "./events.ts";
import { findGliding } from "./gliding.ts";
import { addInstantCasts, professionOf, specOf } from "./instant-casts.ts";
import { buildLinks } from "./links.ts";
import { invulnerablePhases } from "./phases.ts";
import { buildPortals, PORTAL_EFFECTS } from "./portals.ts";
import { areasBeside, buildMissiles, buildShapes, guidOf } from "./shapes.ts";
import { buildSkillBar } from "./skill-bar.ts";

const ENEMY_COLOR = "#ff5a3c";
const NEUTRAL_COLOR = "#e0d8c8";
const MIN_BOSS_CAST = 500;

/** Everybody who takes part in the fight, without miniatures and critters */
class Participants {
  private readonly attackers = new Set<Agent>();
  private readonly foes = new Set<Agent>();
  private readonly species: Set<number>;

  constructor(
    private readonly events: Events,
    private readonly info: EncounterInfo | undefined,
    bossId: number,
  ) {
    this.species = new Set([bossId, ...(info?.targets ?? []), ...(info?.trash ?? []), ...(info?.friendly ?? [])]);
    for (const { source, target, isFoe } of events.hits) {
      if (source) this.attackers.add(source);
      if (!source || !target || !isFoe) continue;
      if (ownerOf(source).kind === "player") this.foes.add(target);
      if (ownerOf(target).kind === "player") this.foes.add(source);
    }
  }

  includes(agent: Agent): boolean {
    if (agent.kind === "player") return true;
    if (this.events.isSummary || encounterModules[this.info?.key ?? ""]?.isRelevant?.(agent, this.events)) return true;
    if (!this.events.histories.get(agent)?.pathTimes.length) return false;
    if (agent.kind === "npc" && this.species.has(agent.speciesId)) return true;
    if (ownerOf(agent).kind === "player") return agent.kind === "npc" && (this.attackers.has(agent) || agent.speciesId in minions);
    return this.foes.has(agent);
  }

  sideOf(agent: Agent): Side {
    if (ownerOf(agent).kind === "player") return "squad";
    if (this.info?.friendly.includes(agent.speciesId)) return "friendly";
    return this.foes.has(agent) || this.info?.targets.includes(agent.speciesId) || this.info?.trash.includes(agent.speciesId) ? "enemy" : "friendly";
  }
}

/** All enemies are adds until the bosses are known. */
function roleOf(agent: Agent, side: Side): ActorRole {
  if (agent.kind === "player") return "player";
  if (side === "squad") return minions[agent.speciesId] ?? "pet";
  return side === "enemy" ? "add" : "friend";
}

function presenceTrack(agent: Agent, origin: number) {
  const track = new StepTrackBuilder();
  if (agent.kind === "player") track.push(agent.start - origin, 1);
  else {
    for (const [start, end] of agent.presence) {
      track.push(start - origin, 1);
      track.push(end - origin, 0);
    }
  }
  return track.build();
}

/** arcdps uses names like this if it does not know the real one. */
const isPlaceholder = (name: string) => /^(?:ch|gd|at)\d+-\d+/.test(name);

/** After the death of an enemy a log can still have health for it, like the Icebrood Construct that is back at 100%. */
function untilDeath(health: Actor["health"], life: Actor["life"]): Actor["health"] {
  if (life.values.at(-1) !== LifeState.Dead) return health;
  const death = life.times.at(-1)!;
  const kept = health.times.findLastIndex((time) => time <= death) + 1;
  return { times: health.times.slice(0, kept), values: health.values.slice(0, kept) };
}

function buildActor(id: number, agent: Agent, history: AgentHistory, side: Side, events: Events): Omit<Actor, "casts" | "master"> {
  const path = history.buildPath();
  return {
    id,
    kind: agent.kind,
    side,
    role: roleOf(agent, side),
    speciesId: agent.speciesId,
    name: isPlaceholder(agent.name) ? "" : agent.name,
    account: agent.account,
    subgroup: agent.subgroup,
    profession: professionOf(agent),
    spec: agent.kind === "player" ? specOf(agent) : "",
    isRecorder: agent === events.recorder,
    isCommander: history.isCommander,
    isDrawn: agent.isDrawn,
    hitboxWidth: agent.hitboxWidth,
    hitboxHeight: agent.hitboxHeight,
    start: agent.start - events.origin,
    end: agent.end - events.origin,
    presence: presenceTrack(agent, events.origin),
    maxHealth: history.maxHealth,
    path,
    facing: history.facing.build(),
    health: side === "enemy" ? untilDeath(history.health.build(), history.life.build()) : history.health.build(),
    barrier: history.barrier.build(),
    defianceState: history.defianceState.build(),
    defiance: history.defiance.build(),
    life: history.life.build(),
    targetable: history.targetable.build(),
    weaponSet: history.weaponSet.build(),
    gliding: agent.kind === "player" ? findGliding(path, history.glider.build(), events.end) : undefined,
    states: history.states.times.length > 0 ? history.states : undefined,
    buffs: [...history.buffs.values()].map((stacks) => stacks.build()).filter((track) => track.times.length > 0),
  };
}

const STABILITY = 1122;

/** Some knocks are written as several kinds at once, and one can follow the other before it is over. */
function buildControls(all: Events["controls"], agent: Agent, buffs: Actor["buffs"]): Control[] {
  const stability = buffs.find((track) => track.buff === STABILITY);
  /* arcdps also writes what Stability has stopped. The stack that it takes for this is gone at the same moment. */
  const isStopped = (time: number) => stability !== undefined && (stability.stacks[stability.times.findLastIndex((change) => change < time)] ?? 0) > 0;
  const controls: Control[] = [];
  for (const { time: start, target, kind, duration } of all) {
    if (target !== agent || isStopped(start)) continue;
    const last = controls.at(-1);
    if (last && start < last.end && (kind === last.kind || start - last.start < 100)) last.end = Math.max(last.end, start + duration);
    else controls.push({ start, end: start + duration, kind });
  }
  return controls;
}

/** The sign above the head of those who cannot do anything */
const CONTROL_COLORS: Record<Control["kind"], string> = { knockdown: "#ffd23c", launch: "#ffd23c", float: "#8fd8ff", fear: "#ff5ad0" };

/** No sign over those who are downed or dead, that they cannot act shows already */
function buildStunMarks(controls: Control[], { times, values }: Actor["life"]): HeadMark[] {
  return controls.flatMap(({ start, end, kind }): HeadMark[] => {
    if (valueAt({ times, values }, start, LifeState.Alive) !== LifeState.Alive) return [];
    const fall = times.find((time, index) => time > start && values[index] !== LifeState.Alive);
    return [{ start, end: Math.min(end, fall ?? end), color: CONTROL_COLORS[kind], symbol: "stun" }];
  });
}

function buildHits(all: Events["hits"], idOf: (agent: Agent | undefined) => number): Hits {
  const hits = all.filter((hit) => idOf(hit.target) >= 0);
  return {
    times: Int32Array.from(hits, (hit) => hit.time),
    sources: Int16Array.from(hits, (hit) => idOf(hit.source)),
    targets: Int16Array.from(hits, (hit) => idOf(hit.target)),
    skills: Int32Array.from(hits, (hit) => hit.skill),
    amounts: Int32Array.from(hits, (hit) => hit.amount),
    kinds: Uint8Array.from(hits, (hit) => hit.kind),
  };
}

/** The most important first: the boss of the log, then the others with the most health */
function findBosses(actors: Actor[], hits: Hits, info: EncounterInfo | undefined, bossId: number): number[] {
  const wasHit = new Set(hits.targets);
  const enemies = actors.filter((actor) => actor.side === "enemy" && wasHit.has(actor.id));
  const main = enemies.find((actor) => actor.speciesId === bossId);
  const rank = (actor: Actor) => (actor === main ? Infinity : actor.maxHealth);
  return enemies
    .filter((actor) => {
      if (actor.speciesId === bossId) return true;
      /* some bosses change their species in the middle of the fight. Invisible helpers like that of Cairn have the name and health too, but never lose any. */
      if (main && actor.name === main.name && actor.maxHealth > main.maxHealth * 0.3 && actor.health.values.some((percent) => percent > 0 && percent < 100)) return true;
      return actor.kind === "npc" && info?.targets.includes(actor.speciesId);
    })
    .sort((a, b) => rank(b) - rank(a))
    .map((actor) => actor.id);
}

/** Everything that is the boss itself and not only one of its helpers. Some fights have two or three bosses. */
function markBosses(actors: Actor[], bosses: number[], species: Set<number>): void {
  const names = new Set(bosses.map((id) => actors[id]).filter((actor) => species.has(actor.speciesId)).map((actor) => actor.name));
  for (const actor of actors) {
    /* the numbers of gadgets do not mean anything */
    const isBoss = bosses.includes(actor.id) ? species.has(actor.speciesId) || names.has(actor.name) : actor.kind === "npc" && species.has(actor.speciesId);
    if (isBoss && actor.side === "enemy") actor.role = "boss";
  }
}

function findMessages(replay: Replay): Message[] {
  const messages: Message[] = [];
  const states = [undefined, "is downed", "died"];
  for (const actor of replay.actors.filter((entry) => entry.kind === "player")) {
    actor.life.times.forEach((time, index) => {
      const state = actor.life.values[index];
      if (state === LifeState.Alive) {
        if (index > 0) messages.push({ time, kind: "up", actor: actor.id, text: "is back up" });
      } else messages.push({ time, kind: state === LifeState.Down ? "down" : "dead", actor: actor.id, text: states[state]! });
    });
  }
  for (const id of replay.bosses) {
    const boss = replay.actors[id];
    for (const cast of boss.casts) {
      const name = replay.skillNames[cast.skill];
      if (cast.duration >= MIN_BOSS_CAST && name) messages.push({ time: cast.start, kind: "cast", actor: id, text: name, skill: cast.skill });
    }
    /* the first state is only how it starts */
    boss.defianceState.times.forEach((time, index) => {
      if (index > 0 && boss.defianceState.values[index] === DefianceState.Active) messages.push({ time, kind: "defiance", actor: id, text: "breakbar" });
    });
  }
  return messages.sort((a, b) => a.time - b.time);
}

/** Many gadgets have the name of the boss, but they only make its effects and are not visible. */
function hideHelpers(actors: Actor[], bosses: number[]): void {
  const names = new Set(bosses.map((id) => actors[id].name));
  for (const actor of actors) if (actor.kind === "gadget" && names.has(actor.name) && !bosses.includes(actor.id)) actor.look = "hidden";
}

function isKill(events: Events, bosses: Actor[]): boolean {
  const [boss] = bosses;
  return events.hasReward || (boss !== undefined && (valueAt(boss.life, events.end, LifeState.Alive) === LifeState.Dead || valueAt(boss.health, events.end, 100) < 1));
}

/** Areas of skills of players that look like an attack of the boss: Coalescence of Ruin of revenants, three rectangles in a row */
const HIDDEN_EFFECTS = ["D37B86D576586B489A951153B598CDE6", "D66761A11B8FF344B3CEBE31F458896C"];

/** What a log or a report tells besides its events */
export interface LogInfo {
  bossId: number;
  build: number;
  /** For a boss that nobody hit */
  name?: string;
  mode?: Mode;
  skillNames: Map<number, string>;
}

export const buildReplay = (log: RawLog): Replay => buildFight(log).replay;

/** The replay together with the events it was made of, for what has to know more than the replay shows */
export function buildFight(log: RawLog): EncounterContext {
  const events = collectEvents(log);
  addInstantCasts(events);
  return assembleFight(events, { ...log, mode: modeOf(log, events), name: log.agents.find((agent) => agent.kind !== "player" && agent.speciesId === log.bossId)?.name });
}

export const assembleReplay = (events: Events, log: LogInfo): Replay => assembleFight(events, log).replay;

function assembleFight(events: Events, given: LogInfo): EncounterContext {
  const other = encounterModules[encounters[given.bossId]?.key ?? ""]?.bossOf?.(events);
  const log = other === undefined ? given : { ...given, bossId: other };
  const info = encounters[log.bossId];
  const encounterModule = encounterModules[info?.key ?? ""];

  const participants = new Participants(events, info, log.bossId);
  const agents = events.agents.agents.filter((agent) => participants.includes(agent));
  const ids = new Map(agents.map((agent, index) => [agent, index]));
  const idOf = (agent: Agent | undefined) => (agent && ids.get(agent)) ?? -1;

  const actors = agents.map((agent, id): Actor => {
    const history = events.histories.get(agent) ?? new AgentHistory();
    const actor = buildActor(id, agent, history, participants.sideOf(agent), events);
    const petCasts = () => agents.filter((pet) => pet.master === agent).flatMap((pet) => events.histories.get(pet)?.casts ?? []);
    const skillBar = agent.kind === "player" ? buildSkillBar(actor, history.casts, actor.weaponSet, actor.buffs, (skill) => nameOf(skill, log), petCasts()) : undefined;
    if (agent.kind === "player") {
      actor.controls = buildControls(events.controls, agent, actor.buffs);
      actor.marks = buildStunMarks(actor.controls, actor.life);
    }
    return { ...actor, skillBar, master: agent.master ? idOf(ownerOf(agent)) : -1, casts: history.casts.map((cast) => ({ ...cast, target: idOf(cast.target) })) };
  });

  const colorOf = (agent: Agent | undefined) => {
    if (!agent) return NEUTRAL_COLOR;
    return PROFESSION_COLORS[professionOf(ownerOf(agent))] ?? (participants.sideOf(agent) === "enemy" ? ENEMY_COLOR : NEUTRAL_COLOR);
  };
  const ignoredEffects = new Set([...PORTAL_EFFECTS, ...HIDDEN_EFFECTS, ...(encounterModule?.effects ?? []).map((effect) => guidOf(effect) ?? effect)]);
  const looks = new Map(Object.entries(encounterModule?.looks ?? {}).map(([name, look]) => [guidOf(name) ?? name, look]));
  const facingOf = (agent: Agent | undefined, time: number) => {
    const facing = actors[idOf(agent)]?.facing;
    return facing?.times.length ? facingAt(facing, time, 0) : undefined;
  };
  const { shapes, sparks } = buildShapes(events, info?.key ?? "", idOf, colorOf, ignoredEffects, looks, facingOf);
  const hits = buildHits(events.hits, idOf);
  const bosses = findBosses(actors, hits, info, log.bossId);
  hideHelpers(actors, bosses);
  markBosses(actors, bosses, new Set([log.bossId, ...(info?.bosses ?? []), ...(encounterModule?.bosses ?? [])]));
  const usedSkills = new Set([...actors.flatMap((actor) => actor.casts.map((cast) => cast.skill)), ...events.hits.map((hit) => hit.skill), ...actors.flatMap((actor) => actor.buffs.map((buff) => buff.buff))]);

  const replay: Replay = {
    mode: log.mode,
    bossId: log.bossId,
    encounter: info?.key ?? "",
    name: actors[bosses[0]]?.name || log.name || "Unknown",
    mapId: events.mapId,
    arcBuild: log.build,
    gameBuild: events.gameBuild,
    startedAt: events.startedAt,
    start: 0,
    end: events.end,
    isSuccess: isKill(events, bosses.map((id) => actors[id])),
    actors,
    bosses,
    phases: [],
    /* the damage of a second is not a hit that could be shown */
    hits: events.isSummary ? buildHits([], idOf) : hits,
    damage: [],
    cc: [],
    sparks,
    shapes,
    links: buildLinks(events, encounterModule?.links ?? [], idOf),
    missiles: buildMissiles(events.missiles, idOf),
    messages: [],
    squadMarkers: events.squadMarkers.map((marker) => ({ ...marker, end: Math.min(marker.end, events.end) })),
    fixtures: [],
    skillNames: Object.fromEntries([...usedSkills].map((id) => [id, nameOf(id, log)])),
  };
  const context: EncounterContext = { events, replay, guidOf, actorOf: (agent: Agent | undefined) => actors[idOf(agent)] };
  const boss = actors[bosses[0]];
  /* before the encounter, as it can rename the phases */
  replay.phases = (boss && phaseRules[replay.encounter]?.(context, boss)) || invulnerablePhases(boss, events.end);
  encounterModule?.adjust?.(context);
  addMechanics(context);
  addSpecialKeys(replay);
  replay.shapes.push(...buildBorders(actors, agents, events, replay.end), ...buildPortals(events, idOf));
  if (events.areas) replay.shapes.push(...areasBeside(events.areas, replay.shapes, actors, idOf));
  replay.shapes.sort((a, b) => a.start - b.start);
  replay.missiles.sort((a, b) => a.start - b.start);
  replay.messages = findMessages(replay);
  /* after the encounter, as it can still change who is a boss */
  Object.assign(replay, buildDamage(events.hits, actors, idOf));
  if (!events.isSummary) replay.boons = buildBoons(events, actors, idOf);
  return context;
}

/** The log has the names in the language of the player. Skills without a name only have their number there. */
function nameOf(skill: number, log: LogInfo): string {
  const name = log.skillNames.get(skill) ?? "";
  return name === "" || /^\d+$/.test(name) ? (skills[skill]?.name ?? "") : name;
}
