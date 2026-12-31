/* Mythwright Gambit: Twin Largos. The other bosses have their own files. */
import type { Actor, Cast, Fixture, Missile, PathTrack, Replay } from "../replay/model.ts";
import { facingAt, positionAt } from "../replay/tracks.ts";
import { areaAt, castsOf, npcsOf, playersOf } from "./casts.ts";
import { area, findGadgets, standing, timesWith, toFixture } from "./tools.ts";
import type { EncounterContext, EncounterModule } from "./types.ts";

const LARGOS_PLATFORM_SIZE = 996;
const TIDAL_POOL = 53097;
/** The buff becomes a pool that grows as long as the platform can be used. */
const POOL = { delay: 5000, duration: 83_000, startRadius: 100, radius: 500 };
const AQUATIC_DETAINMENT = 51755;
const BUBBLE_RADIUS = 65;
/** The bubble carries its player up. The log does not have this, so height and speed are a guess: fast at first, then slowly, and back down when it bursts. */
const LIFT = { first: 100, firstFor: 600, more: 150, moreFor: 3900, fall: 400, step: 100 };

/** Kenut and Nikare. Only she casts the jet in the logs. */
const LARGOS = [21089, 21105];
/** She vanishes into mist, appears next to her target and takes all boons of those in front of her. */
const VAPOR_JET = 51965;
/** In inches and milliseconds after the start of the cast. Her turn towards the target is done after `aim`. */
const JET = { aim: 400, hit: 1270, lasts: 700, length: 500, width: 250 };
/** The jump is a moment before the cast starts. */
const [JUMPS_BEFORE, JUMPS_AFTER] = [900, 200];
const MIST = { radius: 130, duration: 800, color: "#c8f4ff" };
/** Those who lose this many of their boons at the moment of the jet, and stand near it, lost them to it. */
const STRIPPED = { from: 1000, to: 1600, boons: 2, margin: 90 };
const BOONS = new Set([717, 718, 719, 725, 726, 740, 743, 873, 1122, 1187, 26980, 30328]);
/** The stolen boons fly to her. */
const STOLEN = { count: 4, apart: 90, flight: 550, color: "#ffd24a", radius: 22 };

const smooth = (progress: number) => { const t = Math.min(1, Math.max(0, progress)); return t * t * (3 - 2 * t); };

/** Kenut's Aquatic Vortex. Each of its missiles is one stretch of the way of a water tornado. The size is a guess. */
const AQUATIC_VORTEX = 52130;
const SPOUT_RADIUS = 50;
/** The platforms sink while the tornadoes move over them, so their way is followed in these steps. In milliseconds */
const SPOUT_STEP = 250;
/**
 * Where Nikare's bubbles come up: the warning of each, and its burst. Neither effect has a name in the files of the game
 * that are known here, and the size is a guess.
 */
const BUBBLE_WARNING = { guid: "CF2C0CD6", radius: 110 };
const BUBBLE_BURST = { guid: "50AE5083", lasts: 500 };

/** The way of a tornado, at the height of the nearest platform. Without one, the heights of the log stay. */
function overPlatform(replay: Replay, start: number, end: number, from: readonly number[], to: readonly number[]): PathTrack {
  const place = { x: 0, y: 0, z: 0 };
  const away = ({ path }: Fixture) => Math.hypot(path.points[0] - from[0], path.points[1] - from[1]);
  const [platform] = replay.fixtures.filter(({ kind }) => kind === "sinking").sort((a, b) => away(a) - away(b));
  const times: number[] = [];
  for (let time = start; time < end; time += SPOUT_STEP) times.push(time);
  times.push(end);
  const points = times.flatMap((time) => {
    const progress = (time - start) / Math.max(1, end - start);
    const [x, y, z] = [0, 1, 2].map((axis) => from[axis] + (to[axis] - from[axis]) * progress);
    return [x, y, platform && positionAt(platform.path, time, place) ? place.z : z];
  });
  return { times: Int32Array.from(times), points: Float32Array.from(points), jumps: new Uint8Array(times.length) };
}

