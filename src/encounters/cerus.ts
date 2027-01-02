/* Temple of Febe: Cerus and his embodiments, who all use the same attacks */
import type { Events, RawEffect } from "../replay/build/events.ts";
import type { Actor, Cast, GroundShape, Link, Missile, OrbLook, StateTrack, StepTrack } from "../replay/model.ts";
import { facingAt, positionAt, StepTrackBuilder } from "../replay/tracks.ts";
import { mergeSpans } from "./phases/tools.ts";
import { area, timesWith } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const ENVIOUS_GAZE = [69814, 70790];
const ENVIOUS_GAZE_EMPOWERED = [69601, 70538];
const CRY_OF_RAGE = [70235, 70261];
const CRY_OF_RAGE_EMPOWERED = [70668, 71005];
const INSATIABLE_HUNGER = [70385, 71224, 69728, 69538, 72261, 72321];
const ENRAGED_SMASH = [71124, 70681];
const PETRIFY = [70575];
/** He chose this player, and a Malicious Shadow appears where they are when it ends. Normal and challenge mode */
const MALICIOUS_INTENT = [70245, 70675];

/** How the body looks while it uses these skills */
const STATES: [name: string, skills: number[]][] = [
  ["gaze", [...ENVIOUS_GAZE, ...ENVIOUS_GAZE_EMPOWERED]],
  ["rage", [...CRY_OF_RAGE, ...CRY_OF_RAGE_EMPOWERED]],
  ["hunger", INSATIABLE_HUNGER],
  ["smash", ENRAGED_SMASH],
  ["petrify", PETRIFY],
];

const CERUS = 25989;
/** The embodiment whose orbs a player can catch, too */
const GLUTTONY = 25677;
/** He has this while the embodiments are there instead of him (Invulnerability). */
const SPLIT = 69722;
/** He and his embodiments */
const EMBODIMENTS = new Set([CERUS, 25967, 26049, 26034, 25677, 25700, 25686]);

/**
 * The embodiments that stand there the whole fight are only seen around their casts. These are the lengths of those in ms,
 * as some in the log are wrong. Drawing and stowing the weapon do not count.
 */
const EMBODIMENT_CASTS: Record<number, number> = { 26034: 6350, 25967: 13750, [GLUTTONY]: 13720, 25700: 3670, 25686: 7660, 26049: 8350 };
const APPEARANCE = { before: 4000, after: 5000, weapon: [23284, 23285] };

/** The wall starts to turn shortly after it appears and needs this long for a full circle. The second one is faster. */
const WALL = { length: 2030, height: 330, width: 100, delay: 150, turn: 9800, secondTurn: 4900, warning: 1500, puddle: 140, puddleTime: 11_000 };
const RAGE = { hit: 5520, radius: 1000, empoweredRadius: 1250, burst: 650, waves: 3 };
const SMASH = { hit: 765, radius: 2050, burst: 700 };
/** While a player has the circle, an orb of the pool hangs this far above them. Then it falls onto the floor and splashes. */
const DROP = {
  pools: { TempleOfFebePoolOfDespair: 120, TempleOfFebePoolOfDespairEmpowered: 240 }, circles: ["TempleOfFebeWailOfDespair", "TempleOfFebeWailOfDespairEmpowered"],
  height: 150, fall: 350, splash: 400, color: "#e0301c",
};

