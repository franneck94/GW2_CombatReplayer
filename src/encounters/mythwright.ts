/* Mythwright Gambit: Twin Largos. The other bosses have their own files. */
import type { Actor, Cast, Missile, Replay } from "../replay/model.ts";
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
    const place = { x: 0, y: 0, z: 0 };
    for (const player of playersOf(replay)) {
      for (const span of timesWith(player, TIDAL_POOL)) {
        replay.shapes.push(area({ ...span, size: [POOL.startRadius], color: "#35e0d0", opacity: 0.4, isGrowing: true, anchor: player.id }));
        if (!positionAt(player.path, span.end, place)) continue;
        replay.shapes.push(area({ size: [POOL.radius], startRadius: POOL.startRadius, start: span.end, end: span.start + POOL.duration, color: "#4aa4d4", opacity: 0.7, style: "water", point: [place.x, place.y, place.z] }));
      }
      for (const span of timesWith(player, AQUATIC_DETAINMENT)) replay.shapes.push(areaAt(player, span, { size: [BUBBLE_RADIUS], color: "#9fe2ff", opacity: 0.4, style: "sphere" }));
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
