/* Bastion of the Penitent: Mursaat Overseer and Samarog. Deimos has its own file. */
import { DefianceState, LifeState, type Actor, type Highlight } from "../replay/model.ts";
import { positionAt, valueAt } from "../replay/tracks.ts";
import { areaAt, castsOf, markTank, npcsOf } from "./casts.ts";
import { area, findGadgets, standing, timesIn, timesWith, type TimeSpan } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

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

/** From him over the whole arena, every three seconds. It is not drawn, the user does not want to see the ring. */
const SHOCKWAVE = "MursaarOverseerShockwave";
/** A player calls it with the special action key. Whoever is inside of its circle cannot be hurt. */
const PROTECT = { effect: "MursaarOverseerProtectBubble", radius: 180, duration: 5000, unfolding: 450 };
/** Jade scouts have a shield until it is dispelled, and explode at the end. */
const SCOUT = { species: 17181, shield: 38155, shieldRadius: 100, explosion: 37788, explosionRadius: 1200, delay: 1350 };

const SAMAROG = 17188;
const SPEAR_HEALTH = 104_580;
/** Measured from who was hit by it and who was not */
const SPEAR_RADIUS = 300;
const SPEAR_GLOW = 165;
/** A red circle warns before a spear falls. Those that come out of the green circles have none. */
const SPEAR_WARNING = "DB716FE8";
const WARNING_DURATION = 3600;
/** All spears pulse at the same time, twice right after each other. */
const EFFIGY_PULSE = 37901;
const PULSE_INTERVAL = 3000;
const PULSE_DURATION = 900;

/** Now and then all spears that are there fly back to him. The log only has the moment at which they are gone. */
const RECALL = { duration: 900, steps: 8, arc: 320, chest: 160 };

/** Runs from him to all sides. The spears that it reaches send out one of their own. */
const WAVE_EFFECT = "CCC4AB4F";
const WAVE_DURATION = 2100;
const WAVE_RADIUS = 1030;
const WAVE_WIDTH = 60;

/** The recess in the west, where he stands while his two helpers fight. While he is there, spears close it, and those beyond them die. */
const ALCOVE = {
  /** He is in it when he is farther west than this. */
  edge: -5250,
  /** The line of the spears, from the south to the north */
  from: [-5005, 2420, -5100] as [number, number, number],
  to: [-4940, 3680, -5100] as [number, number, number],
  /** Of the area behind them, on the map */
  middle: [-5700, 3050, -5100] as [number, number, number],
  size: [1400, 1260],
};

/** The one whom Samarog is fixed on, whom he looks at and hits: the tank */
const FIXATE_SAMAROG = 37868;
/** While his two helpers fight, a large bubble is around him. The log has no size of it. */
const INVULNERABLE = 762;
const BUBBLE_RADIUS = 420;

/** He jumps on the one whom he follows, and stomps on them until his bar is broken. */
const BRUTALIZE_JUMP = 38136;
const BRUTALIZE = 38013;
const FANATICAL_RESILIENCE = 38226;

/** How long before a shock wave he raises both spears, to ram them into the ground, and how long after it he is done */
const SLAM = { before: 1100, after: 1000 };
/** He swings a spear from his right to his left and back, which throws everybody away. */
const PRISONER_SWEEP = 38168;
const SWEEP = { before: 0, after: 4000 };

/**
 * Challenge mode: before he calls the spears back, a line warns from each of them to him. The effect points a quarter turn away from its line.
 * Those whom a spear hits stand up to 60 from the line.
 */
const SPEAR_RETURN = { effect: "E4ECA9E294BDAC46A18ABC7537E21332", width: 120 };

/** His two helpers and the buff of the one whom each of them follows */
const HELPERS = [{ species: 17208, fixate: 38223, color: "#5ab4ff" }, { species: 17124, fixate: 37693, color: "#ff9a3c" }];
/**
 * Guldhem's Anguished Bolt stuns where it lands, which is when its warning ends. Other attacks have the same one.
 * The radius is measured from the hits.
 */