/** A player has it after they caught one of the large orbs. */
const INSATIABLE = 70253;
/** When each large orb of a cast starts, in ms after the start of the cast, measured in logs with missile events. */
const LARGE_ORBS: { casts: number[]; isPermanent?: boolean; delays: Record<number, number> }[] = [
  { casts: [70385, 71224], delays: { 70792: 80, 70091: 1080, 69544: 2080 } },
  { casts: [69728, 69538], delays: { 70503: 80, 70031: 840, 69861: 1600, 70880: 2360, 70384: 3080 } },
  /* the permanent Gluttony casts, but the hits say Cerus and the orbs fly to him */
  { casts: [72261, 72321], isPermanent: true, delays: { 72344: 80, 72351: 1080, 72348: 2080 } },
];
/** The orbs fly level and straight to the caster at this speed, this far above his feet. The small ones are faster. */
const ORB = { speed: 200, smallSpeed: 350, height: 56, longestFlight: 14_000 };
/** Where they start, around the middle of the arena. A start outside of this is a wrong guess, like after a teleport. */
const ARENA = { x: -6, y: -4059, nearest: 1700, farthest: 2100 };
const LARGE_ORB_LOOK: OrbLook = { style: "ball", color: "#e0203c", radius: 45 };
const SMALL_ORB_LOOK: OrbLook = { style: "ball", color: "#ff5a3c", radius: 15 };
/**
 * An orb that nobody stopped gives whoever called it the charges it has left as Empowered, together with this effect.
 * In challenge mode it has one charge for each of three players, and it arrives this far from the middle of the caster.
 */
const ARRIVAL = { effect: "D8674E088ABB26409F0137230C524D29", empowered: 69550, charges: 3, distance: 90, tolerance: 500 };
/** A ring that closes in on the caster, and then a burst */
const ARRIVAL_LOOK = { closing: 700, burst: 600, radius: 600, inner: 100, band: 80 };

interface CaughtOrb {
  missile: Missile;
  catches: number;
  /** When it would reach the caster */
  arrival: number;
  /** Where it is at a time */
  placeAt: (time: number) => [number, number, number];
}

const isOneOf = (cast: Cast, ...lists: number[][]) => lists.some((list) => list.includes(cast.skill));

function statesOf(casts: Cast[]): StateTrack {
  const states: StateTrack = { times: [], names: [] };
  for (const cast of casts) {
    const name = STATES.find(([, skills]) => skills.includes(cast.skill))?.[0];
    if (!name) continue;
    if (states.times.at(-1) === cast.start) states.names[states.names.length - 1] = name;
    else {
      states.times.push(cast.start);
      states.names.push(name);
    }
    states.times.push(cast.end);
    states.names.push("");
  }
  return states;
}

/**
 * When an embodiment of the whole fight is not there: while it cannot be targeted. Logs that do not have this
 * show it from shortly before each cast until shortly after it, but not into the next split.
 */
function absenceOf(actor: Actor, splits: number[]): StepTrack {
  const absent = new StepTrackBuilder();
  const first = Math.min(0, actor.start);
  absent.push(first, 1);
  const { times, values } = actor.targetable;
  if (times.length > 0) times.forEach((time, index) => absent.push(Math.max(first, time), 1 - values[index]));
  else {
    const casts = actor.casts.filter(({ skill }) => !APPEARANCE.weapon.includes(skill));
    const spans = casts.map((cast) => {
      const start = cast.start - APPEARANCE.before;
      const split = splits.find((time) => time > start) ?? Infinity;
      return { start: Math.max(first, start), end: Math.min(cast.start + EMBODIMENT_CASTS[actor.speciesId] + APPEARANCE.after, split) };
    });
    for (const { start, end } of mergeSpans(spans.filter(({ start, end }) => end > start))) {
      absent.push(start, 0);
      absent.push(end, 1);
    }
  }
  return absent.build();
}

/** While a wall turns: from when, until when, and how */
type Turn = { start: number; end: number; rotation: number; spin: number };

/** The log keeps where he faced when the cast began, but in the game he turns along with his wall. */
export function turningWith(facing: StepTrack, turns: Turn[]): StepTrack {
  const samples = [...facing.times].map((time, index) => [time, facing.values[index]]).filter(([time]) => !turns.some(({ start, end }) => time >= start && time <= end));
  for (const { start, end, rotation, spin } of turns) {
    for (let time = start; time < end; time += 250) samples.push([time, rotation + (spin * (time - start)) / 1000]);
    samples.push([end, facingAt(facing, end, rotation)]);
  }
  samples.sort((a, b) => a[0] - b[0]);
  return { times: Int32Array.from(samples, ([time]) => time), values: Float32Array.from(samples, ([, value]) => value) };
}