function addSpouts(replay: Replay): void {
  for (const { skill, start, end, from, to } of replay.missiles) {
    if (skill !== AQUATIC_VORTEX) continue;
    const path = overPlatform(replay, start, end, from, to);
    replay.fixtures.push({ kind: "waterspout", path, facing: { times: Int32Array.of(0), values: Float32Array.of(0) }, states: { times: [start, end], names: ["on", "off"] }, radius: SPOUT_RADIUS });
  }
  replay.missiles = replay.missiles.filter((missile) => missile.skill !== AQUATIC_VORTEX);
}

function addBubbleWarnings({ events, replay }: EncounterContext): void {
  for (const { guid, time, duration, point } of events.effects) {
    if (!point) continue;
    if (guid.startsWith(BUBBLE_WARNING.guid)) replay.shapes.push(area({ start: time, end: time + duration, size: [BUBBLE_WARNING.radius], color: "#7fdcff", opacity: 0.4, isGrowing: true, point }));
    else if (guid.startsWith(BUBBLE_BURST.guid)) replay.shapes.push(area({ start: time, end: time + BUBBLE_BURST.lasts, size: [BUBBLE_WARNING.radius], startRadius: 20, color: "#d8f6ff", opacity: 0.85, style: "burst", point }));
  }
}

/** Every 10 % of their health they go to the middle, and water spreads from there over the whole platform in pulses. */
const AQUATIC_DOMAIN = 52374;
/** The hits of these pulses, of Kenut and of Nikare */
const DOMAIN_HITS = [52005, 52779];
const DOMAIN = { radius: 1100, after: 1500, wave: 700, color: "#5fd8ff", cmColor: "#ffaa2a" };
/** From the middle of a platform to a corner, as the arena draws it. The corners are to the east and west. */
const PLATFORM_CORNER = 740;
/** The Largos turns around itself while its water spreads. A turn takes this long, and it is followed in these steps. */
const SPIN = { turn: 1000, step: 100 };

/** Kenut's shock wave runs over the platform. The hits fit a front of 400 inches in a second. */
const SEA_SWELL = { skill: 53018, starts: 960, shortest: 600, lasts: 3000, radius: 1200, color: "#7fdcff" };

function spin(actor: Actor, start: number, end: number): void {
  const { times, values } = actor.facing;
  const from = facingAt(actor.facing, start, 0);
  const added: [number, number][] = [];
  for (let time = start; time < end; time += SPIN.step) added.push([time, from + ((time - start) / SPIN.turn) * Math.PI * 2]);
  added.push([end, facingAt(actor.facing, end, 0)]);
  const kept = Array.from(times, (time, index): [number, number] => [time, values[index]]).filter(([time]) => time < start || time > end);
  const all = [...kept, ...added].sort((a, b) => a[0] - b[0]);
  actor.facing = { times: Int32Array.from(all, ([time]) => time), values: Float32Array.from(all, ([, value]) => value) };
}

function addSeaSwells(replay: Replay): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const { actor, cast } of castsOf(npcsOf(replay, ...LARGOS), SEA_SWELL.skill)) {
    if (cast.end - cast.start < SEA_SWELL.shortest) continue;
    /* in some logs the cast begins late, but the wave still comes with its end */
    const start = Math.min(cast.start + SEA_SWELL.starts, cast.end);
    if (!positionAt(actor.path, start, place)) continue;
    replay.shapes.push(area({ size: [SEA_SWELL.radius], startRadius: 60, start, end: start + SEA_SWELL.lasts, color: SEA_SWELL.color, opacity: 0.95, style: "shockwave", point: [place.x, place.y, place.z] }));
  }
}