const BOLT = { species: 17208, skill: 38314, earliest: 500, latest: 800, effect: "75283D5568D5AF4891C9E46335096684", radius: 300, flash: 500 };

/** One has to bring somebody to the other one. */
const BETRAYALS = [{ buff: 37966, radius: 300, color: "#2fd45a" }, { buff: 38247, radius: 80, color: "#8dff3a" }];
const BETRAYAL_DURATION = 6000;

/**
 * Challenge mode: at fixed times four tiles turn blue, and whoever does not stand on one when they explode dies.
 * Each player sees their own, so the log does not have them. There are four patterns, a diagonal and its turns,
 * which share no tile: where somebody survived tells which one was theirs.
 */
const BLUES = { first: 30_000, interval: 30_000, warning: 3000, flash: 500, color: "#3fe8ee" };

/** The same for the tiles of one pattern, counted in tiles from the south west */
const patternOf = (east: number, north: number) => ((east + north) % 2 === 0 ? (east + north) % 4 : (east - north + 4) % 4);

/** `tiles` are the middles of the sixteen. */
function addBlues({ replay }: EncounterContext, tiles: [number, number, number][]): Highlight[] {
  if (tiles.length !== 16) return [];
  const west = Math.min(...tiles.map(([x]) => x));
  const south = Math.min(...tiles.map(([, y]) => y));
  const indexOf = (x: number, y: number) => [Math.round((x - west) / TILE), Math.round((y - south) / TILE)];
  const place = { x: 0, y: 0, z: 0 };
  const highlights: Highlight[] = [];
  for (let at = BLUES.first; at - BLUES.warning < replay.end; at += BLUES.interval) {
    const start = at - BLUES.warning;
    highlights.push({ name: "Blue tiles, then they explode", start, end: Math.min(at, replay.end), color: BLUES.color });
    for (const player of replay.actors) {
      /* deaths show in the log a moment after the explosion */
      if (player.kind !== "player" || valueAt(player.life, at + 1500, LifeState.Alive) === LifeState.Dead || !positionAt(player.path, at, place)) continue;
      const [east, north] = indexOf(place.x, place.y);
      if (east < 0 || east > 3 || north < 0 || north > 3) continue;
      for (const point of tiles) {
        if (patternOf(...(indexOf(point[0], point[1]) as [number, number])) !== patternOf(east, north)) continue;
        const tile = { kind: "rectangle" as const, size: [TILE, TILE], color: BLUES.color, point, onlyFor: player.id };
        replay.shapes.push(area({ ...tile, start, end: at, opacity: 0.6, style: "swirl" }), area({ ...tile, start: at, end: at + BLUES.flash, opacity: 0.9, style: "energy" }));
      }
    }
  }
  return highlights;
}

/** The tiles that belong to the boss hurt everybody without protection. */
export const mursaatOverseer: EncounterModule = {
  effects: [SHOCKWAVE],
  /* a player calls it, but it belongs to the fight and not to their skills */
  looks: { [PROTECT.effect]: { isPlayerSkill: false, color: "#4ab4ff", opacity: 0.3 } },

  adjust(context) {
    const { events, replay, actorOf, guidOf } = context;
    const highlights: Highlight[] = [];
    const protect = guidOf(PROTECT.effect);
    for (const { guid, time, end, point, source } of events.effects) {
      if (guid !== protect) continue;
      const player = actorOf(source);
      highlights.push({ name: "Protect put down", start: time, end: time, color: "#4ab4ff", players: player && [player.id] });
      /* besides the circle on the ground, which comes with the effect */
      const until = end > time ? Math.min(end, time + PROTECT.duration) : time + PROTECT.duration;
      replay.shapes.push(area({ size: [PROTECT.radius], startRadius: 0, growsFor: PROTECT.unfolding, start: time, end: until, color: "#4ab4ff", opacity: 0.22, style: "dome", point }));
    }
    const scouts = npcsOf(replay, SCOUT.species);
    for (const scout of scouts) for (const span of timesWith(scout, SCOUT.shield)) replay.shapes.push(areaAt(scout, span, { size: [SCOUT.shieldRadius], color: "#ffd83a", style: "dome" }));
    for (const { actor, cast: { start } } of castsOf(scouts, SCOUT.explosion)) replay.shapes.push(areaAt(actor, { start, end: start + SCOUT.delay }, { size: [SCOUT.explosionRadius], color: "#ff2a1a", opacity: 0.12, isGrowing: true }));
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
    /* all sixteen, also those that never changed their state */
    if (replay.mode === "CM") highlights.push(...addBlues(context, findGadgets(events, ({ agent }) => agent.hitboxWidth === CLAIM_SIZE).map(({ point }) => point)));
    replay.highlights = highlights.sort((a, b) => a.start - b.start);
  },
};