/** A wall from him to the edge that turns around him, and at first a warning where it will be */
function addWalls(actor: Actor, indicators: RawEffect[], walls: RawEffect[], shapes: GroundShape[], links: Link[]): void {
  const turns: Turn[] = [];
  for (const cast of actor.casts.filter((entry) => isOneOf(entry, ENVIOUS_GAZE, ENVIOUS_GAZE_EMPOWERED))) {
    const isDuring = ({ time }: RawEffect) => time >= cast.start && time <= cast.start + WALL.warning + 2000;
    const [indicator, wall] = [indicators.find(isDuring), walls.find(isDuring)];
    const look = { anchor: actor.id, ahead: WALL.length / 2, size: [WALL.length, WALL.width], kind: "rectangle" as const };
    const directions = isOneOf(cast, ENVIOUS_GAZE_EMPOWERED) ? [{ turned: 0, turn: WALL.turn }, { turned: Math.PI, turn: WALL.secondTurn }] : [{ turned: 0, turn: WALL.turn }];
    for (const { turned, turn } of directions) {
      const rotation = facingAt(actor.facing, wall?.time ?? cast.start + WALL.warning, 0) + turned;
      if (indicator) shapes.push(area({ ...look, start: indicator.time, end: Math.max(indicator.time + 200, Math.min(wall?.time ?? cast.end, indicator.time + WALL.warning + 400)), color: "#ff9a3c", opacity: 0.4, isGrowing: true, rotation }));
      if (!wall) continue;
      const start = wall.time + WALL.delay;
      const end = Math.min(start + turn, wall.end, cast.end);
      if (end <= start) continue;
      const spin = (Math.PI * 2) / (turn / 1000);
      if (turned === 0) turns.push({ start, end, rotation, spin });
      shapes.push(area({ ...look, start, end, color: "#c4121c", opacity: 0.5, rotation, spin }));
      links.push({ kind: "thorns", from: actor.id, to: actor.id, start, end, color: "#f0182c", width: WALL.height, sweep: { length: WALL.length, rotation, spin } });
    }
    if (wall) shapes.push(area({ start: wall.time, end: Math.min(wall.end, wall.time + WALL.puddleTime), size: [WALL.puddle], color: "#d01420", opacity: 0.4, style: "energy", anchor: actor.id }));
  }
  if (turns.length > 0) actor.facing = turningWith(actor.facing, turns);
}

function addDrops({ events, replay, actorOf, guidOf }: EncounterContext): void {
  const look: OrbLook = { style: "ball", color: DROP.color, radius: 30 };
  const circles = DROP.circles.map(guidOf);
  const above = { x: 0, y: 0, z: 0 };
  for (const { guid, time, end, anchor } of events.effects) {
    const player = circles.includes(guid) ? actorOf(anchor) : undefined;
    if (!player || end - DROP.fall <= time || !positionAt(player.path, time, above)) continue;
    const place: [number, number, number] = [above.x, above.y, above.z - DROP.height];
    replay.missiles.push({ source: -1, skill: 0, start: time, end: end - DROP.fall, from: place, to: place, target: player.id, hovers: DROP.height, look });
  }
  for (const [name, radius] of Object.entries(DROP.pools)) {
    const guid = guidOf(name);
    for (const { time, point } of events.effects.filter((effect) => effect.guid === guid)) {
      const [x, y, z] = point;
      replay.missiles.push({ source: -1, skill: 0, start: time - DROP.fall, end: time, from: [x, y, z - DROP.height], to: point, target: -1, look });
      replay.shapes.push(area({ size: [radius], start: time, end: time + DROP.splash, startRadius: radius * 0.25, color: DROP.color, opacity: 0.8, style: "burst", point }));
    }
  }
  replay.missiles.sort((a, b) => a.start - b.start);
}