function addDomains({ events, replay, actorOf }: EncounterContext): void {
  const place = { x: 0, y: 0, z: 0 };
  for (const { actor, cast } of castsOf(npcsOf(replay, ...LARGOS), AQUATIC_DOMAIN)) {
    if (!positionAt(actor.path, cast.start, place)) continue;
    const point: [number, number, number] = [place.x, place.y, place.z];
    /* the water stays on the platform */
    const away = ({ path }: Fixture) => Math.hypot(path.points[0] - place.x, path.points[1] - place.y);
    const [platform] = replay.fixtures.filter(({ kind }) => kind === "sinking").sort((a, b) => away(a) - away(b));
    const limit: [number, number, number] | undefined = platform && [platform.path.points[0], platform.path.points[1], -PLATFORM_CORNER];
    const color = replay.mode === "CM" ? DOMAIN.cmColor : DOMAIN.color;
    spin(actor, cast.start, cast.end);
    replay.shapes.push(area({ size: [DOMAIN.radius], startRadius: 100, start: cast.start, end: cast.end, color, opacity: 0.25, isGrowing: true, point, limit }));
    const pulses = new Set(events.hits.filter((hit) => DOMAIN_HITS.includes(hit.skill) && hit.time >= cast.start && hit.time <= cast.end + DOMAIN.after && actorOf(hit.source) === actor).map((hit) => hit.time));
    for (const pulse of pulses) replay.shapes.push(area({ size: [DOMAIN.radius], startRadius: 80, start: pulse - DOMAIN.wave + 150, end: pulse + 150, color, opacity: 0.95, style: "shockwave", point, limit }));
  }
}

/** How high the bubble has carried its player, in inches, this long after it appeared and with this duration */
function liftAt(since: number, duration: number): number {
  const rise = (time: number) => LIFT.first * smooth(time / LIFT.firstFor) + LIFT.more * Math.min(1, Math.max(0, time - LIFT.firstFor) / LIFT.moreFor);
  return since <= duration ? rise(since) : rise(duration) * (1 - Math.min(1, (since - duration) / LIFT.fall) ** 2);
}

/** The path with the flight in the bubble on top of it. Heights of the game get smaller higher up. */
export function liftInBubble(path: PathTrack, start: number, end: number): PathTrack {
  const added: number[] = [];
  for (let time = start; time < end + LIFT.fall; time += LIFT.step) added.push(time);
  added.push(end, end + LIFT.fall);
  const times = Int32Array.from(new Set([...path.times, ...added])).sort();
  const points = new Float32Array(times.length * 3);
  const jumps = new Uint8Array(times.length);
  const logged = new Map(Array.from(path.times, (time, index) => [time, index]));
  const place = { x: 0, y: 0, z: 0 };
  times.forEach((time, index) => {
    const own = logged.get(time);
    if (own === undefined) positionAt(path, time, place);
    else [place.x, place.y, place.z] = path.points.subarray(own * 3, own * 3 + 3);
    jumps[index] = own === undefined ? 0 : path.jumps[own];
    const lift = time >= start && time <= end + LIFT.fall ? liftAt(time - start, end - start) : 0;
    points.set([place.x, place.y, place.z - lift], index * 3);
  });
  return { times, points, jumps };
}

/** Where she leaves and where she appears */
function mistOf(actor: Actor, { start }: Cast, replay: Replay): void {
  const { times, points, jumps } = actor.path;
  const jump = times.findIndex((time, index) => jumps[index] !== 0 && index > 0 && time >= start - JUMPS_BEFORE && time <= start + JUMPS_AFTER);
  if (jump < 0) return;
  for (const index of [jump - 1, jump]) {
    const point: [number, number, number] = [points[index * 3], points[index * 3 + 1], points[index * 3 + 2]];
    replay.fixtures.push({ kind: "splash", ...standing(point), states: { times: [times[jump], times[jump] + MIST.duration], names: ["", ""] }, radius: MIST.radius, color: MIST.color });
  }
}