function addSpears({ events, replay }: EncounterContext): void {
  for (const { guid, time: start, point } of events.effects) if (guid.startsWith(SPEAR_WARNING)) replay.shapes.push(area({ size: [SPEAR_RADIUS], start, end: start + WARNING_DURATION, color: "#ff2a1a", opacity: 0.25, isGrowing: true, point }));
  const pulse = replay.hits.times.find((_, index) => replay.hits.skills[index] === EFFIGY_PULSE);
  for (const { start, end, path: { points } } of replay.actors.filter((actor) => actor.look === "spear")) {
    const place = { point: [points[0], points[1], points[2]] as [number, number, number] };
    replay.shapes.push(area({ ...place, size: [SPEAR_RADIUS], start, end, color: "#ff2a1a", opacity: 0.12, isOutline: true }), area({ ...place, size: [SPEAR_GLOW], start, end, color: "#ffc860", opacity: 0.3 }));
    if (pulse === undefined) continue;
    for (let time = pulse + Math.ceil((start - pulse) / PULSE_INTERVAL) * PULSE_INTERVAL; time < end; time += PULSE_INTERVAL) replay.shapes.push(area({ ...place, size: [SPEAR_RADIUS], start: time, end: Math.min(end, time + PULSE_DURATION), color: "#ffb84a", opacity: 0.55 }));
  }
}

/** Lets those that are gone at the same moment fly to him, in an arc. It changes until when they are there, so their areas are made before. */
function recallSpears({ replay }: EncounterContext, boss: Actor): void {
  const spears = replay.actors.filter((actor) => actor.look === "spear");
  const ends = spears.map((spear) => spear.end);
  for (const spear of spears) {
    const end = spear.end;
    /* a single one can have been destroyed, and at the end of the fight everything is gone */
    const isRecalled = end < replay.end - RECALL.duration && ends.filter((other) => Math.abs(other - end) < 100).length > 1;
    const target = { x: 0, y: 0, z: 0 };
    if (!isRecalled || !positionAt(boss.path, end, target)) continue;
    const [x, y, z] = spear.path.points;
    const times = [spear.path.times[0], end - 100, end];
    const points = [x, y, z, x, y, z, x, y, z];
    for (let step = 1; step <= RECALL.steps; step++) {
      const part = step / RECALL.steps;
      /* faster and faster, as he pulls at them. Up is where the height gets smaller. */
      const way = part * part;
      times.push(end + part * RECALL.duration);
      points.push(x + (target.x - x) * way, y + (target.y - y) * way, z + (target.z - RECALL.chest - z) * way - Math.sin(Math.PI * part) * RECALL.arc);
    }
    spear.path = { times: Int32Array.from(times), points: Float32Array.from(points), jumps: new Uint8Array(times.length) };
    spear.facing = { times: Int32Array.of(end), values: Float32Array.of(Math.atan2(target.y - y, target.x - x)) };
    spear.states = { times: [end], names: ["recalled"] };
    spear.end = end + RECALL.duration;
    spear.presence = { times: Int32Array.of(spear.start, spear.end), values: Float32Array.of(1, 0) };
  }
}