/** Yellow rings that run to the edge of the area, and then a burst that has to be dodged */
function addRage(actor: Actor, shapes: GroundShape[]): void {
  for (const cast of actor.casts.filter((entry) => isOneOf(entry, CRY_OF_RAGE, CRY_OF_RAGE_EMPOWERED))) {
    const radius = isOneOf(cast, CRY_OF_RAGE_EMPOWERED) ? RAGE.empoweredRadius : RAGE.radius;
    const hit = cast.start + RAGE.hit;
    const isHit = cast.end >= hit;
    const end = Math.min(hit, cast.end);
    const look = { anchor: actor.id, end, color: "#ffc02e", opacity: 0.12 };
    shapes.push(area({ ...look, start: cast.start, size: [radius], isGrowing: isHit }));
    for (let wave = 0; wave < RAGE.waves; wave++) {
      const start = cast.start + (RAGE.hit * wave) / RAGE.waves / 1.6;
      const share = Math.min(1, (end - start) / (hit - start));
      if (share > 0) shapes.push(area({ ...look, start, startRadius: 0, size: [radius * share], isOutline: true }));
    }
    if (isHit) shapes.push(area({ anchor: actor.id, start: hit, end: hit + RAGE.burst, startRadius: radius * 0.35, size: [radius], color: "#ff5a6a", opacity: 0.8, style: "burst" }));
  }
}

/** At the end he smashes again and again, and each one reaches everybody. */
function addSmashes(actor: Actor, shapes: GroundShape[]): void {
  for (const cast of actor.casts.filter((entry) => isOneOf(entry, ENRAGED_SMASH))) {
    const hit = cast.start + SMASH.hit;
    if (cast.end < hit) continue;
    shapes.push(area({ anchor: actor.id, start: cast.start, end: hit, startRadius: 0, size: [SMASH.radius], color: "#ff7a1e", opacity: 0.1 }));
    shapes.push(area({ anchor: actor.id, start: hit, end: hit + SMASH.burst, startRadius: SMASH.radius * 0.5, size: [SMASH.radius], color: "#ff4a4a", opacity: 0.3, isOutline: true }));
  }
}

/**
 * The log aims an orb at its caster, but whoever touches it stops it, and those of a killable Gluttony fly on past it.
 * So each one flies its own speed for as long as it lived.
 */
function aimOrbs({ replay }: EncounterContext): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const missile of replay.missiles) {
    const caster = replay.actors[missile.source];
    if (caster?.speciesId !== CERUS && caster?.speciesId !== GLUTTONY) continue;
    const isLarge = LARGE_ORBS.some(({ delays }) => missile.skill in delays);
    if (!isLarge && !INSATIABLE_HUNGER.includes(missile.skill)) continue;
    const { from, to, start, end } = missile;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (length === 0) continue;
    const share = ((isLarge ? ORB.speed : ORB.smallSpeed) * (end - start)) / 1000 / length;
    positionAt(caster.path, start, place);
    const height = place.z - ORB.height;
    missile.from = [from[0], from[1], height];
    missile.to = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, height];
    missile.target = -1;
    missile.look = isLarge ? LARGE_ORB_LOOK : SMALL_ORB_LOOK;
  }
}