/** The boons that are taken fly from the players to her. */
function stealFrom(actor: Actor, cast: Cast, rotation: number, { events, replay, actorOf }: EncounterContext): void {
  const lost = new Map<Actor, number>();
  for (const { time, buff, target } of events.buffLosses) {
    if (time < cast.start + STRIPPED.from || time > cast.start + STRIPPED.to || !BOONS.has(buff)) continue;
    const player = actorOf(target);
    if (player?.kind === "player") lost.set(player, (lost.get(player) ?? 0) + 1);
  }
  const [from, to, place] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, cast.start + JET.hit];
  if (!positionAt(actor.path, place, to)) return;
  for (const [player, count] of lost) {
    if (count < STRIPPED.boons || !positionAt(player.path, place, from)) continue;
    const [dx, dy] = [from.x - to.x, from.y - to.y];
    const ahead = dx * Math.cos(rotation) + dy * Math.sin(rotation);
    const aside = dy * Math.cos(rotation) - dx * Math.sin(rotation);
    if (ahead < -STRIPPED.margin || ahead > JET.length + STRIPPED.margin || Math.abs(aside) > JET.width / 2 + STRIPPED.margin) continue;
    for (let orb = 0; orb < Math.min(count, STOLEN.count); orb++) {
      const start = place + orb * STOLEN.apart;
      const missile: Missile = {
        source: actor.id, target: actor.id, skill: VAPOR_JET, start, end: start + STOLEN.flight,
        from: [from.x, from.y, from.z - 60], to: [to.x, to.y, to.z - 60],
        look: { style: "ball", color: STOLEN.color, radius: STOLEN.radius },
      };
      replay.missiles.push(missile);
    }
  }
}

export const twinLargos: EncounterModule = {
  adjust(context) {
    const { events, replay } = context;
    replay.fixtures.push(...findGadgets(events, ({ agent }) => agent.hitboxWidth === LARGOS_PLATFORM_SIZE).map((platform) => toFixture("sinking", platform)));
    addSpouts(replay);
    addBubbleWarnings(context);
    addDomains(context);
    addSeaSwells(replay);
    const place = { x: 0, y: 0, z: 0 };
    for (const player of playersOf(replay)) {
      for (const span of timesWith(player, TIDAL_POOL)) {
        replay.shapes.push(area({ ...span, size: [POOL.startRadius], color: "#35e0d0", opacity: 0.4, isGrowing: true, anchor: player.id }));
        if (!positionAt(player.path, span.end, place)) continue;
        replay.shapes.push(area({ size: [POOL.radius], startRadius: POOL.startRadius, start: span.end, end: span.start + POOL.duration, color: "#4aa4d4", opacity: 0.7, style: "water", point: [place.x, place.y, place.z] }));
      }
      for (const span of timesWith(player, AQUATIC_DETAINMENT)) {
        replay.shapes.push(areaAt(player, span, { size: [BUBBLE_RADIUS], color: "#9fe2ff", opacity: 0.4, style: "sphere" }));
        if (player.path.times.length > 0) player.path = liftInBubble(player.path, span.start, span.end);
        /* the bubble already shows that they are held, without a star above the head */
        player.marks = player.marks?.filter(({ symbol, start }) => symbol !== "stun" || start < span.start - 100 || start > span.end);
      }
    }
    for (const { actor, cast } of castsOf(npcsOf(replay, ...LARGOS), VAPOR_JET)) {
      mistOf(actor, cast, replay);
      /* her turn to the target comes after the start, and the warning does not turn with her later */
      const rotation = facingAt(actor.facing, cast.start + JET.aim, 0);
      const look = { kind: "rectangle" as const, size: [JET.length, JET.width], ahead: JET.length / 2, rotation };
      const hit = cast.start + JET.hit;
      replay.shapes.push(areaAt(actor, { start: cast.start, end: Math.min(hit, cast.end) }, { ...look, color: "#ff8a2a", opacity: 0.45, isGrowing: true }));
      if (cast.end < hit) continue;
      replay.shapes.push(areaAt(actor, { start: hit, end: hit + JET.lasts }, { ...look, color: "#aef2ff", opacity: 0.9, style: "energy" }));
      stealFrom(actor, cast, rotation, context);
    }
  },
};