/** When he stands in the recess */
function alcoveStays({ path: { times, points } }: Actor, end: number): TimeSpan[] {
  const spans: TimeSpan[] = [];
  let since: number | undefined;
  times.forEach((time, index) => {
    const isThere = points[index * 3] < ALCOVE.edge;
    if (isThere) since ??= time;
    else if (since !== undefined) {
      spans.push({ start: since, end: time });
      since = undefined;
    }
  });
  if (since !== undefined) spans.push({ start: since, end });
  return spans;
}

function addAlcoveSpears({ replay }: EncounterContext, boss: Actor): void {
  const stays = alcoveStays(boss, replay.end);
  if (stays.length === 0) return;
  const states = { times: stays.flatMap(({ start, end }) => [start, end]), names: stays.flatMap(() => ["on", "off"]) };
  replay.fixtures.push({ kind: "palisade", ...standing(ALCOVE.from), to: ALCOVE.to, states });
  const [fromX, fromY] = ALCOVE.from;
  const [toX, toY] = ALCOVE.to;
  for (const span of stays) {
    replay.shapes.push(
      area({ ...span, kind: "rectangle", size: [Math.hypot(toX - fromX, toY - fromY), 30], rotation: Math.atan2(toY - fromY, toX - fromX), color: "#ff2a1a", opacity: 0.5, point: [(fromX + toX) / 2, (fromY + toY) / 2, ALCOVE.from[2]] }),
      area({ ...span, kind: "rectangle", size: ALCOVE.size, color: "#ff2a1a", opacity: 0.2, point: ALCOVE.middle, isOnlyOnMap: true }),
    );
  }
}

/** The jump, the stomping while the bar is there, and how he recovers after it */
function brutalizeStates(boss: Actor): NonNullable<Actor["states"]> {
  const states: NonNullable<Actor["states"]> = { times: [], names: [] };
  const add = (time: number, name: string) => {
    states.times.push(time);
    states.names.push(name);
  };
  for (const bar of timesWith(boss, FANATICAL_RESILIENCE)) {
    const jump = boss.casts.find(({ skill, end }) => skill === BRUTALIZE_JUMP && Math.abs(end - bar.start) < 500);
    if (jump) add(jump.start, "jump");
    add(bar.start, "stomp");
    add(bar.end, "stagger");
    add(Math.max(bar.end + 1, boss.casts.findLast(({ skill, start }) => skill === BRUTALIZE && start <= bar.end)?.end ?? bar.end), "");
  }
  return states;
}

/** Adds something that he does at these times, between what else he does */
function addMoves(boss: Actor, name: string, times: number[], { before, after }: typeof SLAM): void {
  const changes = boss.states!.times.map((time, index) => ({ time, name: boss.states!.names[index] }));
  const isBusy = (time: number) => (changes.findLast((change) => change.time <= time)?.name ?? "") !== "";
  const moves = times.filter((time) => !isBusy(time - before) && !isBusy(time)).flatMap((time) => {
    const [start, end] = [{ time: time - before, name }, { time: time + after, name: "" }];
    /* if he already goes on to something else, that ends the move */
    return changes.some(({ time }) => time > start.time && time <= end.time) ? [start] : [start, end];
  });
  const all = [...changes, ...moves].sort((a, b) => a.time - b.time);
  boss.states = { times: all.map(({ time }) => time), names: all.map(({ name }) => name) };
}

function addSpearLines({ events, replay }: EncounterContext, boss: Actor): void {
  const seen = new Set<string>();
  const him = { x: 0, y: 0, z: 0 };
  for (const { guid, time, end, point, rotation } of events.effects) {
    /* the log has some of them twice */
    const key = `${time} ${point.join()}`;
    if (guid !== SPEAR_RETURN.effect || seen.has(key) || !positionAt(boss.path, time, him)) continue;
    seen.add(key);
    const [length, angle] = [Math.hypot(him.x - point[0], him.y - point[1]), rotation - Math.PI / 2];
    const middle: [number, number, number] = [point[0] + (Math.cos(angle) * length) / 2, point[1] + (Math.sin(angle) * length) / 2, point[2]];
    replay.shapes.push(area({ kind: "rectangle", size: [length, SPEAR_RETURN.width], start: time, end, color: "#ff5a1e", opacity: 0.35, isGrowing: true, point: middle, rotation: angle }));
  }
}