/** Older logs have no missiles, so the orbs are only known where players caught them: on their way from the edge to the caster. */
function addCaughtOrbs({ events, replay, actorOf }: EncounterContext): CaughtOrb[] {
  const isCaster = (species: number | undefined) => species === CERUS || species === GLUTTONY;
  if (events.missiles.some(({ source }) => isCaster(source?.speciesId))) return [];
  const hits = events.hits.filter(({ source, skill }) => isCaster(source?.speciesId) && LARGE_ORBS.some(({ delays }) => skill in delays));
  if (hits.length === 0) return [];
  const casts = replay.actors.filter(({ speciesId }) => isCaster(speciesId)).flatMap((actor) => actor.casts.map((cast) => ({ actor, cast })));
  const at = (actor: Actor, time: number) => {
    const point = { x: 0, y: 0, z: 0 };
    positionAt(actor.path, time, point);
    return point;
  };

  /* one orb for each skill of a cast, which up to three players catch one after another */
  const orbs = new Map<string, { source: Actor; skill: number; launch: number; centre: ReturnType<typeof at>; catches: { x: number; y: number; time: number }[] }>();
  for (const { buff, time, target } of events.buffApplies) {
    if (buff !== INSATIABLE) continue;
    const hit = hits.find((entry) => entry.target === target && Math.abs(entry.time - time) <= 5);
    const [player, source] = [actorOf(target), actorOf(hit?.source)];
    if (!hit || !player || !source) continue;
    const table = LARGE_ORBS.find(({ delays }) => hit.skill in delays)!;
    const delay = table.delays[hit.skill];
    const found = casts
      .filter(({ actor, cast }) => (table.isPermanent ? actor.speciesId === GLUTTONY : actor === source) && table.casts.includes(cast.skill))
      .filter(({ cast }) => cast.start + delay <= time && cast.start + delay + ORB.longestFlight >= time)
      .sort((a, b) => b.cast.start - a.cast.start)[0];
    if (!found) continue;
    const key = `${hit.skill} ${source.id} ${found.cast.start}`;
    let orb = orbs.get(key);
    if (!orb) orbs.set(key, (orb = { source, skill: hit.skill, launch: found.cast.start + delay, centre: at(source, time), catches: [] }));
    const { x, y } = at(player, time);
    orb.catches.push({ x: x - orb.centre.x, y: y - orb.centre.y, time });
  }

  const drawn: CaughtOrb[] = [];
  for (const { source, skill, launch, centre, catches } of orbs.values()) {
    /* the sum, so that those far from the caster say more about the direction than those next to him */
    const [sumX, sumY] = catches.reduce(([x, y], entry) => [x + entry.x, y + entry.y], [0, 0]);
    const length = Math.hypot(sumX, sumY) || 1;
    const [wayX, wayY] = [sumX / length, sumY / length];
    const distance = catches.reduce((sum, { x, y, time }) => sum + x * wayX + y * wayY + (ORB.speed * (time - launch)) / 1000, 0) / catches.length;
    const place = (away: number): [number, number, number] => [centre.x + wayX * away, centre.y + wayY * away, centre.z - ORB.height];
    const from = place(distance);
    const fromMiddle = Math.hypot(from[0] - ARENA.x, from[1] - ARENA.y);
    if (fromMiddle < ARENA.nearest || fromMiddle > ARENA.farthest) continue;
    const end = Math.max(...catches.map(({ time }) => time));
    const placeAt = (time: number) => place(distance - (ORB.speed * (time - launch)) / 1000);
    const missile: Missile = { source: source.id, skill, target: -1, start: launch, end, from, to: placeAt(end), look: LARGE_ORB_LOOK };
    replay.missiles.push(missile);
    drawn.push({ missile, catches: catches.length, arrival: launch + ((distance - ARRIVAL.distance) / ORB.speed) * 1000, placeAt });
  }
  replay.missiles.sort((a, b) => a.start - b.start);
  return drawn;
}

/** An orb that nobody stopped: the burst on the caster is known, and where players caught it before, its way there too. */
function addArrivals({ events, replay, actorOf }: EncounterContext, orbs: CaughtOrb[]): void {
  const unused = new Set(orbs);
  for (const { guid, time, anchor } of events.effects) {
    if (guid !== ARRIVAL.effect || (anchor?.speciesId !== CERUS && anchor?.speciesId !== GLUTTONY)) continue;
    /* only his own: a Malicious Shadow that reaches him gives Empowered too */
    const charges = events.buffApplies.filter((entry) => entry.buff === ARRIVAL.empowered && entry.target === anchor && entry.source === anchor && Math.abs(entry.time - time) <= 20).length;
    const actor = actorOf(anchor);
    if (charges === 0 || !actor) continue;

    const offBy = (orb: CaughtOrb) => Math.abs(orb.arrival - time);
    const [orb] = [...unused]
      .filter((entry) => entry.missile.source === actor.id && entry.catches + charges === ARRIVAL.charges && offBy(entry) <= ARRIVAL.tolerance)
      .sort((a, b) => offBy(a) - offBy(b));
    if (orb) {
      unused.delete(orb);
      orb.missile.end = time;
      orb.missile.to = orb.placeAt(time);
    }

    const look = { anchor: actor.id, color: LARGE_ORB_LOOK.color };
    replay.shapes.push(area({ ...look, start: time - ARRIVAL_LOOK.closing, end: time, startRadius: ARRIVAL_LOOK.radius, kind: "doughnut", size: [ARRIVAL_LOOK.inner, ARRIVAL_LOOK.inner + ARRIVAL_LOOK.band], opacity: 0.9 }));
    replay.shapes.push(area({ ...look, start: time, end: time + ARRIVAL_LOOK.burst, startRadius: ARRIVAL_LOOK.inner, size: [ARRIVAL_LOOK.radius], opacity: 0.9, style: "burst" }));
    /* the burst is nearly white, so this gives it the colour of the orb */
    replay.shapes.push(area({ ...look, start: time, end: time + ARRIVAL_LOOK.burst, startRadius: ARRIVAL_LOOK.inner, size: [ARRIVAL_LOOK.radius], opacity: 0.9 }));
  }
}

function effectsOf(events: Events, guid: string | undefined): (species: number, start: number, end: number) => RawEffect[] {
  const effects = guid === undefined ? [] : events.effects.filter((effect) => effect.guid === guid);
  return (species, start, end) => effects.filter(({ source, time }) => source?.speciesId === species && time >= start && time <= end);
}

export const cerus: EncounterModule = {
  effects: ["EparchRedCircle", "TempleOfFebeEnviousGazeIndicator"],
  /* from him to whoever leaves a shadow behind */
  links: [{ buffs: MALICIOUS_INTENT, kind: "lightning", color: "#ff4a78", width: 30 }],
  looks: {
    TempleOfFebeCerusGreen: { style: "energy", color: "#35e86a", opacity: 0.55 },
    TempleOfFebeWailOfDespair: { color: "#ff7a2a", opacity: 0.45 },
    TempleOfFebePoolOfDespair: { style: "petals", color: "#d8543c", opacity: 0.9 },
    TempleOfFebePoolOfDespairEmpowered: { style: "petals", color: "#ff5a30", opacity: 0.9 },
  },

  adjust(context) {
    const { events, replay, guidOf } = context;
    aimOrbs(context);
    addDrops(context);
    addArrivals(context, addCaughtOrbs(context));
    const indicators = effectsOf(events, guidOf("TempleOfFebeEnviousGazeIndicator"));
    const walls = effectsOf(events, guidOf("TempleOfFebeEnviousGazeWall1"));
    const boss = replay.actors.find(({ speciesId }) => speciesId === CERUS);
    const splits = boss ? timesWith(boss, SPLIT) : [];
    for (const actor of replay.actors.filter(({ speciesId }) => EMBODIMENTS.has(speciesId))) {
      actor.states = statesOf(actor.casts);
      addWalls(actor, indicators(actor.speciesId, actor.start, actor.end), walls(actor.speciesId, actor.start, actor.end), replay.shapes, replay.links);
      addRage(actor, replay.shapes);
      if (actor.speciesId !== CERUS) {
        /* those of the whole fight are there from his first moment on, the ones to kill come later */
        if (boss && Math.abs(actor.start - boss.start) < 1000) actor.absent = absenceOf(actor, splits.map(({ start }) => start));
        continue;
      }
      addSmashes(actor, replay.shapes);
      actor.absent = { times: Int32Array.from(splits.flatMap(({ start, end }) => [start, end])), values: Float32Array.from(splits.flatMap(() => [1, 0])) };
    }
    for (const player of replay.actors.filter(({ kind }) => kind === "player")) {
      const spans = MALICIOUS_INTENT.flatMap((buff) => timesWith(player, buff));
      if (spans.length > 0) (player.marks ??= []).push(...spans.map(({ start, end }) => ({ start, end, color: "#ff4a78" })));
    }
    replay.links.sort((a, b) => a.start - b.start);
  },
};