function addHelperAttacks({ events, replay }: EncounterContext): void {
  for (const { species, fixate, color } of HELPERS) {
    for (const helper of npcsOf(replay, species)) {
      for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
        for (const span of timesWith(player, fixate)) {
          const [start, end] = [Math.max(span.start, helper.start), Math.min(span.end, helper.end)];
          if (start < end) replay.links.push({ kind: "beam", from: helper.id, to: player.id, start, end, color, width: 12 });
        }
      }
    }
  }
  replay.links.sort((a, b) => a.start - b.start);
  const bolts = castsOf(npcsOf(replay, BOLT.species), BOLT.skill).map(({ cast }) => cast.start);
  for (const { guid, time, end, point } of events.effects) {
    if (guid !== BOLT.effect || !bolts.some((start) => time >= start + BOLT.earliest && time <= start + BOLT.latest)) continue;
    replay.shapes.push(
      area({ size: [BOLT.radius], start: time, end, color: "#ff8a1e", opacity: 0.4, isGrowing: true, point }),
      area({ size: [BOLT.radius], start: end, end: end + BOLT.flash, color: "#c9a4ff", opacity: 0.8, style: "burst", point }),
    );
  }
}

/** For the timeline: when his defiance bar can be broken */
function barTimes({ defianceState: { times, values } }: Actor, end: number): Highlight[] {
  return [...times].flatMap((start, index) => (values[index] === DefianceState.Active ? [{ name: "Defiance bar", start: Math.max(0, start), end: Math.min(end, times[index + 1] ?? end), color: "#49d6da" }] : []));
}

export const samarog: EncounterModule = {
  effects: [SPEAR_RETURN.effect],

  isRelevant: (agent, events) => agent.kind === "gadget" && events.histories.get(agent)?.maxHealth === SPEAR_HEALTH,

  adjust(context) {
    const { replay } = context;
    for (const actor of replay.actors) if (actor.kind === "gadget") Object.assign(actor, actor.maxHealth === SPEAR_HEALTH ? { look: "spear", role: "friend" } : { look: "hidden" });
    addSpears(context);
    for (const boss of replay.actors.filter((actor) => actor.kind === "npc" && actor.speciesId === SAMAROG)) {
      boss.states = brutalizeStates(boss);
      replay.highlights = barTimes(boss, replay.end);
      addMoves(boss, "sweep", castsOf([boss], PRISONER_SWEEP).map(({ cast }) => cast.start), SWEEP);
      /* the stomp with both spears from which each shock wave comes */
      addMoves(boss, "slam", context.events.effects.filter((effect) => effect.guid.startsWith(WAVE_EFFECT)).map((effect) => effect.time), SLAM);
      addAlcoveSpears(context, boss);
      addSpearLines(context, boss);
      recallSpears(context, boss);
      for (const span of timesWith(boss, INVULNERABLE)) replay.shapes.push(areaAt(boss, span, { size: [BUBBLE_RADIUS], color: "#c9a4ff", opacity: 0.3, style: "dome" }));
    }
    markTank(replay, FIXATE_SAMAROG);
    addHelperAttacks(context);
    for (const effect of context.events.effects) {
      if (!effect.guid.startsWith(WAVE_EFFECT)) continue;
      /* only its front, as a filled area or a dome would cover the whole fight */
      replay.shapes.push(area({ kind: "doughnut", size: [WAVE_RADIUS - WAVE_WIDTH, WAVE_RADIUS], startRadius: WAVE_WIDTH, start: effect.time, end: effect.time + WAVE_DURATION, color: "#ffc890", opacity: 0.2, point: effect.point }));
    }
    for (const player of replay.actors.filter((actor) => actor.kind === "player")) {
      for (const { buff, radius, color } of BETRAYALS) {
        for (const { start } of timesWith(player, buff)) replay.shapes.push(area({ size: [radius], start, end: start + BETRAYAL_DURATION, color, opacity: 0.45, isGrowing: true, anchor: player.id }));
      }
    }
  },
};
